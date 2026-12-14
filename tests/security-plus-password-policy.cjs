// Run with node tests/security-plus-password-policy.cjs.
// Add --browser after mkdocs build --strict to exercise the published interface.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const app = 'practice/pbqs/security-plus/password-policy-account-security/app';
const { buildCase, grade } = require('../docs/' + app + '/model.js');

const expected = [
  { points: 18, events: ['Routine activity'], accounts: ['disable', 'mfa', 'none', 'rights'], controls: [0, 1] },
  { points: 16, events: ['Legitimate lockout', 'Brute-force guessing', 'Password spraying'],
    accounts: ['investigate', 'investigate', 'none', 'unlock'], controls: [0, 1] },
  { points: 19, events: ['Credential stuffing', 'Likely account compromise'],
    accounts: ['investigate', 'investigate,reset,revoke,mfa', 'none', 'rotate'], controls: [0, 1, 4] },
  { points: 19, events: ['Policy enforcement'], accounts: ['mfa', 'none', 'none', 'rights'], controls: [0, 1] }
];

// Bind actions to evidence, so a swap between two users cannot pass by preserving totals.
const ticketActions = {
  'HR-09': ['rights'], 'HR-18': ['disable'], 'CH-31': ['mfa'], Roster: ['none'],
  'HD-52': ['unlock'], 'SOC-12': ['investigate'], 'SOC-13': ['investigate'],
  'IR-81': ['investigate', 'reset', 'revoke', 'mfa'], 'IR-82': ['investigate'],
  'OP-42': ['rotate'], 'OP-07': ['none']
};
const eventTickets = [['Roster'], ['HD-52', 'SOC-12', 'SOC-13'], ['IR-82', 'IR-81'], ['CH-31']];

function verify(data) {
  const { index, policy, accounts, events, passwords } = data;
  const key = expected[index];
  const first = data.rules[0];
  const targets = [
    [first.includes('12-character') ? '12 characters' : '14 characters', 'All four classes',
      data.rules[1].includes('last 8') ? '8 passwords' : '12 passwords', '1 day',
      data.rules[1].includes('90-day') ? '90 days' : '60 days', 'Admins only'],
    [...(first.includes('4 consecutive') ? ['5 failures', '15 min', '10 min'] : ['8 failures', '30 min', '15 min']), 'Account and source'],
    ['Enforced', '8 passwords', 'All staff'],
    ['15 characters', 'None', 'None', 'Enforced', 'Allow autofill and paste', 'Per account']
  ];
  assert.deepEqual(policy.map(item => item.answer), targets[index]);
  assert.deepEqual(events.map(item => item.answer), key.events);
  assert.equal(new Set(accounts.map(item => item.label)).size, 4);
  assert.deepEqual(accounts.map(item => item.answer.join(',')).sort(), key.accounts);
  assert.deepEqual(data.remedy.answer, key.controls.map(i => data.controls[i][0]));
  if (data.auth) assert.match(data.auth.answer, index === 0 ? /app code/ : /FIDO2.*fingerprint/);
  for (const item of accounts) {
    assert.deepEqual(item.answer, ticketActions[item.evidence.split(' ')[0]]);
    if (item.role === 'Service') assert.ok(!item.choices.some(c => ['reset', 'mfa', 'unlock'].includes(c)));
    if (item.answer.includes('unlock')) assert.equal(item.status, 'Locked');
    if (item.answer.includes('rights')) assert.match(item.group, /Admins/);
    if (item.answer.includes('mfa')) assert.equal(item.mfa, 'Off');
    if (item.answer.includes('revoke')) assert.ok(events.some(e => e.user === item.label && e.result === 'Success'));
  }
  for (const [i, item] of events.entries()) {
    const record = accounts.find(a => item.user.split(' ')[0] === a.label);
    assert.equal(record.evidence.split(' ')[0], eventTickets[index][i]);
    if (i) assert.ok(item.time > events[i - 1].time);
    if (item.result === 'Success') assert.equal(record.last, item.time);
    if (item.result.includes('denied')) assert.equal(record.failures, 0);
    assert.match(item.ip, /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d+$/);
  }
  const minimum = index === 0 ? parseInt(targets[index][0]) : index === 3 ? 15 : 12;
  for (const item of passwords) {
    const issues = [];
    if (item.value.length < minimum) issues.push('too short');
    if (item.previous) issues.push('reused');
    if (item.match === 'Breach list') issues.push('compromised');
    if (item.match === 'Common / expected') issues.push('expected value');
    if (index === 0) {
      if (item.value.includes(item.user)) issues.push('username');
      if (![/[A-Z]/, /[a-z]/, /\d/, /[^a-zA-Z0-9\s]/].every(re => re.test(item.value))) issues.push('missing class');
    }
    assert.ok(issues.length <= 1, 'Unambiguous reason for ' + item.label);
    assert.equal(item.answer, issues.length ? 'Reject · ' + issues[0] : 'Accept');
  }

  const items = Object.values(data.sections).flat();
  const perfect = {}, wrong = {}, all = {};
  for (const item of items) {
    const required = [].concat(item.answer);
    assert.equal(new Set(item.choices).size, item.choices.length);
    assert.ok(required.every(value => item.choices.includes(value)));
    assert.ok(item.why || item.explanations);
    perfect[item.id] = required;
    wrong[item.id] = [item.choices.find(value => !required.includes(value))];
    all[item.id] = Array.isArray(item.answer) ? item.choices : required;
  }
  assert.equal(grade(data, {}).earned, 0);
  assert.equal(grade(data, wrong).earned, 0);
  assert.equal(grade(data, perfect).percent, 100);
  assert.equal(grade(data, perfect).total, key.points);
  const maxima = [[6, 4, 4, 1, 3], [4, 3, 4, 3, 2], [3, 4, 7, 2, 3], [6, 5, 4, 1, 3]];
  assert.deepEqual(grade(data, perfect).sections.map(section => section.points), maxima[index]);
  for (const group of grade(data, all).sections) {
    for (const row of group.rows) {
      assert.ok(row.points >= 0);
      if (Array.isArray(row.item.answer)) assert.ok(row.points < row.max);
    }
  }
  if (index === 2) {
    // Two warranted actions, one unnecessary and two missed on the compromised identity.
    // A penalty on the job record cannot cancel credit from another account.
    const incident = accounts.find(a => a.evidence.startsWith('IR-81'));
    const job = accounts.find(a => a.role === 'Service');
    const mixed = grade(data, { ...perfect, [incident.id]: ['reset', 'revoke', 'disable'],
      [job.id]: ['suspend', 'disable', 'investigate'] });
    assert.deepEqual(mixed.sections.map(s => s.points), [3, 4, 3, 2, 3]);
    assert.equal(mixed.earned, 15);
    assert.equal(mixed.percent, 79);
    const row = mixed.sections[2].rows.find(r => r.item === incident);
    assert.deepEqual(row.missed, ['investigate', 'mfa']);
    assert.deepEqual(row.extra, ['disable']);
  }
  assert.ok(grade(data, all).percent < 100);
  const group = data.remedy.id;
  const partial = grade(data, { ...perfect, [group]: [...perfect[group], ...wrong[group]] });
  assert.equal(partial.earned, key.points - 1);
  assert.equal(partial.sections.at(-1).rows[0].extra.length, 1);
  const missed = grade(data, { [group]: [perfect[group][0]] });
  assert.equal(missed.earned, 1);
  assert.equal(missed.sections.at(-1).rows[0].missed.length, key.controls.length - 1);
}

for (let index = 0; index < 4; index++) {
  const variants = new Set();
  for (let seed = 1; seed <= 64; seed++) {
    let state = seed;
    const data = buildCase(index, () => ((state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32));
    verify(data);
    variants.add(data.passwords.find(row => row.value.includes(' ')).value);
  }
  assert.equal(variants.size, 2);
}
console.log('PASS: 256 seeded reviews, policy profiles, password evidence, event and account keys, scoring and penalties.');

async function browserChecks() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ executablePath: process.env.PBQ_CHROMIUM_PATH || undefined });
  const errors = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.route('https://**/*', route => route.fulfill({ status: 200, body: '' }));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../site', app, 'index.html')).href);
    const click = selector => page.locator(selector).click();
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const cleared = async () => {
      assert.equal(await page.locator('#results').isVisible(), false);
      assert.equal(await page.locator('.result, #review :checked:not(option), #review :disabled').count(), 0);
      assert.match(await page.locator('#progress').innerText(), /^0 of /);
    };
    for (let index = 0; index < 4; index++) {
      await page.selectOption('#scenario', String(index));
      await click('#load');
      await cleared();
      const data = await page.evaluate(() => current);
      verify(data);
      for (const width of [320, 390, 768, 1100, 1440]) {
        await page.setViewportSize({ width, height: 880 });
        await fits();
        await click('#evidence');
        assert.ok(await page.locator('#records').isVisible());
        assert.ok((await page.innerText('#file')).includes(data.brief));
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'evidence');
      }
      await click('#submit');
      assert.match(await page.innerText('#score'), /Score 0%/);
      await click('#retry');
      await cleared();
      assert.deepEqual(await page.evaluate(() => current), data);
      const first = page.locator('#policy select').first();
      await first.selectOption(data.policy[0].choices.find(value => value !== data.policy[0].answer));
      await first.selectOption(data.policy[0].answer);
      await page.focus('#activity-tab');
      await page.keyboard.press('ArrowRight');
      assert.ok(await page.locator('#lesson').isVisible());
      await page.keyboard.press('ArrowLeft');
      assert.equal(await first.inputValue(), data.policy[0].answer);
      await click('#submit');
      assert.match(await page.innerText('#score'), /· 1\//);
      assert.match(await page.innerText('#breakdown'), /Missed/);
      await click('#revise');
      if (index === 1) {
        const locked = page.locator('#accounts tr').filter({ hasText: 'HD-52' });
        const select = action => locked.locator(`input[value="${action}"]`).check();
        const checked = () => locked.locator('input:checked').evaluateAll(nodes => nodes.map(n => n.value).sort());
        await select('none');
        await select('investigate');
        await select('disable');
        await select('unlock');
        assert.deepEqual(await checked(), ['investigate', 'unlock']);
        await select('disable');
        assert.deepEqual(await checked(), ['disable', 'investigate']);
        await select('none');
        assert.deepEqual(await checked(), ['none']);
        await click('#reset');
        await cleared();
      }
      if (index === 2) {
        const compromised = page.locator('#accounts tr').filter({ hasText: 'IR-81' });
        for (const action of ['revoke', 'reset', 'disable']) {
          await compromised.locator(`input[value="${action}"]`).check();
        }
        await click('#submit');
        assert.equal(await page.innerText('#score'), 'Score 5% · 1/19 points');
        const row = page.locator('.result').filter({ hasText: 'Partial (1/4)' });
        const feedback = await row.innerText();
        assert.match(feedback, /Correct selections.*Revoke active sessions/);
        assert.match(feedback, /Correct selections.*Require password reset/);
        assert.match(feedback, /Missed.*Investigate sign-ins.*Enroll in MFA/);
        assert.match(feedback, /Unnecessary.*Disable account/);
        await click('#retry');
      }
      for (const mode of ['incorrect', 'every', 'perfect']) {
        await page.evaluate(mode => {
          for (const item of Object.values(current.sections).flat()) {
            const right = [].concat(item.answer);
            const selected = mode === 'incorrect' ? [item.choices.find(v => !right.includes(v))]
              : mode === 'every' && Array.isArray(item.answer) ? item.choices : right;
            for (const node of document.getElementsByName(item.id)) {
              if (node.tagName === 'SELECT') {
                node.value = selected[0];
                node.dispatchEvent(new Event('change', { bubbles: true }));
              } else if (selected.includes(node.value)) node.click();
            }
          }
        }, mode);
        await click('#submit');
        const score = await page.innerText('#score');
        if (mode === 'perfect') {
          assert.match(score, /Score 100%/);
          assert.equal(await page.locator('.result:not(.correct)').count(), 0);
        } else {
          assert.doesNotMatch(score, /100%/);
          if (mode === 'incorrect') {
            assert.match(score, /Score 0%/);
            assert.match(await page.innerText('#breakdown'), /Unnecessary/);
          }
        }
        assert.equal(await page.locator('#breakdown details').count(), 5);
        assert.doesNotMatch(await page.innerText('#breakdown'), /undefined|NaN/);
        await page.setViewportSize({ width: 320, height: 750 });
        await fits();
        await click('#retry');
      }
      await click('#reset');
      await cleared();
      assert.notDeepEqual(await page.evaluate(() => current), data);
      await click('#submit');
      await click('#random');
      assert.notEqual(await page.locator('#scenario').inputValue(), String(index));
      await cleared();
    }
    assert.deepEqual(errors, []);
    console.log('PASS: Chromium, all cases, five widths, evidence, keyboard tabs, submit, feedback, retry, reset and random.');
  } finally {
    await browser.close();
  }
}
if (process.argv.includes('--browser')) browserChecks().catch(error => { console.error(error); process.exitCode = 1; });
