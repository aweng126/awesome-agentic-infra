export function initDiagramViewer(doc: Document) {
  const modal = doc.querySelector<HTMLDialogElement>('#diagram-viewer');
  if (!modal?.showModal) return;
  const canvas = modal.querySelector<HTMLElement>('.viewer-canvas')!;
  const title = modal.querySelector<HTMLElement>('#diagram-title')!;
  const output = modal.querySelector('output')!;
  const smaller = modal.querySelector<HTMLButtonElement>('[data-smaller]')!;
  const larger = modal.querySelector<HTMLButtonElement>('[data-larger]')!;
  const fit = modal.querySelector<HTMLButtonElement>('[data-fit]')!;
  let current: { box: HTMLElement; button: HTMLButtonElement; svg: SVGSVGElement } | undefined;
  let scale = 1;
  const minimum = 0.25;
  const maximum = 3;

  function resize(target: number | 'fit', reset = false) {
    if (!current) return;
    const { width, height } = current.svg.viewBox.baseVal;
    const { clientWidth, clientHeight, scrollWidth, scrollHeight, scrollLeft, scrollTop } = canvas;
    const x = (scrollLeft + clientWidth / 2) / scrollWidth;
    const y = (scrollTop + clientHeight / 2) / scrollHeight;
    scale = target === 'fit'
      ? Math.min(maximum, (clientWidth - 2) / width, (clientHeight - 2) / height)
      : Math.max(minimum, Math.min(maximum, target));
    current.svg.style.width = Math.floor(width * scale) + 'px';
    output.value = Math.round(scale * 100) + '%';
    fit.setAttribute('aria-pressed', String(target === 'fit'));
    larger.disabled = scale >= maximum;
    smaller.disabled = scale <= minimum;
    // Keep the same point in view when the reader changes scale.
    canvas.scrollLeft = reset ? 0 : x * canvas.scrollWidth - clientWidth / 2;
    canvas.scrollTop = reset ? 0 : y * canvas.scrollHeight - clientHeight / 2;
    if (reset && canvas.scrollWidth > clientWidth) {
      const [first] = [...current.svg.querySelectorAll('[data-part="node"]')]
        .map(node => node.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      if (first) canvas.scrollLeft = first.left + first.width / 2 - canvas.getBoundingClientRect().left - clientWidth / 2;
    }
  }

  for (const figure of doc.querySelectorAll<HTMLElement>('.article-diagram')) {
    const box = figure.querySelector<HTMLElement>('.mermaid-diagram');
    const button = figure.querySelector<HTMLButtonElement>('.diagram-zoom');
    const svg = box?.querySelector('svg');
    if (!button || !box || !svg) continue;
    button.hidden = false;
    const open = () => {
      if (current) return;
      current = { box, button, svg };
      title.textContent = svg.getAttribute('aria-label');
      // Move, never duplicate, SVG marker IDs. Keep the article's original height.
      box.style.height = box.offsetHeight + 'px';
      canvas.append(svg);
      modal.showModal();
      resize(1.25, true);
      canvas.focus({preventScroll: true});
    };
    button.addEventListener('click', open);
    box.addEventListener('click', open);
  }

  smaller.addEventListener('click', () => resize(scale - 0.25));
  larger.addEventListener('click', () => resize(scale + 0.25));
  fit.addEventListener('click', () => resize('fit'));
  modal.querySelector('[data-dismiss]')!.addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') resize(scale + 0.25);
    else if (event.key === '-') resize(scale - 0.25);
    else if (event.key === '0') resize('fit');
    else return;
    event.preventDefault();
  });
  modal.addEventListener('close', () => {
    if (!current) return;
    const { box, button, svg } = current;
    svg.style.removeProperty('width');
    box.append(svg);
    box.style.removeProperty('height');
    button.focus({preventScroll:true});
    current = undefined;
  });
  doc.defaultView?.addEventListener('resize', () => {
    if (modal.open && fit.getAttribute('aria-pressed') === 'true') resize('fit');
  });
}
