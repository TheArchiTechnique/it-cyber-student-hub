import { shuffle } from '../practice-tests/engine.mjs';

export const acronymModes = {
  typed: 'Type the expansion',
  reverse: 'Type the acronym (optional)',
  purpose: 'Purpose recognition (optional)',
  compare: 'Acronym comparisons (optional)'
};

function normalizer(format) {
  return format === 'abbreviation'
    ? text => text.normalize('NFKC').toLowerCase().replace(/[.\s‐‑–—-]+/g, '')
    : text => text.normalize('NFKC').toLowerCase().replace(/&/g, ' and ')
      .replace(/[’']/g, '').replace(/[.,;:!?()/\s‐‑–—-]+/g, ' ').trim();
}

export function matchesAcronym(question, value) {
  const normalize = normalizer(question.format);
  return question.answers.some(answer => normalize(answer) === normalize(value));
}

export function acronymStatus(attempts) {
  const expansion = attempts?.['typed-expansion'];
  if (expansion === true) return 'mastered';
  if (expansion === 'revealed') return 'revealed';
  if (expansion === false || attempts?.expand === false) return 'missed';
  // This was the default expansion exercise before typed recall became the default.
  return attempts?.expand === true ? 'reviewed' : 'unreviewed';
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
  const coreDays = new Map(Object.entries(reference.core).flatMap(([day, ids]) => ids.map(id => [id, Number(day)])));
  const supporting = new Set(reference.supporting);
  const normalize = normalizer('abbreviation');
  return [...entries, ...annex].map(entry => {
    const published = labels.get(entry.id) || [];
    const alternateLabels = published.filter(label => normalize(label) !== normalize(entry.abbreviation));
    const origin = published.length ? 'Published acronym list' : reference.objectiveTerms.includes(entry.id) ? 'Objective terminology' : 'Supplemental';
    return {
      ...entry,
      studyDay: coreDays.get(entry.id) ?? entry.day,
      tier: coreDays.has(entry.id) ? 'Core' : supporting.has(entry.id) ? 'Supporting' : 'Reference only',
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
    const { abbreviation, expansion } = entry;
    function question(id, prompt, format, typed = false) {
      const answer = format === 'expansion' ? expansion : abbreviation;
      const answers = [answer, ...(entry.aliases?.[format] || [])];
      const choices = typed ? [] : multipleChoice(entry, pool, format, answers);
      return {
        id, entry, prompt, format, typed, answer, answers, choices
      };
    }
    const expansionPrompt = entry.cue ? abbreviation + ' · ' + entry.cue : abbreviation;
    const abbreviationPrompt = 'Which acronym stands for ' + expansion + '?';
    const result = [];
    if (mode === 'typed') result.push(question('typed-expansion', expansionPrompt, 'expansion', true));
    if (mode === 'reverse') result.push(question('typed-abbreviation', abbreviationPrompt, 'abbreviation', true));
    if (mode === 'purpose') result.push(question('purpose', entry.clue, 'abbreviation'));
    return result;
  });
  if (mode === 'compare') {
    for (const comparison of comparisons) {
      const entry = entries.find(item => item.id === comparison.answer);
      if (!entry) continue;
      const options = comparison.options.map(id => pool.find(item => item.id === id)?.abbreviation).filter(Boolean);
      if (options.length < 3) continue;
      questions.push({
        id: 'compare-' + comparison.id, entry, prompt: comparison.prompt,
        answer: entry.abbreviation, explanation: comparison.explanation,
        choices: shuffle(options)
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
