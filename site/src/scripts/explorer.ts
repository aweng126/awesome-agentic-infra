import { matchesResource, searchRank } from '../lib/search';
import { parseReadingContext, readingContextKey } from '../lib/reading-context';

import { initResourceFavorites } from './favorites';

const explorer = document.querySelector<HTMLElement>('[data-resource-explorer]');
if (explorer) {
  const input = document.querySelector<HTMLInputElement>('#resource-search')!;
  const topicButtons = [...explorer.querySelectorAll<HTMLButtonElement>('button[data-topic]')];
  const typeButtons = [...explorer.querySelectorAll<HTMLButtonElement>('button[data-type]')];
  const cards = [...explorer.querySelectorAll<HTMLElement>('.resource-card')];
  const list = explorer.querySelector('.resource-list');
  const reset = document.querySelector<HTMLButtonElement>('#reset-filters')!;
  const roleSelect = document.querySelector<HTMLSelectElement>('#resource-role');
  const capabilitySelect = document.querySelector<HTMLSelectElement>('#resource-capability');
  const deliverySelect = document.querySelector<HTMLSelectElement>('#resource-delivery');
  const activeFilters = document.querySelector<HTMLElement>('#active-filters');
  const params = new URLSearchParams(location.search);
  const favorites = initResourceFavorites(explorer);
  const favoriteFilter = explorer.querySelector<HTMLButtonElement>('[data-favorites-filter]');
  const favoriteCount = explorer.querySelector('[data-favorites-count]');
  let favoriteOnly = Boolean(favoriteFilter && params.get('favorites') === '1');
  let topic = topicButtons.some(button => button.dataset.topic === params.get('topic')) ? params.get('topic')! : 'all';
  let type = typeButtons.some(button => button.dataset.type === params.get('type')) ? params.get('type')! : 'all';
  const validOption = (select: HTMLSelectElement | null, key: string) => [...(select?.options ?? [])].some(option => option.value === params.get(key)) ? params.get(key)! : 'all';
  let role = validOption(roleSelect, 'role');
  let delivery = validOption(deliverySelect, 'delivery');
  let capability = validOption(capabilitySelect, 'capability');
  input.value = params.get('q') || '';
  if (roleSelect) roleSelect.value = role;
  if (deliverySelect) deliverySelect.value = delivery;
  if (capabilitySelect) capabilitySelect.value = capability;
  const buttonLabel = (buttons: HTMLButtonElement[], field: 'topic' | 'type', value: string) => {
    const button = buttons.find(button => button.dataset[field] === value);
    return button?.textContent?.replace(/\s*\d+\s*$/u, '').trim() ?? value;
  };
  const more=explorer.querySelector<HTMLButtonElement>('[data-more]');
  const density=explorer.querySelector<HTMLButtonElement>('.density');
  const batch=16;
  let limit=more ? Math.min(cards.length, Math.max(batch, Math.floor(Number(params.get('shown'))) || batch)) : Infinity;
  let lastFilter='';
  let compact=params.get('view')==='compact';
  if(density){
    density.hidden=false;
    density.addEventListener('click',()=>{compact=!compact;update();});
  }
  const advanced=explorer.querySelector<HTMLDetailsElement>('.advanced');
  if(advanced && (role!=='all'|| capability!=='all')) advanced.open=true;
  function update() {
    const key=JSON.stringify([topic,type,input.value,role,delivery,capability,favoriteOnly]);
    if(lastFilter && key!==lastFilter && more) limit=batch;
    lastFilter=key;
    list?.classList.toggle('compact',compact);
    density?.setAttribute('aria-pressed',String(compact));
    // Keep selected values removable even when another facet no longer matches.
    const subset=cards.filter(card=>topic==='all'||card.dataset.topic===topic);
    for(const [select,attr] of [[roleSelect,'role'],[capabilitySelect,'capabilities'],[deliverySelect,'delivery']] as const) {
      if(!select) continue;
      const values=new Set(subset.flatMap(card=>card.dataset[attr]?.split(' ') ?? []));
      for(const option of select.options) {
        option.hidden=option.value!=='all' && option.value!==select.value && !values.has(option.value);
        option.disabled=option.hidden;
      }
      for(const group of select.querySelectorAll('optgroup')) group.hidden=![...group.children].some(el=>!el.hasAttribute('hidden'));
    }
    let count = 0;
    let savedCount = 0;
    let allTopicCount = 0;
    const topicCounts = new Map<string, number>();
    const typeCounts = new Map<string, number>();
    for (const card of cards) {
      const resource = {search:card.dataset.search || '',topic:card.dataset.topic || '',type:card.dataset.type || '',role:card.dataset.role,delivery:card.dataset.delivery,capabilities:(card.dataset.capabilities || '').split(/\s+/u).filter(Boolean)};
      const saved = favorites.has(card.dataset.resourceSlug ?? '');
      if (saved) savedCount++;
      const matchesFavorites = !favoriteOnly || saved;
      const matchesOtherTopicFilters = matchesFavorites && matchesResource(resource,{query:input.value,topic:'all',type,role,delivery,capability});
      if (matchesOtherTopicFilters) {
        allTopicCount++;
        topicCounts.set(resource.topic, (topicCounts.get(resource.topic) || 0) + 1);
      }
      if (matchesFavorites && matchesResource(resource,{query:input.value,topic,type:'all',role,delivery,capability})) {
        typeCounts.set(resource.type, (typeCounts.get(resource.type) || 0) + 1);
      }
      const match = matchesOtherTopicFilters && (topic === 'all' || resource.topic === topic);
      card.hidden = !match;
      const evidence = card.querySelector<HTMLElement>('[data-capability-evidence]');
      if (evidence) {
        let hasVisibleEvidence = false;
        for (const item of evidence.querySelectorAll<HTMLElement>('[data-evidence-capability]')) {
          const show = match && capability !== 'all' && item.dataset.evidenceCapability === capability;
          item.hidden = !show;
          hasVisibleEvidence ||= show;
        }
        evidence.hidden = !hasVisibleEvidence;
      }
      if (match) count++;
    }
    const sorted = [...cards].sort((a,b) => searchRank(b.dataset.title ?? '',input.value)-searchRank(a.dataset.title ?? '',input.value));
    if (list && sorted.some((card, index) => list.children[index] !== card)) sorted.forEach(card => list.append(card));
    if (more) {
      const matches=sorted.filter(card=>!card.hidden);
      const anchor=matches.findIndex(card=>'#'+card.id===location.hash);
      if(anchor>=limit) limit=anchor+1;
      for(const card of matches.slice(limit)) card.hidden=true;
      more.hidden=count<=limit;
      more.textContent=`再看 ${Math.max(0,Math.min(batch,count-limit))} 条 · 已显示 ${Math.min(limit,count)}/${count}`;
    }
    if (favoriteFilter) {
      favoriteFilter.disabled = !favorites.available && !favoriteOnly;
      favoriteFilter.setAttribute('aria-pressed', String(favoriteOnly));
    }
    if (favoriteCount) favoriteCount.textContent = favorites.available ? String(savedCount) : '—';
    const emptyTitle = document.querySelector('#no-results-title');
    const emptyDescription = document.querySelector('#no-results-description');
    if (emptyTitle) emptyTitle.textContent = favoriteOnly && !favorites.available ? '暂时无法读取收藏'
      : favoriteOnly && !savedCount ? '还没有收藏资源' : '还没有找到匹配的资源';
    if (emptyDescription) emptyDescription.textContent = favoriteOnly && !favorites.available ? '请检查浏览器本地存储设置，或查看全部资源。'
      : favoriteOnly && !savedCount ? '查看全部资源，点击资源卡片上的收藏按钮即可保存。' : '试试更短的关键词，或移除部分筛选条件。';
    topicButtons.forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.topic === topic));
      const matches = button.dataset.topic === 'all' ? allTopicCount : topicCounts.get(button.dataset.topic!) || 0;
      button.querySelector<HTMLElement>('[data-topic-count]')!.textContent = String(matches);
    });
    const allTypeCount = [...typeCounts.values()].reduce((sum,value)=>sum+value,0);
    typeButtons.forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.type === type));
      const counter = button.querySelector('[data-type-count]');
      if (counter) counter.textContent = String(button.dataset.type === 'all' ? allTypeCount : typeCounts.get(button.dataset.type!) || 0);
    });
    document.querySelector('#resource-count')!.textContent = `共 ${count} 条资源`;
    document.querySelector<HTMLElement>('#no-results')!.hidden = count !== 0;
    reset.hidden = !favoriteOnly && !input.value && [topic,type,role,delivery,capability].every(value=>value==='all');
    const url = new URL(location.href);
    for (const [key,value] of Object.entries({view:compact?'compact':'',shown:more && limit>batch && count>batch?String(limit):'',favorites:favoriteOnly?'1':'',q:input.value,topic:topic==='all'?'':topic,type:type==='all'?'':type,role:role==='all'?'':role,delivery:delivery==='all'?'':delivery,capability:capability==='all'?'':capability})) {
      if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
    }
    history.replaceState(null,'',url);
    activeFilters?.replaceChildren();
    const chips: {label:string;clear:()=>void}[] = [];
    if(favoriteOnly) chips.push({label:'我的收藏',clear:()=>{favoriteOnly=false;}});
    if(input.value) chips.push({label:`搜索：${input.value}`,clear:()=>{input.value='';}});
    if(topic!=='all') chips.push({label:buttonLabel(topicButtons,'topic',topic),clear:()=>{topic='all';}});
    if(type!=='all') chips.push({label:buttonLabel(typeButtons,'type',type),clear:()=>{type='all';}});
    if(role!=='all') chips.push({label:roleSelect?.selectedOptions[0]?.textContent ?? role,clear:()=>{role='all';if(roleSelect)roleSelect.value='all';}});
    if(delivery!=='all') chips.push({label:deliverySelect?.selectedOptions[0]?.textContent ?? delivery,clear:()=>{delivery='all';if(deliverySelect)deliverySelect.value='all';}});
    if(capability!=='all') chips.push({label:capabilitySelect?.selectedOptions[0]?.textContent ?? capability,clear:()=>{capability='all';if(capabilitySelect)capabilitySelect.value='all';}});
    if(activeFilters) {
      activeFilters.hidden = !chips.length;
      for(const chip of chips) {
        const button=document.createElement('button');button.type='button';button.textContent=`${chip.label} ×`;button.setAttribute('aria-label',`移除筛选：${chip.label}`);
        button.addEventListener('click',()=>{chip.clear();update();input.focus();});activeFilters.append(button);
      }
    }
    const summary=document.querySelector('#filter-summary');
    if(summary) summary.textContent=chips.length?`${chips.length} 项条件 · ${count} 条结果`:`全部资源 · ${count} 条`;
  }
  more?.addEventListener('click',()=>{
    const start=limit;
    limit+=batch;
    update();
    list?.querySelectorAll<HTMLElement>('.resource-card:not([hidden]) h2 a')[start]?.focus();
  });
  if(more) window.addEventListener('hashchange',()=>{
    update();
    cards.find(card=>'#'+card.id===location.hash && !card.hidden)?.scrollIntoView({block:'start'});
  });
  favoriteFilter?.addEventListener('click',()=>{favoriteOnly=!favoriteOnly;update();});
  favorites.subscribe(()=>{
    const focusedCard = document.activeElement?.closest<HTMLElement>('.resource-card');
    update();
    if (focusedCard?.hidden) {
      const next = sortedVisibleFavoriteButton();
      (next ?? favoriteFilter)?.focus();
    }
  });
  function sortedVisibleFavoriteButton() {
    return list?.querySelector<HTMLButtonElement>('.resource-card:not([hidden]) [data-favorite-toggle]:not(:disabled)');
  }
  input.addEventListener('input',update);
  topicButtons.forEach(button=>button.addEventListener('click',()=>{topic=button.dataset.topic!;update();}));
  typeButtons.forEach(button=>button.addEventListener('click',()=>{type=button.dataset.type!;update();}));
  roleSelect?.addEventListener('change',()=>{role=roleSelect.value;update();});
  deliverySelect?.addEventListener('change',()=>{delivery=deliverySelect.value;update();});
  capabilitySelect?.addEventListener('change',()=>{capability=capabilitySelect.value;update();});
  function clear() {favoriteOnly=false;topic='all';type='all';role='all';delivery='all';capability='all';if(capabilitySelect)capabilitySelect.value='all';input.value='';if(roleSelect)roleSelect.value='all';if(deliverySelect)deliverySelect.value='all';update();input.focus();}
  reset.addEventListener('click',clear);
  document.querySelector('[data-reset-all]')?.addEventListener('click',clear);
  update();
  const panel=explorer.querySelector<HTMLDetailsElement>('.filter-panel');
  if(panel && typeof matchMedia==='function') {
    const desktop=matchMedia('(min-width: 761px)');
    const syncPanel=()=>{panel.open=desktop.matches;};syncPanel();desktop.addEventListener('change',syncPanel);
  }
  explorer.querySelectorAll<HTMLAnchorElement>('[data-resource-profile-link]').forEach(link=>link.addEventListener('click',()=>{
    try { sessionStorage.setItem(readingContextKey,JSON.stringify({from:location.pathname+location.search+location.hash,target:new URL(link.href).pathname,scrollY:window.scrollY})); } catch { /* Native browser back remains available. */ }
  }));
  try {
    const context=parseReadingContext(JSON.parse(sessionStorage.getItem(readingContextKey)||'null'),location.origin,location.pathname);
    const referrer=document.referrer?new URL(document.referrer):null;
    if(context && context.from===location.pathname+location.search+location.hash && referrer?.origin===location.origin && referrer.pathname===context.target) {
      requestAnimationFrame(()=>window.scrollTo({top:context.scrollY,behavior:'instant'}));sessionStorage.removeItem(readingContextKey);
    }
  } catch { /* No saved return position. */ }
}
