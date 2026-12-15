/**
 * Cursor paging for the list calls that answer `next_cursor` (records, chats,
 * a chat's messages, files, meetings, notes):
 *
 *   for await (const record of pantheon.paginate(
 *     (cursor) => pantheon.records.list('contacts', { cursor, limit: 100 }),
 *     (page) => page.data,
 *   )) { … }
 */

import { PantheonError } from './errors.ts';

export interface Page {
  next_cursor?: string | null;
  has_more?: boolean;
}

/**
 * Yields every item, page after page, until a page has no `next_cursor` (or says
 * `has_more: false`). A page without its item list is an unreadable answer and
 * throws, never an empty page; so does a cursor that repeats.
 */
export async function* paginate<P extends Page, Item>(
  fetchPage: (cursor: string | undefined) => Promise<P>,
  items: (page: P) => readonly Item[] | undefined,
): AsyncGenerator<Item, void, undefined> {
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const page = await fetchPage(cursor);
    const list = items(page);
    if (!Array.isArray(list)) {
      throw new PantheonError({ message: 'A list page came back without its items', status: null, code: 'invalid_response', body: page });
    }
    yield* list;
    const next = page.next_cursor;
    if (typeof next !== 'string' || next === '' || page.has_more === false) return;
    if (seen.has(next)) {
      throw new PantheonError({ message: 'The API answered the same cursor twice', status: null, code: 'pagination_loop', body: page });
    }
    seen.add(next);
    cursor = next;
  }
}
