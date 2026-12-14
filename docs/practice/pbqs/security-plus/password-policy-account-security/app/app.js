'use strict';

const byId = id => document.getElementById(id);
const form = byId('review');
const tabs = [...document.querySelectorAll('[role=tab]')];
const escapeHTML = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const actionName = key => actions[key] || key;
let current;

function activate(tab) {
  for (const button of tabs) {
    const active = button === tab;
    button.setAttribute('aria-selected', active);
    button.tabIndex = active ? 0 : -1;
    byId(button.getAttribute('aria-controls')).hidden = !active;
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

function dropdown(item) {
  return `<select name="${item.id}" aria-label="${escapeHTML(item.label)}">
    <option value="">Select…</option>
    ${item.choices.map(value => `<option>${escapeHTML(value)}</option>`).join('')}
  </select>`;
}

function options(item, legend, type = 'checkbox') {
  return `<fieldset><legend>${escapeHTML(legend)}</legend><div class="choices">
    ${item.choices.map(value => `<label><input type="${type}" name="${item.id}" value="${escapeHTML(value)}">
      <span>${escapeHTML(actionName(value))}</span></label>`).join('')}
  </div></fieldset>`;
}

function table(headings, rows) {
  return `<table role="table"><thead role="rowgroup"><tr role="row">${headings.map(h =>
    `<th role="columnheader" scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${rows.map(row => `<tr role="row">${row.map((cell, i) => i === 0
      ? `<th role="rowheader" scope="row">${cell}</th>`
      : `<td role="cell"><span class="mobile" aria-hidden="true">${headings[i]}</span>${cell}</td>`
    ).join('')}</tr>`).join('')}</tbody></table>`;
}

function identity(item) {
  return `<strong>${item.label}</strong> · ${item.role}<span>${item.group} · ${item.status}</span>
    <span>MFA ${item.mfa} · Password age ${item.age} days</span>
    <span>Last success ${item.last} · Failures ${item.failures}</span>`;
}

function incident(item) {
  return `<strong>${item.time} · ${item.user}</strong><span><code>${item.ip}</code></span>
    <span>${item.method} · ${item.result}</span>`;
}

function render() {
  const data = current;
  byId('scenario').value = data.index;
  byId('case').textContent = data.title;
  byId('brief').textContent = data.brief;
  byId('rules').innerHTML = data.rules.map(rule => `<li>${rule}</li>`).join('');
  byId('policy').innerHTML = table(['Setting', 'Current', 'Target'], data.policy.map(item =>
    [item.label, item.current, dropdown(item)]));
  byId('samples').innerHTML = table(['Account and proposal', 'List match', 'History position', 'Decision'],
    data.passwords.map(item => [`${item.user}<span><code>${escapeHTML(item.value)}</code> · ${item.value.length} characters</span>`,
      item.match, item.previous || 'None', dropdown(item)]));
  byId('accounts').innerHTML = table(['Directory record', 'Ticket or finding', 'Actions'],
    data.accounts.map(item => [identity(item), item.evidence, options(item, 'Actions for ' + item.label)]));
  byId('events').innerHTML = table(['Time and sign-in', 'Corroborating evidence', 'Diagnosis'],
    data.events.map(item => [incident(item), item.finding, dropdown(item)]));
  byId('controls').innerHTML = options(data.remedy, 'Select all controls that address this review.') +
    (data.auth ? options(data.auth, data.auth.label, 'radio') : '');
  byId('file').innerHTML = `<h3>${data.title}</h3><p>${data.brief}</p>
    <h3>Security Requirements</h3><ul>${byId('rules').innerHTML}</ul>
    <h3>Current policy</h3><ul>${data.policy.map(item => `<li>${item.label} · ${item.current}</li>`).join('')}</ul>
    <h3>Accounts and findings</h3>${data.accounts.map(item => `<p>${identity(item)}<span>${item.evidence}</span></p>`).join('')}
    <h3>Authentication Events</h3>${data.events.map(item => `<p>${incident(item)}<span>${item.finding}</span></p>`).join('')}`;
  byId('results').hidden = true;
  byId('rules').closest('aside').scrollTop = 0;
  byId('breakdown').replaceChildren();
  byId('score').textContent = '';
  byId('submit').disabled = false;
  updateProgress();
}

function answers() {
  const result = {};
  for (const [id, value] of new FormData(form)) {
    if (value) (result[id] ??= []).push(value);
  }
  return result;
}

function updateProgress() {
  const total = Object.values(current.sections).flat().length;
  byId('progress').textContent = Object.keys(answers()).length + ' of ' + total + ' decisions made';
}

form.onchange = event => {
  const input = event.target;
  if (input.type === 'checkbox' && input.checked && input.closest('#accounts')) {
    // Preserve independent containment steps when changing the final access state.
    const opposite = { disable: 'unlock', unlock: 'disable' };
    for (const box of input.closest('fieldset').querySelectorAll('input')) {
      if (box !== input && (input.value === 'none' || box.value === 'none' ||
          box.value === opposite[input.value])) box.checked = false;
    }
  }
  updateProgress();
};

function explain(row) {
  const { item, selected, points, max, extra, missed } = row;
  const multi = Array.isArray(item.answer);
  const status = !selected.length ? 'Unanswered' : extra.length || missed.length
    ? (points ? 'Partial' : 'Incorrect') : 'Correct';
  const list = values => values.map(value => escapeHTML(actionName(value))).join(' · ');
  let details = '';
  if (multi) {
    const right = selected.filter(value => item.answer.includes(value));
    if (right.length) details += '<p><strong>Correct selections</strong> · ' + list(right) + '</p>';
    if (missed.length) details += '<p><strong>Missed</strong> · ' + list(missed) + '</p>';
    if (extra.length) details += '<p><strong>Unnecessary</strong> · ' + list(extra) + '</p>';
    const reasons = item.explanations || alternatives;
    const explainChoices = item.explanations ? item.choices : extra;
    if (explainChoices.length) details += '<ul>' + explainChoices.map(value => {
      const verdict = item.answer.includes(value) ? 'Required' : 'Omit';
      return `<li><strong>${verdict} · ${list([value])}</strong> · ${reasons[value]}</li>`;
    }).join('') + '</ul>';
  } else {
    if (extra.length) details += '<p><strong>Your choice</strong> · ' + list(extra) + '</p>';
    details += '<p><strong>Expected</strong> · ' + list([item.answer]) + '</p>';
  }
  return `<article class="result ${status === 'Correct' ? 'correct' : ''}">
    <h4>${escapeHTML(item.label)} · ${status} (${points}/${max})</h4>
    ${details}${item.why ? `<p>${item.why}</p>` : ''}
  </article>`;
}

form.onsubmit = event => {
  event.preventDefault();
  const result = grade(current, answers());
  form.querySelectorAll('input, select, #submit').forEach(control => control.disabled = true);
  byId('score').textContent = `Score ${result.percent}% · ${result.earned}/${result.total} points`;
  byId('breakdown').innerHTML = result.sections.map(section =>
    `<details open><summary>${section.name} · ${section.points}/${section.max}</summary>
      ${section.rows.map(explain).join('')}</details>`).join('');
  byId('results').hidden = false;
  byId('score').focus();
};

function start(index, redraw = true) {
  if (redraw) current = buildCase(index);
  render();
  byId('case').focus();
  byId('activity').scrollIntoView();
}

// The full case title appears in the brief. Short labels also fit narrow native selects.
const scenarioLabels = ['Enterprise policy review', 'Attacks and lockouts', 'Compromised credentials', 'Modern authentication'];
byId('scenario').innerHTML = scenarioLabels.map((title, i) => `<option value="${i}">${title}</option>`).join('');
byId('evidence').onclick = () => {
  byId('records').showModal();
  byId('records').scrollTop = 0;
};
byId('load').onclick = () => start(Number(byId('scenario').value));
byId('random').onclick = () => start((current.index + 1 + Math.floor(Math.random() * (titles.length - 1))) % titles.length);
byId('reset').onclick = () => start(current.index);
byId('retry').onclick = byId('revise').onclick = () => start(current.index, false);

current = buildCase(0);
render();
