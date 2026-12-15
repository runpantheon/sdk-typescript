# @runpantheon/sdk

A typed TypeScript client for the Pantheon Developer API (`https://api.pantheon.run`), generated from the API's OpenAPI contract. Zero dependencies; runs anywhere `fetch` and `crypto.randomUUID` do (Node 20+ for the built npm package, Node 22.18+ to run this TypeScript source directly; browsers, edge runtimes).

> Install: `npm install @runpantheon/sdk`. Source: [`runpantheon/sdk-typescript`](https://github.com/runpantheon/sdk-typescript).
>
> The surface is early: method names may change when the API names its operations.

## Quickstart

```ts
import { Pantheon } from '@runpantheon/sdk';

const pantheon = new Pantheon({ apiKey: process.env.PANTHEON_API_KEY! }); // pk_live_…
const { data } = await pantheon.records.list('contacts', { limit: 25 });
await pantheon.messages.send({ contact_id: data?.[0]?.id, text: 'Hello from the SDK' });
```

## What it does for you

- Sends your credential (an API key or an OAuth access token, exactly one) as `Authorization: Bearer …`.
- Retries a 429 (except a spent monthly budget, `budget_exhausted`), a 5xx or a network failure (default twice) with jittered backoff, waiting the `Retry-After` the API asks for. A POST or PATCH is retried only when it carries an `Idempotency-Key`; the SDK generates one for every operation that takes one and reuses it across that call's retries, and a `409 idempotency_in_flight` (the first try is still running) is asked again under the same key. Pass `{ idempotencyKey }` to choose it yourself.
- Never follows a redirect, so the credential goes nowhere but the base URL.
- Times out each attempt (default 60 s; `timeoutMs`), and honours an `AbortSignal` (`{ signal }`).
- Throws `PantheonError` (`status`, `code`, `message`, `details`, `requestId`, `retryAfterMs`) for any failed call; `PantheonConnectionError` and `PantheonTimeoutError` when no answer arrived.

## Connect Pantheon (OAuth)

An app other people use asks each person to approve it instead of pasting a key. `@runpantheon/sdk/oauth` has the steps; your app keeps its callback route, the binding of `state` to the browser session, and the storage.

```ts
import { Pantheon } from '@runpantheon/sdk';
import { authorizeUrl, createPkcePair, createTokenSource, exchangeCode, revokeLogin } from '@runpantheon/sdk/oauth';

const app = { clientId: 'https://example.com/oauth/client.json' }; // the URL of your client metadata document
const redirectUri = 'https://example.com/oauth/callback';

// 1. "Connect Pantheon": keep state and codeVerifier in the person's session, then redirect
const { codeVerifier, codeChallenge } = await createPkcePair();
const state = crypto.randomUUID();
const url = authorizeUrl({ ...app, redirectUri, codeChallenge, state, scopes: ['deals:read', 'contacts:read'] });

// 2. Your callback: refuse a state that is not this session's, then
const tokens = await exchangeCode({ ...app, redirectUri, code, codeVerifier }); // store them; both are secrets

// 3. Call the API as that person
const pantheon = new Pantheon({
  accessToken: createTokenSource({
    ...app,
    tokens,
    load: () => db.readLogin(userId), // what is stored now; null once you deleted it
    onTokens: (next) => db.saveLogin(userId, next),
  }),
});

// 4. "Disconnect": end the login at Pantheon, then delete your copy
const login = await db.readLogin(userId); // the newest one: each refresh replaces the token
await revokeLogin({ ...app, refreshToken: login.refreshToken });
```

- A 401 refreshes the token once, shared by every call waiting on it, and sends the call again with the same `Idempotency-Key`. This does not count against `maxRetries`.
- Keep one token source per login in a process (a map by user id, say) and use it for all of that person's calls.
- A refresh token works once, and the login ends if a spent one comes back more than a minute later. Processes share a login through your storage: `onTokens` writes the renewed login before its token is used, and `load` reads it before every refresh, so point both at the same primary database. When two processes refresh at the same moment, the one that loses reads `load` again for about 3 seconds until the other's login is stored, so no lock is needed while `onTokens` writes within that time.
- `LoginEndedError`: the person has to connect again. The source remembers it and sends nothing more until `load` answers a new refresh token. A wrong `clientId` reads the same, because the sign-in service answers `invalid_grant` for both: if every login seems to have ended at once, check that first. Any other error from a refresh (a timeout, a 503) says nothing about the login; keep it.
- A refresh that takes longer than 30 seconds fails with `PantheonTimeoutError`.
- `InsufficientScopeError`: thrown when the API answers a 403 with an `insufficient_scope` challenge. Its `scope` says what to ask for (`knownScopes(err.scope)` turns it into `authorizeUrl`'s `scopes`).
- The access token goes to the API's base URL only, and the refresh token to the sign-in service only.

`accessToken` also takes a plain string, or your own `{ getAccessToken, refresh? }`.

## Namespaces

`ai.query` · `chats.list / search / messages` · `contacts.notes.list / create` · `deals.parties.list / link / remove` · `email.send / threads / thread / attachment` · `files.search / text / url` · `meetings.list / search / get` · `messages.send / getSend` · `notes.list / get / folders` · `records.list / get / create / update / delete / restore / fields / backlinks / previewBulkUpsert / bulkUpsert / stageBulkUpsert / bulkImport` · `uploads.create / finish / uploadFile` · `usage.get`

Any operation is also reachable by its generated name: `pantheon.request('getRecordsByObject', { path: { object: 'contacts' }, query: { limit: 10 } })`.

```ts
// Every record, page by page
for await (const record of pantheon.paginate(
  (cursor) => pantheon.records.list('contacts', { cursor, limit: 100 }),
  (page) => page.data,
)) console.log(record.id);

// Upload a file: start, PUT the bytes to the one-time link, finish
const { file } = await pantheon.uploads.uploadFile({ data: bytes, filename: 'deck.pdf', contentType: 'application/pdf' });

// Bulk import: preview, look at the plan, then write
await pantheon.records.bulkImport('contacts', { records: rows }, { confirm: (plan) => !plan.results?.some((r) => r.error) });
```

## License

MIT. Owned by Pantheon Labs.
