(function () {
  'use strict';
  const M = window.VLSMMerger, $ = selector => document.querySelector(selector);
  const format = value => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  let scenarioIndex = 0, attempts = 0, activeScenario;

  function createSelect(id, label, options, placeholder, extraClass = '') {
    const select = document.createElement('select');
    select.id = id;
    select.setAttribute('aria-label', label);
    select.setAttribute('aria-describedby', `${id.split('-').slice(0, 2).join('-')}-result`);
    if (extraClass) select.className = extraClass;
    // Keep the blank choice selectable so an optional bonus answer can be cleared.
    select.add(new Option(placeholder, ''));
    options.forEach(value => select.add(new Option(value, value)));
    select.addEventListener('change', () => {
      clearFeedback();
      $('#status').textContent = 'Selections changed. Check Configuration to update feedback.';
    });
    return select;
  }

  function clearFeedback() {
    $('#feedback').hidden = true;
    $('#explanations').replaceChildren();
    $('#scoreText').textContent = 'Score';
    $('#summaryText').textContent = $('#bonusSummary').textContent = $('#attemptText').textContent = '';
    $('#companyRows').querySelectorAll('select').forEach(select => {
      select.classList.remove('correct', 'incorrect', 'unanswered');
      select.removeAttribute('aria-invalid');
    });
    $('#companyRows').querySelectorAll('.row-result').forEach(result => {
      result.className = 'row-result';
      result.textContent = 'Not checked';
    });
  }

  function renderScenario() {
    activeScenario = M.buildScenario(M.scenarios[scenarioIndex]);
    attempts = 0;
    $('#scenarioCounter').textContent = `Scenario ${scenarioIndex + 1} of ${M.scenarios.length}`;
    $('#scenarioCopy').textContent = activeScenario.copy;
    $('#parentBlock').textContent = activeScenario.parent;
    $('#growthRequirement').textContent = `Provide capacity for ${activeScenario.growthPercent}% device growth.`;
    const rows = $('#companyRows');
    rows.replaceChildren();
    activeScenario.companies.forEach((company, index) => {
      const row = document.createElement('tr'), key = `company-${index}`;
      const org = document.createElement('th');
      org.scope = 'row';
      org.append(document.createTextNode(company.name));
      const note = document.createElement('span');
      note.className = 'company-note'; note.textContent = company.note; org.append(note);
      const devices = document.createElement('td');
      devices.className = 'number'; devices.textContent = format(company.devices);
      row.append(org, devices);
      const fields = [
        ['subnet', 'network and CIDR', M.buildSubnetOptions(company, activeScenario.companies, activeScenario), 'Select network / CIDR', 'subnet-select'],
        ['first', 'optional bonus network start address', M.buildBoundaryOptions(company, activeScenario.companies, activeScenario, 'start'), 'Skip bonus / select start'],
        ['last', 'optional bonus broadcast address', M.buildBoundaryOptions(company, activeScenario.companies, activeScenario, 'end'), 'Skip bonus / select broadcast']
      ];
      fields.forEach(([field, label, options, placeholder, css]) => {
        const cell = document.createElement('td');
        cell.append(createSelect(`${key}-${field}`, `${company.name} ${label}`, options, placeholder, css));
        row.append(cell);
      });
      const resultCell = document.createElement('td'), result = document.createElement('span');
      result.id = `${key}-result`; result.className = 'row-result'; result.textContent = 'Not checked';
      resultCell.append(result); row.append(resultCell); rows.append(row);
    });
    clearFeedback();
  }

  function paragraph(parent, text) {
    const p = document.createElement('p'); p.textContent = text; parent.append(p);
  }

  function showExplanation(company, index) {
    const card = document.createElement('article'); card.className = 'explanation-card';
    const title = document.createElement('h3'); title.textContent = company.name; card.append(title);
    const selection = $(`#company-${index}-subnet`).value;
    paragraph(card, `Your allocation: ${selection || 'unanswered'}. Expected: ${company.cidr}.`);
    const growth = ((100 + activeScenario.growthPercent) / 100).toFixed(2);
    paragraph(card, `${format(company.devices)} current hosts × ${growth} = ${format(company.exactProjected)}. ` +
      (company.exactProjected === company.projected ? `Projected requirement: ${format(company.projected)} hosts.` : `Round upward to ${format(company.projected)} projected hosts.`));
    paragraph(card, `${company.hostBits} host bits give 2^${company.hostBits} - 2 = ${format(company.usable)} usable hosts. ` +
      `The smallest sufficient subnet is /${company.prefix} (32 - ${company.hostBits} network bits), mask ${company.mask}. ` +
      `The next smaller subnet, /${company.prefix + 1}, has only ${format(company.size / 2 - 2)} usable hosts, fewer than ${format(company.projected)}.`);
    paragraph(card, `A /${company.prefix} uses blocks of ${format(company.size)} addresses. ${M.intToIp(company.start)} is aligned to that block size. ` +
      (company.previousBroadcast === null ? `It begins at the parent network's lowest address, so the largest allocation leaves no gap.` : `It immediately follows ${M.intToIp(company.previousBroadcast)}, the preceding allocation's broadcast address.`));
    const addresses = document.createElement('dl'); addresses.className = 'address-detail';
    for (const [label, value] of [['Network', company.cidr], ['First usable', M.intToIp(company.first)], ['Last usable', M.intToIp(company.last)], ['Broadcast', M.intToIp(company.broadcast)]]) {
      const term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = label; detail.textContent = value; addresses.append(term, detail);
    }
    card.append(addresses);
    const first = $(`#company-${index}-first`).value, last = $(`#company-${index}-last`).value;
    paragraph(card, `Your bonus selections: network ${first || 'unanswered'}; broadcast ${last || 'unanswered'}.`);
    $('#explanations').append(card);
  }

  function checkAnswers() {
    attempts += 1;
    const selections = activeScenario.companies.map((company, index) => Object.fromEntries(
      ['subnet', 'first', 'last'].map(field => [field, $(`#company-${index}-${field}`).value])));
    const grade = M.grade(activeScenario, selections);
    grade.rows.forEach((row, index) => {
      for (const [field, status] of Object.entries(row)) {
        const select = $(`#company-${index}-${field}`);
        select.classList.remove('correct', 'incorrect', 'unanswered');
        select.removeAttribute('aria-invalid');
        if (status === 'unanswered' && field !== 'subnet') continue;
        select.classList.add(status);
        if (status !== 'correct') select.setAttribute('aria-invalid', 'true');
      }
      const result = $(`#company-${index}-result`), bonuses = [row.first, row.last];
      const correct = bonuses.filter(status => status === 'correct').length;
      const blank = bonuses.filter(status => status === 'unanswered').length;
      const wrong = bonuses.filter(status => status === 'incorrect').length;
      result.className = `row-result ${row.subnet === 'correct' ? 'correct' : row.subnet === 'unanswered' ? 'partial' : 'incorrect'}`;
      result.textContent = `Core ${row.subnet === 'unanswered' ? 'incomplete' : row.subnet}\nBonus ${correct}/2; ${wrong} incorrect; ${blank} unanswered`;
    });
    $('#feedback').className = `panel feedback ${grade.coreComplete ? 'success' : 'partial'}`;
    $('#scoreText').textContent = `Core: ${grade.coreScore} / ${grade.coreTotal} | Bonus: ${grade.bonusScore} / ${grade.bonusTotal}`;
    $('#attemptText').textContent = `Scenario ${scenarioIndex + 1} · Attempt ${attempts}`;
    const full = grade.coreComplete && grade.bonusScore === grade.bonusTotal;
    const summary = full ? 'Full completion: all core allocations and bonus boundaries are correct.' : grade.coreComplete ?
      'Core assessment complete: all three subnet allocations are correct. Bonus answers are optional and do not change your core result.' :
      `Core assessment ${grade.coreUnanswered ? 'incomplete' : 'needs revision'}: ${grade.coreScore} correct, ${grade.coreTotal - grade.coreScore - grade.coreUnanswered} incorrect, and ${grade.coreUnanswered} unanswered. Review capacity, prefix length, network boundary, and allocation order.`;
    const bonusSummary = `Optional bonus: ${grade.bonusScore} correct, ${grade.bonusIncorrect} incorrect, and ${grade.bonusUnanswered} unanswered. ` +
      (grade.bonusUnanswered === grade.bonusTotal ? 'You left the bonus unattempted.' : 'Network and broadcast addresses are separate from the usable host range.');
    $('#summaryText').textContent = summary; $('#bonusSummary').textContent = bonusSummary;
    $('#explanations').replaceChildren();
    activeScenario.companies.forEach(showExplanation);
    $('#feedback').hidden = false;
    $('#status').textContent = `${$('#scoreText').textContent}. ${summary} ${bonusSummary}`;
    $('#feedback').focus();
  }

  const tabs = [$('#activity-tab'), $('#lesson-tab')];
  function activate(tab) {
    tabs.forEach(item => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1;
      $('#' + item.getAttribute('aria-controls')).hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + 1) % tabs.length];
      activate(next); next.focus();
    });
  });
  $('#return-activity').addEventListener('click', () => { activate(tabs[0]); tabs[0].focus(); });
  $('#checkBtn').addEventListener('click', checkAnswers);
  $('#resetBtn').addEventListener('click', () => {
    renderScenario();
    $('#status').textContent = 'Current scenario reset. Selections and feedback cleared; answer choices shuffled.';
    $('#resetBtn').focus();
  });
  $('#nextBtn').addEventListener('click', () => {
    scenarioIndex = (scenarioIndex + 1) % M.scenarios.length;
    renderScenario();
    $('#status').textContent = `${$('#scenarioCounter').textContent}. New attempt ready; bonus fields are optional.`;
    $('#scenarioCounter').focus();
  });
  renderScenario();
})();
