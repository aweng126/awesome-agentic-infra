import { initGlobalSearch } from './global-search';
import { initMobileNavigation } from '../lib/mobile-navigation';
import { initLazyDiagrams } from './lazy-diagrams';

const themeButton = document.querySelector<HTMLButtonElement>('.theme-toggle');
const diagrams = initLazyDiagrams(document);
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
  void diagrams.refreshTheme();
});

initGlobalSearch(document);
initMobileNavigation(document, window);
