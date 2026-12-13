import { link, node, panel } from './ui.mjs';
import { matches, summary } from './progress.mjs';
import { acronymStatus } from './recall.mjs';
import { reviewTable } from './recall-ui.mjs';

export function comprehensiveProgress(plan, sessions, read, terms) {
  const domains = new Map(plan.domains.map(({ id }) => [id, {
    reviewed: 0, unreviewed: 0, difficult: 0, acronymPracticed: 0, acronymUnpracticed: 0,
    acronymMissed: 0, acronymMastered: 0, quizAttempted: 0, quizMissed: 0, objectives: new Set()
  }]));
  const progressFor = id => domains.get(plan.objectives[id].domain);
  const incomplete = [];
  const quizzes = [];

  for (const day of plan.days) {
    const session = sessions.get(day.number);
    if (!session) continue;
    const state = read(day.number);
    const progress = summary(session, state, read);
    if (!session.comprehensive && !progress.complete) incomplete.push(day);
    for (const id of progress.flags) progressFor(id)?.objectives.add(id);

    for (const card of session.cards) {
      const domain = progressFor(card.objective);
      if (state.cards[card.id]) domain.reviewed++;
      else domain.unreviewed++;
      if (state.cards[card.id] === 'review') domain.difficult++;
    }

    if (!state.lastQuiz) continue;
    for (const question of session.quiz) {
      const domain = progressFor(question.objective);
      domain.quizAttempted++;
      if (!matches(question, state.lastQuiz[question.id] || '')) domain.quizMissed++;
    }
    if (progress.score < session.quiz.length) quizzes.push({ day, score: progress.score, total: session.quiz.length });
  }

  for (const term of terms.filter(entry => entry.tier === 'Core')) {
    const status = acronymStatus(read(term.day).acronyms?.[term.id]);
    const domain = progressFor(term.objective);
    if (status !== 'unreviewed') domain.acronymPracticed++;
    else domain.acronymUnpracticed++;
    if (status === 'mastered') domain.acronymMastered++;
    if (['missed', 'revealed'].includes(status)) {
      domain.acronymMissed++;
      domain.objectives.add(term.objective);
    }
  }

  return { domains, incomplete, quizzes };
}

function practiceLink(label, kind, domain, set) {
  const params = new URLSearchParams({ domain });
  if (set) params.set('set', set);
  return link(label, '#practice/' + kind + '?' + params.toString());
}

function reviewPriorities({ plan, sessions, read, terms, route, reading }) {
  const section = panel('Review priorities');
  const { domains, incomplete, quizzes } = comprehensiveProgress(plan, sessions, read, terms);
  section.append(node('p', 'Saved misses and cards marked for review indicate where to revisit material. Unreviewed material shows where more practice is needed.'));

  const dayList = node('ul', undefined, 'topic-list');
  for (const day of incomplete) {
    const item = node('li');
    item.append(link('Day ' + day.number + ' · ' + day.title, route(day.number)));
    dayList.append(item);
  }
  if (incomplete.length) {
    const details = node('details');
    details.append(node('summary', 'Incomplete study days · ' + incomplete.length), dayList);
    section.append(details);
  } else section.append(node('p', 'Days 1–13 are complete.'));

  if (quizzes.length) {
    const details = node('details');
    const list = node('ul', undefined, 'topic-list');
    for (const { day, score, total } of quizzes) {
      const item = node('li');
      item.append(link('Day ' + day.number + ' knowledge check · ' + score + ' of ' + total + ' correct', route(day.number, 'quiz')));
      list.append(item);
    }
    details.append(node('summary', 'Knowledge checks to revisit · ' + quizzes.length), list);
    section.append(details);
  }

  for (const { id, name } of plan.domains) {
    const stats = domains.get(id);
    const observed = stats.reviewed + stats.acronymPracticed + stats.quizAttempted;
    const status = stats.objectives.size ? 'Revisit flagged topics' : observed ? 'Practice recorded' : 'Insufficient practice data';
    const details = node('details');
    details.append(node('summary', name + ' · ' + status),
      node('p', stats.unreviewed + ' unreviewed flashcards · ' + stats.difficult + ' cards marked for review · ' +
        stats.acronymUnpracticed + ' unreviewed core acronyms · ' + stats.acronymMissed + ' missed or revealed · ' +
        stats.acronymMastered + ' independently recalled · ' +
        stats.quizMissed + ' missed out of ' + stats.quizAttempted + ' submitted knowledge-check questions'));
    const links = node('div', undefined, 'study-nav');
    if (stats.unreviewed) links.append(practiceLink('Unreviewed flashcards', 'cards', id, 'unreviewed'));
    if (stats.difficult) links.append(practiceLink('Cards marked for review', 'cards', id, 'review'));
    if (stats.acronymMissed) links.append(practiceLink('Missed or revealed core acronyms', 'acronyms', id, 'missed'));
    if (stats.acronymUnpracticed) links.append(practiceLink('Unreviewed core acronyms', 'acronyms', id, 'unpracticed'));
    details.append(links);
    if (stats.objectives.size) {
      const list = node('ul', undefined, 'topic-list');
      for (const objective of [...stats.objectives].sort()) {
        const item = node('li');
        item.append(reading(objective));
        list.append(item);
      }
      details.append(list);
    }
    section.append(details);
  }
  return section;
}

function domainReview(currentDay, session, { plan, route, reading }) {
  const section = panel('Review by exam domain');
  for (const item of session.review) {
    const { domain } = plan.objectives[item.objective];
    const { name, weight } = plan.domains.find(entry => entry.id === domain);
    const details = node('details');
    details.append(node('summary', name + ' · ' + weight + '%'), node('p', item.text), reviewTable(item.table));
    const practice = node('div', undefined, 'study-nav');
    practice.append(practiceLink('Flashcards in this domain', 'cards', domain),
      practiceLink('Core acronyms in this domain', 'acronyms', domain));
    details.append(practice);
    const resources = node('details');
    const studyDays = node('div', undefined, 'study-nav');
    const objectives = node('ul', undefined, 'topic-list');
    for (const objective of Object.values(plan.objectives).filter(entry => entry.domain === domain)) {
      const line = node('li');
      line.append(reading(objective.id));
      objectives.append(line);
    }
    for (const day of plan.days.filter(day => day.session && day.number !== currentDay.number &&
      day.objectives.some(id => plan.objectives[id].domain === domain))) {
      studyDays.append(link('Day ' + day.number + ' · ' + day.title, route(day.number)));
    }
    resources.append(node('summary', 'Study days and Objective Breakdown'), studyDays, objectives);
    details.append(resources);
    section.append(details);
  }
  return section;
}

export function renderComprehensive(day, session, context) {
  const checks = panel('Final study checklist');
  checks.append(node('p', 'Complete this checklist and submit the cumulative knowledge check to finish Day 14.'));
  for (const [id, text] of session.comprehensive.checklist) {
    const label = node('label', undefined, 'check');
    const input = node('input');
    input.type = 'checkbox';
    input.checked = context.read(day.number).responses[id] === true;
    input.addEventListener('change', () => {
      context.change(day.number, state => { state.responses[id] = input.checked; });
      context.update();
    });
    label.append(input, node('span', text));
    checks.append(label);
  }
  return [reviewPriorities(context), domainReview(day, session, context), checks];
}
