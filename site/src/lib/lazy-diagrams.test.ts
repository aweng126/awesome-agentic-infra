import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { initLazyDiagrams, type DiagramEngine } from '../scripts/lazy-diagrams';

test('diagram library loads only on a near-viewport request; theme refresh re-renders only requested charts', async () => {
  const { document } = parseHTML('<html><body><pre id="a"><code class="language-mermaid">graph A</code></pre><pre id="b"><code class="language-mermaid">graph B</code></pre></body></html>');
  let loads=0, theme='', request!: (target: HTMLElement)=>void;
  const rendered: string[]=[];
  const engine: DiagramEngine = {
    initialize: config => { assert.equal(config.securityLevel,'strict'); theme=config.theme; },
    render: async (_id, source) => { rendered.push(theme+':'+source); return {svg:'<svg><title>示意图</title></svg>'}; },
  };
  const controller=initLazyDiagrams(document,{
    observe: (targets, callback) => { assert.equal(targets.length,2); request=callback; },
    load: async()=>{loads++;return engine;},
  });
  assert.equal(loads,0);
  document.documentElement.dataset.theme='dark';
  await controller.refreshTheme();
  assert.equal(loads,0,'Theme changes alone do not load the chart engine');
  request(document.getElementById('a')!);
  await controller.refreshTheme();
  assert.equal(loads,1);
  assert.deepEqual(rendered,['dark:graph A']);
  assert.equal(document.querySelectorAll('.mermaid-diagram').length,1);
  assert.equal(document.querySelector('.mermaid-diagram')?.getAttribute('tabindex'),'0');
  assert.equal(document.querySelector('.diagram-source pre')?.id,'a');
  assert.ok(!document.getElementById('b')?.closest('details'));
  document.documentElement.dataset.theme='light';
  await controller.refreshTheme();
  assert.deepEqual(rendered,['dark:graph A','neutral:graph A']);
  request(document.getElementById('b')!);
  await controller.refreshTheme();
  assert.deepEqual(rendered,['dark:graph A','neutral:graph A','neutral:graph B']);
  assert.equal(loads,1);
  assert.equal(document.querySelectorAll('.diagram-source').length,2);
});

test('failed chart preserves original source and does not block a later chart', async () => {
  const { document } = parseHTML('<html><body><pre id="a"><code class="language-mermaid">bad</code></pre><pre id="b"><code class="language-mermaid">good</code></pre></body></html>');
  const controller=initLazyDiagrams(document,{
    observe:(targets, request)=>targets.forEach(request),
    load:async()=>({initialize:()=>{},render:async(_id,source)=>{if(source==='bad')throw new Error('render');return{svg:'<svg />'};}}),
  });
  await controller.refreshTheme();
  assert.ok(document.getElementById('a')&&!document.getElementById('a')?.closest('details'));
  assert.equal(document.querySelectorAll('.mermaid-diagram').length,1);
  assert.equal(document.querySelector('.diagram-source pre')?.id,'b');
});
