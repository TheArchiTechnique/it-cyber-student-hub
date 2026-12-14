// Run with node tests/security-plus-password-policy.cjs.
// Add --browser after mkdocs build --strict to exercise the published interface.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const app = 'practice/pbqs/security-plus/password-policy-account-security/app';
const { buildCase, grade, settings, reasons, titles } = require('../docs/' + app + '/model.js');

// Identify each incident by its evidence, independently of display order.
const cases = [
  [
    [/during lunch/, 'minimum', '1 day', '3 days'],
    [/changes ago/, 'history', '8 passwords', '12 passwords'],
    [/Neither password was used/, 'length', '12 characters', '14 characters']
  ], [
    [/typing errors/, 'threshold', '5 attempts', '8 attempts'],
    [/handoff/, 'duration', '15 minutes', '30 minutes'],
    [/count together/, 'counter', '10 minutes', '15 minutes']
  ], [
    [/17-character/, 'screening', 'Block common and compromised passwords'],
    [/payroll clerk/, 'mfa', 'All users'],
    [/many addresses|share one public/, 'throttle', 'By account and IP address', 'By account']
  ], [
    [/every month/, 'maximum', 'No scheduled expiration'],
    [/passphrase/, 'complexity', 'No required character types'],
    [/auditor/, 'length', '15 characters', '8 characters']
  ]
];

function checkPassword(data, row) {
  const { password, user, previous, match } = row;
  const rules = data.current;
  const violations = [];
  if (password.length < parseInt(rules.length)) violations.push('short');
  if (rules.complexity.startsWith('Uppercase')) {
    assert.match(password, /[a-z]/);
    assert.match(password, /[A-Z]/);
    if (!/\d/.test(password)) violations.push('number');
    if (!/[^A-Za-z0-9 ]/.test(password)) violations.push('symbol');
  }
  if (data.index === 0 && password.toLowerCase().includes(user)) violations.push('username');
  if (previous && previous <= parseInt(rules.history)) violations.push('reused');
  if (match === 'Common password' && rules.screening?.includes('common')) violations.push('common');
  if (match === 'Breach match' && rules.screening?.includes('compromised')) violations.push('breach');
  assert.deepEqual(violations, row.reason ? [row.reason] : [], password);
  assert.ok(row.why.length > 40);
  if (row.reason) assert.ok(data.reasons.includes(row.reason) && reasons[row.reason]);
}

function verify(data) {
  const { index, incidents, passwords, fields, current } = data;
  const text = data.brief + incidents.map(item => item.report).join(' ');
  const first = [/12 hours/, /after 4 consecutive/, /many addresses/, /password alone/][index].test(text);
  assert.equal(data.title, titles[index]);
  assert.equal(incidents.length, 3);
  assert.equal(new Set(passwords.map(row => row.user)).size, 5);
  assert.equal(passwords.length, 5);
  assert.ok(passwords.some(p => p.reason) && passwords.some(p => !p.reason));
  assert.deepEqual(fields.slice().sort(), Object.keys(current).sort());
  assert.ok(fields.length > incidents.length);
  for (const field of fields) assert.ok(settings[field][1].includes(current[field]));
  const answers = {};
  const wrong = {};
  for (const [pattern, setting, a, b = a] of cases[index]) {
    const i = incidents.findIndex(item => pattern.test(item.report));
    assert.ok(i >= 0, String(pattern));
    const item = incidents[i];
    assert.equal(item.setting, setting);
    assert.equal(item.value, first ? a : b);
    assert.ok(fields.includes(setting) && settings[setting][1].includes(item.value));
    assert.notEqual(item.value, current[setting]);
    assert.ok(item.why.length > 40);
    answers['setting-' + i] = setting;
    answers['value-' + i] = item.value;
    wrong['setting-' + i] = fields.find(other => other !== setting);
    wrong['value-' + i] = item.value;
    assert.equal(grade(data, { ['setting-' + i]: setting }).earned, 1);
    assert.equal(grade(data, { ['setting-' + i]: setting, ['value-' + i]: current[setting] }).earned, 1);
  }
  passwords.forEach((row, i) => {
    checkPassword(data, row);
    answers['decision-' + i] = row.reason ? 'Reject' : 'Accept';
    wrong['decision-' + i] = row.reason ? 'Accept' : 'Reject';
    if (row.reason) {
      answers['reason-' + i] = row.reason;
      const partial = { ['decision-' + i]: 'Reject' };
      assert.equal(grade(data, partial).earned, 0.5);
      partial['reason-' + i] = data.reasons.find(key => key !== row.reason);
      assert.equal(grade(data, partial).earned, 0.5);
    }
  });
  assert.equal(grade(data, {}).earned, 0);
  assert.equal(grade(data, wrong).earned, 0);
  const perfect = grade(data, answers);
  assert.deepEqual(perfect.sections.map(s => s.points), [6, 5]);
  assert.equal(perfect.total, 11);
  assert.equal(perfect.percent, 100);
  return first;
}

const covered = new Set();
for (let index = 0; index < 4; index++) {
  const variants = new Set();
  for (let seed = 1; seed <= 64; seed++) {
    let state = seed;
    const data = buildCase(index, () => ((state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32));
    variants.add(verify(data));
    for (const row of data.passwords) if (row.reason) covered.add(row.reason);
  }
  assert.equal(variants.size, 2);
}
assert.deepEqual(covered, new Set(Object.keys(reasons)));
console.log('PASS: 256 seeded cases, incident settings and values, password rules and partial credit.');

async function browserChecks() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ executablePath: process.env.PBQ_CHROMIUM_PATH || undefined });
  const errors = [];
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.route('https://**/*', route => route.fulfill({ status: 200, body: '' }));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../site', app, 'index.html')).href);
    const click = selector => page.locator(selector).click();
    const field = name => page.locator('[name="' + name + '"]');
    const choose = (i, action) => page.locator('input[name="decision-' + i + '"][value="' + action + '"]').check();
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const cleared = async () => {
      assert.equal(await page.locator('#results').isVisible(), false);
      assert.equal(await page.locator('.result, #review input:checked, #submit:disabled').count(), 0);
      assert.equal(await page.locator('#review select:enabled').count(), 3);
      assert.equal(await page.innerText('#progress'), '0 of 8 completed');
      assert.equal(await page.locator('#review input[type=checkbox]').count(), 0);
    };
    assert.equal(await page.inputValue('#scenario'), '0');
    for (let index = 0; index < 4; index++) {
      await page.selectOption('#scenario', String(index));
      await click('#load');
      await cleared();
      const data = await page.evaluate(() => current);
      assert.equal(data.index, index);
      verify(data);
      assert.equal(await page.inputValue('#scenario'), String(index));
      assert.equal(await page.locator('#review section').count(), 2);
      for (const width of [320, 390, 768, 1081, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await fits();
        await click('#evidence');
        assert.ok((await page.innerText('#file')).includes(data.brief));
        await fits();
        await page.keyboard.press('Escape');
      }
      await click('#submit');
      assert.match(await page.innerText('#score'), /Score 0%/);
      await click('#retry');
      await cleared();
      assert.deepEqual(await page.evaluate(() => current), data);
      const first = data.incidents[0];
      const setting = field('setting-0');
      await setting.selectOption(first.setting);
      await field('value-0').selectOption(first.value);
      await setting.selectOption(data.fields.find(key => key !== first.setting));
      assert.equal(await field('value-0').inputValue(), '');
      await setting.selectOption(first.setting);
      const r = data.passwords.findIndex(item => item.reason);
      const reason = field('reason-' + r);
      await choose(r, 'Reject');
      await reason.selectOption(data.passwords[r].reason);
      await choose(r, 'Accept');
      assert.ok(await reason.isHidden());
      assert.equal(await reason.inputValue(), '');
      await choose(r, 'Reject');
      await reason.selectOption(data.reasons.find(key => key !== data.passwords[r].reason));
      await page.focus('#activity-tab');
      await page.keyboard.press('ArrowRight');
      assert.ok(await page.locator('#lesson').isVisible());
      await page.keyboard.press('ArrowLeft');
      assert.equal(await setting.inputValue(), first.setting);
      await click('#submit');
      assert.equal(await page.innerText('#score'), 'Score 14% · 1.5/11 points');
      assert.equal(await page.locator('.result').filter({ hasText: 'Partial credit' }).count(), 2);
      assert.ok((await page.innerText('#breakdown')).includes(first.why));
      await click('#revise');
      await cleared();
      if (index % 2) await page.setViewportSize({ width: 320, height: 750 });
      for (const [i, item] of data.incidents.entries()) {
        assert.deepEqual(await field('setting-' + i).evaluate(s => [...s.options].slice(1).map(o => o.value)), data.fields);
        await field('setting-' + i).selectOption(item.setting);
        const value = field('value-' + i);
        assert.deepEqual(await value.evaluate(s => [...s.options].slice(1).map(o => o.value)),
          settings[item.setting][1].filter(v => v !== data.current[item.setting]));
        await value.selectOption(item.value);
      }
      for (const [i, item] of data.passwords.entries()) {
        await choose(i, item.reason ? 'Reject' : 'Accept');
        if (item.reason) await field('reason-' + i).selectOption(item.reason);
      }
      assert.equal(await page.innerText('#progress'), '8 of 8 completed');
      assert.equal(await page.innerText('#breakdown'), '');
      await fits();
      await click('#submit');
      assert.equal(await page.innerText('#score'), 'Score 100% · 11/11 points');
      assert.equal(await page.locator('#review :enabled:is(select, input, #submit)').count(), 0);
      assert.equal(await page.locator('.result.correct').count(), 8);
      assert.equal(await page.locator('#breakdown details').count(), 2);
      assert.doesNotMatch(await page.innerText('#breakdown'), /undefined|NaN/);
      await fits();
      await click('#reset');
      await cleared();
      assert.equal(await page.inputValue('#scenario'), String(index));
      await click('#random');
      assert.notEqual(await page.inputValue('#scenario'), String(index));
      await cleared();
    }
    assert.deepEqual(errors, []);
    console.log('PASS: Chromium, all cases, five widths, policy reference, keyboard tabs, grading, retry, reset and random.');
  } finally {
    await browser.close();
  }
}
if (process.argv.includes('--browser')) browserChecks().catch(error => { console.error(error); process.exitCode = 1; });
