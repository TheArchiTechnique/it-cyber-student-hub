import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPBQ, launchURL, loadCatalog, selectPBQs } from '../docs/assets/javascripts/pbq-catalog.mjs';

const catalog = JSON.parse(await readFile(new URL('../docs/assets/data/pbqs.json', import.meta.url)));
const original = JSON.stringify(catalog);
assert.deepEqual(selectPBQs(catalog, { certification: 'a-plus-core-2', subject: 'security', topic: 'email-security', keyword: 'phishing' }).map(a => a.id), ['phishing-email-investigation']);
const all = selectPBQs(catalog);
assert.equal(new Set(all.map(a => a.id)).size, all.length);
const network = selectPBQs(catalog, { certification: 'network-plus', relevance: 'foundational' });
assert.ok(network.length > 1);
for (const activity of network) {
  assert.strictEqual(getPBQ(catalog, activity.id), activity);
  assert.ok(selectPBQs(catalog, { certification: activity.primaryCertification }).includes(activity));
}
const intersection = selectPBQs(catalog, { certification: 'network-plus', subject: 'networking', topic: 'ip-addressing' });
assert.ok(intersection.length);
assert.ok(intersection.every(a => a.topics.includes('ip-addressing')));
assert.equal(selectPBQs(catalog, { subject: 'hardware', topic: 'ip-addressing' }).length, 0);
for (const field of ['certification', 'subject', 'topic', 'relevance']) {
  assert.deepEqual(selectPBQs(catalog, { [field]: 'unknown' }), []);
}
assert.equal(getPBQ(catalog, 'unknown'), undefined);
const fixture = structuredClone(catalog);
fixture.activities[0].status = 'draft';
fixture.activities[1].status = 'archived';
assert.equal(selectPBQs(fixture).length, all.length - 2);
assert.equal(selectPBQs(fixture, { status: 'draft' }).length, 1);
assert.equal(selectPBQs(fixture, { status: null }).length, all.length);
// Relevance must match the requested certification, not a different association.
const directNetwork = ['network-plus-physical-cabling-installation', 'network-plus-device-placement-configuration', 'network-plus-vlsm-merger-address-allocation'];
assert.deepEqual(selectPBQs(catalog, { certification: 'network-plus', relevance: 'direct' }).map(a => a.id), directNetwork);
assert.ok(network.every(a => !directNetwork.includes(a.id)), 'Direct practice does not leak into foundational results');
// Search uses titles/descriptions, trims edges, and intersects every other filter.
assert.deepEqual(selectPBQs(catalog, { keyword: '   ' }), all);
assert.deepEqual(selectPBQs(catalog, { keyword: '  mOtHeRbOaRd AsSeMbLy  ' }).map(a => a.id), ['motherboard-assembly']);
assert.deepEqual(selectPBQs(catalog, { keyword: 'simulated command prompts' }).map(a => a.id), ['ip-configuration-troubleshooting']);
assert.deepEqual(selectPBQs(catalog, {
  keyword: ' SIMULATED COMMAND PROMPTS ', certification: 'network-plus',
  subject: 'networking', topic: 'ip-addressing', relevance: 'foundational'
}).map(a => a.id), ['ip-configuration-troubleshooting']);
assert.deepEqual(selectPBQs(catalog, { keyword: 'motherboard', certification: 'network-plus' }), []);
assert.deepEqual(selectPBQs(fixture, { keyword: fixture.activities[0].title }), []);
assert.deepEqual(selectPBQs(fixture, { keyword: fixture.activities[1].title }), []);
assert.deepEqual(selectPBQs(catalog, { keyword: '<img src=x onerror=alert(1)>' }), []);
for (const base of ['https://example.test/', 'https://example.test/it-cyber-student-hub/']) {
  assert.equal(launchURL(network[0], base), base + network[0].launchPath);
}
assert.throws(() => launchURL(network[0], 'https://example.test/project'), /end with a slash/);
assert.equal(JSON.stringify(catalog), original, 'Queries do not mutate the catalog');
// Stub only the network boundary; verify default asset URL and visible failure behavior.
const fetchOriginal = globalThis.fetch;
try {
  globalThis.fetch = async url => {
    assert.ok(String(url).endsWith('/docs/assets/data/pbqs.json'));
    return { ok: true, json: async () => catalog };
  };
  assert.strictEqual(await loadCatalog(), catalog);
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  await assert.rejects(loadCatalog(), /404/);
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ schemaVersion: 2 }) });
  await assert.rejects(loadCatalog(), /Unsupported/);
  globalThis.fetch = async () => { throw new Error('Offline'); };
  await assert.rejects(loadCatalog(), /Offline/);
  const controller = new AbortController();
  globalThis.fetch = async (url, options) => {
    assert.strictEqual(options.signal, controller.signal);
    return { ok: true, json: async () => catalog };
  };
  assert.strictEqual(await loadCatalog(undefined, { signal: controller.signal }), catalog);
} finally {
  globalThis.fetch = fetchOriginal;
}
console.log('PASS: catalog filters, association relevance, canonical identity, status, subpath URLs, and loading errors.');
