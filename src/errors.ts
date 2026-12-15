/**
 * The one error type the SDK throws for a failed call, read from the API's real
 * error bodies. The API answers four shapes (see `Schemas` in generated/types.ts):
 *
 *   - `{ error: { code, message, details? } }`               the API's own envelope
 *   - `{ error: { code, message, retryAfterMs, scope }, retry_after_seconds }`  a rate limit
 *   - `{ status: 'error', type, message, retryAfterMs }`     an older rate-limit shape
 *   - `{ statusCode, code?, error, message }`                a request refused before it was read (bad JSON, a body too large)
 *
 * Anything else (an HTML page from a proxy, an empty body) still becomes a
 * PantheonError with the status and the start of the raw text.
 */

const REQUEST_ID_HEADER = 'x-request-id';
/** How much of a body that is not JSON the error keeps. */
const RAW_BODY_MAX_CHARS = 2000;

export interface PantheonErrorInit {
  message: string;
  status: number | null;
  code: string;
  details?: Record<string, unknown> | null;
  requestId?: string | null;
  retryAfterMs?: number | null;
  body?: unknown;
  cause?: unknown;
}

export class PantheonError extends Error {
  override readonly name: string = 'PantheonError';
  /** The HTTP status; null when no answer arrived (a network failure or a timeout). */
  readonly status: number | null;
  /** The machine-readable code, e.g. `invalid_values` or `rate_limited`. */
  readonly code: string;
  readonly details: Record<string, unknown> | null;
  /** The `X-Request-ID` the API answered with: quote it to support. */
  readonly requestId: string | null;
  /** The wait the API asked for, from `Retry-After` or the body, in milliseconds. */
  readonly retryAfterMs: number | null;
  /** The parsed error body, or the start of its text when it was not JSON. */
  readonly body: unknown;

  constructor(init: PantheonErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? null;
    this.requestId = init.requestId ?? null;
    this.retryAfterMs = init.retryAfterMs ?? null;
    this.body = init.body ?? null;
  }
}

/** No answer arrived: DNS, a refused connection, a reset. */
export class PantheonConnectionError extends PantheonError {
  override readonly name: string = 'PantheonConnectionError';
}

/** No answer arrived within the call's timeout. */
export class PantheonTimeoutError extends PantheonError {
  override readonly name: string = 'PantheonTimeoutError';
}

export interface InsufficientScopeErrorInit extends PantheonErrorInit {
  scope: string | null;
  resourceMetadata: string | null;
}

/**
 * A 403 whose `WWW-Authenticate` says the OAuth token lacks a scope. Never
 * retried, and a refresh cannot help: ask the person to approve the scopes.
 */
export class InsufficientScopeError extends PantheonError {
  override readonly name: string = 'InsufficientScopeError';
  /** The scopes the challenge names, space-separated; null when it names none. */
  readonly scope: string | null;
  /** The URL of the resource's OAuth metadata document (RFC 9728); null when the challenge gives none. */
  readonly resourceMetadata: string | null;

  constructor(init: InsufficientScopeErrorInit) {
    super(init);
    this.scope = init.scope;
    this.resourceMetadata = init.resourceMetadata;
  }
}

/**
 * The person's OAuth login is over: it expired, or they or an admin ended it.
 * Nothing renews it; send them through the sign-in again.
 */
export class LoginEndedError extends PantheonError {
  override readonly name: string = 'LoginEndedError';

  constructor(init: Partial<Omit<PantheonErrorInit, 'code'>> = {}) {
    super({ message: 'This Pantheon login has ended; the person has to connect again', status: null, ...init, code: 'login_ended' });
  }
}

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json => value !== null && typeof value === 'object' && !Array.isArray(value);
const str = (value: unknown): string | null => (typeof value === 'string' && value ? value : null);
const nonNegative = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

/**
 * `Retry-After` as milliseconds: delta-seconds or an HTTP date. A value that is
 * neither is no hint (null), never a guessed number.
 */
export function parseRetryAfter(value: string | null, now: number = Date.now()): number | null {
  if (value === null) return null;
  const text = value.trim();
  if (/^\d+(\.\d+)?$/.test(text)) return Math.round(Number(text) * 1000);
  if (!/[a-z]/i.test(text)) return null;
  const at = Date.parse(text);
  if (Number.isNaN(at)) return null;
  return Math.max(0, at - now);
}

/** `name=value`, `name="value"`, or a bare word (a challenge's scheme), at the reader's position. */
const CHALLENGE_PART = /([!#$%&'*+.^_`|~\w-]+)(?:\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([!#$%&'*+.^_`|~\w-]+)))?/y;

/** The parameters of the first Bearer challenge in a `WWW-Authenticate` value (RFC 9110 §11.6.1); null without one. */
export function parseBearerChallenge(header: string | null): ReadonlyMap<string, string> | null {
  if (header === null) return null;
  let params: Map<string, string> | null = null;
  for (let at = 0; at < header.length;) {
    CHALLENGE_PART.lastIndex = at;
    const part = CHALLENGE_PART.exec(header);
    if (!part) {
      at += 1;
      continue;
    }
    at = CHALLENGE_PART.lastIndex;
    const [, name, quoted, plain] = part;
    const value = quoted === undefined ? plain : quoted.replace(/\\(.)/g, '$1');
    if (value === undefined) {
      if (params) return params;
      if (name.toLowerCase() === 'bearer') params = new Map();
    } else if (params && !params.has(name.toLowerCase())) {
      params.set(name.toLowerCase(), value);
    }
  }
  return params;
}

interface ReadEnvelope {
  code: string | null;
  message: string | null;
  details: Record<string, unknown> | null;
  retryAfterMs: number | null;
}

function readEnvelope(body: unknown): ReadEnvelope | null {
  if (!isRecord(body)) return null;
  if (isRecord(body.error)) {
    const error = body.error;
    let details = isRecord(error.details) ? error.details : null;
    const scope = str(error.scope);
    if (!details && scope) details = { scope };
    const seconds = nonNegative(body.retry_after_seconds);
    return {
      code: str(error.code),
      message: str(error.message),
      details,
      retryAfterMs: nonNegative(error.retryAfterMs)
        ?? (seconds === null ? null : seconds * 1000)
        // A send's 409 idempotency_in_flight names its wait here.
        ?? nonNegative(details?.retry_after_ms),
    };
  }
  if (body.status === 'error' && str(body.type)) {
    return { code: str(body.type), message: str(body.message), details: null, retryAfterMs: nonNegative(body.retryAfterMs) };
  }
  if (typeof body.statusCode === 'number' && (str(body.message) || str(body.code))) {
    return { code: str(body.code), message: str(body.message), details: null, retryAfterMs: null };
  }
  return null;
}

/** The error for an answer that is not a success. `text` is the body as received. */
export function errorFromResponse(response: { status: number; statusText?: string; headers: { get(name: string): string | null } }, text: string, now: number = Date.now()): PantheonError {
  const requestId = response.headers.get(REQUEST_ID_HEADER);
  const headerWait = parseRetryAfter(response.headers.get('retry-after'), now);
  let parsed: unknown;
  let isJson = false;
  if (text.trim()) {
    try {
      parsed = JSON.parse(text);
      isJson = true;
    } catch {
      // Not JSON: kept as text below.
    }
  }
  const envelope = isJson ? readEnvelope(parsed) : null;
  const fallback = `Pantheon API answered ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
  const init: PantheonErrorInit = {
    message: envelope?.message ?? fallback,
    status: response.status,
    code: envelope?.code ?? `http_${response.status}`,
    details: envelope?.details ?? null,
    requestId,
    retryAfterMs: headerWait ?? envelope?.retryAfterMs ?? null,
    body: isJson ? parsed : text.slice(0, RAW_BODY_MAX_CHARS),
  };
  const challenge = response.status === 403 ? parseBearerChallenge(response.headers.get('www-authenticate')) : null;
  if (challenge?.get('error') !== 'insufficient_scope') return new PantheonError(init);
  return new InsufficientScopeError({
    ...init,
    code: envelope?.code ?? 'insufficient_scope',
    scope: challenge.get('scope') || null,
    resourceMetadata: challenge.get('resource_metadata') || null,
  });
}
