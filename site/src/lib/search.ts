const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().trim();

// Expand specific reader terms only. Capability filters still require exact evidence IDs.
const relatedTerms = new Map<string,string[]>([
  ['长任务',['持久执行','持久工作流','long-running']],
  ['任务恢复',['检查点','checkpoint','持久执行','恢复执行']],
  ['断点续跑',['检查点','checkpoint','恢复执行']],
  ['沙箱隔离',['执行环境隔离','隔离底座']],
  ['长期记忆',['long-term memory','long term memory']],
  ['工具调用',['tool calling','function calling']],
  ['人工介入',['human-in-the-loop','hitl','人工审批']],
]);
const variants = (term:string) => [term,...(relatedTerms.get(term) ?? [])];

export function matchesQuery(text: string, query: string): boolean {
  const haystack = normalize(text);
  return normalize(query).split(/\s+/).filter(Boolean).every(word => variants(word).some(token=>haystack.includes(token)));
}

/** Rank names ahead of incidental mentions, keeping the original order for ties. */
export function searchRank(title: string, query: string): number {
  const name = normalize(title);
  const needle = normalize(query);
  if (!needle) return 0;
  if (name === needle) return 3;
  if (name.startsWith(needle)) return 2;
  return name.includes(needle) ? 1 : 0;
}

export type SearchItem = {
  title: string;
  description: string;
  category: string;
  url: string;
  keywords: string;
  aliases?: readonly string[];
  body?: string;
  sections?: readonly [number, string][];
  external?: boolean;
};

export function isSearchItem(value: unknown): value is SearchItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SearchItem>;
  return [item.title, item.description, item.category, item.url, item.keywords].every(field => typeof field === 'string')
    && (item.external === undefined || typeof item.external === 'boolean')
    && (item.body === undefined || typeof item.body === 'string')
    && (item.sections === undefined || (Array.isArray(item.sections) && item.sections.every(pair =>
      Array.isArray(pair) && Number.isSafeInteger(pair[0]) && pair[0] >= 0 && typeof pair[1] === 'string')))
    && (item.aliases === undefined || Array.isArray(item.aliases) && item.aliases.every(alias => typeof alias === 'string'));
}

const searchMetadata = (item: SearchItem) =>
  [item.title, ...(item.aliases ?? []), item.keywords, item.description, item.category].join(' ');

/** Match all terms, then prefer exact titles and aliases to incidental body mentions. */
export function searchItemScore(item: SearchItem, query: string): number | null {
  const needle = normalize(query);
  if (!needle) return 0;
  const terms = needle.split(/\s+/u).filter(Boolean);
  const fields = [
    [normalize(item.title), 50],
    [normalize((item.aliases ?? []).join(' ')), 40],
    [normalize(item.keywords), 25],
    [normalize(item.description), 15],
    [normalize(item.category), 10],
    [normalize(item.body ?? ''), 1],
  ] as const;
  let score = 0;
  for (const term of terms) {
    const best = fields.find(([value]) => value.includes(term));
    if (best) score += best[1];
    else if (variants(term).some(token=>fields.some(([value])=>value.includes(token)))) score += 0.5;
    else return null;
  }
  const titleRank = searchRank(item.title, needle);
  const aliasRank = Math.max(0, ...(item.aliases ?? []).map(alias => searchRank(alias, needle)));
  // Whole-name matches outweigh individual token contributions.
  return score / terms.length + Math.max(titleRank * 100, aliasRank * 100 - 10);
}

export function searchItemsForQuery(items: readonly SearchItem[], query: string): SearchItem[] {
  return items.flatMap(item => {
    const score = searchItemScore(item, query);
    return score === null ? [] : [{ item, score }];
  }).sort((a,b) => b.score - a.score).map(({item}) => item);
}

export function searchResultExcerpt(item: SearchItem, query: string): { text: string; bodyMatch: boolean; section?: string } {
  if (!item.body || matchesQuery(searchMetadata(item), query)) return { text: item.description, bodyMatch: false };
  const metadata = normalize(searchMetadata(item));
  const term = normalize(query).split(/\s+/u).find(word => word && !metadata.includes(word));
  // Normalize the displayed snippet too, so offsets match full-width and compatibility characters.
  const body = item.body.normalize('NFKC');
  const normalizedBody = body.toLocaleLowerCase();
  const hit = term && variants(term).find(token=>normalizedBody.includes(token));
  const at = hit ? normalizedBody.indexOf(hit) : -1;
  if (at < 0) return { text: item.description, bodyMatch: false };
  const start = Math.max(0, at - 35);
  const end = Math.min(body.length, at + hit!.length + 100);
  const section = item.sections?.findLast(([offset]) => offset <= at)?.[1];
  return { text: `${start > 0 ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`, bodyMatch: true, ...(section ? {section} : {}) };
}

/** Share a single in-flight request; retain success for this page and allow retry on failure. */
export function createSearchIndexLoader(load: () => Promise<SearchItem[]>) {
  let pending: Promise<SearchItem[]> | undefined;
  return () => {
    pending ??= Promise.resolve().then(load).catch(error => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

export function matchesResource(resource: {search:string;topic:string;type:string;role?:string;delivery?:string;capabilities?:readonly string[]}, filters: {query:string;topic:string;type:string;role?:string;delivery?:string;capability?:string}): boolean {
  return (filters.topic === 'all' || resource.topic === filters.topic)
    && (filters.type === 'all' || resource.type === filters.type)
    && (!filters.role || filters.role === 'all' || resource.role === filters.role)
    && (!filters.delivery || filters.delivery === 'all' || resource.delivery === filters.delivery)
    && (!filters.capability || filters.capability === 'all' || resource.capabilities?.includes(filters.capability) === true)
    && matchesQuery(resource.search, filters.query);
}
