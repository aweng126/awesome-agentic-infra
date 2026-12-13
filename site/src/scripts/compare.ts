// All rows and their official references remain readable without JavaScript.
const groups = [...document.querySelectorAll<HTMLElement>('.comparison-group')];
const nav = document.querySelector('.comparison-index');
const toggle = document.querySelector<HTMLButtonElement>('[data-all-roles]');
const cards = document.querySelector<HTMLButtonElement>('[data-table-mode]');
function selectGroup(scroll=false) {
  const selected=groups.find(group=>'#'+group.id===location.hash);
  const all=location.hash==='#all-roles';
  const current=selected ?? groups[0];
  for(const group of groups) {
    group.hidden=!all && group!==current;
    const link=nav?.querySelector(`a[href="#${group.id}"]`);
    if(!all && group===current && link) {
      link.setAttribute('aria-current','true');
      const strip=link.closest('ul');
      if(strip && strip.scrollWidth>strip.clientWidth) {
        strip.scrollLeft+=link.getBoundingClientRect().left-strip.getBoundingClientRect().left-8;
      }
    }
    else link?.removeAttribute('aria-current');
  }
  if(toggle) {
    toggle.hidden=false;
    toggle.textContent=all?'按角色浏览':'展开全部角色';
  }
  if(selected && scroll) {
    selected.scrollIntoView({block:'start',behavior:'instant'});
    selected.focus({preventScroll:true});
  }
}
toggle?.addEventListener('click',()=>{location.hash=location.hash==='#all-roles'?'comparison-index':'all-roles';});
cards?.addEventListener('click',()=>{
  const table=document.querySelector('main')!.classList.toggle('wide');
  cards.textContent=table?'切换为卡片':'切换为表格';
});
window.addEventListener('hashchange',()=>selectGroup(true));
selectGroup(true);
for(const group of groups) {
  const select=group.querySelector<HTMLSelectElement>('[data-dimension]');
  if(!select) continue;
  select.disabled=false;
  const render=()=>{
    const id=select.value;
    for(const row of group.querySelectorAll('tbody tr')){
      const evidence=[...row.querySelectorAll<HTMLElement>('[data-capability]')];
      let found=false;
      for(const item of evidence){
        item.hidden=!!id && item.dataset.capability!==id;
        if(!item.hidden) found=true;
        item.querySelector<HTMLElement>('.scope')!.hidden=!id;
      }
      row.querySelector<HTMLElement>('.unrecorded')!.hidden=found || !id;
      row.querySelector<HTMLElement>('.position')!.hidden=!!id;
    }
  };
  select.addEventListener('change',render);
  render();
}
