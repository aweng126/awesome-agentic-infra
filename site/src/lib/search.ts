const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().trim();

export function matchesQuery(text: string, query: string): boolean {
  const haystack = normalize(text);
  return normalize(query).split(/\s+/).filter(Boolean).every(word => haystack.includes(word));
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
  external?: boolean;
};

export function isSearchItem(value: unknown): value is SearchItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SearchItem>;
  return [item.title, item.description, item.category, item.url, item.keywords].every(field => typeof field === 'string')
    && (item.external === undefined || typeof item.external === 'boolean')
    && (item.body === undefined || typeof item.body === 'string')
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
    if (!best) return null;
    score += best[1];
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

export function searchResultExcerpt(item: SearchItem, query: string): { text: string; bodyMatch: boolean } {
  if (!item.body || matchesQuery(searchMetadata(item), query)) return { text: item.description, bodyMatch: false };
  const metadata = normalize(searchMetadata(item));
  const term = normalize(query).split(/\s+/u).find(word => word && !metadata.includes(word));
  // Normalize the displayed snippet too, so offsets match full-width and compatibility characters.
  const body = item.body.normalize('NFKC');
  const at = term ? body.toLocaleLowerCase().indexOf(term) : -1;
  if (at < 0) return { text: item.description, bodyMatch: false };
  const start = Math.max(0, at - 35);
  const end = Math.min(body.length, at + term!.length + 100);
  return { text: `${start > 0 ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`, bodyMatch: true };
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
