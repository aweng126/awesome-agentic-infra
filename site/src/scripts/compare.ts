// HTML contains every project, source and walkthrough even when JS is unavailable.
const groups = [...document.querySelectorAll<HTMLElement>('.comparison-group')];
const nav = document.querySelector<HTMLElement>('.comparison-index')!;
const picker = nav.querySelector<HTMLSelectElement>('[data-role-picker]')!;
const toggle = nav.querySelector<HTMLButtonElement>('[data-all-roles]')!;
const cards = nav.querySelector<HTMLButtonElement>('[data-table-mode]')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
let current = groups[0];
let expanded = false;

function writeFilters(url: URL, group?: HTMLElement) {
  const id = group?.querySelector<HTMLSelectElement>('[data-dimension]')?.value;
  if (id) url.searchParams.set('dimension', id);
  else url.searchParams.delete('dimension');
  if (id && group?.querySelector<HTMLInputElement>('[data-evidence-only]')?.checked) {
    url.searchParams.set('recorded', '1');
  } else url.searchParams.delete('recorded');
}

function setupGroup(group: HTMLElement) {
  const select = group.querySelector<HTMLSelectElement>('[data-dimension]')!;
  const only = group.querySelector<HTMLInputElement>('[data-evidence-only]')!;
  const notice = group.querySelector<HTMLElement>('[data-dimension-notice]')!;
  const checks = [...group.querySelectorAll<HTMLButtonElement>('[data-check]')];
  const rows = [...group.querySelectorAll<HTMLTableRowElement>('tbody tr')].map(row => ({
    row,
    position: row.querySelector<HTMLElement>('.position')!,
    unrecorded: row.querySelector<HTMLElement>('.unrecorded')!,
    evidence: [...row.querySelectorAll<HTMLElement>('[data-capability]')].map(item => ({
      item, scope: item.querySelector<HTMLElement>('.scope')!,
    })),
  }));

  function render(save: boolean) {
    const id = select.value;
    let recorded = 0;
    for (const { row, position, unrecorded, evidence } of rows) {
      let found = false;
      for (const { item, scope } of evidence) {
        item.hidden = !!id && item.dataset.capability !== id;
        if (!item.hidden) found = true;
        scope.hidden = !id;
      }
      if (found) recorded++;
      row.hidden = !!id && only.checked && !found;
      position.hidden = !!id;
      unrecorded.hidden = !id || found;
    }
    const partial = !!id && recorded < rows.length;
    if (!partial) only.checked = false;
    group.querySelector<HTMLElement>('[data-evidence-label]')!.hidden = !partial;
    for (const check of checks) check.setAttribute('aria-pressed', String(check.dataset.check === id));
    const count = recorded + ' / ' + rows.length + ' 项有记录';
    notice.textContent = !id ? '能力名称可查看官方依据，未记录不代表不支持。'
      : !partial ? count + '，请留意适用范围。'
      : count + (only.checked ? '，其余已隐藏。' : '，未记录不代表不支持。');

    // In the all-roles overview every table can be explored independently.
    if (save && !expanded) {
      const url = new URL(location.href);
      url.hash = group.id;
      writeFilters(url, group);
      history.replaceState(history.state, '', url);
    }
  }

  group.querySelector<HTMLAnchorElement>('.return-index')?.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The index is a scroll target. Keep the active role and dimension in the URL.
    event.preventDefault();
    nav.scrollIntoView({ block: 'start', behavior: 'instant' });
    nav.focus({ preventScroll: true });
  });
  for (const check of checks) {
    check.hidden = false;
    check.addEventListener('click', () => {
      select.value = check.dataset.check!;
      render(true);
      select.focus({ preventScroll: true });
      group.querySelector('[data-dimension-bar]')!.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }
  select.addEventListener('change', () => render(true));
  only.addEventListener('change', () => render(true));
  group.querySelector<HTMLElement>('[data-dimension-bar]')!.hidden = false;
  render(false);
  return (params: URLSearchParams) => {
    select.value = params.get('dimension') || '';
    if (select.selectedIndex === -1) select.selectedIndex = 0;
    only.checked = params.get('recorded') === '1';
    render(false);
  };
}

const restore = new Map(groups.map(group => [group, setupGroup(group)]));
function display(scroll: boolean, initial = false) {
  const selected = groups.find(group => '#' + group.id === location.hash);
  if (!initial && location.hash && !selected && location.hash !== '#all-roles') return;
  expanded = location.hash === '#all-roles';
  if (!expanded) current = selected ?? groups[0];
  for (const group of groups) group.hidden = !expanded && group !== current;
  for (const link of links) {
    if (!expanded && link.hash === '#' + current.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  picker.value = expanded ? 'all' : current.id.slice('role-'.length);
  toggle.textContent = expanded ? '按角色浏览' : '展开全部角色';
  if (!expanded) restore.get(current)?.(new URLSearchParams(location.search));
  if (scroll && (expanded || selected)) {
    const target = expanded ? nav : current;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
    target.focus({ preventScroll: true });
  }
}

function navigate(group?: HTMLElement) {
  const url = new URL(location.href);
  url.hash = group?.id ?? 'all-roles';
  writeFilters(url, group);
  if (url.href !== location.href) history.pushState(null, '', url);
  display(true);
}

for (const link of links) link.addEventListener('click', event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(groups.find(group => '#' + group.id === link.hash));
});
picker.addEventListener('change', () => navigate(groups.find(group => group.id === 'role-' + picker.value)));
toggle.addEventListener('click', () => navigate(expanded ? current : undefined));
cards.addEventListener('click', () => {
  const table = document.querySelector('main')!.classList.toggle('wide');
  cards.textContent = table ? '切换为卡片' : '切换为表格';
});
nav.tabIndex = -1;
picker.hidden = toggle.hidden = cards.hidden = false;
window.addEventListener('popstate', () => display(false));
window.addEventListener('hashchange', () => display(true));
display(true, true);
