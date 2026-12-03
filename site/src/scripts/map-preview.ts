/** Enhance the existing link map without intercepting its native navigation. */
export function initMapPreview(root: HTMLElement) {
  const select = root.querySelector<HTMLSelectElement>('[data-map-select]');
  const status = root.querySelector<HTMLElement>('[data-map-status]');
  const description = root.querySelector<HTMLElement>('[data-map-description]');
  const topicLink = root.querySelector<HTMLAnchorElement>('[data-map-topic-link]');
  const filterLink = root.querySelector<HTMLAnchorElement>('[data-map-filter-link]');
  if (!select || !status || !description || !topicLink || !filterLink) return;
  const options = new Map([...select.options].map(option => [option.value, option]));
  const nodes = [...root.querySelectorAll<HTMLAnchorElement>('[data-map-topic]')];
  let active: string | undefined;
  function activate(slug: string) {
    const option = options.get(slug);
    if (!option || slug === active || !select || !status || !description || !topicLink || !filterLink) return;
    const { title, description: detail, count, scope, topicUrl, filterUrl } = option.dataset;
    if (!title || !detail || !count || !scope || !topicUrl || !filterUrl) return;
    active = slug;
    select.value = slug;
    status.textContent = `${title} · ${count} 条资料 · ${scope}`;
    description.textContent = detail;
    topicLink.href = topicUrl;
    filterLink.href = filterUrl;
    for (const node of nodes) {
      if (node.dataset.mapTopic === slug) node.setAttribute('data-map-active', 'true');
      else node.removeAttribute('data-map-active');
    }
  }
  select.disabled = false;
  activate(select.value || [...options.keys()][0] || '');
  select.addEventListener('change', () => activate(select.value));
  for (const node of nodes) {
    node.addEventListener('focus', () => activate(node.dataset.mapTopic ?? ''));
    node.addEventListener('pointerenter', event => {
      // Touch users can choose from the native select; tapping a map node stays a direct link.
      if (event.pointerType === 'mouse') activate(node.dataset.mapTopic ?? '');
    });
  }
}
