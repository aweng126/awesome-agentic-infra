type Theme = 'dark' | 'neutral';
export interface DiagramEngine {
  initialize(config: {startOnLoad: boolean; securityLevel: 'strict'; theme: Theme; fontFamily: string}): void;
  render(id: string, source: string): Promise<{svg: string}>;
}
type Observe = (targets: readonly HTMLElement[], request: (target: HTMLElement) => void) => void;

function observeNearViewport(targets: readonly HTMLElement[], request: (target: HTMLElement) => void) {
  if (typeof IntersectionObserver !== 'function') {
    targets.forEach(request);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      request(entry.target as HTMLElement);
    }
  }, { rootMargin: '160px 0px' });
  targets.forEach(target => observer.observe(target));
}

/** Keep the lightweight source readable; import Mermaid only as a chart approaches the viewport. */
export function initLazyDiagrams(document: Document, options: {
  observe?: Observe;
  load?: () => Promise<DiagramEngine>;
} = {}) {
  const blocks = [...document.querySelectorAll<HTMLElement>('pre > code.language-mermaid')].map((code, index) => ({
    index, pre: code.parentElement!, source: code.textContent || '',
    requested: false, renderedTheme: undefined as Theme | undefined, failedTheme: undefined as Theme | undefined,
    output: undefined as HTMLElement | undefined,
  }));
  const currentTheme = (): Theme => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'neutral';
  const load = options.load ?? (async () => (await import('mermaid')).default);
  let enginePromise: Promise<DiagramEngine> | undefined;
  let running: Promise<void> | undefined;
  let serial = 0;

  async function drain() {
    while (true) {
      const theme = currentTheme();
      const block = blocks.find(candidate => candidate.requested && candidate.renderedTheme !== theme && candidate.failedTheme !== theme);
      if (!block) return;
      try {
        enginePromise ??= load().catch(error => { enginePromise = undefined; throw error; });
        const engine = await enginePromise;
        if (theme !== currentTheme()) continue;
        engine.initialize({ startOnLoad: false, securityLevel: 'strict', theme, fontFamily:'system-ui, sans-serif' });
        const {svg} = await engine.render(`infra-diagram-${++serial}-${block.index}`, block.source);
        if (theme !== currentTheme()) continue;
        const output = block.output ?? document.createElement('div');
        output.className = 'mermaid-diagram';
        output.tabIndex = 0;
        output.setAttribute('role', 'region');
        output.innerHTML = svg;
        const width = Number(output.querySelector('svg')?.getAttribute('viewBox')?.split(/\s+/u)[2]);
        output.style.setProperty('--chart-width', Math.max(880, width || 0) + 'px');
        const title = output.querySelector('svg > title')?.textContent || '文中示意图';
        output.setAttribute('aria-label', `${title}（可横向滚动）`);
        if (!block.output) {
          const details = document.createElement('details');
          details.className = 'diagram-source';
          const summary = document.createElement('summary');
          summary.textContent = '查看图示源码';
          details.append(summary);
          const bar = document.createElement('div');
          bar.className = 'diagram-tools';
          const zoom = document.createElement('button');
          zoom.type = 'button';
          zoom.className = 'diagram-zoom';
          zoom.textContent = '放大图示';
          zoom.addEventListener('click', () => {
            const full = output.toggleAttribute('data-full');
            zoom.textContent = full ? '适应宽度' : '放大图示';
            output.scrollLeft = 0;
            // An enlarged portrait chart can push the control far below the fold.
            if (output.getBoundingClientRect().top < 0) output.scrollIntoView({ block: 'start' });
          });
          bar.append(zoom, details);
          block.pre.before(output, bar);
          details.append(block.pre);
          block.output = output;
        }
        block.renderedTheme = theme;
        block.failedTheme = undefined;
      } catch {
        // A failed chart must not hide its original, readable source or prevent other charts.
        block.failedTheme = theme;
      }
    }
  }
  const refresh = () => {
    if (!running) running = Promise.resolve().then(drain).finally(() => {
      running = undefined;
      const theme = currentTheme();
      if (blocks.some(block => block.requested && block.renderedTheme !== theme && block.failedTheme !== theme)) void refresh();
    });
    return running;
  };
  if (blocks.length) (options.observe ?? observeNearViewport)(blocks.map(block => block.pre), target => {
    const block = blocks.find(candidate => candidate.pre === target);
    if (!block || block.requested) return;
    block.requested = true;
    void refresh();
  });
  return { refreshTheme: refresh };
}
