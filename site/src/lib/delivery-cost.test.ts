import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBills, deliveryCost, exampleCosts, showAmount } from './delivery-cost';

test('the smaller bill can cost more per accepted report', () => {
  const [self, hosted] = exampleCosts.map(plan => deliveryCost(100,6,plan)!);
  assert.deepEqual(self, { usage: 50, spread: 10, total: 120, count: 90, unit: 120/90 });
  assert.deepEqual(hosted, { usage: 100, spread: 5, total: 105, count: 75, unit: 105/75 });
  assert.match(compareBills(self, hosted), /^自建的月总成本更高/);
  assert.match(compareBills(self, { ...hosted, unit: null }), /无法比较/);
  assert.match(compareBills(self, self), /接近/);
  assert.equal(showAmount(0.001), '<0.01');
  assert.equal(showAmount(0, true), '0.00');
  assert.ok(self.total > hosted.total && self.unit! < hosted.unit!);
  assert.deepEqual(exampleCosts.map(plan => deliveryCost(40,6,plan)?.unit), [2.5,1.5]);
});

test('no deliveries have no unit cost and a fractional expectation is preserved', () => {
  const base = exampleCosts[0];
  assert.equal(deliveryCost(8,12,{...base,accepted:0})?.unit,null);
  assert.equal(deliveryCost(1,12,base)?.count,0.9);
  assert.equal(deliveryCost(1,12,base)?.spread,5);
  assert.equal(deliveryCost(1,1,{ fixed:0, migration:0, variable:0, accepted:100 })?.unit,0);
  for (const bad of [NaN,-1,Infinity]) {
    for (const key of ['fixed','variable','migration','accepted']) {
      assert.equal(deliveryCost(1,1,{ ...base, [key]:bad }),null);
    }
  }
  assert.equal(deliveryCost(1,1,{...base,accepted:101}),null);
  assert.equal(deliveryCost(1,0,base),null);
  assert.equal(deliveryCost(0,12,base),null);
  assert.equal(deliveryCost(2.5,12,base),null);
});
