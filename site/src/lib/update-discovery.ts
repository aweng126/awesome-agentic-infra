import { DOMParser } from 'linkedom';
import { unsafeUrlReason, type AuditResource } from './resource-audit';

export interface FeedConfig {
  id: string;
  sourceUrl: string;
  feedUrl: string;
  entryPathPrefix: string;
  resourceSlugs: string[];
}
export interface FeedSource extends FeedConfig { name: string }
export interface FeedEntry {
  url: string;
  title: string;
  date?: string;
  updatedAt?: string;
  dateKind?: 'published' | 'updated';
}
export interface FeedResult {
  source: FeedSource;
  state: 'ok' | 'needs-review' | 'not-requested';
  entries: FeedEntry[];
  invalid: number;
  reason?: string;
}
export interface Candidate extends FeedEntry {
  sources: string[];
  resourceHints: string[];
  referencedBy: string[];
  publishedEdition?: string;
}
export interface DiscoveryReport {
  generatedAt: string;
  days: number;
  mode: 'online' | 'offline';
  sources: Omit<FeedResult, 'entries'>[];
  candidates: Candidate[];
  outsideWindow: number;
  futureDated: number;
  duplicateEntries: number;
}

const maxEntries = 150;
export const maxFeedBytes = 2 * 1024 * 1024;

function officialHttps(value: unknown): URL | undefined {
  if (typeof value !== 'string' || unsafeUrlReason(value)) return undefined;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.port ? url : undefined;
}

/** Remove only fragments and recognized traffic attribution, retaining semantic query parameters. */
export function canonicalUpdateUrl(value: string): string | undefined {
  const url = officialHttps(value);
  if (!url) return undefined;
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (/^utm_/iu.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.href;
}

/** Configuration is checked against the existing editorial source directory and catalog. */
export function validateFeedConfigs(value: unknown, directory: readonly {name: string; url: string}[], resourceSlugs: readonly string[]): FeedSource[] {
  if (!Array.isArray(value) || !value.length) throw new Error('At least one feed must be configured.');
  const ids = new Set<string>();
  const feedUrls = new Set<string>(), sourceUrls = new Set<string>();
  const sources = new Map(directory.map(entry => [entry.url, entry.name]));
  const slugs = new Set(resourceSlugs);
  return value.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid feed configuration.');
    const config = entry as Partial<FeedConfig>;
    const source = officialHttps(config.sourceUrl), feed = officialHttps(config.feedUrl);
    const name = typeof config.sourceUrl === 'string' ? sources.get(config.sourceUrl) : undefined;
    if (typeof config.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(config.id) || ids.has(config.id)) {
      throw new Error('Feed IDs must be unique lowercase identifiers.');
    }
    if (!source || !feed || !name || source.origin !== feed.origin || feed.hash || feedUrls.has(feed.href) || sourceUrls.has(source.href)) {
      throw new Error(`${config.id}: feed must be unique, HTTPS and on the registered source origin.`);
    }
    if (typeof config.entryPathPrefix !== 'string' || !config.entryPathPrefix.startsWith('/') || !config.entryPathPrefix.endsWith('/')
        || /[?#\s]/u.test(config.entryPathPrefix) || new URL(config.entryPathPrefix, source).origin !== source.origin
        || new URL(config.entryPathPrefix, source).pathname !== config.entryPathPrefix) {
      throw new Error(`${config.id}: invalid entry path prefix.`);
    }
    if (!Array.isArray(config.resourceSlugs) || new Set(config.resourceSlugs).size !== config.resourceSlugs.length
        || !config.resourceSlugs.every(slug => typeof slug === 'string' && slugs.has(slug))) {
      throw new Error(`${config.id}: related resource IDs must exist in the catalog and be unique.`);
    }
    ids.add(config.id); feedUrls.add(feed.href); sourceUrls.add(source.href);
    return { id: config.id, sourceUrl: config.sourceUrl!, feedUrl: config.feedUrl!, entryPathPrefix: config.entryPathPrefix, resourceSlugs: config.resourceSlugs, name };
  });
}

type XmlElement = NonNullable<ReturnType<DOMParser['parseFromString']>['documentElement']>;
function children(node: XmlElement, name: string) {
  return [...node.children].filter(child => child.localName === name);
}
function childText(node: XmlElement, name: string) {
  return children(node, name)[0]?.textContent?.trim() ?? '';
}
function plainTitle(value: string) {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 240);
}
function parseFeedDate(value: string): string | undefined {
  const time = Date.parse(value);
  return value && Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}

/** Read only title, official URL and date. Never parse or execute embedded article HTML. */
export function parseUpdateFeed(xml: string, source: FeedSource): { entries: FeedEntry[]; invalid: number } {
  if (Buffer.byteLength(xml) > maxFeedBytes || /<!DOCTYPE|<!ENTITY/iu.test(xml)) throw new Error('Feed too large or contains disallowed XML declarations.');
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  const root = document.documentElement;
  const isAtom = root?.localName === 'feed';
  const channel = root?.localName === 'rss' ? children(root, 'channel')[0] : isAtom ? root : undefined;
  if (!channel) throw new Error('Expected a valid RSS or Atom feed.');
  const nodes = children(channel, isAtom ? 'entry' : 'item');
  if (nodes.length > maxEntries) throw new Error(`Feed exceeds ${maxEntries} entries; review the source configuration.`);
  let invalid = 0;
  const entries: FeedEntry[] = [];
  const origin = new URL(source.sourceUrl).origin;
  for (const node of nodes) {
    const title = plainTitle(childText(node, 'title'));
    const value = isAtom
      ? children(node, 'link').find(link => !link.getAttribute('rel') || link.getAttribute('rel') === 'alternate')?.getAttribute('href')
      : childText(node, 'link');
    const url = value ? canonicalUpdateUrl(value) : undefined;
    if (!url || new URL(url).origin !== origin || !new URL(url).pathname.startsWith(source.entryPathPrefix)) {
      invalid++;
      continue;
    }
    const published = parseFeedDate(childText(node, isAtom ? 'published' : 'pubDate'));
    const updated = isAtom ? parseFeedDate(childText(node, 'updated')) : undefined;
    const date = published ?? updated;
    // A real post may be listed before the publisher supplies a title. Keep
    // the empty value in the archive so a later correction changes its fingerprint.
    if (!title && !date) {
      invalid++;
      continue;
    }
    entries.push({ title, url, ...(updated && published && updated > published ? { updatedAt: updated } : {}), ...(date ? { date, dateKind: published ? 'published' as const : 'updated' as const } : {}) });
  }
  return { entries, invalid };
}

export function collectCandidates(results: readonly FeedResult[], resources: readonly AuditResource[], generatedAt: string, days: number, mode: DiscoveryReport['mode'],
  published: readonly { source: string; editionDate: string }[] = []): DiscoveryReport {
  const now = Date.parse(generatedAt);
  if (!Number.isFinite(now) || !Number.isInteger(days) || days < 1 || days > 90) throw new Error('Invalid discovery window.');
  const cutoff = now - days * 86_400_000;
  const referenced = new Map<string, Set<string>>();
  for (const resource of resources) for (const link of resource.links) {
    const url = canonicalUpdateUrl(link.url);
    if (url) {
      const slugs = referenced.get(url) ?? new Set<string>();
      slugs.add(resource.slug); referenced.set(url, slugs);
    }
  }
  const candidates = new Map<string, Candidate>();
  const publishedByUrl = new Map(published.map(item => [canonicalUpdateUrl(item.source), item.editionDate]));
  let outsideWindow = 0, futureDated = 0, duplicateEntries = 0;
  for (const feed of results) {
    if (feed.state !== 'ok') continue;
    for (const entry of feed.entries) {
      const activityDate = entry.updatedAt ?? entry.date;
      const timestamp = activityDate ? Date.parse(activityDate) : undefined;
      if (timestamp !== undefined && timestamp > now) { futureDated++; continue; }
      if (timestamp !== undefined && timestamp < cutoff) { outsideWindow++; continue; }
      const existing = candidates.get(entry.url);
      if (existing) {
        duplicateEntries++;
        if (!existing.title && entry.title) existing.title = entry.title;
        if (entry.updatedAt && (!existing.updatedAt || entry.updatedAt > existing.updatedAt)) existing.updatedAt = entry.updatedAt;
        existing.sources = [...new Set([...existing.sources, feed.source.id])];
        existing.resourceHints = [...new Set([...existing.resourceHints, ...feed.source.resourceSlugs])];
        // Prefer a known publication time to an update time or an undated entry.
        if (entry.date && (!existing.date || entry.dateKind === 'published' && existing.dateKind !== 'published')) {
          existing.date = entry.date; existing.dateKind = entry.dateKind;
        }
        continue;
      }
      candidates.set(entry.url, { ...entry, sources: [feed.source.id], resourceHints: [...feed.source.resourceSlugs],
        referencedBy: [...(referenced.get(entry.url) ?? [])].sort(),
        ...(publishedByUrl.has(entry.url) ? { publishedEdition: publishedByUrl.get(entry.url) } : {}) });
    }
  }
  const ordered = [...candidates.values()].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.url.localeCompare(b.url));
  return { generatedAt, days, mode, sources: results.map(({entries: _entries, ...result}) => result), candidates: ordered, outsideWindow, futureDated, duplicateEntries };
}

export function summarizeDiscovery(report: DiscoveryReport) {
  return {
    configured: report.sources.length, fetched: report.sources.filter(source => source.state === 'ok').length,
    failed: report.sources.filter(source => source.state === 'needs-review').length,
    notRequested: report.sources.filter(source => source.state === 'not-requested').length,
    newLinks: report.candidates.filter(candidate => !candidate.referencedBy.length && !candidate.publishedEdition).length,
    existingLinks: report.candidates.filter(candidate => candidate.referencedBy.length && !candidate.publishedEdition).length,
    publishedLinks: report.candidates.filter(candidate => candidate.publishedEdition).length,
    untitled: report.candidates.filter(candidate => !candidate.title).length,
    undated: report.candidates.filter(candidate => !candidate.date).length,
    duplicates: report.duplicateEntries, invalidEntries: report.sources.reduce((n, source) => n + source.invalid, 0),
    outsideWindow: report.outsideWindow, futureDated: report.futureDated,
  };
}

export function escapeText(value: string) {
  return value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/[\\`*_{}\[\]()!#|]/gu, '\\$&');
}

/** Link text for human review only. Do not infer a title from untrusted feed bodies. */
export function discoveryLink(item: FeedEntry) {
  const label = item.title || '订阅缺标题，请核对原文 · ' + new URL(item.url).pathname.slice(-96);
  return `[${escapeText(label)}](<${item.url}>)`;
}

export function renderDiscoveryMarkdown(report: DiscoveryReport, queue?: string): string {
  const summary = summarizeDiscovery(report);
  const lines = [
    '# 官方信息源候选更新（待人工复核）', '',
    `生成时间：${report.generatedAt} · 回看 ${report.days} 天 · ${report.mode === 'offline' ? '离线配置校验' : '在线收集'}`, '',
    '**本报告不是已核验行业动态。** 仅收集标题、来源链接、发布时间或更新时间；不访问候选正文、不自动更新资源与核验日期、不发布内容。', '',
    `- 已读取 ${summary.fetched}/${summary.configured} 个订阅源；待处理错误 ${summary.failed}；未请求 ${summary.notRequested}。`,
    `- 尚未引用链接 ${summary.newLinks}；已引用链接 ${summary.existingLinks}；已收录行业动态 ${summary.publishedLinks}；无日期 ${summary.undated}；缺标题 ${summary.untitled}；去重 ${summary.duplicates}。`,
    `- 超出时间范围 ${summary.outsideWindow}；异常未来日期 ${summary.futureDated}；不符合来源范围或格式的条目 ${summary.invalidEntries}。`,
    '', '## 来源状态', '',
    ...report.sources.map(({source, state, invalid, reason}) =>
      `- ${escapeText(source.name)}：${state === 'ok' ? '读取成功' : state === 'needs-review' ? '待复核' : '未请求'}${invalid ? `，忽略 ${invalid} 条无效记录` : ''}${reason ? ` — ${escapeText(reason)}` : ''}`),
  ];
  const resourceCounts = new Map<string, number>();
  let unmatched = 0;
  for (const candidate of report.candidates) {
    const related = new Set([...candidate.resourceHints, ...candidate.referencedBy]);
    if (!related.size) unmatched++;
    for (const slug of related) resourceCounts.set(slug, (resourceCounts.get(slug) ?? 0) + 1);
  }
  lines.push('', '## 按资源归并复核线索', '',
    '同一资源下的多条更新可以集中复核；关联线索不代表该资源已有实质变化。同一候选可能关联多个资源。', '',
    ...[...resourceCounts].sort(([a], [b]) => a.localeCompare(b)).map(([slug, count]) => `- ${slug}：${count} 条`),
    `- 未关联具体资源：${unmatched} 条`);
  if (queue !== undefined) return [...lines, '', queue].join('\n');
  for (const [title, candidates] of [
    ['新链接（待判断是否收录）', report.candidates.filter(candidate => !candidate.referencedBy.length && !candidate.publishedEdition)],
    ['已有引用（核对是否有实质变化）', report.candidates.filter(candidate => candidate.referencedBy.length && !candidate.publishedEdition)],
    ['已收录行业动态（避免重复发布）', report.candidates.filter(candidate => candidate.publishedEdition)],
  ] as const) {
    lines.push('', `## ${title}`, '');
    if (!candidates.length) lines.push('本次没有记录；不能据此判断源站没有更新。');
    for (const candidate of candidates) {
      const date = candidate.date ? `${candidate.date.slice(0, 10)}（${candidate.dateKind === 'published' ? '发布' : '更新'}）` : '日期未提供';
      lines.push(`- ${date} · ${discoveryLink(candidate)} · 来源：${candidate.sources.join('、')}${candidate.resourceHints.length ? ` · 关联线索：${candidate.resourceHints.join('、')}` : ''}${candidate.referencedBy.length ? ` · 已引用：${candidate.referencedBy.join('、')}` : ''}${candidate.publishedEdition ? ` · 收录日期：${candidate.publishedEdition}` : ''}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
