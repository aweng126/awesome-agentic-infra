import { initGlobalSearch } from './global-search';
import { initMobileNavigation } from '../lib/mobile-navigation';

const themeButton = document.querySelector<HTMLButtonElement>('.theme-toggle');
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeButton?.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
}
syncThemeButton();
themeButton?.addEventListener('click',()=>{
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('agentic-infra-theme', theme); } catch { /* Theme still works without storage. */ }
  syncThemeButton();
});

if (/Macintosh|iPhone|iPad|iPod/u.test(navigator.userAgent)) {
  document.querySelectorAll('[data-search-open] kbd').forEach(key => { key.textContent = '⌘ K'; });
}
initGlobalSearch(document);
initMobileNavigation(document, window);

const topReturn = document.querySelector<HTMLAnchorElement>('.top-return');
if (topReturn) {
  const update = () => { topReturn.hidden = window.scrollY < window.innerHeight; };
  update();
  window.addEventListener('scroll', update, { passive:true });
  topReturn.addEventListener('click',event=>{
    event.preventDefault();
    document.getElementById('main-content')?.focus({preventScroll:true});
    window.scrollTo({top:0});
  });
}
