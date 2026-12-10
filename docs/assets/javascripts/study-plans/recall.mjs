import { shuffle } from '../practice-tests/engine.mjs';

export const acronymModes = {
  expand: 'Acronym to expansion',
  abbreviate: 'Expansion to acronym',
  purpose: 'Purpose recognition',
  compare: 'Acronym differentiation',
  typed: 'Typed recall'
};

export function matchesAcronym(question, value) {
  const normalize = question.format === 'abbreviation'
    ? text => text.normalize('NFKC').toLowerCase().replace(/[.\s‐‑–—-]+/g, '')
    : text => text.normalize('NFKC').toLowerCase().replace(/&/g, ' and ')
      .replace(/[.'’]/g, '').replace(/[,()\s‐‑–—-]+/g, ' ').trim();
  return question.answers.some(answer => normalize(answer) === normalize(value));
}

export function acronymQuestions(entries, comparisons, pool, mode) {
  const questions = entries.flatMap(entry => {
    const { abbreviation, expansion, purpose } = entry;
    const explanation = abbreviation + ' means ' + expansion + '. ' + purpose;
    function question(id, prompt, format, typed = false) {
      const answer = format === 'expansion' ? expansion : abbreviation;
      const related = shuffle(pool.filter(other => other.id !== entry.id))
        .sort((a, b) => Number(b.topic === entry.topic) - Number(a.topic === entry.topic));
      const field = format === 'expansion' ? 'expansion' : 'abbreviation';
      const distractors = [...new Set(related.map(other => other[field]).filter(value => value !== answer))];
      return {
        id, entry, prompt, explanation, format, typed, answer,
        answers: [answer, ...(entry.aliases?.[format] || [])],
        choices: typed ? [] : shuffle([answer, ...distractors.slice(0, 3)])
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
