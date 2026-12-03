import { createSearchIndexLoader, isSearchItem, searchItemsForQuery, searchResultExcerpt, type SearchItem } from '../lib/search';

export function initGlobalSearch(document: Document, fetchIndex: typeof fetch = fetch) {
  const dialog = document.querySelector<HTMLDialogElement>('#search-dialog');
  const input = document.querySelector<HTMLInputElement>('#global-search');
  const results = document.querySelector<HTMLElement>('#search-results');
  const status = document.querySelector<HTMLElement>('#search-status');
  if (!dialog || !input || !results || !status) return;
  const indexUrl = dialog.dataset.searchIndex;
  const getIndex = createSearchIndexLoader(async () => {
    if (!indexUrl) throw new Error('Missing search index');
    const response = await fetchIndex(indexUrl);
    if (!response.ok) throw new Error('Search index unavailable');
    const data: unknown = await response.json();
    if (!Array.isArray(data) || !data.every(isSearchItem)) throw new Error('Invalid search index');
    return data;
  });
  let items: SearchItem[] | undefined;
  let loading = false;
  let previousFocus: HTMLElement | null = null;
  let resultLimit = 12;
  function search() {
    if (!items) return;
    const filtered = searchItemsForQuery(items, input!.value);
    const shown = filtered.slice(0, resultLimit);
    results!.replaceChildren();
    shown.forEach(item => {
      const link = document.createElement('a');
      link.href = item.url;
      link.className = 'search-result';
      if (item.external) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `${item.title}（外部网站，新窗口）`);
      }
      const excerpt = searchResultExcerpt(item, input!.value);
      const category = document.createElement('span');
      category.className = 'search-result-category';
      category.textContent = excerpt.bodyMatch ? `${item.category} · 正文命中` : item.category;
      const title = document.createElement('strong');
      title.textContent = item.title;
      if (item.external) {
        const arrow = document.createElement('span');
        arrow.textContent = ' ↗';
        arrow.setAttribute('aria-hidden', 'true');
        title.append(arrow);
      }
      const description = document.createElement('p');
      description.textContent = excerpt.text;
      link.append(category, title, description);
      results!.append(link);
    });
    status!.textContent = filtered.length ? `找到 ${filtered.length} 条结果${filtered.length > shown.length ? ` · 显示前 ${shown.length} 条` : ''}` : '没有匹配结果，试试其他关键词';
    if (filtered.length > shown.length) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'search-show-all';
      more.textContent = `显示全部 ${filtered.length} 条结果`;
      more.addEventListener('click', () => {
        const nextIndex = shown.length;
        resultLimit = Number.POSITIVE_INFINITY;
        search();
        results!.querySelectorAll<HTMLAnchorElement>('a')[nextIndex]?.focus();
      });
      results!.append(more);
    }
    if (!shown.length) {
      const message = document.createElement('p');
      message.className = 'search-empty';
      message.textContent = '可以试试「沙箱」「memory」或「MCP」。';
      results!.append(message);
    }
  }
  async function loadAndSearch() {
    if (items) { search(); return; }
    if (loading) return;
    loading = true;
    status!.textContent = '正在加载搜索索引…';
    results!.replaceChildren();
    try {
      items = await getIndex();
      if (dialog!.open) search();
    } catch {
      if (dialog!.open) {
        status!.textContent = '未能加载搜索索引，请重试';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'search-show-all';
        retry.textContent = '重新加载搜索索引';
        retry.addEventListener('click', () => void loadAndSearch());
        results!.replaceChildren(retry);
      }
    } finally {
      loading = false;
    }
  }
  function openSearch() {
    previousFocus = document.activeElement as HTMLElement;
    resultLimit = 12;
    dialog!.showModal();
    input!.focus();
    void loadAndSearch();
  }
  document.querySelectorAll('[data-search-open]').forEach(button => button.addEventListener('click', openSearch));
  document.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => previousFocus?.focus());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  input.addEventListener('input', () => { resultLimit = 12; if (items) search(); });
  dialog.addEventListener('keydown', event => {
    const links = [...results.querySelectorAll<HTMLAnchorElement>('a')];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === 'ArrowDown') { event.preventDefault(); links[Math.min(at + 1, links.length - 1)]?.focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); if (at <= 0) input.focus(); else links[at - 1]?.focus(); }
    if (event.key === 'Enter' && document.activeElement === input) { event.preventDefault(); links[0]?.click(); }
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else openSearch();
    }
  });
}
