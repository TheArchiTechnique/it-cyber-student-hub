// Run after mkdocs build --strict with node tests/security-plus-secure-architecture.cjs.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const root = 'https://thearchitechnique.github.io/it-cyber-student-hub/';
const index = root + 'practice/pbqs/security-plus/';
const overview = index + 'secure-architecture-placement/';
const solution = ['waf', 'load-balancer', 'autoscaling', 'instance', 'instance', 'instance', 'database', 'database'];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PBQ_CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 1000 }, hasTouch: true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Exercise absolute launch links and relative assets against the local project build.
    await page.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const relative = new URL(url).pathname.slice(new URL(root).pathname.length);
      const file = !relative || relative.endsWith('/') ? relative + 'index.html' : relative;
      return route.fulfill({ path: path.resolve(__dirname, '../site', file) });
    });
    await page.goto(root + 'certifications/comptia/security-plus/');
    const link = page.locator('.hub-page a[href*="secure-architecture-placement"]');
    assert.equal(await link.count(), 1);
    await link.click();
    assert.equal(page.url(), overview);
    await page.getByRole('link', { name: 'Launch Secure Architecture Placement' }).click();
    assert.equal(page.url(), overview + 'app/');
    assert.equal(await page.locator('[data-pbq-nav-container]').count(), 1);
    const slot = id => page.locator('#zone-' + id + ' .slot');
    const bank = kind => page.locator('.component[data-kind="' + kind + '"]');
    const state = () => page.locator('.slot').evaluateAll(nodes => nodes.map(n => n.dataset.kind || null));
    const checkScore = async value => assert.equal(await page.locator('#score').innerText(), value);
    const submit = () => page.click('#submit');
    const ungraded = async () => {
      await checkScore('Not submitted');
      assert.equal(await page.locator('#debrief').isHidden(), true);
      assert.equal(await page.locator('.correct, .incorrect, #review article').count(), 0);
    };
    await ungraded();
    assert.deepEqual(await state(), Array(8).fill(null));
    assert.equal(await page.getByRole('button', { name: /Place component/ }).count(), 8);
    await submit();
    await checkScore('Score: 0 / 8');
    assert.equal(await page.locator('#review h3').filter({ hasText: 'Empty' }).count(), 8);

    const firstReview = page.locator('#review article').first();
    assert.equal(await firstReview.locator('strong').innerText(), 'Correct placement · Web Application Firewall');
    await bank('vpn').press('Enter');
    await slot('a').press('Space');
    await ungraded();
    await bank('load-balancer').press('Space');
    await slot('b').press('Enter');
    await submit();
    await checkScore('Score: 1 / 8');
    assert.match(await page.locator('#review').innerText(), /You selected VPN Concentrator/);
    assert.equal(await firstReview.locator('h3').innerText(), 'A · Incorrect');
    assert.equal(await firstReview.locator('strong').innerText(), 'Correct placement · Web Application Firewall');
    await slot('a').press('Enter');
    await slot('b').press('Space');
    assert.deepEqual((await state()).slice(0, 2), ['load-balancer', 'vpn']);
    await ungraded();
    await slot('a').press('Delete');
    await slot('b').click();
    await slot('a').click();
    assert.deepEqual((await state()).slice(0, 2), ['vpn', null]);
    await bank('proxy').click();
    await slot('a').click();
    assert.equal((await state())[0], 'proxy');
    await page.click('#zone-a .remove');
    assert.deepEqual(await state(), Array(8).fill(null));

    await page.locator('.edge-tier').evaluate(el => el.scrollIntoView({ block: 'center' }));
    await bank('waf').dragTo(slot('a'));
    await bank('vpn').dragTo(slot('b'));
    await slot('b').dragTo(slot('a'));
    assert.deepEqual((await state()).slice(0, 2), ['vpn', 'waf']);
    await slot('a').dragTo(page.locator('#palette'));
    await slot('b').dragTo(slot('a'));
    assert.deepEqual((await state()).slice(0, 2), ['waf', null]);
    await page.locator('#activity-tab').press('ArrowRight');
    assert.equal(await page.locator('#lesson').isVisible(), true);
    assert.equal(await page.locator('.devices section').count(), 7);
    const objectives = await page.locator('#lesson a[target]').evaluateAll(nodes => nodes.map(n => n.href));
    assert.equal(new Set(objectives).size, 3);
    await page.click('#return');
    assert.equal((await state())[0], 'waf');

    // Cancel selections from the bank and the diagram without changing the design.
    for (const control of [bank('proxy'), slot('a')]) {
      await control.press('Space');
      assert.equal(await control.getAttribute('aria-pressed'), 'true');
      await control.press('Enter');
      assert.equal(await control.getAttribute('aria-pressed'), 'false');
    }
    assert.deepEqual(await state(), ['waf', ...Array(7).fill(null)]);
    await page.click('#reset');
    assert.deepEqual(await state(), Array(8).fill(null));
    await ungraded();

    // A complete diagram can be only partially correct, even with all slots filled.
    const mixed = ['load-balancer', 'waf', 'autoscaling', 'instance', 'instance', 'instance', 'proxy', 'vpn'];
    for (const [i, kind] of mixed.entries()) {
      await bank(kind).click();
      await slot('abcdefgh'[i]).click();
    }
    await submit();
    await checkScore('Score: 4 / 8');
    assert.equal(await page.locator('#review article.incorrect').count(), 4);
    assert.equal(await page.locator('#review article.correct').count(), 4);
    await page.click('#lesson-tab');
    await page.click('#activity-tab');
    await checkScore('Score: 4 / 8');
    assert.deepEqual(await state(), mixed);
    await slot('a').click();
    await slot('b').click();
    await ungraded();
    await page.click('#reset');

    await page.setViewportSize({ width: 320, height: 568 });
    const card = bank('waf');
    await card.scrollIntoViewIfNeeded();
    const bankOffset = () => card.evaluate(button => button.offsetTop);
    const top = await bankOffset();
    await card.tap();
    assert.equal(await bankOffset(), top, 'Selecting a long name keeps bank buttons in place');
    await card.tap();
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [i, kind] of solution.entries()) {
      await bank(kind).tap();
      await slot('abcdefgh'[i]).tap();
    }
    assert.deepEqual(await state(), solution);
    await submit();
    await checkScore('Score: 8 / 8');
    assert.equal(await page.locator('#review article.correct').count(), 8);
    assert.equal(await page.locator('.component').count(), 7);
    assert.equal(await page.locator('img').evaluateAll(nodes => nodes.every(img => img.naturalWidth > 0)), true);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const tab of ['lesson', 'activity']) {
        await page.click('#' + tab + '-tab');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, tab + ' at ' + width);
      }
      assert.equal(await page.locator('.slot').evaluateAll(slots =>
        slots.every(slot => slot.scrollWidth <= slot.clientWidth && slot.scrollHeight <= slot.clientHeight)), true);
    }
    await checkScore('Score: 8 / 8');
    await page.click('#zone-h .remove');
    await ungraded();
    await submit();
    await checkScore('Score: 7 / 8');
    await page.click('#reset');
    assert.deepEqual(await state(), Array(8).fill(null));
    await ungraded();

    for (const href of objectives) {
      await page.goto(href);
      assert.ok(await page.evaluate(() => Boolean(document.getElementById(location.hash.slice(1)))), href);
    }
    for (const [key, url] of Object.entries({ certification: index, overview, home: root })) {
      await page.goto(overview + 'app/');
      await page.click('[data-pbq-nav="' + key + '"]');
      assert.equal(page.url(), url);
      if (key === 'certification') assert.equal(await link.count(), 1);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: Security+ placement, grading, review, keyboard, drag, touch, layout and navigation');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
