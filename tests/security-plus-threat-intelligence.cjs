// Run after mkdocs build --strict with node tests/security-plus-threat-intelligence.cjs.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const root = 'https://thearchitechnique.github.io/it-cyber-student-hub/';
const index = root + 'practice/pbqs/security-plus/';
const overview = index + 'threat-intelligence-remediation/';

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
    const link = page.locator('.hub-page a[href*="threat-intelligence-remediation"]');
    assert.equal(await link.count(), 1);
    await link.click();
    assert.equal(page.url(), overview);
    await page.getByRole('link', { name: 'Launch Threat Intelligence & Remediation' }).click();
    assert.equal(page.url(), overview + 'app/');
    assert.equal(await page.locator('[data-pbq-nav-container]').count(), 1);
    const input = host => page.locator('#' + host + '-input');
    const output = host => page.locator('#' + host + '-output');
    const results = page.locator('#results');
    const run = async (host, command) => {
      await input(host).fill(command);
      await input(host).press('Enter');
      return (await output(host).textContent()).split(':~# ').at(-1).split('\n').slice(1).join('\n').trim();
    };
    const web = command => run('web', command);
    const emr = command => run('emr', command);
    const score = async expected => {
      await page.click('#submit');
      assert.ok(await results.isVisible());
      assert.equal(await page.locator('#score-number').innerText(), expected + ' / 5');
      assert.equal(await page.locator('.check.ok').count(), expected);
      assert.equal(await page.locator('.check.no').count(), 5 - expected);
    };
    const ungraded = async () => {
      assert.ok(await results.isHidden());
      assert.equal(await page.locator('#score-number').textContent(), '');
      assert.equal(await page.locator('.check').count(), 0);
    };
    const reset = async () => {
      await page.click('#reset');
      await ungraded();
      for (const host of ['web', 'emr']) {
        assert.equal(await input(host).inputValue(), '');
        await input(host).press('ArrowUp');
        assert.equal(await input(host).inputValue(), '');
        assert.doesNotMatch(await output(host).textContent(), /:~# /);
      }
      assert.equal(await page.locator('.window:visible').count(), 4);
      assert.equal(await page.locator('.listing:visible').count(), 8);
      assert.equal(await page.locator('.ioc-row:visible').count(), 10);
      assert.equal(await page.locator('#dark-search').inputValue(), '');
      assert.equal(await page.locator('#ioc-search').inputValue(), '');
    };
    const removeFiles = async () => {
      await web('rm /usr/local/bin/cachemon');
      await emr('rm /tmp/.patient_sync');
    };

    await ungraded();
    assert.doesNotMatch(await page.locator('.scenario').innerText(), /cachemon|patient_sync|198\.51\.100\.77|203\.0\.113\.91|kill -9/);
    await page.fill('#dark-search', 'Healthcare');
    assert.deepEqual(await page.locator('.listing:visible .listing-ip').allTextContents(), ['203.0.113.20']);
    for (const [query, count] of [['active', 6], ['Inactive', 2], ['C2', 3], ['198.51.100.7', 0], ['medrelay', 1]]) {
      await page.fill('#ioc-search', query);
      assert.equal(await page.locator('.ioc-row:visible').count(), count, query);
    }
    assert.match(await page.locator('.ioc-row:visible').innerText(), /Exfiltration.*Active.*MEDIUM/s);
    for (const key of ['dark', 'intel', 'web', 'emr']) {
      const button = page.locator('[data-focus="' + key + '"]');
      await button.press('Enter');
      assert.equal(await page.locator('.window:visible').count(), 1);
      assert.equal(await button.getAttribute('aria-label'), 'Restore all windows');
      await button.press('Space');
      assert.match(await button.getAttribute('aria-label'), /^Enlarge /);
      assert.equal(await page.locator('.window:visible').count(), 4);
    }

    // Empty history and a round trip through history must preserve unsubmitted input.
    await input('web').fill('ps -fp ');
    await input('web').press('ArrowUp');
    assert.equal(await input('web').inputValue(), 'ps -fp ');
    const help = await web('help');
    assert.equal(await web('--help'), help);
    for (const command of ['netstat -antp', 'ps -fp', 'lsof -p', 'ls -l', 'kill -9', 'service', 'chkconfig', 'rm', 'clear']) {
      assert.ok(help.includes(command), command);
    }
    assert.doesNotMatch(await web('netstat'), /LISTEN|4821/);
    assert.match(await web('netstat -p'), /198\.51\.100\.77:443\s+ESTABLISHED\s+4821\/cachemon/);
    const webSockets = await web('netstat -antp');
    assert.equal(webSockets, await web('netstat -a -n -t -p'));
    assert.ok((await web('netstat -a -n -o')).endsWith(webSockets));
    assert.match(await web('netstat -o'), /Linux uses -p.*timers[\s\S]*4821\/cachemon/);
    for (const state of ['LISTEN', 'ESTABLISHED', 'TIME_WAIT', 'CLOSE_WAIT']) assert.ok(webSockets.includes(state));
    assert.match(webSockets, /TIME_WAIT\s+-/);
    assert.match(await web('lsof -p 4821'), /txt.*\/usr\/local\/bin\/cachemon[\s\S]*198\.51\.100\.77:443/);
    assert.match(await web('ps -fp 4821'), /root\s+4821.*--peer 198\.51\.100\.77/);
    assert.match(await web('ls -l /usr/local/bin/'), /rwx.*root.*cachemon/);
    const emrSockets = await emr('netstat -antp');
    assert.match(emrSockets, /203\.0\.113\.91:9443\s+ESTABLISHED\s+5174\/patient_sync/);
    assert.match(await emr('ps -p 5174'), /root\s+5174.*\/tmp\/\.patient_sync/);
    assert.match(await emr('lsof -p 5174'), /txt.*\.patient_sync[\s\S]*203\.0\.113\.91/);
    assert.doesNotMatch(await emr('ls -l /tmp'), /patient_sync/);
    assert.match(await emr('ls -l /tmp/.patient_sync'), /-rwx------.*root/);
    await input('web').press('ArrowUp');
    assert.equal(await input('web').inputValue(), 'ls -l /usr/local/bin/');
    await input('web').press('ArrowDown');
    assert.equal(await input('web').inputValue(), '');
    await input('web').fill('ps -fp ');
    await input('emr').fill('ls -l ');
    await input('web').press('ArrowUp');
    await input('emr').press('ArrowUp');
    assert.equal(await input('web').inputValue(), 'ls -l /usr/local/bin/');
    assert.equal(await input('emr').inputValue(), 'ls -l /tmp/.patient_sync');
    await input('web').press('ArrowDown');
    await input('emr').press('ArrowDown');
    assert.equal(await input('web').inputValue(), 'ps -fp ');
    assert.equal(await input('emr').inputValue(), 'ls -l ');
    await web('clear');
    assert.doesNotMatch(await output('web').textContent(), /netstat/);
    assert.match(await output('emr').textContent(), /netstat/);
    await input('web').press('ArrowUp');
    assert.equal(await input('web').inputValue(), 'clear');

    await score(1);
    assert.match(await results.innerText(), /QuartzDrop.*MedRelay.*kill -9 4821.*service cachemon stop/s);
    for (const invalid of ['netstat -x', 'ps -fp 9999', 'lsof -p 5174', 'ls -l /bogus', 'rm /bogus',
      'kill -9 5174', 'kill 4821', 'service missing stop', 'service cachemon restart', 'chkconfig missing off',
      'service constructor stop', 'rm /usr/sbin/nginx extra', 'ss -antp', 'systemctl stop nginx']) {
      assert.match(await web(invalid), /usage|not found|no process|No such|not available|unrecognized|chkconfig: no/, invalid);
    }
    for (const invalid of ['ps -fp', 'lsof -P 4821', 'ls -L /usr/sbin/nginx', 'kill -9', 'rm',
      'service cachemon', 'service CACHEMON STOP', 'chkconfig nginx OFF']) {
      assert.ok((await web(invalid)).startsWith('usage: ' + invalid.split(' ')[0]), invalid);
    }
    assert.match(await web('KILL -9 4821'), /not available/);
    assert.match(await emr('RM /tmp/.patient_sync'), /not available/);
    assert.match(await emr('ls -l /tmp/.patient_sync'), /-rwx------/);
    assert.match(await web('chkconfig --list nginx'), /3:on/);
    assert.match(await emr('service patient_sync stop'), /unrecognized/);
    assert.doesNotMatch(await emr('chkconfig --list'), /patient_sync/);
    assert.equal(await web('netstat -antp'), webSockets);
    assert.ok(await results.isVisible());
    await web('chkconfig cachemon off');
    await ungraded();
    assert.match(await web('chkconfig --list cachemon'), /3:off/);
    assert.match(await web('service cachemon status'), /running.*4821/);
    await web('service cachemon stop');
    assert.doesNotMatch(await web('netstat -p'), /cachemon/);
    await web('chkconfig cachemon on');
    assert.match(await web('service cachemon status'), /stopped/);
    await web('service cachemon start');
    assert.equal(await web('netstat -antp'), webSockets);
    await web('kill -9 4821');
    assert.equal(await emr('netstat -antp'), emrSockets);
    await emr('kill -9 5174');
    assert.match(await emr('ps -fp 5174'), /not found/);
    assert.doesNotMatch(await emr('netstat -antp'), /203\.0\.113\.91/);
    await score(3);
    await removeFiles();
    await ungraded();
    await score(5);
    assert.match(await web('service cachemon start'), /FAILED/);
    assert.match(await web('service cachemon status'), /stopped/);
    await web('service nginx stop');
    await ungraded();
    await score(4);
    await web('service nginx start');
    await score(5);
    await emr('chkconfig postgresql off');
    await score(4);
    await emr('chkconfig postgresql on');
    await emr('rm /usr/bin/postgres');
    await score(4);

    await input('web').fill('partial');
    await input('emr').fill('draft');
    await page.click('[data-focus="emr"]');
    await page.press('#activity-tab', 'ArrowRight');
    assert.equal(await page.locator('#lesson article').count(), 8);
    assert.doesNotMatch(await page.locator('#lesson').innerText(), /4821|5174|cachemon|patient_sync|198\.51\.100\.77|203\.0\.113\.91|QuartzDrop|MedRelay/);
    const objectives = await page.locator('#lesson a[href*="objective-breakdown"]').evaluateAll(links => links.map(a => a.href));
    assert.equal(new Set(objectives).size, 5);
    await page.click('#return');
    assert.equal(await input('emr').inputValue(), 'draft');
    assert.equal(await page.locator('.window:visible').count(), 1);
    assert.equal(await page.locator('#score-number').innerText(), '4 / 5');
    assert.equal(await page.locator('#ioc-search').inputValue(), 'medrelay');
    await reset();
    assert.equal(await web('netstat -antp'), webSockets);
    assert.equal(await emr('netstat -antp'), emrSockets);
    assert.match(await emr('ls -l /usr/bin/postgres'), /rwx/);
    await score(1);
    await removeFiles();
    await score(3);
    assert.match(await web('lsof -p 4821'), /\(deleted\)/);
    assert.equal(await emr('netstat -antp'), emrSockets);
    await reset();
    await web('service cachemon stop');
    await emr('kill -9 5174');
    await removeFiles();
    await score(5);
    await web('chkconfig cachemon off');
    await score(5);
    await web('rm /usr/sbin/sshd');
    assert.match(await emr('ls -l /usr/sbin/sshd'), /rwx/);
    await score(4);

    for (const width of [1440, 1366, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 840 });
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(await fits(), 'Workstation overflow at ' + width);
      assert.ok(await page.locator('.ioc-row > :nth-child(3)').evaluateAll(cells =>
        cells.every(cell => cell.clientHeight && cell.scrollWidth <= cell.clientWidth)));
      assert.ok(await page.locator('.browser-body, .terminal-input-row').evaluateAll(items =>
        items.every(item => item.scrollWidth <= item.clientWidth)));
      for (const host of ['web', 'emr']) {
        await run(host, 'clear');
        await run(host, 'netstat -antp');
        const box = await output(host).boundingBox();
        const prompt = await input(host).boundingBox();
        assert.ok(prompt.width > 100 && box.y + box.height <= prompt.y);
        if (width >= 1280) assert.ok(await output(host).evaluate(el => el.scrollWidth <= el.clientWidth), host + ' ' + width);
        else assert.ok(await output(host).evaluate(el => getComputedStyle(el).overflowX === 'auto'));
      }
      await page.tap('#lesson-tab');
      assert.ok(await fits(), 'Lesson overflow at ' + width);
      await page.press('#lesson-tab', 'Home');
      assert.ok(await results.isVisible());
    }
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
    console.log('PASS: Security+ intelligence feeds, terminals, scoring, reset, lesson, keyboard, touch, layout and navigation');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
