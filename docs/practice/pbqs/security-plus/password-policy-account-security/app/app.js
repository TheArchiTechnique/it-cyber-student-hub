'use strict';

const byId = id => document.getElementById(id);
const form = byId('review');
const tabs = [...document.querySelectorAll('[role=tab]')];
const escapeHTML = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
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

// Keep long values readable in compact menus. The policy reference and
// feedback show the full descriptions.
const menuLabels = {
  'Block common and compromised passwords': 'Block both lists',
  'Uppercase, lowercase, number and symbol': 'All four character types'
};

function dropdown(name, label, choices, prompt, disabled = false) {
  return `<select name="${name}" aria-label="${escapeHTML(label)}" ${disabled ? 'disabled' : ''}>
    <option value="">${prompt}</option>
    ${choices.map(([value, text]) => `<option value="${escapeHTML(value)}">${escapeHTML(text)}</option>`).join('')}
  </select>`;
}

function table(headings, rows) {
  return `<table role="table"><thead role="rowgroup"><tr role="row">${headings.map(h =>
    `<th role="columnheader" scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${rows.map(row => `<tr role="row">${row.map((cell, i) => i === 0
      ? `<th role="rowheader" scope="row">${cell}</th>`
      : `<td role="cell"><span class="mobile" aria-hidden="true">${headings[i]}</span>${cell}</td>`
    ).join('')}</tr>`).join('')}</tbody></table>`;
}

function policyRow(item, i) {
  const label = 'Incident ' + (i + 1);
  return [
    `${label}<span>${escapeHTML(item.report)}</span>`,
    dropdown('setting-' + i, label + ' policy setting', current.fields.map(key => [key, settings[key][0]]), 'Select a setting'),
    dropdown('value-' + i, label + ' new value', [], 'Choose a setting first', true)
  ];
}

function passwordRow(item, i) {
  const { user, password, match, previous } = item;
  const decisions = ['Accept', 'Reject'].map(choice =>
    `<label><input type="radio" name="decision-${i}" value="${choice}">${choice}</label>`).join('');
  return [
    `${user}<span><code>${escapeHTML(password)}</code></span><span>${password.length} characters</span>`,
    `<span>Screening · ${match}</span><span>History · ${previous ? previous + ' changes ago' : 'No match'}</span>`,
    `<fieldset><legend class="sr-only">Decision for ${user}</legend><div class="choices">${decisions}</div></fieldset>
      ${dropdown('reason-' + i, 'Reason for rejecting the password for ' + user,
        current.reasons.map(key => [key, reasons[key]]), 'Select a reason', true)}`
  ];
}

function render() {
  const data = current;
  byId('scenario').value = data.index;
  byId('case').textContent = data.title;
  byId('brief').textContent = data.brief;
  byId('rules').innerHTML = Object.entries(data.current).map(([key, value]) =>
    `<dt>${settings[key][0]}</dt><dd>${value}</dd>`).join('');
  byId('note').textContent = data.note;
  byId('policy').innerHTML = table(['Reported issue', 'Policy setting', 'New value'], data.incidents.map(policyRow));
  byId('samples').innerHTML = table(['Proposed password', 'Password checks', 'Decision'], data.passwords.map(passwordRow));
  byId('file').innerHTML = `<h3>${data.title}</h3><p>${data.brief}</p>
    <h3>Current password policy</h3><dl>${byId('rules').innerHTML}</dl><p>${data.note}</p>`;
  byId('results').hidden = true;
  byId('rules').closest('aside').scrollTop = 0;
  byId('breakdown').replaceChildren();
  byId('score').textContent = '';
  byId('submit').disabled = false;
  updateProgress();
}

function updateProgress() {
  const choices = new FormData(form);
  const configured = current.incidents.filter((_, i) => choices.get('value-' + i)).length;
  const assessed = current.passwords.filter((_, i) =>
    choices.get('decision-' + i) === 'Accept' || choices.get('reason-' + i)).length;
  byId('progress').textContent = `${configured + assessed} of ${current.incidents.length + current.passwords.length} completed`;
}

form.onchange = event => {
  const { name, value } = event.target;
  const [field, i] = name.split('-');
  if (field === 'setting') {
    const target = form.elements.namedItem('value-' + i);
    target.disabled = !value;
    target.replaceChildren(new Option(value ? 'Select a value' : 'Choose a setting first', ''));
    if (value) {
      const values = settings[value][1].filter(option => option !== current.current[value]);
      for (const option of values) target.add(new Option(menuLabels[option] || option, option));
    }
  } else if (field === 'decision') {
    const reason = form.elements.namedItem('reason-' + i);
    reason.disabled = value !== 'Reject';
    if (reason.disabled) reason.value = '';
  }
  updateProgress();
};

function explain({ label, chosen, expected, points, max, why }) {
  const status = !chosen ? 'Unanswered' : points === max ? 'Correct' : points ? 'Partial credit' : 'Incorrect';
  const correction = points === max ? '' : `<p><strong>Correct answer</strong> · ${escapeHTML(expected)}</p>`;
  return `<article class="result ${points === max ? 'correct' : ''}">
    <h4>${escapeHTML(label)}</h4>
    <p><strong>${status} (${points}/${max})</strong> · ${escapeHTML(chosen || 'No answer selected')}</p>
    ${correction}<p>${escapeHTML(why)}</p>
  </article>`;
}

form.onsubmit = event => {
  event.preventDefault();
  const result = grade(current, Object.fromEntries(new FormData(form)));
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

byId('scenario').innerHTML = titles.map((title, i) => `<option value="${i}">${title}</option>`).join('');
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
