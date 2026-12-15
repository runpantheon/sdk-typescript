/**
 * The HTTP pieces the API client (client.ts) and the OAuth helpers (oauth.ts)
 * share: the injected fetch, one attempt under a timeout, and the option checks.
 */

import { PantheonConnectionError, PantheonError, PantheonTimeoutError } from './errors.ts';

export const DEFAULT_TIMEOUT_MS = 60_000;

/** The parts of a fetch Response the SDK reads. */
export interface FetchResponse {
  readonly status: number;
  readonly statusText: string;
  readonly ok: boolean;
  readonly type?: string;
  readonly headers: { get(name: string): string | null };
  text(): Promise<string>;
}

export interface FetchInit {
  method: string;
  headers: Record<string, string>;
  body?: string | Blob | ArrayBuffer;
  signal: AbortSignal;
  redirect?: 'follow' | 'manual' | 'error';
}

/** Any fetch: the platform's, undici's, or a test double. */
export type FetchLike = (url: string, init: FetchInit) => Promise<FetchResponse>;

export const HEADER_SAFE = /^[\x21-\x7e]+$/;
export const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);

export function checkCount(name: string, value: number): number {
  if (!Number.isInteger(value) || value < 0) throw new TypeError(`Pantheon: ${name} must be a non-negative integer`);
  return value;
}

/** An absolute http(s) URL without its trailing slashes; `name` is the option it came from. */
export function normalizeBaseUrl(raw: string, name = 'baseUrl'): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new TypeError(`Pantheon: ${name} must be an absolute URL`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new TypeError(`Pantheon: ${name} must be http or https`);
  if (url.search || url.hash) throw new TypeError(`Pantheon: ${name} must not carry a query or a fragment`);
  return url.href.replace(/\/+$/, '');
}

/** The caller's fetch, else the platform's. */
export function resolveFetch(given: FetchLike | undefined): FetchLike {
  if (given !== undefined && typeof given !== 'function') throw new TypeError('Pantheon: fetch must be a function');
  const platformFetch = (globalThis as { fetch?: FetchLike }).fetch;
  if (!given && typeof platformFetch !== 'function') throw new TypeError('Pantheon: no global fetch here; pass options.fetch');
  // Called through a wrapper: a browser's fetch throws when invoked with another `this`.
  return given ?? ((url, init) => platformFetch!(url, init));
}

export function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('The operation was aborted.', 'AbortError');
}

export function sleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortReason(signal));
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortReason(signal!));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Waits for `work` until the caller aborts; the work itself goes on, since other calls may share it. */
export function untilAbort<T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return work;
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortReason(signal));
    signal.addEventListener('abort', onAbort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
    if (signal.aborted) onAbort();
  });
}

/** Reads an unread body to its end so Node can reuse the connection; its text is not needed. */
export async function drain(response: FetchResponse): Promise<void> {
  try {
    await response.text();
  } catch {
    // Nothing to keep.
  }
}

/**
 * Throws for a redirect, which nothing here follows: the credential would go to
 * wherever it points. `who` answered it; `credential` is what was not sent on.
 */
export async function refuseRedirect(response: FetchResponse, who: string, credential: string): Promise<void> {
  const hidden = response.type === 'opaqueredirect';
  if (!hidden && (response.status < 300 || response.status >= 400)) return;
  await drain(response);
  throw new PantheonError({
    message: `${who} answered a redirect, which the client does not follow with ${credential}`,
    status: hidden ? null : response.status,
    code: 'unexpected_redirect',
    requestId: response.headers.get('x-request-id'),
  });
}

export interface AttemptWindow {
  timeoutMs: number;
  signal: AbortSignal | undefined;
  /** Who is being called, for the error's message. */
  who: string;
}

/** One fetch under the attempt's timeout and the caller's signal; the response body is read inside the same window. */
export async function withTimeout<T>({ signal, timeoutMs, who }: AttemptWindow, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  if (signal?.aborted) throw abortReason(signal);
  const controller = new AbortController();
  let timedOut = false;
  const timer = timeoutMs > 0 ? setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs) : undefined;
  const onAbort = () => controller.abort(signal!.reason);
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await run(controller.signal);
  } catch (err) {
    if (err instanceof PantheonError) throw err;
    if (signal?.aborted) throw abortReason(signal);
    if (timedOut) {
      throw new PantheonTimeoutError({ message: `${who} did not answer within ${timeoutMs} ms`, status: null, code: 'timeout', cause: err });
    }
    throw new PantheonConnectionError({ message: `Could not reach the ${who}`, status: null, code: 'connection_error', cause: err });
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
