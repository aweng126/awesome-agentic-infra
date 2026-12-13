import { tocFragment } from '../lib/reading-toc';

/** Keep the inline contents usable without scripts. Use the header's existing space inside an article. */
export function initReadingMenu(root: HTMLElement, ids: string[]) {
  const button = document.querySelector<HTMLButtonElement>('.reader-open');
  const position = button?.querySelector('[data-reader-position]');
  const dialog = document.querySelector<HTMLDialogElement>('#reader-menu');
  const actions = document.querySelector('.header-actions');
  const list = root.querySelector('#page-toc ul');
  const nav = dialog?.querySelector('nav');
  if (!button || !position || !actions || !dialog?.showModal || !nav || !list) return;
  const titles = new Map([...list.querySelectorAll('a[href]')].map(link =>
    [tocFragment(link.getAttribute('href')), link.textContent?.trim()] as const));
  const mobile = window.matchMedia('(max-width: 900px)');
  actions.before(button);

  button.addEventListener('click', () => {
    // Clone on demand, after the current link has been marked. Never move a focused in-page link.
    nav.replaceChildren(list.cloneNode(true));
    dialog.showModal();
    const current = nav.querySelector<HTMLElement>('[aria-current="location"]');
    if (current) {
      current.focus({ preventScroll: true });
      current.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else nav.scrollTop = 0;
  });
  dialog.querySelector('[data-reader-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientY < box.top || event.clientX < box.left || event.clientX > box.right) dialog.close();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest('a');
    if (!link) return;
    const id = tocFragment(link.getAttribute('href'));
    const target = id && document.getElementById(id);
    dialog.close();
    // Let the browser handle the fragment and history, including repeat visits.
    if (target && root.contains(target)) {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });

  let previous: string | undefined;
  return (active: string | undefined) => {
    const hidden = !mobile.matches || !active;
    if (button.hidden !== hidden) button.hidden = hidden;
    if (hidden && dialog.open) dialog.close();
    if (previous === active) return;
    previous = active;
    if (active) {
      const index = ids.indexOf(active) + 1;
      position.textContent = `${index}/${ids.length}`;
      const title = titles.get(active);
      button.setAttribute('aria-label', '目录 ' + position.textContent + (title ? '，' + title : ''));
    }
  };
}
