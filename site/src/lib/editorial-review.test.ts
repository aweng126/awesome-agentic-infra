import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyCandidate, indexDecisions } from './editorial-review';
import { collectCandidates, parseUpdateFeed, type Candidate, type FeedSource } from './update-discovery';

test('the same window preserves decisions and flags revisions at the same URL', () => {
  const url = 'https://example.org/releases/tag/v1.2.0-rc1';
  const item: Candidate = {title:'v1.2.0-rc1', url, sources:['release-feed'], resourceHints:['sample'], referencedBy:[]};
  const first = classifyCandidate(item, {}, new Map());
  assert.equal(first.channel, '预发布版本');
  assert.equal(first.status, '新增');
  const seen = {[url]: first.fingerprint};
  assert.equal(classifyCandidate(item, seen, new Map()).status, '待审阅');
  const decisions = indexDecisions([{url, fingerprint:first.fingerprint, status:'skip', reason:'Reviewed preview'}]);
  assert.equal(classifyCandidate(item, seen, decisions).status, '已略过');
  const changed = {...item, updatedAt:'2026-12-03T01:00:00Z'};
  assert.match(classifyCandidate(changed, seen, decisions).status, /变化/);
  assert.equal(classifyCandidate({...item, publishedEdition:'2026-12-03'}, seen, decisions).status, '已收录');
});

test('recent Atom revisions surface older publications without replacing the source date', () => {
  const source: FeedSource = {id:'sample', name:'Example',sourceUrl:'https://example.org/',feedUrl:'https://example.org/feed',entryPathPrefix:'/',resourceSlugs:[]};
  const parsed = parseUpdateFeed('<feed><entry><title>Revision</title><link href="https://example.org/entry"/><published>2026-08-01T00:00:00Z</published><updated>2026-12-02T00:00:00Z</updated></entry></feed>',source);
  const [item] = collectCandidates([{...parsed, source, state:'ok'}], [], '2026-12-03T00:00:00Z', 14, 'online').candidates;
  assert.equal(item.date?.slice(0,10),'2026-08-01');
  assert.equal(item.updatedAt?.slice(0,10),'2026-12-02');
});
