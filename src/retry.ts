/** When a failed call is tried again, and after how long. Pure; the client owns the loop. */

/** First backoff step; each retry doubles it. */
export const RETRY_BASE_DELAY_MS = 500;
/** No backoff step is longer than this. */
export const RETRY_MAX_DELAY_MS = 8_000;
/** A `Retry-After` longer than this is not waited out: the error goes to the caller, who can schedule it. */
export const RETRY_MAX_WAIT_MS = 60_000;

/** A 429 that a second try cannot fix: the workspace's included usage for the month is spent. */
const NOT_RETRIED_429_CODES = new Set(['budget_exhausted']);

/**
 * Answers worth a second try: a rate limit, the server-side failures (501
 * means it will never work), and a 409 `idempotency_in_flight`, which says the
 * first try under this Idempotency-Key is still running: the same key asked
 * again gets its answer once it lands.
 */
export function isRetryableStatus(status: number, code: string | null = null): boolean {
  if (status === 429) return code === null || !NOT_RETRIED_429_CODES.has(code);
  if (status === 409) return code === 'idempotency_in_flight';
  return status >= 500 && status !== 501;
}

/**
 * A method that may be sent twice. POST and PATCH qualify only with an
 * Idempotency-Key, which makes the API replay the first answer instead of
 * running the write again.
 */
export function isRetryableRequest(method: string, idempotencyKey: string | undefined): boolean {
  if (method === 'GET' || method === 'HEAD' || method === 'PUT' || method === 'DELETE' || method === 'OPTIONS') return true;
  return idempotencyKey !== undefined;
}

/**
 * The wait before retry number `retry` (0 for the first). The API's own hint
 * wins; without one it is exponential backoff with jitter (50–100% of the
 * step). Null means do not retry: the hint is longer than RETRY_MAX_WAIT_MS.
 */
export function retryDelayMs(retry: number, retryAfterMs: number | null, random: () => number = Math.random): number | null {
  if (retryAfterMs !== null) return retryAfterMs > RETRY_MAX_WAIT_MS ? null : retryAfterMs;
  const step = Math.min(RETRY_MAX_DELAY_MS, RETRY_BASE_DELAY_MS * 2 ** retry);
  return Math.round(step * (0.5 + random() / 2));
}
