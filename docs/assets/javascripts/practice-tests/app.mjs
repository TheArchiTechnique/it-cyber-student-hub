import { certifications } from './registry.mjs';
import { mountWhiteboard } from './whiteboard.mjs';
import { createExamClock, formatTime } from './exam-clock.mjs';
import { validateBank, eligibleQuestions, validateConfig, certificationConfig, certificationAvailability, createSession, answer, finalizeAnswer, toggleFlag, submit, expireSession, remainingTime, timeUsed, timeWarning, feedbackPolicy, grade, loadSession, saveSession, resourceURL, selectionCount } from './engine.mjs';

const $ = id => document.getElementById(id);
const docsBase = new URL('../../../', location.href);
const dataBase = new URL('assets/data/practice-tests/', docsBase);
const storage = {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: key => localStorage.removeItem(key)
};
let exam, bank, session = null, pendingAction = null, whiteboard = null;
let selectedMode = 'practice', timer = null, saveSucceeded = true;
const now = createExamClock();
const timed = () => session?.config.mode === 'certification';
const domainInputs = new Map(), objectiveInputs = new Map();

function node(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') element.className = value;
    else if (value !== false && value != null) element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.filter(child => child != null));
  return element;
}

function persist() {
  const saved = saveSession(storage, session, exam);
  saveSucceeded = saved;
  $('save-status').textContent = saved
    ? 'Progress is saved in this browser.'
    : 'Browser storage is unavailable or full. Keep this tab open; a refresh may lose your progress.';
  whiteboard?.setSaveStatus(saved);
  return saved;
}

function getConfig() {
  const config = {
    certification: exam.id, mode: 'practice',
    domains: [...domainInputs].filter(([, input]) => input.checked).map(([id]) => id),
    objectives: [...objectiveInputs].filter(([, input]) => input.checked && !input.disabled).map(([id]) => id),
    count: 1, showAnswers: $('show-answers').checked,
    showExplanations: $('show-explanations').checked, feedback: $('feedback-timing').value
  };
  config.count = $('count-preset').value === 'all' ? eligibleQuestions(exam, bank, config).length
    : Number($('count-preset').value === 'custom' ? $('custom-count').value : $('count-preset').value);
  return config;
}

function updateConfiguration() {
  for (const objective of exam.objectives) {
    const input = objectiveInputs.get(objective.id);
    input.disabled = !domainInputs.get(objective.domain).checked || !bank.questions.some(q => q.objectives.includes(objective.id));
  }
  if (!$('show-answers').checked) $('show-explanations').checked = false;
  $('show-explanations').disabled = !$('show-answers').checked;
  $('feedback-timing').disabled = !$('show-answers').checked;
  const config = getConfig(), available = eligibleQuestions(exam, bank, config).length;
  const selected = new Set(eligibleQuestions(exam, bank, config).flatMap(q => q.objectives));
  $('available').textContent = `${available} validated questions available across ${selected.size} selected objectives.`;
  for (const option of $('count-preset').options) {
    if (/^\d+$/.test(option.value)) option.disabled = Number(option.value) > available;
    if (option.value === 'all') option.textContent = `All available (${available})`;
  }
  $('custom-count-field').hidden = $('count-preset').value !== 'custom';
  $('custom-count').disabled = $('count-preset').value !== 'custom';
  $('custom-count').max = String(available);
  $('use-available').hidden = !available || (Number.isInteger(config.count) && config.count >= 1 && config.count <= available);
  $('use-available').textContent = `Use ${available} available questions`;
  const error = validateConfig(exam, bank, config);
  $('config-error').textContent = error || '';
  $('start-test').disabled = Boolean(error);
}

function buildConfiguration() {
  domainInputs.clear(); objectiveInputs.clear(); $('domain-options').replaceChildren();
  for (const domain of exam.domains) {
    const available = bank.questions.filter(q => q.domain === domain.id).length;
    const input = node('input', { type: 'checkbox', id: `domain-${domain.id}`, value: domain.id, checked: available > 0, disabled: !available });
    domainInputs.set(domain.id, input);
    const title = node('label', { class: 'check', for: input.id }, input, node('span', {}, `${domain.id} ${domain.name} (${available} questions)`));
    const objectives = node('div', { class: 'objectives' });
    for (const objective of exam.objectives.filter(o => o.domain === domain.id)) {
      const count = bank.questions.filter(q => q.objectives.includes(objective.id)).length;
      const check = node('input', { type: 'checkbox', id: `objective-${objective.id}`, value: objective.id, checked: count > 0, disabled: !count });
      objectiveInputs.set(objective.id, check);
      check.addEventListener('change', updateConfiguration);
      objectives.append(node('label', { class: 'check', for: check.id }, check, node('span', {}, `${objective.id} ${objective.name} (${count ? `${count} question${count === 1 ? '' : 's'}` : 'no questions yet'})`)));
    }
    const details = node('details', {}, node('summary', {}, `Choose objectives in ${domain.name}`), objectives);
    input.addEventListener('change', () => {
      for (const objective of exam.objectives.filter(o => o.domain === domain.id)) objectiveInputs.get(objective.id).checked = input.checked && bank.questions.some(q => q.objectives.includes(objective.id));
      updateConfiguration();
    });
    $('domain-options').append(node('div', { class: 'domain-block' }, title, details));
  }
  updateConfiguration();
  buildCertificationIntroduction();
  selectMode(selectedMode);
}

function buildCertificationIntroduction() {
  const available = certificationAvailability(exam, bank), policy = exam.certificationMode;
  $('mode-certification').disabled = !policy?.implemented;
  $('certification-facts').replaceChildren(...[
    ['Certification', exam.title], ['Exam version', [exam.examVersion, exam.examGeneration].filter(Boolean).join(' ')],
    ['Questions', `${policy?.questionCount ?? 'Unavailable'} MCQs`], ['Time limit', `${policy?.minutes ?? 'Unavailable'} minutes`]
  ].map(([label, value]) => node('div', {}, node('dt', {}, label), node('dd', {}, value))));
  $('certification-allocation').replaceChildren();
  if (available.available) {
    const table = node('table', {}, node('caption', {}, 'Domain allocation'),
      node('thead', {}, node('tr', {}, ...['Domain', 'Weight', 'Questions'].map(text => node('th', { scope: 'col' }, text)))),
      node('tbody', {}, ...available.allocation.map(d => node('tr', {}, node('th', { scope: 'row' }, d.name), node('td', {}, `${d.weight}%`), node('td', {}, String(d.count))))));
    $('certification-allocation').append(table);
  }
  $('certification-availability').textContent = available.reason;
  $('start-exam').disabled = !available.available;
}

function selectMode(mode) {
  if (session || !['practice', 'certification'].includes(mode) || (mode === 'certification' && !exam.certificationMode?.implemented)) return;
  selectedMode = mode;
  $('mode-practice').setAttribute('aria-pressed', String(mode === 'practice'));
  $('mode-certification').setAttribute('aria-pressed', String(mode === 'certification'));
  $('setup-title').textContent = mode === 'practice' ? 'Configure your practice test' : 'Certification Mode instructions';
  $('mode-label').textContent = mode === 'practice' ? 'PRACTICE' : 'TIMED SIMULATION';
  $('configuration').hidden = mode !== 'practice';
  $('practice-description').hidden = mode !== 'practice';
  $('certification-intro').hidden = mode !== 'certification';
}

function stopTimer() { clearInterval(timer); timer = null; }

function renderTimer(at = now()) {
  $('exam-clock').hidden = !timed();
  if (!timed()) { $('time-warning').textContent = ''; return; }
  const active = session.status === 'active', warning = timeWarning(session, at);
  $('time-label').textContent = active ? 'Time remaining' : 'Time used';
  $('time-remaining').setAttribute('aria-label', active ? 'Time remaining' : 'Time used');
  const display = formatTime(active ? remainingTime(session, at) : timeUsed(session, at));
  if ($('time-remaining').textContent !== display) $('time-remaining').textContent = display;
  if (warning) $('exam-clock').dataset.warning = String(warning); else delete $('exam-clock').dataset.warning;
  const message = warning === 1 ? 'One minute or less remains.' : warning === 5 ? 'Five minutes or less remain.' : '';
  if ($('time-warning').textContent !== message) $('time-warning').textContent = message;
  if ($('confirmation').open && !$('confirmation-time').hidden) $('confirmation-time').textContent = `Time remaining: ${formatTime(remainingTime(session, at))}.`;
}

function finishSubmission() {
  stopTimer(); pendingAction = null;
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  persist(); revealTest(); $('results-title').focus();
}

function refreshTimer() {
  if (!session) return;
  const at = now();
  if (expireSession(session, at)) { finishSubmission(); return; }
  renderTimer(at);
}

function startTimer() {
  stopTimer(); refreshTimer();
  if (timed() && session.status === 'active') timer = setInterval(refreshTimer, 250);
}

function allowActiveAction(at = now()) {
  if (!session || session.status !== 'active') return false;
  if (expireSession(session, at)) { finishSubmission(); return false; }
  return true;
}

function startAttempt(config) {
  if (session) return;
  const error = validateConfig(exam, bank, config);
  if (error) { $(config.mode === 'certification' ? 'certification-availability' : 'config-error').textContent = error; return; }
  session = createSession(exam, bank, config, Math.random, now());
  $('notice').textContent = ''; persist(); revealTest(); $('question-title').focus();
}

function revealTest() {
  $('setup').hidden = true; $('exam').hidden = false;
  selectedMode = session.config.mode;
  document.body.dataset.examMode = selectedMode; document.body.dataset.examStatus = session.status;
  $('mode-label').textContent = timed() ? 'TIMED MCQ SIMULATION' : 'PRACTICE';
  $('exam').setAttribute('aria-label', timed() ? 'Timed certification simulation' : 'Practice examination');
  $('exam-label').textContent = `${exam.title} (${exam.examVersion}) · ${timed() ? 'Certification Mode · MCQ-only' : 'Practice'}`;
  $('new-test').textContent = timed() ? 'Start New Exam' : 'Start New Test';
  $('submit-test').textContent = timed() ? 'Submit Exam' : 'Submit Test';
  $('results').hidden = session.status !== 'submitted';
  if (session.status === 'submitted') renderResults();
  else $('results').replaceChildren();
  renderQuestion();
  if (whiteboard?.sessionId !== session.id) {
    whiteboard?.destroy();
    whiteboard = mountWhiteboard({
      sessionId: session.id, state: session.tools.whiteboard, container: $('exam-question-content'),
      toolbarMount: $('exam-toolbar-tools'), panelMount: $('exam-tool-panels'), persist
    });
  }
  startTimer();
}

function renderNavigator() {
  const count = session.questionIds.filter(id => session.answers[id]?.length).length;
  $('progress').max = session.questionIds.length; $('progress').value = count;
  $('progress-text').textContent = `${count} of ${session.questionIds.length} answered · ${session.flags.length} flagged`;
  $('question-navigator').replaceChildren(...session.questionIds.map((id, index) => {
    const answered = Boolean(session.answers[id]?.length), flagged = session.flags.includes(id);
    const button = node('button', { type: 'button', 'aria-label': `Question ${index + 1}, ${answered ? 'answered' : 'unanswered'}${flagged ? ', flagged' : ''}`, 'aria-current': index === session.current ? 'step' : null }, `${index + 1}${answered ? ' ✓' : ''}${flagged ? ' F' : ''}`);
    button.addEventListener('click', () => navigate(index)); return button;
  }));
  $('flag').setAttribute('aria-pressed', String(session.flags.includes(session.questionIds[session.current])));
  $('flag').textContent = session.flags.includes(session.questionIds[session.current]) ? 'Remove Flag' : 'Flag for Review';
  $('flag').disabled = session.status === 'submitted';
  $('submit-test').hidden = session.status === 'submitted';
}

function navigate(index) {
  if (session.status === 'active' && !allowActiveAction()) return;
  if (index < 0 || index >= session.questionIds.length) return;
  session.current = index; persist(); renderQuestion(); $('question-title').focus();
}

function renderExhibit(exhibit) {
  const { title } = exhibit;
  if (exhibit.type === 'text') return node('pre', { tabindex: '0', 'aria-label': title }, exhibit.text);
  if (exhibit.type === 'image') {
    return node('figure', { class: 'exam-exhibit' },
      node('img', { src: new URL(exhibit.path, docsBase).href, alt: exhibit.alt }), node('figcaption', {}, title));
  }
  const table = node('table', {}, node('caption', {}, title),
    node('thead', {}, node('tr', {}, ...exhibit.headers.map(label => node('th', { scope: 'col' }, label)))),
    node('tbody', {}, ...exhibit.rows.map(row => node('tr', {}, ...row.map(cell => node('td', {}, cell))))));
  return node('div', { class: 'table-scroll', tabindex: '0', 'aria-label': title }, table);
}

function renderQuestion() {
  const q = bank.questions.find(item => item.id === session.questionIds[session.current]);
  const locked = session.status === 'submitted' || session.finalized.includes(q.id);
  $('question-position').textContent = `Question ${session.current + 1} of ${session.questionIds.length}`;
  $('question-title').textContent = session.status === 'submitted' ? `Review question ${session.current + 1}` : `Question ${session.current + 1}`;
  $('question-body').replaceChildren(node('p', {}, q.stem));
  if (q.evidence) $('question-body').append(node('pre', { tabindex: '0', 'aria-label': 'Technical evidence' }, q.evidence));
  for (const exhibit of q.exhibits ?? []) $('question-body').append(renderExhibit(exhibit));
  $('answer-instructions').textContent = q.type === 'multiple' ? `Select ${selectionCount(q)} answers. All required choices must be correct for credit.` : 'Select one answer.';
  const options = session.choiceOrder[q.id].map((id, index) => {
    const choice = q.choices.find(c => c.id === id);
    const input = node('input', { type: q.type === 'single' ? 'radio' : 'checkbox', name: 'answer', value: id, id: `choice-${id}`, checked: session.answers[q.id]?.includes(id), disabled: locked });
    input.addEventListener('change', () => {
      const at = now();
      if (!allowActiveAction(at)) return;
      const selected = [...$('answer-options').querySelectorAll('input:checked')].map(item => item.value);
      if (!answer(session, bank, q.id, selected, at)) {
        input.checked = !input.checked;
        $('answer-status').textContent = `Choose no more than ${selectionCount(q)} answers.`;
        return;
      }
      persist(); renderNavigator(); updateAnswerStatus(q, locked);
    });
    return node('label', { class: 'answer-choice', for: input.id }, input, node('span', {}, `${String.fromCharCode(65 + index)}. ${choice.text}`));
  });
  $('answer-options').replaceChildren(...options);
  $('previous').disabled = session.current === 0;
  $('next').disabled = session.current === session.questionIds.length - 1;
  $('check-answer').hidden = timed() || session.status === 'submitted' || session.config.feedback !== 'immediate' || !session.config.showAnswers || locked;
  updateAnswerStatus(q, locked); renderNavigator(); renderFeedback(q);
}

function updateAnswerStatus(q, locked) {
  const count = session.answers[q.id]?.length || 0;
  $('answer-status').textContent = locked ? (session.status === 'submitted' ? 'Submitted response. Answers can no longer be changed.' : 'Feedback revealed. This response is locked.')
    : count ? `${saveSucceeded ? 'Answer saved' : 'Answer recorded in memory'}${q.type === 'multiple' ? ` · ${count} of ${selectionCount(q)} selected` : ''}. You can change it until ${timed() ? 'submission' : 'it is finalized'}.` : 'No answer selected.';
  $('check-answer').disabled = count !== selectionCount(q);
}

function renderFeedback(q) {
  const policy = feedbackPolicy(session, q.id), visible = policy.answers;
  $('feedback').hidden = !visible; $('feedback').replaceChildren();
  if (!visible) return;
  const row = grade(session, exam, bank).rows.find(r => r.id === q.id);
  $('feedback').append(node('h3', {}, row.correct ? 'Correct' : row.answered ? 'Incorrect' : 'Unanswered'));
  const correct = session.choiceOrder[q.id].filter(id => q.correct.includes(id)).map(id => {
    const index = session.choiceOrder[q.id].indexOf(id); return `${String.fromCharCode(65 + index)}. ${q.choices.find(c => c.id === id).text}`;
  });
  $('feedback').append(node('p', {}, `Correct answer${correct.length > 1 ? 's' : ''}: ${correct.join('; ')}`));
  if (session.status === 'submitted') {
    $('feedback').append(node('p', { class: 'muted' }, `${q.domain} ${exam.domains.find(d => d.id === q.domain).name} · Objectives: ${q.objectives.join(', ')}`));
    if (q.secondaryObjectives?.length) $('feedback').append(node('p', { class: 'muted' }, `Related objectives: ${q.secondaryObjectives.join(', ')}`));
  }
  if (!policy.explanations) return;
  $('feedback').append(node('h3', {}, 'Why this answer fits'), node('p', {}, q.explanation));
  for (const [index, id] of session.choiceOrder[q.id].entries()) {
    const choice = q.choices.find(c => c.id === id);
    const selected = session.answers[q.id].includes(id);
    const result = q.correct.includes(id) ? 'Correct' : 'Incorrect';
    const label = selected ? `Your choice · ${result}` : result;
    $('feedback').append(node('div', { class: 'rationale' },
      node('strong', {}, `${String.fromCharCode(65 + index)}. ${choice.text} (${label})`), node('p', {}, choice.explanation)));
  }
  if (q.resources.length) $('feedback').append(node('h3', {}, 'Continue learning'), node('ul', {}, ...q.resources.map(resource => node('li', {}, node('a', { href: resourceURL(resource.path, docsBase), target: '_blank', rel: 'noopener' }, resource.title)))));
}

function scoreTable(title, rows, name) {
  const table = node('table', {}, node('caption', {}, title), node('thead', {}, node('tr', {}, ...['Area', 'Correct', 'Incorrect', 'Unanswered', 'Total'].map(label => node('th', { scope: 'col' }, label)))),
    node('tbody', {}, ...rows.map(row => node('tr', {}, node('th', { scope: 'row' }, name(row)), ...[row.correct, row.incorrect, row.unanswered, row.total].map(n => node('td', {}, String(n)))))));
  return node('div', { class: 'table-scroll', tabindex: '0', 'aria-label': title }, table);
}

// Before submission only response state is available. Graded filters require
// a submitted score and respect the student's Practice Mode feedback settings.
function reviewNavigation(score) {
  const rows = session.questionIds.map((id, index) => {
    const answered = session.answers[id].length > 0;
    const flagged = session.flags.includes(id);
    const outcome = score && session.config.showAnswers ? score.rows[index] : null;
    const status = !answered ? 'Unanswered' : !outcome ? 'Answered' : outcome.correct ? 'Correct' : 'Incorrect';
    return { index, flagged, status };
  });
  const filter = node('select', { 'aria-label': 'Review questions' });
  const links = node('div', { class: 'inline-controls' });
  const graded = score && session.config.showAnswers;
  const groups = ['All', 'Flagged', 'Unanswered', ...(graded ? ['Incorrect'] : ['Answered'])];
  const matches = (row, group) => group === 'All' || (group === 'Flagged' ? row.flagged : row.status === group);
  for (const group of groups) {
    const count = rows.filter(row => matches(row, group)).length;
    filter.append(node('option', { value: group, disabled: !count }, `${group} (${count})`));
  }
  function showGroup() {
    links.replaceChildren(...rows.filter(row => matches(row, filter.value)).map(({ index, status, flagged }) => {
      const label = `Question ${index + 1}, ${status}${flagged ? ', flagged' : ''}`;
      const button = node('button', { type: 'button', 'aria-label': label, title: label },
        `${index + 1}${status === 'Unanswered' ? ' –' : status === 'Incorrect' ? ' ×' : ' ✓'}${flagged ? ' F' : ''}`);
      button.addEventListener('click', () => {
        if (!score) { pendingAction = null; $('confirmation').close(); }
        navigate(index);
      });
      return button;
    }));
  }
  filter.addEventListener('change', showGroup);
  showGroup();
  return node('section', { class: 'review-navigation', 'aria-label': 'Question review' },
    node('h3', {}, 'Review questions'), node('p', { class: 'muted' }, graded
      ? 'Select a question to review. ✓ Correct · × Incorrect · – Unanswered · F Flagged'
      : 'Select a question to revisit it. ✓ Answered · – Unanswered · F Flagged'), filter, links);
}

function renderResults() {
  const score = grade(session, exam, bank);
  if (!score) return;
  $('results').replaceChildren(node('h2', { id: 'results-title', tabindex: '-1' }, timed() ? 'Student Hub practice results' : 'Practice results'), node('p', { class: 'score' }, `${score.percentage}%`),
    node('p', {}, `${score.correct} correct · ${score.incorrect} incorrect · ${score.unanswered} unanswered · ${score.total} total`),
    node('p', { class: 'muted' }, 'Each question is worth one point. Multiple-response questions require the entire correct set; no partial credit is awarded. This is a practice percentage, not a CompTIA scaled score.'),
    scoreTable('Performance by domain', score.domains, row => `${row.id} ${row.name}`),
    scoreTable('Performance by objective', score.objectives, row => `${row.id} ${row.name}`),
    node('p', { class: 'muted' }, 'Use missed questions to guide further study. This small sample cannot establish mastery of a domain. Objectives without sampled questions are not assessed.'));
  if (timed()) $('results').insertBefore(node('p', { id: 'exam-outcome' },
    `${session.submissionReason === 'expired' ? 'Time expired; responses were submitted automatically.' : 'Exam submitted manually.'} Time used: ${formatTime(timeUsed(session))} of ${formatTime(session.deadline - session.startedAt)}.`), $('results').children[3]);
  const missed = score.domains.filter(d => d.correct < d.total).map(d => d.name);
  if (missed.length) $('results').append(node('p', {}, `Areas to revisit in this test: ${missed.join(', ')}.`));
  const flagged = session.questionIds.map((id, index) => session.flags.includes(id) ? index + 1 : null).filter(Boolean);
  $('results').append(node('p', {}, `Flagged for review: ${flagged.length ? flagged.join(', ') : 'none'}. All ${score.total} questions are available in the question navigator below.`));
  if (exam.reviewNavigation) $('results').append(reviewNavigation(score));
  if (!timed() && !session.config.showAnswers) $('results').append(node('p', { class: 'muted' }, 'Correct answers and explanations are hidden by your selected settings. Review shows your submitted selections.'));
  else if (!timed() && !session.config.showExplanations) $('results').append(node('p', { class: 'muted' }, 'Correct answers are available in review. Explanations are hidden by your selected settings.'));
}

function confirmAction(title, message, label, callback, showTime = false) {
  $('confirmation-title').textContent = title; $('confirmation-text').textContent = message; $('confirm-action').textContent = label;
  $('confirmation-time').hidden = !showTime;
  if (showTime) $('confirmation-time').textContent = `Time remaining: ${formatTime(remainingTime(session, now()))}.`;
  $('confirmation').querySelector('.review-navigation')?.remove();
  if (showTime && exam.reviewNavigation) $('confirmation-time').after(reviewNavigation());
  pendingAction = callback; $('confirmation').showModal(); $('cancel-action').focus();
}

$('theme-toggle').addEventListener('click', () => {
  const dark = document.body.dataset.mdColorScheme !== 'slate';
  document.body.dataset.mdColorScheme = dark ? 'slate' : 'default';
  $('theme-toggle').setAttribute('aria-pressed', String(dark)); $('theme-toggle').textContent = dark ? 'Light theme' : 'Dark theme';
});
$('cancel-action').addEventListener('click', () => { pendingAction = null; $('confirmation').close(); });
$('confirmation').addEventListener('cancel', () => { pendingAction = null; });
$('confirmation').addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const first = $('confirmation').querySelector('select, button'), last = $('confirm-action');
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
$('confirm-action').addEventListener('click', () => { const callback = pendingAction; pendingAction = null; $('confirmation').close(); callback?.(); });
$('select-all').addEventListener('click', () => { for (const input of domainInputs.values()) input.checked = !input.disabled; for (const [id, input] of objectiveInputs) input.checked = bank.questions.some(q => q.objectives.includes(id)); updateConfiguration(); });
$('select-none').addEventListener('click', () => { for (const input of [...domainInputs.values(), ...objectiveInputs.values()]) input.checked = false; updateConfiguration(); });
for (const id of ['count-preset', 'custom-count', 'show-answers', 'show-explanations', 'feedback-timing']) $(id).addEventListener(id === 'custom-count' ? 'input' : 'change', updateConfiguration);
$('use-available').addEventListener('click', () => { $('count-preset').value = 'all'; updateConfiguration(); });
$('configuration').addEventListener('submit', event => {
  event.preventDefault(); if (selectedMode === 'practice') startAttempt(getConfig());
});
$('mode-practice').addEventListener('click', () => selectMode('practice'));
$('mode-certification').addEventListener('click', () => selectMode('certification'));
$('start-exam').addEventListener('click', () => { if (selectedMode === 'certification') startAttempt(certificationConfig(exam)); });
$('flag').addEventListener('click', () => {
  const at = now(); if (!allowActiveAction(at)) return;
  toggleFlag(session, session.questionIds[session.current], at); persist(); renderNavigator();
});
$('previous').addEventListener('click', () => navigate(session.current - 1));
$('next').addEventListener('click', () => navigate(session.current + 1));
$('check-answer').addEventListener('click', () => {
  const at = now(); if (!allowActiveAction(at)) return;
  if (finalizeAnswer(session, session.questionIds[session.current], at)) { persist(); renderQuestion(); $('feedback').setAttribute('tabindex', '-1'); $('feedback').focus(); }
});
$('submit-test').addEventListener('click', () => {
  if (!allowActiveAction()) return;
  const unanswered = session.questionIds.filter(id => !session.answers[id]?.length).length;
  const message = timed()
    ? `${session.questionIds.length} total questions · ${session.questionIds.length - unanswered} answered · ${unanswered} unanswered · ${session.flags.length} flagged. Submission is final and locks all responses.`
    : `${unanswered ? `${unanswered} question${unanswered === 1 ? ' is' : 's are'} unanswered and will receive no credit. ` : ''}Submission locks all responses.`;
  confirmAction(timed() ? 'Submit this exam?' : 'Submit this test?', message, timed() ? 'Submit Exam' : 'Submit Test', () => {
    if (submit(session, now())) finishSubmission();
  }, timed());
});
$('new-test').addEventListener('click', () => {
  if (session.status === 'active' && !allowActiveAction()) return;
  confirmAction(timed() ? 'Start a new exam?' : 'Start a new test?',
    `This discards the current ${timed() ? 'exam' : 'test'}, including its responses and notes. The next attempt starts fresh${timed() ? ' when you select Start Exam' : ''}.`, timed() ? 'Start New Exam' : 'Start New Test', () => {
  stopTimer(); whiteboard?.destroy(); whiteboard = null;
  session = null; persist(); $('exam').hidden = true; $('setup').hidden = false;
  delete document.body.dataset.examMode; delete document.body.dataset.examStatus;
  $('exam-clock').hidden = true; $('time-warning').textContent = '';
  $('results').replaceChildren(); $('feedback').replaceChildren(); $('notice').textContent = '';
  buildConfiguration(); $('setup-title').focus();
  });
});
document.addEventListener('visibilitychange', refreshTimer);
window.addEventListener('focus', refreshTimer);
window.addEventListener('pageshow', refreshTimer);
window.addEventListener('pagehide', refreshTimer);

async function start() {
  const available = certifications.filter(cert => cert.published && cert.metadata && cert.bank);
  const url = new URL(location.href);
  const requested = url.searchParams.get('certification');
  const item = requested === null ? available[0] : available.find(cert => cert.id === requested);
  if (!item) throw new Error('This certification does not have a published question bank.');
  const read = async file => {
    const response = await fetch(new URL(file, dataBase));
    if (!response.ok) throw new Error('Practice data could not be loaded.');
    return response.json();
  };
  [exam, bank] = await Promise.all([read(item.metadata), read(item.bank)]);
  if (exam?.id !== item.id || exam.examVersion !== item.examVersion || validateBank(exam, bank).length) {
    throw new Error('The question bank did not pass validation.');
  }
  $('certification').replaceChildren(...available.map(cert => node('option', { value: cert.id }, `${cert.title} (${cert.examVersion})`)));
  $('certification').value = item.id;
  $('certification-link').href = new URL(`certifications/comptia/${exam.id}/`, docsBase).href;
  $('certification-link').textContent = exam.title.replace('CompTIA ', '');
  if (exam.id !== 'a-plus-core-2') {
    const title = `${exam.title} Practice Tests`;
    $('page-title').textContent = title;
    document.title = `${title} | IT & Cybersecurity Student Hub`;
    const covered = new Set(bank.questions.map(q => q.domain)).size;
    $('practice-description').textContent = covered === 1
      ? `Practice ${bank.questions.length} questions on ${exam.domains.find(d => d.id === bank.questions[0].domain).name}. Choose the objectives you want to review.`
      : `Use the ${bank.questions.length}-question bank to practice across ${covered} domains. Select the areas you want to practice.`;
  }
  buildConfiguration();
  const saved = loadSession(storage, exam, bank, now());
  session = saved.session; $('notice').textContent = saved.notice;
  if (!saved.available) $('save-status').textContent = 'Saved progress is unavailable. Keep this tab open if browser storage is blocked.';
  $('setup').hidden = Boolean(session);
  if (session) { persist(); revealTest(); }
  $('certification').addEventListener('change', () => {
    if (session) { $('certification').value = exam.id; return; }
    url.searchParams.set('certification', $('certification').value);
    location.assign(url);
  });
}

start().catch(error => { $('notice').textContent = `${error.message} Reload the page to try again, or return to the Practice Tests overview.`; });
