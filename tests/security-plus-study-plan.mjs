// Run against a local strict MkDocs build, including its project prefix when mounted there.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { storageKey, summary, freshDay } from '../docs/assets/javascripts/study-plans/progress.mjs';
import { acronymModes, acronymQuestions, matchesAcronym } from '../docs/assets/javascripts/study-plans/recall.mjs';

const files = new URL('../docs/assets/data/study-plans/sy0-701/', import.meta.url);
const read = async filename => JSON.parse(await readFile(new URL(filename, files), 'utf8'));
const plan = await read('plan.json');
const days = plan.days.filter(day => day.session);
const sessions = await Promise.all(days.map(day => read(day.session)));
const ids = [4, 5, 4, 9, 6].flatMap((count, index) => Array.from({ length: count }, (_, i) => (index + 1) + '.' + (i + 1)));
assert.deepEqual(Object.keys(plan.objectives), ids);
assert.deepEqual(plan.domains.map(domain => domain.weight), [12, 22, 18, 28, 20]);
assert.deepEqual(plan.days.map(day => day.number), Array.from({ length: 14 }, (_, i) => i + 1));
assert.deepEqual(new Set(plan.days.slice(0, 13).flatMap(day => day.objectives)), new Set(ids));
assert.deepEqual(days.map(day => day.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
assert.deepEqual(days.slice(3).map(day => [day.minutes, day.objectives]), [
  [80, ['2.3', '2.4']], [90, ['2.5', '4.1']], [85, ['3.1', '3.2']], [85, ['3.1', '3.3', '3.4']],
  [75, ['4.6']], [90, ['4.3', '4.4']], [95, ['4.2', '4.5', '4.7']], [85, ['4.8', '4.9']]
]);
assert.deepEqual(new Set(sessions.flatMap(session => session.review.map(item => item.objective)).filter(id => id.startsWith('4.'))),
  new Set(ids.filter(id => id.startsWith('4.'))));
const pool = sessions.flatMap((session, index) => session.acronyms.map(entry => ({ ...entry, day: days[index].number })));
const comparisons = sessions.flatMap(session => session.comparisons);
const cards = sessions.flatMap(session => session.cards);
const unique = (items, key) => assert.equal(new Set(items.map(item => item[key])).size, items.length, key);
unique(cards, 'id');
unique(cards, 'prompt');
unique(pool, 'id');
unique(pool, 'abbreviation');
unique(comparisons, 'id');
unique(sessions.flatMap(session => session.quiz), 'id');
for (const [i, session] of sessions.entries()) {
  const day = days[i];
  assert.equal(Object.values(session.minutes).reduce((total, value) => total + value, 0), day.minutes);
  assert.ok(session.cards.length >= 25 && session.cards.length <= 40);
  assert.deepEqual(new Set(session.cards.map(card => card.type)), new Set(['term', 'definition', 'comparison', 'scenario']));
  for (const items of [session.review, session.cards, session.quiz]) {
    assert.deepEqual(new Set(items.map(item => item.objective)), new Set(day.objectives));
  }
  for (const item of [...session.cards, ...session.acronyms]) {
    assert.ok(day.objectives.includes(item.objective) && plan.topics[item.topic], item.id);
  }
  for (const { table } of session.review) {
    if (table) assert.ok(table.rows.every(row => row.length === table.headers.length && row.every(cell => cell.trim())));
  }
  for (const q of session.quiz) assert.equal(new Set([...q.answers, ...q.distractors]).size, 4);
  for (const { answer, options } of session.comparisons) {
    assert.ok(options.includes(answer));
    assert.ok(session.acronyms.some(entry => entry.id === answer));
    assert.equal(options.length, new Set(options).size);
    assert.ok(options.every(id => pool.some(entry => entry.id === id && entry.day <= day.number)));
  }
  const dailyComparison = acronymQuestions(pool.filter(entry => entry.day === day.number), comparisons, pool, 'compare');
  assert.equal(dailyComparison.length, session.comparisons.length);
  assert.equal(summary(session, freshDay()).status, 'Not started');
  const completed = {
    ...freshDay(),
    read: true,
    cards: Object.fromEntries(session.cards.map(card => [card.id, 'seen'])),
    acronyms: Object.fromEntries(session.acronyms.map(entry => [entry.id, { expand: true }])),
    lastQuiz: Object.fromEntries(session.quiz.map(question => [question.id, question.answers[0]]))
  };
  assert.equal(summary(session, completed).status, 'Completed');
  assert.equal(summary(session, completed).score, session.quiz.length);
}
for (const mode of Object.keys(acronymModes)) {
  const questions = acronymQuestions(pool, comparisons, pool, mode);
  const expected = mode === 'compare' ? comparisons.length : pool.length * (mode === 'typed' ? 2 : 1);
  assert.equal(questions.length, expected);
  for (const question of questions) {
    if (!question.typed) {
      assert.equal(question.choices.length, new Set(question.choices).size);
      assert.ok(question.choices.includes(question.answer));
    } else {
      assert.ok(matchesAcronym(question, '  ' + question.answer.toLowerCase() + '  '));
      assert.ok(!matchesAcronym(question, 'x' + question.answer));
    }
  }
}
const typed = acronymQuestions(pool, comparisons, pool, 'typed');
const term = (id, prompt = 'typed-expansion') => typed.find(question => question.entry.id === id && question.id === prompt);
assert.ok(matchesAcronym(term('aaa'), 'authentication,authorization &    accounting'));
assert.ok(!matchesAcronym(term('aaa'), 'authentication, accounting and authorization'));
assert.ok(matchesAcronym(term('mfa'), 'Multi-Factor Authentication'));
assert.ok(matchesAcronym(term('ca'), 'Certification Authority'));
assert.ok(matchesAcronym(term('pbkdf2'), 'password based key derivation function version 2'));
assert.ok(!matchesAcronym(term('pbkdf2'), 'password based key derivation function 3'));
assert.ok(!matchesAcronym(term('san'), 'Storage Area Network'));
assert.ok(matchesAcronym(term('pki', 'typed-abbreviation'), 'p. k. i.'));
assert.ok(!matchesAcronym(term('pki', 'typed-abbreviation'), 'PKL'));
assert.ok(matchesAcronym(term('cve'), 'common vulnerabilities & exposures'));
assert.ok(matchesAcronym(term('ioc'), 'indicators of compromise'));
assert.ok(matchesAcronym(term('csrf', 'typed-abbreviation'), 'XSRF'));
assert.ok(matchesAcronym(term('toc'), 'time-of-check'));
assert.ok(!matchesAcronym(term('toc'), 'time of use'));
assert.ok(matchesAcronym(term('cope'), 'corporate owned and personally enabled'));
assert.ok(matchesAcronym(term('ipsec', 'typed-abbreviation'), 'IP-sec'));
assert.ok(matchesAcronym(term('coop'), 'Continuity of Operation Planning'));
assert.ok(!matchesAcronym(term('rpo'), 'Recovery Time Objective'));
assert.ok(matchesAcronym(term('totp'), 'Time-based one-time password algorithm'));
assert.ok(!matchesAcronym(term('hotp'), 'Time-based one-time password'));
assert.ok(!matchesAcronym(term('pam'), 'Pluggable Authentication Modules'));
assert.ok(!matchesAcronym(term('oauth'), 'Open Authentication'));
assert.ok(!matchesAcronym(term('cvss'), 'Common Vulnerabilities and Exposures'));
assert.ok(!matchesAcronym(term('siem'), 'Security Orchestration, Automation, and Response'));
assert.ok(matchesAcronym(term('dmarc'), 'Domain based Message Authentication, Reporting & Conformance'));
assert.ok(matchesAcronym(term('ci-cd'), 'Continuous integration AND continuous deployment'));
assert.ok(matchesAcronym(term('ci-cd', 'typed-abbreviation'), 'ci cd'));
assert.ok(!matchesAcronym(term('ci-cd'), 'Continuous delivery'));
assert.ok(!matchesAcronym(term('irp'), 'Incident Response'));
console.log('Passed SY0-701 objective schedule, content relationships, acronym modes, and typed validation.');

if (!process.argv[2]) process.exit(0);
const root = new URL(process.argv[2]);
const certification = new URL('certifications/comptia/security-plus/', root);
const app = new URL('study-plan/app/', certification);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(root.href) && response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  await page.route('**/*', route => new URL(route.request().url()).origin === root.origin ? route.continue() : route.abort());
  const btn = name => page.getByRole('button', { name, exact: true });
  const nav = name => page.getByRole('navigation', { name: 'Daily activities' }).getByRole('link', { name, exact: true });
  const open = hash => page.goto(new URL('#' + hash, app).href);
  const state = day => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey(plan, day));

  await page.goto(certification.href);
  await page.locator('.hub-page').getByRole('link', { name: 'Start Studying' }).click();
  await page.locator('.hub-page').getByRole('link', { name: '14-Day Certification Study Plan' }).press('Enter');
  await page.locator('.plan-grid').waitFor();
  assert.equal(await page.locator('.plan-grid article').count(), 14);
  assert.equal(await page.locator('.plan-grid a.open').count(), days.length);
  await open('day-12/review');
  await page.getByRole('heading', { name: 'Study calendar' }).waitFor();
  await page.getByRole('link', { name: 'Open Day 1', exact: true }).press('Enter');
  for (const objective of Object.values(plan.objectives)) {
    const url = new URL(objective.reading, app);
    const response = await page.request.get(url.href);
    assert.ok(response.ok() && (await response.text()).includes('id="' + url.hash.slice(1) + '"'), url.href);
  }
  for (const [, href] of Object.values(plan.resources)) assert.ok((await page.request.get(new URL(href, root).href)).ok(), href);
  const search = await (await page.request.get(new URL('search/search_index.json', root).href)).json();
  assert.ok(search.docs.some(doc => doc.location.includes('security-plus/') && doc.text.includes('14-Day Certification Study Plan')));

  await btn('Mark review complete').press('Enter');
  await nav('Flashcards').press('Enter');
  const card = page.locator('#card-prompt');
  const first = sessions[0].cards[0];
  assert.equal(await card.innerText(), first.prompt);
  await btn('Next card').click();
  assert.notEqual(await card.innerText(), first.prompt);
  await btn('Previous card').click();
  assert.equal(await card.innerText(), first.prompt);
  await btn('Reveal answer').press('Enter');
  assert.equal(await page.locator('#card-answer').innerText(), first.answer);
  await btn('Mark as needs review').press('Enter');
  await btn('Reveal answer').click();
  await btn('Mark as known').click();
  await page.reload();
  await page.locator('#card-prompt').waitFor();
  assert.equal((await state(1)).cards[first.id], 'review');
  assert.equal((await state(1)).cards[sessions[0].cards[1].id], 'known');
  await btn('Review difficult cards').click();
  assert.equal(await card.innerText(), first.prompt);
  await btn('Reveal answer').click();
  await btn('Mark as known').click();
  await page.locator('#card-set').selectOption('all');
  let previousOrder = await card.innerText();
  for (let i = 0; i < 5 && (await card.innerText()) === previousOrder; i++) await btn('Shuffle cards').click();
  assert.notEqual(await card.innerText(), previousOrder);
  await btn('Restart practice').click();
  for (let i = 0; i < sessions[0].cards.length; i++) {
    await btn('Reveal answer').click();
    if (i + 1 < sessions[0].cards.length) await btn('Next card').click();
  }
  assert.equal(Object.keys((await state(1)).cards).length, sessions[0].cards.length);

  await open('practice/cards');
  await page.locator('#practice-domain').selectOption('2.0');
  await page.locator('#practice-topic').selectOption('social');
  await page.locator('#practice-collection').selectOption('3');
  const socialCards = sessions[2].cards.filter(item => item.topic === 'social');
  assert.equal(await card.innerText(), socialCards[0].prompt);
  await page.locator('#practice-collection').selectOption('completed');
  await page.getByText('No cards match these filters.', { exact: false }).waitFor();

  await open('day-1/acronyms');
  const acronymPrompt = page.locator('#acronym-prompt');
  const answerMode = async (mode, wrong = false, day = 1) => {
    const prompt = await acronymPrompt.innerText();
    const entries = pool.filter(entry => entry.day === day);
    const q = acronymQuestions(entries, comparisons, pool, mode).find(item => item.prompt === prompt);
    assert.ok(q, prompt);
    if (q.typed) await page.locator('#acronym-response').fill(wrong ? 'incorrect' : q.answer.toLowerCase());
    else {
      const radios = page.getByRole('radio');
      const label = wrong ? (await radios.evaluateAll(inputs => inputs.map(input => input.value))).find(value => value !== q.answer) : q.answer;
      await page.getByRole('radio', { name: label, exact: true }).check();
    }
    await btn('Check answer').press('Enter');
    assert.match(await page.locator('.card-face .feedback').innerText(), wrong ? /^Correct answer:/ : /^Correct\./);
    return q;
  };
  const completePractice = async (day, missedMode) => {
    const session = sessions[day - 1];
    await btn('Mark review complete').press('Enter');
    await nav('Flashcards').press('Enter');
    for (let index = 0; index < session.cards.length; index++) {
      await btn('Reveal answer').click();
      if (index === 0) await btn('Mark as needs review').click();
      else if (index + 1 < session.cards.length) await btn('Next card').click();
    }
    await nav('Acronym practice').press('Enter');
    await page.locator('#acronym-mode').selectOption(missedMode);
    const missed = await answerMode(missedMode, true, day);
    await page.reload();
    await btn('Review missed acronyms').click();
    assert.equal(await acronymPrompt.innerText(), missed.prompt);
    await answerMode(missedMode, false, day);
    await btn('Finish session').click();
    await page.locator('#acronym-set').selectOption('all');
    for (let index = 0; index < session.acronyms.length; index++) {
      await answerMode('expand', false, day);
      await btn(index + 1 < session.acronyms.length ? 'Next question' : 'Finish session').click();
    }
  };
  const missed = await answerMode('expand', true);
  await page.reload();
  await btn('Review missed acronyms').click();
  assert.equal(await acronymPrompt.innerText(), missed.prompt);
  await answerMode('expand');
  await btn('Finish session').click();
  assert.equal((await state(1)).acronyms[missed.entry.id][missed.id], true);
  await page.locator('#acronym-set').selectOption('all');
  for (const mode of ['abbreviate', 'purpose', 'compare', 'typed']) {
    await page.locator('#acronym-mode').selectOption(mode);
    await answerMode(mode);
  }
  await page.locator('#acronym-mode').selectOption('expand');
  for (let i = 0; i < sessions[0].acronyms.length; i++) {
    await answerMode('expand');
    await btn(i + 1 < sessions[0].acronyms.length ? 'Next question' : 'Finish session').click();
  }
  await page.getByText(sessions[0].acronyms.length + ' of ' + sessions[0].acronyms.length + ' correct this session', { exact: false }).waitFor();

  await nav('Knowledge check').click();
  for (const [index, q] of sessions[0].quiz.entries()) {
    await page.locator('#answer-' + q.id).getByRole('radio', { name: index ? q.answers[0] : q.distractors[0], exact: true }).check();
  }
  await btn('Check answers').press('Enter');
  assert.equal(await page.locator('#quiz-score').innerText(), 'Last attempt: 11 of 12 correct');
  assert.equal(await page.locator('#answer-' + sessions[0].quiz[0].id + ' .feedback').innerText(),
    'Correct answer: ' + sessions[0].quiz[0].answers[0] + '. ' + sessions[0].quiz[0].explanation);
  await page.reload();
  await page.locator('#day-progress').getByText('Completed · Review recommended · 4 of 4 activities completed').waitFor();
  await btn('Retry knowledge check').click();
  for (const q of sessions[0].quiz) {
    await page.locator('#answer-' + q.id).getByRole('radio', { name: q.answers[0], exact: true }).check();
  }
  await btn('Check answers').click();
  assert.equal(await page.locator('#quiz-score').innerText(), 'Last attempt: 12 of 12 correct');
  await page.locator('#day-progress').getByText('Completed · 4 of 4 activities completed', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Next: Day 2' }).press('Enter');
  await page.getByRole('heading', { name: 'Day 2 · Cryptographic Solutions' }).waitFor();
  await nav('Flashcards').click();
  await page.locator('#practice-collection').selectOption('through');
  await page.getByText('32 of 66 reviewed', { exact: false }).waitFor();

  // Finish representative days alongside existing progress, then grade every subsequent quiz.
  const earlierProgress = await state(1);
  await page.getByRole('link', { name: 'Next: Day 3' }).press('Enter');
  await page.getByRole('link', { name: 'Next: Day 4' }).press('Enter');
  for (const day of days.slice(3)) {
    await page.getByRole('heading', { name: 'Day ' + day.number + ' · ' + day.title }).waitFor();
    if (day.number === 4) await completePractice(4, 'expand');
    if (day.number === 8) await completePractice(8, 'typed');
    await nav('Knowledge check').press('Enter');
    const { quiz } = sessions[day.number - 1];
    for (const question of quiz) await page.locator('#answer-' + question.id).getByRole('radio', { name: question.answers[0], exact: true }).check();
    await btn('Check answers').press('Enter');
    assert.equal(await page.locator('#quiz-score').innerText(), 'Last attempt: ' + quiz.length + ' of ' + quiz.length + ' correct');
    if ([4, 8].includes(day.number)) {
      await page.reload();
      await page.locator('#day-progress').getByText('Completed · Review recommended · 4 of 4 activities completed').waitFor();
    }
    if (day.number < days.length) await page.getByRole('link', { name: 'Next: Day ' + (day.number + 1), exact: true }).press('Enter');
  }
  assert.equal(await page.getByRole('link', { name: 'Next: Day 12', exact: true }).count(), 0);
  assert.deepEqual(await state(1), earlierProgress);
  await nav('Flashcards').click();
  await page.locator('#practice-collection').selectOption('through');
  await page.getByText('of ' + cards.length + ' reviewed', { exact: false }).waitFor();
  await page.locator('#practice-domain').selectOption('2.0');
  await page.locator('#practice-topic').selectOption('vulnerabilities');
  await btn('Review difficult cards').click();
  assert.equal(await card.innerText(), sessions[3].cards[0].prompt);
  await page.locator('#practice-domain').selectOption('4.0');
  await page.locator('#practice-topic').selectOption('identity-lifecycle');
  assert.equal(await card.innerText(), sessions[7].cards[0].prompt);
  await nav('Acronym practice').click();
  await page.locator('#practice-domain').selectOption('4.0');
  await page.locator('#practice-topic').selectOption('incident-response');
  await page.locator('#acronym-mode').selectOption('compare');
  await answerMode('compare', false, 11);
  await nav('Topic review').click();
  const logExhibit = page.getByRole('table', { name: 'Synthetic investigation records' });
  await logExhibit.waitFor();
  assert.equal(await logExhibit.locator('tbody tr').count(), 4);

  await page.getByRole('link', { name: 'Acronym reference', exact: true }).click();
  await page.locator('#acronym-search').waitFor();
  assert.equal(await page.locator('.study-table tbody tr').count(), pool.length);
  await page.locator('#acronym-search').fill('revocation');
  const reference = page.locator('.study-table');
  assert.match(await reference.innerText(), /CRL/);
  assert.match(await reference.innerText(), /OCSP/);
  await page.locator('#practice-domain').selectOption('2.0');
  await page.getByText('0 matches', { exact: true }).waitFor();
  await page.locator('#practice-domain').selectOption('');
  await page.locator('#practice-collection').selectOption('completed');
  await page.locator('#acronym-search').fill('');
  assert.equal(await reference.locator('tbody tr').count(), [0, 3, 7].reduce((total, index) => total + sessions[index].acronyms.length, 0));

  for (const [hash, selector] of [
    ['calendar', '.plan-grid'], ['day-1/review', '.study-table'], ['day-2/cards', '#card-prompt'],
    ['day-3/acronyms', '#acronym-prompt'], ['day-2/quiz', '.study-choices'], ['practice/reference', '.study-table'],
    ['day-4/review', '.study-table'], ['day-5/review', '.study-table'], ['day-6/review', '.study-table'], ['day-7/review', '.study-table'],
    ['day-8/review', '.study-table'], ['day-9/review', '.study-table'], ['day-10/review', '.study-table'], ['day-11/review', '.study-table']
  ]) {
    await open(hash);
    await page.locator(selector).first().waitFor();
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 780 });
      for (let i = 0; i < 2; i++) {
        await page.locator('#theme').click();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash + ' at ' + width);
      }
    }
  }
  const otherKeys = [
    storageKey({ certification: 'CompTIA A+ Core 2', exam: '220-1202', series: 'V15' }, 1),
    storageKey({ certification: 'CompTIA Network+', exam: 'N10-009', series: 'V9' }, 1)
  ];
  await page.evaluate(keys => keys.forEach(key => localStorage.setItem(key, 'other-progress')), otherKeys);
  await open('day-1/acronyms');
  page.once('dialog', dialog => dialog.accept());
  await btn('Clear saved acronym results for selected days').click();
  assert.equal((await state(1)).acronyms, undefined);
  assert.ok((await state(1)).read);
  page.once('dialog', dialog => dialog.accept());
  await btn('Reset this day').click();
  assert.deepEqual(await state(1), freshDay());
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), otherKeys), ['other-progress', 'other-progress']);
  assert.deepEqual(errors, []);
  console.log('Passed Security+ browser checks for navigation, review, scoring, persistence, reset, and responsive layouts.');
} finally {
  await browser.close();
}
