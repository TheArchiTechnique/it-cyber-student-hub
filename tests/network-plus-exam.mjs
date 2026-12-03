import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../docs/assets/javascripts/practice-tests/engine.mjs';
import { certifications } from '../docs/assets/javascripts/practice-tests/registry.mjs';
import fixture from './fixtures/network-plus-exam.cjs';

const { exam, production, bank, imagePath } = fixture;
const readCore = name => JSON.parse(fs.readFileSync(new URL(`../docs/assets/data/practice-tests/${name}.json`, import.meta.url)));
const today = Date.parse('2026-12-03T12:00:00Z');
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const config = E.certificationConfig(exam);
const start = (seed, source = bank) => E.createSession(exam, source, config, seeded(seed), today);
const assetExists = path => fs.statSync(new URL(`../docs/${path}`, import.meta.url), { throwIfNoEntry: false })?.isFile() ?? false;

assert.equal(exam.examVersion, 'N10-009');
assert.equal(exam.examGeneration, 'V9');
assert.equal(exam.objectivesVersion, '6.0');
assert.equal(exam.questionBankTarget, 120);
assert.deepEqual(exam.domains.map(d => d.weight), [23, 20, 19, 14, 24]);
assert.deepEqual(exam.domains.map(d => d.bankTarget), [27, 24, 23, 17, 29]);
assert.deepEqual(E.allocateDomains(exam.domains, exam.questionBankTarget).map(d => d.count), [27, 24, 23, 17, 29]);
const quotas = [21, 18, 17, 12, 22];
assert.deepEqual(E.allocateDomains(exam.domains, config.count).map(d => d.count), quotas);
assert.equal(config.count, 90);
assert.equal(exam.certificationMode.maximumQuestions, 90);
assert.equal(config.durationMinutes, 90);
assert.deepEqual([exam.officialScoring.minimum, exam.officialScoring.maximum, exam.officialScoring.passing], [100, 900, 720]);
assert.deepEqual(exam.objectives.map(o => o.id), [8, 4, 5, 3, 5].flatMap((count, domain) =>
  Array.from({ length: count }, (_, objective) => `${domain + 1}.${objective + 1}`)));
for (const objective of exam.objectives) assert.equal(objective.domain, `${objective.id.split('.')[0]}.0`);

const registry = certifications.find(item => item.id === exam.id);
assert.deepEqual([registry.published, registry.metadata, registry.bank], [false, 'network-plus.json', 'network-plus-questions.json']);
assert.equal(production.certification, exam.id);
assert.equal(production.examVersion, exam.examVersion);
assert.ok(production.version);
assert.ok(production.questions.every(q => !q.id.startsWith('fixture-')));
assert.deepEqual(E.validateBank(exam, production, { assetExists }), []);
const empty = { ...production, questions: [] };
assert.deepEqual(E.validateBank(exam, empty), ['Empty or unversioned bank']);
assert.throws(() => start(1, empty), /must pass validation/);

const objectiveCounts = {
  '1.1': 3, '1.2': 3, '1.3': 3, '1.4': 5, '1.5': 3, '1.6': 3, '1.7': 4, '1.8': 3,
  '2.1': 7, '2.2': 7, '2.3': 7, '2.4': 3,
  '3.1': 4, '3.2': 5, '3.3': 4, '3.4': 7, '3.5': 3,
  '4.1': 6, '4.2': 5, '4.3': 6,
  '5.1': 4, '5.2': 6, '5.3': 7, '5.4': 6, '5.5': 6,
};
const domainIds = exam.domains.map(domain => domain.id);
assert.deepEqual(production.questions.map(q => q.id), Array.from({ length: 120 }, (_, i) => `net-${String(i + 1).padStart(3, '0')}`));
for (const [id, count] of Object.entries(objectiveCounts)) {
  assert.equal(production.questions.filter(q => q.objectives[0] === id).length, count, `Primary objective ${id}`);
}
assert.deepEqual(domainIds.map(domain => production.questions.filter(q => q.domain === domain).length), [27, 24, 23, 17, 29]);
assert.equal(new Set(production.questions.map(q => q.stem.toLowerCase().trim())).size, production.questions.length);
for (const { questions, format, difficulty, exhibits } of [
  { questions: production.questions.slice(0, 51), format: [43, 8], difficulty: [10, 30, 11], exhibits: 15 },
  { questions: production.questions.slice(51, 91), format: [34, 6], difficulty: [8, 24, 8], exhibits: 12 },
  { questions: production.questions.slice(91), format: [25, 4], difficulty: [3, 17, 9], exhibits: 18 },
]) {
  assert.deepEqual(['single', 'multiple'].map(type => questions.filter(q => q.type === type).length), format);
  assert.deepEqual(['foundation', 'applied', 'analysis'].map(level => questions.filter(q => q.difficulty === level).length), difficulty);
  assert.equal(questions.filter(q => q.exhibits?.length).length, exhibits);
  for (const q of questions) {
    assert.equal(q.choices.length, q.type === 'multiple' ? 5 : 4, q.id);
    if (q.type === 'multiple') assert.match(q.stem, /\(Select two\.\)$/);
    assert.ok(q.validation.sources.length >= 2, q.id);
  }
}

const partial = { ...production, questions: production.questions.filter(q => q.domain !== '5.0') };
const shortage = /Network Troubleshooting requires 22 validated MCQs; only 0 are available/;
assert.equal(partial.questions.length, 91, 'A partial bank can exceed the timed exam length');
assert.match(E.certificationAvailability(exam, partial).reason, shortage);
assert.throws(() => start(1, partial), shortage);
const practiceConfig = {
  ...config, mode: 'practice', count: production.questions.length, domains: domainIds,
  objectives: Object.keys(objectiveCounts),
};
const practice = E.createSession(exam, production, practiceConfig, seeded(16), today);
assert.ok(production.questions.some(q => practice.choiceOrder[q.id].join() !== q.choices.map(c => c.id).join()), 'Choices have been shuffled');
for (const q of production.questions) {
  const keys = practice.choiceOrder[q.id].filter(id => q.correct.includes(id));
  assert.equal(E.answer(practice, production, q.id, keys, today + 1000), true, q.id);
}
E.submit(practice, today + 1000);
assert.equal(E.grade(practice, exam, production).percentage, 100);

assert.equal(E.certificationAvailability(exam, production).available, true);
const productionById = new Map(production.questions.map(q => [q.id, q]));
const productionSubsets = new Set();
for (let seed = 1; seed <= 32; seed++) {
  const session = start(seed, production);
  assert.equal(session.questionIds.length, 90);
  assert.equal(new Set(session.questionIds).size, 90);
  const selected = session.questionIds.map(id => productionById.get(id));
  assert.deepEqual(domainIds.map(domain => selected.filter(q => q.domain === domain).length), quotas);
  assert.equal(new Set(selected.map(q => q.objectives[0])).size, 25);
  assert.ok(selected.some(q => session.choiceOrder[q.id].join() !== q.choices.map(c => c.id).join()));
  productionSubsets.add([...session.questionIds].sort().join(','));
  for (const q of selected) {
    assert.deepEqual([...session.choiceOrder[q.id]].sort(), q.choices.map(c => c.id).sort());
    const keys = session.choiceOrder[q.id].filter(id => q.correct.includes(id));
    assert.equal(E.answer(session, production, q.id, keys, today + 1000), true, q.id);
  }
  assert.equal(E.grade(session, exam, production), null);
  assert.ok(E.submit(session, today + 2000));
  const result = E.grade(session, exam, production);
  assert.equal(result.percentage, 100);
  assert.deepEqual(result.domains.map(domain => domain.correct), quotas);
}
assert.equal(productionSubsets.size, 32, 'The production draws differ even after ignoring order');
console.log('PASS full 120-question Practice Mode and 32 distinct production Certification draws with fixed quotas, objective coverage, shuffled choices, and exact scoring.');
assert.deepEqual(E.validateBank(exam, bank, { assetExists: path => path === imagePath }), []);
assert.match(E.validateBank(exam, { ...bank, questions: [bank.questions[0]] }, { assetExists })[0], /Invalid or missing exhibit/);
assert.equal(E.certificationAvailability(exam, bank).available, true);

const subsets = new Set();
for (let seed = 1; seed <= 40; seed++) {
  const session = start(seed);
  const selected = session.questionIds.map(id => bank.questions.find(q => q.id === id));
  assert.equal(new Set(session.questionIds).size, 90);
  subsets.add([...session.questionIds].sort().join(','));
  assert.deepEqual(exam.domains.map(d => selected.filter(q => q.domain === d.id).length), quotas);
  for (const d of exam.domains) {
    const coverage = exam.objectives.filter(o => o.domain === d.id).map(o => selected.filter(q => q.objectives[0] === o.id).length);
    assert.ok(Math.min(...coverage) > 0);
    assert.ok(Math.max(...coverage) - Math.min(...coverage) <= 1);
  }
  for (const q of selected) {
    assert.deepEqual([...session.choiceOrder[q.id]].sort(), q.choices.map(c => c.id).sort());
    assert.equal(E.answer(session, bank, q.id, q.correct, today + 1000), true);
    assert.deepEqual(E.feedbackPolicy(session, q.id), { answers: false, explanations: false });
  }
  assert.equal(E.grade(session, exam, bank), null);
  assert.ok(E.submit(session, today + 2000));
  assert.equal(E.grade(session, exam, bank).percentage, 100);
}
assert.equal(subsets.size, 40);

const short = { ...bank, questions: [...bank.questions.filter(q => q.domain === '1.0').slice(0, 20), ...bank.questions.filter(q => q.domain !== '1.0')] };
assert.match(E.certificationAvailability(exam, short).reason, /Networking Concepts requires 21 validated MCQs; only 20/);
assert.throws(() => start(1, short), /requires 21/);
const gap = { ...bank, questions: bank.questions.filter(q => q.objectives[0] !== '1.1') };
assert.match(E.certificationAvailability(exam, gap).reason, /coverage for every objective/);
const expanded = { ...bank, questions: [...bank.questions, { ...bank.questions[0], id: 'fixture-extra' }] };
assert.equal(start(1, expanded).questionIds.length, 90);

for (const [mutate, expected] of [
  [b => b.questions.push(structuredClone(b.questions[0])), /Duplicate\/missing question ID/],
  [b => { b.questions[0].certification = 'a-plus-core-2'; }, /Exam mismatch/],
  [b => { b.questions[0].domain = '8.0'; }, /Invalid domain/],
  [b => { b.questions[0].objectives = ['2.2']; }, /Invalid objectives/],
  [b => { b.questions[0].objectives = ['1.1', '1.2']; }, /Expected one primary objective/],
  [b => { b.questions[0].secondaryObjectives = ['5.6']; }, /Invalid secondary objectives/],
  [b => { b.questions[0].correct = ['missing']; }, /Invalid correct IDs/],
  [b => { delete b.questions[0].correct; }, /Invalid correct IDs/],
  [b => { b.questions[0].choices[1].id = 'a'; }, /Invalid choices/],
  [b => { delete b.questions[0].selectCount; }, /Invalid selection count/],
  [b => { b.questions[1].selectCount = 1; }, /Invalid selection count/],
  [b => { b.questions[0].type = 'pbq'; }, /Invalid content\/type/],
  [b => { b.questions[0].stem = ''; }, /Invalid content\/type/],
  [b => { delete b.questions[0].explanation; }, /Invalid content\/type/],
  [b => { b.questions[0].choices[1].explanation = ''; }, /Invalid choices\/rationales/],
  [b => { b.questions[0].exhibits[0].text = ''; }, /Invalid or missing exhibit/],
  [b => { b.questions[0].exhibits[1].rows = [['only one cell']]; }, /Invalid or missing exhibit/],
  [b => { b.questions[0].exhibits[2].path = '../topology.svg'; }, /Invalid or missing exhibit/],
  [b => { b.questions[0].exhibits[2].alt = ''; }, /Invalid or missing exhibit/],
]) {
  const invalid = structuredClone(bank);
  mutate(invalid);
  assert.ok(E.validateBank(exam, invalid).some(error => expected.test(error)), String(expected));
}

const session = start(3);
const single = bank.questions.find(q => q.type === 'single' && session.questionIds.includes(q.id));
const multiple = bank.questions.find(q => q.type === 'multiple' && session.questionIds.includes(q.id));
assert.equal(E.answer(session, bank, single.id, single.correct, today + 1000), true);
assert.equal(E.answer(session, bank, multiple.id, [...multiple.correct, 'a'], today + 1000), false);
assert.equal(E.answer(session, bank, multiple.id, [multiple.correct[0]], today + 1000), true);
assert.equal(E.toggleFlag(session, multiple.id, today + 1000), true);
session.tools.whiteboard.text = 'Network+ fixture notes';
assert.equal(E.expireSession(session, today + 90 * 60000 - 1), false);

const core = readCore('a-plus-core-2'), coreBank = readCore('a-plus-core-2-questions');
const legacy = E.createSession(core, coreBank, { ...E.certificationConfig(core), mode: 'practice' }, seeded(4), today);
legacy.version = 1;
delete legacy.startedAt;
delete legacy.deadline;
delete legacy.submissionReason;
legacy.tools.whiteboard.text = 'Core 2 notes';
const state = new Map();
const storage = { getItem: key => state.get(key) ?? null, setItem: (key, value) => state.set(key, value), removeItem: key => state.delete(key) };
storage.setItem(E.STORAGE_KEY, JSON.stringify(legacy));
assert.equal(E.saveSession(storage, session), true);
assert.equal(E.saveSession(storage, session, core), false);
assert.deepEqual(E.loadSession(storage, exam, bank, today + 1000).session, session);
assert.equal(E.loadSession(storage, core, coreBank).session.tools.whiteboard.text, 'Core 2 notes');
const expired = E.loadSession(storage, exam, bank, session.deadline).session;
assert.equal(expired.submissionReason, 'expired');
assert.equal(expired.submittedAt, session.deadline);
assert.equal(E.answer(expired, bank, multiple.id, multiple.correct, session.deadline), false);
assert.deepEqual(E.grade(expired, exam, bank).domains.map(d => d.total), quotas);
const { correct, incorrect, unanswered } = E.grade(expired, exam, bank);
assert.deepEqual([correct, incorrect, unanswered], [1, 1, 88]);
assert.deepEqual(E.feedbackPolicy(expired, multiple.id), { answers: true, explanations: true });
assert.equal(E.saveSession(storage, null, exam), true);
assert.equal(E.loadSession(storage, exam, bank, today).session, null);
assert.deepEqual(JSON.parse(storage.getItem(E.STORAGE_KEY)), legacy);
console.log('PASS Network+ metadata, bank and exhibit validation, weighted selection, objective balance, shortages, scoring, expiry, and Core 2 storage isolation.');
