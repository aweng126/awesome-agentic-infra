import assert from 'node:assert/strict';
import test from 'node:test';
import { getResources, getSources } from './content';
import config from '../../update-feeds.json';
import { canonicalUpdateUrl, collectCandidates, parseUpdateFeed, renderDiscoveryMarkdown, summarizeDiscovery, validateFeedConfigs, type FeedSource, type FeedResult } from './update-discovery';

const source: FeedSource = {
  id: 'official-blog', name: '官方博客', sourceUrl: 'https://example.org/blog/',
  feedUrl: 'https://example.org/blog/rss.xml', entryPathPrefix: '/blog/', resourceSlugs: ['project-a'],
};

test('feed config references the published source directory and catalog, using distinct official HTTPS origins', async () => {
  const [directory, resources] = await Promise.all([getSources(), getResources()]);
  const entries = directory.groups.flatMap(group => group.entries);
  const slugs = resources.map(resource => resource.slug);
  assert.equal(validateFeedConfigs(config, entries, slugs).length, config.length);
  const official = [{name: source.name, url: source.sourceUrl}];
  assert.equal(validateFeedConfigs([source], official, ['project-a'])[0].name, source.name);
  for (const invalid of [
    { ...source, feedUrl: 'http://example.org/blog/rss.xml' },
    { ...source, feedUrl: 'https://another.org/rss.xml' },
    { ...source, sourceUrl: 'https://example.org/unregistered/' },
    { ...source, entryPathPrefix: '//another.org/blog/' },
    { ...source, resourceSlugs: ['nonexistent'] },
  ]) assert.throws(() => validateFeedConfigs([invalid], official, ['project-a']));
  assert.throws(() => validateFeedConfigs([source, source], official, ['project-a']));
});

test('RSS parser extracts metadata only, filters destination scope, strips tracking and preserves meaningful URLs', () => {
  const xml = `<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item><title>A &amp; B</title><link>https://example.org/blog/release?version=2&amp;utm_source=feed#part</link>
        <pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate><description><![CDATA[<script>ignore</script>]]></description></item>
      <item><title>Other host</title><link>https://other.org/blog/release</link></item>
      <item><title>Other section</title><link>https://example.org/private/</link></item>
      <item><title>Undated</title><link>https://example.org/blog/undated</link><pubDate>invalid</pubDate></item>
    </channel></rss>`;
  const parsed = parseUpdateFeed(xml, source);
  assert.deepEqual(parsed, { invalid: 2, entries: [
    { title: 'A & B', url: 'https://example.org/blog/release?version=2', date: '2026-12-01T00:00:00.000Z', dateKind: 'published' },
    { title: 'Undated', url: 'https://example.org/blog/undated' },
  ] });
  assert.equal(canonicalUpdateUrl('https://example.org/blog/?z=2&a=3&utm_campaign=ignored#x'), 'https://example.org/blog/?a=3&z=2');
  assert.equal(canonicalUpdateUrl('https://127.0.0.1/blog/'), undefined);
  assert.throws(() => parseUpdateFeed('<html><body>not RSS</body></html>', source));
  assert.throws(() => parseUpdateFeed('<!DOCTYPE rss><rss><channel /></rss>', source));
});

test('Atom feed uses alternate link and distinguishes a release update time from publication', () => {
  const parsed = parseUpdateFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><title>Release</title><link rel="self" href="https://example.org/entry"/>
      <link rel="alternate" href="https://example.org/blog/v1"/><updated>2026-12-01T02:00:00Z</updated>
      <content type="html">content not retained</content></entry>
    <entry><title>Release 2</title><link href="https://example.org/blog/v2"/>
      <published>2026-11-30T01:00:00Z</published><updated>2026-12-01T02:00:00Z</updated></entry>
    </feed>`, source);
  assert.equal(parsed.invalid, 0);
  assert.deepEqual(parsed.entries.map(e => [e.url, e.dateKind, e.date]), [
    ['https://example.org/blog/v1', 'updated', '2026-12-01T02:00:00.000Z'],
    ['https://example.org/blog/v2', 'published', '2026-11-30T01:00:00.000Z'],
  ]);
});

test('candidate report deduplicates URLs, groups references, keeps failures and distinguishes unknown dates from fresh updates', () => {
  const fresh = { url: 'https://example.org/blog/release', title: '<b>Release [x]</b>', date: '2026-12-01T00:00:00.000Z', dateKind: 'updated' as const };
  const results: FeedResult[] = [
    { source, state: 'ok', invalid: 1, entries: [fresh,
      { url: 'https://example.org/blog/old', title: 'Old', date: '2026-10-01T00:00:00.000Z', dateKind: 'published' },
      { url: 'https://example.org/blog/future', title: 'Future', date: '2027-12-01T00:00:00.000Z', dateKind: 'published' },
      { url: 'https://example.org/blog/unknown', title: 'Unknown' },
    ] },
    { source: {...source, id: 'second-source', resourceSlugs: ['project-b']}, state: 'ok', invalid: 0, entries: [{ ...fresh, dateKind: 'published' }] },
    { source: {...source, id: 'failed-source'}, state: 'needs-review', invalid: 0, entries: [], reason: 'HTTP 429' },
  ];
  const report = collectCandidates(results, [{ slug: 'project-a', name: 'A', links: [{ url: fresh.url + '?utm_source=blog', source: 'body' }] }],
    '2026-12-03T00:00:00Z', 14, 'online');
  assert.deepEqual(summarizeDiscovery(report), { configured: 3, fetched: 2, failed: 1, notRequested: 0, newLinks: 1, existingLinks: 1, publishedLinks: 0,
    untitled: 0, undated: 1, duplicates: 1, invalidEntries: 1, outsideWindow: 1, futureDated: 1 });
  assert.deepEqual(report.candidates[0].sources, ['official-blog', 'second-source']);
  assert.deepEqual(report.candidates[0].resourceHints, ['project-a', 'project-b']);
  assert.deepEqual(report.candidates[0].referencedBy, ['project-a']);
  assert.equal(report.candidates[0].dateKind, 'published');
  const markdown = renderDiscoveryMarkdown(report);
  assert.match(markdown, /待人工复核/);
  assert.match(markdown, /HTTP 429/);
  assert.match(markdown, /日期未提供/);
  assert.ok(!markdown.includes('<b>'));
  assert.match(markdown, /已引用：project-a/);
  const offline = collectCandidates([{ source, state: 'not-requested', invalid: 0, entries: [] }], [], '2026-12-03T00:00:00Z', 14, 'offline');
  assert.equal(summarizeDiscovery(offline).notRequested, 1);
  assert.equal(summarizeDiscovery(offline).fetched, 0);
  const published = collectCandidates(results, [], '2026-12-03T00:00:00Z', 14, 'online', [{source: fresh.url, editionDate: '2026-12-02'}]);
  assert.equal(summarizeDiscovery(published).publishedLinks, 1);
  assert.equal(summarizeDiscovery(published).newLinks, 1);
  assert.match(renderDiscoveryMarkdown(published), /收录日期：2026-12-02/);
});

test('dated feed links with no title remain reviewable without indexing the body or bypassing scope checks', () => {
  const publish = '<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>';
  const url = 'https://example.org/blog/report';
  const feed = parseUpdateFeed(`<rss><channel>
    <item><title> </title><link>${url}?utm_source=mail</link>${publish}<description>Ignore this body</description></item>
    <item><link>https://other.org/blog/report</link>${publish}</item>
    <item><link>https://example.org/not-blog/report</link>${publish}</item>
    <item><link>https://example.org/blog/no-date</link></item>
    <item><link>https://example.org/blog/old</link><pubDate>Mon, 01 Jun 2026 00:00:00 GMT</pubDate></item>
  </channel></rss>`, source);
  assert.equal(feed.invalid, 3);
  assert.equal(feed.entries.length, 2);
  const report = collectCandidates([{source, state:'ok', ...feed}], [], '2026-12-03T00:00:00Z', 14, 'online');
  assert.equal(report.outsideWindow, 1);
  assert.equal(report.candidates.length, 1);
  assert.equal(report.candidates[0].title, '');
  assert.equal(summarizeDiscovery(report).untitled, 1);
  const markdown = renderDiscoveryMarkdown(report);
  assert.ok(markdown.includes('订阅缺标题，请核对原文 · /blog/report'));
  assert.ok(markdown.includes('(<'+ url +'>)'));
  assert.ok(!JSON.stringify(report).includes('Ignore this body'));
});

test('same-link duplicates keep the official title in either order', () => {
  const link = 'https://example.org/blog/report';
  const feed = parseUpdateFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><link href="${link}"/><updated>2026-12-01T12:00:00Z</updated></entry>
    <entry><title>Actual title</title><link href="${link}"/><published>2026-12-01T11:00:00Z</published></entry>
  </feed>`, source);
  assert.equal(feed.entries.length, 2);
  for (const entries of [feed.entries, [...feed.entries].reverse()]) {
    const report = collectCandidates([{source, state:'ok', entries, invalid:0}], [], '2026-12-03T00:00:00Z', 14, 'online');
    assert.equal(report.candidates.length, 1);
    assert.equal(report.candidates[0].dateKind, 'published');
    assert.equal(report.candidates[0].title, 'Actual title');
    assert.equal(summarizeDiscovery(report).untitled, 0);
  }
});
