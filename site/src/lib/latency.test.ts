import test from 'node:test';
import assert from 'node:assert/strict';
import { timing, stages } from './latency';

test('latency exercise matches the guide and handles ties and regressions', () => {
  assert.equal(timing(stages.map(s => s.initial)).total, 70);
  assert.deepEqual(timing([12,30,4,20]), {total:66, saved:4, excess:16, bottlenecks:['文档检索']});
  assert.equal(timing([12,10,8,20]).excess, 0);
  assert.equal(timing([20,30,8,30]).bottlenecks.length, 2);
  assert.equal(timing([12,30,8,21]).saved, -1);
});
