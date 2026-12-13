import { createSearchIndexLoader, isSearchItem, searchItemsForQuery, searchResultExcerpt, type SearchItem } from '../lib/search';

// Some input methods signal the commit key with the legacy 229 value after compositionend.
function composingKey(event: { isComposing: boolean; keyCode?: number }) {
  return event.isComposing || event.keyCode === 229;
}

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
  let composing = false;
  let previousFocus: HTMLElement | null = null;
  let resultLimit = 12;
  const scopes = dialog.querySelector<HTMLElement>('.search-scopes');
  const group = (item:SearchItem) => item.external ? '信息源' : item.category==='站点导航' ? '导航'
    : item.category === '本地实验' || item.url.endsWith('/#exercise') ? '实践'
    : item.url.includes('/topics/') ? '主题' : item.url.includes('/notes/') ? '导览'
    : item.url.includes('/industry/') ? '动态' : item.category === '方案对比' ? '对比' : '资源';
  let scope = '全部';
  function search() {
    if (!items) return;
    const matches = searchItemsForQuery(items, input!.value);
    if (scopes) {
      scopes.hidden = matches.length === 0;
      const focused = scopes.contains(document.activeElement);
      scopes.replaceChildren();
      for (const label of ['全部','资源','主题','导览','实践','对比','动态','信息源','导航']) {
        const count = label==='全部' ? matches.length : matches.filter(m=>group(m)===label).length;
        if (!count) continue;
        const button = document.createElement('button');
        button.type='button';
        button.textContent=label+' '+count;
        button.setAttribute('aria-pressed',String(scope===label));
        button.addEventListener('click',()=>{scope=label; resultLimit=12; search();});
        scopes.append(button);
        if (focused && scope===label) button.focus();
      }
    }
    const filtered = scope==='全部' ? matches : matches.filter(m=>group(m)===scope);
    results!.scrollTop=0;
    const shown = filtered.slice(0, resultLimit);
    results!.replaceChildren();
    shown.forEach(item => {
      const link = document.createElement('a');
      const excerpt = searchResultExcerpt(item, input!.value);
      link.href = item.url;
      if (excerpt.section && !item.external) link.hash = excerpt.section;
      if (!item.external) link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        // A result may be on this page. Release the modal before navigating to its anchor.
        previousFocus = null;
        dialog!.close();
      });
      link.className = 'search-result';
      if (item.external) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `${item.title}（外部网站，新窗口）`);
      }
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
    results!.setAttribute('aria-busy', 'true');
    status!.textContent = '正在加载搜索索引…';
    results!.replaceChildren();
    try {
      items = await getIndex();
      if (dialog!.open && !composing) search();
    } catch {
      if (dialog!.open) {
        status!.textContent = '未能加载搜索索引，请重试';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'search-show-all';
        retry.textContent = '重新加载搜索索引';
        retry.addEventListener('click', () => { input!.focus(); void loadAndSearch(); });
        results!.replaceChildren(retry);
      }
    } finally {
      loading = false;
      results!.setAttribute('aria-busy', 'false');
    }
  }
  function openSearch(event?: Event) {
    document.querySelector<HTMLDialogElement>('#reader-menu[open]')?.close();
    const source = event?.currentTarget as HTMLElement | undefined;
    if (source?.hasAttribute('data-library-query')) input!.value=document.querySelector<HTMLInputElement>('#resource-search')?.value ?? '';
    if (source?.dataset.query !== undefined) input!.value=source.dataset.query;
    scope='全部';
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
  const refresh = () => { scope='全部'; resultLimit = 12; if (items) search(); };
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; refresh(); });
  input.addEventListener('input', event => { if (!composing && !(event as InputEvent).isComposing) refresh(); });
  dialog.addEventListener('keydown', event => {
    // Enter is also used to commit Chinese/Japanese IME candidates; never open a result then.
    if (composing || composingKey(event) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const links = [...results.querySelectorAll<HTMLAnchorElement>('a')];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (!links.length || (at < 0 && document.activeElement !== input)) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); links[Math.min(at + 1, links.length - 1)]?.focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); if (at <= 0) input.focus(); else links[at - 1]?.focus(); }
    if (event.key === 'Enter' && document.activeElement === input) { event.preventDefault(); links[0]?.click(); }
  });
  document.addEventListener('keydown', event => {
    if (!composing && !composingKey(event) && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else if (!document.querySelector('dialog[open]')) openSearch();
    }
  });
}
