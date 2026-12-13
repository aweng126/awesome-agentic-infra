import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { initGlobalSearch } from '../scripts/global-search';
import type { SearchItem } from './search';

test('global search fetches only on open, retries a failed response and keeps latest query during loading', async () => {
  const { document, window } = parseHTML(`<!doctype html><html><body>
    <button data-search-open>搜索</button>
    <dialog id="search-dialog" data-search-index="/awesome-agentic-infra/search-index.json">
      <input id="global-search" /><button data-search-close>关闭</button>
      <span id="search-status"></span><div id="search-results"></div>
    </dialog>
  </body></html>`);
  const dialog = document.querySelector<HTMLDialogElement>('#search-dialog')!;
  const input = document.querySelector<HTMLInputElement>('#global-search')!;
  const status = document.querySelector('#search-status')!;
  Object.defineProperty(dialog, 'open', { get: () => dialog.hasAttribute('open') });
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => {
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new window.Event('close'));
  };
  const items: SearchItem[] = [
    { title: '其他资料', description: '概要', category: '导览', url: '/guide/', keywords: '', body: '关于任务上下文的独有正文' },
    { title: 'Agent Context', description: '另一个项目', category: '项目', url: '/project/', keywords: '', aliases: ['任务上下文'] },
  ];
  let calls = 0;
  let finish!: (response: Response) => void;
  const load: typeof fetch = async url => {
    assert.equal(url, '/awesome-agentic-infra/search-index.json');
    calls++;
    if (calls === 1) return new Response('', { status: 503 });
    return new Promise<Response>(resolve => { finish = resolve; });
  };
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
  initGlobalSearch(document, load);
  assert.equal(calls, 0);
  click('[data-search-open]');
  assert.match(status.textContent!, /正在加载/);
  assert.equal(document.querySelector('#search-results')?.getAttribute('aria-busy'), 'true');
  await flush();
  assert.equal(calls, 1);
  assert.match(status.textContent!, /未能加载/);
  assert.equal(document.querySelector('#search-results')?.getAttribute('aria-busy'), 'false');
  click('.search-show-all');
  await flush();
  assert.equal(calls, 2);
  input.value = '任务上下文';
  input.dispatchEvent(new window.Event('input'));
  finish(new Response(JSON.stringify(items)));
  await flush();
  assert.match(status.textContent!, /找到 2 条/);
  assert.deepEqual([...document.querySelectorAll('.search-result strong')].map(item => item.textContent), ['Agent Context', '其他资料']);
  assert.match(document.querySelectorAll('.search-result-category')[1].textContent!, /正文命中/);
  input.value = '独有正文';
  input.dispatchEvent(new window.Event('input'));
  assert.equal(document.querySelectorAll('.search-result').length, 1);
  assert.match(document.querySelector('.search-result p')!.textContent!, /独有正文/);
  // IME candidate confirmation must not navigate or replace search results mid-composition.
  let focused: HTMLElement = input;
  Object.defineProperty(document, 'activeElement', { get: () => focused });
  input.dispatchEvent(new window.Event('compositionstart'));
  input.value = '任务上下文';
  input.dispatchEvent(new window.Event('input'));
  assert.equal(document.querySelectorAll('.search-result').length, 1, 'composition keeps current results');
  const press = (key: string, isComposing = false) => {
    const event = new window.Event('keydown', { bubbles: true, cancelable: true });
    Object.defineProperties(event, { key: { value: key }, isComposing: { value: isComposing } });
    dialog.dispatchEvent(event);
    return event.defaultPrevented;
  };
  assert.equal(press('Enter', true), false);
  input.dispatchEvent(new window.Event('compositionend'));
  assert.equal(document.querySelectorAll('.search-result').length, 2);
  focused = document.querySelector<HTMLButtonElement>('[data-search-close]')!;
  assert.equal(press('ArrowDown'), false, 'close button keeps native keyboard behavior');
  click('[data-search-close]');
  click('[data-search-open]');
  await flush();
  assert.equal(calls, 2, 'Successfully loaded index is reused after reopening');
});

test('quick links survive slow and failed loads, and a retry searches the latest input with text-only marks', async () => {
  const { document, window } = parseHTML(`<!doctype html><html><body>
    <button data-search-open>搜索</button>
    <dialog id="search-dialog" data-search-index="/index.json">
      <input id="global-search" /><span id="search-status"></span>
      <template id="search-start"><div class="search-start"><a class="search-result" href="/topics/">主题</a></div></template>
      <div id="search-results"></div>
    </dialog>
  </body></html>`);
  const dialog = document.querySelector<HTMLDialogElement>('#search-dialog')!;
  const input = document.querySelector<HTMLInputElement>('#global-search')!;
  const results = document.querySelector<HTMLElement>('#search-results')!;
  const setQuery = (value: string) => {
    input.value = value;
    input.dispatchEvent(new window.Event('input'));
  };
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  let resolve!: (value: Response) => void;
  let calls = 0;
  initGlobalSearch(document, async () => {
    calls++;
    return new Promise<Response>(done => { resolve = done; });
  });
  const flush = () => new Promise<void>(done => setImmediate(done));
  document.querySelector<HTMLElement>('[data-search-open]')!.click();
  const link = results.querySelector('a');
  assert.equal(link?.textContent, '主题');
  assert.equal(results.getAttribute('aria-busy'), 'true');
  await flush();
  resolve(new Response('', { status: 503 }));
  await flush();
  assert.equal(results.querySelector('a'), link);
  assert.ok(results.querySelector('button'));
  setQuery('MCP');
  assert.equal(results.querySelector('a'), null);
  setQuery('');
  assert.equal(results.querySelector('a')?.textContent, '主题');
  assert.equal(results.querySelectorAll('button').length, 1);
  results.querySelector('button')!.click();
  assert.equal(results.querySelector('button'), null);
  setQuery('<img>');
  await flush();
  resolve(Response.json([{ title: '格式 <img>', description: '…文本 <img>…', url: '/result/', category: '资料', keywords: '' }]));
  await flush();
  assert.equal(calls, 2);
  assert.equal(results.getAttribute('aria-busy'), 'false');
  assert.equal(results.querySelector('img'), null);
  assert.equal(results.querySelector('strong mark')?.textContent, '<img>');
  assert.equal(results.querySelector('p mark')?.textContent, '<img>');
  results.querySelector<HTMLElement>('p mark')!.click();
  assert.equal(dialog.open, false);
});
