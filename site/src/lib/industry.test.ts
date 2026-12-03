import assert from 'node:assert/strict';
import test from 'node:test';
import { getIndustry, rewriteMarkdownUrl, sitePath } from './content';
import { parseIndustry } from './industry';
import { getSearchIndex } from './search-index';

const sources = [{ url: 'https://example.org/blog/' }];
const intro = '# 行业动态\n\n人工核验资料。\n\n';
const entry = '- [官方资料](https://example.org/blog/article) · 2026-11-24 · [工具与协议](resources/tools-and-protocols.md) — 摘要及关注点。';

test('industry editions keep original publication date distinct and stable article anchors', () => {
  const first = parseIndustry(intro + '## 2026-12-03\n\n' + entry, sources);
  const item = first.editions[0].items[0];
  assert.equal(first.editions[0].date, '2026-12-03');
  assert.equal(item.sourceDate, '2026-11-24');
  assert.equal(item.topic, 'tools-and-protocols');
  const updated = parseIndustry(intro + '## 2026-12-04\n\n' + entry.replace('官方资料', '更改标题').replace('article)', 'article?utm_source=rss#part)'), sources);
  assert.equal(updated.editions[0].items[0].id, item.id);
  const chronological = parseIndustry(intro + '## 2026-12-03\n\n' + entry + '\n\n## 2026-12-04\n\n' + entry.replace('article)', 'other)'), sources);
  assert.deepEqual(chronological.editions.map(edition => edition.date), ['2026-12-04', '2026-12-03']);
});

test('industry source data rejects duplicate URLs, unregistered origins, invalid dates and broken topic mappings', () => {
  const digest = (line: string) => intro + '## 2026-12-03\n\n' + line;
  for (const invalid of [
    entry.replace('2026-11-24', '2026-12-04'),
    entry.replace('2026-11-24', '2026-11-31'),
    entry.replace('example.org', 'other.org'),
    entry.replace('https://', 'http://'),
    entry.replace('tools-and-protocols', 'unknown'),
    entry.replace('工具与协议', '错误主题'),
    entry.replace(' — 摘要及关注点。', ''),
    entry + '\n' + entry.replace('article)', 'article?utm_medium=feed)'),
    entry + '\n\n## 2026-12-04\n',
  ]) assert.throws(() => parseIndustry(digest(invalid), sources));
  assert.throws(() => parseIndustry(intro + '## 2026-02-30\n\n' + entry, sources));
  assert.throws(() => parseIndustry(intro, sources));
});

test('published industry entries appear only in editorial search and route directly to their stable anchors', async () => {
  const [digest, index] = await Promise.all([getIndustry(), getSearchIndex()]);
  assert.ok(digest.editions.length > 0);
  assert.equal(rewriteMarkdownUrl('INDUSTRY.md#industry-2026-12-03', 'CHANGELOG.md'), sitePath('industry/#industry-2026-12-03'));
  for (const edition of digest.editions) for (const entry of edition.items) {
    const result = index.find(item => item.url === sitePath(`industry/#${entry.id}`));
    assert.equal(result?.description, entry.summary);
    assert.equal(result?.external, undefined);
    assert.ok(result?.category.startsWith('行业动态'));
  }
});
