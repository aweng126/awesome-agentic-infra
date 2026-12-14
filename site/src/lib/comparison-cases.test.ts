import test from 'node:test';
import assert from 'node:assert/strict';
import { getResources } from './content';
import { comparableGroups } from './resource-comparison';
import { comparisonCase } from './comparison-cases';
import { getSearchIndex } from './search-index';

test('every comparison walks through a task using distinct dimensions backed by the catalog', async () => {
  const projects = await getResources();
  const examples = new Set<string>();
  const search = (await getSearchIndex()).filter(item => item.category === '方案对比');
  for (const { role, resources } of comparableGroups(projects)) {
    const practice = comparisonCase(role);
    assert.ok(practice, role + ' needs an editorial walkthrough');
    assert.ok(!examples.has(practice.question));
    examples.add(practice.question);
    assert.ok(practice.baseline && practice.trigger && practice.migration);
    const entry = search.find(item => item.url.endsWith('/compare/#role-' + role));
    for (const note of [practice.baseline, practice.trigger, practice.migration]) {
      assert.ok(entry?.body?.includes(note), role + ' missing decision context');
    }
    const ids = practice.checks.map(([id]) => id);
    assert.ok(ids.length >= 2 && new Set(ids).size === ids.length);
    for (const id of ids) {
      assert.ok(resources.some(project => project.capabilities.some(c => c.id === id && c.source)),
        role + ' has no evidence for ' + id);
    }
    assert.ok(search.some(item => item.description === practice.question && item.url.endsWith('/compare/#role-' + role)));
  }
  assert.equal(search.length, examples.size);
});
