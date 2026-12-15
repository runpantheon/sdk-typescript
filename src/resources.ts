/**
 * The resource namespaces: each method is one typed call into the generated
 * operations table, named the way a developer would guess. Paths, methods and
 * parameter placement come from the table, never from here.
 *
 * Two helpers run more than one call: `uploads.uploadFile` (start → PUT the
 * bytes → finish) and `records.bulkImport` (preview → confirm → upsert or stage).
 */

import type { RequestOptions, Transport } from './client.ts';
import { PantheonError } from './errors.ts';
import type { OperationName, Operations } from './generated/types.ts';

type Path<N extends OperationName> = Operations[N]['pathParams'];
type Query<N extends OperationName> = Operations[N]['query'];
type Body<N extends OperationName> = Operations[N]['body'];
type Answer<N extends OperationName> = Promise<Operations[N]['response']>;

/** The bytes `uploads.uploadFile` sends. */
export type UploadData = Blob | ArrayBuffer | Uint8Array;

export interface UploadFileInput {
  data: UploadData;
  filename: string;
  /** The file's MIME type; a Blob's own `type` is used when omitted. */
  contentType?: string;
}

export interface BulkImportOptions extends RequestOptions {
  /** Stage the rows for review in Actions instead of writing them. */
  stage?: Omit<Body<'postRecordsByObjectBulkUpsertStage'>, 'records' | 'match_on' | 'mode'>;
  /** Sees the preview; answer false to stop before anything is written. */
  confirm?: (preview: Operations['postRecordsByObjectBulkUpsertPreview']['response']) => boolean | Promise<boolean>;
}

export interface BulkImportResult {
  preview: Operations['postRecordsByObjectBulkUpsertPreview']['response'];
  /** The upsert's answer, null when `confirm` said no. */
  upserted: Operations['postRecordsByObjectBulkUpsert']['response'] | null;
  /** The stage's answer, when `stage` was asked for and `confirm` did not say no. */
  staged: Operations['postRecordsByObjectBulkUpsertStage']['response'] | null;
}

/** Splits options meant for one call from the helper's own. */
function callOptions(options: RequestOptions): RequestOptions {
  const { idempotencyKey, signal, timeoutMs, maxRetries } = options;
  return { idempotencyKey, signal, timeoutMs, maxRetries };
}

function uploadBody(data: UploadData): { body: Blob | ArrayBuffer; size: number } {
  if (typeof Blob !== 'undefined' && data instanceof Blob) return { body: data, size: data.size };
  if (data instanceof ArrayBuffer) return { body: data, size: data.byteLength };
  if (data instanceof Uint8Array) {
    const whole = data.buffer instanceof ArrayBuffer && data.byteOffset === 0 && data.byteLength === data.buffer.byteLength;
    return { body: whole ? (data.buffer as ArrayBuffer) : data.slice().buffer, size: data.byteLength };
  }
  throw new TypeError('Pantheon: uploadFile data must be a Blob, an ArrayBuffer or a Uint8Array');
}

export function buildResources(t: Transport) {
  const records = {
    list: (object: Path<'getRecordsByObject'>['object'], query?: Query<'getRecordsByObject'>, options?: RequestOptions): Answer<'getRecordsByObject'> =>
      t.request('getRecordsByObject', { path: { object }, query }, options),
    get: (object: Path<'getRecordsByObjectById'>['object'], id: string, options?: RequestOptions): Answer<'getRecordsByObjectById'> =>
      t.request('getRecordsByObjectById', { path: { object, id } }, options),
    create: (object: Path<'postRecordsByObject'>['object'], body: Body<'postRecordsByObject'>, options?: RequestOptions): Answer<'postRecordsByObject'> =>
      t.request('postRecordsByObject', { path: { object }, body }, options),
    update: (object: string, id: string, body: Body<'patchRecordsByObjectById'>, options?: RequestOptions): Answer<'patchRecordsByObjectById'> =>
      t.request('patchRecordsByObjectById', { path: { object, id }, body }, options),
    /** A soft delete: `restore` brings it back. */
    delete: (object: string, id: string, options?: RequestOptions): Answer<'deleteRecordsByObjectById'> =>
      t.request('deleteRecordsByObjectById', { path: { object, id } }, options),
    restore: (object: string, id: string, options?: RequestOptions): Answer<'postRecordsByObjectByIdRestore'> =>
      t.request('postRecordsByObjectByIdRestore', { path: { object, id } }, options),
    /** The table's fields, sort keys and match keys. */
    fields: (object: string, options?: RequestOptions): Answer<'getRecordsByObjectFields'> =>
      t.request('getRecordsByObjectFields', { path: { object } }, options),
    backlinks: (object: string, id: string, options?: RequestOptions): Answer<'getRecordsByObjectByIdBacklinks'> =>
      t.request('getRecordsByObjectByIdBacklinks', { path: { object, id } }, options),
    /** The plan `bulkUpsert` would run; writes nothing. */
    previewBulkUpsert: (object: string, body: Body<'postRecordsByObjectBulkUpsertPreview'>, options?: RequestOptions): Answer<'postRecordsByObjectBulkUpsertPreview'> =>
      t.request('postRecordsByObjectBulkUpsertPreview', { path: { object }, body }, options),
    bulkUpsert: (object: string, body: Body<'postRecordsByObjectBulkUpsert'>, options?: RequestOptions): Answer<'postRecordsByObjectBulkUpsert'> =>
      t.request('postRecordsByObjectBulkUpsert', { path: { object }, body }, options),
    /**
     * One change (`set`, or `action: 'soft_delete'`) to every record `filter` matches. A dry run
     * (`{ matched, sample }`) unless `dry_run: false`, which queues a job (`job_id`); `bulkStatus` reads it.
     */
    bulkChange: (object: string, body: Body<'postRecordsByObjectBulk'>, options?: RequestOptions): Answer<'postRecordsByObjectBulk'> =>
      t.request('postRecordsByObjectBulk', { path: { object }, body }, options),
    bulkStatus: (object: string, jobId: string, options?: RequestOptions): Answer<'getRecordsByObjectBulkByJobId'> =>
      t.request('getRecordsByObjectBulkByJobId', { path: { object, job_id: jobId } }, options),
    /** Stages the rows for review in Actions instead of writing them. */
    stageBulkUpsert: (object: string, body: Body<'postRecordsByObjectBulkUpsertStage'>, options?: RequestOptions): Answer<'postRecordsByObjectBulkUpsertStage'> =>
      t.request('postRecordsByObjectBulkUpsertStage', { path: { object }, body }, options),
    /**
     * Preview, then (unless `confirm` answers false) upsert the rows, or stage
     * them for review when `stage` is given. One Idempotency-Key covers the write
     * and its retries; pass your own to make a rerun of the whole import replay.
     */
    async bulkImport(object: string, body: Body<'postRecordsByObjectBulkUpsert'>, options: BulkImportOptions = {}): Promise<BulkImportResult> {
      const { idempotencyKey: _writeKey, ...readOptions } = callOptions(options);
      const preview = await records.previewBulkUpsert(object, body, readOptions);
      if (options.confirm && (await options.confirm(preview)) === false) return { preview, upserted: null, staged: null };
      if (options.stage) {
        const { records: rows, match_on, mode } = body;
        const staged = await records.stageBulkUpsert(object, { ...options.stage, records: rows, match_on, mode }, callOptions(options));
        return { preview, upserted: null, staged };
      }
      const upserted = await records.bulkUpsert(object, body, callOptions(options));
      return { preview, upserted, staged: null };
    },
  };

  const uploads = {
    /** Starts an upload: answers the one-time `put_url`. `uploadFile` runs all three steps. */
    create: (body: Body<'postUploads'>, options?: RequestOptions): Answer<'postUploads'> =>
      t.request('postUploads', { body }, options),
    finish: (id: string, options?: RequestOptions): Answer<'postUploadsByIdFinish'> =>
      t.request('postUploadsByIdFinish', { path: { id } }, options),
    /** Start → PUT the bytes to the one-time link (no API key) → finish. Answers the stored file. */
    async uploadFile(input: UploadFileInput, options: RequestOptions = {}): Answer<'postUploadsByIdFinish'> {
      const { body, size } = uploadBody(input.data);
      const blobType = typeof Blob !== 'undefined' && input.data instanceof Blob ? input.data.type : '';
      const contentType = input.contentType ?? blobType;
      if (!contentType) throw new TypeError('Pantheon: uploadFile needs a contentType');
      if (typeof input.filename !== 'string' || !input.filename) throw new TypeError('Pantheon: uploadFile needs a filename');
      const started = await uploads.create({ filename: input.filename, content_type: contentType, size }, options);
      const id = started.upload?.id;
      const putUrl = started.upload?.put_url;
      if (typeof id !== 'string' || !id || typeof putUrl !== 'string' || !putUrl) {
        throw new PantheonError({ message: 'POST /v1/uploads answered without upload.id and upload.put_url', status: null, code: 'invalid_response', body: started });
      }
      await t.putBytes(putUrl, body, contentType, options);
      return uploads.finish(id, options);
    },
  };

  return {
    ai: {
      query: (body: Body<'postAiQuery'>, options?: RequestOptions): Answer<'postAiQuery'> => t.request('postAiQuery', { body }, options),
    },
    chats: {
      list: (query?: Query<'getChats'>, options?: RequestOptions): Answer<'getChats'> => t.request('getChats', { query }, options),
      search: (query: Query<'getChatsSearch'>, options?: RequestOptions): Answer<'getChatsSearch'> => t.request('getChatsSearch', { query }, options),
      /** One chat's messages, by the contact's id. */
      messages: (contactId: string, query?: Query<'getChatsByContactIdMessages'>, options?: RequestOptions): Answer<'getChatsByContactIdMessages'> =>
        t.request('getChatsByContactIdMessages', { path: { contactId }, query }, options),
    },
    contacts: {
      notes: {
        list: (contactId: string, options?: RequestOptions): Answer<'getContactsByIdNotes'> =>
          t.request('getContactsByIdNotes', { path: { id: contactId } }, options),
        create: (contactId: string, body: Body<'postContactsByIdNotes'>, options?: RequestOptions): Answer<'postContactsByIdNotes'> =>
          t.request('postContactsByIdNotes', { path: { id: contactId }, body }, options),
      },
    },
    deals: {
      /** The people and companies linked to a deal. */
      parties: {
        list: (dealId: string, options?: RequestOptions): Answer<'getDealsByIdContacts'> =>
          t.request('getDealsByIdContacts', { path: { id: dealId } }, options),
        link: (dealId: string, body: Body<'postDealsByIdContacts'>, options?: RequestOptions): Answer<'postDealsByIdContacts'> =>
          t.request('postDealsByIdContacts', { path: { id: dealId }, body }, options),
        remove: (dealId: string, partyId: string, options?: RequestOptions): Answer<'deleteDealsByIdContactsByPartyId'> =>
          t.request('deleteDealsByIdContactsByPartyId', { path: { id: dealId, party_id: partyId } }, options),
      },
    },
    email: {
      send: (body: Body<'postEmailSend'>, options?: RequestOptions): Answer<'postEmailSend'> => t.request('postEmailSend', { body }, options),
      /** Your own synced Gmail: search with q, or the newest threads. */
      threads: (query?: Query<'getEmailThreads'>, options?: RequestOptions): Answer<'getEmailThreads'> =>
        t.request('getEmailThreads', { query }, options),
      /** One of your threads, oldest message first, each message with its attachments. */
      thread: (threadId: string, query?: Query<'getEmailThreadsById'>, options?: RequestOptions): Answer<'getEmailThreadsById'> =>
        t.request('getEmailThreadsById', { path: { id: threadId }, query }, options),
      /** One attachment of one of your messages: a page of its text, or (format: 'link') a signed link to the original. */
      attachment: (messageId: string, fileId: string, query?: Query<'getEmailMessagesByMessageIdFilesByFileId'>, options?: RequestOptions): Answer<'getEmailMessagesByMessageIdFilesByFileId'> =>
        t.request('getEmailMessagesByMessageIdFilesByFileId', { path: { messageId, fileId }, query }, options),
    },
    files: {
      search: (query?: Query<'getFilesSearch'>, options?: RequestOptions): Answer<'getFilesSearch'> => t.request('getFilesSearch', { query }, options),
      /** A file's extracted text, in chunks. */
      text: (fileId: string, query?: Query<'getFilesByIdText'>, options?: RequestOptions): Answer<'getFilesByIdText'> =>
        t.request('getFilesByIdText', { path: { id: fileId }, query }, options),
      /** A short-lived signed link to a file's bytes (the redirect's Location, not followed). Needs a fetch that exposes redirects: Node's does, a browser's does not. */
      url: (hash: string, query?: Query<'getRByHash'>, options?: RequestOptions): Answer<'getRByHash'> =>
        t.request('getRByHash', { path: { hash }, query }, options),
    },
    meetings: {
      list: (query?: Query<'getMeetings'>, options?: RequestOptions): Answer<'getMeetings'> => t.request('getMeetings', { query }, options),
      search: (query: Query<'getMeetingsSearch'>, options?: RequestOptions): Answer<'getMeetingsSearch'> => t.request('getMeetingsSearch', { query }, options),
      get: (id: string, query?: Query<'getMeetingsById'>, options?: RequestOptions): Answer<'getMeetingsById'> =>
        t.request('getMeetingsById', { path: { id }, query }, options),
    },
    messages: {
      send: (body: Body<'postMessagesSend'>, options?: RequestOptions): Answer<'postMessagesSend'> => t.request('postMessagesSend', { body }, options),
      /** Where a send stands (a phone or a Mac may still be sending it). */
      getSend: (sendId: string, options?: RequestOptions): Answer<'getMessagesSendsById'> =>
        t.request('getMessagesSendsById', { path: { id: sendId } }, options),
    },
    notes: {
      list: (query?: Query<'getNotes'>, options?: RequestOptions): Answer<'getNotes'> => t.request('getNotes', { query }, options),
      get: (id: string, query?: Query<'getNotesById'>, options?: RequestOptions): Answer<'getNotesById'> =>
        t.request('getNotesById', { path: { id }, query }, options),
      folders: (options?: RequestOptions): Answer<'getNotesFolders'> => t.request('getNotesFolders', {}, options),
    },
    records,
    uploads,
    usage: {
      get: (options?: RequestOptions): Answer<'getUsage'> => t.request('getUsage', {}, options),
    },
  };
}

export type Resources = ReturnType<typeof buildResources>;
