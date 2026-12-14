import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { getIndustry, getNotes, sitePath } from './content';
import { evolutionSlug, prepareEvolution, yearHeading } from './evolution';
import { readingLinks } from './reading-links';
import { searchItemsForQuery, searchResultExcerpt } from './search';
import { getSearchIndex } from './search-index';
import { topics } from './topic-metadata';

const source = 'https://example.org/article/';
const row = (n: number, date: string) =>
  `<li><strong>${date}</strong> 案例 · <a href="${source}${n}">案例 ${n}</a>　一次变化。</li>`;
const sample = `<h2>${yearHeading}</h2><ul><li><strong>2024</strong> 本年导读。</li></ul>` +
  topics.map((topic, i) => `<h2>${topic.zhTitle}</h2><p><strong>问题 ${i}？</strong></p>` +
    `<ul>${row(i, '2024-02-29')}${i ? '' : row(8, '2024-03-01')}</ul>`).join('');
const parse = (input: string) => prepareEvolution(input, [], '/industry/');

test('year and topic orders share stable source anchors and one entry per publication', () => {
  const { evolution, html } = parse(sample);
  assert.equal(evolution.years[0].milestones.length, topics.length + 1);
  assert.equal(evolution.years[0].milestones.at(-1)?.date, '2024-03-01');
  assert.ok(!evolution.body.includes('本年导读') && html.includes('本年导读'));
  const first = evolution.years[0].milestones[0];
  const revised = parse(sample.replace('案例 0', '更清晰的标题').replace(source + '0', source + '0?utm_source=feed#section'));
  assert.equal(revised.evolution.years[0].milestones[0].id, first.id);
  assert.ok(html.includes(`href="#${first.id}"`));
});

test('reject mismatched dates, repeated sources, missing summaries and ambiguous topic data', () => {
  for (const broken of [
    sample.replace('2024-02-29', '2024-02-30'),
    sample.replace('2024-03-01', '2024-01-01'),
    sample.replace('2024-03-01', '2025-03-01'),
    sample.replace('本年导读。', ''),
    sample.replace('案例 ·', '广告 ·'),
    sample.replace('https:', 'javascript:'),
    sample.replace(source + '8', source + '0#same'),
    sample.replace(topics[0].zhTitle, topics[1].zhTitle),
    sample.replace('<ul>' + row(1, '2024-02-29') + '</ul>', ''),
  ]) assert.throws(() => parse(broken), /技术演进|年度导读/u);
  const item = {
    id: 'article', source: source + '0', title: '原文', sourceDate: '2024-03-01',
    topic: topics[0].slug, topicLabel: topics[0].zhTitle, summary: '简报', resources: [],
  };
  assert.throws(() => prepareEvolution(sample, [item], '/industry/'), /原文日期不一致/u);
});

test('shared editorial sources link both ways at the exact dated event', async () => {
  const guide = (await getNotes()).find(n => n.slug === evolutionSlug)!;
  const news = (await getIndustry()).editions.flatMap(e => e.items);
  const { document } = parseHTML('<article>' + guide.html + '</article>');
  const links = readingLinks([guide], []);
  const events = guide.evolution!.years.flatMap(y => y.milestones);
  assert.equal(document.querySelectorAll('.milestones li').length, events.length);
  for (const event of events) {
    const row = document.getElementById(event.id)!;
    const href = row.querySelector('.milestone-source')!.getAttribute('href');
    const report = news.find(item => item.source === href);
    assert.equal(row.querySelector('.milestone-year')?.getAttribute('href'), '#year-' + event.date.slice(0, 4));
    const back = row.querySelector('.milestone-news');
    if (!report) { assert.equal(back, null); continue; }
    assert.equal(report.sourceDate, event.date);
    assert.equal(back?.getAttribute('href'), sitePath('industry/#' + report.id));
    assert.ok(links.get(report.source)?.some(link => link.href === sitePath(`notes/${guide.slug}/#${event.id}`)));
  }
});

test('search goes to the year, date or enclosing discussion, as appropriate', async () => {
  const index = await getSearchIndex();
  const guide = index.find(entry => entry.url === sitePath('notes/' + evolutionSlug + '/'))!;
  assert.equal(searchItemsForQuery(index, '时间线')[0], guide);
  assert.match(searchResultExcerpt(guide, '2022-10-06').section ?? '', /^milestone-/u);
  assert.equal(searchResultExcerpt(guide, '分布式计算里').section, 'year-2017');
  assert.equal(searchResultExcerpt(guide, '只恢复进度').section, '运行时与编排');
});
