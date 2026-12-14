import test from 'node:test';
import assert from 'node:assert/strict';
import { failureOutcome, expiredLeaseOutcome, retryDelayMs, retryAt } from '../src/policy.ts';
const p = {maxAttempts: 3, baseDelayMs: 60000, maxDelayMs: 180000};
test('transient failures retry up to total attempt cap', () => {
  assert.equal(failureOutcome('idempotent','transient',1,p),'retry');
  assert.equal(failureOutcome('idempotent','transient',3,p),'failed');
});
test('ambiguous non-idempotent work is never automatically replayed', () => {
  assert.equal(expiredLeaseOutcome('non-idempotent',1,p),'uncertain');
  assert.equal(failureOutcome('non-idempotent','ambiguous',3,p),'uncertain');
});
test('expired replay-safe lease obeys retry cap', () => {
  assert.equal(expiredLeaseOutcome('idempotent',2,p),'retry');
  assert.equal(expiredLeaseOutcome('idempotent',3,p),'failed');
});
test('quota and revocation block instead of retrying blindly', () => {
  assert.equal(failureOutcome('idempotent','quota',1,p),'blocked');
  assert.equal(failureOutcome('non-idempotent','revoked',1,p),'blocked');
  assert.equal(failureOutcome('idempotent','permanent',1,p),'failed');
});
test('bounded exponential backoff, jitter and provider delay', () => {
  assert.equal(retryDelayMs(1,p,0),30000);
  assert.equal(retryDelayMs(2,p,1),120000);
  assert.equal(retryDelayMs(3,p,1),180000);
  assert.equal(retryAt(1000,2000,10000),10000);
  assert.equal(retryAt(1000,2000),3000);
});
test('reject invalid retry inputs', () => {
  assert.throws(()=>retryDelayMs(0,p,0));
  assert.throws(()=>retryDelayMs(1,p,NaN));
  assert.throws(()=>retryAt(0,-1));
});
