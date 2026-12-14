import assert from 'node:assert/strict';
import test from 'node:test';
import { refundCases, auditRefund } from './refund';

test('the same net amount can hide an extra refund followed by a reversal', () => {
  assert.deepEqual(refundCases.map(c => auditRefund(c.entries)), [
    { net: 80, count: 2, pass: false },
    { net: 80, count: 1, pass: true },
    { net: 160, count: 2, pass: false },
    { net: 90, count: 1, pass: false },
  ]);
});

test('an empty ledger or a different version at the approved amount cannot pass', () => {
  const original = refundCases[1].entries[0];
  assert.equal(auditRefund([]).pass, false);
  assert.equal(auditRefund([{ ...original, version: 'v2' }]).pass, false);
  assert.equal(auditRefund([{ ...original, amount: 90 }]).pass, false);
});
