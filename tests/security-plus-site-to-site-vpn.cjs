// Run after mkdocs build --strict with node tests/security-plus-site-to-site-vpn.cjs.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const root = 'https://thearchitechnique.github.io/it-cyber-student-hub/';
const index = root + 'practice/pbqs/security-plus/';
const overview = index + 'site-to-site-vpn-configuration/';
const pool = ['64.28.15.10', '72.46.82.20', '10.20.10.0/24', '10.40.20.0/24', '10.20.10.1', '10.40.20.1', '0.0.0.0/0'];
const answers = i => ({
  peer: pool[1 - i], auth: 'Pre-shared key', cipher: 'AES-256', hash: 'SHA-256',
  protocol: 'ESP', mode: 'Tunnel Mode', encryption: 'AES-256', integrity: 'HMAC-SHA-256',
  local: pool[2 + i], remote: pool[3 - i]
});

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PBQ_CHROMIUM_PATH || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    // Resolve the production launch URL against the local build. Never contact simulated hosts.
    await context.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(root)) {
        if (pool.some(ip => url.includes(ip))) errors.push(url);
        return route.fulfill({ status: 204 });
      }
      const relative = new URL(url).pathname.slice(new URL(root).pathname.length);
      const file = !relative || relative.endsWith('/') ? relative + 'index.html' : relative;
      return route.fulfill({ path: path.resolve(__dirname, '../site', file) });
    });
    for (const location of [index, root + 'certifications/comptia/security-plus/']) {
      await page.goto(location);
      const link = page.locator('.hub-page a[href*="site-to-site-vpn-configuration"]');
      assert.equal(await link.count(), 1);
      await link.click();
      assert.equal(page.url(), overview);
    }
    await page.getByRole('link', { name: 'Launch Site-to-Site VPN Configuration' }).click();
    assert.equal(page.url(), overview + 'app/');
    assert.deepEqual(await page.locator('[data-pbq-nav]').evaluateAll(links => links.map(a => a.href)), [index, overview, root]);

    const device = i => page.locator('.device').nth(i);
    const select = (key, value) => page.selectOption('#' + key, value);
    const options = id => page.locator('#' + id + ' option').evaluateAll(nodes => nodes.slice(1).map(n => n.value));
    const layout = async () => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(await page.locator('main button:visible, select:visible').evaluateAll(nodes => nodes.filter(node => {
        const box = node.getBoundingClientRect();
        return box.left < 0 || box.right > innerWidth || box.height < 44;
      }).map(n => n.id)), []);
    };
    const submit = async n => {
      assert.equal(await page.locator('.result').count(), 0);
      await page.click('#submit');
      assert.equal(await page.textContent('#score'), 'Score: ' + n + '/20 (' + n * 5 + '%)');
      assert.equal(await page.locator('.result').count(), 20);
      assert.equal(await page.locator('.correct').count(), n);
      assert.equal(await page.locator('#score:focus').count(), 1);
    };
    const configure = async (i, overrides = {}) => {
      await device(i).click();
      for (const [id, value] of Object.entries({ ...answers(i), ...overrides })) {
        if (id === 'protocol') await page.click('#next');
        await select(id, value);
      }
      await page.click('#close');
    };
    for (const i of [0, 1]) {
      const lan = await page.locator('.lan').nth(i).innerText();
      assert.ok(lan.includes(pool[i + 2]) && lan.includes(pool[i + 4]));
      assert.ok((await device(i).innerText()).includes(pool[i]));
    }
    await device(0).press('Enter');
    assert.match(await page.innerText('#progress'), /^0 of 20/);
    assert.ok(await page.locator('#results').isHidden());
    await page.click('#editor .policy');
    assert.ok(await page.isVisible('dialog'));
    assert.doesNotMatch(await page.textContent('dialog'), /AES|SHA-|ESP|Tunnel Mode|pre-shared/i);
    await page.keyboard.press('Escape');
    await page.click('#close');
    await submit(0);
    assert.equal(await page.locator('.unanswered').count(), 20);
    assert.match(await page.innerText('#review'), /incomplete/i);
    assert.doesNotMatch(await page.innerText('#review'), /selected keyed check|meet the policy|tunnel established/i);
    await page.click('#retry');

    const orders = [];
    for (let i = 0; i < 2; i++) {
      await device(i).click();
      for (const id of ['peer', 'local', 'remote']) {
        const list = await options(id);
        assert.deepEqual([...list].sort(), [...pool].sort());
        orders.push(list.join());
      }
      await select('peer', answers(i).peer);
      await page.press('#ike-tab', 'ArrowRight');
      await select('local', answers(i).local);
      await page.click('#diagram');
    }
    assert.ok(new Set(orders).size > 1);
    await device(0).click();
    assert.equal(await page.inputValue('#peer'), pool[1]);
    assert.equal((await options('peer')).join(), orders[0]);
    await page.click('#ipsec-tab');
    await page.press('#activity-tab', 'ArrowRight');
    assert.equal(await page.locator('#lesson article').count(), 11);
    const lesson = await page.textContent('#lesson');
    const packets = page.locator('#modes .packet');
    assert.deepEqual(await packets.nth(1).locator('.sealed').allTextContents(), ['Original payload', 'ESP trailer']);
    assert.deepEqual(await packets.nth(2).locator('.sealed').allTextContents(), ['Original IP header', 'Original payload', 'ESP trailer']);
    for (const i of [1, 2]) {
      const packet = packets.nth(i);
      assert.deepEqual(await packet.locator('.checked').allTextContents(), ['ESP header', ...await packet.locator('.sealed').allTextContents()]);
    }
    for (const address of pool.slice(0, 6)) assert.ok(!lesson.includes(address));
    const links = page.locator('#approach a');
    for (const [i, heading] of ['3.2 Infrastructure placement and secure access', '1.4 Cryptography, keys, and certificates'].entries()) {
      const [popup] = await Promise.all([page.waitForEvent('popup'), links.nth(i).click()]);
      await popup.waitForLoadState();
      assert.ok((await popup.locator('h3:target').innerText()).startsWith(heading));
      await popup.close();
    }
    await page.click('#return');
    assert.ok(await page.isVisible('#ipsec'));
    assert.equal(await page.inputValue('#local'), pool[2]);
    await select('remote', pool[6]);
    await submit(4);
    assert.equal(await page.locator('.unanswered').count(), 15);
    assert.match(await page.innerText('.incorrect'), /0\.0\.0\.0\/0.*every IPv4/s);
    await page.click('#retry');

    for (const i of [0, 1]) await configure(i, { cipher: 'DES', hash: 'MD5', encryption: '3DES', integrity: 'HMAC-MD5' });
    await submit(12);
    assert.equal((await page.innerText('#review')).match(/same settings/g).length, 2);
    assert.match(await page.innerText('#review'), /fall short/);
    await page.click('#retry');
    await configure(0, { peer: pool[0], local: pool[4], remote: pool[6], cipher: 'AES-128', mode: 'Transport Mode' });
    await configure(1);
    await submit(15);
    const feedback = await page.innerText('#review');
    for (const key of ['points back', 'one interface', 'every IPv4', 'disagree on encryption', 'disagree on ipsec mode', 'do not mirror']) {
      assert.ok(feedback.includes(key), key);
    }
    await page.click('#retry');

    // A mirrored pair can still place both LANs behind the wrong gateways.
    for (const i of [0, 1]) await configure(i, { local: answers(i).remote, remote: answers(i).local });
    await submit(16);
    assert.match(await page.innerText('#review'), /mirror each other, but/);
    await page.click('#retry');
    await configure(1);
    await configure(0);
    await device(0).click();
    await page.click('#ipsec-tab');
    await select('protocol', 'AH');
    assert.ok(await page.isDisabled('#encryption'));
    assert.equal(await page.inputValue('#encryption'), '');
    await submit(18);
    assert.equal(await page.locator('.inactive').count(), 1);
    assert.match(await page.innerText('.inactive'), /AH has no encryption/);
    assert.match(await page.innerText('#review'), /disagree on ipsec protocol/);
    await page.click('#retry');
    await device(0).click();
    await page.click('#next');
    await select('protocol', 'ESP');
    assert.equal(await page.inputValue('#encryption'), 'AES-256');
    await submit(20);
    assert.deepEqual(await page.locator('.reviews h4').allTextContents(), Array(2).fill(['Phase 1 (IKE Policy) · 4/4', 'Phase 2 (IPsec Configuration) · 6/6']).flat());
    assert.deepEqual(await page.locator('.breakdown a').allTextContents(), [
      'Headquarters · 10/10 (IKE 4/4, IPsec 6/6)', 'Regional office · 10/10 (IKE 4/4, IPsec 6/6)'
    ]);
    await page.locator('.breakdown a').last().click();
    assert.equal(await page.locator('#review-1:target').count(), 1);
    await page.getByRole('button', { name: 'Back to score' }).click();
    assert.equal(await page.locator('#score:focus').count(), 1);
    // Inspecting an answer preserves the review. Editing it invalidates the score immediately.
    await device(1).click();
    assert.ok(await page.isVisible('#results'));
    await select('peer', pool[1]);
    assert.ok(await page.isHidden('#results'));
    await submit(19);
    assert.match(await page.innerText('.incorrect'), /points back/);
    await device(1).click();
    await select('peer', pool[0]);
    await page.click('#next');
    await select('protocol', 'AH');
    const order = await options('remote');
    page.once('dialog', dialog => dialog.dismiss());
    await page.click('#reset-device');
    assert.equal(await page.inputValue('#protocol'), 'AH');
    page.once('dialog', dialog => dialog.accept());
    await page.press('#reset-device', 'Enter');
    assert.ok(await page.isVisible('#ipsec'));
    assert.ok(await page.isEnabled('#encryption'));
    assert.deepEqual(await options('remote'), order);
    assert.match(await page.innerText('#progress'), /^10 of 20/);
    await select('protocol', 'ESP');
    assert.equal(await page.inputValue('#encryption'), '', 'Reset also clears the cipher previously hidden by AH');
    await select('protocol', '');
    await submit(10);
    assert.equal(await page.locator('.unanswered').count(), 10);
    assert.equal(await page.locator('.reviews section').first().locator('.correct').count(), 10);
    await device(1).click();
    page.once('dialog', dialog => dialog.accept());
    await page.click('#reset-device');
    assert.ok(await page.isHidden('#results'));
    await configure(1);
    await submit(20);
    page.once('dialog', dialog => dialog.dismiss());
    await page.click('#reset');
    assert.ok(await page.isVisible('#results'));
    for (const width of [1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 740 });
      await layout();
      assert.ok((await page.locator('.topology').boundingBox()).height < 568);
      await page.tap('#lesson-tab');
      await layout();
      await page.tap('#activity-tab');
      await page.tap('#retry');
      await device(1).tap();
      await layout();
      await page.tap('#ipsec-tab');
      await layout();
      await submit(20);
    }
    page.once('dialog', dialog => dialog.accept());
    await page.click('#reset');
    for (const i of [0, 1]) {
      await device(i).click();
      assert.deepEqual(await page.locator('select').evaluateAll(nodes => nodes.map(n => n.value)), Array(10).fill(''));
    }
    await submit(0);
    assert.deepEqual(errors, []);
    console.log('PASS: VPN discovery, objectives, controls, shared pools, persistence, feedback, scoring, reset and responsive layouts.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
