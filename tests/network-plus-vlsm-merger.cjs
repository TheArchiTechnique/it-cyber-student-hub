// npm run test:network-plus-vlsm-merger [-- --browser] after mkdocs build --strict.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const M = require('../docs/practice/pbqs/network-plus/vlsm-merger-address-allocation/app/model.js');
// Fixtures independently checked with Python Decimal and ipaddress, not the activity's calculations.
const fixtures = require('./fixtures/vlsm-merger.json');
const solved = scenario => scenario.companies.map(c => ({subnet:c.cidr, first:M.intToIp(c.start), last:M.intToIp(c.broadcast)}));
const original = JSON.stringify(M.scenarios);
assert.equal(M.scenarios.length, 3);
const positions = {subnet:new Set(), start:new Set(), end:new Set()};
for (const [index, fixture] of fixtures.entries()) {
  const source = M.scenarios[index], scenario = M.buildScenario(source);
  assert.equal(source.parent, fixture.parent); assert.equal(source.growthPercent, fixture.growthPercent);
  assert.equal(scenario.companies.length, 3);
  scenario.companies.forEach((company, i) => {
    const expected = fixture.companies[i];
    for (const key of ['name','devices','projected','cidr','mask','hostBits','size','usable']) assert.equal(company[key], expected[key], `${company.name}: ${key}`);
    for (const [key, field] of [['start','network'],['first','first'],['last','last'],['broadcast','broadcast']]) assert.equal(M.intToIp(company[key]), expected[field]);
    assert.equal(company.start % company.size, 0);
    assert.ok(company.start >= scenario.parentStart && company.broadcast <= scenario.parentEnd);
    assert.ok(company.usable >= company.projected && company.size/2-2 < company.projected);
    if (i) assert.equal(company.start, scenario.companies[i-1].broadcast+1);
    for (let seed=1; seed<=200; seed++) {
      let state=seed; const random=()=>((state=(state*1664525+1013904223)>>>0)/2**32);
      const lists = {subnet:M.buildSubnetOptions(company, scenario.companies, scenario, random),
        start:M.buildBoundaryOptions(company, scenario.companies, scenario, 'start', random),
        end:M.buildBoundaryOptions(company, scenario.companies, scenario, 'end', random)};
      for (const [type, options] of Object.entries(lists)) {
        const answer = type === 'subnet' ? company.cidr : type === 'start' ? expected.network : expected.broadcast;
        assert.equal(options.length, type === 'subnet' ? 15 : 12, 'Original choice counts retained');
        assert.equal(new Set(options).size, options.length);
        assert.equal(options.filter(value => value === answer).length, 1);
        positions[type].add(options.indexOf(answer));
      }
      assert.ok(lists.start.includes(expected.first) && lists.end.includes(expected.last), 'Host addresses remain meaningful boundary distractors');
      assert.ok(lists.subnet.some(value => {
        const [ip,prefix] = value.split('/');
        return M.networkStart(M.ipToInt(ip),Number(prefix)) !== M.ipToInt(ip);
      }), 'Misaligned boundaries remain intentional distractors');
    }
  });
  // Every permutation allocates by descending size while preserving its input display order.
  for (const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
    const result = M.buildScenario({...source,companies:order.map(i=>source.companies[i])});
    assert.deepEqual(result.companies.map(c=>c.name), order.map(i=>source.companies[i].name));
    result.companies.forEach(c=>assert.equal(c.cidr, fixture.companies.find(f=>f.name===c.name).cidr));
  }
  const empty = M.grade(scenario,[]);
  assert.equal(empty.coreScore,0); assert.equal(empty.coreUnanswered,3);
  assert.equal(empty.bonusUnanswered,6); assert.equal(empty.bonusIncorrect,0); assert.equal(empty.coreComplete,false);
  const core = M.grade(scenario,solved(scenario).map(s=>({subnet:s.subnet})));
  assert.equal(core.coreScore,3); assert.equal(core.coreComplete,true); assert.equal(core.bonusUnanswered,6); assert.equal(core.bonusIncorrect,0);
  const full = M.grade(scenario,solved(scenario));
  assert.equal(full.coreScore,3); assert.equal(full.bonusScore,6); assert.equal(full.bonusUnanswered,0);
  const partial = M.grade(scenario,[solved(scenario)[0],{subnet:'wrong',first:'wrong'},{}]);
  assert.equal(partial.coreScore,1); assert.equal(partial.coreUnanswered,1);
  assert.equal(partial.bonusScore,2); assert.equal(partial.bonusIncorrect,1); assert.equal(partial.bonusUnanswered,3);
  const wrong = M.grade(scenario,Array.from({length:3},()=>({subnet:'wrong',first:'wrong',last:'wrong'})));
  assert.equal(wrong.coreScore,0); assert.equal(wrong.coreUnanswered,0); assert.equal(wrong.bonusIncorrect,6);
  for (let coreScore=0; coreScore<=3; coreScore++) for (let bonusScore=0; bonusScore<=6; bonusScore++) {
    const answers=solved(scenario).map((answer,i)=>({subnet:i<coreScore ? answer.subnet : 'wrong',
      first:2*i<bonusScore ? answer.first : '', last:2*i+1<bonusScore ? answer.last : ''}));
    const result=M.grade(scenario,answers);
    assert.equal(result.coreScore,coreScore); assert.equal(result.bonusScore,bonusScore);
    assert.equal(result.coreComplete,coreScore===3,'Bonus performance cannot change core completion');
    assert.equal(result.bonusUnanswered,6-bonusScore); assert.equal(result.bonusIncorrect,0);
  }
  assert.deepEqual(M.grade(scenario,solved(scenario)),full,'Repeated grading is deterministic');
}
assert.equal(JSON.stringify(M.scenarios), original,'Building, option generation, and grading preserve approved scenario data');
for (const indices of Object.values(positions)) assert.ok(indices.size > 5,'Correct answers occupy varied positions');
for (const [devices,growth,expected] of [[100,10,110],[230,10,253],[58,20,70],[135,90,257],[100,27,127]]) assert.equal(M.projectedHosts(devices,growth),expected);
for (const [hosts,prefix] of [[2,30],[62,26],[63,25],[126,25],[127,24],[254,24],[255,23],[510,23],[511,22],
  [1022,22],[1023,21],[2046,21],[2047,20],[4094,20],[4095,19],[8190,19],[8191,18]]) assert.equal(M.smallestPrefix(hosts),prefix);
for (const [devices,growth,hosts,prefix] of [[248,25,310,23],[20,25,25,27],[840,25,1050,21],[101,25,127,24]]) {
  assert.equal(M.projectedHosts(devices,growth),hosts);
  assert.equal(M.smallestPrefix(M.projectedHosts(devices,growth)),prefix);
}
for (const capacity of [62,126,254,510,1022,2046,4094,8190]) {
  const unchanged=M.projectedHosts(capacity/2,100);
  assert.equal(unchanged,capacity); assert.equal(2**(32-M.smallestPrefix(unchanged))-2,capacity,'An exact capacity match does not increase subnet size');
}
for (const ip of ['0.0.0.0','10.72.63.255','172.22.73.255','192.168.89.255','255.255.255.255']) assert.equal(M.intToIp(M.ipToInt(ip)),ip);
for (const ip of ['256.0.0.1','1.2.3','1.2.3.4.5','a.0.0.1','-1.0.0.1']) assert.throws(()=>M.ipToInt(ip));
for (const cidr of ['10.72.1.0/16','10.0.0.0/33','10.0.0.0/','10.0.0.0/24x']) assert.throws(()=>M.parseCidr(cidr));
assert.throws(()=>M.intToIp(2**32)); assert.throws(()=>M.intToIp(-1));
assert.throws(()=>M.projectedHosts(0,20)); assert.throws(()=>M.projectedHosts(100,-20));
assert.throws(()=>M.buildScenario({...M.scenarios[0],parent:'10.72.0.0/24'}),/exceed/);
console.log('PASS model: nine independent allocation fixtures, 18 organization permutations, 5,400 shuffled option sets, threshold arithmetic, IPv4 boundaries, and separate core/bonus grading.');

async function browserTests() {
  const {chromium} = require('playwright');
  const site=path.resolve(__dirname,'../site'), prefix='/it-cyber-student-hub';
  const appPath='practice/pbqs/network-plus/vlsm-merger-address-allocation/app/';
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mjs':'text/javascript'};
  const server=http.createServer(async(req,res)=>{
    try {
      let route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(route.startsWith(prefix+'/'))route=route.slice(prefix.length);
      let file=path.resolve(site,'.'+route);
      assert.ok(file === site || file.startsWith(site+path.sep));
      if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
      res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));
    } catch {res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.PBQ_CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
    const context=await browser.newContext({viewport:{width:1440,height:1000}}), page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.fulfill({status:204,body:''}));
    const field=(i,key)=>page.locator(`#company-${i}-${key}`);
    const feedback=page.locator('#feedback');
    async function check(core,bonus) {
      await page.locator('#checkBtn').click();
      assert.equal(await feedback.isVisible(),true);
      assert.equal(await page.locator('#scoreText').textContent(),`Core: ${core} / 3 | Bonus: ${bonus} / 6`);
      assert.equal(await feedback.evaluate(node=>node === document.activeElement),true,'Grading moves focus to results');
    }
    async function selectCore(fixture) {for(const [i,c]of fixture.companies.entries())await field(i,'subnet').selectOption(c.cidr);}
    async function selectBonus(fixture) {for(const [i,c]of fixture.companies.entries()){await field(i,'first').selectOption(c.network);await field(i,'last').selectOption(c.broadcast);}}
    async function wrongValue(i,key,answer) {
      const options=await field(i,key).locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
      return options.find(value=>value && value!==answer);
    }
    async function clean() {
      assert.equal(await feedback.isVisible(),false);
      assert.equal(await page.locator('#explanations').textContent(),'');
      assert.equal(await page.locator('#companyRows select').evaluateAll(nodes=>nodes.every(n=>n.value==='')),true);
      assert.equal(await page.locator('#companyRows [aria-invalid]').count(),0);
    }
    async function layout() {
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No page overflow');
      const table=page.locator('#activity .table-scroll');
      assert.equal(await table.evaluate(node=>node.scrollWidth>node.clientWidth),true,'Narrow table scrolls within its own region');
      assert.equal(await table.getAttribute('tabindex'),'0');
      await table.evaluate(node=>node.scrollLeft=node.scrollWidth);
      assert.ok(await table.evaluate(node=>node.scrollLeft)>0);
    }
    for(const base of [origin+'/',origin+prefix+'/']) {
      await page.goto(base+appPath); await page.waitForSelector('#company-0-subnet'); await clean();
      assert.equal(await page.locator('h1').count(),1);
      assert.equal(await page.locator('[data-pbq-nav-container]').count(),1,'Reuse the build-injected PBQ navigation');
      for(const nav of ['certification','overview','home']) {
        const link=page.locator(`[data-pbq-nav="${nav}"]`), href=await link.getAttribute('href');
        assert.equal((await page.request.get(new URL(href,page.url()).href)).status(),200);
      }
      const lesson=await page.locator('#lesson').textContent();
      for(const fixture of fixtures)for(const c of fixture.companies)assert.ok(!lesson.includes(c.cidr),'Lesson never discloses scenario allocations');
      assert.equal(await page.locator('#capacity-table tbody tr').count(),15);
      await page.locator('#activity-tab').focus(); await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#lesson-tab').getAttribute('aria-selected'),'true');
      assert.equal(await page.locator('#lesson').isVisible(),true);
      await page.keyboard.press('Home');
      assert.equal(await page.locator('#activity-tab').getAttribute('aria-selected'),'true');
      for(const [scenarioIndex,fixture]of fixtures.entries()) {
        assert.equal(await page.locator('#scenarioCounter').textContent(),`Scenario ${scenarioIndex+1} of 3`);
        assert.equal(await page.locator('#scenarioCopy').textContent(),M.scenarios[scenarioIndex].copy);
        await check(0,0);
        assert.match(await page.locator('#summaryText').textContent(),/incomplete.*3 unanswered/);
        assert.match(await page.locator('#bonusSummary').textContent(),/0 incorrect, and 6 unanswered/);
        assert.equal(await page.locator('select.incorrect').count(),0,'Blank bonus answers are not errors');
        assert.equal(await page.locator('select.unanswered').count(),3);
        await check(0,0); assert.match(await page.locator('#attemptText').textContent(),/Attempt 2/);
        await selectCore(fixture); await check(3,0);
        assert.match(await page.locator('#summaryText').textContent(),/^Core assessment complete/);
        assert.equal(await feedback.evaluate(n=>n.classList.contains('success')),true);
        assert.equal(await page.locator('select[aria-invalid]').count(),0);
        await page.locator('#lesson-tab').click(); await page.locator('#return-activity').click();
        assert.equal(await field(0,'subnet').inputValue(),fixture.companies[0].cidr,'Lesson switching preserves choices');
        assert.equal(await feedback.isVisible(),true,'Lesson switching preserves submitted review');
        await selectBonus(fixture); assert.equal(await feedback.isVisible(),false,'Edited answers clear stale results');
        await check(3,6); assert.match(await page.locator('#summaryText').textContent(),/^Full completion/);
        for(const c of fixture.companies)assert.ok((await page.locator('#explanations').textContent()).includes(c.cidr));
        if(scenarioIndex===1)assert.match(await page.locator('#explanations').textContent(),/135 current hosts × 1\.90 = 256\.5\. Round upward to 257 projected hosts/);
        await field(0,'last').selectOption(''); await check(3,5);
        assert.match(await page.locator('#bonusSummary').textContent(),/5 correct, 0 incorrect, and 1 unanswered/);
        await field(0,'last').selectOption(await wrongValue(0,'last',fixture.companies[0].broadcast)); await check(3,5);
        assert.match(await page.locator('#bonusSummary').textContent(),/5 correct, 1 incorrect, and 0 unanswered/);
        assert.match(await page.locator('#summaryText').textContent(),/^Core assessment complete/);
        await page.locator('#resetBtn').click(); await clean();
        await field(0,'subnet').selectOption(fixture.companies[0].cidr);
        await field(1,'subnet').selectOption(await wrongValue(1,'subnet',fixture.companies[1].cidr));
        await check(1,0);assert.match(await page.locator('#summaryText').textContent(),/1 correct, 1 incorrect, and 1 unanswered/);
        await field(2,'subnet').selectOption(fixture.companies[2].cidr);await check(2,0);
        await selectBonus(fixture);await check(2,6);
        assert.match(await page.locator('#summaryText').textContent(),/needs revision: 2 correct, 1 incorrect, and 0 unanswered/);
        for(let i=0;i<3;i++)await field(i,'subnet').selectOption('');
        await check(0,6);assert.match(await page.locator('#summaryText').textContent(),/incomplete: 0 correct, 0 incorrect, and 3 unanswered/);
        for(const [i,c]of fixture.companies.entries())for(const [key,answer]of [['subnet',c.cidr],['first',c.network],['last',c.broadcast]])await field(i,key).selectOption(await wrongValue(i,key,answer));
        await check(0,0); assert.match(await page.locator('#summaryText').textContent(),/needs revision/);
        assert.match(await page.locator('#bonusSummary').textContent(),/6 incorrect, and 0 unanswered/);
        await page.locator('#nextBtn').click(); await clean();
      }
      assert.equal(await page.locator('#scenarioCounter').textContent(),'Scenario 1 of 3','Last scenario cycles to first');
      // Keyboard operation reaches an accessible native select and changes its value.
      await field(0,'subnet').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      assert.ok(await field(0,'subnet').inputValue());
      for(const [i,c]of fixtures[0].companies.entries())for(const key of ['subnet','first','last'])assert.ok((await field(i,key).getAttribute('aria-label')).includes(c.name));
      const orders=new Set();
      for(let i=0;i<5;i++) {await page.locator('#resetBtn').click();orders.add(await field(0,'subnet').textContent());}
      assert.ok(orders.size>1,'Reset reshuffles rendered options');
      await page.locator('[data-pbq-nav="overview"]').click();
      const launch=await page.getByRole('link',{name:'Launch VLSM Merger Address Allocation PBQ'}).getAttribute('href');
      assert.equal(launch,'https://thearchitechnique.github.io/it-cyber-student-hub/'+appPath);
      assert.equal((await page.request.get(base+appPath)).status(),200);
      // The overview retains the Hub's canonical launch-link convention.
      await page.goto(base+appPath);await page.waitForSelector('#company-0-subnet');
      for(const width of [390,320]) {
        await page.setViewportSize({width,height:844});await layout();
        await page.locator('#lesson-tab').click();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Lesson fits narrow viewport');
        await page.locator('#activity-tab').click();
      }
      await page.setViewportSize({width:1440,height:1000});
    }
    assert.deepEqual(errors,[],'No browser console or runtime errors');
    await context.close();
    console.log('PASS browser: all three scenarios at root and project subpath; empty, core-only, full, partial, incorrect, repeated, and revised attempts; optional clearing; reset/cycle/randomization; lesson/return navigation; keyboard labels/focus; 320px/390px layouts; console errors.');
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
if(process.argv.includes('--browser'))browserTests().catch(error=>{console.error(error);process.exitCode=1;});
