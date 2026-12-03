import assert from 'node:assert/strict';
import test from 'node:test';
import { capabilityCoverage, capabilityFilterGroups } from './capability-coverage';
import { capabilityGroups, capabilityLabels } from './resource-taxonomy';
import type { Resource } from './content';
import { getResources } from './content';

test('capability coverage counts projects and unique evidenced dimensions and topics without treating missing records as negative evidence', () => {
  const evidence = { id: 'trace-analysis', scope: 'scope', source: 'https://example.org' } as const;
  const records: Pick<Resource, 'type' | 'topicSlug' | 'capabilities'>[] = [
    { type: 'project', topicSlug: 'one', capabilities: [evidence] },
    { type: 'project', topicSlug: 'one', capabilities: [] },
    { type: 'project', topicSlug: 'two', capabilities: [evidence] },
    { type: 'paper', topicSlug: 'three', capabilities: [] },
  ];
  assert.deepEqual(capabilityCoverage(records), { projectCount: 3, recordedCount: 2, topicCount: 2, dimensionCount: 1, evidenceCount: 2 });
  assert.deepEqual(capabilityCoverage([]), { projectCount: 0, recordedCount: 0, topicCount: 0, dimensionCount: 0, evidenceCount: 0 });
});

test('every published project retains at least one reviewed capability record', async () => {
  const resources = await getResources();
  const projects = resources.filter(resource => resource.type === 'project');
  assert.ok(projects.length > 0);
  const missing = projects.filter(resource => !resource.capabilities.length || !resource.reviewedAt);
  assert.deepEqual(missing.map(resource => resource.slug), [], 'Published projects without reviewed capability evidence');
  const coverage = capabilityCoverage(resources);
  assert.equal(coverage.recordedCount, coverage.projectCount);
  assert.equal(coverage.topicCount, new Set(projects.map(resource => resource.topicSlug)).size);
});

test('capability filter groups contain every taxonomy ID exactly once and omit unrecorded capabilities', async () => {
  const groupedIds = capabilityGroups.flatMap(group => [...group.ids]);
  assert.equal(groupedIds.length, new Set(groupedIds).size);
  assert.deepEqual(new Set(groupedIds), new Set(Object.keys(capabilityLabels)));
  const evidence = { id: 'context-retrieval', scope: 'scope', source: 'https://example.org' } as const;
  assert.deepEqual(capabilityFilterGroups([{ capabilities: [evidence] }, { capabilities: [evidence] }]), [
    { label: '记忆与上下文', options: [{ id: 'context-retrieval', label: capabilityLabels['context-retrieval'] }] },
  ]);
  assert.deepEqual(capabilityFilterGroups([]), []);
  const resources = await getResources();
  assert.deepEqual(new Set(capabilityFilterGroups(resources).flatMap(group => group.options.map(option => option.id))), new Set(resources.flatMap(resource => resource.capabilities.map(item => item.id))));
});
