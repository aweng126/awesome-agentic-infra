import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { initIndustryFilter } from '../scripts/industry-filter';

test('industry topics filter editions, update counts, keep unrelated URL parameters and reveal direct anchors', () => {
  const { document, window } = parseHTML(`<main>
    <select id="industry-topic-filter" disabled><option value="all">全部</option><option value="memory">记忆</option><option value="tools">工具</option><option value="empty">暂无</option></select>
    <p data-industry-result-count></p><button data-industry-reset hidden>清除</button>
    <nav class="industry-edition-index">
      <a data-industry-edition-link="first"><span data-industry-edition-count>2</span></a>
      <a data-industry-edition-link="second"><span data-industry-edition-count>1</span></a>
    </nav>
    <section class="industry-edition" id="first"><span data-industry-edition-count>2</span>
      <article data-industry-topic="memory" id="memory-one"></article><article data-industry-topic="tools" id="tools-one"></article>
    </section>
    <section class="industry-edition" id="second"><span data-industry-edition-count>1</span>
      <article data-industry-topic="tools" id="tools-two"></article>
    </section>
    <div data-industry-empty hidden><button data-industry-reset>查看全部</button></div>
  </main>`);
  const select = document.querySelector<HTMLSelectElement>('select')!;
  let selected = 'all';
  Object.defineProperty(select, 'value', {get: () => selected, set: value => { selected = value; }});
  const target = new EventTarget();
  let url = new URL('https://example.test/industry/?topic=memory&ref=topic');
  const browser = Object.assign(target, {
    get location() { return { href: url.href }; },
    history: { state: { preserved: true }, replaceState(state: unknown, _unused: string, next: URL) {
      assert.deepEqual(state, { preserved: true });
      url = new URL(next);
    }},
  }) as unknown as Window;
  // Object.assign copies accessors, so retain a live location getter.
  Object.defineProperty(browser, 'location', {get: () => ({href: url.href})});
  const one = document.getElementById('memory-one')!;
  const another = document.getElementById('tools-two')!;
  let scrolled = false;
  Object.defineProperty(another, 'scrollIntoView', {value: () => { scrolled = true; }});
  const visible = () => [...document.querySelectorAll<HTMLElement>('[data-industry-topic]')].filter(item => !item.hidden).map(item => item.id);
  const change = (value: string) => { select.value = value; select.dispatchEvent(new window.Event('change')); };
  const count = () => document.querySelector('[data-industry-result-count]')?.textContent;
  initIndustryFilter(document.querySelector('main')!, browser);
  assert.equal(select.disabled, false);
  assert.equal(select.value, 'memory');
  assert.deepEqual(visible(), ['memory-one']);
  assert.equal(count(), '共 1 条动态');
  assert.equal(document.getElementById('second')!.hidden, true);
  assert.equal(document.querySelector<HTMLElement>('[data-industry-edition-link="second"]')!.hidden, true);
  assert.equal(document.querySelector('#first [data-industry-edition-count]')!.textContent, '1');
  change('tools');
  assert.equal(one.hidden, true);
  assert.deepEqual(visible(), ['tools-one', 'tools-two']);
  assert.equal(count(), '共 2 条动态');
  assert.equal(url.searchParams.get('topic'), 'tools');
  assert.equal(url.searchParams.get('ref'), 'topic');
  change('empty');
  assert.equal(count(), '共 0 条动态');
  assert.equal(document.querySelector<HTMLElement>('[data-industry-empty]')!.hidden, false);
  assert.equal(document.querySelector<HTMLElement>('.industry-edition-index')!.hidden, true);
  url.hash = '#tools-two';
  target.dispatchEvent(new Event('hashchange'));
  assert.equal(select.value, 'all', 'Incompatible direct anchors restore the full archive');
  assert.equal(scrolled, true);
  assert.equal(url.hash, '#tools-two');
  assert.equal(url.searchParams.get('topic'), null);
  assert.deepEqual(visible(), ['memory-one', 'tools-one', 'tools-two']);
  change('memory');
  document.querySelector<HTMLButtonElement>('[data-industry-reset]')!.click();
  assert.equal(select.value, 'all');
  assert.equal(url.searchParams.get('topic'), null);
  assert.equal(url.hash, '');
  assert.equal(count(), '共 3 条动态');
  url.searchParams.set('topic', 'invalid');
  target.dispatchEvent(new Event('popstate'));
  assert.equal(select.value, 'all');
  assert.equal(url.searchParams.get('topic'), null);
});
