import assert from 'node:assert/strict';
import test from 'node:test';
import { navigationScrollDelta } from './mobile-navigation';

test('current mobile navigation link is revealed with minimum horizontal movement only when clipped', () => {
  assert.equal(navigationScrollDelta(0, 320, 20, 65), 0);
  assert.equal(navigationScrollDelta(0, 320, 300, 370), 58);
  assert.equal(navigationScrollDelta(20, 340, -5, 40), -33);
  assert.equal(navigationScrollDelta(0, 0, 10, 30), 0);
  assert.equal(navigationScrollDelta(0, 320, 0, 0), 0);
});
