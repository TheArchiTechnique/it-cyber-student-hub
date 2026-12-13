// Run against a local strict MkDocs build, including its project prefix when mounted there.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { storageKey, summary, freshDay } from '../docs/assets/javascripts/study-plans/progress.mjs';
import { acronymEntries, acronymModes, acronymQuestions, acronymStatus, matchesAcronym } from '../docs/assets/javascripts/study-plans/recall.mjs';
import { comprehensiveProgress } from '../docs/assets/javascripts/study-plans/comprehensive.mjs';

const files = new URL('../docs/assets/data/study-plans/sy0-701/', import.meta.url);
const read = async filename => JSON.parse(await readFile(new URL(filename, files), 'utf8'));
const plan = await read('plan.json');
const days = plan.days.filter(day => day.session);
const sessions = await Promise.all(days.map(day => read(day.session)));
const sessionMap = new Map(days.map(({ number }, index) => [number, sessions[index]]));
const acronymReference = await read(plan.acronymReference);
const finalDay = sessions.at(-1);
const ids = [4, 5, 4, 9, 6].flatMap((count, index) => Array.from({ length: count }, (_, i) => (index + 1) + '.' + (i + 1)));
assert.deepEqual(Object.keys(plan.objectives), ids);
assert.deepEqual(plan.domains.map(domain => domain.weight), [12, 22, 18, 28, 20]);
assert.deepEqual(plan.days.map(day => day.number), Array.from({ length: 14 }, (_, i) => i + 1));
assert.deepEqual(new Set(plan.days.slice(0, 13).flatMap(day => day.objectives)), new Set(ids));
assert.deepEqual(days.map(day => day.number), Array.from({ length: 14 }, (_, i) => i + 1));
assert.deepEqual(days.slice(3, 13).map(day => [day.minutes, day.objectives]), [
  [80, ['2.3', '2.4']], [90, ['2.5', '4.1']], [85, ['3.1', '3.2']], [85, ['3.1', '3.3', '3.4']],
  [75, ['4.6']], [90, ['4.3', '4.4']], [95, ['4.2', '4.5', '4.7']], [85, ['4.8', '4.9']],
  [90, ['5.1', '5.2', '5.4']], [85, ['5.3', '5.5', '5.6']]
]);
assert.deepEqual(new Set(sessions.slice(0, 13).flatMap(session => session.review.map(item => item.objective))), new Set(ids));
assert.deepEqual(days.at(-1).objectives, ids);
assert.equal(days.at(-1).minutes, 90);
assert.deepEqual(finalDay.review.map(item => plan.objectives[item.objective].domain), plan.domains.map(domain => domain.id));
assert.deepEqual(plan.domains.map(domain => finalDay.quiz.filter(q => plan.objectives[q.objective].domain === domain.id).length), [4, 6, 5, 9, 6]);
assert.deepEqual(new Set(finalDay.quiz.map(q => q.objective)), new Set(ids));
assert.equal(finalDay.cards.length + finalDay.acronyms.length, 0);
const pool = acronymEntries(plan, sessionMap, acronymReference);
const core = pool.filter(entry => entry.tier === 'Core');
const supporting = pool.filter(entry => entry.tier === 'Supporting');
const referenceOnly = pool.filter(entry => entry.tier === 'Reference only');
const byDay = Map.groupBy(core, entry => entry.studyDay);
for (const [number, session] of sessionMap) session.coreAcronyms = byDay.get(number) || [];
assert.ok(core.length && supporting.length && referenceOnly.length);
assert.equal(byDay.size, 13);
for (const entry of core) {
  assert.ok(plan.days[entry.studyDay - 1].objectives.includes(entry.objective), entry.id);
  assert.ok(entry.usage?.trim(), entry.id);
}
const comparisons = sessions.flatMap(session => session.comparisons).concat(acronymReference.comparisons);
const cards = sessions.flatMap(session => session.cards);
const unique = (items, key) => assert.equal(new Set(items.map(item => item[key])).size, items.length, key);
unique(cards, 'id');
unique(cards, 'prompt');
const flashcardFormats = Map.groupBy(cards, card => card.type);
assert.ok(flashcardFormats.get('definition').length + flashcardFormats.get('function').length > cards.length / 2);
assert.ok(cards.every(card => card.prompt.trim() && card.answer.trim() && card.prompt !== card.answer));
assert.deepEqual(new Set(cards.map(card => card.objective)), new Set(ids));
unique(pool, 'id');
unique(comparisons, 'id');
const quiz = sessions.flatMap(session => session.quiz);
unique(quiz, 'id');
unique(quiz, 'prompt');
const published = Object.entries(acronymReference.official);
assert.equal(published.length, 321);
assert.equal(published.flatMap(([, entries]) => entries).length, 327);
const acronymForm = value => value.replace(/[.\s-]/g, '').toLowerCase();
for (const [abbreviation, entries] of published) {
  for (const id of entries) {
    const item = pool.find(entry => entry.id === id);
    assert.ok(item?.purpose && item.expansion && item.origin === 'Published acronym list', abbreviation);
    assert.ok([item.abbreviation, ...item.alternateLabels].some(value => acronymForm(value) === acronymForm(abbreviation)));
  }
}
for (const group of Map.groupBy(pool, entry => acronymForm(entry.abbreviation)).values()) {
  if (group.length < 2) continue;
  assert.ok(group.every(entry => entry.cue?.trim()), group[0].abbreviation);
  unique(group, 'cue');
  unique(group, 'expansion');
}
for (const item of pool) {
  assert.ok(plan.objectives[item.objective] && plan.topics[item.topic] && item.purpose.trim() && item.clue.trim(), item.id);
}
for (const { answer, options } of acronymReference.comparisons) {
  assert.ok(pool.some(entry => entry.id === answer && entry.day === 'reference'));
  assert.ok(options.includes(answer) && options.every(id => pool.some(entry => entry.id === id)));
}
function completedDay(session) {
  return {
    ...freshDay(), read: true,
    cards: Object.fromEntries(session.cards.map(card => [card.id, 'seen'])),
    acronyms: Object.fromEntries(session.coreAcronyms.map(entry => [entry.id, { expand: true }])),
    lastQuiz: Object.fromEntries(session.quiz.map(question => [question.id, question.answers[0]]))
  };
}
for (const [i, session] of sessions.entries()) {
  const day = days[i];
  assert.equal(Object.values(session.minutes).reduce((total, value) => total + value, 0), day.minutes);
  if (!session.comprehensive) {
    assert.ok(session.cards.length >= 25 && session.cards.length <= 40);
    for (const items of [session.review, session.cards, session.quiz]) {
      assert.deepEqual(new Set(items.map(item => item.objective)), new Set(day.objectives));
    }
  }
  for (const item of [...session.cards, ...session.acronyms]) {
    assert.ok(day.objectives.includes(item.objective) && plan.topics[item.topic], item.id);
  }
  for (const { table } of session.review) {
    if (table) assert.ok(table.rows.every(row => row.length === table.headers.length && row.every(cell => cell.trim())));
  }
  for (const q of session.quiz) {
    assert.equal(q.answers.length, 1, q.id);
    assert.equal(q.distractors.length, 3, q.id);
    assert.ok(q.explanation.trim(), q.id);
    assert.equal(new Set([...q.answers, ...q.distractors].map(answer => answer.trim().toLowerCase())).size, 4, q.id);
  }
  for (const { answer, options } of session.comparisons) {
    assert.ok(options.includes(answer));
    assert.ok(session.acronyms.some(entry => entry.id === answer));
    assert.equal(options.length, new Set(options).size);
    assert.ok(options.every(id => pool.some(entry => entry.id === id && entry.day <= day.number)));
  }
  const dailyComparison = acronymQuestions(pool.filter(entry => entry.day === day.number), comparisons, pool, 'compare');
  assert.equal(dailyComparison.length, session.comparisons.length);
  assert.equal(summary(session, freshDay()).status, 'Not started');
  const completed = completedDay(session);
  if (session.comprehensive) {
    assert.equal(summary(session, completed).complete, false);
    completed.responses = Object.fromEntries(session.comprehensive.checklist.map(([id]) => [id, true]));
    assert.equal(summary(session, { ...completed, lastQuiz: null }).complete, false);
  }
  assert.equal(summary(session, completed).status, 'Completed');
  assert.equal(summary(session, completed).score, session.quiz.length);
}
const historic = completedDay(sessions[0]);
historic.cards[sessions[0].cards[0].id] = 'review';
const { domains: observed, quizzes, incomplete } = comprehensiveProgress(plan, sessionMap, day => {
  if (day === 1) return historic;
  if (day === 'reference') return { ...freshDay(), acronyms: { 'mac-authentication': { 'typed-expansion': false } } };
  return freshDay();
}, pool);
assert.equal(incomplete.length, 12);
assert.equal(quizzes.length, 0);
assert.equal(observed.get('1.0').difficult, 1);
assert.equal(observed.get('1.0').acronymMissed, 0);
assert.equal(observed.get('1.0').acronymMastered, 0);
assert.ok(!observed.get('1.0').objectives.has('1.4'));
assert.equal(acronymStatus({ expand: true }), 'reviewed');
assert.equal(acronymStatus({ expand: true, purpose: false }), 'reviewed');
assert.equal(acronymStatus({ 'typed-abbreviation': true, purpose: false }), 'unreviewed');
assert.equal(acronymStatus({ expand: false }), 'missed');
assert.equal(acronymStatus({ 'typed-expansion': false }), 'missed');
assert.equal(acronymStatus({ 'typed-expansion': 'revealed', 'typed-abbreviation': true }), 'revealed');
assert.equal(acronymStatus({ 'typed-expansion': true, expand: false }), 'mastered');
const promoted = core.find(entry => entry.day === 'reference');
const promotedSession = sessionMap.get(promoted.studyDay);
const legacyDay = completedDay(promotedSession);
delete legacyDay.acronyms[promoted.id];
const formerReferenceRecord = { ...freshDay(), acronyms: { [promoted.id]: { 'typed-expansion': true } } };
const promotedRead = day => day === 'reference' ? formerReferenceRecord : legacyDay;
assert.equal(summary(promotedSession, legacyDay, promotedRead).complete, true);
assert.equal(summary(promotedSession, legacyDay, promotedRead).mastered, 1);
assert.equal(summary(promotedSession, legacyDay, () => freshDay()).activities.acronyms, false);
assert.equal(observed.get('5.0').reviewed, 0);
assert.equal(observed.get('5.0').objectives.size, 0);
const lossExamples = [
  [sessions[11], 'risk-math-sle', 240000 * 0.15, ''],
  [sessions[11], 'risk-math-ale', 28000 / 4, ' per year'],
  [sessions[11], 'risk-math-combined', 150000 * 0.4 * 2, ' per year'],
  [finalDay, 'final-annual-loss', 80000 * 0.3 / 2, ' per year']
];
for (const [session, id, result, units] of lossExamples) {
  assert.equal(session.quiz.find(q => q.id === id).answers[0], '$' + result.toLocaleString('en-US') + units);
}
for (const [id, result] of [['loss-factor-example', 60000 * 0.2], ['loss-annual-example', 9000 * 0.5]]) {
  assert.ok(sessions[11].cards.find(card => card.id === id).answer.includes('$' + result.toLocaleString('en-US')));
}
for (const mode of Object.keys(acronymModes)) {
  const questions = acronymQuestions(pool, comparisons, pool, mode);
  const expected = mode === 'compare' ? comparisons.length : pool.length;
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
const reverse = acronymQuestions(pool, comparisons, pool, 'reverse');
const term = (id, prompt = 'typed-expansion') => (prompt === 'typed-expansion' ? typed : reverse).find(question => question.entry.id === id);
assert.ok(!matchesAcronym(term('sha'), 'Secure Hashing Algorithm'));
assert.ok(matchesAcronym(term('bcp'), 'Business Continuity Planning'));
assert.ok(!matchesAcronym(term('phi'), 'Personal Health Information'));
assert.ok(matchesAcronym(term('toctou'), 'Time-of-check / time-of-use'));
assert.ok(matchesAcronym(term('toctou'), 'Time-of-check to time-of-use'));
assert.ok(matchesAcronym(term('aaa'), 'authentication,authorization &    accounting'));
assert.ok(!matchesAcronym(term('aaa'), 'authentication, accounting and authorization'));
assert.ok(matchesAcronym(term('mfa'), 'Multi-Factor Authentication'));
assert.ok(matchesAcronym(term('cia'), 'Confidentiality, Integrity, Availability'));
assert.ok(matchesAcronym(term('crc'), 'Cyclical Redundancy Check'));
assert.ok(matchesAcronym(term('hvac'), 'Heating, Ventilation, Air Conditioning'));
assert.ok(matchesAcronym(term('ups'), 'Uninterruptable Power Supply'));
assert.ok(!matchesAcronym(term('cve'), 'Common Vulnerability Enumeration'));
assert.ok(!matchesAcronym(term('sftp'), 'Secured File Transfer Protocol'));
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
assert.ok(matchesAcronym(term('opsec'), 'Operational Security'));
assert.ok(!matchesAcronym(term('rbac'), 'Rule-based Access Control'));
assert.ok(matchesAcronym(term('rbac-rule'), 'Rule-based Access Control'));
assert.ok(!matchesAcronym(term('mac-authentication'), 'Media Access Control'));
assert.ok(matchesAcronym(term('mttr-recover'), 'Mean Time to Recover'));
assert.ok(matchesAcronym(term('ap', 'typed-abbreviation'), 'WAP'));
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

  await page.goto(root.href);
  await page.locator('.hub-page').getByRole('link', { name: 'Security+', exact: true }).click();
  assert.equal(page.url(), certification.href);
  await page.goto(root.href);
  await page.locator('.md-tabs').getByRole('link', { name: 'Certifications', exact: true }).click();
  await page.locator('.hub-page').getByRole('link', { name: 'CompTIA', exact: true }).click();
  await page.locator('.hub-page').getByRole('link', { name: 'Security+', exact: true }).click();
  assert.equal(page.url(), certification.href);
  await page.locator('.hub-page').getByRole('link', { name: 'Start Studying' }).click();
  await page.locator('.hub-page').getByRole('link', { name: 'Acronym Practice', exact: true }).press('Enter');
  await page.locator('#acronym-prompt').waitFor();
  assert.equal(new URL(page.url()).hash, '#practice/acronyms');
  await page.goto(certification.href);
  await page.locator('.hub-page').getByRole('link', { name: 'Acronym Reference', exact: true }).press('Enter');
  await page.locator('#acronym-search').waitFor();
  assert.equal(new URL(page.url()).hash, '#practice/reference');
  await page.goto(certification.href);
  await page.locator('.hub-page').getByRole('link', { name: '14-Day Certification Study Plan' }).press('Enter');
  await page.locator('.plan-grid').waitFor();
  assert.equal(await page.locator('.plan-grid article').count(), 14);
  assert.equal(await page.locator('.plan-grid a.open').count(), days.length);
  assert.equal(await page.getByText('Scheduled only', { exact: false }).count(), 0);
  await page.getByRole('link', { name: 'Open Day 1', exact: true }).press('Enter');
  const firstReading = page.locator('#view a').filter({ hasText: /^1\.1 / }).first();
  await firstReading.click();
  const target = new URL(plan.objectives['1.1'].reading, app);
  assert.equal(page.url(), target.href);
  await page.locator('[id="' + target.hash.slice(1) + '"]').waitFor();
  await page.goBack();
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
  assert.equal(await page.locator('#card-answer').count(), 0);
  await card.click();
  assert.equal(await page.locator('#card-answer').innerText(), first.answer);
  assert.equal((await state(1)).cards[first.id], 'seen');
  await btn('Show front').press('Enter');
  assert.equal(await page.locator('#card-answer').count(), 0);
  assert.equal(await card.innerText(), first.prompt);
  await card.press('ArrowRight');
  assert.notEqual(await card.innerText(), first.prompt);
  await card.press('ArrowLeft');
  await btn('Reveal answer').click();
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
  await btn('Review difficult cards').click();
  await page.getByText('No cards match these filters.', { exact: false }).waitFor();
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

  const acronymPrompt = page.locator('#acronym-prompt');
  const input = page.locator('#acronym-response');
  const feedback = page.locator('.acronym-card .feedback');
  const practiceTier = page.locator('#practice-tier');
  const recallMode = page.locator('#acronym-mode');
  const currentAcronym = async entries => {
    const prompt = await acronymPrompt.innerText();
    const question = typed.find(q => q.prompt === prompt && entries.includes(q.entry));
    assert.ok(question, prompt);
    assert.equal(await input.inputValue(), '');
    assert.equal(await feedback.count(), 0);
    assert.equal(await page.locator('.acronym-card input[type=radio]').count(), 0);
    const accessiblePage = await page.locator('#view').ariaSnapshot();
    assert.ok(!accessiblePage.toLowerCase().includes(question.answer.toLowerCase()), question.answer);
    return question;
  };
  const answer = async (entries, wrong = false) => {
    const question = await currentAcronym(entries);
    await input.fill(wrong ? 'incorrect response' : '  ' + question.answer.toUpperCase().replace(/ and /gi, ' & ') + '  ');
    await input.press('Enter');
    assert.match(await feedback.innerText(), wrong ? /^Incorrect\./ : /^Correct\./);
    assert.ok((await feedback.innerText()).includes(question.answer));
    assert.ok((await feedback.innerText()).includes(question.entry.purpose));
    if (question.entry.usage) assert.ok((await feedback.innerText()).includes(question.entry.usage));
    return question;
  };
  const finishCollection = async day => {
    const entries = byDay.get(day);
    for (let i = 0; i < entries.length; i++) {
      await answer(entries);
      await btn(i + 1 < entries.length ? 'Next acronym' : 'Finish session').click();
    }
  };
  const completePractice = async day => {
    const session = sessionMap.get(day);
    await btn('Mark review complete').press('Enter');
    await nav('Flashcards').press('Enter');
    for (let index = 0; index < session.cards.length; index++) {
      await btn('Reveal answer').click();
      if (index === 0) await btn('Mark as needs review').click();
      else if (index + 1 < session.cards.length) await btn('Next card').click();
    }
    await nav('Acronym practice').press('Enter');
    await finishCollection(day);
  };

  await open('day-1/acronyms');
  assert.equal(await recallMode.inputValue(), 'typed');
  assert.equal(await practiceTier.inputValue(), 'Core');
  await btn('Check Answer').click();
  assert.equal(await feedback.count(), 0);
  const missed = await answer(byDay.get(1), true);
  await page.locator('.acronym-card').dispatchEvent('submit');
  await page.getByText(/^0 of 1 recalled this session/).waitFor();
  await btn('Next acronym').click();
  const revealed = await currentAcronym(byDay.get(1));
  await btn('Reveal Answer').click();
  assert.match(await feedback.innerText(), /^Answer revealed\./);
  assert.ok((await feedback.innerText()).includes(revealed.answer));
  await page.reload();
  await btn('Review missed acronyms').click();
  for (let i = 0; i < 2; i++) {
    await answer([missed.entry, revealed.entry]);
    await btn(i === 0 ? 'Next acronym' : 'Finish session').click();
  }
  assert.equal((await state(1)).acronyms[missed.entry.id][missed.id], true);
  assert.equal((await state(1)).acronyms[revealed.entry.id][revealed.id], true);
  await page.locator('#acronym-set').selectOption('all');
  await finishCollection(1);
  await page.getByText(byDay.get(1).length + ' core acronyms mastered', { exact: false }).first().waitFor();

  // Exercise the default recall interaction and an answer flip in each domain.
  for (const [day, domain] of [[1, '1.0'], [4, '2.0'], [6, '3.0'], [8, '4.0'], [12, '5.0']]) {
    await open('day-' + day + '/acronyms?domain=' + domain);
    const sample = byDay.get(day).filter(entry => plan.objectives[entry.objective].domain === domain);
    await answer(sample);
    await open('day-' + day + '/cards?domain=' + domain);
    const front = await card.innerText();
    const item = sessionMap.get(day).cards.find(entry => entry.prompt === front);
    assert.ok(item);
    assert.equal(await page.locator('#card-answer').count(), 0);
    await btn('Reveal answer').click();
    assert.equal(await page.locator('#card-answer').innerText(), item.answer);
    await btn('Show front').click();
    assert.equal(await card.innerText(), front);
  }

  await open('day-1/quiz');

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
  const throughTotal = sessions[0].cards.length + sessions[1].cards.length;
  await page.getByText(sessions[0].cards.length + ' of ' + throughTotal + ' reviewed', { exact: false }).waitFor();

  // Finish representative days alongside existing progress, then grade every subsequent quiz.
  const earlierProgress = await state(1);
  await nav('Topic review').click();
  const readingLinks = new Set(['1.1', '1.2', '1.3']);
  const resourceLinks = new Set(['objectives']);
  for (const day of days.slice(1)) {
    await page.getByRole('heading', { name: 'Day ' + day.number + ' · ' + day.title }).waitFor();
    const session = sessionMap.get(day.number);
    if (!session.comprehensive) {
      await page.getByRole('heading', { name: 'Review the objectives' }).waitFor();
      for (const id of day.objectives) {
        const name = id + ' ' + plan.objectives[id].name;
        const rendered = await page.getByRole('link', { name, exact: true }).first().getAttribute('href');
        assert.equal(new URL(rendered, page.url()).href, new URL(plan.objectives[id].reading, app).href);
        readingLinks.add(id);
      }
      for (const key of day.resources) {
        const [name, path] = plan.resources[key];
        const rendered = await page.getByRole('link', { name, exact: true }).first().getAttribute('href');
        assert.equal(new URL(rendered, page.url()).href, new URL(path, root).href);
        resourceLinks.add(key);
      }
      for (const [name, url] of session.sources) {
        assert.equal(await page.getByRole('link', { name, exact: true }).getAttribute('href'), url);
      }
      await nav('Flashcards').press('Enter');
      await card.waitFor();
      assert.equal(await page.locator('#practice-collection').inputValue(), String(day.number));
      await nav('Acronym practice').press('Enter');
      await currentAcronym(byDay.get(day.number));
      await nav('Topic review').click();
    }
    if (day.number === 4) await completePractice(4);
    if (day.number === 8) await completePractice(8);
    await nav('Knowledge check').press('Enter');
    const { quiz } = sessions[day.number - 1];
    for (const [index, question] of quiz.entries()) {
      const selected = day.number === 14 && index === 0 ? question.distractors[0] : question.answers[0];
      await page.locator('#answer-' + question.id).getByRole('radio', { name: selected, exact: true }).check();
    }
    await btn('Check answers').press('Enter');
    const score = day.number === 14 ? quiz.length - 1 : quiz.length;
    assert.equal(await page.locator('#quiz-score').innerText(), 'Last attempt: ' + score + ' of ' + quiz.length + ' correct');
    if ([4, 8].includes(day.number)) {
      await page.reload();
      await page.locator('#day-progress').getByText('Completed · Review recommended · 4 of 4 activities completed').waitFor();
    }
    if (day.number < days.length) await page.getByRole('link', { name: 'Next: Day ' + (day.number + 1), exact: true }).press('Enter');
  }
  assert.deepEqual(readingLinks, new Set(ids));
  assert.deepEqual(resourceLinks, new Set(Object.keys(plan.resources)));
  assert.equal(await page.getByRole('link', { name: /^Next: Day/ }).count(), 0);
  assert.deepEqual(await state(1), earlierProgress);
  await nav('Flashcards').click();
  await page.locator('#practice-collection').waitFor();
  assert.equal(await page.locator('#practice-collection').inputValue(), 'all');
  await page.getByText('of ' + cards.length + ' reviewed', { exact: false }).waitFor();
  await page.locator('#practice-domain').selectOption('2.0');
  await page.locator('#practice-topic').selectOption('vulnerabilities');
  await btn('Review difficult cards').click();
  assert.equal(await card.innerText(), sessions[3].cards[0].prompt);
  await page.locator('#practice-domain').selectOption('4.0');
  await page.locator('#practice-topic').selectOption('identity-lifecycle');
  assert.equal(await card.innerText(), sessions[7].cards[0].prompt);
  await open('day-11/acronyms');
  await page.locator('#practice-domain').selectOption('4.0');
  await page.locator('#practice-topic').selectOption('incident-response');
  await currentAcronym(byDay.get(11).filter(entry => entry.topic === 'incident-response'));
  const beforeOptional = await state(11);
  await recallMode.selectOption('reverse');
  const reversePrompt = await acronymPrompt.innerText();
  const reverseQuestion = reverse.find(q => q.prompt === reversePrompt && q.entry.studyDay === 11);
  assert.ok(reverseQuestion);
  await input.fill('incorrect expansion');
  await btn('Check Answer').press('Enter');
  assert.match(await feedback.innerText(), /^Incorrect\./);
  assert.equal(await feedback.locator('strong').innerText(), reverseQuestion.answer + ' · ' + reverseQuestion.entry.expansion);
  await btn('Review missed acronyms').click();
  assert.equal(await recallMode.inputValue(), 'typed');
  assert.ok(await recallMode.isDisabled());
  await page.getByText('No acronyms match these filters', { exact: true }).waitFor();
  await page.locator('#acronym-set').selectOption('all');
  for (const mode of ['purpose', 'compare']) {
    await recallMode.selectOption(mode);
    const text = await acronymPrompt.innerText();
    const question = acronymQuestions(byDay.get(11), comparisons, pool, mode).find(q => q.prompt === text);
    assert.ok(question, text);
    await page.locator('.acronym-card').getByRole('radio', { name: question.answer, exact: true }).check();
    await btn('Check Answer').press('Enter');
    assert.match(await feedback.innerText(), /^Correct\./);
  }
  await recallMode.selectOption('typed');
  await currentAcronym(byDay.get(11).filter(entry => entry.topic === 'incident-response'));
  assert.deepEqual(await state(11), beforeOptional);
  await nav('Topic review').click();
  const logExhibit = page.getByRole('table', { name: 'Synthetic investigation records' });
  await logExhibit.waitFor();
  assert.equal(await logExhibit.locator('tbody tr').count(), 4);

  await page.getByRole('link', { name: 'Complete acronym reference', exact: true }).click();
  await page.locator('#acronym-search').waitFor();
  const reference = page.locator('.study-table');
  assert.equal(await reference.locator('tbody tr').count(), pool.length);
  await page.locator('#acronym-search').fill('revocation');
  assert.match(await reference.innerText(), /CRL/);
  assert.match(await reference.innerText(), /OCSP/);
  await page.locator('#practice-domain').selectOption('2.0');
  await page.getByText('0 matches', { exact: true }).waitFor();
  await page.locator('#practice-domain').selectOption('');
  await page.locator('#acronym-search').fill('');
  await page.locator('#acronym-tier').selectOption('Reference only');
  assert.equal(await reference.locator('tbody tr').count(), referenceOnly.length);
  await page.locator('#acronym-tier').selectOption('');
  await page.locator('#acronym-search').fill('XSRF');
  await reference.getByText('CSRF / XSRF', { exact: true }).waitFor();

  await open('day-14/acronyms');
  assert.equal(await practiceTier.inputValue(), 'Core');
  assert.equal(await page.locator('#practice-collection').inputValue(), 'all');
  assert.equal(await page.locator('.acronym-card .muted').innerText(), '1 of ' + core.length);
  await currentAcronym(core);
  await practiceTier.selectOption('Supporting');
  assert.equal(await page.locator('#practice-topic option[value="endpoint-controls"]').innerText(), 'Endpoint controls');
  assert.equal(await page.locator('.acronym-card .muted').innerText(), '1 of ' + supporting.length);
  await answer(supporting, true);
  await practiceTier.selectOption('Core');
  await page.locator('#practice-domain').selectOption('1.0');
  const day14Miss = await answer(core, true);
  await nav('Topic review').click();
  const revisit = page.getByText('General Security Concepts · Revisit flagged topics', { exact: true });
  await revisit.click();
  await revisit.locator('..').getByRole('link', { name: 'Missed or revealed core acronyms' }).click();
  assert.equal(await page.locator('#acronym-set').inputValue(), 'missed');
  assert.equal(await page.locator('#practice-domain').inputValue(), '1.0');
  assert.equal(await acronymPrompt.innerText(), day14Miss.prompt);
  await answer([day14Miss.entry]);

  await open('day-14/review');
  const general = page.getByText(/^General Security Concepts · (Revisit flagged topics|Practice recorded|Insufficient practice data)$/);
  await general.click();
  await general.locator('..').getByRole('link', { name: 'Unreviewed core acronyms', exact: true }).click();
  await page.locator('#acronym-set').waitFor();
  assert.equal(await page.locator('#acronym-set').inputValue(), 'unpracticed');
  assert.equal(await page.locator('#practice-domain').inputValue(), '1.0');
  const practiceState = new Map(await Promise.all(
    [...new Set(core.map(entry => entry.day))].map(async day => [day, await state(day)])
  ));
  const unpracticed = core.filter(entry => plan.objectives[entry.objective].domain === '1.0' &&
    acronymStatus(practiceState.get(entry.day)?.acronyms?.[entry.id]) === 'unreviewed');
  assert.ok(unpracticed.length > 0);
  await currentAcronym(unpracticed);
  assert.equal(await page.locator('.acronym-card .muted').innerText(), '1 of ' + unpracticed.length);

  await open('day-14/review');
  await page.getByText('Incomplete study days · 10', { exact: true }).waitFor();
  await page.getByText('Knowledge checks to revisit · 1', { exact: true }).click();
  await page.getByRole('link', { name: 'Day 14 knowledge check · 29 of 30 correct' }).waitFor();
  await page.getByText('Security Operations · 28%', { exact: true }).click();
  await page.getByRole('table', { name: 'Security Operations comparisons' }).waitFor();
  await page.getByRole('link', { name: 'Flashcards in this domain', exact: true }).click();
  await page.locator('#practice-domain').waitFor();
  assert.equal(await page.locator('#practice-domain').inputValue(), '4.0');
  assert.equal(await page.locator('#card-set').inputValue(), 'all');

  // Seed completion only for earlier sessions already exercised by the shared day workflow.
  const priorDays = days.slice(0, 13).filter(day => ![1, 4, 8].includes(day.number));
  const refRecord = await state('reference') || freshDay();
  refRecord.acronyms ||= {};
  const records = priorDays.map(day => {
    const session = sessionMap.get(day.number);
    const record = completedDay(session);
    for (const term of session.coreAcronyms.filter(entry => entry.day === 'reference')) {
      refRecord.acronyms[term.id] ||= record.acronyms[term.id];
      delete record.acronyms[term.id];
    }
    return [storageKey(plan, day.number), record];
  });
  records.push([storageKey(plan, 'reference'), refRecord]);
  await page.evaluate(entries => entries.forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value))), records);
  await open('day-14/review');
  await page.reload();
  await page.getByText('Days 1–13 are complete.', { exact: true }).waitFor();
  const checks = page.getByRole('checkbox');
  assert.equal(await checks.count(), finalDay.comprehensive.checklist.length);
  for (const checkbox of await checks.all()) await checkbox.check();
  await page.reload();
  await page.locator('#day-progress').getByText('Completed · Review recommended · 2 of 2 activities completed').waitFor();
  assert.equal(await page.locator('input[type=checkbox]:checked').count(), finalDay.comprehensive.checklist.length);
  await page.getByRole('link', { name: 'Return to study calendar' }).click();
  await page.getByText('14 of 14 days completed', { exact: false }).waitFor();
  await page.getByRole('link', { name: 'Open Day 14', exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await btn('Reset this day').click();
  assert.deepEqual(await state(14), freshDay());
  assert.deepEqual(await state(1), earlierProgress);
  assert.deepEqual(await state('reference'), refRecord);

  for (const [hash, selector] of [
    ['calendar', '.plan-grid'], ['day-1/review', '.study-table'], ['day-2/cards', '#card-prompt'],
    ['day-3/acronyms', '#acronym-prompt'], ['day-2/quiz', '.study-choices'], ['practice/reference', '.study-table'],
    ['day-4/review', '.study-table'], ['day-5/review', '.study-table'], ['day-6/review', '.study-table'], ['day-7/review', '.study-table'],
    ['day-8/review', '.study-table'], ['day-9/review', '.study-table'], ['day-10/review', '.study-table'], ['day-11/review', '.study-table'],
    ['day-12/review', '.study-table'], ['day-13/review', '.study-table'], ['day-14/review', 'input[type=checkbox]']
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
  await page.getByText('Saved results', { exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await btn('Clear saved results for matching acronyms').click();
  assert.equal((await state(1)).acronyms, undefined);
  assert.ok((await state(1)).read);
  await nav('Topic review').click();
  page.once('dialog', dialog => dialog.accept());
  await btn('Reset this day').click();
  assert.deepEqual(await state(1), freshDay());
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), otherKeys), ['other-progress', 'other-progress']);
  assert.deepEqual(errors, []);

  const recovery = await browser.newContext();
  try {
    const tab = await recovery.newPage();
    const errors = [];
    tab.on('pageerror', error => errors.push(error.message));
    const go = hash => tab.goto(new URL('#' + hash, app).href);
    await go('day-99/review');
    await tab.getByRole('heading', { name: 'Study calendar' }).waitFor();
    const [firstQuestion, secondQuestion] = sessionMap.get(1).quiz;
    const [firstCard, secondCard] = sessionMap.get(1).cards;
    const values = {
      read: true,
      cards: { [firstCard.id]: 'known', [secondCard.id]: null },
      acronyms: { cia: { 'typed-expansion': true }, aaa: null },
      flags: { '1.1': true, 'removed-id': true },
      responses: null,
      lastQuiz: { [firstQuestion.id]: firstQuestion.answers[0], [secondQuestion.id]: {} }
    };
    await tab.evaluate(({ day1, day2, values }) => {
      localStorage.setItem(day1, JSON.stringify(values));
      localStorage.setItem(day2, '{invalid JSON');
    }, { day1: storageKey(plan, 1), day2: storageKey(plan, 2), values });
    await go('day-1/quiz');
    await tab.reload();
    await tab.getByText('Some saved progress could not be read.', { exact: false }).waitFor();
    await tab.locator('#day-progress').getByText('1 of 4 activities completed', { exact: false }).waitFor();
    const recovered = tab.locator('#answer-' + firstQuestion.id).getByRole('radio', { name: firstQuestion.answers[0], exact: true });
    assert.ok(await recovered.isChecked() && await recovered.isEnabled());
    assert.equal(await tab.locator('#quiz-score').count(), 0);
    assert.deepEqual(JSON.parse(await tab.evaluate(key => localStorage.getItem(key), storageKey(plan, 1))), values);
    await go('day-1/cards?set=known');
    await tab.locator('#card-prompt').getByText(firstCard.prompt, { exact: true }).waitFor();
    await go('day-2/review');
    await tab.getByRole('heading', { name: 'Review the objectives' }).waitFor();
    await tab.getByRole('button', { name: 'Mark review complete', exact: true }).click();
    await tab.close();

    const reopened = await recovery.newPage();
    reopened.on('pageerror', error => errors.push(error.message));
    await reopened.route(/acronym-reference\.json$/, route => {
      const { contexts, comparisons, ...withoutOptionalData } = acronymReference;
      return route.fulfill({ json: withoutOptionalData });
    });
    await reopened.route(/sy0-701\/day-2\.json$/, route => {
      const { sources, ...withoutSources } = sessionMap.get(2);
      return route.fulfill({ json: withoutSources });
    });
    await reopened.goto(new URL('#day-2/review', app).href);
    await reopened.getByRole('button', { name: 'Mark review unread', exact: true }).waitFor();
    await reopened.goto(new URL('#day-1/acronyms', app).href);
    await reopened.locator('#acronym-prompt').waitFor();
    await reopened.getByText('1 of ' + byDay.get(1).length + ' core acronyms mastered', { exact: false }).first().waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await recovery.close();
  }

  const restricted = await browser.newContext();
  try {
    await restricted.addInitScript(() => {
      for (const method of ['getItem', 'setItem', 'removeItem']) {
        Storage.prototype[method] = () => { throw new DOMException('Storage blocked', 'SecurityError'); };
      }
    });
    const tab = await restricted.newPage();
    const restrictedErrors = [];
    tab.on('pageerror', error => restrictedErrors.push(error.message));
    await tab.goto(new URL('#day-1/review', app).href);
    await tab.getByRole('button', { name: 'Mark review complete', exact: true }).click();
    await tab.getByText('Browser storage is unavailable.', { exact: false }).waitFor();
    await tab.getByRole('link', { name: 'Return to study calendar', exact: true }).click();
    await tab.getByRole('link', { name: 'Open Day 1', exact: true }).click();
    await tab.locator('#day-progress').getByText('1 of 4 activities completed', { exact: false }).waitFor();
    assert.deepEqual(restrictedErrors, []);
  } finally {
    await restricted.close();
  }
  console.log('Passed Security+ browser checks for navigation, review, scoring, persistence, reset, and responsive layouts.');
} finally {
  await browser.close();
}
