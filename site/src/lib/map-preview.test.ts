import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { initMapPreview } from '../scripts/map-preview';

test('map preview synchronizes selection, status and native links while preserving direct map navigation', () => {
  const { document, window } = parseHTML(`<figure data-infrastructure-map>
    <a data-map-topic="runtime" href="/topics/runtime/">运行时</a>
    <a data-map-topic="serving" href="/topics/serving/">推理</a>
    <select data-map-select disabled>
      <option value="runtime" data-title="运行时" data-count="26" data-scope="核心能力" data-description="任务状态" data-topic-url="/topics/runtime/" data-filter-url="/resources/?topic=runtime">运行时</option>
      <option value="serving" data-title="推理" data-count="5" data-scope="关联基础设施" data-description="模型服务" data-topic-url="/topics/serving/" data-filter-url="/resources/?topic=serving">推理</option>
    </select>
    <p data-map-status role="status"></p><p data-map-description></p>
    <a data-map-topic-link></a><a data-map-filter-link></a>
  </figure>`);
  const root = document.querySelector<HTMLElement>('figure')!;
  const select = root.querySelector<HTMLSelectElement>('select')!;
  let selected = 'runtime';
  Object.defineProperty(select, 'value', { get: () => selected, set: value => { selected = value; } });
  initMapPreview(root);
  assert.equal(select.disabled, false);
  assert.match(root.querySelector('[data-map-status]')!.textContent!, /运行时 · 26 条资料/);
  const serving = root.querySelector<HTMLAnchorElement>('[data-map-topic="serving"]')!;
  serving.dispatchEvent(new window.Event('focus'));
  assert.equal(select.value, 'serving');
  assert.equal(root.querySelector('[data-map-description]')!.textContent, '模型服务');
  assert.equal(root.querySelector('[data-map-filter-link]')!.getAttribute('href'), '/resources/?topic=serving');
  assert.equal(root.querySelector('[data-map-topic-link]')!.getAttribute('href'), '/topics/serving/');
  assert.equal(root.querySelectorAll('[data-map-active="true"]').length, 1);
  assert.equal(serving.getAttribute('data-map-active'), 'true');
  assert.equal(serving.getAttribute('href'), '/topics/serving/');
  select.value = 'runtime';
  select.dispatchEvent(new window.Event('change'));
  assert.equal(root.querySelector('[data-map-active]')?.getAttribute('data-map-topic'), 'runtime');
  // An invalid selection cannot create a broken navigation target.
  select.value = 'unknown';
  select.dispatchEvent(new window.Event('change'));
  assert.equal(root.querySelector('[data-map-topic-link]')!.getAttribute('href'), '/topics/runtime/');
});
