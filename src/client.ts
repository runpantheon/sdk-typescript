/**
 * The Pantheon client: one typed `request()` over the generated operations
 * table, and the resource namespaces built on it (resources.ts).
 *
 * Browser- and Node-safe: `fetch` is injected (default `globalThis.fetch`), and
 * nothing here reads the file system or the environment.
 */

import { readCredential, type Credential, type PantheonCredentials } from './credentials.ts';
import { PantheonConnectionError, PantheonError, PantheonTimeoutError, errorFromResponse } from './errors.ts';
import { OPERATIONS, type OperationSpec } from './generated/operations.ts';
import type { OperationName, Operations } from './generated/types.ts';
import {
  DEFAULT_TIMEOUT_MS, HEADER_SAFE, abortReason, checkCount, drain, isRecord, normalizeBaseUrl, refuseRedirect, resolveFetch, sleep, untilAbort, withTimeout,
  type FetchInit, type FetchLike,
} from './http.ts';
import { paginate, type Page } from './paginate.ts';
import { buildResources, type Resources } from './resources.ts';
import { isRetryableRequest, isRetryableStatus, retryDelayMs } from './retry.ts';

export const DEFAULT_BASE_URL = 'https://api.pantheon.run';
export const DEFAULT_MAX_RETRIES = 2;

interface ClientOptions {
  /** Default `https://api.pantheon.run`. */
  baseUrl?: string;
  /** Default `globalThis.fetch`. */
  fetch?: FetchLike;
  /** Retries after a 429, a 5xx or a network failure. Default 2. */
  maxRetries?: number;
  /** Per attempt, in milliseconds. Default 60000; 0 turns it off. */
  timeoutMs?: number;
}

/** One credential (`apiKey` or `accessToken`) and how to call. */
export type PantheonOptions = ClientOptions & PantheonCredentials;

export interface RequestOptions {
  /** Sent as `Idempotency-Key`. Only for operations that take one; one is generated when omitted. */
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxRetries?: number;
}

export interface RequestArgs<N extends OperationName> {
  path?: Operations[N]['pathParams'];
  query?: Operations[N]['query'];
  body?: Operations[N]['body'];
}

/** What resources.ts needs from the client. */
export interface Transport {
  request<N extends OperationName>(name: N, args?: RequestArgs<N>, options?: RequestOptions): Promise<Operations[N]['response']>;
  /** PUT raw bytes to a link the API handed out. Never carries the credential. */
  putBytes(url: string, body: Blob | ArrayBuffer, contentType: string, options?: RequestOptions): Promise<void>;
}

const API = 'Pantheon API';

function pathValue(name: string, value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string' || value === '') throw new TypeError(`Pantheon: path parameter "${name}" must be a non-empty string`);
  // A dot segment would be resolved away by URL parsing and reach a different route.
  if (value === '.' || value === '..') throw new TypeError(`Pantheon: path parameter "${name}" cannot be "${value}"`);
  return encodeURIComponent(value);
}

function queryValue(name: string, value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  throw new TypeError(`Pantheon: query parameter "${name}" must be a string, a finite number or a boolean`);
}

/** The full URL for one operation: path parameters encoded, query parameters in table order. */
export function buildUrl(baseUrl: string, spec: OperationSpec, path: unknown, query: unknown): string {
  const pathArgs = path === undefined ? {} : path;
  const queryArgs = query === undefined ? {} : query;
  if (!isRecord(pathArgs)) throw new TypeError('Pantheon: path parameters must be an object');
  if (!isRecord(queryArgs)) throw new TypeError('Pantheon: query parameters must be an object');
  for (const key of Object.keys(pathArgs)) {
    if (!spec.pathParams.includes(key)) throw new TypeError(`Pantheon: ${spec.method} ${spec.path} has no path parameter "${key}"`);
  }
  for (const key of Object.keys(queryArgs)) {
    if (!spec.queryParams.includes(key)) throw new TypeError(`Pantheon: ${spec.method} ${spec.path} has no query parameter "${key}"`);
  }
  let resolved = spec.path;
  for (const name of spec.pathParams) resolved = resolved.replace(`{${name}}`, pathValue(name, pathArgs[name]));
  const search = new URLSearchParams();
  for (const name of spec.queryParams) {
    const value = queryArgs[name];
    if (value === undefined || value === null) continue;
    search.append(name, queryValue(name, value));
  }
  const qs = search.toString();
  return `${baseUrl}${resolved}${qs ? `?${qs}` : ''}`;
}

function newIdempotencyKey(): string {
  const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (typeof crypto?.randomUUID !== 'function') {
    throw new TypeError('Pantheon: crypto.randomUUID is unavailable here; pass an idempotencyKey');
  }
  return crypto.randomUUID();
}

function isRetryableError(err: unknown): err is PantheonError {
  if (err instanceof PantheonConnectionError || err instanceof PantheonTimeoutError) return true;
  return err instanceof PantheonError && err.status !== null && isRetryableStatus(err.status, err.code);
}

interface Attempt {
  url: string;
  init: Omit<FetchInit, 'signal'>;
  timeoutMs: number;
  signal: AbortSignal | undefined;
  who: string;
}

export class Pantheon {
  readonly #credential: Credential;
  readonly #baseUrl: string;
  readonly #fetch: FetchLike;
  readonly #maxRetries: number;
  readonly #timeoutMs: number;

  readonly ai: Resources['ai'];
  readonly chats: Resources['chats'];
  readonly contacts: Resources['contacts'];
  readonly deals: Resources['deals'];
  readonly email: Resources['email'];
  readonly files: Resources['files'];
  readonly meetings: Resources['meetings'];
  readonly messages: Resources['messages'];
  readonly notes: Resources['notes'];
  readonly records: Resources['records'];
  readonly uploads: Resources['uploads'];
  readonly usage: Resources['usage'];

  constructor(options: PantheonOptions) {
    if (!isRecord(options)) throw new TypeError('Pantheon: options are required');
    this.#credential = readCredential(options);
    this.#baseUrl = normalizeBaseUrl(options.baseUrl ?? DEFAULT_BASE_URL);
    this.#fetch = resolveFetch(options.fetch);
    this.#maxRetries = checkCount('maxRetries', options.maxRetries ?? DEFAULT_MAX_RETRIES);
    this.#timeoutMs = checkCount('timeoutMs', options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    const resources = buildResources({
      request: (name, args, opts) => this.request(name, args, opts),
      putBytes: (url, body, contentType, opts) => this.#putBytes(url, body, contentType, opts),
    });
    this.ai = resources.ai;
    this.chats = resources.chats;
    this.contacts = resources.contacts;
    this.deals = resources.deals;
    this.email = resources.email;
    this.files = resources.files;
    this.meetings = resources.meetings;
    this.messages = resources.messages;
    this.notes = resources.notes;
    this.records = resources.records;
    this.uploads = resources.uploads;
    this.usage = resources.usage;
  }

  /** Every item of a cursor-paged list: see paginate.ts. */
  paginate<P extends Page, Item>(
    fetchPage: (cursor: string | undefined) => Promise<P>,
    items: (page: P) => readonly Item[] | undefined,
  ): AsyncGenerator<Item, void, undefined> {
    return paginate(fetchPage, items);
  }

  /** Any operation by its generated name; the namespaces are thin calls into this. */
  async request<N extends OperationName>(name: N, args: RequestArgs<N> = {}, options: RequestOptions = {}): Promise<Operations[N]['response']> {
    const spec: OperationSpec | undefined = Object.hasOwn(OPERATIONS, name) ? OPERATIONS[name] : undefined;
    if (!spec) throw new TypeError(`Pantheon: unknown operation "${String(name)}"`);
    const url = buildUrl(this.#baseUrl, spec, args.path, args.query);

    const body = args.body as unknown;
    if (spec.body === 'none' && body !== undefined) throw new TypeError(`Pantheon: ${spec.method} ${spec.path} takes no body`);
    if (spec.body === 'required' && body === undefined) throw new TypeError(`Pantheon: ${spec.method} ${spec.path} needs a body`);

    const key = this.#idempotencyKey(spec, body, options.idempotencyKey);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (key !== undefined) headers['Idempotency-Key'] = key;

    const init: Omit<Attempt['init'], 'headers'> = { method: spec.method };
    if (body !== undefined) init.body = JSON.stringify(body);
    // Never followed: a redirect would carry the credential to wherever it points. A
    // redirect operation reads the Location; any other answers a refusal.
    init.redirect = 'manual';

    const maxRetries = checkCount('maxRetries', options.maxRetries ?? this.#maxRetries);
    const timeoutMs = checkCount('timeoutMs', options.timeoutMs ?? this.#timeoutMs);
    const retryable = isRetryableRequest(spec.method, key);
    const { signal } = options;

    let retry = 0;
    /** The token a refresh answered, for the one resend it earns. */
    let renewed: string | undefined;
    let resent = false;
    for (;;) {
      if (signal?.aborted) throw abortReason(signal);
      const token = renewed ?? await untilAbort(this.#credential.current(), signal);
      renewed = undefined;
      const attempt: Attempt = {
        url, init: { ...init, headers: { ...headers, Authorization: `Bearer ${token}` } }, timeoutMs, signal, who: API,
      };
      try {
        const answer = spec.redirect ? await this.#sendRedirect(attempt) : await this.#sendJson(attempt);
        return answer as Operations[N]['response'];
      } catch (err) {
        if (signal?.aborted) throw abortReason(signal);
        // A 401 is refused before the operation runs, so any method may be sent
        // again; once per call, and apart from maxRetries. A refresh that fails
        // throws its own error, which says whether the login has ended.
        const renewal = !resent && err instanceof PantheonError && err.status === 401 ? this.#credential.renew(token) : null;
        if (renewal) {
          renewed = await untilAbort(renewal, signal);
          resent = true;
          continue;
        }
        if (!retryable || retry >= maxRetries || !isRetryableError(err)) throw err;
        const delay = retryDelayMs(retry, err.retryAfterMs);
        if (delay === null) throw err;
        await sleep(delay, signal);
        retry += 1;
      }
    }
  }

  #idempotencyKey(spec: OperationSpec, body: unknown, given: string | undefined): string | undefined {
    if (given !== undefined) {
      if (spec.idempotencyKey === 'none') throw new TypeError(`Pantheon: ${spec.method} ${spec.path} takes no Idempotency-Key`);
      if (typeof given !== 'string' || !HEADER_SAFE.test(given)) throw new TypeError('Pantheon: idempotencyKey must be a non-empty string without spaces');
    }
    if (spec.idempotencyKey === 'none') return undefined;
    // A send names its key in the body too; the API refuses two that differ, so the header follows the body.
    const field = spec.bodyIdempotencyKey;
    const named = field && isRecord(body) && typeof body[field] === 'string' && body[field] ? (body[field] as string) : undefined;
    if (named !== undefined) {
      if (given !== undefined && given !== named) throw new TypeError(`Pantheon: idempotencyKey and body.${field} differ`);
      if (!HEADER_SAFE.test(named)) throw new TypeError(`Pantheon: body.${field} must not contain spaces or control characters`);
      return named;
    }
    return given ?? newIdempotencyKey();
  }

  #sendJson(attempt: Attempt): Promise<unknown> {
    return withTimeout(attempt, async (signal) => {
      const response = await this.#fetch(attempt.url, { ...attempt.init, signal });
      await refuseRedirect(response, API, 'its credential');
      const text = await response.text();
      if (!response.ok) throw errorFromResponse(response, text);
      if (response.status === 204) return undefined;
      try {
        return JSON.parse(text);
      } catch (cause) {
        throw new PantheonError({
          message: `Pantheon API answered ${response.status} with a body that is not JSON`,
          status: response.status,
          code: 'invalid_response',
          requestId: response.headers.get('x-request-id'),
          body: text.slice(0, 2000),
          cause,
        });
      }
    });
  }

  /** A redirect operation answers its Location; the signed link is never followed with the credential. */
  #sendRedirect(attempt: Attempt): Promise<string> {
    return withTimeout(attempt, async (signal) => {
      const response = await this.#fetch(attempt.url, { ...attempt.init, signal });
      const requestId = response.headers.get('x-request-id');
      if (response.type === 'opaqueredirect') {
        throw new PantheonError({
          message: 'This fetch hides redirects (a browser does): the link cannot be read here',
          status: null,
          code: 'redirect_unreadable',
          requestId,
        });
      }
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (location) {
          await drain(response);
          return new URL(location, attempt.url).href;
        }
      }
      const text = await response.text();
      if (!response.ok && !(response.status >= 300 && response.status < 400)) throw errorFromResponse(response, text);
      throw new PantheonError({
        message: `Pantheon API answered ${response.status} without the redirect it documents`,
        status: response.status,
        code: 'invalid_response',
        requestId,
        body: text.slice(0, 2000),
      });
    });
  }

  #putBytes(url: string, body: Blob | ArrayBuffer, contentType: string, options: RequestOptions = {}): Promise<void> {
    let target: URL;
    try {
      target = new URL(url);
    } catch {
      throw new PantheonError({ message: 'The upload link the API answered is not a URL', status: null, code: 'invalid_response' });
    }
    if (target.protocol !== 'https:' && target.protocol !== 'http:') {
      throw new PantheonError({ message: 'The upload link the API answered is not http(s)', status: null, code: 'invalid_response' });
    }
    // Large files take a while: only a timeout the caller asked for applies here.
    const attempt: Attempt = {
      url: target.href,
      init: { method: 'PUT', headers: { 'Content-Type': contentType }, body, redirect: 'manual' },
      timeoutMs: checkCount('timeoutMs', options.timeoutMs ?? 0),
      signal: options.signal,
      who: API,
    };
    return withTimeout(attempt, async (signal) => {
      const response = await this.#fetch(attempt.url, { ...attempt.init, signal });
      await refuseRedirect(response, 'The upload link', "the file's bytes");
      const text = await response.text();
      if (!response.ok) {
        const err = errorFromResponse(response, text);
        throw new PantheonError({
          message: `The upload of the file's bytes was refused (${response.status})`,
          status: response.status,
          code: 'upload_refused',
          requestId: err.requestId,
          body: err.body,
        });
      }
    });
  }
}
