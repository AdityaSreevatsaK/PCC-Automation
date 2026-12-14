/** Pure reference policy, not a persistence or scheduling adapter. */
export type ReplayMode = 'idempotent' | 'non-idempotent';
export type Outcome = 'retry' | 'failed' | 'uncertain' | 'blocked';
export type Failure = 'transient' | 'permanent' | 'quota' | 'revoked' | 'ambiguous';
export interface RetryPolicy {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
}
export function failureOutcome(mode: ReplayMode, failure: Failure, attempts: number,
  policy: RetryPolicy): Outcome {
  if (failure === 'ambiguous' && mode === 'non-idempotent') return 'uncertain';
  if (failure === 'quota' || failure === 'revoked') return 'blocked';
  if (failure === 'permanent' || attempts >= policy.maxAttempts) return 'failed';
  return 'retry';
}
export function retryDelayMs(attempts: number, policy: RetryPolicy, jitter: number): number {
  if (!Number.isInteger(attempts) || attempts < 1 || !Number.isInteger(policy.maxAttempts) ||
      policy.maxAttempts < 1 || attempts > policy.maxAttempts ||
      !Number.isSafeInteger(policy.baseDelayMs) || policy.baseDelayMs < 1 ||
      !Number.isSafeInteger(policy.maxDelayMs) || policy.maxDelayMs < policy.baseDelayMs ||
      !Number.isFinite(jitter) || jitter < 0 || jitter > 1) throw new RangeError('Invalid retry policy');
  const ceiling = Math.min(policy.maxDelayMs, policy.baseDelayMs * 2 ** Math.min(52, attempts - 1));
  return Math.floor(ceiling / 2 + ceiling / 2 * jitter);
}
export function expiredLeaseOutcome(mode: ReplayMode, attempts: number, policy: RetryPolicy): Outcome {
  return failureOutcome(mode, 'ambiguous', attempts, policy);
}
/** Next eligible instant must respect provider retry-after as well as local backoff. */
export function retryAt(nowMs: number, delayMs: number, providerNotBeforeMs = 0): number {
  if (![nowMs, delayMs, providerNotBeforeMs].every(Number.isSafeInteger) ||
      Math.min(nowMs, delayMs, providerNotBeforeMs) < 0 || !Number.isSafeInteger(nowMs + delayMs)) {
    throw new RangeError('Invalid retry instant');
  }
  return Math.max(nowMs + delayMs, providerNotBeforeMs);
}
