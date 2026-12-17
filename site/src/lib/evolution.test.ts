import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { getIndustry, getNotes, sitePath } from './content';
import { evolutionSlug, mapHeading, prepareEvolution, reportTimes, routesHeading, yearHeading } from './evolution';
import { readingLinks } from './reading-links';
import { searchItemsForQuery, searchResultExcerpt } from './search';
import { getSearchIndex } from './search-index';
import { topics } from './topic-metadata';

const source = 'https://example.org/article/';
const row = (n: number, date: string) =>
  `<li><strong>${date}</strong> 案例 · <a href="${source}${n}">案例 ${n}</a>　一次变化。</li>`;
const codes = ['01', '02', '03', '04A', '04B', '05'];
const sample = `<p>开头</p><h2 id="${mapHeading}">${mapHeading}</h2><div><table><tbody>` +
  codes.map(n => `<tr><td>${n}</td><td>变化</td><td><a href="#s${n}">阶段${n}</a></td></tr>`).join('') +
  '</tbody></table></div><p>分支</p>' +
  codes.map(n => `<h3 id="s${n}">阶段${n}</h3><p>分析${n}</p><blockquote>复测</blockquote>`).join('') +
  `<h2 id="${routesHeading}">${routesHeading}</h2>` +
  topics.map((topic, i) => `<h2 id="${topic.zhTitle}">${topic.zhTitle}</h2><p><strong>问题 ${i}？</strong></p>` +
    `<h3 id="turn-${i}">变化 ${i}</h3><p>原有假设与<strong>技术 ${i}</strong></p>` +
    `<ul>${row(i, '2024-02-29')}${i ? '' : row(8, '2024-03-01')}</ul><blockquote>实验</blockquote>`).join('') +
  '<h2 id="回到工单-r42">回到工单 R42</h2><p>账本</p>' +
  `<h2>${yearHeading}</h2><ul><li><strong>2024</strong> 本年导读。</li></ul><p>日期说明</p>`;
const parse = (input: string) => prepareEvolution(input, [], '/industry/');

test('the map follows the same six chapters as the article, with distinct branches and checks', () => {
  const { evolution, html } = parse(sample);
  assert.equal(evolution.lead, '<p>开头</p>');
  assert.equal(evolution.caption, '<p>分支</p>');
  assert.deepEqual(evolution.stages.map(s => s.number), codes);
  assert.equal(evolution.stages[3].html, '<p>分析04A</p>\n<blockquote>复测</blockquote>');
  assert.equal(evolution.yearNote, '<p>日期说明</p>');
  assert.ok(!evolution.body.includes('分析04A') && html.includes('分析04A'));
  for (const bad of [
    sample.replace('#s04A', '#s04B'),
    sample.replace('<td>04B</td>', '<td>05</td>'),
    sample.replace('>变化<', '><'),
    sample.replace('<blockquote>复测</blockquote>', ''),
    sample.replace('阶段03', '错位'),
  ]) assert.throws(() => parse(bad), /技术演进图/u);
});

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

test('independent questions share the timeline even when the earlier publication is discussed later', () => {
  const next = '<h3 id="older">另一种情况</h3><p><strong>边界</strong></p><ul>' + row(9, '2024-01-01') + '</ul>';
  const input = sample.replace('<blockquote>实验', next + '<blockquote>实验');
  const { routes, years } = parse(input).evolution;
  assert.equal(routes.length, topics.length);
  assert.deepEqual(routes[0].turns.map(t => t.entries.length), [2, 1]);
  assert.equal(routes[0].turns[1].entries[0].id, years[0].milestones[0].id);
  assert.equal(routes[0].turns[1].mechanism, '边界');
  assert.equal(routes[0].turns[1].analysis, '<p><strong>边界</strong></p>');
  for (const broken of [
    input.replace('<strong>边界</strong>', '边界'),
    input.replace('<blockquote>实验</blockquote>', ''),
    input.replace('<h3 id="older">另一种情况</h3>', ''),
    input.replace('<ul>', '<ul></ul><ul>'),
    input.replace(source + '9', source + '0'),
  ]) assert.throws(() => parse(broken), /技术演进/u);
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
  assert.ok(guide.storyMinutes && guide.storyMinutes > 0 && guide.storyMinutes < guide.readingMinutes);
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

test('the timing counterfactual changes only the final interval and validates the source table', async () => {
  const guide = (await getNotes()).find(n => n.slug === evolutionSlug)!;
  const timing = guide.evolution!.routes.find(r => r.timing)?.timing!;
  assert.deepEqual(timing.runs.map(run => run.total), [2250, 2250]);
  assert.deepEqual(timing.example.durations, [250, 400, 1200]);
  assert.equal(timing.example.total, 1850);
  const { document } = parseHTML('<article>' + guide.html + '</article>');
  const original = [...document.querySelectorAll('table')].find(t => t.textContent?.includes('运行 B'))!.outerHTML;
  for (const [from, to] of [
    ['400 毫秒', '401 毫秒'], ['运行 B', '运行 A'], ['1,200 毫秒', '12,00 毫秒'],
    ['800 毫秒', '800 秒'], ['2,250 毫秒', '2,251 毫秒'],
  ]) {
    const broken = parseHTML(original.replace(from, to)).document.querySelector('table')!;
    assert.throws(() => reportTimes(broken), /耗时对照/u);
  }
});

test('search goes to the year, date or enclosing discussion, as appropriate', async () => {
  const index = await getSearchIndex();
  const guide = index.find(entry => entry.url === sitePath('notes/' + evolutionSlug + '/'))!;
  assert.equal(searchItemsForQuery(index, '时间线')[0], guide);
  assert.match(searchResultExcerpt(guide, '2022-10-06').section ?? '', /^milestone-/u);
  assert.equal(searchResultExcerpt(guide, '分布式计算里').section, 'year-2017');
  assert.equal(searchResultExcerpt(guide, '只恢复进度').section, '运行时与编排');
  assert.equal(searchResultExcerpt(guide, '本地记录完全相同').section, '核账再恢复');
  assert.equal(searchResultExcerpt(guide, '客户还希望').section, '容器不再保存全部状态');
});
