import assert from 'node:assert/strict';
import test from 'node:test';
import { capabilityCoverage } from './capability-coverage';
import type { Resource } from './content';
import { getResources } from './content';

test('capability coverage counts projects and unique evidenced dimensions and topics without treating missing records as negative evidence', async () => {
  const evidence = { id: 'trace-analysis', scope: 'scope', source: 'https://example.org' } as const;
  const records: Pick<Resource, 'type' | 'topicSlug' | 'capabilities'>[] = [
    { type: 'project', topicSlug: 'one', capabilities: [evidence] },
    { type: 'project', topicSlug: 'one', capabilities: [] },
    { type: 'project', topicSlug: 'two', capabilities: [evidence] },
    { type: 'paper', topicSlug: 'three', capabilities: [] },
  ];
  assert.deepEqual(capabilityCoverage(records), { projectCount: 3, recordedCount: 2, topicCount: 2, dimensionCount: 1, evidenceCount: 2 });
  assert.deepEqual(capabilityCoverage([]), { projectCount: 0, recordedCount: 0, topicCount: 0, dimensionCount: 0, evidenceCount: 0 });
  const coverage = capabilityCoverage(await getResources());
  assert.ok(coverage.recordedCount >= 7);
  assert.ok(coverage.topicCount >= 2);
});
