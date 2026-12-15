/**
 * `@runpantheon/sdk/oauth`: the steps of "Connect Pantheon" (OAuth 2.1
 * authorization code with PKCE) and a token source that keeps the login fresh.
 *
 * Pure apart from the injected `fetch`: your app keeps its callback route, the
 * binding of `state` to the browser session that started the sign-in, and the
 * storage of the tokens. Nothing here logs, and no error carries a token.
 */

import { shareRefresh, type TokenSource } from './credentials.ts';
import { LoginEndedError, PantheonError, errorFromResponse } from './errors.ts';
import { PANTHEON_OAUTH } from './generated/oauth.ts';
import {
  DEFAULT_TIMEOUT_MS, HEADER_SAFE, checkCount, isRecord, normalizeBaseUrl, refuseRedirect, resolveFetch, sleep, withTimeout,
  type FetchLike, type FetchResponse,
} from './http.ts';

export { LoginEndedError } from './errors.ts';
export { PANTHEON_OAUTH } from './generated/oauth.ts';
export type { TokenSource } from './credentials.ts';
export type { FetchInit, FetchLike, FetchResponse } from './http.ts';

/** A permission an app can ask for. */
export type OAuthScope = (typeof PANTHEON_OAUTH.scopes)[number];

/** The scopes named in a space-separated list (`InsufficientScopeError.scope`, `OAuthTokens.scope`), without any this SDK does not know. */
export function knownScopes(scope: string | null): OAuthScope[] {
  const named = new Set(scope?.split(' '));
  return PANTHEON_OAUTH.scopes.filter((known) => named.has(known));
}

const ISSUER = 'Pantheon sign-in service';
/** A stored access token this close to its end is renewed rather than used. */
const EXPIRY_MARGIN_MS = 30_000;
/**
 * The waits between reads of storage after the issuer refused a refresh token.
 * Two processes can spend the same one at once: the issuer refuses the second
 * without ending the login, and the first still has to store the new one.
 */
const STORED_LOGIN_WAITS_MS = [0, 100, 250, 500, 1_000, 1_500];
/** Shorter than any random value an app would use. */
const STATE_MIN_CHARS = 16;

/** Your app, and how to reach the issuer. */
export interface OAuthApp {
  /** Your app's client id: the URL of its client metadata document. */
  clientId: string;
  /** Default `PANTHEON_OAUTH.issuer`. */
  issuer?: string;
  /** Default `globalThis.fetch`. */
  fetch?: FetchLike;
  /** In milliseconds. Default 60000; 0 turns it off. */
  timeoutMs?: number;
}

/** A person's login, as your app stores it (plain JSON). Both tokens are secrets. */
export interface OAuthTokens {
  accessToken: string;
  /** Works once: every refresh answers the next one. Null when the issuer gave none, so the login cannot be renewed. */
  refreshToken: string | null;
  /** When the access token ends, in epoch milliseconds; null when the issuer did not say. */
  expiresAt: number | null;
  /** The scopes the person approved, space-separated; null when the issuer did not say. */
  scope: string | null;
}

function text(name: string, value: unknown): string {
  if (typeof value !== 'string' || !HEADER_SAFE.test(value)) {
    throw new TypeError(`Pantheon: ${name} must be a non-empty string without spaces or control characters`);
  }
  return value;
}

/** Exactly one resource: a token is for one API, and the person approves the one they saw. */
function oneResource(value: unknown): string {
  if (typeof value !== 'string' || !HEADER_SAFE.test(value) || !URL.canParse(value)) {
    throw new TypeError('Pantheon: resource must be exactly one absolute URL');
  }
  return value;
}

/** An issuer gets codes and refresh tokens, so it is https, or this machine in development. */
function endpoint(issuer: string | undefined, path: '/auth' | '/token' | '/revocation'): string {
  const base = normalizeBaseUrl(issuer ?? PANTHEON_OAUTH.issuer, 'issuer');
  const { protocol, hostname } = new URL(base);
  if (protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    throw new TypeError('Pantheon: issuer must be https (http only on localhost, 127.0.0.1 or [::1])');
  }
  return `${base}${path}`;
}

// ─── The sign-in ────────────────────────────────────────────────────────────

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The S256 challenge of a PKCE verifier (RFC 7636 §4.2). */
export async function pkceChallenge(codeVerifier: string): Promise<string> {
  if (typeof codeVerifier !== 'string' || !/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
    throw new TypeError('Pantheon: codeVerifier must be 43 to 128 unreserved characters');
  }
  return base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier))));
}

export interface PkcePair {
  /** Keep it with the person's session; `exchangeCode` needs it. */
  codeVerifier: string;
  /** Goes into the authorize URL. */
  codeChallenge: string;
}

/** A fresh PKCE pair, one per sign-in. */
export async function createPkcePair(): Promise<PkcePair> {
  const codeVerifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  return { codeVerifier, codeChallenge: await pkceChallenge(codeVerifier) };
}

export interface AuthorizeUrlInput {
  clientId: string;
  /** Your callback, exactly as your client metadata document lists it. */
  redirectUri: string;
  /** From `createPkcePair`. */
  codeChallenge: string;
  /** An unguessable value of 16 characters or more, tied to the browser session that starts the sign-in; your callback refuses any other. */
  state: string;
  /** What to ask the person for; ask for no more than the app uses. */
  scopes: readonly OAuthScope[];
  /** The one API the tokens are for. Default `PANTHEON_OAUTH.resource`. */
  resource?: string;
  /** Default `PANTHEON_OAUTH.issuer`. */
  issuer?: string;
}

/** Where to send the person to approve your app. */
export function authorizeUrl(input: AuthorizeUrlInput): string {
  if (!Array.isArray(input.scopes) || input.scopes.length === 0) throw new TypeError('Pantheon: scopes must name at least one scope');
  const codeChallenge = text('codeChallenge', input.codeChallenge);
  // An S256 challenge is 43 characters; anything else is a verifier or a plain challenge.
  if (!/^[A-Za-z0-9\-_]{43}$/.test(codeChallenge)) throw new TypeError('Pantheon: codeChallenge must be an S256 challenge');
  const state = text('state', input.state);
  if (state.length < STATE_MIN_CHARS) throw new TypeError(`Pantheon: state must be at least ${STATE_MIN_CHARS} characters`);
  const url = new URL(endpoint(input.issuer, '/auth'));
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: text('clientId', input.clientId),
    redirect_uri: text('redirectUri', input.redirectUri),
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
    scope: input.scopes.map((scope) => text('a scope', scope)).join(' '),
    resource: oneResource(input.resource ?? PANTHEON_OAUTH.resource),
  }).toString();
  return url.href;
}

// ─── The token endpoint ─────────────────────────────────────────────────────

/** POSTs one form to the issuer. Never retried: a code and a refresh token each work once. */
async function postForm<T>(app: OAuthApp, path: '/token' | '/revocation', form: Record<string, string>, read: (response: FetchResponse) => Promise<T>): Promise<T> {
  const url = endpoint(app.issuer, path);
  const fetch = resolveFetch(app.fetch);
  const body = new URLSearchParams({ ...form, client_id: text('clientId', app.clientId) }).toString();
  const timeoutMs = checkCount('timeoutMs', app.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  return withTimeout({ timeoutMs, signal: undefined, who: ISSUER }, async (signal) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      redirect: 'manual',
      signal,
    });
    await refuseRedirect(response, ISSUER, 'a login');
    if (!response.ok) throw issuerError(response, await response.text());
    return read(response);
  });
}

/** An OAuth error body is `{ error, error_description? }` (RFC 6749 §5.2); some refusals come in the API's own error envelope instead. */
function issuerError(response: FetchResponse, body: string): PantheonError {
  const err = errorFromResponse(response, body);
  const code = isRecord(err.body) && typeof err.body.error === 'string' && err.body.error ? err.body.error : err.code;
  const description = isRecord(err.body) && typeof err.body.error_description === 'string' ? err.body.error_description : null;
  return new PantheonError({
    message: `${ISSUER} refused the request (${description ? `${code}: ${description}` : code})`,
    status: err.status,
    code,
    requestId: err.requestId,
    retryAfterMs: err.retryAfterMs,
    body: err.body,
  });
}

/** Neither the body nor a parser's message goes into the error: both would quote a token. */
function unreadable(response: FetchResponse, what: string): PantheonError {
  return new PantheonError({
    message: `${ISSUER} answered ${response.status} ${what}`,
    status: response.status,
    code: 'invalid_response',
    requestId: response.headers.get('x-request-id'),
  });
}

async function readTokens(response: FetchResponse): Promise<OAuthTokens> {
  const body = await response.text();
  let answer: unknown;
  try {
    answer = JSON.parse(body);
  } catch {
    throw unreadable(response, 'with a body that is not JSON');
  }
  if (!isRecord(answer) || typeof answer.access_token !== 'string' || !HEADER_SAFE.test(answer.access_token)) {
    throw unreadable(response, 'without an access token');
  }
  const { token_type: type, refresh_token: refresh, expires_in: seconds, scope } = answer;
  if (typeof type !== 'string' || type.toLowerCase() !== 'bearer') throw unreadable(response, 'with a token that is not a Bearer token');
  if (refresh !== undefined && (typeof refresh !== 'string' || refresh === '')) throw unreadable(response, 'with a refresh token that is not text');
  if (seconds !== undefined && (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0)) {
    throw unreadable(response, 'with a token lifetime that is not a number of seconds');
  }
  return {
    accessToken: answer.access_token,
    refreshToken: refresh ?? null,
    expiresAt: seconds === undefined ? null : Date.now() + seconds * 1000,
    scope: typeof scope === 'string' ? scope : null,
  };
}

export interface ExchangeCodeInput extends OAuthApp {
  /** From your callback's query, after you checked its `state`. */
  code: string;
  /** The verifier of the pair whose challenge went into the authorize URL. */
  codeVerifier: string;
  /** The same one the authorize URL carried. */
  redirectUri: string;
  /** The same one the authorize URL carried. Default `PANTHEON_OAUTH.resource`. */
  resource?: string;
}

/** Trades the callback's code for the person's tokens. A code works once, so this is never retried. */
export async function exchangeCode(input: ExchangeCodeInput): Promise<OAuthTokens> {
  return postForm(input, '/token', {
    grant_type: 'authorization_code',
    code: text('code', input.code),
    code_verifier: text('codeVerifier', input.codeVerifier),
    redirect_uri: text('redirectUri', input.redirectUri),
    resource: oneResource(input.resource ?? PANTHEON_OAUTH.resource),
  }, readTokens);
}

export interface RefreshTokensInput extends OAuthApp {
  refreshToken: string;
  /** Default `PANTHEON_OAUTH.resource`. */
  resource?: string;
}

/**
 * Trades a refresh token for the next pair. Store the answer before using it:
 * the old refresh token is spent, and the issuer ends a login whose spent token
 * comes back. `LoginEndedError` when the issuer answers `invalid_grant`: the
 * login is over, or the token belongs to another `clientId`, which the issuer
 * refuses in the same words. Any other error (a timeout, a 503) says nothing
 * about the login.
 */
export async function refreshTokens(input: RefreshTokensInput): Promise<OAuthTokens> {
  const refreshToken = text('refreshToken', input.refreshToken);
  try {
    const next = await postForm(input, '/token', {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      resource: oneResource(input.resource ?? PANTHEON_OAUTH.resource),
    }, readTokens);
    // An issuer that does not rotate answers no refresh token: the old one stays good.
    return { ...next, refreshToken: next.refreshToken ?? refreshToken };
  } catch (err) {
    if (err instanceof PantheonError && err.status === 400 && err.code === 'invalid_grant') {
      throw new LoginEndedError({ status: err.status, requestId: err.requestId, body: err.body });
    }
    throw err;
  }
}

/** Ends the login at Pantheon (a person disconnecting your app). Then delete the stored tokens. */
export async function revokeLogin(input: OAuthApp & { refreshToken: string }): Promise<void> {
  await postForm(input, '/revocation', {
    token: text('refreshToken', input.refreshToken),
    token_type_hint: 'refresh_token',
  }, async (response) => { await response.text(); });
}

// ─── The token source ───────────────────────────────────────────────────────

export interface TokenSourceInput extends OAuthApp {
  /** The person's tokens as you have them now. */
  tokens: OAuthTokens;
  /**
   * The person's tokens as stored now, read fresh from your storage; null once your app
   * has deleted them, which ends the login here too. Asked before a refresh token
   * is spent, and again for about 3 seconds when the issuer refuses it: another
   * process may have renewed the login and not stored it yet.
   */
  load(): Promise<OAuthTokens | null>;
  /** Stores a renewed login. Awaited before the new token is used, because the old refresh token is already spent. */
  onTokens(tokens: OAuthTokens): Promise<void> | void;
  /** Default `PANTHEON_OAUTH.resource`. */
  resource?: string;
}

/**
 * One person's login as the client's `accessToken`: renewed when the API
 * refuses its token, one refresh at a time however many calls wait on it. Keep
 * one source per login in a process; processes share a login through storage.
 */
export function createTokenSource(input: TokenSourceInput): Required<TokenSource> {
  const { load, onTokens, tokens, ...app } = input;
  if (!isRecord(tokens)) throw new TypeError('Pantheon: tokens are required');
  if (typeof load !== 'function' || typeof onTokens !== 'function') throw new TypeError('Pantheon: load and onTokens must be functions');
  let current: OAuthTokens = tokens;
  /** A renewed login `onTokens` has not stored yet; the pair before it is spent. */
  let unsaved: OAuthTokens | null = null;
  /** The refresh token the issuer refused for good; nothing is sent again until another one is stored. */
  let ended: { refreshToken: string | null; error: LoginEndedError } | null = null;

  const save = async (next: OAuthTokens): Promise<string> => {
    unsaved = next;
    await onTokens(next);
    // A save that outlived its refresh may finish after a newer login took its place.
    if (unsaved === next) {
      current = next;
      unsaved = null;
    }
    return next.accessToken;
  };

  /** The stored login's access token when another process renewed it, else a refresh with its refresh token. */
  const renewFrom = async (stored: OAuthTokens, rejected: string): Promise<string> => {
    const usable = stored.expiresAt === null || stored.expiresAt > Date.now() + EXPIRY_MARGIN_MS;
    if (stored.accessToken !== rejected && usable) {
      current = stored;
      return stored.accessToken;
    }
    if (!stored.refreshToken) throw new LoginEndedError();
    const next = await refreshTokens({ ...app, refreshToken: stored.refreshToken });
    return save({ ...next, scope: next.scope ?? stored.scope });
  };

  const renew = async (rejected: string, signal: AbortSignal): Promise<string> => {
    /** The stored login; a refresh that has run out of time stops here, before it spends a token. */
    const read = async (): Promise<OAuthTokens> => {
      const stored = await load();
      signal.throwIfAborted();
      if (!stored) throw new LoginEndedError();
      return stored;
    };
    /** The stored login once it holds another refresh token than the refused one; null when none appears. */
    const readNewer = async (refused: string | null): Promise<OAuthTokens | null> => {
      for (const wait of STORED_LOGIN_WAITS_MS) {
        await sleep(wait, signal);
        const stored = await read();
        if (stored.refreshToken !== refused) return stored;
      }
      return null;
    };

    if (unsaved) {
      const token = await save(unsaved);
      signal.throwIfAborted();
      if (token !== rejected) return token;
    }
    // Storage first: the issuer ends the whole login when a refresh token that
    // another process spent a while ago comes back.
    let stored = await read();
    for (;;) {
      if (ended && stored.refreshToken === ended.refreshToken) throw ended.error;
      try {
        return await renewFrom(stored, rejected);
      } catch (err) {
        if (!(err instanceof LoginEndedError)) throw err;
        const newer = stored.refreshToken ? await readNewer(stored.refreshToken) : null;
        if (!newer) {
          ended = { refreshToken: stored.refreshToken, error: err };
          throw err;
        }
        stored = newer;
      }
    }
  };

  const getAccessToken = async (): Promise<string> => current.accessToken;
  return { getAccessToken, refresh: shareRefresh(getAccessToken, renew) };
}
