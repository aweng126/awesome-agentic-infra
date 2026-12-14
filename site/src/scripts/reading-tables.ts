/** Offer an alternative layout for wide Markdown tables without cloning links or hiding data. */
export function initReadingTables(root: HTMLElement) {
  const regions = root.querySelectorAll<HTMLElement>('.prose .prose-table-scroll');
  if (!regions.length) return;
  const tables: { region: HTMLElement; tools: HTMLElement }[] = [];
  const measure = () => {
    const visible = tables.map(({ region }) => region.hasAttribute('data-rows') || region.scrollWidth > region.clientWidth + 1);
    tables.forEach(({ tools, region }, i) => {
      if (!visible[i] && tools.contains(document.activeElement)) region.focus({ preventScroll: true });
      tools.hidden = !visible[i];
    });
  };

  for (const [index, region] of regions.entries()) {
    const table = region.querySelector('table');
    const head = table?.tHead;
    if (!table || !head || head.rows.length !== 1 || table.tBodies.length !== 1 || head.querySelector('a,button')) continue;
    const columns = [...head.rows[0].cells].map(th => th.textContent?.trim());
    const rows = [...table.tBodies[0].rows];
    if (!columns.length || columns.some(label => !label) || !rows.length ||
      rows.some(row => row.cells.length !== columns.length)) continue;

    const name = '表格 ' + (index + 1);
    const scrollLabel = region.getAttribute('aria-label') || name;
    const tools = document.createElement('div');
    tools.className = 'reading-table-tools';
    tools.hidden = true;
    const hint = document.createElement('span');
    const button = document.createElement('button');
    button.type = 'button';
    if (!region.id) {
      let id = 'reading-table-' + (index + 1);
      while (document.getElementById(id)) id += '-body';
      region.id = id;
    }
    button.setAttribute('aria-controls', region.id);
    const sync = (stacked: boolean) => {
      hint.textContent = stacked ? rows.length + ' 行 · 逐行显示' : columns.length + ' 列 · 可横向滚动';
      button.textContent = stacked ? '查看原表' : '逐行阅读';
      button.setAttribute('aria-label', button.textContent + '，' + name);
    };
    sync(false);
    tools.append(hint, button);
    region.before(tools);
    tables.push({ region, tools });

    let scrollLeft = 0;
    let prepared = false;
    button.addEventListener('click', () => {
      const stacked = !region.hasAttribute('data-rows');
      if (stacked) scrollLeft = region.scrollLeft;
      if (!prepared) {
        // CSS grid can erase implied table semantics in some accessibility trees.
        table.setAttribute('role', 'table');
        head.setAttribute('role', 'rowgroup');
        head.rows[0].setAttribute('role', 'row');
        for (const cell of head.rows[0].cells) cell.setAttribute('role', 'columnheader');
        table.tBodies[0].setAttribute('role', 'rowgroup');
        for (const row of rows) {
          row.setAttribute('role', 'row');
          for (const cell of row.cells) {
            cell.setAttribute('role', 'cell');
            const label = document.createElement('span');
            label.className = 'reading-field';
            label.setAttribute('aria-hidden', 'true');
            label.textContent = columns[cell.cellIndex]!;
            const value = document.createElement('span');
            value.append(...cell.childNodes);
            cell.append(label, value);
          }
        }
        prepared = true;
      }
      region.toggleAttribute('data-rows', stacked);
      region.tabIndex = stacked ? -1 : 0;
      region.setAttribute('aria-label', stacked ? name + '（逐行显示）' : scrollLabel);
      region.scrollLeft = stacked ? 0 : scrollLeft;
      sync(stacked);
      measure();
    });
  }
  measure();
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(measure);
    for (const { region } of tables) {
      observer.observe(region);
      observer.observe(region.querySelector('table')!);
    }
  } else {
    window.addEventListener('resize', measure);
  }
}
