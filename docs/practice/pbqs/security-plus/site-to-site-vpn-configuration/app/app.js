'use strict';

const byId = id => document.getElementById(id);
const devices = [...document.querySelectorAll('.device')];
const sites = [
  { name: 'Headquarters', wan: '64.28.15.10', lan: '10.20.10.0/24', gateway: '10.20.10.1' },
  { name: 'Regional office', wan: '72.46.82.20', lan: '10.40.20.0/24', gateway: '10.40.20.1' }
];
const addresses = [...sites.flatMap(site => [site.wan, site.lan, site.gateway]), '0.0.0.0/0'];
const ciphers = ['AES-128', 'AES-256', 'DES', '3DES'];
const phases = [
  { id: 'ike', title: 'Phase 1 (IKE Policy)', fields: [
    { id: 'peer', label: 'Peer IP Address', options: addresses, answer: i => sites[1 - i].wan },
    { id: 'auth', label: 'Authentication Method', options: ['Pre-shared key', 'Digital certificate', 'RADIUS'], answer: 'Pre-shared key' },
    { id: 'cipher', label: 'Encryption Algorithm', options: ciphers, answer: 'AES-256' },
    { id: 'hash', label: 'Hash Algorithm', options: ['SHA-1', 'SHA-256', 'MD5'], answer: 'SHA-256' }
  ] },
  { id: 'ipsec', title: 'Phase 2 (IPsec Configuration)', fields: [
    { id: 'protocol', label: 'IPsec Protocol', options: ['AH', 'ESP'], answer: 'ESP' },
    { id: 'mode', label: 'IPsec Mode', options: ['Transport Mode', 'Tunnel Mode'], answer: 'Tunnel Mode' },
    { id: 'encryption', label: 'Encryption Algorithm', options: ciphers, answer: 'AES-256' },
    { id: 'integrity', label: 'Integrity Algorithm', options: ['HMAC-SHA-1', 'HMAC-SHA-256', 'HMAC-MD5'], answer: 'HMAC-SHA-256' },
    { id: 'local', label: 'Local Protected Network', options: addresses, answer: i => sites[i].lan },
    { id: 'remote', label: 'Remote Protected Network', options: addresses, answer: i => sites[1 - i].lan }
  ] }
];
const fields = phases.flatMap(phase => phase.fields);
let attempt;
let active;
let submitted = false;

// Keep each device's shuffled lists stable until Reset.
function shuffled(options) {
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function activate(tab, focus = true) {
  for (const item of tab.parentElement.children) {
    item.setAttribute('aria-selected', item === tab);
    item.tabIndex = item === tab ? 0 : -1;
    byId(item.getAttribute('aria-controls')).hidden = item !== tab;
  }
  if (focus) tab.focus();
  byId('next').hidden = !byId('ipsec').hidden;
}

for (const group of document.querySelectorAll('[role="tablist"]')) {
  const tabs = [...group.children];
  tabs.forEach((tab, i) => {
    tab.onclick = () => activate(tab);
    tab.onkeydown = event => {
      const next = { ArrowLeft: 1 - i, ArrowRight: 1 - i, Home: 0, End: 1 }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        activate(tabs[next]);
      }
    };
  });
}
byId('return').onclick = () => activate(byId('activity-tab'));
byId('next').onclick = () => activate(byId('ipsec-tab'));
for (const button of document.querySelectorAll('.policy')) button.onclick = () => byId('policy').showModal();

function inactive(values, id) {
  return id === 'encryption' && values.protocol === 'AH';
}

function updateCounts() {
  let total = 0;
  attempt.forEach(({ values }, i) => {
    const count = fields.filter(f => values[f.id] && !inactive(values, f.id)).length;
    const unavailable = values.protocol === 'AH';
    devices[i].querySelector('.count').textContent = count + ' of ' + (unavailable ? 9 : 10) + ' active fields filled';
    total += count;
  });
  const off = attempt.filter(a => a.values.protocol === 'AH').length;
  byId('progress').textContent = total + ' of ' + (20 - off) + ' active fields filled' + (off ? ' · ' + off + ' inactive' : '');
}

function updateCipher() {
  const values = attempt[active].values;
  const select = byId('encryption');
  const off = inactive(values, 'encryption');
  select.disabled = off;
  select.options[0].textContent = off ? 'Unavailable with AH' : 'Select…';
  select.value = off ? '' : values.encryption || '';
}

function openDevice(index, phase = 'ike-tab') {
  active = index;
  const { values, lists } = attempt[index];
  byId('editor').hidden = false;
  devices.forEach((button, i) => button.setAttribute('aria-expanded', index === i));
  byId('device-name').textContent = sites[index].name + ' VPN concentrator';
  for (const field of fields) {
    const select = byId(field.id);
    select.replaceChildren(new Option('Select…', ''), ...lists[field.id].map(value => new Option(value, value)));
    select.value = values[field.id] || '';
  }
  updateCipher();
  activate(byId(phase), false);
  byId('device-name').focus();
  byId('editor').scrollIntoView({ block: 'nearest' });
}

function closeDevice() {
  byId('editor').hidden = true;
  devices.forEach(button => button.setAttribute('aria-expanded', false));
  devices[active]?.focus();
}
byId('close').onclick = byId('diagram').onclick = closeDevice;
byId('editor').onkeydown = event => {
  if (event.key === 'Escape' && event.target.tagName !== 'SELECT') closeDevice();
};

devices.forEach((button, i) => {
  button.onclick = () => openDevice(i);
});

for (const phase of phases) {
  for (const field of phase.fields) {
    const label = document.createElement('label');
    label.textContent = field.label;
    const select = document.createElement('select');
    select.id = field.id;
    select.onchange = () => {
      if (submitted) clearReview();
      attempt[active].values[field.id] = select.value;
      if (field.id === 'protocol') updateCipher();
      updateCounts();
    };
    label.append(select);
    byId(phase.id).querySelector('.fields').append(label);
  }
}

byId('reset-device').onclick = () => {
  if (!confirm('Clear both phases on the ' + sites[active].name + ' concentrator only?')) return;
  clearReview();
  attempt[active].values = {};
  openDevice(active, byId('ike').hidden ? 'ipsec-tab' : 'ike-tab');
  updateCounts();
};

function explain(id, value, index) {
  const here = sites[index];
  const other = sites[1 - index];
  switch (id) {
    case 'peer': {
      let reason = '';
      if (value === here.wan) reason = 'This points back to the device you are configuring. ';
      else if (value && value !== other.wan) reason = value.includes('/')
        ? 'A prefix describes a range of destinations. IKE needs one reachable gateway. '
        : 'That gateway address is private and cannot be reached directly across the public Internet. ';
      return reason + 'Send IKE traffic to the opposite concentrator’s public interface at ' + other.wan + '.';
    }
    case 'auth':
      if (value === 'RADIUS') return 'RADIUS can verify remote users, but these gateways must prove possession of the secret IT installed on both devices.';
      if (value === 'Digital certificate') return 'Each device would need its own certificate and private key. IT provided one shared secret for both gateways.';
      return 'The gateways can authenticate each other by proving knowledge of the same secret provisioned before negotiation.';
    case 'cipher':
    case 'encryption': {
      const purpose = id === 'cipher' ? 'the gateway identity messages in Main Mode' : 'data traffic';
      if (value === 'AES-128') return 'AES-128 is a modern cipher, but its 128-bit key falls short of the 256 bits required for ' + purpose + '.';
      if (value && value !== 'AES-256') return value + ' is a legacy cipher and cannot provide the required 256-bit key for ' + purpose + '.';
      return 'AES-256 provides the required 256-bit symmetric key to protect ' + purpose + '.';
    }
    case 'hash':
      return (value === 'MD5' ? 'MD5 produces 128 bits. ' : value === 'SHA-1' ? 'SHA-1 produces 160 bits. ' : '') +
        'SHA-256 supplies the 256-bit digest required for IKE’s cryptographic calculations. The cipher handles confidentiality.';
    case 'protocol':
      if (value === 'AH') return 'AH can authenticate the packet, but it leaves the shipment records readable. ESP supports both encryption and a keyed integrity check.';
      return 'ESP can keep records private and detect changes when you configure both encryption and a keyed integrity check.';
    case 'mode':
      if (value === 'Transport Mode') return 'Transport mode leaves the original IP addresses visible. Tunnel mode lets ESP encrypt the original header along with the payload.';
      return 'Tunnel mode adds a new outer header for routing. To conceal the original addresses inside it, the gateway also needs ESP encryption.';
    case 'integrity':
      return (value && value !== 'HMAC-SHA-256' ? 'The underlying hash in ' + value + ' has a shorter digest than policy allows. ' : '') +
        'HMAC-SHA-256 uses a secret key and a 256-bit hash to detect changes and verify the sender holds the key. The transmitted tag can be shorter.';
    case 'local':
    case 'remote': {
      let reason = '';
      if (value === '0.0.0.0/0') reason = 'This prefix would include every IPv4 address and exceed the approved scope. ';
      else if (sites.some(s => s.gateway === value)) reason = 'An internal gateway identifies one interface and leaves the rest of the LAN outside the selector. ';
      else if (sites.some(s => s.wan === value)) reason = 'That public address identifies a VPN endpoint. It does not describe the hosts sending records. ';
      else if (value === (id === 'local' ? other.lan : here.lan)) reason = id === 'local'
        ? 'You selected the LAN across the Internet from this gateway. '
        : 'You selected the LAN directly behind this gateway. ';
      return reason + (id === 'local'
        ? 'The local selector covers ' + here.lan + ', the LAN behind this concentrator. It becomes remote at the other site.'
        : 'The remote selector covers ' + other.lan + ', the LAN behind the opposite concentrator. That site lists it as local.');
    }
  }
}

function compatibility(a, b) {
  const checks = [];
  const peers = [a.peer, b.peer];
  checks.push(!peers.every(Boolean) ? 'A peer address is missing. Both gateways need a destination.'
    : a.peer === sites[1].wan && b.peer === sites[0].wan ? 'Each gateway points to the other public interface.'
    : 'The peer addresses do not connect these two gateways. Negotiation could reach the wrong device.');
  for (const phase of phases) {
    const common = phase.fields.filter(f => typeof f.answer === 'string' && !inactive(a, f.id) && !inactive(b, f.id));
    const mismatch = common.filter(f => a[f.id] && b[f.id] && a[f.id] !== b[f.id]);
    const missing = common.some(f => !a[f.id] || !b[f.id]);
    let finding = 'Both devices propose the same settings.';
    if (mismatch.length) finding = 'The gateways disagree on ' + mismatch.map(f => f.label.toLowerCase()).join(', ') +
      '. Without a common proposal, ' + (phase.id === 'ike' ? 'the gateways may fail to establish trust.' : 'the gateways may fail to agree on data protection even if IKE succeeds.');
    else if (missing) finding = 'Some settings are missing, so the proposals cannot be fully compared.';
    else if (phase.id === 'ike' && a.auth !== 'Pre-shared key') {
      finding += ' The chosen method cannot use the secret IT installed on these devices.';
    } else if (phase.id === 'ipsec' && a.protocol === 'AH') {
      finding += ' Neither gateway would encrypt the records.';
    } else if (phase.id === 'ipsec' && a.mode === 'Transport Mode') {
      finding += ' The original IP addresses would still be visible.';
    } else if (common.some(f => a[f.id] !== f.answer)) {
      finding += ' The algorithms still fall short of the company’s cryptographic standards.';
    }
    checks.push(phase.title + ' · ' + finding);
  }
  const pair = [a.local, a.remote, b.local, b.remote];
  if (!pair.every(Boolean)) checks.push('Missing selectors prevent a full comparison of the two LANs.');
  else if (a.local !== b.remote || a.remote !== b.local) checks.push('The selectors do not mirror each other. The gateways may reject the proposed traffic selectors or leave intended traffic outside the tunnel.');
  else if (a.local !== sites[0].lan || b.local !== sites[1].lan) checks.push('The selectors mirror each other, but they do not cover exactly the approved LANs at the correct sites.');
  else checks.push('Each local network matches the opposite remote network and the approved LAN at that site.');
  return checks;
}

function add(parent, tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

function submit() {
  closeDevice();
  submitted = true;
  byId('submit').hidden = true;
  byId('results').hidden = false;
  const review = byId('review');
  review.replaceChildren();
  add(review, 'h3', 'Endpoint compatibility');
  const assessment = add(review, 'p');
  const checks = add(review, 'ul');
  for (const item of compatibility(...attempt.map(a => a.values))) add(checks, 'li', item);
  const summary = add(review, 'ul', '', 'breakdown');
  const columns = add(review, 'div', '', 'reviews');
  let score = 0;
  attempt.forEach(({ values }, i) => {
    const column = add(columns, 'section');
    const heading = add(column, 'h3');
    const phaseScores = [];
    let subtotal = 0;
    for (const phase of phases) {
      const title = add(column, 'h4');
      let points = 0;
      for (const field of phase.fields) {
        const expected = typeof field.answer === 'function' ? field.answer(i) : field.answer;
        const off = inactive(values, field.id);
        const value = off ? '' : values[field.id];
        const status = off ? 'Inactive' : !value ? 'Unanswered' : value === expected ? 'Correct' : 'Incorrect';
        if (status === 'Correct') points++;
        const card = add(column, 'div', '', 'result ' + status.toLowerCase());
        add(card, 'strong', field.label + ' · ' + status);
        add(card, 'p', (off ? 'Unavailable with AH' : value || 'No selection') + (value === expected ? '' : ' · Required: ' + expected));
        add(card, 'p', off ? 'AH has no encryption field, so no cipher earns credit here. ESP with AES-256 can meet the data encryption requirement.' : explain(field.id, value, i));
      }
      title.textContent = phase.title + ' · ' + points + '/' + phase.fields.length;
      phaseScores.push(phase.id === 'ike' ? 'IKE ' + points + '/4' : 'IPsec ' + points + '/6');
      subtotal += points;
    }
    heading.textContent = sites[i].name + ' · ' + subtotal + '/10';
    heading.id = 'review-' + i;
    heading.tabIndex = -1;
    add(add(summary, 'li'), 'a', heading.textContent + ' (' + phaseScores.join(', ') + ')').href = '#' + heading.id;
    score += subtotal;
  });
  const missing = review.querySelectorAll('.unanswered').length;
  const policy = score === fields.length * sites.length
    ? 'Both configurations meet the policy and agree on the traffic to protect.'
    : missing ? 'Configuration incomplete. You left ' + missing + (missing === 1 ? ' field' : ' fields') + ' unanswered.'
      : 'The configuration does not meet all requirements. Review the settings below.';
  assessment.textContent = policy + ' This simulation compares settings only. It does not verify credentials or establish a tunnel.';
  add(review, 'button', 'Back to score').onclick = () => byId('score').focus();
  byId('score').textContent = 'Score: ' + score + '/20 (' + score * 5 + '%)';
  byId('score').focus();
}

function clearReview() {
  submitted = false;
  byId('results').hidden = true;
  byId('review').replaceChildren();
  byId('score').textContent = '';
  byId('submit').hidden = false;
}

function reset() {
  clearReview();
  closeDevice();
  attempt = sites.map(() => ({
    values: {},
    lists: Object.fromEntries(fields.map(f => [f.id, shuffled(f.options)]))
  }));
  updateCounts();
}
byId('submit').onclick = submit;
byId('retry').onclick = () => {
  clearReview();
  closeDevice();
  devices[0].focus();
};
byId('reset').onclick = () => {
  if (confirm('Clear both concentrators and all assessment results?')) {
    reset();
    devices[0].focus();
  }
};
reset();
