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
  '4.1': 3, '4.2': 2, '4.3': 3, '4.4': 3, '4.5': 4, '4.6': 4, '4.7': 1, '4.8': 3, '4.9': 2
};
const domains = exam.domains.filter(d => questions.some(q => q.domain === d.id));
const objectives = exam.objectives.filter(o => Object.hasOwn(coverage, o.id));

function validateCoverage(E) {
  assert.deepEqual(E.validateBank(exam, bank), []);
  assert.equal(E.certificationAvailability(exam, bank).available, false);
  assert.deepEqual([exam.certificationMode.questionCount, exam.certificationMode.minutes, exam.questionBankTarget], [90, 90, 90]);
  assert.deepEqual(exam.domains.map(d => d.weight), [12, 22, 18, 28, 20]);
  assert.deepEqual(exam.domains.map(d => d.bankTarget), [11, 20, 16, 25, 18]);
  assert.ok(exam.domains.every(d => !d.pbqTarget));
  assert.deepEqual(E.allocateDomains(exam.domains, 90).map(d => d.count), exam.domains.map(d => d.bankTarget));
  assert.deepEqual(exam.objectives.map(o => o.id), Object.keys(plan.objectives));
  assert.equal(questions.length, 72);
  assert.deepEqual(questions.map(q => q.id), Array.from({ length: 72 }, (_, i) => 'sec-' + String(i + 1).padStart(3, '0')));
  assert.equal(new Set(questions.map(q => q.stem.trim().toLowerCase())).size, questions.length);
  assert.equal(new Set(questions.map(q => JSON.stringify(q.choices.map(c => c.text).sort()))).size, questions.length);
  assert.equal(questions.flatMap(q => q.choices).length, 303);
  assert.deepEqual(exam.domains.map(d => {
    const items = questions.filter(q => q.domain === d.id);
    return [items.length, items.filter(q => q.type === 'multiple').length, items.filter(q => q.exhibits).length];
  }), [[11, 2, 2], [20, 4, 7], [16, 4, 6], [25, 5, 8], [0, 0, 0]]);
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
    const s = E.createSession(exam, bank, config, random);
    for (const q of questions) {
      const keys = s.choiceOrder[q.id].filter(id => q.correct.includes(id));
      if (keys.length > 1) {
        assert.ok(E.answer(s, bank, q.id, keys.slice(0, 1)));
        assert.equal(E.grade(s, exam, bank).rows.find(r => r.id === q.id).correct, false);
      }
      assert.ok(E.answer(s, bank, q.id, keys));
    }
    E.submit(s);
    assert.equal(E.grade(E.restoreSession(s, exam, bank), exam, bank).percentage, 100);
  }
}

// Enable the draft only in Playwright. Normalize the current counts for the
// timed run without changing the real blueprint or adding synthetic questions.
async function loadDraft(page, timed) {
  await page.route('**/practice-tests/registry.mjs', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({ response, body: body + "\ncertifications.find(c => c.id === 'security-plus').published = true;" });
  });
  if (!timed) return;
  const scoped = {
    ...exam, title: exam.title + ' · Domains 1–4',
    domains: domains.map(d => ({ ...d, weight: 100 * d.bankTarget / questions.length })),
    objectives,
    certificationMode: { ...exam.certificationMode, implemented: true, questionCount: questions.length }
  };
  await page.route('**/security-plus.json', r => r.fulfill({ json: scoped }));
  await page.route('**/security-plus-questions.json', r => r.fulfill({ json: {
    ...bank, questions: questions.map(q => ({ ...q, secondaryObjectives: q.secondaryObjectives?.filter(id => Object.hasOwn(coverage, id)) }))
  } }));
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
  const key = E.sessionStorageKey(exam.id, exam.examVersion);
  const route = '/practice/tests/app/?certification=security-plus';
  const guard = await browser.newPage();
  await guard.goto(base + route);
  await guard.getByText('does not have a published question bank', { exact: false }).waitFor();
  assert.equal(await guard.locator('#setup').isVisible(), false);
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
    await loadDraft(page, timed);
    await page.goto(root.slice(0, -1) + route);
    await el('#setup').waitFor();
    await fits();
    assert.match(await el('#practice-description').innerText(), /72-question bank to practice across 4 domains/);
    assert.match(await el('#available').innerText(), /^72 validated questions available across 22/);
    if (timed) {
      await click('mode-certification');
      assert.match(await el('#certification-facts').innerText(), /72 MCQs/);
      await click('start-exam');
    } else {
      assert.ok(await el('#mode-certification').isDisabled());
      assert.equal(await el('#domain-options .domain-block > label input:disabled').count(), 1);
      await el('#count-preset').selectOption('all');
      await el('#feedback-timing').selectOption('immediate');
      await click('start-test');
    }
    const start = await state();
    assert.equal(start.questionIds.length, 72);
    if (timed) assert.equal(start.deadline - start.startedAt, 5400000);
    const wrong = start.questionIds.find(id => question(id).domain === '4.0' && question(id).type === 'multiple');
    const skip = start.questionIds.find(id => question(id).domain === '4.0' && question(id).type === 'single');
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
      if (i === 0) await click('flag');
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
          assert.equal(await item.locator('strong').innerText(), String.fromCharCode(65 + pos) + '. ' + c.text + (q.correct.includes(cid) ? ' (Correct)' : ''));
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
        await page.reload();
        await el('#exam').waitFor();
        assert.deepEqual(await state(), saved);
        await click('previous');
        assert.equal((await state()).current, 1);
        await click('next');
      }
      if (i + 1 < start.questionIds.length) await click('next');
    }
    assert.equal(await el('#progress-text').innerText(), (timed ? '71' : '72') + ' of 72 answered · 1 flagged');
    await click('submit-test');
    if (timed) {
      const filter = el('#confirmation select');
      assert.doesNotMatch(await el('#confirmation').innerText(), /Incorrect|Correct answer|objective/i);
      await filter.selectOption('Flagged');
      await el('#confirmation .review-navigation button').click();
      assert.equal((await state()).current, 0);
      await click('submit-test');
    }
    await click('cancel-action');
    assert.equal((await state()).status, 'active');
    await click('submit-test');
    await click('confirm-action');
    assert.equal(await el('#results .score').innerText(), timed ? '97%' : '100%');
    assert.equal(await el('#results tbody tr').count(), 26);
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
      assert.match(await el('#results').innerText(), /70 correct · 1 incorrect · 1 unanswered · 72 total/);
      for (const [status, id] of [['Incorrect', wrong], ['Unanswered', skip]]) {
        await el('#results select').selectOption(status);
        await el('#results .review-navigation button').click();
        assert.equal((await state()).current, start.questionIds.indexOf(id));
        assert.equal(await el('#feedback h3').first().innerText(), status);
        assert.equal(await el('#feedback .rationale').count(), question(id).choices.length);
      }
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
      assert.match(await el('#results').innerText(), /72 unanswered · 72 total/);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS Security+ draft guard, blueprint, Domains 1–4 bank, shuffles, both modes, review, deep links, persistence, scoring and expiry.');
};
