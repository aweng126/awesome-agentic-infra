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

  const timeline = root.querySelector<HTMLAnchorElement>('[data-industry-timeline]');
  const query = root.querySelector<HTMLInputElement>('#industry-query');
  const kind = root.querySelector<HTMLSelectElement>('#industry-kind');
  const month = root.querySelector<HTMLSelectElement>('#industry-month');
  const practice = root.querySelector<HTMLInputElement>('#industry-practice');
  const toggle = root.querySelector<HTMLButtonElement>('[data-filter-toggle]');
  const activeCount = root.querySelector<HTMLElement>('[data-filter-active]');
  const controls = {q:query,kind,month};
  const searchable=new Map([...root.querySelectorAll<HTMLElement>('[data-industry-topic]')].map(item=>[
    item, (item.textContent+' '+(item.dataset.host??'')).normalize('NFKC').toLowerCase(),
  ]));
  function render(topic: string) {
    const terms=(query?.value??'').normalize('NFKC').trim().toLowerCase().split(/\s+/u);
    const filtered = topic !== 'all' || !!query?.value || !!practice?.checked ||
      (!!month && month.value !== 'all') || (!!kind && kind.value !== 'all');
    let count = 0;
    for (const section of sections) {
      let editionCount = 0;
      for (const item of section.querySelectorAll<HTMLElement>('[data-industry-topic]')) {
        const advice = item.querySelector<HTMLDetailsElement>('[data-industry-practice]');
        if (advice) advice.open = !!practice?.checked || !!query?.value.trim();
        item.hidden = (!!practice?.checked && !advice)
          || (topic !== 'all' && item.dataset.industryTopic !== topic)
          || (!!kind && kind.value!=='all' && item.dataset.kind!==kind.value)
          || (!!month && month.value!=='all' && item.dataset.month!==month.value)
          || !terms.every(term=>searchable.get(item)!.includes(term));
        if (!item.hidden) editionCount++;
      }
      section.hidden = editionCount === 0;
      const archive=section.querySelector('details');
      if (archive) archive.open = section === sections[0] || filtered;
      const link = links.find(link => link.dataset.industryEditionLink === section.id);
      if (link) link.hidden = section.hidden;
      for (const counter of [section, link]) {
        const label = counter?.querySelector('[data-industry-edition-count]');
        if (label) label.textContent = String(editionCount);
      }
      count += editionCount;
    }
    select!.value = topic;
    if (timeline) {
      const chapter = select!.selectedOptions[0]?.dataset.chapter;
      timeline.hash = chapter ?? 'timeline';
      timeline.querySelector('span')!.textContent = chapter ? chapter + '的演进' : '技术演进脉络';
    }
    if (activeCount) {
      const selected = [select, kind, month].filter(control => control && control.value !== 'all').length;
      activeCount.textContent = selected ? String(selected) : '';
    }
    if (total) total.textContent = `共 ${count} 条动态`;
    if (index) index.hidden = count === 0;
    if (empty) empty.hidden = count !== 0;
    for (const reset of resets) reset.hidden = !filtered;
  }

  function replace(topic: string, clearHash = false) {
    const url = new URL(browser.location.href);
    if (topic === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', topic);
    for(const [key,control] of Object.entries(controls)){
      if(!control) continue;
      if(control.value && (key==='q' || control.value!=='all')) url.searchParams.set(key,control.value);
      else url.searchParams.delete(key);
    }
    if (practice?.checked) url.searchParams.set('practice', '1');
    else url.searchParams.delete('practice');
    if (clearHash) url.hash = '';
    if (url.href !== browser.location.href) browser.history.replaceState(browser.history.state, '', url);
  }

  function readLocation() {
    const url = new URL(browser.location.href);
    if (practice) practice.checked = url.searchParams.get('practice') === '1';
    if(query) query.value=url.searchParams.get('q')??'';
    for(const [key,control] of [['month',month],['kind',kind]] as const){
      const value=url.searchParams.get(key);
      if(control) control.value=value && [...control.options].some(o=>o.value===value)?value:'all';
    }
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
    if(targetSection && target?.closest('[hidden]')){
      clearExtra();
      render(topic);
    }
    const archive=targetSection?.querySelector('details');
    if(archive) archive.open=true;
    const advice = target?.closest('[data-industry-topic]')?.querySelector<HTMLDetailsElement>('[data-industry-practice]');
    if (advice) advice.open = true;
    replace(topic);
    if ((wasHidden || archive) && target && !target.closest('[hidden]')) target.scrollIntoView({ block: 'start' });
  }

  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
    });
  }
  if (practice) {
    practice.disabled = false;
    practice.addEventListener('change', () => {
      render(select.value);
      replace(select.value, true);
    });
  }
  function clearExtra(){
    if (practice) practice.checked = false;
    if(query) query.value='';
    if(kind) kind.value='all';
    if(month) month.value='all';
  }
  for(const [key,control] of Object.entries(controls)){
    if(!control) continue;
    control.disabled=false;
    control.addEventListener(key==='q'?'input':'change',()=>{render(select.value);replace(select.value,true);});
  }
  for (const link of links) link.addEventListener('click',()=>{
    const archive=sections.find(s=>s.id===link.dataset.industryEditionLink)?.querySelector('details');
    if(archive) archive.open=true;
  });
  select.disabled = false;
  select.addEventListener('change', () => {
    const topic = validTopics.has(select.value) ? select.value : 'all';
    render(topic);
    replace(topic, true);
  });
  for (const reset of resets) reset.addEventListener('click', () => {
    clearExtra();
    render('all');
    replace('all', true);
    if (toggle && !select.clientWidth) toggle.setAttribute('aria-expanded', 'true');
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
