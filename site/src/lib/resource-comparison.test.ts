import assert from 'node:assert/strict';
import test from 'node:test';
import { getResources } from './content';
import { comparableGroups, crossTopicCapabilities } from './resource-comparison';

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

test('cross-topic navigation counts only project evidence for shared dimensions, without implying equivalent products', async () => {
  const resources = await getResources();
  const source = resources.find(resource => resource.slug === 'codex')!;
  const evidence = source.capabilities[0];
  const fixture = [
    source,
    { ...source, topicSlug: 'other', topicZhTitle: '另一主题', capabilities: [evidence] },
    { ...source, topicSlug: 'other', topicZhTitle: '另一主题', capabilities: [evidence, evidence] },
    { ...source, topicSlug: 'different', type: 'paper' as const, capabilities: [evidence] },
    { ...source, topicSlug: 'different', capabilities: [] },
  ];
  assert.deepEqual(crossTopicCapabilities(source, fixture), [{ id: evidence.id, topics: [{ topic: 'other', label: '另一主题', count: 2 }] }]);
  assert.deepEqual(crossTopicCapabilities({ ...source, type: 'paper' }, fixture), []);
  assert.deepEqual(crossTopicCapabilities(source, [source]), []);
  let linkedProfiles = 0;
  for (const resource of resources) {
    const groups = crossTopicCapabilities(resource, resources);
    if (groups.length) linkedProfiles++;
    for (const group of groups) {
      assert.ok(resource.capabilities.some(item => item.id === group.id));
      for (const topic of group.topics) {
        assert.notEqual(topic.topic, resource.topicSlug);
        assert.equal(topic.count, resources.filter(item => item.type === 'project' && item.topicSlug === topic.topic && item.capabilities.some(capability => capability.id === group.id)).length);
      }
    }
  }
  assert.ok(linkedProfiles > 0);
});
