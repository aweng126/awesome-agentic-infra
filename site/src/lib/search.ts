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
  return rankNormalized(normalize(title), normalize(query));
}

function rankNormalized(name: string, needle: string) {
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
  question?: { groups: string[][]; hint: string };
  body?: string;
  sections?: readonly [number, string][];
  external?: boolean;
};

export function isSearchItem(value: unknown): value is SearchItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SearchItem>;
  return [item.title, item.description, item.category, item.url, item.keywords].every(field => typeof field === 'string')
    && (item.external === undefined || typeof item.external === 'boolean')
    && (item.question === undefined || (item.question != null && typeof item.question.hint === 'string'
      && Array.isArray(item.question.groups) && item.question.groups.length >= 2
      && item.question.groups.every(group => Array.isArray(group) && group.length > 0
        && group.every(token => typeof token === 'string' && token.trim().length > 0))))
    && (item.body === undefined || typeof item.body === 'string')
    && (item.sections === undefined || (Array.isArray(item.sections) && item.sections.every(pair =>
      Array.isArray(pair) && Number.isSafeInteger(pair[0]) && pair[0] >= 0 && typeof pair[1] === 'string')))
    && (item.aliases === undefined || Array.isArray(item.aliases) && item.aliases.every(alias => typeof alias === 'string'));
}

const searchMetadata = (item: SearchItem) =>
  [item.title, ...(item.aliases ?? []), item.keywords, item.description, item.category].join(' ');

function prepare(item: SearchItem) {
  const title = normalize(item.title);
  const aliases = (item.aliases ?? []).map(normalize);
  const fields = [
    [title, 50],
    [aliases.join(' '), 40],
    [normalize(item.keywords), 25],
    [normalize(item.description), 15],
    [normalize(item.category), 10],
    [normalize(item.body ?? ''), 1],
  ] as const;
  return { item, title, aliases, fields };
}

function queryTerms(query: string) {
  const needle = normalize(query);
  return { needle, groups: needle.split(/\s+/u).filter(Boolean).map(variants) };
}

/** Match all terms, then prefer exact titles and aliases to incidental body mentions. */
function score(entry: ReturnType<typeof prepare>, query: ReturnType<typeof queryTerms>): number | null {
  const { needle, groups } = query;
  if (!needle) return 0;
  let sum = 0;
  for (const [term, ...alternatives] of groups) {
    const best = entry.fields.find(([value]) => value.includes(term));
    if (best) sum += best[1];
    else if (alternatives.some(token => entry.fields.some(([value]) => value.includes(token)))) sum += 0.5;
    else return null;
  }
  const titleRank = rankNormalized(entry.title, needle);
  const aliasRank = Math.max(0, ...entry.aliases.map(alias => rankNormalized(alias, needle)));
  return sum / groups.length + Math.max(titleRank * 100, aliasRank * 100 - 10);
}

export function searchItemScore(item: SearchItem, query: string): number | null {
  return score(prepare(item), queryTerms(query));
}

/** The static search index is immutable for this visit. Fold each field just once. */
export function prepareSearch(items: readonly SearchItem[]) {
  const entries = items.map(prepare);
  const suggestions = items.filter(item => item.question && !item.external);
  return (query: string): (SearchItem & { suggested?: boolean })[] => {
    const terms = queryTerms(query);
    if (!terms.needle) return [...items];
    const matches: { item: SearchItem; rating: number }[] = [];
    for (const entry of entries) {
      const rating = score(entry, terms);
      if (rating !== null) matches.push({ item: entry.item, rating });
    }
    if (!matches.length) {
      const text = terms.needle.replace(/\s+/gu, '');
      return suggestions.filter(item => item.question!.groups.every(group =>
        group.some(token => text.includes(token))))
        .map(item => ({ ...item, suggested: true, description: item.question!.hint }));
    }
    return matches.sort((a, b) => b.rating - a.rating).map(({ item }) => item);
  };
}

export function searchItemsForQuery(items: readonly SearchItem[], query: string): SearchItem[] {
  return prepareSearch(items)(query);
}

let graphemes: Intl.Segmenter | undefined;
function segmenter() {
  return graphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
}

/** Produce non-overlapping text ranges, keeping punctuation literal and the displayed text intact. */
export function searchHighlights(query: string) {
  const { groups } = queryTerms(query);
  const tokens = [...new Set(groups.flat())].filter(word => word.length > 1 || /\p{Script=Han}/u.test(word));
  return (original: string) => {
    const normalized = original.normalize('NFKC').toLocaleLowerCase();
    const ranges: [number, number][] = [];
    for (const token of tokens) {
      let from = 0;
      while (from < normalized.length) {
        const start = normalized.indexOf(token, from);
        if (start < 0) break;
        from = start + token.length;
        ranges.push([start, from]);
      }
    }
    // An ellipsis folds to three dots, and a ligature may span multiple letters.
    // Map only the affected labels back to grapheme boundaries in the original text.
    if (ranges.length && normalized.length !== original.length) {
      if (typeof Intl.Segmenter === 'undefined') return [];
      const offsets: number[] = [];
      for (const { segment, index } of segmenter().segment(original)) {
        const length = segment.normalize('NFKC').toLocaleLowerCase().length;
        for (let i = 0; i < length; i++) offsets.push(index);
      }
      if (offsets.length !== normalized.length) return [];
      offsets.push(original.length);
      for (const range of ranges) {
        range[0] = offsets[range[0]];
        while (offsets[range[1] - 1] === offsets[range[1]]) range[1]++;
        range[1] = offsets[range[1]];
      }
    }
    const merged: [number, number][] = [];
    for (const range of ranges.sort(([a], [b]) => a - b)) {
      const last = merged.at(-1);
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push(range);
    }
    return merged;
  };
}

export function searchResultExcerpt(item: SearchItem, query: string): { text: string; bodyMatch: boolean; section?: string } {
  if (!item.body) return { text: item.description, bodyMatch: false };
  const metadata = normalize(searchMetadata(item));
  const terms = queryTerms(query).groups.find(group => !group.some(token => metadata.includes(token)));
  if (!terms) return { text: item.description, bodyMatch: false };
  // Normalize the displayed snippet too, so offsets match full-width and compatibility characters.
  const body = item.body.normalize('NFKC');
  const normalizedBody = body.toLocaleLowerCase();
  const hit = terms.find(token => normalizedBody.includes(token));
  const at = hit ? normalizedBody.indexOf(hit) : -1;
  if (at < 0) return { text: item.description, bodyMatch: false };
  const start = Math.max(0, at - 18);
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
