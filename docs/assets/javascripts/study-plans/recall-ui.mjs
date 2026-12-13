import { shuffle } from '../practice-tests/engine.mjs';
import { node, link, button, panel } from './ui.mjs';
import { cardOrder, matches, summary } from './progress.mjs';
import { acronymModes, acronymQuestions, acronymStatus, matchesAcronym } from './recall.mjs';

export const recallLinks = {
  cards: 'Flashcard review',
  acronyms: 'Acronym practice',
  reference: 'Complete acronym reference'
};

export function recallNav(current) {
  const nav = node('nav', undefined, 'study-nav');
  nav.setAttribute('aria-label', 'Cumulative practice');
  for (const [key, label] of Object.entries(recallLinks)) {
    const item = link(label, '#practice/' + key);
    if (key === current) item.setAttribute('aria-current', 'page');
    nav.append(item);
  }
  return nav;
}

export function reviewTable({ caption, headers, rows }) {
  const scroll = node('div', undefined, 'table-scroll study-table');
  const table = node('table');
  const head = node('thead');
  const top = node('tr');
  if (caption) table.append(node('caption', caption));
  for (const header of headers) {
    const cell = node('th', header);
    cell.scope = 'col';
    top.append(cell);
  }
  head.append(top);
  const body = node('tbody');
  for (const row of rows) {
    const line = node('tr');
    for (const text of row) line.append(node('td', text));
    body.append(line);
  }
  table.append(head, body);
  scroll.append(table);
  return scroll;
}

function selectField(container, name, title, values, selected) {
  const field = node('div');
  const label = node('label', title);
  label.htmlFor = name;
  const select = node('select');
  select.id = name;
  for (const [key, text] of values) {
    const option = node('option', text);
    option.value = key;
    select.append(option);
  }
  if (values.some(([key]) => key === selected)) select.value = selected;
  field.append(label, select);
  container.append(field);
  return select;
}

function filters(section, plan, day, items, complete, params, kind) {
  const fields = node('div', undefined, 'study-filters');
  const studyDay = item => item.studyDay ?? item.day;
  const available = plan.days.filter(entry => items.some(item => studyDay(item) === entry.number));
  const collections = [
    ['all', 'All collections'],
    ['completed', 'Completed days'],
    ...available.map(entry => [String(entry.number), 'Day ' + entry.number])
  ];
  if (day > 1) collections.splice(1, 0, ['through', 'Days 1–' + day]);
  const collection = selectField(fields, 'practice-collection', 'Study collection', collections, day ? String(day) : 'all');
  const domains = plan.domains.filter(domain => items.some(item => plan.objectives[item.objective].domain === domain.id));
  const domain = selectField(fields, 'practice-domain', 'Exam domain', [
    ['', 'All domains'], ...domains.map(domain => [domain.id, domain.name])
  ], params.get('domain') || '');
  const recallLabels = { 'privileged-access': 'Elevated access', 'incident-response': 'Incident handling', 'endpoint-controls': 'Endpoint controls' };
  const topics = Object.entries(plan.topics).filter(([key]) => items.some(item => item.topic === key))
    .map(([key, name]) => [key, kind === 'acronyms' ? recallLabels[key] || name : name]);
  const topic = selectField(fields, 'practice-topic', 'Topic', [['', 'All topics'], ...topics], params.get('topic') || '');
  const tier = kind === 'reference' ? selectField(fields, 'acronym-tier', 'Study priority', [
    ['', 'All terms'], ['Core', 'Core'], ['Supporting', 'Supporting'], ['Reference only', 'Reference only']
  ], '') : null;
  const origin = kind === 'reference' ? selectField(fields, 'practice-origin', 'Acronym source', [
    ['', 'All sources'], ...[...new Set(items.map(item => item.origin))].map(value => [value, value])
  ], '') : null;
  section.append(fields);
  return {
    fields,
    update(refresh) { fields.addEventListener('change', refresh); },
    entries() {
      return items.filter(item => {
        const number = studyDay(item);
        const inCollection = collection.value === 'all' ||
          (collection.value === 'completed' && Number.isInteger(number) && complete(number)) ||
          (collection.value === 'through' && number <= day) || collection.value === String(number);
        return inCollection && (!domain.value || plan.objectives[item.objective].domain === domain.value) &&
          (!topic.value || item.topic === topic.value) && (!tier?.value || tier.value === item.tier) &&
          (!origin?.value || origin.value === item.origin);
      });
    }
  };
}

function status(text) {
  const p = node('p', text, 'status');
  p.setAttribute('role', 'status');
  return p;
}

function focusable(tag, text, className) {
  const element = node(tag, text, className);
  element.tabIndex = -1;
  return element;
}

function flashcards(section, filter, state, target, params) {
  const queueFilter = selectField(filter.fields, 'card-set', 'Card set', [
    ['all', 'All cards'], ['unreviewed', 'Unreviewed cards'], ['review', 'Needs review'], ['known', 'Known']
  ], params.get('set') || 'all');
  const body = node('div');
  section.append(body);
  let queue = [];
  let index = 0;
  let revealed = false;
  const seen = new Set();
  const mark = card => state.read(card.day).cards[card.id];

  function start(random = false, first, focus = false) {
    const entries = filter.entries().filter(card =>
      queueFilter.value === 'all' || (queueFilter.value === 'unreviewed' ? !mark(card) : mark(card) === queueFilter.value));
    const marks = Object.fromEntries(entries.map(card => [card.id, mark(card)]));
    queue = random ? shuffle(entries) : cardOrder(entries, marks);
    index = Math.max(0, queue.findIndex(card => card.id === first));
    revealed = false;
    seen.clear();
    show(focus);
  }

  function move(offset) {
    index += offset;
    revealed = false;
    show(true);
  }

  function show(focus = false) {
    const known = queue.filter(item => mark(item) === 'known').length;
    const reviewed = queue.filter(item => mark(item)).length;
    const card = queue[index];
    body.replaceChildren(status(reviewed + ' of ' + queue.length + ' reviewed · ' + known + ' known · ' + seen.size + ' seen this round'));
    if (!card) {
      body.append(focusable('p', 'No cards match these filters. Choose another card set or study topic.'));
      if (focus) body.lastElementChild.focus();
      return;
    }

    const face = node('div', undefined, 'card-face flashcard-face');
    const prompt = focusable('h3', revealed ? 'Answer' : card.prompt);
    prompt.id = 'card-prompt';
    const label = { seen: 'Reviewed', known: 'Known', review: 'Needs review' }[mark(card)] || 'Unreviewed';
    face.append(node('p', 'Card ' + (index + 1) + ' of ' + queue.length + ' · Day ' + card.day +
      ' · Objective ' + card.objective + ' · ' + label, 'muted'), prompt);
    const controls = node('div', undefined, 'inline-controls');
    const previous = button('Previous card', () => move(-1));
    const next = button('Next card', () => move(1));
    previous.disabled = index === 0;
    next.disabled = index === queue.length - 1;
    function flip() {
      revealed = !revealed;
      if (revealed) {
        seen.add(card.id);
        if (!mark(card)) state.change(card.day, day => { day.cards[card.id] ||= 'seen'; });
        state.update();
      }
      show(true);
    }
    face.addEventListener('click', () => {
      if (document.getSelection()?.isCollapsed) flip();
    });
    controls.append(previous, button(revealed ? 'Show front' : 'Reveal answer', flip), next);

    if (revealed) {
      const answer = focusable('p', card.answer);
      answer.id = 'card-answer';
      face.append(answer);
      for (const [name, value] of [['Mark as known', 'known'], ['Mark as needs review', 'review']]) {
        const rate = button(name, () => {
          state.change(card.day, day => { day.cards[card.id] = value; });
          state.update();
          if (index < queue.length - 1) move(1);
          else { show(); document.getElementById('card-answer').focus(); }
        });
        rate.setAttribute('aria-pressed', String(value === mark(card)));
        controls.append(rate);
      }
    }
    const actions = node('div', undefined, 'inline-controls');
    actions.append(button('Shuffle cards', () => start(true, undefined, true)),
      button('Restart practice', () => start(false, undefined, true)), button('Review difficult cards', () => {
        queueFilter.value = 'review';
        start(false, undefined, true);
      }));
    body.append(face, controls, actions);
    if (focus) (revealed ? document.getElementById('card-answer') : prompt).focus();
  }

  body.addEventListener('keydown', event => {
    if (!queue[index] || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!offset || !queue[index + offset]) return;
    event.preventDefault();
    move(offset);
  });
  filter.update(() => start());
  start(false, target);
}

function choices(group, name, options, selected, locked) {
  for (const value of options) {
    const label = node('label', undefined, 'answer-choice');
    const input = node('input');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    input.required = true;
    input.checked = selected === value;
    input.disabled = locked;
    label.append(input, node('span', value));
    group.append(label);
  }
}

function acronyms(section, filter, state, pool, comparisons, params) {
  const tier = selectField(filter.fields, 'practice-tier', 'Acronym collection', [
    ['Core', 'Core Acronym Practice'], ['Supporting', 'Extended Acronym Practice (optional)']
  ], 'Core');
  const questionSet = selectField(filter.fields, 'acronym-set', 'Practice set', [
    ['all', 'All matching acronyms'], ['unpracticed', 'Unreviewed acronyms'], ['missed', 'Missed or revealed acronyms']
  ], params.get('set') || 'all');
  const mode = selectField(filter.fields, 'acronym-mode', 'Recall mode', Object.entries(acronymModes), 'typed');
  const body = node('div');
  const settings = node('details');
  settings.append(node('summary', 'Saved results'), button('Clear saved results for matching acronyms', () => {
    const matching = entries();
    if (!matching.length || !confirm('Clear saved results for the ' + matching.length + ' acronyms matching these filters?')) return;
    for (const [day, group] of Map.groupBy(matching, entry => entry.day)) state.change(day, progress => {
      if (!progress.acronyms) return;
      for (const entry of group) delete progress.acronyms[entry.id];
      if (!Object.keys(progress.acronyms).length) delete progress.acronyms;
    });
    state.update();
    start(true);
  }));
  section.append(body, settings, link(recallLinks.reference, '#practice/reference'));
  let queue = [];
  let index = 0;
  let total = 0;
  let correct = 0;
  const result = entry => acronymStatus(state.read(entry.day).acronyms?.[entry.id]);
  const entries = () => filter.entries().filter(entry => entry.tier === tier.value);
  const needsReview = entry => ['missed', 'revealed'].includes(result(entry));

  function start(focus = false) {
    mode.disabled = questionSet.value === 'missed';
    if (mode.disabled) mode.value = 'typed';
    const selected = entries().filter(entry => questionSet.value === 'all' ||
      (questionSet.value === 'missed' ? needsReview(entry) : result(entry) === 'unreviewed'));
    queue = acronymQuestions(selected, comparisons, pool, mode.value);
    index = total = correct = 0;
    show(focus);
  }

  function progress() {
    const selected = entries();
    const mastered = selected.filter(entry => result(entry) === 'mastered').length;
    const remaining = selected.filter(needsReview).length;
    return correct + ' of ' + total + ' recalled this session · ' + mastered + ' of ' + selected.length +
      (tier.value === 'Core' ? ' core acronyms mastered' : ' extended acronyms mastered') + ' · ' + remaining + ' to revisit';
  }

  function show(focus = false) {
    const question = queue[index];
    const score = status(progress());
    body.replaceChildren(score);
    const sessionActions = node('div', undefined, 'inline-controls');
    sessionActions.append(button('Restart session', () => start(true)),
      button('Review missed acronyms', () => { questionSet.value = 'missed'; start(true); }));
    body.append(sessionActions);
    if (!question) {
      const message = focusable('h3', queue.length ? 'Session complete' : 'No acronyms match these filters');
      body.insertBefore(message, sessionActions);
      if (focus) message.focus();
      return;
    }

    const form = node('form', undefined, 'card-face acronym-card');
    const prompt = focusable('h3', question.prompt);
    prompt.id = 'acronym-prompt';
    form.append(node('p', (index + 1) + ' of ' + queue.length, 'muted'), prompt);
    let input;
    if (question.typed) {
      input = node('input');
      input.type = 'text';
      input.id = 'acronym-response';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.required = true;
      input.pattern = '.*\\S.*';
      const label = node('label', question.format === 'expansion' ? 'Enter the full expansion' : 'Enter the acronym');
      label.htmlFor = input.id;
      input.setAttribute('aria-describedby', prompt.id);
      form.append(label, input);
    } else {
      const group = node('fieldset', undefined, 'study-choices');
      group.append(node('legend', 'Choose one answer'));
      group.setAttribute('aria-describedby', prompt.id);
      choices(group, 'acronym-answer', question.choices);
      form.append(group);
    }
    const actions = node('div', undefined, 'inline-controls');
    const submit = node('button', 'Check Answer', 'primary');
    submit.type = 'submit';
    actions.append(submit, button('Reveal Answer', () => finish('revealed')));
    form.append(actions);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (submit.disabled || !form.reportValidity()) return;
      const value = input?.value ?? new FormData(form).get('acronym-answer');
      finish(question.typed ? matchesAcronym(question, value) : value === question.answer);
    });

    function finish(outcome) {
      const { entry } = question;
      total++;
      if (outcome === true) correct++;
      if (question.id === 'typed-expansion') {
        state.change(entry.day, day => {
          day.acronyms ||= {};
          day.acronyms[entry.id] ||= {};
          day.acronyms[entry.id][question.id] = outcome;
        });
        state.update();
      }
      score.textContent = progress();
      for (const field of form.querySelectorAll('input, button')) field.disabled = true;
      actions.remove();
      const verdict = outcome === true ? 'Correct.' : outcome === false ? 'Incorrect.' : 'Answer revealed.';
      const feedback = focusable('div', undefined, 'feedback');
      const solution = question.format === 'expansion' ? entry.expansion : entry.abbreviation + ' · ' + entry.expansion;
      feedback.append(node('p', verdict), node('strong', solution));
      if (entry.definition) feedback.append(node('p', entry.definition));
      feedback.append(node('p', question.id.startsWith('compare-') ? question.explanation : entry.purpose));
      if (entry.usage) feedback.append(node('p', entry.usage));
      form.append(feedback, button(index + 1 === queue.length ? 'Finish session' : 'Next acronym', () => { index++; show(true); }));
      feedback.focus();
    }

    body.insertBefore(form, sessionActions);
    if (focus) (input || prompt).focus();
  }

  filter.update(() => start());
  start();
}

function reference(section, filter, plan) {
  const input = node('input');
  input.type = 'search';
  input.id = 'acronym-search';
  const label = node('label', 'Search acronyms, expansions or purposes');
  label.htmlFor = input.id;
  const list = node('div');
  section.append(node('p', 'Study priority reflects how directly each term supports the study plan objectives.'), label, input, list);
  function show() {
    const query = input.value.trim().toLowerCase();
    const entries = filter.entries().filter(entry => [entry.abbreviation, entry.expansion, entry.definition, entry.purpose, entry.usage, plan.topics[entry.topic],
      ...(entry.alternateLabels || []), ...(entry.aliases?.expansion || [])]
      .some(value => value?.toLowerCase().includes(query))).sort((a, b) => a.abbreviation.localeCompare(b.abbreviation));
    list.replaceChildren(status(entries.length + (entries.length === 1 ? ' match' : ' matches')));
    if (entries.length) list.append(reviewTable({
      headers: ['Acronym', 'Expansion', 'Meaning and use', 'Objective', 'Study priority'],
      rows: entries.map(entry => [[entry.abbreviation, ...(entry.alternateLabels || [])].join(' / '), entry.expansion,
        [entry.definition, entry.purpose, entry.usage].filter(Boolean).join(' '),
        entry.objective + ' · ' + plan.topics[entry.topic], entry.tier])
    }));
  }
  input.addEventListener('input', show);
  filter.update(show);
  show();
}

export function renderRecall(kind, { plan, sessions, read, change, update, terms, acronymReference, params }, day, target) {
  const section = day ? panel(recallLinks[kind]) : node('section', undefined, 'panel');
  const entries = kind === 'cards'
    ? plan.days.flatMap(({ number }) => (sessions.get(number)?.cards || []).map(item => ({ ...item, day: number })))
    : terms.filter(entry => kind === 'reference' || entry.tier !== 'Reference only');
  const complete = number => summary(sessions.get(number), read(number), read).complete;
  const collectionDay = sessions.get(day)?.comprehensive ? undefined : day;
  const filter = filters(section, plan, collectionDay, entries, complete, params, kind);
  const state = { read, change, update };
  if (kind === 'cards') flashcards(section, filter, state, target, params);
  else if (kind === 'acronyms') acronyms(section, filter, state, entries,
    [...sessions.values()].flatMap(session => session.comparisons || []).concat(acronymReference?.comparisons || []), params);
  else reference(section, filter, plan);
  return section;
}

export function knowledgeCheck(day, session, { read, change, render }) {
  const state = read(day.number);
  const locked = Boolean(state.lastQuiz) && !state.retry;
  const section = panel('Knowledge check');
  const form = node('form');
  section.append(node('p', 'Choose one answer per question, then check your answers and review the explanations.'));
  if (state.lastQuiz) {
    const result = focusable('p', 'Last attempt: ' + summary(session, state).score + ' of ' + session.quiz.length + ' correct', 'status');
    result.id = 'quiz-score';
    section.append(result);
  }
  for (const [i, question] of session.quiz.entries()) {
    const group = node('fieldset', undefined, 'study-choices');
    group.id = 'answer-' + question.id;
    group.tabIndex = -1;
    const selected = (locked ? state.lastQuiz : state.drafts)[question.id] || '';
    group.append(node('legend', (i + 1) + '. ' + question.prompt), node('p', 'Objective ' + question.objective, 'muted'));
    choices(group, question.id, shuffle([question.answers[0], ...question.distractors]), selected, locked);
    if (locked) {
      const verdict = matches(question, selected) ? 'Correct. ' : 'Correct answer: ' + question.answers[0] + '. ';
      group.append(node('p', verdict + question.explanation, 'feedback'));
    } else group.addEventListener('change', event => {
      change(day.number, progress => { progress.drafts[question.id] = event.target.value; });
    });
    form.append(group);
  }

  if (locked) form.append(button('Retry knowledge check', () => {
    change(day.number, progress => { progress.retry = true; progress.drafts = {}; });
    render('answer-' + session.quiz[0].id);
  }));
  else {
    const submit = node('button', 'Check answers', 'primary');
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      if (!form.reportValidity() || session.quiz.some(question => !data.has(question.id))) return;
      change(day.number, progress => {
        progress.lastQuiz = Object.fromEntries(data);
        progress.retry = false;
      });
      render('quiz-score');
    });
  }
  section.append(form);
  return section;
}
