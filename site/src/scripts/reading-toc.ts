import { initReadingTables } from './reading-tables';
import { initReadingMenu } from './reading-menu';
import { initCodeSamples } from './code-samples';
import { activeReadingSection, markReadingSection, tocFragment } from '../lib/reading-toc';

const root = document.querySelector<HTMLElement>('[data-reading-page]');
if (root) {
  initCodeSamples(root);
  initReadingTables(root);
  // Mobile and desktop contents share the same ordered anchors. Resolve each target once.
  const ids = [...new Set([...root.querySelectorAll<HTMLAnchorElement>('[data-reading-toc] a[href^="#"]')]
    .map(link => tocFragment(link.getAttribute('href'))).filter((id): id is string => Boolean(id)))];
  const headings = ids.map(id => document.getElementById(id))
    .filter((heading): heading is HTMLElement => Boolean(heading && root.contains(heading)));
  const updateMenu = initReadingMenu(root, ids);
  let scheduled = false;
  let current: string | undefined;
  function update() {
    scheduled = false;
    if (!root || !headings.length) return;
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const readingLine = Math.max(140, header + 24);
    const scroller = document.scrollingElement ?? document.documentElement;
    const atEnd = scroller.scrollHeight > window.innerHeight && scroller.scrollHeight - scroller.scrollTop - window.innerHeight <= 3;
    const active = activeReadingSection(headings.map(heading => ({ id: heading.id, top: heading.getBoundingClientRect().top })), readingLine, atEnd);
    updateMenu?.(active);
    if (active !== current) {
      current = active;
      markReadingSection(root, active);
      // Keep the active link visible without scrolling the article or stealing focus.
      const link = root.querySelector<HTMLElement>('.toc-sticky [aria-current="location"]');
      const sidebar = link?.closest<HTMLElement>('.toc-sticky');
      if (link && sidebar && sidebar.clientHeight) {
        const pos = link.getBoundingClientRect();
        const box = sidebar.getBoundingClientRect();
        if (pos.top < box.top || pos.bottom > box.bottom) {
          sidebar.scrollTop += pos.top - box.top - box.height / 2;
        }
      }
    }
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('load', schedule);
  if (typeof ResizeObserver === 'function') new ResizeObserver(schedule).observe(root);
  schedule();
}
