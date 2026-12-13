import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { renderMarkdown } from './content';
import { indexedProse } from './search-index';

const flow = [
  '```mermaid', 'flowchart TD', '  accTitle: 状态与执行', '  accDescr: 任务与工作区需要双向同步。',
  '  A[任务] <--> B[工作区]', '```',
].join('\n');

test('diagram geometry and accessible fallback are static and repeated diagrams have separate markers', async () => {
  const { html } = await renderMarkdown([flow, flow].join('\n\n'), 'notes/example.md');
  const { document } = parseHTML(html);
  const charts = [...document.querySelectorAll('figure')];
  assert.equal(charts.length, 2);
  const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const chart of charts) {
    const graphic = chart.querySelector('svg')!;
    assert.equal(graphic.getAttribute('aria-label'), '状态与执行');
    assert.equal(graphic.querySelector('desc')?.textContent, '任务与工作区需要双向同步。');
    assert.equal(chart.querySelector('summary')?.textContent, '查看图示源码');
    assert.ok(chart.querySelector('button[hidden]'));
    assert.equal(chart.querySelector('code')?.textContent?.trim(), flow.split('\n').slice(1, -1).join('\n'));
    const edge = graphic.querySelector('[data-part=edge]')!;
    for (const attr of ['marker-start', 'marker-end']) {
      const marker = edge.getAttribute(attr)!.slice(4, -1);
      assert.equal(graphic.querySelector(marker)?.localName, 'marker');
    }
    assert.equal(graphic.querySelector('[id$="-arrowhead-start"]')?.getAttribute('orient'), 'auto');
    assert.equal(graphic.querySelector('style, script, foreignObject, [href], [style]'), null);
  }
  assert.doesNotMatch(html, /https?:\/\/fonts\.|@import/u);
  assert.equal(indexedProse(html).body, '');
});

test('sequence diagrams distinguish a lost message from a returned receipt', async () => {
  const source = ['```mermaid','sequenceDiagram','  A->>B: 请求','  B--xA: 丢失','  B-->>A: 成功','```'].join('\n');
  const { document } = parseHTML((await renderMarkdown(source, 'notes/example.md')).html);
  const markers = [...document.querySelectorAll('[data-part=message] [marker-end]')].map(n => n.getAttribute('marker-end')!);
  assert.equal(markers.length, 3);
  assert.match(markers[1], /-lost\)$/u);
  assert.equal(markers[0], markers[2]);
  assert.notEqual(markers[0], markers[1]);
});

test('unsupported diagrams are reported with the file name and ordinal', async () => {
  await assert.rejects(renderMarkdown(flow + '\n\n```mermaid\nunsupported\n```', 'notes/check.md'), /notes\/check\.md diagram 2/u);
});
