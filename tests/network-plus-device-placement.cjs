// npm run test:network-plus-device-placement [-- --browser] after mkdocs build --strict.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const M = require('../docs/practice/pbqs/network-plus/device-placement-configuration/app/model.js');
const placements = {p1:'firewall',p2:'router',p3:'switch',p4:'wap',p5:'extender'};
const firewall = {dns:'PERMIT',https:'PERMIT',management:'PERMIT','inbound-https':'DENY','inbound-http':'DENY'};
const radio = {mode:'802.11ac',band:'5',channel:'36',security:'wpa2',passphrase:'Cedar!River82'};
function solved() { return {placements:{...placements},configs:{wap:{...radio},extender:{...radio},firewall:{...firewall}}}; }
assert.equal(M.grade(solved()).score,17);
assert.equal(M.grade({...solved(),placements:{}}).score,0,'Unplaced devices earn no configuration points');
const incorrect = solved();
incorrect.placements = {p1:'router',p2:'switch',p3:'wap',p4:'extender',p5:'firewall'};
assert.equal(M.grade(incorrect).score,0,'Incorrect placements with correct saved configurations earn zero');
const wrongRadio = {mode:'802.11g',band:'5',channel:'1',security:'open',passphrase:''};
incorrect.configs = {wap:{...wrongRadio},extender:{...wrongRadio},firewall:{dns:'DENY',https:'DENY',management:'DENY','inbound-https':'PERMIT','inbound-http':'PERMIT'}};
assert.equal(M.grade(incorrect).score,0,'A completely incorrect attempt earns zero');
incorrect.placements = {...placements};
assert.equal(M.grade(incorrect).score,5,'Correct placements with all configuration criteria incorrect earn five');
assert.deepEqual(Object.fromEntries([...new Set(M.grade(solved()).decisions.map(d=>d.group))].map(group=>[group,M.grade(solved()).decisions.filter(d=>d.group===group).length])),{'Device placement':5,'WAP configuration':3,'Extender configuration':4,'Firewall rules':5});
const deductions = {p1:6,p2:1,p3:1,p4:4,p5:5};
for (const [slot,lost] of Object.entries(deductions)) {
  const s = solved(); delete s.placements[slot];
  assert.equal(M.grade(s).score,17-lost,slot+': placement and associated configuration gating');
  s.placements[slot] = 'hub';
  assert.equal(M.grade(s).score,17-lost,'Hub has no extra penalty');
}
for (const device of ['wap','extender']) {
  for (const [key,value,lost] of [['mode','802.11n',0],['channel','40',1],['security','open',device === 'extender' ? 2 : 3],['passphrase','Wrong!Pass9',device === 'extender' ? 1 : 1]]) {
    const s = solved(); s.configs[device][key] = value;
    // Changing the WAP credential makes the saved extender credential cease to match.
    assert.equal(M.grade(s).score,17-lost,device+': '+key);
  }
}
for (const id of Object.keys(firewall)) {
  const s=solved(); s.configs.firewall[id] = firewall[id] === 'PERMIT' ? 'DENY' : 'PERMIT';
  assert.equal(M.grade(s).score,16,id+': one independent firewall point');
}
const s = solved(), before = structuredClone(s.configs);
M.place(s,'hub','p1'); assert.equal(s.placements.p1,'hub');
assert.ok(!Object.values(s.placements).includes('firewall'),'Displaced firewall is available again');
M.place(s,'hub','p2'); assert.ok(!s.placements.p1); assert.equal(s.placements.p2,'hub');
M.place(s,'hub',null); assert.ok(!Object.values(s.placements).includes('hub'));
assert.deepEqual(s.configs,before,'Moving and removing devices preserves saved configurations');
assert.equal(M.place(s,'bad','p1'),false); assert.equal(M.place(s,'switch','bad'),false);
for (let seed=1;seed<=500;seed++) {
  let number=seed; const random=()=>((number=(number*1664525+1013904223)>>>0)/4294967296);
  const attempt=M.fresh(random);
  assert.equal(M.grade(attempt).score,0);
  assert.equal(M.validation(attempt.configs.wap),'');
  assert.equal(M.validation(attempt.configs.extender),'');
  assert.ok(!Object.hasOwn(attempt.configs.extender,'name'),'Passphrase randomization never targets the name');
  attempt.placements={...placements};
  assert.ok(M.grade(attempt).score<17,'New attempts always require a configuration change');
  for (let step=0;step<20;step++) {
    M.place(attempt,Object.keys(M.devices)[Math.floor(random()*6)],Object.keys(placements)[Math.floor(random()*5)]);
    assert.equal(new Set(Object.values(attempt.placements)).size,Object.keys(attempt.placements).length);
    const score=M.grade(attempt).score; assert.ok(score>=0 && score<=17);
  }
}
for (const config of [ {...radio,band:'2.4'}, {...radio,channel:'1'}, {...radio,mode:'802.11g'}, {...radio,security:'wpa'}, {...radio,passphrase:'short'} ]) {
  const attempt=solved(), copy=structuredClone(attempt.configs.extender);
  assert.ok(M.saveConfig(attempt,'extender',config));
  assert.deepEqual(attempt.configs.extender,copy,'Invalid drafts cannot alter saved configuration');
}
for (const mode of ['802.11g','802.11n','802.11ac']) for (const band of ['2.4','5']) for (const channel of ['1','6','11','36','40','44','48']) {
  const valid = (mode === '802.11g' ? band === '2.4' : mode === '802.11ac' ? band === '5' : true) && (band === '2.4' ? ['1','6','11'] : ['36','40','44','48']).includes(channel);
  assert.equal(M.validation({...radio,mode,band,channel}) === '',valid,`${mode}/${band}/${channel}`);
}
const saved=solved(), draft={...radio,channel:'44'};
assert.equal(M.saveConfig(saved,'extender',draft),''); draft.channel='48';
assert.equal(saved.configs.extender.channel,'44','Saved state is independent of draft objects');
assert.equal(M.saveConfig(saved,'wap',{...radio,passphrase:'Changed!Pass9'}),'');
assert.equal(saved.configs.wap.passphrase,radio.passphrase,'Corporate WAP credential is read-only');
assert.equal(M.saveConfig(saved,'extender',{...radio,security:'enterprise',passphrase:''}),'');
assert.equal(M.grade(saved).decisions.find(d=>d.id==='extender-passphrase').correct,false,'Enterprise mode cannot earn shared-passphrase credit');
assert.deepEqual(M.rules.map(r=>[r.direction,r.source,r.destination,r.service]),[
  ['Outbound','192.168.0.0/24','Internet','TCP/UDP 53'],['Outbound','192.168.0.0/24','Internet','TCP 443'],
  ['Inbound','203.0.113.10/32','192.168.0.10/32','TCP 22'],['Inbound','Internet','192.168.0.0/24','TCP 443'],['Inbound','Internet','192.168.0.0/24','TCP 80']
]);
// Independent supported-mode fixtures replace the former single-channel answer key.
let acceptedSolutions = 0;
for (const [band,standards,channels] of [['2.4',['802.11g','802.11n'],['1','6','11']],['5',['802.11n','802.11ac'],['36','40','44','48']]]) {
  for (const upstream of standards) for (const downstream of standards) for (const channel of channels) {
    const attempt=solved();
    attempt.configs.wap={...radio,mode:upstream,band,channel};
    attempt.configs.extender={...radio,mode:downstream,band,channel};
    assert.equal(M.validation(attempt.configs.wap),'');assert.equal(M.validation(attempt.configs.extender),'');
    assert.equal(M.grade(attempt).score,17,`${upstream}/${downstream}, ${band} GHz, channel ${channel}`);
    assert.match(M.grade(attempt).decisions.find(d=>d.id==='wap-channel').actual,new RegExp(channel));
    const mismatched=structuredClone(attempt);mismatched.configs.extender.channel=channels.find(c=>c!==channel);
    assert.equal(M.grade(mismatched).score,16,'A valid but incompatible upstream channel loses one point');
    acceptedSolutions++;
  }
}
assert.equal(acceptedSolutions,28);
const crossBand=solved();crossBand.configs.wap={...radio,mode:'802.11n',band:'2.4',channel:'6'};
assert.equal(M.grade(crossBand).score,15,'Different bands lose upstream radio and channel compatibility credit');
for (const security of ['open','wep','wpa','enterprise']) {
  const insecure=solved();
  insecure.configs.wap={...radio,mode:'802.11g',band:'2.4',channel:'6',security};
  insecure.configs.extender={...insecure.configs.wap};
  if(security==='wep')insecure.configs.wap.passphrase=insecure.configs.extender.passphrase='0123456789';
  assert.equal(M.validation(insecure.configs.wap),'');
  assert.equal(M.grade(insecure).score,14,'Matching unsupported/insecure business authentication earns no security or credential credit');
  assert.equal(M.grade(insecure).decisions.find(d=>d.id==='extender-passphrase').correct,false,'Matching insecure credentials do not satisfy the credential criterion');
}
for(const passphrase of ['',undefined,null,4])assert.ok(M.validation({...radio,passphrase}));
assert.deepEqual(M.locations,{p1:'Building A',p2:'Building A',p3:'Building A',p4:'Building A',p5:'Building B'},'Placement descriptions contain only neutral physical locations');
console.log('PASS model: 28 full-credit wireless alternatives, mixed-mode interoperability, insecure/mismatched settings, placement gating, independent partial credit, 500 randomized attempts, and 10,000 device moves.');

async function browserTests() {
  const {chromium} = require('playwright');
  const site=path.resolve(__dirname,'../site'), prefix='/it-cyber-student-hub';
  const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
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
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',message=>{if(message.type()==='error' && !message.text().includes('net::ERR_FAILED'))errors.push(message.text());});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.fulfill({status:204,body:''}));
    const inventory=page.locator('#device-tray [data-device]');
    async function conserved() {
      const ids=await page.locator('#device-tray [data-device],#placement-targets [data-device]').evaluateAll(nodes=>nodes.map(n=>n.dataset.device));
      assert.deepEqual(ids.sort(),Object.keys(M.devices).sort(),'Every device exists exactly once');
    }
    async function placeAll() {for(const [slot,id]of Object.entries(placements))await page.locator('#select-'+slot).selectOption(id);}
    async function open(id) {await page.locator(`[data-config="${id}"]`).click();assert.equal(await page.locator('#config-dialog').evaluate(d=>d.open),true);}
    async function save() {await page.getByRole('button',{name:'Save',exact:true}).click();assert.equal(await page.locator('#config-error').textContent(),'');await page.waitForFunction(()=>!document.querySelector('#config-dialog').open);}
    let corporateCredential;
    async function configure(id,config={mode:'802.11ac',band:'5',channel:'36'}) {
      await open(id);await page.locator('#'+id+'-mode').selectOption(config.mode);await page.locator('#'+id+'-band').selectOption(config.band);
      await page.locator('#'+id+'-channel').selectOption(config.channel);await page.locator('#'+id+'-security').selectOption('wpa2');
      if(id==='wap')corporateCredential=await page.locator('#wap-passphrase').inputValue();
      if(id==='extender')await page.locator('#extender-passphrase').fill(corporateCredential);
      await save();
    }
    async function score(expected) {await page.locator('#submit').click();assert.equal(await page.locator('#results .score').textContent(),`${expected} / 17`);}
    for (const base of [origin+'/',origin+prefix+'/']) {
      const app=base+'practice/pbqs/network-plus/device-placement-configuration/app/';
      await page.goto(app);await page.waitForSelector('#inventory-hub');
      assert.equal(await page.locator('#results').isVisible(),false);
      assert.equal(await page.locator('.review,.mark').count(),0,'No pre-submission grading indicators');
      assert.deepEqual(await page.locator('.board svg text').allTextContents(),['BUILDING A','BUILDING B','Internet','≈ 50 feet'],'Only neutral physical diagram labels are shown');
      assert.equal(await page.locator('.diagram-key,.slot img,.slot svg,.board [title]').count(),0,'No legend, device silhouettes, or functional tooltips');
      assert.doesNotMatch(await page.locator('#diagram-svg-desc').textContent(),/wireless|wired|ethernet|firewall|router|switch|access point|extender|security|reception|coverage/i,'Accessible diagram descriptions add no answers');
      assert.deepEqual(await page.locator('.location-card p').allTextContents(),Object.values(M.locations));
      assert.equal(await page.locator('[data-connections] path').evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n).stroke)).size),1,'All connection paths use the same neutral color');
      assert.equal(await page.locator('.slot').evaluateAll(nodes=>new Set(nodes.map(n=>{const s=getComputedStyle(n);return [s.width,s.height,s.backgroundColor,s.borderColor,s.borderRadius].join('|');})).size),1,'Every empty location has the same styling');
      for(const label of await page.locator('.slot button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))))assert.match(label,/^P[1-5]: Empty placement location\. Place selected device\.$/);
      assert.doesNotMatch(await page.locator('.instructions').textContent(),/\bWAP\b|\bextender\b|\bfirewall\b/i,'Interaction instructions do not name the assessed equipment');
      const scenario=await page.locator('#work-order-title').evaluate(n=>n.parentElement.textContent);
      assert.doesNotMatch(scenario,/802\.11|GHz|WPA2|channel 36|192\.168|\bPERMIT\b|\bDENY\b/,'Business requirements do not supply configuration answers');
      const lesson=await page.locator('#lesson').textContent();
      assert.ok(lesson.trim().split(/\s+/).length>1500,'Lesson provides substantial independent teaching');
      assert.doesNotMatch(lesson,/\bP[1-5]\b|\bCORP\b|192\.168\.0\.|203\.0\.113\.10/,'Lesson does not reproduce activity-specific locations, addressing, or credentials');
      assert.equal(await page.locator('#lesson .board,#lesson .slot').count(),0);
      assert.equal(await page.locator('#lesson>article[id^="lesson-"]').count(),7);
      await conserved();
      await page.locator('#inventory-hub').dragTo(page.locator('#target-p1'));await conserved();
      await page.locator('#inventory-switch').dragTo(page.locator('#target-p1'));await conserved();
      assert.equal(await page.locator('#inventory-hub').count(),1,'Occupied drop returns the old device');
      await page.locator('#target-p1').dragTo(page.locator('#target-p3'));await conserved();
      await page.locator('#target-p3').dragTo(page.locator('#device-tray'));await conserved();
      assert.equal(await inventory.count(),6);
      assert.equal(await page.locator('.drop-over').count(),0,'A completed inventory drop clears its highlight without relying on dragend bubbling');
      // Keyboard selection and placement, then dropdown alternatives.
      await page.locator('#inventory-firewall').focus();await page.keyboard.press('Enter');
      await page.locator('#target-p1').focus();await page.keyboard.press('Enter');
      assert.equal(await page.locator('#select-p1').inputValue(),'firewall');
      await placeAll();await conserved();
      await open('wap');
      const initial={};for(const key of ['mode','band','channel','security'])initial[key]=await page.locator('#wap-'+key).inputValue();
      await page.locator('#wap-mode').selectOption('802.11g');
      assert.deepEqual(await page.locator('#wap-band option').evaluateAll(n=>n.map(o=>o.value)),['2.4']);
      assert.deepEqual(await page.locator('#wap-channel option').evaluateAll(n=>n.map(o=>o.value)),['1','6','11']);
      await page.locator('#wap-mode').selectOption('802.11n');
      assert.deepEqual(await page.locator('#wap-band option').evaluateAll(n=>n.map(o=>o.value)),['2.4','5']);
      await page.locator('#wap-band').selectOption('5');
      assert.deepEqual(await page.locator('#wap-channel option').evaluateAll(n=>n.map(o=>o.value)),['36','40','44','48']);
      await page.locator('#wap-security').selectOption('enterprise');
      assert.match(await page.locator('#security-note').textContent(),/802.1X/);
      await page.getByRole('button',{name:'Cancel',exact:true}).click();await open('wap');
      for(const key of Object.keys(initial))assert.equal(await page.locator('#wap-'+key).inputValue(),initial[key],'Cancel restores '+key);
      assert.equal(await page.locator('#wap-name').inputValue(),'WAP1');
      await page.keyboard.press('Escape');
      await configure('wap');await open('wap');
      const corporate=await page.locator('#wap-passphrase').inputValue();
      assert.equal(await page.locator('#wap-channel').inputValue(),'36','Saved settings persist');
      await page.locator('#wap-channel').selectOption('44');await page.getByRole('button',{name:'Close',exact:true}).click();
      await open('wap');assert.equal(await page.locator('#wap-channel').inputValue(),'36','Close discards the draft');await page.keyboard.press('Escape');
      await configure('extender');
      await open('extender');
      assert.equal(await page.locator('#extender-name').inputValue(),'WAP extender');
      assert.equal(await page.locator('#extender-passphrase').inputValue(),corporate);
      assert.equal(await page.locator('#extender-speed,#extender-duplex').count(),0);
      await page.locator('#extender-security').selectOption('enterprise');
      assert.equal(await page.locator('#extender-passphrase').isVisible(),false);
      assert.equal(await page.locator('#extender-passphrase').isDisabled(),true);
      await page.keyboard.press('Escape');
      await open('firewall');
      for(const [id,action]of Object.entries(firewall))await page.locator('#firewall-'+id).selectOption(action);
      await save();await score(17);
      assert.equal(await page.locator('#results .review').count(),17);
      assert.equal(await page.locator('#results .mark.good').count(),17);
      await page.locator('#lesson-tab').click();assert.equal(await page.locator('#lesson').isVisible(),true);
      await page.locator('#lesson-channels').scrollIntoViewIfNeeded();
      await page.locator('#activity-tab').click();assert.equal(await page.locator('#results .score').textContent(),'17 / 17','Viewing the Lesson preserves activity and results');
      for(const [upstream,downstream] of [
        [{mode:'802.11n',band:'5',channel:'44'},{mode:'802.11ac',band:'5',channel:'44'}],
        [{mode:'802.11g',band:'2.4',channel:'6'},{mode:'802.11n',band:'2.4',channel:'6'}],
        [{mode:'802.11n',band:'2.4',channel:'11'},{mode:'802.11n',band:'2.4',channel:'11'}]
      ]) {
        await configure('wap',upstream);await configure('extender',downstream);await score(17);
        assert.match(await page.locator('#results').textContent(),new RegExp('channel '+upstream.channel),'Feedback reports the actual channel rather than a fixed answer');
      }
      await configure('wap');await configure('extender');await score(17);
      // Every firewall action is checked independently, including unsaved drafts.
      await open('firewall');await page.locator('#firewall-dns').selectOption('DENY');
      await page.getByRole('button',{name:'Cancel',exact:true}).click();await score(17);
      await open('firewall');assert.equal(await page.locator('#firewall-dns').inputValue(),'PERMIT');
      await page.locator('#firewall-dns').selectOption('DENY');await save();await score(16);
      await open('firewall');await page.locator('#firewall-dns').selectOption('PERMIT');await save();await score(17);
      for(const [slot,id] of Object.entries({p1:'router',p2:'switch',p3:'wap',p4:'extender',p5:'firewall'}))await page.locator('#select-'+slot).selectOption(id);
      await score(0);assert.equal(await page.locator('#results .mark.good').count(),0,'Correct settings cannot earn credit on incorrectly placed devices');
      await placeAll();await score(17);
      // Unsaved changes never reach scoring. Incorrect saved values earn partial credit.
      await open('extender');await page.locator('#extender-passphrase').fill('Wrong!Pass9');await page.keyboard.press('Escape');await score(17);
      await open('extender');await page.locator('#extender-passphrase').fill('Wrong!Pass9');await save();await score(16);
      await open('extender');await page.locator('#extender-passphrase').fill('x');await page.getByRole('button',{name:'Save',exact:true}).click();
      assert.match(await page.locator('#config-error').textContent(),/8–63/);assert.equal(await page.locator('#config-dialog').evaluate(d=>d.open),true);
      await page.getByRole('button',{name:'Cancel',exact:true}).click();await score(16);
      await page.locator('#remove-p4').click();await score(12);
      await page.locator('#select-p4').selectOption('wap');await score(16);
      await open('wap');assert.equal(await page.locator('#wap-channel').inputValue(),'36','Configuration follows repositioned device');await page.keyboard.press('Escape');
      await open('extender');await page.locator('#extender-passphrase').fill(corporate);await save();await score(17);
      await page.locator('#select-p4').selectOption('hub');await conserved();await score(13);
      assert.match(await page.locator('#results').textContent(),/no extra penalty/);
      // Native modal keyboard containment and accessible labels.
      await page.locator('#select-p4').selectOption('wap');await open('firewall');
      for(let n=0;n<15;n++){await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.querySelector('#config-dialog').contains(document.activeElement)),true);}
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'configure-p1');
      await page.locator('#approach-tab').focus();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(()=>document.activeElement.id),'approach-tab','A delayed dialog close event must not steal the next keyboard focus');
      await page.keyboard.press('Enter');assert.equal(await page.locator('#approach').isVisible(),true);
      await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#lesson').isVisible(),true);
      await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#activity').isVisible(),true);
      await page.locator('#reset').click();await page.locator('#keep-working').click();assert.equal(await page.locator('#select-p1').inputValue(),'firewall');
      for(let n=0;n<4;n++) {
        await page.locator('#inventory-hub').click();await page.locator('#reset').click();await page.locator('#confirm-reset').click();
        await conserved();assert.equal(await inventory.count(),6);assert.equal(await page.locator('#results').isVisible(),false);
        assert.equal(await page.locator('#cancel-selection').isDisabled(),true);assert.equal(await page.locator('dialog[open]').count(),0);
        assert.equal(await page.locator('.drop-over').count(),0,'Reset clears drag feedback as well as placement state');
        await page.locator('#target-p1').click();assert.equal(await page.locator('#select-p1').inputValue(),'','No stale selected or dragged device');
        await openInventoryWap();
      }
      async function openInventoryWap() {
        await page.locator('#select-p4').selectOption('wap');await open('wap');
        assert.equal(await page.locator('#wap-name').inputValue(),'WAP1');assert.equal(await page.locator('#wap-gateway').inputValue(),'192.168.0.1');
        await page.keyboard.press('Escape');await page.locator('#remove-p4').click();
      }
      // Responsive layout and modal scrolling at mobile and tablet sizes.
      for(const width of [375,768,1440]) {
        await page.setViewportSize({width,height:850});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Only the diagram scrolls horizontally');
        await page.locator('#lesson-tab').click();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Lesson tables and examples scroll inside their containers');
        assert.ok(await page.locator('.lesson-figure svg').first().evaluate(n=>n.getBoundingClientRect().width>=600),'Lesson labels remain readable at smaller viewports');
        await page.locator('#activity-tab').click();
        await placeAll();await open('firewall');
        const box=await page.locator('#config-dialog').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1);
        assert.ok(box.height<=850);await page.keyboard.press('Escape');
      }
      // Build hook supplies existing certification, overview, and Hub navigation.
      for(const link of await page.locator('[data-pbq-nav]').evaluateAll(nodes=>nodes.map(n=>n.href)))assert.equal((await page.request.get(link)).status(),200);
      await page.goto(base+'practice/pbqs/');await page.locator('#pbq-certification').selectOption('network-plus');await page.locator('#pbq-relevance').selectOption('direct');
      await page.waitForSelector('[data-pbq-id="network-plus-device-placement-configuration"]');
      assert.equal(await page.locator('[data-pbq-id="network-plus-device-placement-configuration"]').count(),1);
      assert.ok((await page.locator('[data-pbq-id="network-plus-device-placement-configuration"] a').evaluateAll(nodes=>nodes.map(n=>n.href))).includes(app));
    }
    const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await touch.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.fulfill({status:204,body:''}));
    const touchPage=await touch.newPage();touchPage.on('pageerror',error=>errors.push(error.message));
    await touchPage.goto(origin+prefix+'/practice/pbqs/network-plus/device-placement-configuration/app/');
    await touchPage.tap('#inventory-switch');await touchPage.tap('#target-p3');
    assert.equal(await touchPage.locator('#select-p3').inputValue(),'switch','Touch selection and placement work without dragging');
    await touchPage.locator('#select-p4').selectOption('wap');await touchPage.tap('[data-config="wap"]');
    assert.equal(await touchPage.locator('#config-dialog').evaluate(d=>d.open),true);
    await touchPage.tap('#cancel-config');await touchPage.tap('#remove-p4');
    assert.equal(await touchPage.locator('#inventory-wap').count(),1);
    assert.equal(await touchPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await touch.close();
    assert.deepEqual(errors,[],'No JavaScript page or console errors');
    await context.close();
    console.log('PASS browser: root/subpath launch, real drag/drop and cleanup, occupied replacement, removal, keyboard/touch controls, Save/Cancel/Close/Escape, credential and band dependencies, 0/17 and 17/17 with partial credit, firewall drafts, reset, responsive dialogs, focus containment, and catalog navigation.');
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
if(process.argv.includes('--browser'))browserTests().catch(error=>{console.error(error);process.exitCode=1;});
