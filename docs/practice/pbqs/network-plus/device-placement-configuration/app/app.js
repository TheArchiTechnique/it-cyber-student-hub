(function () {
  'use strict';
  const M = window.DevicePlacementModel, $ = selector => document.querySelector(selector);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state = M.fresh(), selected = null, dragged = null, editing = null;
  const say = message => { $('#status').textContent = message; };
  const options = (values, value) => values.map(([key, label]) => `<option value="${esc(key)}"${key === value ? ' selected' : ''}>${esc(label)}</option>`).join('');
  function clearResults() { $('#results').hidden = true; $('#results').replaceChildren(); }
  function clearDrag() {
    dragged = null;
    document.querySelectorAll('.drop-over').forEach(node => node.classList.remove('drop-over'));
  }
  function render(focusId) {
    const used = Object.values(state.placements);
    $('#device-tray').innerHTML = Object.entries(M.devices).filter(([id]) => !used.includes(id)).map(([id, name]) => `<button class="pick" id="inventory-${id}" data-device="${id}" draggable="true" aria-pressed="${selected === id}">${esc(name)}</button>`).join('');
    $('#placement-targets').innerHTML = Object.keys(M.locations).map(slot => {
      const id = state.placements[slot];
      return `<div class="slot${id ? ' filled' : ''}" data-location="${slot}"><span class="slot-label">${slot.toUpperCase()}</span><button id="target-${slot}" class="device-token" data-target="${slot}"${id ? ` data-device="${id}" draggable="true" aria-pressed="${selected === id}"` : ''} aria-label="${esc(slot.toUpperCase()+': '+(id ? M.devices[id]+'. Select to move or replace.' : 'Empty. Place selected device.'))}">${id ? esc(M.devices[id]) : 'Place device'}</button></div>`;
    }).join('');
    $('#location-controls').innerHTML = Object.entries(M.locations).map(([slot, description]) => {
      const id = state.placements[slot];
      return `<section class="location-card"><h3>${slot.toUpperCase()}</h3><p>${esc(description)}</p><label for="select-${slot}">Device at ${slot.toUpperCase()}<select id="select-${slot}" data-location-select="${slot}">${options([['','Empty'],...Object.entries(M.devices)],id || '')}</select></label><div class="location-actions"><button data-remove="${slot}" id="remove-${slot}"${id ? '' : ' disabled'}>Remove</button>${['wap','extender','firewall'].includes(id) ? `<button data-config="${id}" id="configure-${slot}">Configure ${esc(id === 'wap' ? 'WAP' : id === 'extender' ? 'extender' : 'firewall')}</button>` : ''}</div></section>`;
    }).join('');
    $('#progress').textContent = `${used.length} / 5 placed`;
    $('#cancel-selection').disabled = !selected;
    $('#return-device').disabled = !selected || !used.includes(selected);
    if (focusId) document.getElementById(focusId)?.focus({preventScroll:true});
  }
  function move(device, slot, focusId) {
    const displaced = slot ? state.placements[slot] : null;
    if (!M.place(state, device, slot)) return;
    selected = null; clearDrag();
    clearResults(); render(focusId);
    say(`${M.devices[device]} ${slot ? 'placed at '+slot.toUpperCase() : 'returned to inventory'}.${displaced && displaced !== device ? ' '+M.devices[displaced]+' returned to inventory.' : ''}`);
  }
  function choose(device, focusId) {
    selected = selected === device ? null : device;
    render(focusId);
    say(selected ? `${M.devices[selected]} selected. Choose a location, or cancel selection.` : 'Selection canceled.');
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-target]');
    if (target) {
      if (selected) move(selected, target.dataset.target, target.id);
      else if (target.dataset.device) choose(target.dataset.device, target.id);
      else say('Select an inventory device first, or use the location dropdown.');
      return;
    }
    const device = event.target.closest('#device-tray [data-device]');
    if (device) return choose(device.dataset.device, device.id);
    const remove = event.target.closest('[data-remove]');
    if (remove) return move(state.placements[remove.dataset.remove], null, 'select-'+remove.dataset.remove);
    const config = event.target.closest('[data-config]');
    if (config) openConfig(config.dataset.config);
  });
  $('#location-controls').addEventListener('change', event => {
    const slot = event.target.dataset.locationSelect;
    if (!slot) return;
    const id = event.target.value || state.placements[slot];
    if (id) move(id, event.target.value ? slot : null, event.target.id);
  });
  document.addEventListener('dragstart', event => {
    const device = event.target.closest('[data-device]');
    if (!device || $('#config-dialog').open) return;
    dragged = device.dataset.device;
    event.dataTransfer.setData('text/plain', dragged);
    event.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragover', event => {
    if (!dragged) return;
    const target = event.target.closest('.slot,#device-tray');
    if (target) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; target.classList.add('drop-over'); }
  });
  document.addEventListener('dragleave', event => {
    const target = event.target.closest('.slot,#device-tray');
    if (target && !target.contains(event.relatedTarget)) target.classList.remove('drop-over');
  });
  document.addEventListener('drop', event => {
    const target = event.target.closest('.slot,#device-tray');
    if (!target || !dragged) return;
    event.preventDefault();
    if (event.dataTransfer.getData('text/plain') !== dragged) return;
    move(dragged, target.dataset.location || null, target.dataset.location ? 'target-'+target.dataset.location : null);
  });
  document.addEventListener('dragend', clearDrag);
  $('#cancel-selection').onclick = () => { selected = null; clearDrag(); render(); say('Selection canceled.'); };
  $('#return-device').onclick = () => { if (selected) move(selected,null); };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#config-dialog').open && !$('#reset-dialog').open) { selected = null; clearDrag(); render(document.activeElement.id); say('Selection canceled.'); }
  });
  function fixedField(id, label, value) { return `<label for="${id}">${label}<input id="${id}" value="${esc(value)}" readonly></label>`; }
  function openConfig(device) {
    editing = device;
    const c = state.configs[device];
    $('#config-title').textContent = device === 'wap' ? 'Wireless access point settings' : device === 'extender' ? 'Wireless range extender settings' : 'Firewall policy';
    $('#config-error').textContent = '';
    if (device === 'firewall') {
      $('#config-fields').innerHTML = `<p>The firewall is stateful with implicit default deny. Addresses below represent the internal policy view; required translation and routing are preconfigured.</p><div class="table-scroll" tabindex="0" role="region" aria-label="Firewall rules. Scroll horizontally on small screens."><table><thead><tr><th scope="col">Rule</th><th scope="col">Direction</th><th scope="col">Source</th><th scope="col">Destination</th><th scope="col">Protocol/Port</th><th scope="col">Action</th></tr></thead><tbody>${M.rules.map(rule => `<tr><th scope="row">${rule.name}</th><td>${rule.direction}</td><td>${rule.source}</td><td>${rule.destination}</td><td>${rule.service}</td><td><label for="firewall-${rule.id}"><span class="sr">${rule.name} action</span><select id="firewall-${rule.id}">${options([['PERMIT','PERMIT'],['DENY','DENY']],c[rule.id])}</select></label></td></tr>`).join('')}</tbody></table></div>`;
    } else {
      $('#config-fields').innerHTML = `<div class="fields">${fixedField(device+'-name','Device name',device === 'wap' ? 'WAP1' : 'WAP extender')}${fixedField(device+'-gateway','Default gateway','192.168.0.1')}${fixedField(device+'-ssid','SSID','CORP')}${fixedField(device+'-broadcast','SSID broadcast','Enabled')}<label for="${device}-mode">Wireless mode<select id="${device}-mode">${options(M.modes.map(x => [x,x]),c.mode)}</select></label><label for="${device}-band">Frequency band<select id="${device}-band"></select></label><label for="${device}-channel">${device === 'extender' ? 'Upstream wireless channel' : 'Channel'}<select id="${device}-channel"></select></label><label for="${device}-security">Security<select id="${device}-security">${options(Object.entries(M.securities),c.security)}</select></label>${device === 'wap' ? fixedField('wap-speed','Wired speed','Auto')+fixedField('wap-duplex','Wired duplex','Auto') : `<label id="extender-passphrase-label" class="wide" for="extender-passphrase">Passphrase / legacy key<input id="extender-passphrase" type="text" value="${esc(c.passphrase)}" autocomplete="off" spellcheck="false" maxlength="63"></label>`}</div><p id="security-note" class="security-note"></p>${device === 'wap' ? `<section class="credential"><label for="wap-passphrase">Corporate credential record (read-only)<input id="wap-passphrase" type="text" value="${esc(c.passphrase)}" readonly></label><p>This is the existing corporate Wi-Fi passphrase. It is available here for the extender configuration. It is not an Enterprise authentication credential or a WEP key.</p></section>` : '<p class="config-note">Dual-band repeater mode. Match the upstream corporate wireless settings and credentials. No interbuilding Ethernet link is present.</p>'}`;
      updateRadio(c.band,c.channel); updateSecurity();
    }
    $('#config-dialog').showModal();
  }
  function updateRadio(preferredBand, preferredChannel) {
    const mode = $('#'+editing+'-mode').value;
    const allowed = M.bands(mode), band = allowed.includes(preferredBand) ? preferredBand : allowed[0];
    $('#'+editing+'-band').innerHTML = options(allowed.map(x => [x,x+' GHz']),band);
    const channel = M.channels[band].includes(preferredChannel) ? preferredChannel : M.channels[band][0];
    $('#'+editing+'-channel').innerHTML = options(M.channels[band].map(x => [x,x]),channel);
  }
  function updateSecurity() {
    const security = $('#'+editing+'-security').value;
    $('#security-note').textContent = security === 'enterprise' ? '802.1X-based authentication. A shared Wi-Fi passphrase is not used; authentication-server setup is outside this activity.' : security === 'open' ? 'Open: no wireless authentication or encryption.' : security === 'wep' ? 'Legacy WEP key: 10 or 26 hexadecimal digits. This option uses a legacy radio mode.' : security === 'wpa' ? 'WPA-Personal uses a shared passphrase and legacy TKIP in this simulation.' : 'WPA2-Personal uses a shared passphrase and AES encryption.';
    if (editing === 'extender') {
      $('#extender-passphrase-label').hidden = ['open','enterprise'].includes(security);
      $('#extender-passphrase').disabled = ['open','enterprise'].includes(security);
    }
  }
  $('#config-fields').addEventListener('change', event => {
    if (!editing || editing === 'firewall') return;
    if ([editing+'-mode',editing+'-band'].includes(event.target.id)) updateRadio($('#'+editing+'-band').value,$('#'+editing+'-channel').value);
    if (event.target.id === editing+'-security') updateSecurity();
    $('#config-error').textContent = '';
  });
  // Native dialog closing restores focus synchronously. A later close-event
  // focus call would override a student's next keyboard navigation action.
  function closeConfig() { editing = null; $('#config-dialog').close(); }
  $('#close-config').onclick = closeConfig; $('#cancel-config').onclick = closeConfig;
  $('#config-dialog').addEventListener('cancel', () => { editing = null; });
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex="0"]')].filter(node => node.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }));
  $('#config-form').addEventListener('submit', event => {
    event.preventDefault();
    const device = editing;
    if (!device) return;
    const draft = device === 'firewall' ? Object.fromEntries(M.rules.map(rule => [rule.id,$('#firewall-'+rule.id).value])) : Object.fromEntries(['mode','band','channel','security','passphrase'].map(key => [key,$('#'+device+'-'+key).value]));
    if (device === 'extender' && ['open','enterprise'].includes(draft.security)) draft.passphrase = '';
    const error = M.saveConfig(state,device,draft);
    if (error) { $('#config-error').textContent = error; return; }
    clearResults(); closeConfig(); say(`${M.devices[device]} settings saved.`);
  });
  $('#submit').onclick = () => {
    const result = M.grade(state), groups = [...new Set(result.decisions.map(d => d.group))];
    $('#results').innerHTML = `<h2 id="results-title">Activity results</h2><p class="score">${result.score} / ${result.total}</p><p>${result.score === result.total ? 'All placements and saved settings meet the work order.' : 'Review each decision, then continue editing your attempt.'}</p><div class="breakdown">${groups.map(group => { const rows = result.decisions.filter(d => d.group === group); return `<span>${group}: ${rows.filter(d => d.correct).length}/${rows.length}</span>`; }).join('')}</div>${result.decisions.map(d => `<details class="review"${d.correct ? '' : ' open'}><summary><span class="mark${d.correct ? ' good' : ''}">${d.correct ? 'Correct · 1/1' : 'Needs review · 0/1'}</span> · ${esc(d.id.toUpperCase().replaceAll('-',' '))}</summary><p class="answer">${esc(d.answer)}</p>${d.actual ? `<p>Your placement: ${esc(d.actual)}.</p>` : ''}<p>${!d.eligible ? 'Place this device correctly to earn configuration credit. ' : ''}${esc(d.why)}</p></details>`).join('')}${Object.values(state.placements).includes('hub') ? '<p>The hub receives no extra penalty. The occupied location is assessed against its required role.</p>' : ''}<button id="continue-editing">Continue editing</button>`;
    $('#results').hidden = false; $('#results').focus();
    $('#continue-editing').onclick = () => { clearResults(); $('#activity-tab').focus(); say('Continue editing. Submit again to review the saved attempt.'); };
  };
  $('#reset').onclick = () => $('#reset-dialog').showModal();
  $('#keep-working').onclick = () => $('#reset-dialog').close();
  $('#confirm-reset').onclick = () => {
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    state = M.fresh(); selected = editing = null; clearDrag();
    clearResults(); render(); say('New attempt ready. All devices restored; starting settings randomized.');
    $('#reset').focus();
  };
  const tabs = [$('#activity-tab'),$('#approach-tab')];
  function activate(tab) {
    tabs.forEach(item => { const active = item === tab; item.setAttribute('aria-selected',String(active)); item.tabIndex = active ? 0 : -1; $('#'+item.getAttribute('aria-controls')).hidden = !active; });
  }
  tabs.forEach((tab,index) => {
    tab.onclick = () => activate(tab);
    tab.onkeydown = event => { if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return; event.preventDefault(); const next = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index+1)%tabs.length]; activate(next); next.focus(); };
  });
  render();
})();
