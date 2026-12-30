// Optional real-browser regression suite for the repository's own static build.
// It uses a fresh temporary Chrome profile; it does not connect to a user's browser.
import { gzipSync } from 'node:zlib';
import { measureSearch } from './measure-search.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { access, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const { base, origin } = JSON.parse(await readFile(new URL('../site.config.json', import.meta.url), 'utf8'));
const live = process.argv.slice(2).includes('--live');
const measure = process.argv.includes('--measure-search');
if (process.argv.slice(2).some(arg => !['--live', '--measure-search'].includes(arg))) throw new Error('Usage: npm run test:browser -- [--live] [--measure-search]');
const candidates = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].filter(Boolean);
let chrome;
for (const filename of candidates) {
  try { await access(filename); chrome = filename; break; } catch { /* Try another installed browser. */ }
}
if (!chrome) throw new Error('A local Chrome/Chromium is required. Set CHROME_BIN to an installed executable.');
const root = path.resolve('dist');
await access(path.join(root, 'index.html'));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.xml':'application/xml; charset=utf-8', '.woff2':'font/woff2' };
const requests = [];
let server, processHandle, client, profile;
const report = [];
const waitFor = async (condition, description, timeout = 12_000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await delay(100);
  }
  throw new Error(`Timed out: ${description}`);
};
try {
  let targetOrigin = origin;
  if (!live) {
    server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost');
        requests.push(url.pathname);
        if (!url.pathname.startsWith(base)) { res.writeHead(404).end(); return; }
        let file = path.resolve(root, decodeURIComponent(url.pathname.slice(base.length)));
        if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
        if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
        const bytes = await readFile(file);
        const headers = { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' };
        if (measure && /\b(?:html|json)$/.test(path.extname(file)) && req.headers['accept-encoding']?.includes('gzip')) {
          res.writeHead(200, {...headers, 'Content-Encoding':'gzip'}).end(gzipSync(bytes));
        } else {
          res.writeHead(200, headers).end(bytes);
        }
      } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    targetOrigin = `http://127.0.0.1:${server.address().port}`;
  }
  profile = await mkdtemp(path.join(tmpdir(), 'agentic-browser-test-'));
  let stderr = '', browserExited = false;
  processHandle = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  processHandle.stderr.on('data', value => { stderr = (stderr + value).slice(-1500); });
  processHandle.on('exit', () => { browserExited = true; });
  let port;
  await waitFor(async () => {
    if (browserExited) throw new Error(`Chrome exited: ${stderr}`);
    try { port = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); return !!port; }
    catch { return false; }
  }, 'isolated headless Chrome startup', 20_000);
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find(entry => entry.type === 'page');
  assert.ok(page?.webSocketDebuggerUrl);
  const debuggerUrl = new URL(page.webSocketDebuggerUrl);
  assert.equal(debuggerUrl.hostname, '127.0.0.1', 'Only the fresh local browser is used');
  client = new WebSocket(debuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome connection timeout')), 10_000);
    client.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once:true });
    client.addEventListener('error', error => { clearTimeout(timer); reject(error); }, { once:true });
  });
  let id = 0;
  const pending = new Map();
  client.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer); pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    }
  });
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id;
    const timer = setTimeout(() => { pending.delete(key); reject(new Error(`Chrome command timeout: ${method}`)); }, 15_000);
    pending.set(key, { resolve, reject, timer });
    client.send(JSON.stringify({ id: key, method, params }));
  });
  const evaluate = async expression => {
    const { result, exceptionDetails } = await command('Runtime.evaluate', { expression, returnByValue:true, awaitPromise:true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  // Ask Chromium for the computed accessible name, including hidden mobile captions.
  const accessibleName = async selector => {
    const { root } = await command('DOM.getDocument');
    const { nodeId } = await command('DOM.querySelector', { nodeId: root.nodeId, selector });
    assert.ok(nodeId, selector);
    const { nodes } = await command('Accessibility.getPartialAXTree', { nodeId, fetchRelatives:false });
    return nodes[0]?.name?.value?.replace(/\s+/gu, ' ').trim() ?? '';
  };
  let expectedWidth = 0;
  const viewport = async (width, height) => {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor:1, mobile:width <= 760 });
    expectedWidth = width;
  };
  const navigate = async route => {
    const url = new URL(base + route, targetOrigin);
    const response = await command('Page.navigate', { url: url.href }).catch(error => {
      throw new Error(`${url.href} · ${error.message}`, { cause: error });
    });
    if (response.errorText) throw new Error(`${url.href} · ${response.errorText}`);
    await waitFor(() => evaluate(`location.pathname === ${JSON.stringify(url.pathname)} && document.readyState === 'complete'`), route || 'homepage');
    assert.ok(await evaluate("!!document.querySelector('main h1')?.textContent.trim()"),
      `${url.href} · empty or incomplete page, check the deployment and HTTP response before checking layout`);
    await delay(200); // let initial responsive/requestAnimationFrame handlers run
  };
  const noOverflow = async (label) => {
    const size = await evaluate('({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, inner: innerWidth })');
    assert.equal(size.inner, expectedWidth, `${label}: layout viewport matches the test device`);
    assert.ok(size.width <= expectedWidth && size.width >= expectedWidth - 20, `${label}: account for native scrollbar width`);
    assert.ok(size.scroll <= size.width + 1, `${label}: document scroll width ${size.scroll} > viewport ${size.width}`);
    report.push(`${label} ${size.width}px`);
  };
  const enter = async (sel,value,event='input') => evaluate(`(() => {
    const el=document.querySelector(${JSON.stringify(sel)});
    el.value=${JSON.stringify(value)};
    el.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));
  })()`);
  await command('Page.enable');
  await command('Runtime.enable');
  await command('Accessibility.enable');
  for (const width of [320, 375, 768, 1024, 1440]) {
    await viewport(width, width <= 760 ? 720 : 900);
    await navigate('');
    await noOverflow('home');
    assert.match(await accessibleName('.brand'), /Agentic Infra.*首页/u);
    assert.equal(await accessibleName('.search-trigger'), '全站搜索');
    assert.ok(await evaluate(`[...document.querySelectorAll('[data-search-open] kbd')].every(kbd =>
      kbd.textContent === (/Macintosh|iPhone|iPad|iPod/u.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'))`));
    assert.equal(await evaluate('document.querySelector("[data-map-select]").disabled'), false);
  }
  await viewport(375, 720);
  await navigate('industry/');
  await noOverflow('industry');
  await waitFor(() => evaluate('!document.querySelector("#industry-topic-filter").disabled'), 'industry topic filter initialized');
  const industryTotal = await evaluate('document.querySelectorAll(".industry-item").length');
  const industryTopic = 'inference-and-model-serving';
  const industryMatchCount = await evaluate(`document.querySelectorAll('.industry-item[data-industry-topic="${industryTopic}"]').length`);
  assert.ok(industryMatchCount > 0 && industryMatchCount < industryTotal);
  await navigate(`topics/${industryTopic}/`);
  assert.equal(await evaluate('document.querySelector("[data-topic-industry-count]").dataset.topicIndustryCount'), String(industryMatchCount));
  await evaluate('document.querySelector("[data-topic-industry-count]").click()');
  await waitFor(() => evaluate(`document.querySelector('#industry-topic-filter')?.value === '${industryTopic}'`), 'topic link opens filtered industry archive');
  await noOverflow('filtered industry');
  assert.equal(await evaluate("decodeURIComponent(document.querySelector('[data-industry-timeline]').hash)"), '#推理与模型服务');
  assert.equal(await evaluate('document.querySelectorAll(".industry-item:not([hidden])").length'), industryMatchCount);
  const outsideAnchor = await evaluate(`document.querySelector('.industry-item:not([data-industry-topic="${industryTopic}"])').id`);
  await evaluate(`location.hash = ${JSON.stringify('#' + outsideAnchor)}`);
  await waitFor(() => evaluate('document.querySelector("#industry-topic-filter").value === "all"'), 'direct article link overrides unrelated topic');
  assert.equal(await evaluate('document.querySelectorAll(".industry-item:not([hidden])").length'), industryTotal);
  const emptyTopic = await evaluate(`[...document.querySelectorAll('#industry-topic-filter option')].find(option=>option.textContent.endsWith('（0）'))?.value ?? null`);
  if (emptyTopic) {
    await evaluate(`(() => {const s=document.querySelector('#industry-topic-filter');s.value=${JSON.stringify(emptyTopic)};s.dispatchEvent(new Event('change'));})()`);
    assert.equal(await evaluate('document.querySelector("[data-industry-empty]").hidden'), false);
    assert.equal(await evaluate('document.querySelectorAll(".industry-item:not([hidden])").length'), 0);
    await evaluate('document.querySelector("[data-industry-empty] button").click()');
    assert.equal(await evaluate('document.activeElement.id'), 'industry-topic-filter');
  }
  report.push('industry topic links, counts, direct anchors and empty state');
  for (const slug of ['runtime-and-orchestration', 'deployment-and-scheduling']) {
    await navigate(`topics/${slug}/`);
    await noOverflow(slug);
    const indexLink = '#topic-resource-index a[href^="#role-"]';
    const groupHash = await evaluate(`document.querySelector('${indexLink}').hash`);
    assert.ok(await evaluate(`document.querySelector('${indexLink}').getBoundingClientRect().height >= 44`));
    const jumpToGroup = async () => {
      await evaluate(`document.querySelector('${indexLink}').click()`);
      await waitFor(() => evaluate(`document.activeElement.id === ${JSON.stringify(groupHash.slice(1))}`), 'role heading focused');
    };
    await jumpToGroup();
    const group = `document.querySelector(${JSON.stringify(groupHash)}).closest('.resource-role-group')`;
    await evaluate(`${group}.querySelector('.topic-index-return').click()`);
    assert.equal(await evaluate('document.activeElement.id'), 'topic-resource-index');
    await jumpToGroup();
    const link = `${group}.querySelector('.topic-resource-title a')`;
    const entryId = await evaluate(`${link}.closest('li').id`);
    await evaluate(`${link}.click()`);
    await waitFor(() => evaluate("!!document.querySelector('.profile-topic-link')"), 'resource detail');
    await evaluate("document.querySelector('.profile-topic-link').click()");
    await waitFor(() => evaluate(`location.pathname.endsWith('/topics/${slug}/') && location.hash === ${JSON.stringify('#' + entryId)} && document.readyState === 'complete'`), 'return to original resource');
    await waitFor(() => evaluate(`(() => { const {top} = document.querySelector(':target').getBoundingClientRect(); return top >= 0 && top < innerHeight; })()`), 'resource visible after return');
  }
  report.push('mobile topic index, role groups and return to the same resource');
  await navigate('changelog/');
  await noOverflow('changelog');
  await navigate('industry/');
  const nav = await evaluate(`(() => { const nav=document.querySelector('.mobile-nav'), a=nav.querySelector('[aria-current=page]'); const n=nav.getBoundingClientRect(),r=a.getBoundingClientRect();return {visible:r.left>=n.left-1&&r.right<=n.right+1,scroll:nav.scrollLeft,max:nav.scrollWidth-nav.clientWidth}; })()`);
  assert.ok(nav.visible, 'Current mobile navigation link is visible');
  if (nav.max > 1) assert.ok(nav.scroll > 0, 'Later navigation entry triggers a horizontal reveal');
  await navigate('resources/?topic=memory-and-context&type=project');
  await noOverflow('filtered resource library');
  assert.equal(await evaluate('document.querySelector("button[data-topic=memory-and-context]").getAttribute("aria-pressed")'), 'true');
  assert.equal(await evaluate('document.querySelectorAll(".resource-card:not([hidden])").length'),
    await evaluate('document.querySelectorAll(".resource-card[data-topic=memory-and-context][data-type=project]").length'));
  // Favorites persist across library, detail, reloads and filter resets in this isolated profile.
  const favoriteKey = 'agentic-infra-favorites:v1';
  const firstSlug = await evaluate(`document.querySelector('.resource-card:not([hidden]) [data-resource-profile-link]').closest('.resource-card').dataset.resourceSlug`);
  const mem = `[data-favorite-slug="${firstSlug}"]`;
  const pressed = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).getAttribute('aria-pressed')`);
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const visibleSlugs = () => evaluate(`[...document.querySelectorAll('.resource-card:not([hidden])')].map(card=>card.dataset.resourceSlug)`);
  await waitFor(() => evaluate(`!document.querySelector(${JSON.stringify(mem)}).disabled`), 'favorites initialized');
  const unsavedName = await accessibleName(mem);
  assert.match(unsavedName, /^收藏 .+/u);
  await click(mem);
  assert.equal(await pressed(mem), 'true');
  assert.equal(await accessibleName(mem), '已' + unsavedName);
  assert.equal(await evaluate('document.querySelector("[data-favorites-count]").textContent'), '1');
  await click('[data-favorites-filter]');
  assert.deepEqual(await visibleSlugs(), [firstSlug]);
  assert.equal(await evaluate('new URLSearchParams(location.search).get("favorites")'), '1');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("topic")'), 'memory-and-context');
  assert.equal(await evaluate('document.querySelector("button[data-topic=all] [data-topic-count]").textContent'), '1');
  await navigate(`resources/${firstSlug}/`);
  await noOverflow('favorite resource profile');
  assert.equal(await pressed(mem), 'true');
  await click(mem);
  assert.equal(await pressed(mem), 'false');
  await click(mem);
  assert.equal(await pressed(mem), 'true');
  await navigate('resources/?favorites=1');
  assert.deepEqual(await visibleSlugs(), [firstSlug]);
  await command('Page.reload');
  await waitFor(() => evaluate('document.readyState==="complete" && document.querySelector("[data-favorites-filter]")?.getAttribute("aria-pressed")==="true"'), 'favorite view restored after reload');
  assert.deepEqual(await visibleSlugs(), [firstSlug]);
  await click('#reset-filters');
  assert.equal(await pressed(mem), 'true', 'Resetting filters does not delete a favorite');
  const secondSlug = (await visibleSlugs()).find(slug => slug !== firstSlug);
  assert.ok(secondSlug, 'Two different resources are available for the persistence check');
  const second = `[data-favorite-slug="${secondSlug}"]`;
  await click(second);
  assert.equal(await pressed(second), 'true', 'A second catalog entry can be saved');
  await click('[data-favorites-filter]');
  assert.deepEqual((await visibleSlugs()).sort(), [firstSlug, secondSlug].sort());
  await evaluate(`(() => {const b=document.querySelector(${JSON.stringify(mem)});b.focus();b.click();})()`);
  assert.deepEqual(await visibleSlugs(), [secondSlug]);
  assert.equal(await evaluate('document.activeElement.dataset.favoriteSlug'), secondSlug, 'Focus moves to a remaining favorite');
  await evaluate(`(() => {const b=document.querySelector(${JSON.stringify(second)});b.focus();b.click();})()`);
  assert.deepEqual(await visibleSlugs(), []);
  assert.equal(await evaluate('document.querySelector("#no-results-title").textContent'), '还没有收藏资源');
  assert.equal(await evaluate('document.activeElement.hasAttribute("data-favorites-filter")'), true);
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(favoriteKey)}))`), []);
  await click('[data-reset-all]');
  assert.equal(await pressed('[data-favorites-filter]'), 'false');
  // Exercise storage unavailability without modifying the real browser profile.
  await command('Page.addScriptToEvaluateOnNewDocument', {source: 'Object.defineProperty(window,"localStorage",{get(){throw new DOMException("denied","SecurityError")}})'})
    .then(async ({identifier}) => {
      await navigate('resources/?favorites=1');
      assert.equal(await evaluate('document.querySelector("[data-favorites-error]").hidden'), false);
      assert.equal(await evaluate('document.querySelector("#no-results-title").textContent'), '暂时无法读取收藏');
      await click('[data-reset-all]');
      assert.ok((await visibleSlugs()).length > 0, 'Storage failure does not prevent ordinary browsing');
      await command('Page.removeScriptToEvaluateOnNewDocument', {identifier});
    });
  await navigate('resources/?topic=memory-and-context&type=project');
  report.push('private favorites across reload, detail, multiple cards, filters, focus and storage denial');
  // Real native dialog and focus, plus an independently checked IME confirmation event.
  const countBefore = requests.filter(p => p.endsWith('/search-index.json')).length;
  if (!live) assert.equal(countBefore, 0, 'Search index is not requested before opening search');
  await evaluate(`(() => { const b=document.querySelector('[data-search-open]'); b.focus(); b.click(); })()`);
  await waitFor(() => evaluate('document.querySelector("#search-dialog").open && document.querySelectorAll(".search-result").length > 0'), 'search results');
  assert.equal(await evaluate("document.querySelectorAll('.search-start nav a').length"), 8);
  assert.ok(await evaluate(`!!document.querySelector('.search-start a[href$="/deployment-capacity/#exercise"]')`));
  await waitFor(() => evaluate("document.querySelector('#search-results').getAttribute('aria-busy') === 'false'"), 'search index becomes available');
  if (!live) assert.equal(requests.filter(p => p.endsWith('/search-index.json')).length, countBefore + 1, 'Search index loads on first open');
  const dialog = await evaluate(`(() => { const d=document.querySelector('#search-dialog'),r=d.getBoundingClientRect();return {focus:document.activeElement.id,font:getComputedStyle(document.querySelector('#global-search')).fontSize,bottom:r.bottom,height:innerHeight}; })()`);
  assert.equal(dialog.focus, 'global-search');
  assert.equal(dialog.font, '16px');
  assert.ok(dialog.bottom <= dialog.height + 1, 'Search dialog fits the mobile viewport');
  const composed = await evaluate(`(() => { const i=document.querySelector('#global-search');i.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));i.value='记忆';i.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));const e=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,isComposing:true});i.dispatchEvent(e);i.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));return !e.defaultPrevented; })()`);
  assert.equal(composed, true);
  await enter('#global-search','让长任务在中断后继续');
  await waitFor(() => evaluate(`decodeURIComponent(document.querySelector('.search-result')?.hash || '') === '#场景三需要跨时间运行的业务任务'`), 'scenario title leads to its section');
  await enter('#global-search','任务中断后怎么继续');
  await waitFor(() => evaluate(`document.querySelector('.search-result-category')?.textContent.includes('按问题推荐')
    && decodeURIComponent(document.querySelector('.search-result').hash) === '#用故障位置决定恢复路径'`), 'question fallback');
  // A short visual viewport must still leave space to read and tap the first result.
  await viewport(320,294);
  await enter('#global-search','Agent');
  await waitFor(() => evaluate(`(() => {
    const dialog = document.querySelector('#search-dialog');
    const list = document.querySelector('#search-results');
    const title = list.querySelector('strong');
    return dialog.hasAttribute('data-compact') && dialog.getBoundingClientRect().bottom <= innerHeight
      && list.clientHeight >= 100 && title && title.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom;
  })()`), 'short viewport keeps first search result visible');
  await viewport(375,720);
  await waitFor(() => evaluate("!document.querySelector('#search-dialog').hasAttribute('data-compact')"), 'restore search layout');
  await evaluate(`document.querySelector('#global-search').dispatchEvent(new KeyboardEvent('keydown', {key:'Enter',keyCode:229,bubbles:true,cancelable:true}))`);
  assert.equal(await evaluate('document.querySelector("#search-dialog").open'), true);
  await evaluate('document.querySelector("[data-search-close]").click()');
  await waitFor(() => evaluate('!document.querySelector("#search-dialog").open'), 'dialog closes');
  assert.equal(await evaluate('document.activeElement.hasAttribute("data-search-open")'), true, 'Search restores focus');
  // The diagram, text alternative and source are all present before any user action.
  await viewport(375, 528);
  await navigate('notes/agentic-infra-overview/');
  const graphic = '.mermaid-diagram svg';
  assert.equal(await evaluate('document.querySelectorAll(".mermaid-diagram svg").length'), 1);
  assert.equal(await evaluate('document.querySelectorAll(".diagram-source pre > code.language-mermaid").length'), 1);
  const color = () => evaluate("getComputedStyle(document.querySelector('.article-graphic text')).fill");
  const original = await color();
  await click('.theme-toggle');
  assert.notEqual(await color(), original, 'the same SVG follows the reader theme');
  await evaluate('document.querySelector(".article-diagram").scrollIntoView({block:"start",behavior:"instant"})');
  const articleOffset = await evaluate('scrollY');
  await click('.diagram-zoom');
  assert.ok(await evaluate("document.querySelector('#diagram-viewer[open] .viewer-canvas svg') && document.activeElement.classList.contains('viewer-canvas')"));
  assert.equal(await evaluate("document.querySelector('#diagram-viewer output').value"), '125%');
  await click('#diagram-viewer [data-larger]');
  assert.equal(await evaluate("document.querySelector('#diagram-viewer output').value"), '150%');
  await click('#diagram-viewer [data-smaller]');
  assert.equal(await evaluate("document.querySelector('#diagram-viewer output').value"), '125%');
  await click('#diagram-viewer [data-fit]');
  const fitsViewer = () => evaluate(`(() => {
    const c = document.querySelector('.viewer-canvas');
    return c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1;
  })()`);
  await waitFor(fitsViewer, 'fitted diagram');
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {type, key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
  await waitFor(() => evaluate(`document.querySelector('${graphic}') && document.activeElement.classList.contains('diagram-zoom')`), 'return chart and keyboard focus to article');
  assert.ok(Math.abs(await evaluate('scrollY') - articleOffset) < 3, 'reading position after zoom');
  await click('.mermaid-diagram');
  await click('#diagram-viewer [data-fit]');
  await viewport(320,640);
  await waitFor(fitsViewer, 'fit follows a resized viewport');
  await noOverflow('expanded diagram');
  await viewport(375,528);
  await waitFor(fitsViewer, 'portrait viewer refits');
  await click('#diagram-viewer [data-dismiss]');
  await waitFor(() => evaluate("!!document.querySelector('.mermaid-diagram svg')"), 'second visit closes');
  await click('.diagram-source summary');
  assert.ok(await evaluate("document.querySelector('.diagram-source code.language-mermaid').clientHeight > 0 || document.querySelector('.diagram-source pre').clientHeight > 0"));
  assert.ok(await evaluate("!!document.querySelector('.diagram-source .code-tools button')"));
  assert.equal(await evaluate('performance.getEntriesByType("resource").some(item => /mermaid|elk-|fonts[.]googleapis/.test(item.name))'), false);
  report.push('prebuilt charts, source, theme, keyboard zoom and return to article tested');

  await viewport(320, 680);
  await navigate('notes/agentic-infra-evolution/#exercise');
  await waitFor(() => evaluate("!!document.querySelector('[data-book][aria-pressed=true]')"), 'refund cases');
  const current = '[data-refund] .book:not([hidden])';
  for (const [i, allowed] of [false,true,false,false].entries()) {
    await click('[data-book]:nth-child('+(i+1)+')');
    assert.equal(await evaluate(`document.querySelector('`+current+` .feedback').hidden`), true);
    await click(current+' [data-answer="'+allowed+'"]');
    assert.match(await evaluate(`document.querySelector('`+current+` .feedback').textContent`), /判断正确/);
    await noOverflow('refund ledger ' + (i + 1));
  }
  await click('[data-book]');
  await click(current+' [data-answer=true]');
  assert.match(await evaluate(`document.querySelector('`+current+` .feedback').textContent`), /再看记录.*退款 2 次/s);
  assert.match(await evaluate(`document.querySelector('[data-progress]').textContent`), /4 \/ 4/);
  await click('[data-reset]');
  assert.match(await evaluate(`document.querySelector('[data-progress]').textContent`), /0 \/ 4/);
  assert.equal(await evaluate(`document.querySelectorAll('[data-refund] .feedback:not([hidden])').length`),0);
  await viewport(375, 528);
  await navigate('notes/durable-execution/');
  await noOverflow('recovery exercise');
  await waitFor(() => evaluate('!!document.querySelector("[data-recovery]:not([hidden])")'), 'interactive recovery scenario');
  assert.match(await evaluate('document.querySelector("[data-count]").textContent'), /2 张工单/);
  await evaluate(`(() => { const s=document.querySelector('[name=strategy]'); s.value="reconcile"; s.dispatchEvent(new Event("change",{bubbles:true})); })()`);
  assert.match(await evaluate('document.querySelector("[data-count]").textContent'), /1 张工单/);
  await evaluate('document.querySelector(".exercise-link").click()');
  await waitFor(() => evaluate('document.querySelector("#exercise").getBoundingClientRect().top < innerHeight'), 'exercise anchor');
  await viewport(320, 670);
  await waitFor(() => evaluate("document.querySelector('.reader-open')?.clientWidth > 0"), 'compact chapter menu');
  assert.equal(await evaluate("document.querySelector('.top-return').clientWidth"), 0);
  await waitFor(() => evaluate(`document.querySelector('#page-toc [aria-current=location]')?.getAttribute('href') === '#exercise'`), 'exercise is the active chapter');
  const sectionName = await accessibleName('.reader-open');
  assert.ok(sectionName.startsWith('目录 ' + await evaluate("document.querySelector('[data-reader-position]').textContent")));
  assert.ok(sectionName.endsWith('，' + await evaluate("document.querySelector('#exercise-heading').textContent.trim()")));
  const exerciseOffset = () => evaluate("document.querySelector('#exercise').getBoundingClientRect().top");
  const readingOffset = await exerciseOffset();
  await evaluate("document.querySelector('.reader-open').focus()");
  assert.equal(await exerciseOffset(), readingOffset, 'focusing the sticky chapter button preserves reading position');
  await click('.reader-open');
  await waitFor(() => evaluate("document.querySelector('#reader-menu').open"), 'open chapters');
  assert.ok(await evaluate("document.activeElement.matches('#reader-menu a[aria-current=location][href=\"#exercise\"]')"));
  await noOverflow('mobile chapter sheet');
  await command('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
  await command('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
  await waitFor(() => evaluate("document.activeElement.matches('.reader-open') && !document.querySelector('#reader-menu').open"), 'dismiss chapters without moving');
  assert.equal(await exerciseOffset(), readingOffset, 'closing the chapter sheet preserves reading position');
  const firstSection = await evaluate("document.querySelector('#page-toc a').getAttribute('href')");
  await click('.reader-open');
  await click('#reader-menu nav a');
  await waitFor(() => evaluate(`decodeURIComponent(location.hash)===${JSON.stringify(firstSection)} && !document.querySelector('#reader-menu').open`), 'navigate to a section');
  assert.ok(await evaluate("document.activeElement.matches(':target') && document.activeElement.getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom"));
  await waitFor(() => evaluate("document.querySelector('[data-reader-position]').textContent.startsWith('1/')"), 'chapter counter');
  await click('.reader-open');
  await click('#reader-menu .reader-top');
  await waitFor(() => evaluate("scrollY === 0 && document.querySelector('.reader-open').hidden"), 'return to the top');
  await viewport(375, 720);
  await navigate('notes/inference-serving/');
  await noOverflow('latency exercise');
  await waitFor(() => evaluate('document.querySelector("[data-total]").textContent === "7.0 秒"'), 'latency baseline');
  await evaluate(`document.querySelector('[data-mode="first"]').click()`);
  assert.equal(await evaluate('document.querySelector("[data-total]").textContent'), '6.6 秒');
  await evaluate(`document.querySelector('[data-mode="lookup"]').click()`);
  assert.equal(await evaluate('document.querySelector("[data-total]").textContent'), '5.0 秒');
  await evaluate('document.querySelector("[data-latency]").reset()');
  await waitFor(() => evaluate('document.querySelector("[data-total]").textContent === "7.0 秒"'), 'restore time budget');
  await viewport(320, 700);
  await navigate('notes/deployment-capacity/#exercise');
  const queue = () => evaluate(`['drain','two','ten'].map(key => document.querySelector('[data-'+key+']').textContent)`);
  await waitFor(() => evaluate("document.querySelector('[data-drain]')?.textContent === '5 分钟'"), 'capacity baseline');
  assert.deepEqual(await queue(), ['5 分钟', '60 份', '0 份']);
  await click('[data-case=cold]');
  assert.deepEqual(await queue(), ['10 分钟', '160 份', '0 份']);
  const curve = () => evaluate("document.querySelector('[data-backlog]').getAttribute('points')");
  const cold = await curve();
  const setLoad = (field,value) => evaluate(`(() => {
    const input=document.querySelector('#load-${field}');
    input.value=${value};
    input.dispatchEvent(new Event('input',{bubbles:true}));
    return document.querySelector('[data-budget]').textContent;
  })()`);
  assert.equal(await setLoad('slots',17), '还剩 70 份');
  assert.equal(await setLoad('limit',85), '按时消化积压');
  await click('[data-case=cap]');
  assert.deepEqual(await queue(), ['10 分钟', '80 份', '0 份']);
  assert.notEqual(await curve(), cold, 'different paths for the same completion time');
  await click('[data-case=flat]');
  assert.deepEqual(await queue(), ['无法清空', '100 份', '100 份']);
  await evaluate("document.querySelector('#load-slots').focus()");
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', { type, key:'ArrowLeft', code:'ArrowLeft', windowsVirtualKeyCode:37 });
  assert.deepEqual(await queue(), ['无法清空', '110 份', '150 份']);
  assert.equal(await evaluate("document.querySelector('#load-slots').getAttribute('aria-valuetext')"), '5 个');
  await noOverflow('capacity chart');
  await click('[data-capacity] button[type=reset]');
  await waitFor(async () => (await queue())[0] === '5 分钟', 'reset capacity');
  assert.ok(await evaluate("document.querySelector('[data-original-label]').hidden"));
  await viewport(375, 720);
  await navigate('notes/#local-examples');
  await noOverflow('local exercises');
  assert.ok(await evaluate("document.querySelector('#local-examples').getBoundingClientRect().top < innerHeight / 2"), 'direct lab links land on the list immediately');
  const allLabs = await evaluate("document.querySelectorAll('[data-local-example]').length");
  assert.ok(allLabs >= 12);
  const visibleLabs = () => evaluate("[...document.querySelectorAll('[data-lab-group]:not([hidden])')].map(item => item.dataset.labGroup)");
  await evaluate("document.querySelector('[data-lab-filter=node]').focus()");
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {type,key:'Enter',code:'Enter',text:type === 'keyDown' ? '\r' : '',windowsVirtualKeyCode:13});
  assert.equal(await pressed('[data-lab-filter=node]'), 'true');
  assert.ok((await visibleLabs()).length >= 3 && (await visibleLabs()).every(group => group === 'node'));
  assert.equal(await evaluate("location.search + location.hash"), '?tool=node#local-examples');
  await click('[data-local-example][href*="/pi/"]');
  await waitFor(() => evaluate("document.querySelector('.prose h2:target, .prose h3:target')?.textContent.includes('两个分支')"), 'open Node.js exercise');
  await evaluate('history.back()');
  await waitFor(() => evaluate("document.querySelector('[data-lab-filter=node]')?.getAttribute('aria-pressed') === 'true'"), 'back restores lab tool');
  await click('[data-lab-filter=all]');
  assert.equal((await visibleLabs()).length, allLabs);
  assert.equal(await evaluate('location.search'), '');
  await navigate('topics/inference-and-model-serving/');
  await click('[data-topic-labs]');
  await waitFor(() => evaluate("document.querySelector('#lab-topic')?.value==='inference-and-model-serving'"), 'topic opens filtered experiments');
  await waitFor(() => evaluate("document.querySelector('[data-lab-filter=node]').disabled"), 'irrelevant tool disabled');
  assert.ok((await visibleLabs()).every(group => group === 'python'));
  assert.ok(await evaluate(`!!document.querySelector('[data-lab-group]:not([hidden]) a[href*="/vllm/"]')`));
  assert.ok(await evaluate(`document.querySelector('[data-lab-group]:not([hidden]) a[href*="/vllm-omni/"]')?.clientHeight > 0`));
  await enter('#lab-topic','deployment-and-scheduling','change');
  assert.ok(await evaluate(`!!document.querySelector('[data-lab-group]:not([hidden]) a[href*="/keda/"]')`));
  assert.equal(await evaluate('location.search'), '?topic=deployment-and-scheduling');
  await click('[data-lab-filter=python]');
  await viewport(320,700);
  await noOverflow('topic and tool filter');
  await enter('#lab-topic','all','change');
  assert.equal(await evaluate('location.search'), '?tool=python');
  await click('[data-lab-filter=node]');
  await enter('#lab-topic','inference-and-model-serving','change');
  assert.equal(await pressed('[data-lab-filter=all]'), 'true');
  assert.equal(await evaluate('location.search'), '?topic=inference-and-model-serving');
  await viewport(375,720);
  await navigate('notes/?tool=other#local-examples');
  assert.ok((await visibleLabs()).length >= 2 && (await visibleLabs()).every(group => group === 'other'));
  await navigate('notes/?tool=unknown#local-examples');
  assert.equal((await visibleLabs()).length, allLabs);
  await click('[data-lab-filter=python]');
  assert.ok((await visibleLabs()).some(group => group === 'python'));
  assert.ok((await visibleLabs()).every(group => group === 'python'));
  await click('[data-local-example][href*="/langgraph/"]');
  await waitFor(() => evaluate("document.querySelector('.prose h2:target')?.textContent.includes('另一个进程')"), 'jump to the runnable code section');
  await navigate('notes/observability-evaluation-landscape/#exercise');
  await waitFor(() => evaluate("!!document.querySelector('[data-trials]:not([hidden])')"), 'trial combinations');
  assert.match(await accessibleName('.brand'), /Agentic Infra.*首页/u, 'mobile icon still identifies the homepage');
  assert.equal(await accessibleName('[data-trial=C]'), 'C 失败');
  const reliability = () => evaluate("[...document.querySelectorAll('[data-trials] strong')].map(node => node.textContent)");
  assert.deepEqual(await reliability(), ['50%', '100%']);
  assert.equal(await evaluate("document.querySelectorAll('[data-groups] li').length"), 6);
  await evaluate("(() => {const select=document.querySelector('#trial-size'); select.value='4'; select.dispatchEvent(new Event('change'));})()");
  assert.deepEqual(await reliability(), ['0%', '100%']);
  await click('[data-trial=C]');
  assert.equal(await accessibleName('[data-trial=C]'), 'C 通过');
  assert.deepEqual(await reliability(), ['100%', '100%']);
  await click('[data-restore]');
  assert.equal(await accessibleName('[data-trial=C]'), 'C 失败');
  assert.deepEqual(await reliability(), ['50%', '100%']);
  report.push('accessible home, search and updated trial names');
  await noOverflow('trial combinations');
  await navigate('resources/langgraph/');
  await noOverflow('executable checkpoint sample');
  assert.ok(await evaluate('document.querySelectorAll(".code-tools button").length >= 3'));
  await evaluate(`(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {writeText: async text=>window.testCopy=text} });
    const pre = document.querySelector('code.language-python').closest('pre');
    const controls = pre.previousElementSibling.querySelectorAll('button');
    controls[0].click();
    controls[1].click();
  })()`);
  assert.ok(await evaluate('document.querySelector("pre[data-wrap]")?.scrollWidth <= document.querySelector("pre[data-wrap]")?.clientWidth'));
  assert.ok(await evaluate('window.testCopy === document.querySelector("code.language-python").textContent'));
  await evaluate(`document.querySelector('[data-search-open]').click()`);
  await evaluate(`(() => { const q = document.querySelector('#global-search'); q.value='第二个进程也读不到'; q.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await waitFor(() => evaluate(`!!document.querySelector('#search-results a[href*="/resources/langgraph/#"]')`), 'passage search anchor');
  const passageMark = '#search-results a[href*="/resources/langgraph/#"] p mark';
  assert.equal(await evaluate(`document.querySelector('${passageMark}')?.textContent`), '第二个进程也读不到');
  await click(passageMark);
  await waitFor(() => evaluate(`!document.querySelector('#search-dialog').open && document.querySelector(':target')?.textContent === '两个有用的对照'`), 'same-page search lands on heading');
  await waitFor(() => evaluate("document.querySelector('.reader-open')?.clientWidth > 0"), 'profile chapter menu');
  assert.ok(await evaluate("document.querySelector(':target').getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom"), 'same-page search clears the sticky header');
  await click('.reader-open');
  assert.equal(await evaluate("document.querySelector('#reader-menu [aria-current=location]')?.textContent"), '两个有用的对照');
  await viewport(1280, 800);
  await waitFor(() => evaluate("!document.querySelector('#reader-menu').open && document.querySelector('.reader-open').hidden"), 'return to desktop reading layout');
  await viewport(375, 720);
  await navigate('topics/sandbox-and-execution/');
  await noOverflow('sandbox field guide');
  const rowToggle = '.reading-table-tools:not([hidden]) button';
  await click(rowToggle);
  assert.ok(await evaluate("document.querySelector('.topic-intro [data-rows] td .reading-field')?.textContent"));
  await click(rowToggle);
  await evaluate('document.querySelector(".intro-paths a").click()');
  await waitFor(() => evaluate('document.querySelector(".topic-intro h3:target") !== null'), 'intro section anchor');
  await evaluate(`document.querySelector('.topic-paths a[href="#reference-materials"]').click()`);
  await waitFor(() => evaluate('(() => { const top = document.querySelector("#reference-materials").getBoundingClientRect().top; return top >= document.querySelector(".site-header").getBoundingClientRect().bottom && top < innerHeight; })()'), 'jump past the introduction');
  report.push('lost receipt, checkpoint sample copy and topic shortcuts');
  await viewport(375, 720);
  await navigate('notes/agentic-infra-reference-architecture/');
  await noOverflow('reference architecture');
  const handoffs = await evaluate(`[...document.querySelectorAll('[data-report-trail] a')].map(a => a.hash)`);
  assert.equal(handoffs.length, 4);
  for (const [i, hash] of handoffs.entries()) {
    await click('[data-report-trail] a:nth-child(' + (i + 1) + ')');
    await waitFor(() => evaluate('location.hash===' + JSON.stringify(hash)), 'R-17 chapter');
    await evaluate(`document.querySelector('h3:target + p + ol summary').focus()`);
    for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {type,key:'Enter',code:'Enter',text:type === 'keyDown' ? '\r' : '',windowsVirtualKeyCode:13});
    await waitFor(() => evaluate(`!!document.querySelector('h3:target + p + ol details[open]')`), 'compare the consequences');
    await noOverflow('R-17 scenario ' + (i + 1));
  }
  await waitFor(() => evaluate(`document.querySelector('[data-report-trail] [role=status]').textContent.includes('4 / 4')`), 'viewed all handoffs');
  await navigate('notes/agentic-infra-reference-architecture/');
  const tables = await evaluate(`[...document.querySelectorAll('.prose-table-scroll')].map(t=>({focus:t.tabIndex,width:t.clientWidth,scroll:t.scrollWidth,columns:[...t.querySelectorAll('thead th')].every(c=>c.scope==='col')}))`);
  assert.ok(tables.length && tables.every(t => t.focus === 0 && t.columns), 'Markdown tables have native header semantics and focusable regions');
  assert.ok(tables.some(t => t.scroll > t.width), 'A wide table scrolls within its own region');
  const tableLinks = () => evaluate("[...document.querySelectorAll('.prose table a')].map(link => link.href)");
  const originalLinks = await tableLinks();
  assert.ok(originalLinks.length);
  const originalOffset = await evaluate(`(() => {
    const button = document.querySelector('${rowToggle}');
    const table = document.getElementById(button.getAttribute('aria-controls'));
    table.scrollLeft = 60;
    button.focus();
    return table.scrollLeft;
  })()`);
  assert.ok(originalOffset > 0);
  // Native buttons activate on a synthesized keypress. CDP needs its text on keyDown.
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {
    type, key:'Enter', code:'Enter', windowsVirtualKeyCode:13, text:type === 'keyDown' ? '\r' : '',
  });
  assert.ok(await evaluate("document.activeElement.textContent.includes('查看原表')"));
  assert.ok(await evaluate(`(() => {
    const table = document.querySelector('.prose-table-scroll[data-rows]');
    const cols = [...table.querySelectorAll('th')].map(th => th.textContent);
    return table.scrollWidth <= table.clientWidth + 1 && table.scrollLeft === 0
      && [...table.querySelectorAll('td')].every(cell =>
        cell.querySelector('.reading-field[aria-hidden=true]')?.textContent === cols[cell.cellIndex]);
  })()`));
  assert.deepEqual(await tableLinks(), originalLinks);
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {
    type, key:' ', code:'Space', windowsVirtualKeyCode:32, text:type === 'keyDown' ? ' ' : '',
  });
  assert.ok(await evaluate("document.activeElement.textContent.includes('逐行阅读')"));
  assert.equal(await evaluate(`document.getElementById(document.querySelector('${rowToggle}').getAttribute('aria-controls')).scrollLeft`), originalOffset);
  assert.deepEqual(await tableLinks(), originalLinks);
  await click('.prose a[href*="/retrieval-evaluation/#"]');
  await waitFor(() => evaluate("document.querySelector('.prose h2:target')?.textContent.includes('四道题')"), 'check answers against source text');
  await noOverflow('document citation examples');
  const answerTable = '.prose h2:target ~ .reading-table-tools button';
  await click(answerTable);
  assert.equal(await evaluate("document.querySelector('[data-rows] tbody tr:nth-child(2) td:last-child .reading-field')?.textContent"), '判定');
  await viewport(1280, 800);
  await waitFor(() => evaluate("document.querySelectorAll('.prose .reading-table-tools:not([hidden])').length === 1"), 'only the chosen row view remains open on desktop');
  await evaluate(`document.querySelector('${answerTable}').focus()`);
  await click(answerTable);
  assert.ok(await evaluate("document.activeElement.matches('.prose-table-scroll') && !document.querySelector('.prose .reading-table-tools:not([hidden])')"));
  await viewport(375, 720);
  await waitFor(() => evaluate("document.querySelectorAll('.prose .reading-table-tools:not([hidden])').length >= 2"), 'wide table tools return on narrow screens');
  report.push('row reading, native table links, keyboard and resize');
  await click(`.prose a[href*="/rag-paper/#${encodeURIComponent('实验')}"]`);
  await waitFor(() => evaluate("document.querySelector('.prose h3:target ~ pre code.language-python')?.textContent.includes('gold =')"), 'open citation lab');
  await noOverflow('citation lab');
  await navigate('resources/e2b/');
  await click('[data-lab-shortcut]');
  await waitFor(() => evaluate("document.querySelector('.prose h2:target ~ pre code.language-python')?.textContent.includes('Counter(original)')"), 'open CSV audit');
  await noOverflow('CSV audit');
  report.push('order policy evidence and CSV lab');
  await navigate('compare/');
  await noOverflow('comparison tables');
  await evaluate('document.querySelector(".skip-link").focus()');
  await command('Input.dispatchKeyEvent', { type:'keyDown', key:'Enter', code:'Enter', windowsVirtualKeyCode:13 });
  await command('Input.dispatchKeyEvent', { type:'keyUp', key:'Enter', code:'Enter', windowsVirtualKeyCode:13 });
  await waitFor(() => evaluate('document.activeElement.id==="main-content"'), 'skip-link focuses main');
  await navigate('topics/');
  await noOverflow('topic directory');
  assert.equal(await evaluate("document.querySelectorAll('.directory-row').length"),8);
  await navigate('resources/');
  assert.equal((await visibleSlugs()).length,16);
  await click('[data-more]');
  assert.equal((await visibleSlugs()).length,32);
  await click('.density');
  assert.ok(await evaluate("document.querySelector('.resource-list').classList.contains('compact')"));
  await enter('#resource-search','任务恢复');
  assert.ok((await visibleSlugs()).includes('langgraph'));
  await click('button[data-topic=memory-and-context]');
  await enter('#resource-search','Infire');
  assert.equal((await visibleSlugs()).length,0);
  await click('[data-library-query]');
  await waitFor(()=>evaluate("!!document.querySelector('.search-result[href*=\"topics/\"]')"),'topic introductions searchable');
  assert.equal(await evaluate("document.querySelector('#global-search').value"),'Infire');
  await enter('#global-search','本地实验');
  await evaluate(`[...document.querySelectorAll('.search-scopes button')].find(item=>item.textContent.startsWith('实践')).click()`);
  assert.ok(await evaluate(`document.querySelectorAll('.search-result[href*="/resources/"]').length >= 12`));
  await enter('#global-search','本地实验 Pi');
  assert.equal(await evaluate("document.querySelector('.search-result strong mark')?.textContent"), 'Pi');
  assert.ok(await evaluate("document.querySelector('.search-result').getAttribute('href').includes('resources/pi/#')"));
  await click('[data-search-close]');
  await navigate('industry/');
  const oldItem=await evaluate("document.querySelector('.industry-edition details:not([open]) .industry-item').id");
  await evaluate(`location.hash='#'+${JSON.stringify(oldItem)}`);
  await waitFor(()=>evaluate(`document.getElementById(${JSON.stringify(oldItem)}).closest('details').open`),'permalink reveals archived entry');
  await navigate('industry/?q=Infire');
  assert.ok(await evaluate("!!document.querySelector('.industry-item:not([hidden]) .extended a')"));
  assert.ok(await evaluate("document.querySelector('[data-filter-toggle]').clientWidth > 0"));
  assert.equal(await evaluate("document.querySelector('#industry-kind').clientWidth"), 0);
  await click('[data-filter-toggle]');
  assert.ok(await evaluate("document.querySelector('#industry-kind').clientWidth > 0"));
  await enter('#industry-kind','版本发布','change');
  await click('[data-filter-toggle]');
  assert.equal(await evaluate("document.querySelector('[data-filter-active]').textContent"), '1');
  assert.ok(await evaluate("!document.querySelector('[data-industry-empty]').hidden"));
  await click('[data-industry-reset]');
  assert.equal(await evaluate("document.querySelector('#industry-query').value"),'');
  assert.ok(await evaluate("document.activeElement.matches('#industry-topic-filter') && document.activeElement.clientWidth > 0"));
  await click('[data-filter-toggle]');
  const withPractice = await evaluate("document.querySelectorAll('[data-industry-practice]').length");
  assert.ok(withPractice > 0 && withPractice < industryTotal);
  await click('#industry-practice');
  assert.equal(await evaluate("document.querySelectorAll('.industry-item:not([hidden])').length"), withPractice);
  assert.equal(await evaluate("document.querySelectorAll('[data-industry-practice][open]').length"), withPractice);
  assert.ok(await evaluate("new URL(location.href).searchParams.get('practice') === '1'"));
  await enter('#industry-query', '复测建议');
  assert.equal(await evaluate("document.querySelectorAll('.industry-item:not([hidden])').length"), withPractice);
  await noOverflow('industry advice');
  const plain = await evaluate("[...document.querySelectorAll('.industry-item')].find(a => !a.querySelector('[data-industry-practice]')).id");
  await navigate('industry/?practice=1#' + plain);
  assert.equal(await evaluate("document.querySelector('#industry-practice').checked"), false);
  assert.equal(await evaluate("document.getElementById(location.hash.slice(1)).hidden"), false);
  const detailed = await evaluate("document.querySelector('[data-industry-practice]').closest('article').id");
  await navigate('industry/#' + detailed);
  await waitFor(() => evaluate("document.getElementById(location.hash.slice(1))?.querySelector('[data-industry-practice]')?.open"), 'linked check expands');
  const timelineRoute = 'notes/agentic-infra-evolution/';
  const visibleTarget = selector => waitFor(() => evaluate(`(() => {
    const rect = document.querySelector(${JSON.stringify(selector + ':target')})?.getBoundingClientRect();
    return rect?.height > 0 && rect.top >= document.querySelector('.site-header').getBoundingClientRect().bottom && rect.top < innerHeight;
  })()`), 'visible anchor for ' + selector);
  await viewport(320, 720);
  await navigate('');
  await click('.evolution-preview li a');
  await visibleTarget('.turn h3');
  await navigate(timelineRoute);
  await noOverflow('evolution map');
  for (const branch of ['wait', 'write', 'join']) {
    await click('.network .' + branch);
    await visibleTarget('.stage h3');
    await waitFor(() => evaluate(`!!document.querySelector('.network .${branch}[aria-current=location]')`), 'stage highlighted');
    await click('.stage:has(h3:target) header a');
    await visibleTarget('.evolution-map h2');
  }
  await click('.evolution-map footer a');
  await visibleTarget('#八条技术路线');
  await click('.route-index input');
  assert.ok(await evaluate("document.querySelector('.mechanisms .condition').clientHeight > 0"));
  await noOverflow('questions by topic');
  await click('.route-index .mechanisms a');
  await visibleTarget('.turn h3');
  await evaluate("document.querySelector('.turn:has(h3:target) summary').focus()");
  for (const type of ['keyDown','keyUp']) await command('Input.dispatchKeyEvent', {
    type, key:'Enter', code:'Enter', windowsVirtualKeyCode:13, text:type === 'keyDown' ? '\r' : '',
  });
  await waitFor(() => evaluate("!!document.querySelector('.turn:has(h3:target) .evidence[open]')"), 'expand primary sources by keyboard');
  await noOverflow('expanded sources');
  await click('.route-index a[href="#推理与模型服务"]');
  await visibleTarget('#推理与模型服务');
  assert.equal(await evaluate("document.querySelector('.report-timing .hypothetical').clientHeight"), 0);
  await click('.report-timing input');
  assert.ok(await evaluate("document.querySelector('.report-timing .hypothetical').clientHeight > 0"));
  assert.match(await evaluate("document.querySelector('.report-timing .hypothetical').innerText"), /1,850/u);
  await noOverflow('report timing');
  await click('.routes a[href="#回到工单-r42"]');
  await visibleTarget('#回到工单-r42');
  await click('.document-body a[href$="#exercise"]');
  await visibleTarget('#exercise');
  await viewport(375, 720);
  await navigate(timelineRoute + '#year-2026');
  await waitFor(() => evaluate("document.querySelector('#year-2026[open]:not([hidden])')?.clientHeight > 0"), 'year permalink');
  await noOverflow('evolution year index');
  await click('#year-2026 .remaining summary');
  await noOverflow('expanded year index');
  await click('[data-year="2022"]');
  await waitFor(() => evaluate("location.hash === '#year-2022' && document.querySelector('#year-2022').open"), 'year change');
  const milestoneHash = await evaluate("document.querySelector('#year-2022 .events a').hash");
  await click('#year-2022 .events a');
  await visibleTarget('.evidence[open] .milestones li');
  assert.equal(await evaluate('location.hash'), milestoneHash);
  await click('.milestones li:target .milestone-year');
  await waitFor(() => evaluate("location.hash === '#year-2022' && document.querySelector('#year-2022').open"), 'return to source year');
  await evaluate("location.hash = '#year-2025'");
  await waitFor(() => evaluate(`document.querySelector('#year-2025').open &&
    document.querySelector('[data-year="2025"][aria-current]').getBoundingClientRect().top > 0 &&
    document.querySelector('#year-2025').getBoundingClientRect().top < innerHeight`), 'hidden year fragment revealed and scrolled into view');
  const story = await evaluate("document.querySelector('.milestone-news').hash");
  const milestone = await evaluate("document.querySelector('.milestone-news').closest('li').id");
  await evaluate("document.querySelector('.milestone-news').closest('details').open = true");
  await click('.milestone-news');
  await waitFor(() => evaluate(`location.hash === ${JSON.stringify(story)} && document.querySelector('.industry-item:target')?.clientHeight > 0`), 'related article opens');
  await click(`.industry-item:target .extended a[href$="#${milestone}"]`);
  await visibleTarget('.evidence[open] .milestones li');
  assert.equal(await evaluate('location.hash'), '#' + milestone);
  await noOverflow('evolution milestone');
  await navigate('');
  await command('Emulation.setScriptExecutionDisabled', {value: true});
  try {
    await navigate(timelineRoute + milestoneHash);
    await visibleTarget('.evidence[open] .milestones li');
    await click('.milestones li:target .milestone-year');
    await visibleTarget('#year-2022');
    assert.ok(await evaluate("document.querySelector('#year-2022 summary').clientHeight > 0"));
  } finally {
    await command('Emulation.setScriptExecutionDisabled', {value: false});
  }
  report.push('evolution map, route index, ledger, news and script-free evidence links');
  await navigate('resources/vllm-router/');
  await click('.profile-capabilities [data-capability="kv-aware-routing"] .capability-compare');
  await waitFor(() => evaluate("document.querySelector('#role-inference-orchestration [data-dimension]')?.value==='kv-aware-routing'"), 'compare routing across inference replicas');
  const routingGroup = '#role-inference-orchestration';
  await click(routingGroup + ' .comparison-case summary');
  await click(routingGroup + ' [data-check="prefill-decode-separation"]');
  await waitFor(() => evaluate("location.search.includes('dimension=prefill-decode-separation')"), 'compare separated prefill and decode');
  assert.ok(await evaluate("document.querySelectorAll('#role-inference-orchestration li:not([hidden]) .scope:not([hidden])').length >= 2"));
  await noOverflow('compare inference routing');
  await click(routingGroup + ' .case-conclusion a');
  await waitFor(() => evaluate("document.querySelector('.prose h3:target')?.id==='命中率相同为什么排队时间不同'"), 'open the routing replay in the serving guide');
  await navigate('resources/vllm/');
  const splitLink = '.profile-capabilities [data-capability="prefill-decode-separation"] .capability-compare';
  await click(splitLink);
  await waitFor(() => evaluate("document.querySelector('#role-inference-engine [data-dimension]')?.value==='prefill-decode-separation'"), 'profile opens the shared inference dimension');
  assert.equal(await evaluate("document.querySelectorAll('#role-inference-engine li:not([hidden]) .scope:not([hidden])').length"), 2);
  assert.ok(await evaluate("document.querySelector('[data-role-picker]').clientWidth>0"));
  await enter('[data-role-picker]', 'agent-framework', 'change');
  assert.equal(await evaluate("location.hash"), '#role-agent-framework');
  assert.equal(await evaluate("location.search"), '');
  await click('#role-agent-framework .comparison-case summary');
  await click('#role-agent-framework [data-check="workflow-recovery"]');
  assert.ok(await evaluate("document.activeElement.matches('[data-dimension]')"));
  assert.equal(await evaluate("document.querySelector('#role-agent-framework select').value"), 'workflow-recovery');
  const allCount = await evaluate("document.querySelectorAll('#role-agent-framework tbody tr').length");
  const evidenceCount = await evaluate("document.querySelectorAll('#role-agent-framework tbody [data-capability=workflow-recovery]').length");
  assert.ok(evidenceCount > 0 && evidenceCount < allCount);
  assert.equal(await evaluate("document.querySelectorAll('#role-agent-framework tr .unrecorded:not([hidden])').length"), allCount - evidenceCount);
  await click('#role-agent-framework [data-evidence-only]');
  assert.equal(await evaluate("document.querySelectorAll('#role-agent-framework tbody tr:not([hidden])').length"), evidenceCount);
  await noOverflow('comparison walkthrough');
  const filtered = await evaluate("location.search + location.hash");
  assert.match(filtered, /recorded=1/);
  await navigate('compare/' + filtered);
  assert.equal(await evaluate("document.querySelectorAll('#role-agent-framework tbody tr:not([hidden])').length"), evidenceCount);
  await enter('[data-role-picker]', 'policy-engine', 'change');
  await evaluate('history.back()');
  await waitFor(() => evaluate("!document.querySelector('#role-agent-framework').hidden && document.querySelector('#role-agent-framework [data-evidence-only]').checked"), 'back restores the filter and role');
  await enter('#role-agent-framework [data-dimension]', '', 'change');
  assert.equal(await evaluate("document.querySelectorAll('#role-agent-framework tbody tr:not([hidden])').length"), allCount);
  assert.equal(await evaluate('location.search'), '');
  await viewport(320,720);
  await navigate('compare/?dimension=unknown&recorded=1#role-agent-harness');
  assert.equal(await evaluate("document.querySelector('#role-agent-harness [data-dimension]').selectedIndex"), 0);
  assert.equal(await evaluate("document.querySelectorAll('#role-agent-harness tbody tr[hidden]').length"), 0);
  await click('#role-agent-harness .comparison-case summary');
  await noOverflow('compact role picker and open case');
  assert.ok(await evaluate("Array.from(document.querySelectorAll('.comparison-group')).every(group => group.querySelector('.baseline') && group.querySelectorAll('dl.decision dd').length === 2)"));
  await navigate('compare/#delivery-cost');
  const units = () => evaluate("Array.from(document.querySelectorAll('#delivery-cost [data-unit]'), node => node.textContent)");
  assert.deepEqual(await units(), ['1.33', '1.40']);
  assert.ok(await evaluate("document.querySelector('#delivery-cost h2').getBoundingClientRect().top < window.innerHeight"));
  await click('#delivery-cost [data-small]');
  assert.deepEqual(await units(), ['2.50', '1.50']);
  await enter('#delivery-cost [name=hosted-accepted]', '0');
  assert.deepEqual(await units(), ['2.50', '无法计算']);
  await enter('#delivery-cost [name=months]', '');
  assert.ok(await evaluate("document.querySelector('#delivery-cost [data-results]').hidden && document.querySelector('#delivery-cost [data-error]').innerText.includes('分摊月数')"));
  await click('#delivery-cost [type=reset]');
  await waitFor(() => evaluate("!document.querySelector('#delivery-cost [data-results]').hidden"), 'restore the cost example');
  assert.deepEqual(await units(), ['1.33', '1.40']);
  await noOverflow('cost exercise, invalid input and reset');
  await viewport(375,720);
  await navigate('compare/#role-sandbox-service');
  assert.ok(await evaluate("!document.querySelector('#role-sandbox-service').hidden"));
  await enter('#role-sandbox-service select','execution-isolation','change');
  assert.ok(await evaluate("!!document.querySelector('#role-sandbox-service li:not([hidden]) .scope:not([hidden])')"));
  assert.ok(await evaluate("getComputedStyle(document.querySelector('#role-sandbox-service tr:last-child')).display==='block'"));
  await click('[data-table-mode]');
  assert.ok(await evaluate("document.querySelector('#role-sandbox-service table').clientWidth>innerWidth"));
  await click('[data-all-roles]');
  await waitFor(()=>evaluate("document.querySelectorAll('.comparison-group[hidden]').length===0"),'all role groups shown');
  await navigate('resources/manus-cue/');
  await click('.profile-capabilities [data-capability="account-connection"] .capability-compare');
  await waitFor(() => evaluate("document.querySelector('#role-agent-product [data-dimension]')?.value==='account-connection'"), 'compare connected accounts');
  assert.ok(await evaluate("document.querySelectorAll('#role-agent-product li:not([hidden]) .scope:not([hidden])').length >= 2"));
  await click('#role-agent-product .comparison-case summary');
  await click('#role-agent-product [data-check="execution-environment-choice"]');
  await waitFor(() => evaluate("location.search.includes('dimension=execution-environment-choice')"), 'compare execution computers');
  await noOverflow('personal assistant comparison');
  await click('#role-agent-product .case-conclusion a');
  await waitFor(() => evaluate("document.querySelector('.prose h3:target')?.textContent.includes('同一份周报')"), 'open the weekly report walkthrough');
  await noOverflow('weekly report walkthrough');
  await navigate('notes/tools-protocols/#把一次查询和两份报告对上');
  await waitFor(() => evaluate("document.querySelector('.prose h2:target')?.textContent.includes('两份报告')"), 'order handoff checklist');
  await noOverflow('order handoff checklist');
  await click(`.prose a[href*="/a2a/#${encodeURIComponent('实验')}"]`);
  await waitFor(() => evaluate("document.querySelector('.prose h3:target ~ pre code.language-python')?.textContent.includes('def collect(events)')"), 'open A2A report example');
  await noOverflow('A2A report example');
  await navigate('resources/codebuddy-code/');
  await click('[data-lab-shortcut]');
  await waitFor(() => evaluate("document.querySelector('.prose h3:target ~ pre code.language-python')?.textContent.includes('package/cli/package.json')"), 'verify both published manifests');
  await noOverflow('SDK verification example');
  await navigate('resources/qwen-code/');
  await noOverflow('version matrix');
  const matrixToggle = '#typescript-sdk-与内置-cli-对照 ~ .reading-table-tools:not([hidden]) button';
  await click(matrixToggle);
  assert.ok(await evaluate("!!document.querySelector('.profile-body [data-rows] td a[href]')"));
  await click(matrixToggle);
  await click('[data-lab-shortcut]');
  await waitFor(() => evaluate("document.querySelector('h3:target')?.textContent.includes('暂存区')"), 'Git handoff experiment');
  assert.ok(await evaluate("document.querySelector('.prose h3:target ~ pre code.language-sh')?.textContent.includes('git worktree add')"));
  assert.ok(await evaluate("document.querySelectorAll('.profile-facts time').length>=2"));
  await navigate('notes/agent-harness/');
  await noOverflow('Harness guide');
  report.push('batching, compact mode, section search, news, mobile evidence and version matrix');
  if (measure) await measureSearch({ viewport, navigate, command, evaluate });
  console.log('Browser smoke passed:', report.join(' · '), '| mobile nav, search/IME/focus, table overflow and keyboard skip tested');
} finally {
  client?.close();
  if (processHandle && processHandle.exitCode === null) {
    processHandle.kill('SIGTERM');
    await Promise.race([new Promise(resolve => processHandle.once('exit', resolve)), delay(1500)]);
    if (processHandle.exitCode === null) processHandle.kill('SIGKILL');
  }
  if (server) await new Promise(resolve => server.close(resolve));
  if (profile) await rm(profile, { recursive:true, force:true }).catch(() => {});
}
