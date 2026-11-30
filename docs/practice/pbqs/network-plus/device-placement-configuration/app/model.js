(function (root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.DevicePlacementModel = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const devices = {hub:'Hub', switch:'Switch', wap:'Wireless access point (WAP)', firewall:'Firewall', router:'Router', extender:'Wireless range extender'};
  const solution = {p1:'firewall', p2:'router', p3:'switch', p4:'wap', p5:'extender'};
  const locations = {
    p1:'Building A', p2:'Building A', p3:'Building A', p4:'Building A', p5:'Building B'
  };
  const modes = ['802.11g','802.11n','802.11ac'];
  const securities = {'open':'Open', wep:'WEP', wpa:'WPA-Personal', wpa2:'WPA2-Personal (AES)', enterprise:'WPA2-Enterprise (AES)'};
  // Available 20 MHz primary channels for the simulated radios and site.
  const channels = {'2.4':['1','6','11'], '5':['36','40','44','48']};
  const bands = mode => mode === '802.11g' ? ['2.4'] : mode === '802.11ac' ? ['5'] : mode === '802.11n' ? ['2.4','5'] : [];
  // The mode controls a maximum standard, with the documented mixed-mode support.
  function radioModes(c) {
    if (!c || !bands(c.mode).includes(c.band)) return [];
    if (c.mode === '802.11ac') return ['802.11n','802.11ac'];
    if (c.mode === '802.11n') return c.band === '2.4' ? ['802.11g','802.11n'] : ['802.11n'];
    return ['802.11g'];
  }
  const radioValid = c => radioModes(c).length > 0;
  const channelValid = c => radioValid(c) && channels[c.band].includes(c.channel);
  const compatible = (a,b) => radioValid(a) && radioValid(b) && a.band === b.band && radioModes(a).some(mode => radioModes(b).includes(mode));
  const personalKey = c => typeof c.passphrase === 'string' && /^[\x20-\x7e]{8,63}$/.test(c.passphrase);
  // The installed client/radio fleet supports WPA2/AES, with no 802.1X service.
  const secure = c => c.security === 'wpa2' && personalKey(c);
  const rules = [
    {id:'dns', name:'DNS', direction:'Outbound', source:'192.168.0.0/24', destination:'Internet', service:'TCP/UDP 53', expected:'PERMIT', why:'Internal clients need external DNS resolution. DNS uses UDP and can also require TCP port 53.'},
    {id:'https', name:'HTTPS', direction:'Outbound', source:'192.168.0.0/24', destination:'Internet', service:'TCP 443', expected:'PERMIT', why:'Internal users must be able to initiate secure web connections on TCP 443.'},
    {id:'management', name:'Remote management', direction:'Inbound', source:'203.0.113.10/32', destination:'192.168.0.10/32', service:'TCP 22', expected:'PERMIT', why:'Only the authorized management address may initiate SSH to the designated internal management host.'},
    {id:'inbound-https', name:'Inbound HTTPS', direction:'Inbound', source:'Internet', destination:'192.168.0.0/24', service:'TCP 443', expected:'DENY', why:'The company does not publish an internal HTTPS service. Stateful return traffic for outbound web sessions is handled separately.'},
    {id:'inbound-http', name:'Inbound HTTP', direction:'Inbound', source:'Internet', destination:'192.168.0.0/24', service:'TCP 80', expected:'DENY', why:'Unsolicited HTTP connections into the internal network are prohibited. Other unsolicited traffic is covered by implicit default deny.'}
  ];
  const pick = (array, random) => array[Math.min(array.length - 1, Math.floor(random() * array.length))];
  function randomWireless(random, passphrase) {
    const mode = pick(modes, random), band = pick(bands(mode), random);
    const security = pick(mode === '802.11g' ? ['open','wpa','wpa2','enterprise'] : ['open','wpa2','enterprise'], random);
    return {mode, band, channel:pick(channels[band], random), security, passphrase};
  }
  function fresh(random = Math.random) {
    const passphrase = pick(['Cedar!River82','Copper!Sky47','Maple!Trail63','Harbor!Cloud29'], random);
    const wap = randomWireless(random, passphrase);
    // Every attempt needs a real configuration change, even if the other draws are correct.
    if (secure(wap)) wap.security = 'open';
    const extender = randomWireless(random, pick([passphrase,'NewOffice!84'], random));
    const firewall = Object.fromEntries(rules.map(r => [r.id, pick(['PERMIT','DENY'], random)]));
    if (rules.every(r => firewall[r.id] === r.expected)) firewall.dns = 'DENY';
    return {placements:{}, configs:{wap, extender, firewall}};
  }
  function place(state, device, location) {
    if (!Object.hasOwn(devices, device) || (location !== null && !Object.hasOwn(locations, location))) return false;
    for (const [slot, item] of Object.entries(state.placements)) if (item === device) delete state.placements[slot];
    // Replacing a device returns the displaced item to the inventory (derived from placements).
    if (location !== null) state.placements[location] = device;
    return true;
  }
  function validation(config) {
    if (!bands(config.mode).includes(config.band)) return 'Choose a frequency band supported by the selected wireless standard.';
    if (!channels[config.band]?.includes(config.channel)) return 'Choose an available channel for the selected frequency band.';
    if (!Object.hasOwn(securities, config.security)) return 'Choose a security setting.';
    if (['wpa','wpa2'].includes(config.security) && !personalKey(config)) return 'Personal authentication needs an 8–63 character ASCII passphrase.';
    if (config.security === 'wep' && !/^(?:[0-9a-f]{10}|[0-9a-f]{26})$/i.test(config.passphrase)) return 'WEP requires a provisioned 10- or 26-digit hexadecimal key.';
    if (config.mode !== '802.11g' && ['wep','wpa'].includes(config.security)) return 'This simulated 802.11n/ac radio does not support WEP or WPA/TKIP. Choose compatible security or a legacy wireless mode.';
    return '';
  }
  function saveConfig(state, device, draft) {
    if (device === 'firewall') {
      if (!rules.every(r => ['PERMIT','DENY'].includes(draft[r.id]))) return 'Select PERMIT or DENY for every firewall rule.';
      state.configs.firewall = Object.fromEntries(rules.map(r => [r.id, draft[r.id]]));
      return '';
    }
    if (!['wap','extender'].includes(device)) return 'This device has no editable settings.';
    const config = Object.fromEntries(['mode','band','channel','security','passphrase'].map(key => [key, draft[key]]));
    if (device === 'wap') config.passphrase = state.configs.wap.passphrase;
    const error = validation(config);
    if (!error) state.configs[device] = config;
    return error;
  }
  function grade(state) {
    const decisions = [];
    const add = (id, group, correct, answer, why, eligible = true, actual) => decisions.push({id, group, correct:!!correct && eligible, answer, why, eligible, actual});
    const placementWhy = {
      firewall:'The perimeter firewall inspects traffic between the Internet and the internal router. Both buildings share this protected Internet path.',
      router:'The router provides the internal default gateway, 192.168.0.1, and the preconfigured route toward the upstream firewall.',
      switch:'A switch connects the wired desktops and the WAP. It forwards known-unicast frames using its MAC address table. A hub repeats incoming signals to its other ports.',
      wap:'The WAP needs Ethernet connectivity to the internal switch in Building A before it can provide the corporate wireless connection.',
      extender:'The extender receives the upstream wireless network and serves nearby clients without an interbuilding cable. A usable signal is established by the environmental survey, not by distance alone.'
    };
    for (const [slot, device] of Object.entries(solution)) {
      add(slot,'Device placement',state.placements[slot] === device,`${slot.toUpperCase()}: ${devices[device]}`,placementWhy[device]);
      decisions[decisions.length - 1].actual = state.placements[slot] ? devices[state.placements[slot]] : 'Empty (device missing)';
    }
    const wap = state.configs.wap;
    for (const [device, group] of [['wap','WAP configuration'],['extender','Extender configuration']]) {
      const c = state.configs[device], eligible = state.placements[device === 'wap' ? 'p4' : 'p5'] === device;
      const extending = device === 'extender';
      add(device+'-radio',group,extending ? compatible(wap,c) : radioValid(c),extending ? 'A shared standard on the same frequency band' : 'A supported standard and frequency band',extending ? 'The radios must share a band and at least one enabled standard. These mixed-mode radios can interoperate using g/n on 2.4 GHz or n/ac on 5 GHz; identical maximum-mode labels are unnecessary.' : 'The equipment and clients support the listed modes. Either surveyed band is usable: g on 2.4 GHz, n on either band, or ac on 5 GHz. No throughput requirement excludes a supported alternative.',eligible,`${c.mode}, ${c.band} GHz`);
      add(device+'-channel',group,channelValid(c) && (!extending || (channelValid(wap) && c.band === wap.band && c.channel === wap.channel)),extending ? 'An available upstream channel compatible with the saved WAP' : 'Any listed channel for the selected band',extending ? 'This repeater uses its upstream radio on the WAP channel. That association requires the same band and channel. This is an upstream setting, not an independent downstream-radio channel.' : 'The installed regulatory profile supplies the listed 20 MHz channels. The survey gives no reason to prefer one listed channel, so each available channel on the selected band earns credit.',eligible,`${c.band} GHz, channel ${c.channel}`);
      add(device+'-security',group,secure(c) && (!extending || (secure(wap) && c.security === wap.security)),'Supported secure authentication with available infrastructure','The installed equipment supports WPA2-Personal with AES and a provisioned shared credential. Open, WEP, and legacy WPA/TKIP do not meet the security requirement. Enterprise authentication needs the 802.1X infrastructure absent from this company. Both ends must use compatible authentication.',eligible,securities[c.security] || c.security);
      if (extending) {
        const matching = secure(c) && secure(wap) && c.passphrase === wap.passphrase;
        add('extender-passphrase',group,matching,'A matching credential for supported secure authentication','Personal-authentication credentials are case sensitive. The credential point requires compatible secure authentication at both ends as well as the matching corporate credential. Matching keys under legacy or unavailable authentication methods do not satisfy the business requirement.',eligible,matching ? 'Shared credential and secure authentication match' : 'Shared credential or secure authentication does not match');
      }
    }
    for (const rule of rules) add('firewall-'+rule.id,'Firewall rules',state.configs.firewall[rule.id] === rule.expected,rule.name+': '+rule.expected,rule.why,state.placements.p1 === 'firewall',state.configs.firewall[rule.id]);
    return {score:decisions.filter(d => d.correct).length, total:17, decisions};
  }
  return {devices, locations, modes, securities, channels, bands, radioModes, compatible, rules, fresh, place, validation, saveConfig, grade};
});
