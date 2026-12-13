import { shuffle } from '../practice-tests/engine.mjs';

export const acronymModes = {
  expand: 'Acronym to expansion',
  abbreviate: 'Expansion to acronym',
  purpose: 'Purpose recognition',
  compare: 'Acronym differentiation',
  typed: 'Typed recall'
};

function normalizer(format) {
  return format === 'abbreviation'
    ? text => text.normalize('NFKC').toLowerCase().replace(/[.\s‐‑–—-]+/g, '')
    : text => text.normalize('NFKC').toLowerCase().replace(/&/g, ' and ')
      .replace(/[.'’]/g, '').replace(/[,()\s‐‑–—-]+/g, ' ').trim();
}

export function matchesAcronym(question, value) {
  const normalize = normalizer(question.format);
  return question.answers.some(answer => normalize(answer) === normalize(value));
}

export function acronymEntries(plan, sessions, reference) {
  const entries = plan.days.flatMap(({ number }) =>
    (sessions.get(number)?.acronyms || []).map(item => ({ ...item, day: number })));
  if (!reference) return entries;

  const labels = new Map();
  for (const [abbreviation, ids] of Object.entries(reference.official)) {
    for (const id of ids) labels.set(id, [...(labels.get(id) || []), abbreviation]);
  }
  const annex = reference.entries.map(entry => ({
    ...entry, day: 'reference', clue: 'Which acronym matches this purpose? ' + entry.purpose
  }));
  const normalize = normalizer('abbreviation');
  return [...entries, ...annex].map(entry => {
    const published = labels.get(entry.id) || [];
    const alternateLabels = published.filter(label => normalize(label) !== normalize(entry.abbreviation));
    const origin = published.length ? 'Published acronym list' : reference.objectiveTerms.includes(entry.id) ? 'Objective terminology' : 'Supplemental';
    return {
      ...entry,
      context: entry.context || reference.contexts[entry.id],
      origin,
      alternateLabels,
      aliases: {
        expansion: [...(entry.aliases?.expansion || []), ...(reference.expansionAliases?.[entry.id] || [])],
        abbreviation: [...(entry.aliases?.abbreviation || []), ...alternateLabels]
      }
    };
  });
}

export function acronymQuestions(entries, comparisons, pool, mode) {
  const questions = entries.flatMap(entry => {
    const { abbreviation, expansion, purpose } = entry;
    const explanation = abbreviation + ' means ' + expansion + '. ' + purpose;
    function question(id, prompt, format, typed = false) {
      const answer = format === 'expansion' ? expansion : abbreviation;
      const answers = [answer, ...(entry.aliases?.[format] || [])];
      const choices = typed ? [] : multipleChoice(entry, pool, format, answers);
      return {
        id, entry, prompt, explanation, format, typed, answer, answers, choices
      };
    }
    const expansionPrompt = 'What does ' + abbreviation + (entry.context ? ' mean ' + entry.context + '?' : ' stand for?');
    const abbreviationPrompt = 'Which acronym stands for ' + expansion + '?';
    const result = [];
    if (mode === 'expand' || mode === 'all') result.push(question('expand', expansionPrompt, 'expansion'));
    if (mode === 'abbreviate' || mode === 'all') result.push(question('abbreviate', abbreviationPrompt, 'abbreviation'));
    if (mode === 'purpose' || mode === 'all') result.push(question('purpose', entry.clue, 'abbreviation'));
    if (mode === 'typed' || mode === 'all') {
      result.push(question('typed-expansion', expansionPrompt, 'expansion', true),
        question('typed-abbreviation', abbreviationPrompt, 'abbreviation', true));
    }
    return result;
  });
  if (mode === 'compare' || mode === 'all') {
    for (const comparison of comparisons) {
      const entry = entries.find(item => item.id === comparison.answer);
      if (!entry) continue;
      questions.push({
        id: 'compare-' + comparison.id, entry, prompt: comparison.prompt,
        answer: entry.abbreviation, explanation: comparison.explanation,
        choices: shuffle(comparison.options.map(id => pool.find(other => other.id === id).abbreviation))
      });
    }
  }
  return shuffle(questions);
}

function multipleChoice(entry, pool, format, answers) {
  const normalize = normalizer(format);
  const used = new Set(answers.map(normalize));
  const related = shuffle(pool).sort((a, b) => Number(b.topic === entry.topic) - Number(a.topic === entry.topic));
  const choices = [answers[0]];
  for (const candidate of related) {
    const value = format === 'expansion' ? candidate.expansion : candidate.abbreviation;
    const key = normalize(value);
    if (used.has(key)) continue;
    used.add(key);
    choices.push(value);
    if (choices.length === 4) break;
  }
  return shuffle(choices);
}
