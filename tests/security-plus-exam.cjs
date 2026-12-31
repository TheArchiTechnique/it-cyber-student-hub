const assert = require('node:assert/strict');
const exam = require('../docs/assets/data/practice-tests/security-plus.json');
const bank = require('../docs/assets/data/practice-tests/security-plus-questions.json');
const plan = require('../docs/assets/data/study-plans/sy0-701/plan.json');
const { questions } = bank;
const question = id => questions.find(q => q.id === id);

const coverage = {
  '1.1': 2, '1.2': 3, '1.3': 2, '1.4': 4,
  '2.1': 2, '2.2': 3, '2.3': 5, '2.4': 6, '2.5': 4,
  '3.1': 4, '3.2': 5, '3.3': 3, '3.4': 4,
  '4.1': 3, '4.2': 2, '4.3': 3, '4.4': 3, '4.5': 4, '4.6': 4, '4.7': 1, '4.8': 3, '4.9': 2,
  '5.1': 4, '5.2': 4, '5.3': 3, '5.4': 3, '5.5': 2, '5.6': 2
};
const { domains, objectives } = exam;

function validateRiskCalculations() {
  const keyedText = q => q.choices.find(c => c.id === q.correct[0]).text;
  const amount = text => Number(text.replace(/[^0-9]/g, ''));
  assert.equal(amount(keyedText(question('sec-077'))), 180000 * 0.40 / 3);

  const loss = question('sec-078');
  const [values, factors, rates] = loss.exhibits[0].rows;
  const annualLoss = col => amount(values[col]) * amount(factors[col]) / 100 * Number(rates[col]);
  assert.equal(amount(keyedText(loss)), annualLoss(1) - annualLoss(2));

  const recovery = question('sec-080');
  const minutes = time => {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
  };
  const outage = minutes('13:30');
  const eligible = recovery.exhibits[0].rows.filter(([, record, restored]) =>
    minutes(record) >= outage - 20 && minutes(restored) <= outage + 90);
  assert.deepEqual(eligible.map(([site]) => site + ' recovery site'), [keyedText(recovery)]);
}

function validateCoverage(E) {
  validateRiskCalculations();
  assert.deepEqual(E.validateBank(exam, bank), []);
  assert.equal(E.certificationAvailability(exam, bank).available, true);
  assert.deepEqual(Object.keys(coverage), objectives.map(o => o.id));
  assert.equal(exam.certificationMode.maximumQuestions, 90);
  assert.deepEqual([exam.certificationMode.questionCount, exam.certificationMode.minutes, exam.questionBankTarget], [90, 90, 90]);
  assert.deepEqual(exam.domains.map(d => d.weight), [12, 22, 18, 28, 20]);
  assert.deepEqual(exam.domains.map(d => d.bankTarget), [11, 20, 16, 25, 18]);
  assert.ok(exam.domains.every(d => !d.pbqTarget));
  assert.deepEqual(E.allocateDomains(exam.domains, 90).map(d => d.count), exam.domains.map(d => d.bankTarget));
  assert.deepEqual(exam.objectives.map(o => o.id), Object.keys(plan.objectives));
  assert.equal(questions.length, 90);
  assert.deepEqual(questions.map(q => q.id), Array.from({ length: 90 }, (_, i) => 'sec-' + String(i + 1).padStart(3, '0')));
  assert.equal(new Set(questions.map(q => q.stem.trim().toLowerCase())).size, questions.length);
  assert.equal(new Set(questions.map(q => JSON.stringify(q.choices.map(c => c.text).sort()))).size, questions.length);
  assert.equal(questions.flatMap(q => q.choices).length, 379);
  assert.deepEqual(exam.domains.map(d => {
    const items = questions.filter(q => q.domain === d.id);
    return [items.length, items.filter(q => q.type === 'multiple').length, items.filter(q => q.exhibits).length];
  }), [[11, 2, 2], [20, 4, 7], [16, 4, 6], [25, 5, 8], [18, 4, 5]]);
  for (const [id, count] of Object.entries(coverage)) {
    assert.equal(questions.filter(q => q.objectives[0] === id).length, count, id);
  }
  for (const q of questions) {
    const [id] = q.objectives;
    const slug = plan.objectives[id].reading.split('#')[1];
    assert.equal(q.domain, plan.objectives[id].domain);
    assert.equal(q.selectCount, q.type === 'multiple' ? 2 : 1);
    if (q.type === 'multiple') assert.match(q.stem, /\bTWO\b/);
    assert.equal(new Set(q.choices.map(c => c.explanation)).size, q.choices.length);
    assert.ok(q.concepts.length);
    assert.equal(q.resources[0].path, 'certifications/comptia/security-plus/objective-breakdown.md#' + slug);
    assert.equal(q.resources[0].title, 'Exam objective ' + id + ' — ' + objectives.find(o => o.id === id).name);
    assert.equal(q.choices.length, q.selectCount === 2 ? 5 : 4);
    assert.ok(q.validation.sources.some(s => s.url === plan.source));
  }
  for (const path of ['https://example.org', '../index.html', 'certifications/comptia/security-plus/study-plan/app/index.html#day-1/cards/../other']) {
    const invalid = structuredClone(bank);
    invalid.questions[0].resources[1].path = path;
    assert.ok(E.validateBank(exam, invalid).some(e => e.includes('Invalid resources')));
  }
  const config = { certification: exam.id, mode: 'practice', domains: domains.map(d => d.id), objectives: objectives.map(o => o.id),
    count: questions.length, showAnswers: true, showExplanations: true, feedback: 'immediate' };
  let seed = 701;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  for (let i = 0; i < 100; i++) {
    const timed = i % 2 === 1;
    const s = E.createSession(exam, bank, timed ? E.certificationConfig(exam) : config, random);
    assert.deepEqual(new Set(s.questionIds), new Set(questions.map(q => q.id)));
    if (timed) assert.equal(E.grade(s, exam, bank), null);
    for (const q of questions) {
      const keys = s.choiceOrder[q.id].filter(id => q.correct.includes(id));
      if (!timed && keys.length > 1) {
        assert.ok(E.answer(s, bank, q.id, keys.slice(0, 1)));
        assert.equal(E.grade(s, exam, bank).rows.find(r => r.id === q.id).correct, false);
      }
      assert.ok(E.answer(s, bank, q.id, keys));
    }
    E.submit(s);
    assert.equal(E.grade(E.restoreSession(s, exam, bank), exam, bank).percentage, 100);
  }
}

function validateScoring(E) {
  const start = 1800000000000;
  const config = E.certificationConfig(exam);
  // Assign outcomes in bank order, independently of the shuffled exam order.
  for (const [correct, byDomain] of [[90, [11, 20, 16, 25, 18]], [0, [0, 0, 0, 0, 0]], [45, [11, 20, 14, 0, 0]]]) {
    const s = E.createSession(exam, bank, config, () => 0.43, start);
    assert.equal(E.restoreSession({ ...s, bankVersion: 'obsolete' }, exam, bank, start), null);
    const expected = new Set(questions.slice(0, correct).map(q => q.id));
    for (const q of questions) {
      const wrong = q.choices.map(c => c.id).filter(id => !q.correct.includes(id)).slice(0, q.selectCount);
      assert.ok(E.answer(s, bank, q.id, expected.has(q.id) ? [...q.correct].reverse() : wrong, start + 1000));
    }
    assert.ok(E.submit(s, start + 1234000));
    assert.equal(E.timeUsed(s), 1234000);
    const score = E.grade(s, exam, bank);
    assert.deepEqual([score.correct, score.incorrect, score.unanswered, score.total, score.percentage],
      [correct, 90 - correct, 0, 90, correct / 90 * 100]);
    assert.deepEqual(new Set(score.rows.filter(r => r.correct).map(r => r.id)), expected);
    assert.deepEqual(score.domains.map(d => d.correct), byDomain);
    assert.equal(score.objectives.length, 28);
    assert.equal(score.objectives.reduce((sum, o) => sum + o.total, 0), 90);
    for (const o of score.objectives) {
      const hits = questions.filter(q => q.objectives[0] === o.id && expected.has(q.id)).length;
      assert.deepEqual([o.correct, o.incorrect, o.unanswered, o.total], [hits, coverage[o.id] - hits, 0, coverage[o.id]]);
    }
  }
  const s = E.createSession(exam, bank, config, () => 0.7, start);
  const [partial, mixed] = questions.filter(q => q.type === 'multiple');
  assert.ok(E.answer(s, bank, partial.id, partial.correct.slice(0, 1), start));
  assert.ok(E.answer(s, bank, mixed.id, [mixed.correct[0], mixed.choices.find(c => !mixed.correct.includes(c.id)).id], start));
  E.submit(s, start + 2000);
  const score = E.grade(s, exam, bank);
  assert.deepEqual([score.correct, score.incorrect, score.unanswered], [0, 2, 88]);
}

async function mixedPractice(page, state) {
  await page.locator('#count-preset').selectOption('all');
  await page.locator('#feedback-timing').selectOption('immediate');
  await page.locator('#start-test').press('Enter');
  const s = await state();
  const [right, wrong] = questions.filter(q => q.type === 'single');
  const multi = questions.find(q => q.type === 'multiple');
  const go = async q => {
    const index = s.questionIds.indexOf(q.id);
    await page.locator('#question-navigator button').nth(index).press('Enter');
    assert.equal(await page.locator('#question-title:focus').innerText(), 'Question ' + (index + 1));
    assert.equal(await page.locator('#feedback').innerText(), '');
  };
  const select = async id => {
    const input = page.locator('#choice-' + id);
    assert.ok(await input.evaluate(e => e.labels[0].textContent.trim().length > 3));
    await input.press('Space');
    assert.ok(await input.evaluate(e => e.matches(':focus-visible') && getComputedStyle(e).outlineStyle !== 'none'));
  };
  await go(multi);
  await select(multi.correct[0]);
  await select(multi.correct[0]);
  assert.deepEqual((await state()).answers[multi.id], []);
  for (const id of multi.correct) await select(id);
  await page.locator('#check-answer').press('Enter');
  await go(right);
  await select(right.correct[0]);
  await go(wrong);
  await select(wrong.choices.find(c => !wrong.correct.includes(c.id)).id);
  await page.locator('#flag').press('Enter');
  await page.locator('#check-answer').press('Enter');
  assert.equal(await page.locator('#feedback h3').first().innerText(), 'Incorrect');
  assert.equal(await page.locator('#answer-options input:enabled').count(), 0);
  assert.equal(await page.locator('#progress-text').innerText(), '3 of 90 answered · 1 flagged');
  await page.locator('#submit-test').click();
  await page.locator('#confirm-action').click();
  assert.match(await page.locator('#results').innerText(), /2 correct · 1 incorrect · 87 unanswered · 90 total/);
  await page.locator('#results select').selectOption('Incorrect');
  await page.locator('#results .review-navigation button').click();
  assert.equal((await state()).current, s.questionIds.indexOf(wrong.id));
  assert.match(await page.locator('#feedback').innerText(), /Your choice · Incorrect/);
}

async function checkLinks(context, urls) {
  const page = await context.newPage();
  await page.route('https://**/*', r => r.abort());
  for (const href of urls) {
    const url = new URL(href);
    const response = await page.goto(href, { waitUntil: 'domcontentloaded' });
    if (response) assert.equal(response.status(), 200, href);
    if (url.hash.startsWith('#day-')) {
      const [, day, id] = url.hash.match(/^#day-(\d+)\/cards\/(.+)$/);
      const card = require('../docs/assets/data/study-plans/sy0-701/day-' + day + '.json').cards.find(c => c.id === id);
      await page.waitForFunction(prompt => document.querySelector('#card-prompt')?.textContent === prompt, card.prompt);
    } else {
      assert.equal(await page.locator(`[id="${url.hash.slice(1)}"]`).count(), 1, href);
    }
  }
  await page.close();
}

module.exports = async function securityPlusBrowser(browser, base) {
  const E = await import('../docs/assets/javascripts/practice-tests/engine.mjs');
  validateCoverage(E);
  validateScoring(E);
  const key = E.sessionStorageKey(exam.id, exam.examVersion);
  const route = '/practice/tests/app/?certification=security-plus';
  const guard = await browser.newPage();
  const requests = [];
  guard.on('request', r => {
    if (r.url().includes('/data/practice-tests/')) requests.push(r.url());
  });
  await guard.goto(base + '/practice/tests/app/?certification=a-plus-core-1');
  await guard.getByText('does not have a published question bank', { exact: false }).waitFor();
  assert.equal(await guard.locator('#setup').isVisible(), false);
  assert.deepEqual(requests, []);
  await guard.close();

  for (const timed of [false, true]) {
    const root = base + (timed ? '' : '/it-cyber-student-hub') + '/';
    const context = await browser.newContext({ viewport: { width: timed ? 390 : 1366, height: 850 } });
    context.setDefaultTimeout(8000);
    const page = await context.newPage();
    const errors = [], links = new Set();
    page.on('pageerror', e => errors.push(e.message));
    const state = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const el = selector => page.locator(selector);
    const click = id => el('#' + id).click();
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow');
    await page.clock.install();
    const link = name => page.locator('article').getByRole('link', { name, exact: true });
    await page.goto(timed ? root + 'practice/tests/' : root);
    if (!timed) await link('Security+').click();
    await link('Security+ Practice Tests').click();
    assert.equal(page.url(), root + 'practice/tests/security-plus/');
    await link('Launch Security+ Practice Tests').press('Enter');
    await page.getByRole('heading', { name: 'CompTIA Security+ Practice Tests' }).waitFor();
    assert.equal(page.url(), root.slice(0, -1) + route);
    assert.equal(await el('#certification').inputValue(), exam.id);
    assert.equal(await el('#certification-link').getAttribute('href'), root + 'certifications/comptia/security-plus/');
    await el('#setup').waitFor();
    await fits();
    assert.match(await el('#practice-description').innerText(), /90-question bank to practice across 5 domains/);
    assert.match(await el('#available').innerText(), /^90 validated questions available across 28/);
    if (timed) {
      await click('mode-certification');
      assert.match(await el('#certification-facts').innerText(), /90 MCQs/);
      await click('start-exam');
    } else {
      assert.ok(await el('#mode-certification').isEnabled());
      assert.equal(await el('#domain-options .domain-block > label input:disabled').count(), 0);
      await el('#count-preset').selectOption('all');
      await el('#feedback-timing').selectOption('immediate');
      await click('start-test');
    }
    const start = await state();
    assert.equal(start.questionIds.length, 90);
    if (timed) {
      assert.equal(start.deadline - start.startedAt, 5400000);
      const seconds = async () => (await el('#time-remaining').innerText()).split(':').reduce((m, n) => m * 60 + Number(n), 0);
      const initial = await seconds();
      assert.ok(initial >= 5398 && initial <= 5400);
      await page.clock.fastForward(60000);
      assert.ok(Math.abs(initial - await seconds() - 60) <= 1);
    }
    const wrong = start.questionIds.find(id => question(id).domain === '5.0' && question(id).type === 'multiple');
    const skip = start.questionIds.find(id => question(id).domain === '5.0' && question(id).type === 'single');
    for (const [i, id] of start.questionIds.entries()) {
      const q = question(id);
      assert.equal(await el('#question-body p').textContent(), q.stem);
      for (const [index, exhibit] of (q.exhibits ?? []).entries()) {
        const table = el('#question-body table').nth(index);
        assert.equal(await table.locator('caption').innerText(), exhibit.title);
        assert.deepEqual(await table.locator('th').allTextContents(), exhibit.headers);
        assert.deepEqual(await table.locator('td').allTextContents(), exhibit.rows.flat());
      }
      assert.equal(await el('#feedback').textContent(), '');
      assert.equal(await el('#answer-options input').count(), q.choices.length);
      if (i === 0) {
        assert.ok(await el('#previous').isDisabled());
        await click('flag');
        await click('flag');
        assert.deepEqual((await state()).flags, []);
        await click('flag');
      }
      if (i === 89) assert.ok(await el('#next').isDisabled());
      if (!timed || id !== skip) {
        const bad = q.choices.find(c => !q.correct.includes(c.id)).id;
        const choose = choice => el('#choice-' + choice).check();
        if (q.type === 'single') await choose(bad);
        await choose(q.correct[0]);
        if (q.type === 'multiple') {
          assert.match(await el('#answer-instructions').innerText(), /Select 2/);
          assert.ok(await el('#check-answer').isDisabled());
          await choose(timed && id === wrong ? bad : q.correct[1]);
          const extra = q.choices.find(c => !q.correct.includes(c.id) && c.id !== bad);
          await el('#choice-' + extra.id).click();
          assert.equal(await el('#answer-options input:checked').count(), 2);
        }
      }
      assert.equal(await el('#feedback').textContent(), '');
      if (timed) {
        assert.equal(await el('#check-answer').isVisible(), false);
        assert.equal(await el('#exam a, #exam .rationale, #exam .score').count(), 0);
        assert.doesNotMatch(await el('#exam').innerText(), /Exam objective|Continue learning|Correct answer/i);
      } else {
        await click('check-answer');
        assert.equal(await el('#feedback h3').first().innerText(), 'Correct');
        assert.equal(await el('#answer-options input:enabled').count(), 0);
        const rationales = el('#feedback .rationale');
        assert.equal(await rationales.count(), q.choices.length);
        for (const [pos, cid] of start.choiceOrder[id].entries()) {
          const c = q.choices.find(choice => choice.id === cid);
          const item = rationales.nth(pos);
          assert.equal(await item.locator('p').innerText(), c.explanation);
          const label = q.correct.includes(cid) ? ' (Your choice · Correct)' : ' (Incorrect)';
          assert.equal(await item.locator('strong').innerText(), String.fromCharCode(65 + pos) + '. ' + c.text + label);
        }
        for (const [pos, resource] of q.resources.entries()) {
          const link = el('#feedback a').nth(pos);
          const href = await link.getAttribute('href');
          assert.equal(href, E.resourceURL(resource.path, root));
          assert.equal(await link.innerText(), resource.title);
          links.add(href);
        }
      }
      await fits();
      if (i === 2) {
        const saved = await state();
        if (timed) assert.equal(saved.deadline, start.deadline);
        await page.reload();
        await el('#exam').waitFor();
        assert.deepEqual(await state(), saved);
        await click('previous');
        assert.equal((await state()).current, 1);
        await click('next');
      }
      if (i + 1 < start.questionIds.length) await click('next');
    }
    assert.equal(await el('#progress-text').innerText(), (timed ? '89' : '90') + ' of 90 answered · 1 flagged');
    await click('submit-test');
    if (timed) {
      const filter = el('#confirmation select');
      assert.doesNotMatch(await el('#confirmation').innerText(), /Incorrect|Correct answer|objective/i);
      assert.equal(await el('#confirmation .review-navigation button').count(), 90);
      await filter.selectOption('Unanswered');
      await el('#confirmation .review-navigation button').click();
      assert.equal((await state()).current, start.questionIds.indexOf(skip));
      assert.equal(await el('#feedback').textContent(), '');
      await click('submit-test');
      await filter.selectOption('Flagged');
      await el('#confirmation .review-navigation button').click();
      assert.equal((await state()).current, 0);
      await click('submit-test');
    }
    await click('cancel-action');
    assert.equal((await state()).status, 'active');
    await click('submit-test');
    await click('confirm-action');
    assert.equal(await el('#results .score').innerText(), timed ? '98%' : '100%');
    assert.equal(await el('#results tbody tr').count(), 33);
    const results = E.grade(await state(), exam, bank);
    const rows = el('#results tbody tr');
    for (const [index, area] of [...results.domains, ...results.objectives].entries()) {
      const values = await rows.nth(index).locator('td').allTextContents();
      const total = coverage[area.id] ?? area.bankTarget;
      const belongs = id => question(id).domain === area.id || question(id).objectives.includes(area.id);
      const incorrect = Number(timed && belongs(wrong));
      const unanswered = Number(timed && belongs(skip));
      const expected = [total - incorrect - unanswered, incorrect, unanswered, total];
      assert.deepEqual([area.correct, area.incorrect, area.unanswered, area.total], expected, area.id);
      assert.deepEqual(values.map(Number), expected, area.id);
    }
    await fits();
    if (timed) {
      assert.match(await el('#results').innerText(), /88 correct · 1 incorrect · 1 unanswered · 90 total/);
      const submitted = await state();
      assert.equal(submitted.deadline, start.deadline);
      assert.ok(submitted.submittedAt - submitted.startedAt >= 60000);
      assert.equal(await el('#results .review-navigation button').count(), 90);
      await el('#results select').selectOption('Flagged');
      await el('#results .review-navigation button').click();
      assert.equal((await state()).current, 0);
      for (const [status, id] of [['Incorrect', wrong], ['Unanswered', skip]]) {
        await el('#results select').selectOption(status);
        assert.ok((await el('#results .review-navigation button').innerText()).endsWith(status === 'Incorrect' ? '×' : '–')
          || (await el('#results .review-navigation button').innerText()).endsWith(status === 'Incorrect' ? '× F' : '– F'));
        await el('#results .review-navigation button').click();
        assert.equal((await state()).current, start.questionIds.indexOf(id));
        assert.equal(await el('#feedback h3').first().innerText(), status);
        assert.equal(await el('#feedback .rationale').count(), question(id).choices.length);
      }
      await el('#results select').selectOption('All');
      assert.equal(await el('#results .review-navigation button').count(), 90);
      assert.deepEqual(E.grade(await state(), exam, bank), results);
    } else await checkLinks(context, links);
    await click('new-test');
    await click('confirm-action');
    assert.equal(await state(), null);
    if (timed) {
      await click('start-exam');
      await click('submit-test');
      await page.clock.fastForward(5401000);
      await el('#results').waitFor();
      assert.equal((await state()).submissionReason, 'expired');
      assert.equal(await el('dialog[open]').count(), 0);
      assert.match(await el('#results').innerText(), /90 unanswered · 90 total/);
      assert.match(await el('#exam-outcome').innerText(), /Time used: 90:00 of 90:00/);
    } else await mixedPractice(page, state);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS Security+ published Hub navigation, unavailable bank guard, blueprint, 90 questions across all 28 objectives, shuffles, both modes, review, deep links, persistence, scoring and expiry.');
};
