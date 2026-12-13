import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateMinutes } from './content';
import { faults, simulateRecovery, strategies } from './recovery';

test('recovery exposes the ambiguous window and never resubmits a saved receipt', () => {
  for (const fault of Object.keys(faults) as (keyof typeof faults)[]) {
    assert.equal(simulateRecovery(fault, 'reconcile').count, 1);
    assert.equal(simulateRecovery(fault, 'retry').count, fault === 'lost' ? 2 : 1);
    assert.equal(simulateRecovery(fault, 'hold').count, fault === 'before' ? 0 : 1);
    assert.equal(simulateRecovery(fault, 'hold').state, fault === 'saved' ? '已交付' : '待核对');
  }
  for (const strategy of Object.keys(strategies) as (keyof typeof strategies)[]) {
    assert.deepEqual(simulateRecovery('saved', strategy), simulateRecovery('saved', 'retry'));
  }
});

test('reading estimates count mixed-language prose and omit chart source', () => {
  assert.equal(estimateMinutes('甲'.repeat(350)), 1);
  assert.equal(estimateMinutes('甲'.repeat(350) + ' example'), 2);
  assert.equal(estimateMinutes('```mermaid\n' + 'long '.repeat(500) + '\n```'), 1);
});
