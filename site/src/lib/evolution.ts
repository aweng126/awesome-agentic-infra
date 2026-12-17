import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { calendarDate, type IndustryItem } from './industry';
import { topics } from './topic-metadata';
import { canonicalUpdateUrl } from './update-discovery';
import { tocFragment } from './reading-toc';

export const evolutionSlug = 'agentic-infra-evolution';
export const yearHeading = '按年回看';
export const mapHeading = '架构演进图';
export const routesHeading = '八条技术路线';

interface Milestone {
  id: string;
  date: string;
  title: string;
  topic: string;
}

export interface EvolutionYear {
  year: string;
  summary: string;
  milestones: Milestone[];
}

interface TurningPoint {
  id: string;
  title: string;
  mechanism: string;
  analysis: string;
  entries: Milestone[];
  sources: string;
}

interface Route {
  id: string;
  icon: string;
  question: string;
  intro: string;
  timing?: ReturnType<typeof reportTimes> & { after: string };
  turns: TurningPoint[];
  exercise: string;
}

export interface Evolution {
  lead: string;
  caption: string;
  stages: { number: string; change: string; title: string; id: string; html: string }[];
  routeIntro: string;
  routes: Route[];
  body: string;
  years: EvolutionYear[];
  yearNote: string;
}

const kinds = new Set(['论文', '规范', '发布', '预览', '修复', '观点', '案例']);

// Read only already-rendered siblings. The table is the text version of the
// branching map on GitHub, and the site's links point at the same headings.
function between(start: Element | null, end?: Element) {
  const blocks: string[] = [];
  for (let el = start; el && el !== end; el = el.nextElementSibling) blocks.push(el.outerHTML);
  return blocks.join('\n');
}

function readStages(article: Element, routes: Element) {
  const map = article.querySelector('h2');
  const table = map?.nextElementSibling;
  const numbers = ['01', '02', '03', '04A', '04B', '05'];
  const rows = [...table?.querySelectorAll('tbody tr') ?? []];
  if (!map || map.id !== mapHeading || !table || rows.length !== numbers.length) {
    throw new Error('技术演进图需要六个阶段及其对应章节');
  }
  const headings = [...article.children].filter(el => el.matches('h2,h3'));
  if (headings[numbers.length + 1] !== routes) throw new Error('技术演进图与阶段数量不符');
  const stages = rows.map((row, i) => {
    const [code, trigger, response] = row.children;
    const number = code?.textContent?.trim();
    const change = trigger?.textContent?.trim();
    const link = response?.querySelector('a');
    const title = link?.textContent?.trim();
    const id = tocFragment(link?.getAttribute('href') ?? null);
    const heading = headings[i + 1];
    const html = between(heading.nextElementSibling, headings[i + 2]);
    if (!number || number !== numbers[i] || !change || !title || !id || row.children.length !== 3
        || heading.localName !== 'h3' || heading.id !== id || heading.textContent !== title
        || !heading.nextElementSibling?.matches('p') || !headings[i + 2].previousElementSibling?.matches('blockquote')) {
      throw new Error('检查技术演进图的顺序、阶段标题、分析与复测：' + row.textContent);
    }
    return { number, change, title, id, html };
  });
  return {
    lead: between(article.firstElementChild, map),
    caption: between(table.nextElementSibling, headings[1]),
    stages,
  };
}

// Keep the numbers in the article's readable table. The comparison reuses
// its two runs and changes only the last interval in the what-if sample.
export function reportTimes(table: Element) {
  const rows = [...table.querySelectorAll('tr')].map(row =>
    [...row.children].map(cell => cell.textContent?.trim() ?? ''));
  if (rows.length !== 5 || rows.some(row => row.length !== 3 || row.some(v => !v))
      || rows[0][1] !== '运行 A' || rows[0][2] !== '运行 B' || rows[4][0] !== '全程') {
    throw new Error('耗时对照需要两次运行的三个分段和全程');
  }
  const labels = rows.slice(1, 4).map(row => row[0]);
  const runs = [1, 2].map(col => {
    const values = rows.slice(1).map(row => {
      const match = row[col].match(/^([1-9]\d{0,2}(?:,\d{3})*|[1-9]\d*) 毫秒$/u);
      return match ? Number(match[1].replaceAll(',', '')) : NaN;
    });
    const [setup, first, rest, total] = values;
    if (!values.every(Number.isSafeInteger) || setup + first + rest !== total) {
      throw new Error('耗时对照需要毫秒数，三个分段之和应等于全程');
    }
    return { name: rows[0][col], durations: [setup, first, rest], total };
  });
  const [a, b] = runs;
  if (a.durations[0] !== b.durations[0] || a.total !== b.total || a.durations[1] <= b.durations[1]) {
    throw new Error('耗时对照需保持准备与全程耗时相同，运行 B 更早收到首个词元');
  }
  const durations = [b.durations[0], b.durations[1], a.durations[2]];
  const example = { name: b.name + '（假设）', durations, total: durations.reduce((n, ms) => n + ms, 0) };
  return { labels, runs, example };
}

// A heading owns the paragraphs and dated evidence up to the next question.
// Never silently skip a paragraph, orphan list or missing closing exercise.
function readRoute(heading: Element, indexList: (list: Element, topic: string) => Milestone[]): Route {
  const { id } = heading;
  const topic = topics.find(t => t.zhTitle === id);
  const lead = heading.nextElementSibling;
  const question = lead?.querySelector('strong')?.textContent?.trim();
  if (!topic || heading.textContent !== id || !lead || !question || question !== lead.textContent) {
    throw new Error('技术演进需要唯一的主题和开篇问题：' + id);
  }
  let block = lead.nextElementSibling;
  let times: Element | undefined;
  while (block?.matches('p, .prose-table-scroll, .article-diagram')) {
    if (topic.slug === 'inference-and-model-serving' && block.matches('.prose-table-scroll')) times = block;
    block = block.nextElementSibling;
  }
  if (!block?.matches('h3')) throw new Error('技术演进缺少分析小节：' + id);
  const intro = between(lead.nextElementSibling, times ?? block);
  const timing = times && { ...reportTimes(times), after: between(times.nextElementSibling, block) };
  const turns: TurningPoint[] = [];
  while (block?.matches('h3')) {
    const start: Element = block;
    const title = start.textContent?.trim();
    let mechanism = '';
    block = start.nextElementSibling;
    while (block?.matches('p, .prose-table-scroll, .article-diagram')) {
      if (block.localName === 'p') mechanism ||= block.querySelector('strong')?.textContent?.trim() ?? '';
      block = block.nextElementSibling;
    }
    if (!title || !start.id || !mechanism || !block?.matches('ul') || !block.children.length) {
      throw new Error('技术演进转折需要标题、含加粗技术名称的分析和一组原文：' + title);
    }
    const analysis = between(start.nextElementSibling, block);
    const entries = indexList(block, id);
    turns.push({ id: start.id, title, mechanism, analysis, entries, sources: block.outerHTML });
    block = block.nextElementSibling;
  }
  if (!block?.matches('blockquote') || !block.nextElementSibling?.matches('h2')) {
    throw new Error('技术演进路线应以一段练习结束：' + id);
  }
  return { id, icon: topic.icon, question, intro, timing, turns, exercise: block.outerHTML };
}

/** The map, technical discussions, search and year index all derive from the
 * same Markdown article, after the normal Markdown safety checks. */
export function prepareEvolution(html: string, news: IndustryItem[], industryPath: string) {
  const { document } = parseHTML('<article>' + html + '</article>');
  const article = document.querySelector('article')!;
  const digest = new Map(news.map(item => [item.source, item]));
  const byYear = new Map<string, EvolutionYear>();
  const sources = new Set<string>();
  const chapters = [...article.querySelectorAll('h2')];
  const overview = chapters.at(-1);
  const routeGuide = chapters[1];
  const topicChapters = chapters.slice(2, -2);
  const recap = chapters.at(-2);
  if (routeGuide?.id !== routesHeading || recap?.id !== '回到工单-r42'
      || topicChapters.length !== topics.length || new Set(topicChapters.map(h => h.id)).size !== topics.length) {
    throw new Error('技术演进需要路线导读、各主题和工单复盘');
  }
  const opening = readStages(article, routeGuide);
  const annualList = overview?.nextElementSibling;
  if (overview?.textContent !== yearHeading || annualList?.localName !== 'ul') {
    throw new Error('技术演进需要按年回看的导读列表');
  }
  annualList.classList.add('year-summaries');
  for (const row of annualList.children) {
    const year = row.firstElementChild?.textContent ?? '';
    const summary = row.textContent?.slice(year.length).trim();
    if (row.firstChild !== row.querySelector('strong') || row.children.length !== 1
        || !/^\d{4}$/u.test(year) || !summary || byYear.has(year)) {
      throw new Error('技术演进年度导读缺失或重复：' + year);
    }
    row.id = 'year-' + year;
    byYear.set(year, { year, summary, milestones: [] });
  }

  function indexList(block: Element, chapter: string) {
    const entries: Milestone[] = [];
    block.classList.add('milestones');
    let previous = '';
    for (const row of block.children) {
      const dateNode = row.querySelector('strong');
      const date = dateNode?.textContent ?? '';
      const year = byYear.get(date.slice(0, 4));
      const link = row.querySelector('a');
      const source = canonicalUpdateUrl(link?.getAttribute('href') ?? '');
      const title = link?.textContent?.trim();
      const kind = dateNode?.nextSibling?.textContent?.trim().match(/^(\S+)\s*·$/u)?.[1];
      const description = link?.nextSibling?.textContent?.trim();
      if (!dateNode || !link || !title || !source || !kind || !kinds.has(kind) || !description
          || row.querySelectorAll('a').length !== 1 || dateNode.nextElementSibling !== link
          || row.firstChild !== dateNode || !calendarDate(date) || !year || date < previous) {
        throw new Error('检查技术演进的日期、顺序、年度导读、类型与原文：' + row.textContent);
      }
      if (sources.has(source)) throw new Error('技术演进原文重复：' + source);
      sources.add(source);
      const item = digest.get(source);
      if (item && item.sourceDate !== date) throw new Error('技术演进与行业动态原文日期不一致：' + source);

      const id = 'milestone-' + createHash('sha256').update(source).digest('hex').slice(0, 16);
      previous = date;
      const entry = { id, date, title, topic: chapter };
      year.milestones.push(entry);
      entries.push(entry);
      row.id = id;
      row.setAttribute('tabindex', '-1');
      const meta = document.createElement('div');
      meta.className = 'milestone-meta';
      const time = document.createElement('time');
      time.setAttribute('datetime', date);
      time.textContent = date;
      const permalink = document.createElement('a');
      permalink.href = '#' + id;
      permalink.setAttribute('aria-label', date + ' ' + title + ' 的段落链接');
      permalink.append(time);
      const category = document.createElement('span');
      category.textContent = kind;
      const context = document.createElement('a');
      context.className = 'milestone-year';
      context.href = '#year-' + year.year;
      context.textContent = '回看 ' + year.year + ' 年';
      meta.append(permalink, ' ', category, context);
      if (item) {
        const story = document.createElement('a');
        story.className = 'milestone-news';
        story.href = industryPath + '#' + item.id;
        story.textContent = '相关动态 →';
        story.setAttribute('aria-label', '相关动态 · ' + item.title);
        meta.append(story);
      }
      // Preserve code, emphasis and the checked source URL from the rendered text.
      dateNode.nextSibling!.remove();
      dateNode.replaceWith(meta, ' ');
      link.className = 'milestone-source';
    }
    return entries;
  }
  const routes = topicChapters.map(chapter => readRoute(chapter, indexList));
  if (article.querySelector('ul:not(.milestones, .year-summaries)')) {
    throw new Error('技术演进有未归类的列表');
  }
  const years = [...byYear.values()];
  for (const entry of years) {
    if (!entry.milestones.length) throw new Error('年度导读没有对应的原文：' + entry.year);
    entry.milestones.sort((a, b) => a.date.localeCompare(b.date));
  }
  years.sort((a, b) => a.year.localeCompare(b.year));

  // Search and reverse links use the unabridged article without UI controls.
  const full = article.innerHTML;
  const routeIntro = between(routeGuide, topicChapters[0]);
  const body = between(recap, overview);
  const yearNote = between(annualList.nextElementSibling);
  return { html: full, evolution: { ...opening, routeIntro, routes, body, years, yearNote } };
}
