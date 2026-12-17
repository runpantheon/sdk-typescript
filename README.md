# Pantheon SDK for TypeScript

The official TypeScript client for the [Pantheon](https://pantheon.run) API. Read and update your contacts, chats, notes, meetings and CRM records, and send messages, from your own code.

- **Typed:** every call and every answer has its type.
- **Safe to retry:** failed calls are retried for you, and a retried send never goes out twice.
- **No dependencies:** it runs in Node, the browser and edge runtimes.

**Docs:** [docs.pantheon.run/sdk](https://docs.pantheon.run/sdk) &nbsp;·&nbsp; **npm:** [@runpantheon/sdk](https://www.npmjs.com/package/@runpantheon/sdk) &nbsp;·&nbsp; **Source:** [runpantheon/sdk-typescript](https://github.com/runpantheon/sdk-typescript)

## Install

```sh
npm install @runpantheon/sdk
```

The npm package needs Node 20 or newer. Running this TypeScript source directly needs Node 22.18 or newer.

## Quickstart

Create a developer key in Pantheon under **Settings → Developer**, then:

```ts
import { Pantheon } from '@runpantheon/sdk';

const pantheon = new Pantheon({ apiKey: process.env.PANTHEON_API_KEY! }); // pk_live_…
const { data } = await pantheon.records.list('contacts', { limit: 25 });
await pantheon.messages.send({ contact_id: data?.[0]?.id, text: 'Hello from the SDK' });
```

## What you can do

| Area | Calls |
|---|---|
| Contacts, companies, deals | `records.list`, `get`, `create`, `update`, `delete`, `restore`, `bulkImport` |
| Chats and messages | `chats.list`, `chats.search`, `chats.messages`, `messages.send` |
| Email | `email.send`, `email.threads`, `email.thread` |
| Notes and meetings | `notes.list`, `notes.get`, `meetings.list`, `meetings.search`, `meetings.get` |
| Files | `files.search`, `uploads.uploadFile` |
| AI and usage | `ai.query`, `usage.get` |

Lists come back a page at a time; `pantheon.paginate(...)` walks every page for you. The full list of calls is in the [documentation](https://docs.pantheon.run/sdk).

## Building an app other people sign in to?

Use **Sign in with Pantheon** instead of asking people to paste a key. `@runpantheon/sdk/oauth` has every step: the sign-in link, the callback, keeping the login fresh and signing out. See [Sign in with Pantheon](https://docs.pantheon.run/sdk#sign-in-with-pantheon-oauth) in the documentation.

## When something goes wrong

Every failed call throws a `PantheonError` with the HTTP `status`, a `code` and a readable `message`. Retries, timeouts and every error type are described in the [documentation](https://docs.pantheon.run/sdk#errors).

The SDK is new, so some method names may still change.

## Questions and bugs

Open an issue on [runpantheon/sdk-typescript](https://github.com/runpantheon/sdk-typescript/issues), or ask in [Pantheon's discussions](https://github.com/runpantheon/pantheon/discussions).

## License

MIT. Owned by Pantheon Labs.
