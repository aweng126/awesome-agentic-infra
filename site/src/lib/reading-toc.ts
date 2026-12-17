/** A stable reading position, independent of URL history and anchor navigation. */
export function activeReadingSection(
  headings: readonly { id: string; top: number }[],
  readingLine: number,
  atEnd = false,
): string | undefined {
  if (atEnd) return headings.at(-1)?.id;
  let active: string | undefined;
  for (const heading of headings) {
    if (heading.top > readingLine) break;
    active = heading.id;
  }
  return active;
}

export function tocFragment(href: string | null): string | undefined {
  if (!href?.startsWith('#') || href.length <= 1) return undefined;
  try { return decodeURIComponent(href.slice(1)); } catch { return undefined; }
}

/** Synchronize equivalent desktop/mobile contents links without changing focus or the URL. */
export function markReadingSection(root: ParentNode, active: string | undefined) {
  for (const link of root.querySelectorAll<HTMLAnchorElement>(':is([data-reading-toc], [data-reading-path]) a[href^="#"]')) {
    if (active && tocFragment(link.getAttribute('href')) === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
