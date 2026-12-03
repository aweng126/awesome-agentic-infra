// The only persisted data is a set of stable catalog slugs, scoped to this browser.
export const favoriteStorageKey = 'agentic-infra-favorites:v1';
type FavoriteStorage = Pick<Storage, 'getItem' | 'setItem'>;
const validSlug = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 200 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

export function parseFavorites(raw: string | null): Set<string> {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter(validSlug) : []);
  } catch {
    return new Set();
  }
}

export function createFavoritesStore(storage?: FavoriteStorage) {
  let saved = new Set<string>();
  let available = false;
  function refresh() {
    try {
      if (!storage) throw new Error('Storage unavailable');
      saved = parseFavorites(storage.getItem(favoriteStorageKey));
      available = true;
    } catch {
      saved = new Set();
      available = false;
    }
  }
  refresh();
  return {
    get available() { return available; },
    refresh,
    has: (slug: string) => saved.has(slug),
    toggle(slug: string): { ok: true; saved: boolean } | { ok: false } {
      // Re-read before changing one entry, preserving other tabs' updates.
      refresh();
      if (!available || !storage || !validSlug(slug)) return { ok: false };
      const next = new Set(saved);
      const added = !next.delete(slug);
      if (added) next.add(slug);
      try {
        storage.setItem(favoriteStorageKey, JSON.stringify([...next].sort()));
        saved = next;
        return { ok: true, saved: added };
      } catch {
        return { ok: false };
      }
    },
  };
}
