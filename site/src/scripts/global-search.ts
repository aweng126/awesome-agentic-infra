import { createSearchIndexLoader, isSearchItem, prepareSearch, searchHighlights, searchResultExcerpt, type SearchItem } from '../lib/search';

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
  const welcome = document.querySelector<HTMLTemplateElement>('#search-start');
  let find: ReturnType<typeof prepareSearch> | undefined;
  let loading = false;
  let composing = false;
  let previousFocus: HTMLElement | null = null;
  let resultLimit = 12;
  const scopes = dialog.querySelector<HTMLElement>('.search-scopes');
  const group = (item:SearchItem) => item.external ? '信息源' : item.category==='站点导航' ? '导航'
    : item.category === '本地实验' || item.category === '成本演练' || item.url.endsWith('/#exercise') ? '实践'
    : item.url.includes('/topics/') ? '主题' : item.url.includes('/notes/') ? '导览'
    : item.url.includes('/industry/') ? '动态' : item.category === '方案对比' ? '对比' : '资源';
  let scope = '全部';
  // Internal links can target a section on the current page. Release the dialog before moving focus.
  results.addEventListener('click', event => {
    const link = (event.target as Element | null)?.closest?.('a');
    if (!link || link.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    previousFocus = null;
    dialog.close();
  });
  function showWelcome() {
    if (!welcome || input!.value.trim()) return false;
    if (scopes) scopes.hidden = true;
    // When loading completes, preserve any link the reader has already focused.
    if (!results!.querySelector('.search-start')) {
      results!.replaceChildren(welcome.content.cloneNode(true));
      results!.scrollTop = 0;
    }
    status!.textContent = '常用入口';
    return true;
  }
  function search() {
    if (!find || showWelcome()) return;
    const matches = find(input!.value);
    const ranges = searchHighlights(input!.value);
    function writeMatch(target: HTMLElement, value: string) {
      let offset = 0;
      for (const [start, end] of ranges(value)) {
        if (start > offset) target.append(value.slice(offset, start));
        const mark = document.createElement('mark');
        mark.textContent = value.slice(start, end);
        target.append(mark);
        offset = end;
      }
      if (offset < value.length) target.append(value.slice(offset));
    }
    if (scopes) {
      scopes.hidden = matches.length === 0;
      const focused = scopes.contains(document.activeElement);
      if (!focused) scopes.scrollLeft = 0;
      scopes.replaceChildren();
      const counts = new Map<string, number>();
      for (const item of matches) {
        const label = group(item);
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
      for (const label of ['全部','资源','主题','导览','实践','对比','动态','信息源','导航']) {
        const count = label === '全部' ? matches.length : counts.get(label);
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
      link.className = 'search-result';
      if (item.external) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `${item.title}（外部网站，新窗口）`);
      }
      const category = document.createElement('span');
      category.className = 'search-result-category';
      category.textContent = item.suggested ? '相关章节 · 按问题推荐' : excerpt.bodyMatch ? `${item.category} · 正文命中` : item.category;
      const title = document.createElement('strong');
      writeMatch(title, item.title);
      if (item.external) {
        const arrow = document.createElement('span');
        arrow.textContent = ' ↗';
        arrow.setAttribute('aria-hidden', 'true');
        title.append(arrow);
      }
      const description = document.createElement('p');
      writeMatch(description, excerpt.text);
      link.append(category, title, description);
      results!.append(link);
    });
    status!.textContent = shown[0]?.suggested ? '没有直接命中，试试相关章节'
      : filtered.length ? `找到 ${filtered.length} 条结果${filtered.length > shown.length ? ` · 显示前 ${shown.length} 条` : ''}` : '没有匹配结果，试试其他关键词';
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
      message.textContent = '试试更短的关键词，如「沙箱」「memory」「MCP」，或问「任务中断后怎么继续」。';
      results!.append(message);
    }
  }
  function showPending() {
    if (showWelcome()) return;
    status!.textContent = '正在加载搜索索引…';
    results!.replaceChildren();
  }
  function showFailure() {
    if (!showWelcome()) results!.replaceChildren();
    status!.textContent = '未能加载搜索索引，请重试';
    if (results!.querySelector('.search-show-all')) return;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'search-show-all';
    retry.textContent = '重新加载搜索索引';
    retry.addEventListener('click', () => { input!.focus(); void loadAndSearch(); });
    results!.prepend(retry);
  }
  async function loadAndSearch() {
    if (find) { search(); return; }
    if (loading) { showPending(); return; }
    loading = true;
    results!.querySelector('.search-show-all')?.remove();
    results!.setAttribute('aria-busy', 'true');
    showPending();
    try {
      find = prepareSearch(await getIndex());
      if (dialog!.open && !composing) search();
    } catch {
      if (dialog!.open) showFailure();
    } finally {
      loading = false;
      results!.setAttribute('aria-busy', 'false');
    }
  }
  // Mobile keyboards can resize the visual viewport without changing CSS viewport units.
  const view = document.defaultView;
  const viewport = view?.visualViewport;
  function fitSearch() {
    const height = viewport?.height ?? view?.innerHeight;
    if (!height) return;
    dialog!.toggleAttribute('data-compact', height <= 520);
    dialog!.style.setProperty('--search-height', Math.floor(height) + 'px');
    const offset = viewport?.scale === 1 ? Math.max(0, viewport.offsetTop) : 0;
    dialog!.style.setProperty('--search-offset', Math.round(offset) + 'px');
  }
  function openSearch(event?: Event) {
    document.querySelector<HTMLDialogElement>('#reader-menu[open]')?.close();
    const source = event?.currentTarget as HTMLElement | undefined;
    if (source?.hasAttribute('data-library-query')) input!.value=document.querySelector<HTMLInputElement>('#resource-search')?.value ?? '';
    if (source?.dataset.query !== undefined) input!.value=source.dataset.query;
    scope='全部';
    previousFocus = document.activeElement as HTMLElement;
    resultLimit = 12;
    fitSearch();
    dialog!.showModal();
    (viewport ?? view)?.addEventListener('resize', fitSearch);
    viewport?.addEventListener('scroll', fitSearch);
    input!.focus();
    void loadAndSearch();
  }
  document.querySelectorAll('[data-search-open]').forEach(button => button.addEventListener('click', openSearch));
  document.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    (viewport ?? view)?.removeEventListener('resize', fitSearch);
    viewport?.removeEventListener('scroll', fitSearch);
    composing = false;
    previousFocus?.focus();
  });
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  const refresh = () => {
    scope='全部';
    resultLimit = 12;
    if (find) search();
    else if (loading) showPending();
    else showFailure();
  };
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
    if (event.key === 'Enter' && document.activeElement === input && input.value.trim()) { event.preventDefault(); links[0]?.click(); }
  });
  document.addEventListener('keydown', event => {
    if (!composing && !composingKey(event) && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else if (!document.querySelector('dialog[open]')) openSearch();
    }
  });
}
