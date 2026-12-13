import test from 'node:test';
import assert from 'node:assert/strict';
import { trialGroups } from './reliability';

test('the four-trial example agrees with the Python exercise', () => {
  const {groups, all, any} = trialGroups([true,true,false,true], 2);
  assert.deepEqual(groups.map(group => group.label), ['AB', 'AC', 'AD', 'BC', 'BD', 'CD']);
  assert.deepEqual(groups.map(group => group.hits), [2,1,2,1,2,1]);
  assert.equal(all, 3);
  assert.equal(any, 6);
});

test('all 64 settings agree with independent counts from binomial coefficients', () => {
  const choose = [[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]];
  for (const a of [false,true]) for (const b of [false,true])
  for (const c of [false,true]) for (const d of [false,true]) {
    const outcomes = [a,b,c,d];
    const successes = outcomes.filter(Boolean).length;
    for (const k of [1,2,3,4]) {
      const result = trialGroups(outcomes,k);
      assert.equal(result.groups.length, choose[4][k]);
      assert.equal(new Set(result.groups.map(group => group.label)).size, choose[4][k]);
      assert.equal(result.all, choose[successes][k] ?? 0);
      assert.equal(result.any, choose[4][k] - (choose[4 - successes][k] ?? 0));
    }
  }
  for (const k of [-1,0,5,1.5,NaN]) assert.throws(() => trialGroups([true,true,false,true], k));
  assert.throws(() => trialGroups([true], 1));
});
