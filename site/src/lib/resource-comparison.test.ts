import assert from 'node:assert/strict';
import test from 'node:test';
import { getResources } from './content';
import { comparableGroups } from './resource-comparison';

test('comparison groups use the same primary project role, preserve catalog order and omit singletons', async () => {
  const resources = await getResources();
  const groups = comparableGroups(resources);
  assert.ok(groups.length > 0);
  const seen = new Set<string>();
  for (const group of groups) {
    assert.ok(group.resources.length >= 2);
    assert.deepEqual(group.resources, resources.filter(item => item.type === 'project' && item.role === group.role));
    for (const resource of group.resources) {
      assert.ok(!seen.has(resource.slug));
      seen.add(resource.slug);
    }
  }
  for (const resource of resources) {
    const peers = resources.filter(item => item.type === 'project' && item.role && item.role === resource.role);
    assert.equal(seen.has(resource.slug), resource.type === 'project' && peers.length >= 2);
  }
  const first = groups[0].resources[0];
  assert.deepEqual(comparableGroups([first, {...first, slug: 'reference', type: 'paper'}]), []);
  assert.deepEqual(comparableGroups([first, {...first, slug: 'unclassified', role: undefined}]), []);
  assert.deepEqual(comparableGroups([]), []);
});
