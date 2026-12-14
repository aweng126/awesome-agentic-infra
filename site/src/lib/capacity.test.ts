import assert from 'node:assert/strict';
import test from 'node:test';
import { estimate, initialLoad, minutesShown } from './capacity';

test('headroom, not total throughput, clears the backlog', () => {
  const active = estimate(initialLoad);
  assert.equal(active.throughput, 50);
  assert.equal(active.spare, 20);
  assert.equal(active.drainTime, 5);
  assert.deepEqual(active.points, [{ minute: 0, files: 100 }, { minute: 5, files: 0 }, { minute: 10, files: 0 }]);
  assert.equal(estimate({ ...initialLoad, arrivals: 0 }).drainTime, 2);
});

test('a cold start and a downstream limit can give the same time but different queues', () => {
  const cold = estimate({ ...initialLoad, warmup: 2 });
  const capped = estimate({ ...initialLoad, limit: 40 });
  assert.equal(cold.remaining(1), 130);
  assert.equal(cold.remaining(2), 160);
  assert.equal(capped.remaining(2), 80);
  assert.equal(cold.drainTime, 10);
  assert.equal(capped.drainTime, 10);
  const both = estimate({ ...initialLoad, warmup: 2, limit: 40, slots: 16 });
  assert.equal(both.drainTime, 18);
  assert.equal(both.remaining(minutesShown), 80);
  assert.equal(both.points.at(-1)?.minute, minutesShown);
});

test('a 5-minute deadline after 2 minutes of startup requires capacity at both stages', () => {
  const goal = { ...initialLoad, warmup: 2, slots: 17, limit: 85 };
  assert.equal(estimate(goal).remaining(5), 0);
  assert.equal(estimate({ ...goal, slots: 16 }).remaining(5), 10);
  assert.equal(estimate({ ...goal, limit: 60 }).remaining(5), 70);
});

test('flat and growing queues have no finite drain time', () => {
  const flat = estimate({ ...initialLoad, slots: 6 });
  assert.equal(flat.drainTime, null);
  assert.equal(flat.remaining(60), 100);
  const growing = estimate({ ...initialLoad, limit: 20, warmup: 2 });
  assert.equal(growing.drainTime, null);
  assert.equal(growing.remaining(10), 240);
});

test('the chart includes fractional crossings and never draws outside the displayed interval', () => {
  const fast = estimate({ ...initialLoad, slots: 12 });
  assert.equal(fast.points[1].minute, 100 / 30);
  assert.equal(fast.points[1].files, 0);
  for (const arrivals of [10, 30, 70]) for (const slots of [2, 6, 10, 17, 20])
    for (const limit of [20, 60, 85, 100]) for (const warmup of [0, 2, 4]) {
      const { drainTime, points, remaining, spare } = estimate({ arrivals, slots, warmup, limit });
      assert.equal(drainTime === null, spare <= 0);
      if (drainTime !== null) assert.ok(remaining(drainTime) < 1e-8);
      assert.ok(points.every((p, i) => p.files >= 0 && Number.isFinite(p.files) && p.minute <= minutesShown
        && (!i || p.minute > points[i-1].minute)));
    }
});
