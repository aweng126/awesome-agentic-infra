import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { createFavoritesStore, favoriteStorageKey, parseFavorites } from './favorites';
import { initResourceFavorites } from '../scripts/favorites';

function memoryStorage(initial: string | null = null) {
  let raw = initial;
  return {
    failRead: false,
    failWrite: false,
    getItem(key: string) {
      assert.equal(key, favoriteStorageKey);
      if (this.failRead) throw new Error('denied');
      return raw;
    },
    setItem(key: string, value: string) {
      assert.equal(key, favoriteStorageKey);
      if (this.failWrite) throw new Error('quota');
      raw = value;
    },
  };
}
test('favorites accept only distinct stable slugs and recover from malformed storage', () => {
  for (const value of [null, '', '{', 'null', '{}', '"mem0"']) assert.equal(parseFavorites(value).size, 0);
  assert.deepEqual([...parseFavorites('["mem0","mem0","langgraph",42,null,"https://example.org","../x","<script>","UPPER","-a","a--b"]')], ['mem0', 'langgraph']);
});
test('favorites persist across page instances, merge existing entries, and retain unlisted slugs', () => {
  const storage = memoryStorage('["old-resource"]');
  const first = createFavoritesStore(storage);
  const second = createFavoritesStore(storage);
  assert.deepEqual(first.toggle('mem0'), { ok: true, saved: true });
  assert.deepEqual(second.toggle('langgraph'), { ok: true, saved: true });
  first.refresh();
  assert.equal(first.has('langgraph'), true);
  assert.equal(first.has('old-resource'), true);
  assert.equal(storage.getItem(favoriteStorageKey), '["langgraph","mem0","old-resource"]');
  const reloaded = createFavoritesStore(storage);
  assert.equal(reloaded.has('mem0'), true);
  assert.deepEqual(reloaded.toggle('mem0'), { ok: true, saved: false });
  assert.equal(createFavoritesStore(storage).has('mem0'), false);
  assert.equal(reloaded.has('langgraph'), true);
  assert.deepEqual(reloaded.toggle('../x'), { ok: false });
});
test('storage failures never report an unsaved favorite as persisted', () => {
  const storage = memoryStorage('["mem0"]');
  const store = createFavoritesStore(storage);
  storage.failWrite = true;
  assert.deepEqual(store.toggle('mem0'), { ok: false });
  assert.equal(store.has('mem0'), true);
  assert.deepEqual(store.toggle('langgraph'), { ok: false });
  assert.equal(store.has('langgraph'), false);
  storage.failRead = true;
  store.refresh();
  assert.equal(store.available, false);
  assert.deepEqual(store.toggle('mem0'), { ok: false });
  storage.failRead = storage.failWrite = false;
  store.refresh();
  assert.equal(store.available, true);
  assert.equal(store.has('mem0'), true);
  assert.equal(createFavoritesStore().available, false);
});
test('favorite controls reflect persisted state, external changes, and storage errors', () => {
  const { document } = parseHTML('<main><button data-favorite-toggle data-favorite-slug="mem0" data-favorite-name="Mem0" disabled aria-pressed="false"><span data-favorite-label>收藏</span></button><p data-favorites-status></p><p data-favorites-error hidden></p></main>');
  const storage = memoryStorage();
  const eventTarget = new EventTarget();
  const browser = Object.assign(eventTarget, { localStorage: storage }) as unknown as Window;
  const ui = initResourceFavorites(document, browser);
  const button = document.querySelector<HTMLButtonElement>('button')!;
  const error = document.querySelector<HTMLElement>('[data-favorites-error]')!;
  let updates = 0;
  ui.subscribe(() => { updates++; });
  assert.equal(button.disabled, false);
  button.click();
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(button.textContent, '已收藏');
  assert.equal(button.getAttribute('aria-label'), '已收藏 Mem0');
  assert.equal(ui.has('mem0'), true);
  assert.equal(document.querySelector('[data-favorites-status]')?.textContent, '已收藏：Mem0');
  storage.failWrite = true;
  button.click();
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(error.hidden, false);
  assert.equal(button.getAttribute('aria-label'), '已收藏 Mem0');
  storage.failWrite = false;
  storage.setItem(favoriteStorageKey, '[]');
  eventTarget.dispatchEvent(Object.assign(new Event('storage'), { key: favoriteStorageKey, storageArea: storage }));
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(button.getAttribute('aria-label'), '收藏 Mem0');
  assert.equal(error.hidden, true);
  storage.failRead = true;
  eventTarget.dispatchEvent(new Event('pageshow'));
  assert.equal(button.disabled, true);
  assert.equal(error.hidden, false);
  assert.equal(updates, 4);
});

test('catalog cards with and without a detail link share favorite behavior', () => {
  for (const profile of ['', '<a data-resource-profile-link href="/resource/">详情</a>']) {
    const { document } = parseHTML(`<main><article class="resource-card">${profile}<button data-favorite-toggle data-favorite-slug="sample" data-favorite-name="Sample"><span data-favorite-label></span></button></article></main>`);
    const storage = memoryStorage();
    const browser = Object.assign(new EventTarget(), {localStorage: storage}) as unknown as Window;
    initResourceFavorites(document, browser);
    document.querySelector<HTMLButtonElement>('button')!.click();
    assert.equal(createFavoritesStore(storage).has('sample'), true);
  }
});
