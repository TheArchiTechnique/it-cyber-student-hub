const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium, firefox } = require('playwright');
const { whiteboardFlow } = require('./practice-tests-browser.cjs');
const bank = require('../docs/assets/data/practice-tests/a-plus-core-2-questions.json');
const KEY = 'student-hub.exam.session.v1', duration = 90 * 60000;
const route = '/practice/tests/app/';
const question = id => bank.questions.find(q => q.id === id);
const seconds = text => text.split(':').reduce((total, n) => total * 60 + Number(n), 0);

async function noFeedback(p) {
  assert.equal(await p.locator('#feedback').isVisible(), false);
  assert.equal(await p.locator('#feedback').textContent(), '');
  assert.equal(await p.locator('#results').textContent(), '');
  assert.equal(await p.locator('#exam .score, #exam .rationale, #exam a').count(), 0);
  assert.equal(await p.locator('#check-answer').isVisible(), false);
  assert.ok(!/Objectives:/.test(await p.locator('#question-body').textContent()));
  for (const label of await p.locator('#question-navigator button').evaluateAll(items => items.map(el => el.getAttribute('aria-label')))) assert.ok(!/correct|incorrect/i.test(label));
}

async function browser(base) {
  const b = process.argv.includes('--firefox') ? await firefox.launch()
    : await chromium.launch({ headless: true, executablePath: process.env.PBQ_CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const shot = async (p, name) => {
    if (!process.env.EXAM_QA_SCREENSHOT_DIR) return;
    fs.mkdirSync(process.env.EXAM_QA_SCREENSHOT_DIR, { recursive: true });
    await p.screenshot({ path: path.join(process.env.EXAM_QA_SCREENSHOT_DIR, `certification-${name}.png`), fullPage: true });
  };
  try {
    if (!process.argv.includes('--network-only')) await require('./security-plus-exam.cjs')(b, base);
    if (process.argv.includes('--security-only')) return;
    if (process.argv.includes('--network-only')) {
      await networkPlusBrowser(b, base);
      return;
    }
    for (const prefix of ['', '/it-cyber-student-hub']) {
      const context = await b.newContext({ viewport: { width: 1440, height: 1000 } }), p = await context.newPage();
      const errors = [], missing = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) missing.push(r.url()); });
      await p.clock.install({ time: new Date('2026-10-27T12:00:00Z') });
      const state = () => p.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
      const click = id => p.locator('#' + id).click();
      const go = index => p.locator('#question-navigator button').nth(index).click();
      const start = async () => { await click('start-exam'); await p.locator('#exam').waitFor({ state: 'visible' }); };
      const reset = async () => { await click('new-test'); await click('confirm-action'); await p.locator('#setup').waitFor({ state: 'visible' }); };
      const toRemaining = async remaining => {
        const delta = (await state()).deadline - await p.evaluate(() => Date.now()) - remaining;
        assert.ok(delta > 0); await p.clock.fastForward(delta);
      };
      await p.goto(base + prefix + route); await p.locator('#setup').waitFor({ state: 'visible' });
      await p.locator('#show-answers').uncheck();
      await click('mode-certification');
      assert.equal(await p.locator('#configuration').isVisible(), false);
      assert.equal(await p.locator('#certification-intro').isVisible(), true);
      assert.match(await p.locator('#certification-facts').innerText(), /220-1202/);
      assert.match(await p.locator('#certification-facts').innerText(), /90 MCQs/);
      assert.match(await p.locator('#certification-facts').innerText(), /90 minutes/);
      assert.deepEqual(await p.locator('#certification-allocation tbody tr td:last-child').allTextContents(), ['25', '25', '21', '19']);
      assert.equal(await p.locator('#start-exam').isDisabled(), false);
      assert.equal(await state(), null);
      await p.clock.fastForward(60000); assert.equal(await state(), null, 'Reading the introduction must not start the clock');
      if (!prefix) await shot(p, 'introduction');
      await start(); const initial = await state();
      assert.equal(initial.version, 2); assert.equal(initial.config.mode, 'certification');
      assert.equal(initial.questionIds.length, 90); assert.equal(new Set(initial.questionIds).size, 90);
      assert.equal(initial.deadline - initial.startedAt, duration);
      assert.equal(initial.config.showAnswers, true, 'Practice feedback preferences do not override the exam policy');
      assert.equal(initial.config.feedback, 'end');
      assert.deepEqual(['1.0', '2.0', '3.0', '4.0'].map(d => initial.questionIds.filter(id => question(id).domain === d).length), [25, 25, 21, 19]);
      assert.match(await p.locator('#exam-label').innerText(), /MCQ-only/);
      await noFeedback(p);

      // Skip, flag, return, and change a selected answer without revealing correctness.
      const singleIndex = initial.questionIds.findIndex(id => question(id).type === 'single'), single = question(initial.questionIds[singleIndex]);
      await go(singleIndex); await p.locator(`#answer-options input[value="${single.correct[0]}"]`).check();
      const wrong = single.choices.find(c => !single.correct.includes(c.id)).id;
      await p.locator(`#answer-options input[value="${wrong}"]`).check();
      assert.deepEqual((await state()).answers[single.id], [wrong]);
      await click('flag'); await go(89); assert.equal(await p.locator('#next').isDisabled(), true);
      await click('previous'); await go(singleIndex); assert.equal(await p.locator(`#answer-options input[value="${wrong}"]`).isChecked(), true);
      await p.evaluate(() => {
        document.getElementById('feedback-timing').value = 'immediate';
        document.getElementById('show-answers').checked = true;
        document.getElementById('show-explanations').checked = true;
        document.getElementById('feedback-timing').dispatchEvent(new Event('change'));
        document.getElementById('check-answer').click();
        document.getElementById('mode-practice').click();
      });
      assert.equal((await state()).id, initial.id); assert.deepEqual((await state()).finalized, []);
      await noFeedback(p);
      await p.locator(`#answer-options input[value="${single.correct[0]}"]`).check();
      if (!prefix) {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await whiteboardFlow(p, state, shot);
      }
      // Every selected item is answered using the displayed, shuffled stable IDs.
      for (let i = 0; i < 90; i++) {
        await go(i); const q = question(initial.questionIds[i]);
        if (q.type === 'multiple') while (await p.locator('#answer-options input:checked').count()) await p.locator('#answer-options input:checked').first().uncheck();
        for (const id of q.correct) await p.locator(`#answer-options input[value="${id}"]`).check();
      }
      await noFeedback(p);
      await go(0); await p.getByRole('button', { name: 'Whiteboard', exact: true }).click();
      const notes = p.getByRole('textbox', { name: 'Exam notes' });
      await notes.fill('Timed examination notes\n  127.0.0.1:8181\n\tPreserve spacing');
      const before = seconds(await p.locator('#time-remaining').innerText());
      await p.clock.fastForward(5000);
      assert.ok(seconds(await p.locator('#time-remaining').innerText()) <= before - 5);
      const checkpoint = await state();
      assert.equal(checkpoint.deadline, initial.deadline);
      await p.reload(); await p.locator('.exam-whiteboard').waitFor({ state: 'visible' });
      const restored = await state();
      for (const key of ['questionIds', 'choiceOrder', 'answers', 'flags', 'current', 'deadline', 'startedAt', 'tools']) assert.deepEqual(restored[key], checkpoint[key]);
      await noFeedback(p);

      // A jump without interval callbacks models returning after background inactivity.
      const current = await p.evaluate(() => Date.now());
      await p.clock.setSystemTime(current + 120000);
      await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
      assert.equal((await state()).deadline, initial.deadline);
      assert.ok(seconds(await p.locator('#time-remaining').innerText()) <= before - 125);
      for (const width of [320, 390, 768, 1440]) {
        await p.setViewportSize({ width, height: 900 });
        for (const dark of [false, true]) {
          if ((await p.locator('body').getAttribute('data-md-color-scheme') === 'slate') !== dark) await click('theme-toggle');
          await notes.scrollIntoViewIfNeeded();
          const clock = await p.locator('#exam-clock').boundingBox();
          assert.ok(clock.y >= 0 && clock.y + clock.height <= 900 && clock.x >= 0 && clock.x + clock.width <= width, 'Timer remains readable with notes open');
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
          if (!prefix) await shot(p, `exam-${width}-${dark ? 'dark' : 'light'}`);
        }
      }
      await p.setViewportSize({ width: 1440, height: 1000 });
      await p.getByRole('button', { name: 'Close Whiteboard', exact: true }).click();
      await click('new-test'); await click('cancel-action'); assert.equal((await state()).id, initial.id);
      await click('submit-test');
      assert.match(await p.locator('#confirmation-text').innerText(), /90 total questions · 90 answered · 0 unanswered/);
      assert.match(await p.locator('#confirmation-text').innerText(), new RegExp(`${(await state()).flags.length} flagged`));
      assert.match(await p.locator('#confirmation-time').innerText(), /Time remaining: \d+:\d\d/);
      await click('cancel-action'); await noFeedback(p);
      await click('submit-test'); await click('confirm-action');
      assert.equal(await p.locator('#results .score').innerText(), '100%');
      assert.match(await p.locator('#results').innerText(), /90 correct · 0 incorrect · 0 unanswered · 90 total/);
      assert.match(await p.locator('#results-title').innerText(), /Student Hub practice/);
      assert.match(await p.locator('#exam-outcome').innerText(), /submitted manually.*Time used:/);
      assert.equal(await p.locator('#results table').count(), 2);
      assert.equal(await p.locator('#feedback .rationale').count(), 4);
      assert.ok(await p.locator('#feedback a').count() > 0);
      for (const href of await p.locator('#feedback a').evaluateAll(links => links.map(a => a.href))) assert.ok(href.startsWith(base + prefix + '/'));
      assert.equal(await p.locator('#answer-options input:disabled').count(), 4);
      const manual = await state(), finalClock = await p.locator('#time-remaining').innerText();
      await p.clock.fastForward(duration);
      assert.deepEqual(await state(), manual); assert.equal(await p.locator('#time-remaining').innerText(), finalClock);
      if (!prefix) await shot(p, 'manual-results');

      // A new attempt gets fresh ordering, responses, notes, and a new start deadline.
      await reset(); assert.equal(await state(), null);
      await p.clock.fastForward(30000); assert.equal(await state(), null);
      await start(); const second = await state();
      assert.notEqual(second.id, initial.id); assert.notDeepEqual(second.questionIds, initial.questionIds);
      assert.ok(second.deadline > initial.deadline); assert.equal(second.deadline - second.startedAt, duration);
      assert.equal(second.tools.whiteboard.text, ''); assert.deepEqual(second.flags, []);
      assert.ok(Object.values(second.answers).every(a => !a.length));
      const single2 = second.questionIds.findIndex(id => question(id).type === 'single');
      await go(single2); await p.locator(`#answer-options input[value="${question(second.questionIds[single2]).correct[0]}"]`).check();
      const multiIndex = second.questionIds.findIndex(id => question(id).type === 'multiple'), multi = question(second.questionIds[multiIndex]);
      await go(multiIndex); await p.locator(`#answer-options input[value="${multi.correct[0]}"]`).check(); await click('flag');
      await p.getByRole('button', { name: 'Whiteboard', exact: true }).click(); await notes.fill('Notes survive automatic submission.');
      await toRemaining(300000); await p.waitForFunction(() => document.getElementById('time-warning').textContent.includes('Five minutes'));
      assert.equal(await p.locator('dialog[open]').count(), 0); assert.equal(await p.locator('#answer-options input:disabled').count(), 0);
      await toRemaining(60000); await p.waitForFunction(() => document.getElementById('time-warning').textContent.includes('One minute'));
      if (prefix) await p.locator('.exam-whiteboard').getByRole('button', { name: 'Clear Notes', exact: true }).click();
      else { await p.getByRole('button', { name: 'Close Whiteboard', exact: true }).click(); await click('submit-test'); }
      assert.equal(await p.locator('dialog[open]').count(), 1);
      await p.clock.setSystemTime(second.deadline + 10000);
      await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await p.locator('#results').waitFor({ state: 'visible' });
      assert.equal(await p.locator('dialog[open]').count(), 0, 'Expiry dismisses pending confirmation rather than waiting for it');
      assert.match(await p.locator('#exam-outcome').innerText(), /Time expired.*90:00 of 90:00/);
      assert.match(await p.locator('#results').innerText(), /1 correct · 1 incorrect · 88 unanswered · 90 total/);
      const expired = await state(); assert.equal(expired.submissionReason, 'expired'); assert.equal(expired.submittedAt, second.deadline);
      assert.equal(expired.tools.whiteboard.text, 'Notes survive automatic submission.');
      await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); document.getElementById('submit-test').click(); });
      await p.clock.fastForward(1000); assert.deepEqual(await state(), expired);
      await p.reload(); await p.locator('#results').waitFor({ state: 'visible' }); assert.deepEqual(await state(), expired);

      // Close the browsing context and restore its persisted data in another context after the deadline.
      await reset(); await start(); const saved = await state();
      await p.getByRole('button', { name: 'Whiteboard', exact: true }).click(); await notes.fill('Reopen after closing the browser.');
      const stored = await context.storageState();
      assert.deepEqual(errors, []); assert.deepEqual(missing, []); await context.close();
      const reopenedContext = await b.newContext({ storageState: stored }), reopened = await reopenedContext.newPage();
      await reopened.clock.install({ time: saved.deadline + 60000 });
      await reopened.goto(base + prefix + route); await reopened.locator('#results').waitFor({ state: 'visible' });
      const recovered = await reopened.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
      assert.equal(recovered.deadline, saved.deadline); assert.equal(recovered.submissionReason, 'expired');
      assert.equal(recovered.submittedAt, saved.deadline); assert.equal(recovered.tools.whiteboard.text, 'Reopen after closing the browser.');
      assert.equal(await reopened.locator('#time-remaining').innerText(), '90:00');
      await reopenedContext.close();
      console.log(`PASS certification browser ${prefix || '/'}: weighted 90-item completion, feedback isolation, changed responses, deadline persistence, background time jump, all layouts/themes, shared whiteboard, manual submission, warnings, modal-safe expiry, exact partial credit, and closed-context recovery.`);
    }

    const unavailable = await b.newContext(), u = await unavailable.newPage();
    const sparse = { ...bank, questions: [...bank.questions.filter(q => q.domain === '1.0').slice(0, 24), ...bank.questions.filter(q => q.domain !== '1.0')] };
    await unavailable.route('**/a-plus-core-2-questions.json', r => r.fulfill({ json: sparse }));
    await u.goto(base + route); await u.locator('#setup').waitFor({ state: 'visible' });
    await u.locator('#mode-certification').click(); assert.equal(await u.locator('#start-exam').isDisabled(), true);
    assert.match(await u.locator('#certification-availability').innerText(), /requires 25.*only 24/);
    assert.equal(await u.evaluate(key => localStorage.getItem(key), KEY), null);
    await u.locator('#mode-practice').click(); assert.equal(await u.locator('#start-test').isDisabled(), false);
    await unavailable.close();

    // Actual v1-shaped Practice Mode state migrates without becoming a timed exam.
    const legacyContext = await b.newContext(), legacyPage = await legacyContext.newPage();
    await legacyPage.goto(base + route); await legacyPage.locator('#start-test').click();
    await legacyPage.getByRole('button', { name: 'Whiteboard', exact: true }).click();
    await legacyPage.getByRole('textbox', { name: 'Exam notes' }).fill('Version 1 practice notes');
    const legacy = await legacyPage.evaluate(key => {
      const s = JSON.parse(localStorage.getItem(key)); s.version = 1; delete s.startedAt; delete s.deadline; delete s.submissionReason;
      localStorage.setItem(key, JSON.stringify(s)); return s;
    }, KEY);
    await legacyPage.reload(); await legacyPage.locator('#exam').waitFor({ state: 'visible' });
    const migrated = await legacyPage.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
    assert.equal(migrated.version, 2); assert.equal(migrated.config.mode, 'practice'); assert.equal(migrated.deadline, null);
    assert.deepEqual(migrated.questionIds, legacy.questionIds); assert.equal(migrated.tools.whiteboard.text, 'Version 1 practice notes');
    assert.equal(await legacyPage.locator('#exam-clock').isVisible(), false); await legacyContext.close();

    for (const denied of [true, false]) {
      const context = await b.newContext(), p = await context.newPage();
      await p.clock.install({ time: new Date('2026-10-27T12:00:00Z') });
      await p.addInitScript(denied => {
        for (const key of denied ? ['getItem', 'setItem', 'removeItem'] : ['setItem']) Storage.prototype[key] = () => { throw new DOMException('Unavailable', denied ? 'SecurityError' : 'QuotaExceededError'); };
      }, denied);
      await p.goto(base + route); await p.locator('#setup').waitFor({ state: 'visible' });
      await p.locator('#mode-certification').click(); await p.locator('#start-exam').click();
      assert.match(await p.locator('#save-status').innerText(), /unavailable or full/);
      await p.locator('#answer-options input').first().check(); assert.match(await p.locator('#answer-status').innerText(), /recorded in memory/);
      await p.getByRole('button', { name: 'Whiteboard', exact: true }).click(); await p.getByRole('textbox', { name: 'Exam notes' }).fill('Unsaved exam notes');
      assert.match(await p.locator('.whiteboard-save').innerText(), /could not be saved/);
      await p.clock.fastForward(duration + 1000); await p.locator('#results').waitFor({ state: 'visible' });
      assert.match(await p.locator('#exam-outcome').innerText(), /Time expired/); await context.close();
    }
    console.log('PASS certification availability, explicit v1 Practice migration, denied/full storage, and in-memory expiry.');
    await networkPlusBrowser(b, base);
  } finally { await b.close(); }
}

async function simulateUnpublishedNetworkExam(context) {
  await context.route('**/practice-tests/registry.mjs', async request => {
    const response = await request.fetch();
    const original = await response.text();
    const registry = original.replace("examVersion: 'N10-009', published: true", "examVersion: 'N10-009', published: false");
    assert.notEqual(registry, original);
    await request.fulfill({ response, body: registry });
  });
}

async function networkPlusProductionBrowser(browser, base, key, query) {
  const { production } = require('./fixtures/network-plus-exam.cjs');
  const byId = new Map(production.questions.map(q => [q.id, q]));
  const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
  try {
    const p = await context.newPage();
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    p.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) errors.push(response.url());
    });
    const click = id => p.locator('#' + id).click();
    const state = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const bankRoute = '**/network-plus-questions.json';
    const partial = { ...production, questions: production.questions.filter(q => q.domain !== '5.0') };
    await context.route(bankRoute, request => request.fulfill({ json: partial }));
    await p.goto(base + '/it-cyber-student-hub' + route + query);
    await p.locator('#setup').waitFor({ state: 'visible' });
    await click('mode-certification');
    assert.equal(await p.locator('#start-exam').isDisabled(), true);
    assert.match(await p.locator('#certification-availability').textContent(), /Network Troubleshooting requires 22 validated MCQs; only 0 are available/);
    assert.equal(await state(), null);
    await context.unroute(bankRoute);
    await p.reload();
    await p.locator('#setup').waitFor({ state: 'visible' });
    await p.locator('#count-preset').selectOption('all');
    await click('start-test');
    const attempt = await state();
    assert.equal(attempt.questionIds.length, 120);
    assert.equal(new Set(attempt.questionIds).size, 120);
    const nav = p.locator('#question-navigator button');
    for (const [index, id] of attempt.questionIds.entries()) {
      const q = byId.get(id);
      assert.ok(q, id);
      await nav.nth(index).click();
      assert.equal(await p.locator('#question-body > p').textContent(), q.stem, q.id);
      const choices = p.locator('#answer-options input');
      assert.deepEqual(await choices.evaluateAll(items => items.map(input => input.value)), attempt.choiceOrder[id], q.id);
      assert.equal(await choices.first().getAttribute('type'), q.type === 'multiple' ? 'checkbox' : 'radio', q.id);
      for (const exhibit of q.exhibits ?? []) {
        if (exhibit.type === 'table') {
          const table = p.getByRole('table', { name: exhibit.title, exact: true });
          assert.deepEqual(await table.locator('thead th').allTextContents(), exhibit.headers, q.id);
          assert.deepEqual(await table.locator('tbody td').allTextContents(), exhibit.rows.flat(), q.id);
        } else if (exhibit.type === 'text') {
          assert.equal(await p.locator('#question-body pre').textContent(), exhibit.text, q.id);
        } else {
          const graphic = p.getByRole('img', { name: exhibit.alt, exact: true });
          await graphic.evaluate(image => image.decode());
          assert.ok((await graphic.getAttribute('src')).endsWith(exhibit.path), q.id);
        }
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, q.id);
      }
      for (const answer of q.correct) await p.locator(`#answer-options input[value="${answer}"]`).check();
    }
    await click('submit-test');
    await click('confirm-action');
    assert.match(await p.locator('#results').innerText(), /120 correct · 0 incorrect · 0 unanswered · 120 total/);

    await click('new-test');
    await click('confirm-action');
    await click('mode-certification');
    const quotas = [21, 18, 17, 12, 22];
    assert.deepEqual(await p.locator('#certification-allocation tbody tr td:last-child').allTextContents(), quotas.map(String));
    await click('start-exam');
    const timed = await state();
    assert.equal(timed.config.mode, 'certification');
    assert.equal(timed.deadline - timed.startedAt, duration);
    assert.equal(timed.questionIds.length, 90);
    assert.equal(new Set(timed.questionIds).size, 90);
    const selected = timed.questionIds.map(id => byId.get(id));
    assert.deepEqual(['1.0', '2.0', '3.0', '4.0', '5.0'].map(domain => selected.filter(q => q.domain === domain).length), quotas);
    const singleIndex = selected.findIndex(q => q.domain === '5.0' && q.type === 'single');
    const wrongIndex = selected.findIndex(q => q.domain !== '5.0' && q.type === 'single');
    await nav.nth(singleIndex).click();
    assert.equal(await p.locator('#question-body > p').textContent(), selected[singleIndex].stem);
    await p.locator(`#answer-options input[value="${selected[singleIndex].correct[0]}"]`).check();
    await nav.nth(wrongIndex).click();
    const incorrect = selected[wrongIndex].choices.find(c => !selected[wrongIndex].correct.includes(c.id));
    await p.locator(`#answer-options input[value="${incorrect.id}"]`).check();
    await noFeedback(p);
    await click('submit-test');
    await click('confirm-action');
    assert.match(await p.locator('#results').innerText(), /1 correct · 1 incorrect · 88 unanswered · 90 total/);
    assert.equal(await p.getByRole('table', { name: 'Performance by domain' }).locator('tbody tr').count(), 5);
    assert.deepEqual(errors, []);
    console.log('PASS 120 production questions and exhibits in Practice Mode, weighted 90-question production Certification Mode, and timed launch rejection with Domain 5 missing.');
  } finally {
    await context.close();
  }
}

async function networkPlusStudentWorkflow(browser, hub, key, viewport) {
  const { production } = require('./fixtures/network-plus-exam.cjs');
  const byId = new Map(production.questions.map(q => [q.id, q]));
  const hasTouch = viewport.width === 390;
  const context = await browser.newContext({ viewport, hasTouch });
  try {
    const p = await context.newPage(), errors = [];
    await p.clock.install({ time: new Date('2026-12-03T12:00:00Z') });
    p.on('pageerror', error => errors.push(error.message));
    p.on('response', response => {
      if (response.url().startsWith(hub) && response.status() >= 400) errors.push(response.url());
    });
    const button = name => p.getByRole('button', { name, exact: true });
    const contentLink = name => p.locator('article').getByRole('link', { name, exact: true });
    const state = (storageKey = key) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), storageKey);
    const option = id => p.locator(`#answer-options input[value="${id}"]`);
    const go = index => p.locator('#question-navigator button').nth(index).press('Enter');
    const notes = p.getByRole('textbox', { name: 'Exam notes' });
    const board = p.locator('.exam-whiteboard');
    const whiteboard = button('Whiteboard');
    const out = () => p.locator('#results').innerText();
    const checkLayout = async () => {
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${viewport.width}px`);
      if (await board.isVisible()) {
        const boundingBox = await board.boundingBox();
        for (const selector of ['#exam-clock', '#new-test', '#flag', '#previous', '#next', '#submit-test']) {
          const target = p.locator(selector);
          if (!await target.isVisible()) continue;
          const box = await target.boundingBox();
          assert.ok(boundingBox.x + boundingBox.width <= box.x + 1 || box.x + box.width <= boundingBox.x + 1
            || boundingBox.y + boundingBox.height <= box.y + 1 || box.y + box.height <= boundingBox.y + 1, `${selector} overlaps the whiteboard`);
        }
      }
    };

    await p.goto(hub + '/');
    await contentLink('Network+').click();
    assert.equal(p.url(), hub + '/certifications/comptia/network-plus/');
    await contentLink('Network+ Practice Tests').click();
    assert.equal(p.url(), hub + '/practice/tests/network-plus/');
    await contentLink('Launch Network+ Practice Tests').press('Enter');
    await p.getByRole('heading', { name: 'CompTIA Network+ Practice Tests' }).waitFor();
    assert.deepEqual(await p.locator('#certification option').evaluateAll(items => items.map(item => item.value)), ['a-plus-core-2', 'network-plus', 'security-plus']);
    await p.getByRole('link', { name: 'Practice Tests overview' }).press('Enter');
    assert.equal(p.url(), hub + '/practice/tests/');
    await contentLink('Network+ Practice Tests').click();
    await contentLink('Launch Network+ Practice Tests').click();
    await p.locator('#setup').waitFor({ state: 'visible' });

    await button('Clear selection').press('Enter');
    assert.ok(await button('Start Practice Test').isDisabled());
    const domains = viewport.width > 390 ? ['1.0', '2.0'] : ['1.0'];
    for (const domain of domains) {
      const block = p.locator('.domain-block').filter({ has: p.locator(`[id="domain-${domain}"]`) });
      await block.locator(`[id="domain-${domain}"]`).check();
      await block.locator('summary').press('Enter');
      const target = domain === '1.0' ? '1.1' : '2.4';
      for (const input of await block.locator('.objectives input').all()) if (await input.inputValue() !== target) await input.uncheck();
    }
    await p.locator('#count-preset').selectOption('custom');
    await p.locator('#custom-count').fill('99');
    assert.ok(await button('Start Practice Test').isDisabled());
    await button(`Use ${3 * domains.length} available questions`).press('Enter');
    await p.locator('#feedback-timing').selectOption('immediate');
    await button('Start Practice Test').press('Enter');
    const practice = await state();
    assert.equal(practice.config.mode, 'practice');
    assert.deepEqual(practice.config.domains, domains);
    assert.equal(practice.questionIds.length, 3 * domains.length);
    assert.ok(practice.questionIds.every(id => ['1.1', '2.4'].includes(byId.get(id).objectives[0])));
    const practiceQuestions = practice.questionIds.map(id => byId.get(id));
    const singleIndex = practiceQuestions.findIndex(q => q.type === 'single');
    await go(singleIndex);
    const single = practiceQuestions[singleIndex];
    const wrong = single.choices.find(c => c.id !== single.correct[0]);
    const radio = option(wrong.id);
    await radio.press('Space');
    assert.ok(await radio.evaluate(input => document.activeElement === input && getComputedStyle(input).outlineStyle === 'solid'));
    assert.ok(await radio.isChecked());
    await button('Check Answer').press('Enter');
    assert.match(await p.locator('#feedback').innerText(), /Incorrect/);
    assert.ok((await p.locator('#feedback .rationale p').allTextContents()).includes(wrong.explanation));
    assert.equal(await p.getByRole('radio', { checked: true }).count(), 1);
    assert.ok(await radio.isDisabled());
    const multiIndex = practiceQuestions.findIndex(q => q.type === 'multiple');
    await go(multiIndex);
    const multi = practiceQuestions[multiIndex];
    assert.equal(await p.getByRole('checkbox').count(), multi.choices.length);
    for (const id of multi.correct) await option(id).press('Space');
    const extra = option(multi.choices.find(c => !multi.correct.includes(c.id)).id);
    await extra.press('Space');
    assert.equal(await extra.isChecked(), false);
    assert.match(await p.locator('#answer-status').innerText(), /Choose no more than 2/);
    await button('Check Answer').press('Enter');
    assert.match(await p.locator('#feedback').innerText(), /Correct answers/);
    assert.equal(await p.getByRole('progressbar', { name: 'Questions answered' }).getAttribute('value'), '2');
    if (hasTouch) await whiteboard.tap();
    else await whiteboard.press('Enter');
    const subnetNotes = '11100000 = 224\n192.0.2.32/27\nHosts .33–.62\nWAN → R1 → SW1';
    await notes.fill(subnetNotes);
    await button(multiIndex === 0 ? 'Next' : 'Previous').press('Enter');
    assert.equal(await notes.inputValue(), subnetNotes);
    await checkLayout();
    await button('Close Whiteboard').press('Enter');
    await button('Submit Test').press('Enter');
    const modal = p.getByRole('dialog', { name: 'Submit this test?' });
    await modal.waitFor();
    assert.ok(await button('Cancel').evaluate(cancel => document.activeElement === cancel));
    await p.keyboard.press('Shift+Tab');
    assert.ok(await modal.getByRole('button', { name: 'Submit Test' }).evaluate(confirm => document.activeElement === confirm));
    await p.keyboard.press('Enter');
    assert.match(await out(), new RegExp(`1 correct · 1 incorrect · ${practice.questionIds.length - 2} unanswered`));
    await whiteboard.press('Enter');
    assert.equal(await notes.inputValue(), subnetNotes);
    await board.getByRole('button', { name: 'Clear Notes' }).press('Enter');
    await p.getByRole('dialog', { name: 'Clear whiteboard notes?' }).getByRole('button', { name: 'Clear Notes' }).press('Enter');
    assert.equal(await notes.inputValue(), '');
    await button('Start New Test').press('Enter');
    await p.getByRole('dialog').getByRole('button', { name: 'Start New Test' }).press('Enter');
    assert.equal(await state(), null);

    await button('Certification Mode').press('Enter');
    assert.match(await p.locator('#certification-facts').innerText(), /N10-009 V9/);
    assert.deepEqual(await p.locator('#certification-allocation tbody tr td:last-child').allTextContents(), ['21', '18', '17', '12', '22']);
    await button('Start Exam').press('Enter');
    const attempt = await state();
    assert.equal(attempt.questionIds.length, 90);
    assert.equal(attempt.deadline - attempt.startedAt, duration);
    assert.equal(await p.getByRole('timer', { name: 'Time remaining' }).innerText(), '90:00');
    const drawn = attempt.questionIds.map(id => byId.get(id));
    const timedSingle = drawn.findIndex(q => q.type === 'single');
    const [timedMulti, timedPartial] = drawn.map((q, i) => q.type === 'multiple' ? i : -1).filter(i => i >= 0);
    await go(timedSingle);
    const questionTitle = p.getByRole('heading', { name: `Question ${timedSingle + 1}`, exact: true });
    assert.ok(await questionTitle.evaluate(title => document.activeElement === title));
    await option(drawn[timedSingle].choices.find(c => c.id !== drawn[timedSingle].correct[0]).id).press('Space');
    await option(drawn[timedSingle].correct[0]).press('Space');
    await go(timedPartial);
    await option(drawn[timedPartial].correct[0]).press('Space');
    await go(timedMulti);
    for (const id of drawn[timedMulti].correct) await option(id).press('Space');
    await button('Flag for Review').press('Enter');
    assert.equal(await button('Remove Flag').getAttribute('aria-pressed'), 'true');
    await button('Remove Flag').press('Enter');
    assert.equal(await button('Flag for Review').getAttribute('aria-pressed'), 'false');
    await button('Flag for Review').press('Enter');
    const skipped = drawn.findIndex((q, i) => ![timedSingle, timedMulti, timedPartial].includes(i));
    await go(skipped);
    assert.match(await p.locator('#question-navigator button').nth(skipped).getAttribute('aria-label'), /unanswered/);
    await noFeedback(p);
    await go(timedMulti);
    await noFeedback(p);
    await p.locator('#theme-toggle').press('Enter');
    assert.equal(await p.locator('body').getAttribute('data-md-color-scheme'), 'slate');
    await whiteboard.press('Enter');
    await notes.fill('VLSM: /26 → 62 hosts\n/27 → 30 hosts\nCheck gateway and return route');
    if (viewport.width === 1440) {
      const move = board.getByRole('button', { name: 'Move Whiteboard' });
      const before = (await state()).tools.whiteboard.bounds;
      const handle = await move.boundingBox();
      await p.mouse.move(handle.x + 16, handle.y + 10);
      await p.mouse.down();
      await p.mouse.move(handle.x - 12, handle.y + 10, { steps: 4 });
      await p.mouse.up();
      assert.ok((await state()).tools.whiteboard.bounds.x < before.x);
      await board.getByRole('button', { name: 'Resize Whiteboard' }).press('ArrowLeft');
      assert.ok((await state()).tools.whiteboard.bounds.width < before.width);
    } else assert.equal(await board.getAttribute('data-docked'), 'true');
    await checkLayout();
    const before = await state();
    if (viewport.width === 768) {
      const other = await context.newPage();
      await other.goto(hub + '/practice/');
      await other.bringToFront();
      await p.clock.fastForward(30000);
      await p.bringToFront();
      await other.close();
    } else await p.clock.fastForward(30000);
    assert.ok(seconds(await p.locator('#time-remaining').innerText()) <= 90 * 60 - 30);
    await p.reload();
    await notes.waitFor();
    const after = await state();
    assert.deepEqual(after, before);
    assert.match(await notes.inputValue(), /62 hosts/);
    assert.match(await p.locator('#progress-text').innerText(), /3 of 90 answered · 1 flagged/);
    assert.ok(seconds(await p.locator('#time-remaining').innerText()) <= 90 * 60 - 30);
    await noFeedback(p);
    await button('Close Whiteboard').press('Enter');
    await button('Submit Exam').press('Enter');
    const submit = p.getByRole('dialog', { name: 'Submit this exam?' });
    assert.match(await submit.innerText(), /3 answered · 87 unanswered · 1 flagged/);
    if (hasTouch) await p.clock.fastForward(duration);
    else await submit.getByRole('button', { name: 'Submit Exam' }).press('Enter');
    await p.locator('#results').waitFor({ state: 'visible' });
    assert.match(await out(), /2 correct · 1 incorrect · 87 unanswered · 90 total/);
    assert.match(await p.locator('#exam-outcome').innerText(), hasTouch ? /Time expired/ : /submitted manually/);
    assert.deepEqual(await p.getByRole('table', { name: 'Performance by domain' }).locator('tbody tr td:last-child').allTextContents(), ['21', '18', '17', '12', '22']);
    await go(timedPartial);
    assert.match(await p.locator('#feedback').innerText(), /Incorrect/);
    assert.equal(await p.locator('#feedback .rationale').count(), drawn[timedPartial].choices.length);
    await checkLayout();

    const completed = await state();
    await p.goto(hub + route);
    await button('Start Practice Test').press('Enter');
    const core = await state(KEY);
    assert.equal(core.config.certification, 'a-plus-core-2');
    assert.deepEqual(await state(), completed);
    await p.goto(hub + route + '?certification=network-plus');
    await p.locator('#results').waitFor({ state: 'visible' });
    assert.deepEqual(await state(), completed);
    await button('Start New Exam').press('Enter');
    await p.getByRole('dialog').getByRole('button', { name: 'Start New Exam' }).press('Enter');
    assert.equal(await state(), null);
    await button('Start Exam').press('Enter');
    const retake = await state();
    assert.notEqual(retake.id, attempt.id);
    assert.notDeepEqual(retake.questionIds, attempt.questionIds);
    assert.equal(await p.locator('#time-remaining').innerText(), '90:00');
    assert.equal(retake.tools.whiteboard.text, '');
    assert.deepEqual(await state(KEY), core);
    assert.deepEqual(errors, []);
    console.log(`PASS Network+ student workflows at ${viewport.width}×${viewport.height} (${hub.includes('/it-cyber-student-hub') ? 'project subpath' : 'root'}).`);
  } finally {
    await context.close();
  }
}

async function networkPlusBrowser(browser, base) {
  const { bank: networkBank, imagePath } = require('./fixtures/network-plus-exam.cjs');
  const { sessionStorageKey } = await import('../docs/assets/javascripts/practice-tests/engine.mjs');
  const key = sessionStorageKey(networkBank.certification, networkBank.examVersion);
  const query = '?certification=network-plus';
  const draftContext = await browser.newContext();
  await simulateUnpublishedNetworkExam(draftContext);
  const draftPage = await draftContext.newPage();
  const draftRequests = [];
  draftPage.on('request', request => {
    if (/\/assets\/data\/practice-tests\/network-plus/.test(request.url())) draftRequests.push(request.url());
  });
  await draftPage.goto(base + route);
  await draftPage.locator('#setup').waitFor({ state: 'visible' });
  assert.deepEqual(await draftPage.locator('#certification option').evaluateAll(options => options.map(option => option.value)), ['a-plus-core-2', 'security-plus']);
  await draftPage.goto(base + route + query);
  await draftPage.getByText('This certification does not have a published question bank.', { exact: false }).waitFor();
  assert.equal(await draftPage.locator('#setup, #exam').evaluateAll(sections => sections.every(section => section.hidden)), true);
  assert.deepEqual(draftRequests, []);
  await draftContext.close();
  await networkPlusProductionBrowser(browser, base, key, query);
  for (const [width, height, prefix] of [[320, 700, ''], [390, 844, '/it-cyber-student-hub'], [768, 1024, '/it-cyber-student-hub'], [1440, 900, '']]) {
    await networkPlusStudentWorkflow(browser, base + prefix, key, { width, height });
  }

  for (const prefix of ['', '/it-cyber-student-hub']) {
    const context = await browser.newContext({ viewport: { width: prefix ? 390 : 1440, height: 900 } });
    // The synthetic bank drives mode behavior and the isolated fixture exhibit cases.
    await context.route('**/network-plus-questions.json', request => request.fulfill({ json: networkBank }));
    await context.route('**/' + imagePath, request => request.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40"><path d="M20 20H180" stroke="black"/></svg>',
    }));
    const p = await context.newPage();
    await p.clock.install({ time: new Date('2026-12-03T12:00:00Z') });
    const url = base + prefix + route;
    const state = (storageKey = key) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), storageKey);
    const click = id => p.locator('#' + id).click();
    const go = index => p.locator('#question-navigator button').nth(index).click();
    const notes = p.getByRole('textbox', { name: 'Exam notes' });
    const whiteboard = p.getByRole('button', { name: 'Whiteboard', exact: true });
    const question = id => networkBank.questions.find(q => q.id === id);
    const selectAnswer = id => p.locator(`#answer-options input[value="${id}"]`).check();

    // Save a Core 2 attempt, then launch Network+ within the same browser origin.
    await p.goto(url);
    await click('start-test');
    const core = await state(KEY);
    await p.goto(url + query);
    await p.getByRole('heading', { name: 'CompTIA Network+ Practice Tests' }).waitFor();
    assert.equal(await p.locator('#certification').inputValue(), 'network-plus');
    assert.equal(await p.locator('#certification-link').getAttribute('href'), base + prefix + '/certifications/comptia/network-plus/');
    await p.locator('#feedback-timing').selectOption('immediate');
    await click('start-test');
    const practice = await state();
    const first = question(practice.questionIds[0]);
    for (const id of first.correct) await selectAnswer(id);
    await click('check-answer');
    assert.match(await p.locator('#feedback').innerText(), /Correct answer.*Fixture choice/);
    assert.equal(await p.locator('#feedback .rationale').count(), 4);
    assert.equal(await p.locator('#answer-options input:disabled').count(), 4);
    await click('new-test');
    await click('confirm-action');
    assert.equal(await state(), null);
    assert.deepEqual(await state(KEY), core);

    await click('mode-certification');
    assert.match(await p.locator('#certification-facts').innerText(), /N10-009 V9/);
    assert.deepEqual(await p.locator('#certification-allocation tbody tr td:last-child').allTextContents(), ['21', '18', '17', '12', '22']);
    await click('start-exam');
    const timed = await state();
    assert.equal(timed.deadline - timed.startedAt, duration);
    assert.equal(await p.locator('#question-navigator button').count(), 90);
    await noFeedback(p);
    const multiIndex = timed.questionIds.findIndex(id => question(id).type === 'multiple' && question(id).domain === '1.0');
    await go(multiIndex);
    assert.match(await p.locator('#answer-instructions').innerText(), /Select 2 answers/);
    assert.equal(await p.locator('#question-body pre').innerText(), 'Interface   Status\neth0        UP');
    assert.equal(await p.getByRole('table', { name: 'Interface counters' }).count(), 1);
    const diagram = p.getByRole('img', { name: 'Two switches connected by one link.' });
    await diagram.waitFor();
    await diagram.evaluate(img => img.decode());
    assert.equal(await p.locator('#question-title').evaluate(title => title === document.activeElement), true);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const multi = question(timed.questionIds[multiIndex]);
    assert.deepEqual(await p.locator('#answer-options input').evaluateAll(items => items.map(item => item.value)), timed.choiceOrder[multi.id]);
    for (const id of multi.correct) await selectAnswer(id);
    await click('flag');
    await click(multiIndex < 89 ? 'next' : 'previous');
    assert.match(await p.locator('#progress-text').innerText(), /1 of 90 answered · 1 flagged/);
    await go(multiIndex);
    await whiteboard.click();
    await notes.fill('192.0.2.32/27\nHost range: .33–.62');
    await p.reload();
    await notes.waitFor();
    assert.equal(await notes.inputValue(), '192.0.2.32/27\nHost range: .33–.62');
    const resumed = await state();
    assert.equal(resumed.deadline, timed.deadline);
    assert.deepEqual(resumed.answers[multi.id].sort(), [...multi.correct].sort());
    assert.deepEqual(resumed.flags, [multi.id]);
    assert.equal(resumed.current, multiIndex);
    await noFeedback(p);
    await click('submit-test');
    assert.match(await p.locator('#confirmation-text').innerText(), /1 answered · 89 unanswered · 1 flagged/);
    await click('cancel-action');
    if (prefix) await p.clock.fastForward(duration + 1000);
    else {
      await click('submit-test');
      await click('confirm-action');
    }
    await p.locator('#results').waitFor({ state: 'visible' });
    assert.match(await p.locator('#results').innerText(), /1 correct · 0 incorrect · 89 unanswered · 90 total/);
    assert.match(await p.locator('#exam-outcome').innerText(), prefix ? /Time expired/ : /submitted manually/);
    assert.equal(await p.getByRole('table', { name: 'Performance by domain' }).locator('tbody tr').count(), 5);
    assert.match(await p.locator('#feedback').innerText(), /Related objectives: 2\.1/);
    assert.deepEqual(await state(KEY), core);

    await click('new-test');
    await click('confirm-action');
    assert.equal(await state(), null);
    await p.locator('#certification').selectOption('a-plus-core-2');
    await p.locator('#exam').waitFor({ state: 'visible' });
    assert.deepEqual(await state(KEY), core);
    assert.match(await p.locator('#exam-label').innerText(), /220-1202/);
    await context.close();
  }
  console.log(`PASS ${browser.browserType().name()} ${browser.version()}: Network+ published student journeys, isolated draft guard, both modes, exhibits, review, timing, whiteboard, and Core 2 isolation at both URL prefixes.`);
}

if (process.argv.includes('--local')) {
  const site = path.resolve(__dirname, '../site'), mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    let pathname = new URL(req.url, 'http://localhost').pathname.replace(/^\/it-cyber-student-hub(?=\/)/, '');
    if (pathname.endsWith('/')) pathname += 'index.html';
    const target = path.resolve(site, '.' + decodeURIComponent(pathname));
    if (!target.startsWith(site + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(target, (error, data) => { if (error) { res.writeHead(404).end(); return; } res.setHeader('Content-Type', mime[path.extname(target)] || 'application/octet-stream'); res.end(data); });
  });
  server.listen(0, '127.0.0.1', () => browser(`http://127.0.0.1:${server.address().port}`).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close()));
} else throw new Error('Use --local after a strict MkDocs build.');
