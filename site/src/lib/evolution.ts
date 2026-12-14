import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { calendarDate, type IndustryItem } from './industry';
import { topics } from './topic-metadata';
import { canonicalUpdateUrl } from './update-discovery';

export const evolutionSlug = 'agentic-infra-evolution';
export const yearHeading = '按年回看';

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

export interface Evolution {
  lead: string;
  body: string;
  years: EvolutionYear[];
  questions: Record<string, string>;
}

const kinds = new Set(['论文', '规范', '发布', '预览', '修复', '观点', '案例']);

/** The Markdown is also a complete article on GitHub. Derive both reading orders
 * from the same dates and sources, after the normal Markdown safety checks. */
export function prepareEvolution(html: string, news: IndustryItem[], industryPath: string) {
  const { document } = parseHTML('<article>' + html + '</article>');
  const article = document.querySelector('article')!;
  const digest = new Map(news.map(item => [item.source, item]));
  const byYear = new Map<string, EvolutionYear>();
  const sources = new Set<string>();
  const questions: Record<string, string> = {};
  const lists = new Set<string>();
  const overview = article.querySelector('h2');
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

  let chapter = '';
  for (const block of [...article.children]) {
    if (block.localName === 'h2') {
      chapter = block.textContent ?? '';
      if (topics.some(t => t.zhTitle === chapter)) {
        const question = block.nextElementSibling?.querySelector('strong')?.textContent?.trim();
        if (!question || questions[chapter]) throw new Error('技术演进需要唯一的主题和开篇问题：' + chapter);
        questions[chapter] = question;
      }
    }
    if (block.localName !== 'ul' || block === annualList) continue;
    if (!questions[chapter] || lists.has(chapter) || !block.children.length) {
      throw new Error('技术演进主题不明、列表缺失或重复：' + chapter);
    }
    lists.add(chapter);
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
      year.milestones.push({ id, date, title, topic: chapter });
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
      context.textContent = '回看 ' + year.year + ' 年 ↑';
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
  }
  for (const topic of topics) {
    if (!lists.has(topic.zhTitle)) {
      throw new Error('技术演进缺少主题或节点：' + topic.zhTitle);
    }
  }
  const years = [...byYear.values()];
  for (const entry of years) {
    if (!entry.milestones.length) throw new Error('年度导读没有对应的原文：' + entry.year);
    entry.milestones.sort((a, b) => a.date.localeCompare(b.date));
  }
  years.sort((a, b) => a.year.localeCompare(b.year));

  // Search and reverse links use one full article. Only its web view replaces
  // the annual list with a navigable index, leaving every chapter static.
  const full = article.innerHTML;
  const [lead, body] = full.split(annualList.outerHTML);
  return { html: full, evolution: { lead, body, years, questions } };
}
