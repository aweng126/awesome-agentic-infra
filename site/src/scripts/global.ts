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
  renderDiagrams();
});

initGlobalSearch(document);
initMobileNavigation(document, window);

const diagramBlocks = [...document.querySelectorAll<HTMLElement>('pre > code.language-mermaid')].map(code=>({pre:code.parentElement!,source:code.textContent || '',output:null as HTMLElement|null}));
let diagramVersion = 0;
async function renderDiagrams() {
  if(!diagramBlocks.length)return;
  const version = ++diagramVersion;
  try {
    const { default: mermaid } = await import('mermaid');
    if (version !== diagramVersion) return;
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:document.documentElement.dataset.theme==='dark'?'dark':'neutral',fontFamily:'system-ui, sans-serif'});
    for (const [index, block] of diagramBlocks.entries()) {
      const {svg} = await mermaid.render(`infra-diagram-${version}-${index}`,block.source);
      if(version!==diagramVersion)return;
      const output=block.output||document.createElement('div');output.className='mermaid-diagram';output.innerHTML=svg;
      output.setAttribute('role','img');
      output.setAttribute('aria-label',output.querySelector('svg > title')?.textContent || '文中示意图');
      if(!block.output){block.pre.after(output);block.output=output;}block.pre.hidden=true;
    }
  } catch { /* Keep the original diagram source readable if rendering fails. */ }
}
renderDiagrams();
