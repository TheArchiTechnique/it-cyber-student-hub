(function (root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.DevicePlacementModel = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const devices = {hub:'Hub', switch:'Switch', wap:'Wireless access point (WAP)', firewall:'Firewall', router:'Router', extender:'Wireless range extender'};
  const solution = {p1:'firewall', p2:'router', p3:'switch', p4:'wap', p5:'extender'};
  const locations = {
    p1:'P1: Building A, provider entrance; wired to P2.',
    p2:'P2: Building A; wired between P1 and P3.',
    p3:'P3: Building A; wired to P2, desktops, and P4.',
    p4:'P4: Building A; wired to P3, wireless to P5.',
    p5:'P5: Building B, surveyed reception point; wireless to P4 and local clients.'
  };
  const modes = ['802.11g','802.11n','802.11ac'];
  const securities = {'open':'Open', wep:'WEP', wpa:'WPA-Personal', wpa2:'WPA2-Personal (AES)', enterprise:'WPA2-Enterprise (AES)'};
  // Available 20 MHz primary channels for the simulated radios and site.
  const channels = {'2.4':['1','6','11'], '5':['36','40','44','48']};
  const bands = mode => mode === '802.11g' ? ['2.4'] : mode === '802.11ac' ? ['5'] : mode === '802.11n' ? ['2.4','5'] : [];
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
    if (wap.mode === '802.11ac' && wap.channel === '36' && wap.security === 'wpa2') wap.channel = '40';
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
    if (['wpa','wpa2'].includes(config.security) && !/^[\x20-\x7e]{8,63}$/.test(config.passphrase)) return 'Personal authentication needs an 8–63 character ASCII passphrase.';
    if (config.security === 'wep' && !/^(?:[0-9a-f]{10}|[0-9a-f]{26})$/i.test(config.passphrase)) return 'For this simulated WEP option, enter a 10- or 26-digit hexadecimal key.';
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
    const add = (id, group, correct, answer, why, eligible = true) => decisions.push({id, group, correct:!!correct && eligible, answer, why, eligible});
    const placementWhy = {
      firewall:'The perimeter firewall inspects traffic between the Internet and the internal router. Both buildings share this protected Internet path.',
      router:'The router provides the internal default gateway, 192.168.0.1, and the preconfigured route toward the upstream firewall.',
      switch:'A switch connects the wired desktops and the WAP. It forwards known-unicast frames using its MAC address table. A hub repeats incoming signals to its other ports.',
      wap:'The WAP needs Ethernet connectivity to the internal switch in Building A before it can provide the corporate wireless connection.',
      extender:'At the surveyed point in Building B, the extender receives the WAP signal and repeats the corporate network to local wireless clients.'
    };
    for (const [slot, device] of Object.entries(solution)) {
      add(slot,'Device placement',state.placements[slot] === device,`${slot.toUpperCase()}: ${devices[device]}`,placementWhy[device]);
      decisions[decisions.length - 1].actual = state.placements[slot] ? devices[state.placements[slot]] : 'Empty (device missing)';
    }
    for (const [device, group] of [['wap','WAP configuration'],['extender','Extender configuration']]) {
      const c = state.configs[device], eligible = state.placements[device === 'wap' ? 'p4' : 'p5'] === device;
      add(device+'-radio',group,c.mode === '802.11ac' && c.band === '5','802.11ac, 5 GHz','Wi-Fi 5 is 802.11ac and operates on 5 GHz. 802.11g uses 2.4 GHz; 802.11n can use either band.',eligible);
      add(device+'-channel',group,c.band === '5' && c.channel === '36','5 GHz channel 36','The site survey specifies channel 36. The simulated repeater uses the same upstream channel as the corporate WAP.',eligible);
      add(device+'-security',group,c.security === 'wpa2','WPA2-Personal with AES','The scenario requires a shared passphrase with WPA2 and AES. WPA2-Enterprise uses 802.1X-based authentication rather than a conventional shared Wi-Fi passphrase.',eligible);
      if (device === 'extender') add('extender-passphrase',group,c.passphrase === state.configs.wap.passphrase && ['wpa','wpa2'].includes(c.security),'The corporate passphrase shown in WAP settings','A matching personal-authentication passphrase lets the extender authenticate to the corporate WLAN. Passphrases are case sensitive; Open and Enterprise modes do not use this shared credential.',eligible);
    }
    for (const rule of rules) add('firewall-'+rule.id,'Firewall rules',state.configs.firewall[rule.id] === rule.expected,rule.name+': '+rule.expected,rule.why,state.placements.p1 === 'firewall');
    return {score:decisions.filter(d => d.correct).length, total:17, decisions};
  }
  return {devices, locations, modes, securities, channels, bands, rules, fresh, place, validation, saveConfig, grade};
});
