import { createFavoritesStore, favoriteStorageKey } from '../lib/favorites';

export function initResourceFavorites(root: ParentNode, browser: Window | undefined = typeof window === 'undefined' ? undefined : window) {
  let storage: Storage | undefined;
  try { storage = browser?.localStorage; } catch { /* Storage can be denied by browser policy. */ }
  const store = createFavoritesStore(storage);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-favorite-toggle]')];
  const status = root.querySelector<HTMLElement>('[data-favorites-status]');
  const error = root.querySelector<HTMLElement>('[data-favorites-error]');
  const listeners = new Set<() => void>();

  function render(failed = false) {
    for (const button of buttons) {
      const saved = store.has(button.dataset.favoriteSlug ?? '');
      button.disabled = !store.available;
      button.setAttribute('aria-pressed', String(saved));
      button.title = saved ? '取消收藏' : '收藏资源';
      const text = saved ? '已收藏' : '收藏';
      const label = button.querySelector('[data-favorite-label]');
      if (label) label.textContent = text;
      button.setAttribute('aria-label', [text, button.dataset.favoriteName].join(' ').trim());
    }
    if (error) {
      error.hidden = store.available && !failed;
      error.textContent = !store.available
        ? '浏览器本地存储不可用，暂时无法收藏资源。'
        : failed ? '未能保存本次收藏变更，请检查浏览器存储设置后重试。' : '';
    }
    listeners.forEach(listener => listener());
  }

  for (const button of buttons) button.addEventListener('click', () => {
    const result = store.toggle(button.dataset.favoriteSlug ?? '');
    if (status) status.textContent = result.ok
      ? `${result.saved ? '已收藏' : '已取消收藏'}：${button.dataset.favoriteName}` : '';
    render(!result.ok);
  });
  function refresh() { store.refresh(); render(); }
  browser?.addEventListener('storage', event => {
    if (event.storageArea === storage && (event.key === favoriteStorageKey || event.key === null)) refresh();
  });
  browser?.addEventListener('pageshow', refresh);
  render();
  return {
    has: store.has,
    get available() { return store.available; },
    subscribe(listener: () => void) { listeners.add(listener); },
  };
}
