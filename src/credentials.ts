/**
 * What the client signs its calls with: exactly one of a developer API key or an
 * OAuth access token, and the one shared refresh an access token gets after a 401.
 */

import { PantheonTimeoutError } from './errors.ts';
import { HEADER_SAFE, untilAbort } from './http.ts';

/** No shared refresh runs longer, so one that hangs cannot hold up every later call. */
export const REFRESH_TIMEOUT_MS = 30_000;

/** Where the client gets a person's OAuth access token. `createTokenSource` in `@runpantheon/sdk/oauth` builds one. */
export interface TokenSource {
  /** The token to send now; asked on every attempt. */
  getAccessToken(): Promise<string>;
  /**
   * A new token in place of `rejected`, which the API answered with a 401. After
   * it resolves, `getAccessToken` answers the new token too. Leave it out when the
   * token cannot be renewed: the 401 then goes to the caller. After 30 seconds
   * the calls waiting on it get a `PantheonTimeoutError`, and the next 401 asks again.
   */
  refresh?(rejected: string): Promise<string>;
}

/** Exactly one credential: passing both, or neither, does not compile. */
export type PantheonCredentials =
  | {
      /** A developer API key (`pk_live_…`), sent as `Authorization: Bearer <key>`. */
      apiKey: string;
      accessToken?: never;
    }
  | {
      /** An OAuth access token a person approved for your app, or a source that keeps one fresh. */
      accessToken: string | TokenSource;
      apiKey?: never;
    };

/** The client's view of either credential. */
export interface Credential {
  /** The token for the next attempt. */
  current(): Promise<string>;
  /** A token in place of one the API refused; null when this credential cannot be renewed. */
  renew(rejected: string): Promise<string> | null;
}

function headerSafe(token: unknown, name: string): string {
  if (typeof token !== 'string' || !HEADER_SAFE.test(token)) {
    throw new TypeError(`Pantheon: ${name} must be a non-empty string without spaces or control characters`);
  }
  return token;
}

/**
 * One refresh at a time, shared by every caller whose token was refused. No
 * refresh runs when the current token already differs from the refused one:
 * somebody renewed it in the meantime. `refresh` gets a signal that aborts when
 * the refresh has run out of time and nobody waits for it any more.
 */
export function shareRefresh(getCurrent: () => Promise<string>, refresh: (rejected: string, signal: AbortSignal) => Promise<string>): (rejected: string) => Promise<string> {
  let pending: { rejected: string; token: Promise<string> } | null = null;

  const run = async (rejected: string, signal: AbortSignal): Promise<string> => {
    const current = await getCurrent();
    return current === rejected ? refresh(rejected, signal) : current;
  };

  const start = async (rejected: string): Promise<string> => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new PantheonTimeoutError({ message: `The access token was not renewed within ${REFRESH_TIMEOUT_MS} ms`, status: null, code: 'timeout' }));
    }, REFRESH_TIMEOUT_MS);
    try {
      return await untilAbort(run(rejected, controller.signal), controller.signal);
    } finally {
      clearTimeout(timer);
    }
  };

  return async (rejected) => {
    // A refresh running for another token may already answer this one.
    while (pending && pending.rejected !== rejected) {
      const token = await pending.token;
      if (token !== rejected) return token;
    }
    pending ??= { rejected, token: start(rejected).finally(() => { pending = null; }) };
    return pending.token;
  };
}

export function readCredential(options: { apiKey?: unknown; accessToken?: unknown }): Credential {
  const { apiKey, accessToken } = options;
  if (apiKey !== undefined && accessToken !== undefined) throw new TypeError('Pantheon: pass apiKey or accessToken, not both');
  if (accessToken === undefined || typeof accessToken === 'string') {
    const token = accessToken === undefined ? headerSafe(apiKey, 'apiKey') : headerSafe(accessToken, 'accessToken');
    return { current: async () => token, renew: () => null };
  }

  const source = accessToken as TokenSource | null;
  if (typeof source?.getAccessToken !== 'function') throw new TypeError('Pantheon: accessToken must be a string or a token source with getAccessToken()');
  if (source.refresh !== undefined && typeof source.refresh !== 'function') throw new TypeError('Pantheon: accessToken.refresh must be a function');
  const current = async () => headerSafe(await source.getAccessToken(), 'the token from getAccessToken()');
  if (!source.refresh) return { current, renew: () => null };
  return {
    current,
    renew: shareRefresh(current, async (rejected) => headerSafe(await source.refresh!(rejected), 'the token from refresh()')),
  };
}
