import { createHash } from 'node:crypto';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { topics } from './topic-metadata';
import { canonicalUpdateUrl } from './update-discovery';

export interface IndustryItem {
  id: string;
  title: string;
  source: string;
  sourceDate: string;
  topic: string;
  topicLabel: string;
  resources: { slug: string; label: string }[];
  summary: string;
  practice?: { audience: string; check: string };
}
export interface IndustryEdition { date: string; id: string; items: IndustryItem[] }
export interface IndustryDigest { title: string; description: string; editions: IndustryEdition[] }

export function calendarDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/u.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

function text(node: { children?: readonly unknown[] }): string {
  if (!node.children || !node.children.every(child => child && typeof child === 'object' &&
      (child as { type?: string }).type === 'text' && typeof (child as { value?: unknown }).value === 'string')) {
    throw new Error('Industry headings, link labels and introductory prose must be plain text.');
  }
  return node.children.map(child => (child as {value: string}).value).join('').trim();
}

/** Published digests are editorial Markdown, never generated from the candidate queue. */
export function parseIndustry(markdown: string, registeredSources: readonly { url: string }[]): IndustryDigest {
  const nodes = unified().use(remarkParse).use(remarkGfm).parse(markdown).children;
  const [heading, intro, ...rest] = nodes;
  if (heading?.type !== 'heading' || heading.depth !== 1 || text(heading) !== '行业动态' || intro?.type !== 'paragraph') {
    throw new Error('Industry digest needs a title and editorial introduction.');
  }
  const description = text(intro);
  if (!description) throw new Error('Industry digest introduction cannot be empty.');
  const origins = new Set(registeredSources.map(entry => new URL(entry.url).origin));
  const seenSources = new Set<string>(), seenDates = new Set<string>();
  const editions: IndustryEdition[] = [];
  let current: IndustryEdition | undefined;
  for (const node of rest) {
    if (node.type === 'heading' && node.depth === 2) {
      const date = text(node);
      if (!calendarDate(date) || seenDates.has(date)) throw new Error(`Invalid or duplicate industry edition: ${date}`);
      if (current && !current.items.length) throw new Error(`Empty edition: ${current.date}`);
      seenDates.add(date);
      current = { date, id: `industry-${date}`, items: [] };
      editions.push(current);
      continue;
    }
    if (!current || node.type !== 'list' || node.ordered) throw new Error('Industry editions must contain bullet lists.');
    for (const item of node.children) {
      const paragraph = item.children[0];
      if (item.children.length > 2 || paragraph?.type !== 'paragraph' || paragraph.children.length !== 4) {
        throw new Error(`${current.date}: expected source link · original date · topic link — summary.`);
      }
      const [article, dateText, subject, summaryText] = paragraph.children;
      if (article.type !== 'link' || dateText.type !== 'text' || subject.type !== 'link' || summaryText.type !== 'text') {
        throw new Error(`${current.date}: invalid industry entry structure.`);
      }
      const source = canonicalUpdateUrl(article.url);
      const title = text(article);
      const sourceDate = /^\s*·\s*(\d{4}-\d{2}-\d{2})\s*·\s*$/u.exec(dateText.value)?.[1];
      const topic = topics.find(topic => subject.url === `resources/${topic.slug}.md` && text(subject) === topic.zhTitle);
      const summary = /^\s*—\s*(.+)$/u.exec(summaryText.value.trim())?.[1]?.trim();
      if (!source || !origins.has(new URL(source).origin) || seenSources.has(source) ||
          !sourceDate || !calendarDate(sourceDate) || sourceDate > current.date || !topic || !title || !summary) {
        throw new Error(`${current.date}: duplicate/unregistered source, invalid date, topic or empty text: ${title}`);
      }
      const resources: IndustryItem['resources'] = [];
      const practice = new Map<string, string>();
      const related = item.children[1];
      if (related) {
        if (related.type !== 'list' || related.ordered) throw new Error('Related resources and checks must be an unordered list.');
        for (const row of related.children) {
          const body = row.children[0];
          if (row.children.length !== 1 || body.type !== 'paragraph') throw new Error('Expected a resource or check.');
          const [link, value] = body.children;
          if (link?.type === 'strong') {
            const key = text(link);
            if (!['影响范围', '复测建议'].includes(key) || practice.has(key) ||
                body.children.length !== 2 || value.type !== 'text' || !value.value.trim()) {
              throw new Error(`${title}: invalid or duplicate editorial check.`);
            }
            practice.set(key, value.value.trim());
            continue;
          }
          if (body.children.length !== 1) throw new Error('Expected one resource link.');
          const slug = link.type === 'link' && /^resources\/items\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/u.exec(link.url)?.[1];
          if (!slug || resources.some(entry => entry.slug === slug)) throw new Error('Invalid or duplicate related resource.');
          const label = text(link);
          if (!label) throw new Error('Missing related resource name.');
          resources.push({ slug, label });
        }
      }
      if (practice.size === 1) throw new Error(`${title}: provide both 影响范围 and 复测建议.`);
      seenSources.add(source);
      current.items.push({ id: `industry-item-${createHash('sha256').update(source).digest('hex').slice(0, 16)}`,
        title, source, sourceDate, topic: topic.slug, topicLabel: topic.zhTitle, resources, summary,
        ...(practice.size ? { practice: { audience: practice.get('影响范围')!, check: practice.get('复测建议')! } } : {}),
      });
    }
  }
  if (!editions.length || editions.some(edition => !edition.items.length)) throw new Error('Industry digest needs nonempty editions.');
  return { title: '行业动态', description, editions: editions.sort((a, b) => b.date.localeCompare(a.date)) };
}
