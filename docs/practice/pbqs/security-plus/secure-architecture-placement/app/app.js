'use strict';

const byId = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[role="tab"]')];
function activate(tab) {
  for (const item of tabs) {
    item.setAttribute('aria-selected', item === tab);
    item.tabIndex = item === tab ? 0 : -1;
    byId(item.getAttribute('aria-controls')).hidden = item !== tab;
  }
  tab.focus();
}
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
byId('return').onclick = () => activate(tabs[0]);

const bank = new Map([...document.querySelectorAll('.component')].map(card => [card.dataset.kind, card]));
const zones = [...document.querySelectorAll('.drop-zone')];
const score = byId('score');
const review = byId('review');
const statusLine = byId('status');
const filled = new Map();
const letter = zone => zone.querySelector('.slot-id').textContent;
const nameOf = kind => bank.get(kind).textContent.trim();
let selected = null;
let dragged = null;

const solutions = {
  A: ['waf', 'Inspect incoming HTTP and HTTPS requests before they reach checkout. A managed WAF can screen requests at the edge or on the load balancer after TLS termination. The diagram shows inspection order, even when the two services share an endpoint.'],
  B: ['load-balancer', 'The public HTTPS endpoint spans both zones. It distributes accepted requests among healthy private hosts. If a host or zone fails, the load balancer uses health checks to route new requests to the remaining hosts.'],
  C: ['autoscaling', 'The dashed boundary identifies the hosts managed together. The group replaces failed instances and adjusts capacity as demand changes. Requests travel to the hosts without passing through the group as a network hop.'],
  D: ['instance', 'A private host in Zone 1 runs the checkout software. The public endpoint can reach it, while routing and access rules prevent shoppers from bypassing the front end.'],
  E: ['instance', 'A second host runs the same software in Zone 2. With sufficient capacity it can keep serving checkout if the host in Zone 1 fails.'],
  F: ['instance', 'A third host adds processing capacity. It can run in either zone because the group already spans both. This is a snapshot of the pool, whose size can change with demand.'],
  G: ['database', 'Keep order records in the private data tier. The application needs access to the service, but customers do not need a direct connection. The Zone 1 member can be the primary or the standby.'],
  H: ['database', 'Both zones serve one database system. Replication keeps the standby up to date. If the primary zone fails, automatic failover promotes the standby and the application reconnects. If the standby zone fails, the primary keeps serving orders. Two independent databases would lack this coordination.']
};
const roles = {
  vpn: 'A VPN concentrator terminates private tunnels for authorized users or sites.',
  proxy: 'A forward proxy represents clients making outbound requests.',
  waf: 'A WAF filters web requests. It does not choose which healthy host receives each request.',
  'load-balancer': 'A load balancer selects a healthy host. Distributing requests alone does not filter malicious input or add hosts.',
  autoscaling: 'An autoscaling group manages host capacity. The hosts themselves receive and process requests.',
  instance: 'An application instance runs the checkout software and handles requests.',
  database: 'A database stores order records for the application.'
};

function select(source) {
  selected?.setAttribute('aria-pressed', 'false');
  selected = source === selected ? null : source;
  selected?.setAttribute('aria-pressed', 'true');
  statusLine.textContent = selected
    ? nameOf(selected.dataset.kind) + ' selected'
    : filled.size + ' of ' + zones.length + ' filled';
}

function refresh() {
  select(null);
  score.textContent = 'Not submitted';
  byId('debrief').hidden = true;
  byId('summary').textContent = '';
  review.replaceChildren();
  for (const zone of zones) {
    zone.classList.remove('correct', 'incorrect', 'drag-over');
    const slot = zone.querySelector('.slot');
    const kind = filled.get(zone);
    const content = slot.querySelector('.slot-prompt');
    const remove = zone.querySelector('.remove');
    remove.hidden = !kind;
    slot.draggable = Boolean(kind);
    if (kind) {
      slot.dataset.kind = kind;
      slot.setAttribute('aria-pressed', 'false');
      content.replaceChildren(bank.get(kind).querySelector('img').cloneNode(), nameOf(kind));
      remove.setAttribute('aria-label', 'Remove ' + nameOf(kind) + ' from ' + letter(zone));
    } else {
      delete slot.dataset.kind;
      slot.removeAttribute('aria-pressed');
      content.textContent = 'Place component';
    }
  }
}

function place(source, target) {
  const origin = source.closest('.drop-zone');
  if (origin === target) {
    select(null);
    return;
  }
  // Moving a placed component swaps occupied positions. The bank supplies a fresh copy.
  if (origin) {
    if (filled.has(target)) filled.set(origin, filled.get(target));
    else filled.delete(origin);
  }
  filled.set(target, source.dataset.kind);
  refresh();
  target.querySelector('.slot').focus({ preventScroll: true });
}

function clearPosition(zone) {
  if (!filled.delete(zone)) return;
  refresh();
  zone.querySelector('.slot').focus({ preventScroll: true });
}

function draggable(button) {
  button.ondragstart = event => {
    dragged = button;
    event.dataTransfer.effectAllowed = button.classList.contains('slot') ? 'move' : 'copy';
    event.dataTransfer.setData('text/plain', nameOf(button.dataset.kind));
  };
  button.ondragend = () => {
    dragged = null;
    zones.forEach(zone => zone.classList.remove('drag-over'));
  };
}

for (const card of bank.values()) {
  card.onclick = () => select(card);
  draggable(card);
}

for (const zone of zones) {
  // Keep the remove control beside the slot so a single keypress activates one button.
  const slot = zone.querySelector('.slot');
  const remove = document.createElement('button');
  remove.className = 'remove';
  remove.textContent = '×';
  remove.title = 'Remove component';
  remove.onclick = () => clearPosition(zone);
  zone.append(remove);
  draggable(slot);
  slot.onclick = () => {
    if (selected) place(selected, zone);
    else if (filled.has(zone)) select(slot);
    else statusLine.textContent = 'Select a component first.';
  };
  slot.onkeydown = event => {
    if (event.key === 'Delete') clearPosition(zone);
  };
  zone.ondragover = event => {
    if (!dragged) return;
    event.preventDefault();
    zone.classList.add('drag-over');
    event.dataTransfer.dropEffect = dragged.classList.contains('slot') ? 'move' : 'copy';
  };
  zone.ondragleave = event => {
    if (!zone.contains(event.relatedTarget)) zone.classList.remove('drag-over');
  };
  zone.ondrop = event => {
    event.preventDefault();
    zone.classList.remove('drag-over');
    if (dragged) place(dragged, zone);
  };
}
const palette = byId('palette');
palette.ondragover = event => {
  if (!dragged?.closest('.drop-zone')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
};
palette.ondrop = event => {
  event.preventDefault();
  const origin = dragged?.closest('.drop-zone');
  if (origin) clearPosition(origin);
};

function paragraph(parent, text) {
  const p = document.createElement('p');
  p.textContent = text;
  parent.append(p);
}

byId('submit').onclick = () => {
  select(null);
  review.replaceChildren();
  let correct = 0;
  for (const zone of zones) {
    const id = letter(zone);
    const [expected, explanation] = solutions[id];
    const answer = filled.get(zone);
    const matches = answer === expected;
    if (matches) correct++;
    zone.classList.toggle('correct', matches);
    zone.classList.toggle('incorrect', !matches);
    const card = document.createElement('article');
    card.className = matches ? 'correct' : 'incorrect';
    const title = document.createElement('h3');
    const result = matches ? 'Correct' : answer ? 'Incorrect' : 'Empty';
    title.textContent = id + ' · ' + result + (matches ? ' · ' + nameOf(answer) : '');
    card.append(title);
    if (answer && !matches) paragraph(card, 'You selected ' + nameOf(answer) + '. ' + roles[answer]);
    if (!matches) {
      const correction = document.createElement('strong');
      correction.textContent = 'Correct placement · ' + nameOf(expected);
      card.append(correction);
    }
    paragraph(card, explanation);
    review.append(card);
  }
  score.textContent = 'Score: ' + correct + ' / ' + zones.length;
  byId('summary').textContent = correct === zones.length
    ? 'Your design meets all five requirements.'
    : 'Correct placements earn one point each. Review the explanations, then change any placement to try again.';
  byId('debrief').hidden = false;
  score.focus({ preventScroll: true });
  score.closest('.controls').scrollIntoView({ block: 'start' });
};

byId('reset').onclick = () => {
  filled.clear();
  refresh();
  palette.querySelector('.component').focus();
};
byId('edit').onclick = () => {
  const zone = zones.find(item => item.classList.contains('incorrect')) || zones[0];
  zone.querySelector('.slot').focus();
};
refresh();
