/** Smallest horizontal adjustment that brings the current link into the scroll viewport. */
export function navigationScrollDelta(viewLeft: number, viewRight: number, linkLeft: number, linkRight: number, inset = 8): number {
  if (viewRight <= viewLeft || linkRight <= linkLeft) return 0;
  if (linkLeft < viewLeft + inset) return linkLeft - viewLeft - inset;
  if (linkRight > viewRight - inset) return linkRight - viewRight + inset;
  return 0;
}

/** Only reveal the current page on initial load and width changes; don't move the document itself. */
export function initMobileNavigation(document: Document, window: Window) {
  const nav = document.querySelector<HTMLElement>('.mobile-nav');
  const active = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
  if (!nav || !active) return;
  let previousWidth = -1;
  const reveal = () => {
    const width = nav.clientWidth;
    if (!width || width === previousWidth) return;
    previousWidth = width;
    const bounds = nav.getBoundingClientRect(), link = active.getBoundingClientRect();
    const delta = navigationScrollDelta(bounds.left, bounds.right, link.left, link.right);
    if (delta) nav.scrollLeft += delta;
  };
  window.addEventListener('resize', reveal, { passive: true });
  window.requestAnimationFrame(reveal);
}
