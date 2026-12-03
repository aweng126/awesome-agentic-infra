/** Filter published editorial entries without changing their dates or stable permalinks. */
export function initIndustryFilter(root: HTMLElement, browser: Window = window) {
  const select = root.querySelector<HTMLSelectElement>('#industry-topic-filter');
  if (!select) return;
  const sections = [...root.querySelectorAll<HTMLElement>('.industry-edition')];
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-industry-edition-link]')];
  const index = root.querySelector<HTMLElement>('.industry-edition-index');
  const total = root.querySelector<HTMLElement>('[data-industry-result-count]');
  const empty = root.querySelector<HTMLElement>('[data-industry-empty]');
  const resets = [...root.querySelectorAll<HTMLButtonElement>('[data-industry-reset]')];
  const validTopics = new Set([...select.options].map(option => option.value));

  function render(topic: string) {
    let count = 0;
    for (const section of sections) {
      let editionCount = 0;
      for (const item of section.querySelectorAll<HTMLElement>('[data-industry-topic]')) {
        item.hidden = topic !== 'all' && item.dataset.industryTopic !== topic;
        if (!item.hidden) editionCount++;
      }
      section.hidden = editionCount === 0;
      const link = links.find(link => link.dataset.industryEditionLink === section.id);
      if (link) link.hidden = section.hidden;
      for (const counter of [section, link]) {
        const label = counter?.querySelector('[data-industry-edition-count]');
        if (label) label.textContent = String(editionCount);
      }
      count += editionCount;
    }
    select!.value = topic;
    if (total) total.textContent = `共 ${count} 条动态`;
    if (index) index.hidden = count === 0;
    if (empty) empty.hidden = count !== 0;
    for (const reset of resets) reset.hidden = topic === 'all';
  }

  function replace(topic: string, clearHash = false) {
    const url = new URL(browser.location.href);
    if (topic === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', topic);
    if (clearHash) url.hash = '';
    if (url.href !== browser.location.href) browser.history.replaceState(browser.history.state, '', url);
  }

  function readLocation() {
    const url = new URL(browser.location.href);
    const requested = url.searchParams.get('topic');
    let topic = requested && validTopics.has(requested) ? requested : 'all';
    // A direct article/edition anchor takes precedence over an incompatible filter.
    let target: HTMLElement | null = null;
    try { target = root.ownerDocument.getElementById(decodeURIComponent(url.hash.slice(1))); } catch { /* Malformed fragments are ignored. */ }
    const targetSection = target?.closest<HTMLElement>('.industry-edition');
    if (targetSection && root.contains(targetSection)) {
      const article = target?.closest<HTMLElement>('[data-industry-topic]');
      if (topic !== 'all' && (article
        ? article.dataset.industryTopic !== topic
        : ![...targetSection.querySelectorAll<HTMLElement>('[data-industry-topic]')].some(item => item.dataset.industryTopic === topic))) topic = 'all';
    }
    const wasHidden = Boolean(target?.closest('[hidden]'));
    render(topic);
    replace(topic);
    if (wasHidden && target && !target.closest('[hidden]')) target.scrollIntoView({ block: 'start' });
  }

  select.disabled = false;
  select.addEventListener('change', () => {
    const topic = validTopics.has(select.value) ? select.value : 'all';
    render(topic);
    replace(topic, true);
  });
  for (const reset of resets) reset.addEventListener('click', () => {
    render('all');
    replace('all', true);
    select.focus();
  });
  browser.addEventListener('hashchange', readLocation);
  browser.addEventListener('popstate', readLocation);
  readLocation();
}

if (typeof document !== 'undefined') {
  const root = document.querySelector<HTMLElement>('[data-industry-filter-root]');
  if (root) initIndustryFilter(root);
}
