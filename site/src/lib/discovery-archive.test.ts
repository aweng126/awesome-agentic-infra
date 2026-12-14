import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDiscoveryArchive, pendingDiscoveries } from './discovery-archive';
import { indexDecisions } from './editorial-review';

const item = {url:'https://example.org/release', title:'Release', sources:['feed'], resourceHints:[], referencedBy:[]};
const start = '2026-12-02T00:00:00Z';
const later = '2026-12-03T00:00:00Z';

test('durable queue survives missing sources, elapsed windows, identical retries and new editorial decisions', () => {
  const archive = mergeDiscoveryArchive([], [item], start, new Map());
  assert.equal(JSON.stringify(mergeDiscoveryArchive(archive, [], later, new Map())), JSON.stringify(archive));
  assert.equal(JSON.stringify(mergeDiscoveryArchive(archive, [item], later, new Map())), JSON.stringify(archive));
  assert.equal(pendingDiscoveries(archive, new Map(), new Map()).length, 1);
  const skip = indexDecisions([{url:item.url, fingerprint:archive[0].fingerprint, status:'skip', reason:'Reviewed'}]);
  assert.equal(pendingDiscoveries(archive, new Map(), skip).length, 0);
  const changed = mergeDiscoveryArchive(archive, [{...item, title:'New release'}], later, new Map());
  assert.equal(changed.length, 1);
  assert.equal(changed[0].firstSeenAt, start);
  assert.equal(changed[0].changedAt, later);
  assert.match(pendingDiscoveries(changed, new Map(), skip)[0].status, /变化/);
});

test('current publications apply immediately and a revision to an already published item remains pending until handled', () => {
  const published = new Map([[item.url, '2026-12-03']]);
  const archive = mergeDiscoveryArchive([], [item], start, new Map());
  assert.deepEqual(pendingDiscoveries(archive, published, new Map()), []);
  const revised = mergeDiscoveryArchive(archive, [{...item, title:'Revised'}], later, published);
  const persisted = mergeDiscoveryArchive(revised, [], later, published);
  assert.match(pendingDiscoveries(persisted, published, new Map())[0].status, /变化/);
  const handled = indexDecisions([{url:item.url, fingerprint:persisted[0].fingerprint, status:'skip', reason:'Revision reviewed'}]);
  assert.deepEqual(pendingDiscoveries(persisted, published, handled), []);
});

test('a missing title stays empty in the archive and a supplied title reopens the same link', () => {
  const blank = { ...item, title: '', date: start, dateKind: 'published' as const };
  const archive = mergeDiscoveryArchive([], [blank], start, new Map());
  assert.equal(archive[0].title, '');
  const reviewed = indexDecisions([{ url: item.url, fingerprint: archive[0].fingerprint, status: 'skip', reason: 'Checked the original' }]);
  assert.equal(pendingDiscoveries(archive, new Map(), reviewed).length, 0);
  const revised = mergeDiscoveryArchive(archive, [{ ...blank, title: 'Official title' }], later, new Map());
  assert.equal(revised.length, 1);
  assert.equal(revised[0].firstSeenAt, start);
  assert.equal(revised[0].title, 'Official title');
  assert.match(pendingDiscoveries(revised, new Map(), reviewed)[0].status, /元数据有变化/);
});
