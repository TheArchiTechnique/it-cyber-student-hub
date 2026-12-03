const exam = require('../../docs/assets/data/practice-tests/network-plus.json');
const production = require('../../docs/assets/data/practice-tests/network-plus-questions.json');
const imagePath = 'assets/images/practice-tests/fixture-link.svg';

const questions = exam.domains.flatMap(domain => {
  const objectives = exam.objectives.filter(objective => objective.domain === domain.id);
  return Array.from({ length: domain.bankTarget }, (_, index) => {
    const objective = objectives[index % objectives.length].id;
    const correct = index % 2 === 0 ? ['a'] : ['b', 'd'];
    return {
      id: `fixture-${domain.id}-${index + 1}`,
      certification: exam.id, examVersion: exam.examVersion, domain: domain.id, objectives: [objective],
      ...(domain.id === '1.0' ? { secondaryObjectives: ['2.1'] } : {}),
      type: correct.length === 1 ? 'single' : 'multiple',
      selectCount: correct.length,
      difficulty: 'applied',
      stem: `Synthetic test record ${domain.id}/${index + 1}`,
      choices: ['a', 'b', 'c', 'd'].map(id => ({ id, text: `Fixture choice ${id}`, explanation: `Fixture rationale ${id}` })),
      correct,
      explanation: 'Synthetic explanation used to verify the feedback interface.',
      exhibits: [
        { type: 'text', title: 'Interface status', text: 'Interface   Status\neth0        UP' },
        { type: 'table', title: 'Interface counters', headers: ['Port', 'Errors'], rows: [['eth0', '0']] },
        { type: 'image', title: 'Link diagram', alt: 'Two switches connected by one link.', path: imagePath },
      ],
      resources: [],
      status: 'validated',
      validation: { checkedOn: '2026-12-03', review: 'Synthetic test data only.', sources: [{ title: 'Objectives', url: exam.source }] },
    };
  });
});

module.exports = { exam, production, bank: { ...production, version: 'test-fixture', questions }, imagePath };
