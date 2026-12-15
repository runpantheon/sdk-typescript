// Generated from the Pantheon API's OpenAPI spec. Do not edit.

/** The spec's component schemas, by name. */
export interface Schemas {
  EdgeRateLimitEnvelope: {
    error: {
      code: "rate_limited";
      message: string;
      /** Milliseconds to wait before retrying */
      retryAfterMs: number;
      scope: "account" | "network";
    };
    /** Whole seconds to wait before retrying */
    retry_after_seconds: number;
  };
  EdgeRateLimitError: {
    message: string;
    /** Milliseconds to wait before retrying */
    retryAfterMs: number;
    status: "error";
    type: "rate_limited";
  };
  Error: {
    error: {
      /** Machine-readable error code */
      code: string;
      details?: {
        [key: string]: unknown;
      } | null;
      /** Human-readable message */
      message: string | null;
    };
  };
  RequestError: {
    /** The error code */
    code?: string;
    /** The HTTP reason phrase */
    error: string;
    /** What is wrong with the request */
    message: string;
    /** The HTTP status */
    statusCode: number;
  };
}

/** Inline shapes several operations share, named once by the generator (after the property that holds them). */
export interface Shapes {
  Freshness: {
    imessage?: {
      /** When this account's device last delivered messages that were accepted; null when unknown. */
      last_received_at?: string | null;
    };
    telegram?: {
      /** The last time Telegram delivered for this account: the last live sync or finished import, whichever is newer. null means not measured, never "never synced". */
      last_synced_at?: string | null;
    };
    whatsapp_personal?: {
      /** When this account's device last delivered messages that were accepted; null when unknown. */
      last_received_at?: string | null;
    };
  };
  GetRecordsByObjectByIdResponse: {
    record?: Shapes["Record"];
  };
  Party: {
    added_at?: string | null;
    company?: {
      accessible?: boolean | null;
      deleted?: boolean | null;
      id?: string | null;
      name?: string | null;
    } | null;
    contact?: {
      accessible?: boolean | null;
      deleted?: boolean | null;
      id?: string | null;
      name?: string | null;
    } | null;
    id?: string;
    kind?: "contact" | "company" | "unlinked";
    label?: string | null;
    role?: string;
    role_label?: string;
  };
  PostRecordsByObjectBulkUpsertBody: {
    /** Array of the table's match keys, in precedence order (default: the table's own). */
    match_on?: unknown;
    /** upsert (default) | create_only | update_only */
    mode?: unknown;
    /** skip (default: a matched row writes nothing) | fill_empty (fills empty fields, never overwrites) */
    on_match?: unknown;
    /** Array of 1 to 500 rows { id?, values, source? } — values as in POST /v1/records/{object}; a deal or company source is { kind, external_id, account?, ref? }, where account (the Attio workspace, HubSpot portal or Salesforce org the id lives in) is required for attio, hubspot and salesforce and refused for the other kinds. */
    records?: unknown;
  };
  PostRecordsByObjectBulkUpsertPreviewResponse: {
    dry_run?: boolean;
    duplicate_check?: string;
    results?: Array<{
      candidates?: Array<string>;
      conflicts?: Array<{
        current?: unknown;
        field?: string;
        incoming?: unknown;
      }>;
      error?: {
        code?: string;
        details?: unknown;
        message?: string;
      };
      filled?: Array<string>;
      id?: string;
      index?: number;
      matched_by?: string;
      of_index?: number;
      reason?: string;
      status?: string;
      warnings?: Array<{
        code?: string;
        message?: string;
      }>;
    }>;
    summary?: {
      [key: string]: number;
    };
  };
  Record: ({
    channels?: Array<{
      handle?: string | null;
      id?: string;
      platform?: string | null;
    }>;
    created_at: string | null;
    deleted_at: string | null;
    /** Present when the workspace has team fields: each workspace field's scope, team (the workspace's one value for this person) or mine (your own). */
    field_scopes?: {
      [key: string]: "team" | "mine";
    };
    id: string;
    object: "contacts";
    /** Present only when the requested id resolved to a different record (reason: merged | alias). */
    resolved_from?: {
      id?: string;
      reason?: string;
    };
    updated_at: string | null;
    values: {
      /** boolean */
      blacklisted?: unknown;
      /**
       * Deprecated: always {}. A contact's own fields are workspace fields, listed with this table's other fields. Removed on or after 2027-06-03. (read-only)
       * @deprecated
       */
      custom_fields?: unknown;
      /** email (create-only) */
      email?: unknown;
      /** Every email address on the person's channels, lower-cased and sorted; read-only. `email` is the primary one. (read-only) */
      emails?: unknown;
      /** text */
      first_name?: unknown;
      /** datetime (read-only) */
      last_contacted_at?: unknown;
      /** text */
      last_name?: unknown;
      /** location */
      location?: unknown;
      /** integer (read-only) */
      message_count?: unknown;
      /** text_list */
      organizations?: unknown;
      /** Accepts an international phone number starting with +; stores E.164. (create-only) */
      phone?: unknown;
      /** text_list (read-only) */
      platforms?: unknown;
      /** select */
      relationship?: unknown;
      /** tags */
      tags?: unknown;
      /** text (read-only) */
      username?: unknown;
      /** text_list (read-only) */
      usernames?: unknown;
      [key: string]: unknown;
    };
  }) | ({
    created_at: string | null;
    deleted_at: string | null;
    id: string;
    object: "companies";
    /** Present only when the requested id resolved to a different record (reason: merged | alias). */
    resolved_from?: {
      id?: string;
      reason?: string;
    };
    sources?: Array<{
      account?: string | null;
      batch_id?: string | null;
      external_id?: string;
      first_seen_at?: string;
      kind?: "sheet" | "csv" | "attio" | "hubspot" | "salesforce" | "api" | "mcp" | "app";
      last_seen_at?: string;
      ref?: unknown;
    }>;
    updated_at: string | null;
    values: {
      /** Other names the company is known by. (read-only) */
      aliases?: unknown;
      /** id (read-only) */
      canonical_company_id?: unknown;
      /** datetime (read-only) */
      confirmed_at?: unknown;
      /** string_map */
      custom_fields?: unknown;
      /** The primary domain, the first of `domains`. Accepts a hostname, URL or email address; stores the bare hostname, and a write replaces the primary while the other domains stay. */
      domain?: unknown;
      /** Every domain the company holds, the primary first. (read-only) */
      domains?: unknown;
      /** text */
      name?: unknown;
      /** select (read-only) */
      source?: unknown;
      /** text (read-only) */
      source_ref?: unknown;
      /** select */
      status?: unknown;
      /** Accepts an HTTP(S) website URL or hostname; stores a normalized https:// URL. */
      website_url?: unknown;
      [key: string]: unknown;
    };
  }) | ({
    created_at: string | null;
    deleted_at: string | null;
    id: string;
    object: "deals";
    /** Present only when the requested id resolved to a different record (reason: merged | alias). */
    resolved_from?: {
      id?: string;
      reason?: string;
    };
    sources?: Array<{
      account?: string | null;
      batch_id?: string | null;
      external_id?: string;
      first_seen_at?: string;
      kind?: "sheet" | "csv" | "attio" | "hubspot" | "salesforce" | "api" | "mcp" | "app";
      last_seen_at?: string;
      ref?: unknown;
    }>;
    updated_at: string | null;
    values: {
      /** date */
      close_date?: unknown;
      /** datetime (read-only) */
      closed_at?: unknown;
      /** reference */
      company_id?: unknown;
      /** currency */
      currency?: unknown;
      /** string_map */
      custom_fields?: unknown;
      /** text (read-only) */
      deal_type?: unknown;
      /** id (read-only) */
      lot_id?: unknown;
      /** long_text */
      notes?: unknown;
      /** id (read-only) */
      pipeline_id?: unknown;
      /** percent */
      probability?: unknown;
      /** id (read-only) */
      product_id?: unknown;
      /** datetime (read-only) */
      promoted_at?: unknown;
      /** A stage key of the deal's pipeline. Describing the deals table lists the workspace's default pipeline: options holds its stage keys in board order, option_labels their labels, option_terminal the closing stages (won, lost or stale). A deal on another pipeline is checked against that pipeline's own stages. */
      stage?: unknown;
      /** select (read-only) */
      status?: unknown;
      /** text */
      title?: unknown;
      /** money_cents */
      value_cents?: unknown;
      /** id (read-only) */
      variant_id?: unknown;
      [key: string]: unknown;
    };
  }) | ({
    created_at?: string | null;
    deleted_at?: string | null;
    id: string;
    object: string;
    /** Present only when the requested id resolved to a different record (reason: merged | alias). */
    resolved_from?: {
      id?: string;
      reason?: string;
    };
    updated_at?: string | null;
    values: {
      [key: string]: unknown;
    };
  });
}

/** One entry per API operation. */
export interface Operations {
  /**
   * DELETE /v1/deals/{id}/contacts/{party_id} — Remove a party from a deal
   *
   * Removes the link, not the contact or company. Not reversible through the API: link the party again to undo it. Needs the key's `delete` scope ("Delete records" in Settings → Developer); without it the answer is 403 deletes_not_allowed.
   */
  deleteDealsByIdContactsByPartyId: {
    method: "DELETE";
    path: "/v1/deals/{id}/contacts/{party_id}";
    pathParams: {
      /** The deal id. */
      id: string;
      /** The party's id, from the list (parties[].id). */
      party_id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      party?: Shapes["Party"];
      removed?: boolean;
    };
  };
  /**
   * DELETE /v1/records/{object}/{id} — Delete a record (soft)
   *
   * Sets deleted_at; idempotent — a repeat keeps the original timestamp. Restore with POST …/restore. Needs the key's `delete` scope ("Delete records" in Settings → Developer); without it the answer is 403 deletes_not_allowed.
   */
  deleteRecordsByObjectById: {
    method: "DELETE";
    path: "/v1/records/{object}/{id}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The record id. A contact also accepts the id of one of its channels, or a merged-away id. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      already_deleted?: boolean;
      record?: Shapes["Record"];
    };
  };
  /** GET /v1/chats */
  getChats: {
    method: "GET";
    path: "/v1/chats";
    pathParams: Record<string, never>;
    query: {
      cursor?: string;
      channel?: string;
      archived?: boolean;
      /** Only chats last active at or after this bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** Only chats last active at or before this bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
      /** Only chats Pantheon first saw (first_seen_at) at or after this bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). Chats from before your first sync carry the first-sync date. */
      first_seen_since?: string;
      /** Only chats Pantheon first saw (first_seen_at) at or before this bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      first_seen_until?: string;
      /** Case-insensitive name contains search; 2 or more characters after trimming. */
      q?: string;
      /** Comma-separated chat types (e.g. group,supergroup): private, saved, group, supergroup, channel, broadcast, community. A chat matches when any of its conversations you can see has one of these types. phone_contact: deprecated, matches nothing, will stop being accepted after 2027-05-21. */
      type?: string;
      limit?: number;
    };
    body: never;
    response: {
      chats?: Array<{
        channels?: Array<string>;
        contact_id?: string;
        /** When Pantheon first saw this chat. For a chat that existed before your first sync, the first-sync date. */
        first_seen_at?: string | null;
        last_message_at?: string | null;
        name?: string | null;
        preview?: string | null;
        type?: "private" | "saved" | "group" | "supergroup" | "channel" | "broadcast" | "community" | null;
      }>;
      /** How fresh the result is, per channel it covers: the last upload received from this account's device (WhatsApp, iMessage), or the last Telegram sync. Not the newest message: a device that is on but quiet may have nothing to upload. */
      freshness?: Shapes["Freshness"];
      next_cursor?: string | null;
      window?: {
        since?: string | null;
        until?: string | null;
      };
    };
  };
  /** GET /v1/chats/{contactId}/messages */
  getChatsByContactIdMessages: {
    method: "GET";
    path: "/v1/chats/{contactId}/messages";
    pathParams: {
      contactId: string;
    };
    query: {
      channel?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
      cursor?: string;
      limit?: number;
    };
    body: never;
    response: {
      /** How fresh the result is, per channel it covers: the last upload received from this account's device (WhatsApp, iMessage), or the last Telegram sync. Not the newest message: a device that is on but quiet may have nothing to upload. */
      freshness?: Shapes["Freshness"];
      has_more?: boolean;
      messages?: Array<{
        at?: string;
        channel?: string | null;
        files?: Array<{
          file_id?: string;
          file_name?: string | null;
          kind?: string | null;
        }>;
        from_me?: boolean;
        id?: string;
        /** A system message's kind (member_joined, message_pinned, title_changed, …, or unknown), and its text says what happened. Absent on text and media messages. */
        kind?: string;
        sender?: string | null;
        text?: string | null;
        type?: string | null;
      }>;
      next_cursor?: string | null;
      target?: {
        channels?: Array<string>;
        kind?: "person" | "channel" | "group";
      };
      window?: {
        since?: string | null;
        until?: string | null;
      };
    };
  };
  /** GET /v1/chats/search */
  getChatsSearch: {
    method: "GET";
    path: "/v1/chats/search";
    pathParams: Record<string, never>;
    query: {
      q: string;
      contact_id?: string;
      channel?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
      /** true: only your own messages; false: only other people's. */
      from_me?: boolean;
      /** Comma-separated chat types the hits must be in: private, saved, group, supergroup, channel. The other chat types are refused: no chat is stored with them. type=private with channel=telegram finds your Telegram DMs. type=private with a person's contact_id finds your 1:1 chats with them. */
      type?: string;
      limit?: number;
    };
    body: never;
    response: {
      /** How fresh the result is, per channel it covers: the last upload received from this account's device (WhatsApp, iMessage), or the last Telegram sync. Not the newest message: a device that is on but quiet may have nothing to upload. */
      freshness?: Shapes["Freshness"];
      matched_in?: "channel" | "person" | "all" | null;
      messages?: Array<{
        at?: string;
        channel?: string | null;
        /** The chat the message is in, with no identifier. */
        chat?: {
          /** The chat's name; null when it has none. */
          name?: string | null;
          /** The chat's type as GET /v1/chats shows it (saved for Telegram Saved Messages); null when unknown. */
          type?: string | null;
        };
        contact_id?: string | null;
        from_me?: boolean;
        id?: string;
        /** A system message's kind (member_joined, message_pinned, title_changed, …, or unknown), and its text says what happened. Absent on text and media messages. */
        kind?: string;
        sender?: string | null;
        text?: string | null;
        type?: string | null;
      }>;
      mode?: "fts" | "substring" | null;
      truncated?: boolean;
      window?: {
        since?: string | null;
        until?: string | null;
      };
    };
  };
  /**
   * GET /v1/contacts/{id}/notes — List a contact’s notes
   *
   * The key holder’s notes on a contact, newest first, each once. Needs the key’s read scope as well as contacts:read.
   */
  getContactsByIdNotes: {
    method: "GET";
    path: "/v1/contacts/{id}/notes";
    pathParams: {
      /** The contact record id. A channel id is accepted too; a merged-away id is followed on a read and refused on an add (record_merged, with details.current_id). */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      contact_id?: string;
      notes?: Array<{
        created_at?: string | null;
        id?: string | null;
        owner_profile_id?: string | null;
        text?: string;
      }>;
      truncated?: boolean;
    };
  };
  /**
   * GET /v1/deals/{id}/contacts — List a deal’s people and companies
   *
   * The parties linked to a deal, each with its role, plus every role the deal accepts. At most 200; truncated says when more exist. A contact or company the key cannot see reads { id: null, accessible: false }.
   */
  getDealsByIdContacts: {
    method: "GET";
    path: "/v1/deals/{id}/contacts";
    pathParams: {
      /** The deal id. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      parties?: Array<Shapes["Party"]>;
      roles?: Array<{
        key?: string;
        label?: string;
        source?: "deal_type" | "sales" | "workspace";
      }>;
      truncated?: boolean;
    };
  };
  /**
   * GET /v1/email/messages/{messageId}/files/{fileId} — Open an email attachment
   *
   * One attachment (or inline image) of one of your own Gmail messages: a page of its text (format=text, the default), or a short-lived signed link to the original (format=link). A file the antivirus scan found malicious is refused with file_infected.
   */
  getEmailMessagesByMessageIdFilesByFileId: {
    method: "GET";
    path: "/v1/email/messages/{messageId}/files/{fileId}";
    pathParams: {
      messageId: string;
      fileId: string;
    };
    query: {
      format?: "text" | "link";
      /** format=text: the page's token budget (default 5000). */
      max_tokens?: number;
      /** format=text: next_cursor from the previous page. */
      cursor?: string;
    };
    body: never;
    response: {
      attachment?: {
        file_id?: string;
        message_id?: string;
        mime_type?: string | null;
        name?: string | null;
        role?: string;
      };
      format?: "text" | "link";
      /** format=link: a signed link to the original file. */
      link?: {
        expires_at?: string;
        mime_type?: string | null;
        size?: number | null;
        /** Good until expires_at (about 5 minutes); fetch it without your key. */
        url?: string;
      };
      /** format=text: one page of the file's text, as GET /v1/files/{id}/text answers it. */
      text?: {
        chunks?: Array<{
          heading?: string | null;
          page?: number | null;
          position?: number;
          text?: string;
          tokens?: number;
        }>;
        file_id?: string;
        file_name?: string | null;
        kind?: string | null;
        mime_type?: string | null;
        next_cursor?: string | null;
        tokens_returned?: number;
        total_chunks?: number | null;
        total_tokens?: number | null;
        version?: number;
      };
    };
  };
  /**
   * GET /v1/email/threads — Search your email
   *
   * Your own synced Gmail threads. With q, the threads whose subject, sender or body best match, each with a snippet around the match; trash, spam, drafts and newsletter senders are left out. Without q, your newest threads.
   */
  getEmailThreads: {
    method: "GET";
    path: "/v1/email/threads";
    pathParams: Record<string, never>;
    query: {
      /** Search words. "quoted phrases" and -excluded words work. */
      q?: string;
      /** One email address: with q, the matched message's sender; without, any participant. */
      from?: string;
      /** Only unread threads. */
      unread_only?: boolean;
      /** Only threads with activity since: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      limit?: number;
    };
    body: never;
    response: {
      limited?: {
        reason?: string | null;
        since?: string | null;
        upgrade_url?: string | null;
      } | null;
      threads?: Array<{
        /** With q, the matched message's sender; else the thread's first participant. */
        from?: string | null;
        latest_message_at?: string | null;
        message_count?: number | null;
        /** With q, the words around the match; else the thread's latest snippet. */
        snippet?: string | null;
        subject?: string | null;
        /** Pass it to GET /v1/email/threads/{id}. */
        thread_id?: string;
        unread?: boolean | null;
      }>;
    };
  };
  /**
   * GET /v1/email/threads/{id} — Read an email thread
   *
   * One of your own Gmail threads, oldest message first, each message with its attachments. Pass a thread_id from GET /v1/email/threads.
   */
  getEmailThreadsById: {
    method: "GET";
    path: "/v1/email/threads/{id}";
    pathParams: {
      id: string;
    };
    query: {
      /** The oldest this many messages. */
      limit?: number;
    };
    body: never;
    response: {
      limited?: {
        reason?: string | null;
        since?: string | null;
        upgrade_url?: string | null;
      } | null;
      thread?: {
        message_count?: number;
        /** Oldest first. */
        messages?: Array<{
          /** Inline images first, then attachments. null when the files could not be read this time: not read, which is not "none" (read the thread again). */
          attachments?: Array<{
            /** Pass it with the message id to GET /v1/email/messages/{messageId}/files/{fileId}. */
            file_id?: string;
            mime_type?: string | null;
            name?: string | null;
            /** attachment, or inline (an image shown in the message body). */
            role?: string;
            /** Bytes, or null when never measured. */
            size?: number | null;
          }> | null;
          /** Plain text, cut at about 6 KB. */
          body_text?: string | null;
          from_email?: string | null;
          from_name?: string | null;
          message_id?: string;
          sent_at?: string | null;
          subject?: string | null;
          to?: Array<{
            email?: string;
          }>;
        }>;
        thread_id?: string;
      };
    };
  };
  /** GET /v1/files/{id}/text */
  getFilesByIdText: {
    method: "GET";
    path: "/v1/files/{id}/text";
    pathParams: {
      id: string;
    };
    query: {
      max_tokens?: number;
      cursor?: string;
    };
    body: never;
    response: {
      chunks?: Array<{
        heading?: string | null;
        page?: number | null;
        position?: number;
        text?: string;
        tokens?: number;
      }>;
      file_id?: string;
      file_name?: string | null;
      kind?: string | null;
      mime_type?: string | null;
      next_cursor?: string | null;
      tokens_returned?: number;
      total_chunks?: number | null;
      total_tokens?: number | null;
      version?: number;
    };
  };
  /** GET /v1/files/search */
  getFilesSearch: {
    method: "GET";
    path: "/v1/files/search";
    pathParams: Record<string, never>;
    query: {
      /** The search query. Leave it out and give contact_id to list the files in that chat, newest first; the list answers has_more and a next_cursor for the older files. */
      q?: string;
      contact_id?: string;
      channel?: string;
      /** Comma-separated file kinds, such as document,photo,voice. */
      kinds?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** A time bound: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
      limit?: number;
      /** A file list's next_cursor, for the older files. Not taken with q. */
      cursor?: string;
    };
    body: never;
    response: {
      has_more?: boolean;
      mode?: "hybrid" | "lexical" | "list";
      next_cursor?: string | null;
      results?: Array<{
        channel?: string | null;
        chat_contact_id?: string | null;
        contact_id?: string | null;
        download_path?: string | null;
        end_ms?: number | null;
        file_id?: string;
        file_name?: string | null;
        kind?: string | null;
        location?: string | null;
        message_id?: string | null;
        mime_type?: string | null;
        page?: number | null;
        score?: number;
        sent_at?: string | null;
        snippet?: string;
        source_type?: string | null;
        start_ms?: number | null;
        total_chunks?: number | null;
        total_tokens?: number | null;
      }>;
      window?: {
        since?: string | null;
        until?: string | null;
      };
    };
  };
  /** GET /v1/meetings */
  getMeetings: {
    method: "GET";
    path: "/v1/meetings";
    pathParams: Record<string, never>;
    query: {
      limit?: number;
      /** next_cursor from the previous page. It carries the first page's since and until. */
      cursor?: string;
      /** A time bound on the meeting's time: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** A time bound on the meeting's time: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
    };
    body: never;
    response: {
      has_more?: boolean;
      limited?: {
        reason?: string | null;
        since?: string | null;
        upgrade_url?: string | null;
      } | null;
      meetings?: Array<{
        archived?: boolean | null;
        duration_min?: number | null;
        ended_at?: string | null;
        has_transcript?: boolean | null;
        id?: string;
        /** The note recorded with this meeting (GET /v1/notes/:id); null when none. */
        note_id?: string | null;
        organizer?: string | null;
        participants?: Array<{
          company?: string | null;
          email?: string | null;
          name?: string | null;
        }>;
        /** The providers this meeting was assembled from. */
        sources?: Array<string>;
        started_at?: string | null;
        /** The meeting summary (markdown when summary_is_markdown); null when no source carries one. */
        summary?: string | null;
        summary_is_markdown?: boolean | null;
        title?: string | null;
      }>;
      next_cursor?: string | null;
    };
  };
  /** GET /v1/meetings/{id} */
  getMeetingsById: {
    method: "GET";
    path: "/v1/meetings/{id}";
    pathParams: {
      id: string;
    };
    query: {
      /** transcript: also one page of the transcript. */
      include?: "transcript";
      /** The first transcript line of the page: next_transcript_offset from the previous page. Only with include=transcript. */
      transcript_offset?: number;
      /** A passage_id from GET /v1/meetings/search: open the transcript at the page holding it. Only with include=transcript; not with transcript_offset. */
      around_passage?: string;
    };
    body: never;
    response: {
      meeting?: {
        archived?: boolean | null;
        duration_min?: number | null;
        ended_at?: string | null;
        has_transcript?: boolean | null;
        id?: string;
        next_transcript_offset?: number | null;
        /** The note recorded with this meeting (GET /v1/notes/:id); null when none. */
        note_id?: string | null;
        organizer?: string | null;
        participants?: Array<{
          company?: string | null;
          email?: string | null;
          name?: string | null;
        }>;
        /** Present only for a key that also holds read and the contacts read grant. */
        related_chats?: Array<{
          channel?: string | null;
          chat_id?: string | null;
          last_message_at?: string | null;
          title?: string | null;
        }>;
        /** The providers this meeting was assembled from. */
        sources?: Array<string>;
        started_at?: string | null;
        /** The meeting summary (markdown when summary_is_markdown); null when no source carries one. */
        summary?: string | null;
        summary_is_markdown?: boolean | null;
        title?: string | null;
        transcript?: Array<{
          lines?: Array<{
            speaker?: string | null;
            start_time?: string | null;
            text?: string | null;
          }>;
          source?: string | null;
          uploaded?: boolean | null;
        }>;
        transcript_total_lines?: number | null;
        transcript_truncated?: boolean | null;
      };
      transcript_around?: {
        kind?: string | null;
        line?: number | null;
        offset?: number | null;
        passage_id?: string | null;
      };
    };
  };
  /** GET /v1/meetings/search */
  getMeetingsSearch: {
    method: "GET";
    path: "/v1/meetings/search";
    pathParams: Record<string, never>;
    query: {
      /** The words to find in your meetings' transcripts, summaries, action items, titles and the notes you took in them. */
      q: string;
      /** A time bound on the meeting's time: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      since?: string;
      /** A time bound on the meeting's time: a date (2025-06-01, read as midnight UTC), an ISO-8601 timestamp (2025-06-01T09:00:00Z) or a relative window back from now (7d; also 30m, 24h, 2w). */
      until?: string;
      /** Comma-separated email addresses: meetings any of them attended (at most 20). */
      attendees?: string;
      /** Comma-separated meeting sources, such as pantheon_meet,read_ai (at most 10). */
      providers?: string;
      /** Comma-separated passage kinds to search: transcript, summary, action_items, title, note. */
      kinds?: string;
      limit?: number;
    };
    body: never;
    response: {
      meetings?: Array<{
        archived?: boolean | null;
        duration_min?: number | null;
        ended_at?: string | null;
        has_transcript?: boolean | null;
        id?: string;
        /** The note recorded with this meeting (GET /v1/notes/:id); null when none. */
        note_id?: string | null;
        organizer?: string | null;
        participants?: Array<{
          company?: string | null;
          email?: string | null;
          name?: string | null;
        }>;
        passages?: Array<{
          end_ms?: number | null;
          kind?: string | null;
          /** Pass as around_passage to GET /v1/meetings/:id to open the transcript there. */
          passage_id?: string;
          snippet?: string;
          speakers?: Array<string>;
          start_ms?: number | null;
        }>;
        score?: number;
        /** The providers this meeting was assembled from. */
        sources?: Array<string>;
        started_at?: string | null;
        /** The meeting summary (markdown when summary_is_markdown); null when no source carries one. */
        summary?: string | null;
        summary_is_markdown?: boolean | null;
        title?: string | null;
      }>;
      mode?: "hybrid" | "lexical";
    };
  };
  /**
   * GET /v1/messages/sends/{id} — Get the status of a sent message
   *
   * The status of one of your own sends, by the send.id POST /v1/messages/send answered. Only sends your phone or Mac makes (WhatsApp, iMessage) have a status: every other channel answers on the send itself, and its id is 404 send_not_found here, as is any id that is not one of your sends in this workspace.
   */
  getMessagesSendsById: {
    method: "GET";
    path: "/v1/messages/sends/{id}";
    pathParams: {
      /** send.id from POST /v1/messages/send. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      channel?: string;
      /** Which of your devices sends it: mobile or desktop; null when not known yet. */
      device?: string | null;
      send?: {
        /** Why it failed; null unless status is failed. New reasons can be added. */
        failure_reason?: string | null;
        id?: string;
        /** unconfirmed: the device could not say whether it went out. */
        status?: "sending" | "sent" | "failed" | "unconfirmed";
        updated_at?: string;
      };
    };
  };
  /** GET /v1/notes */
  getNotes: {
    method: "GET";
    path: "/v1/notes";
    pathParams: Record<string, never>;
    query: {
      /** Search words, matched against note titles and text (every word must match). A blank q is refused (no_query). */
      q?: string;
      /** A folder id from GET /v1/notes/folders: every note in that folder, whichever of its folders it is; notes in its subfolders are not included. none: only the notes in no folder. */
      folder_id?: string;
      limit?: number;
      /** next_cursor from the previous page. */
      cursor?: string;
    };
    body: never;
    response: {
      has_more?: boolean;
      limited?: {
        reason?: string | null;
        since?: string | null;
        upgrade_url?: string | null;
      } | null;
      next_cursor?: string | null;
      notes?: Array<{
        created_at?: string;
        /** The folders the note is in, first folder first. A folder that was deleted is left out. */
        folders?: Array<{
          id?: string;
          name?: string;
          /** The folder's full path, root first, e.g. "Clients / Acme". */
          path?: string;
        }>;
        icon?: string | null;
        id?: string;
        /** The first ~200 characters of the body as plain text. */
        snippet?: string;
        title?: string;
        /** When the note last changed. Opaque version stamp: compare it as text, never reformat it. */
        updated_at?: string;
      }>;
    };
  };
  /** GET /v1/notes/{id} */
  getNotesById: {
    method: "GET";
    path: "/v1/notes/{id}";
    pathParams: {
      id: string;
    };
    query: {
      /** transcript: also one page of the transcript recorded with this note. */
      include?: "transcript";
      /** The first transcript line of the page: next_transcript_offset from the previous page. Only with include=transcript. */
      transcript_offset?: number;
    };
    body: never;
    response: {
      next_transcript_offset?: number | null;
      note?: {
        attendees?: Array<{
          email?: string;
          name?: string;
        }>;
        created_at?: string;
        deleted?: boolean;
        /** The folders the note is in, first folder first. A folder that was deleted is left out. */
        folders?: Array<{
          id?: string;
          name?: string;
          /** The folder's full path, root first, e.g. "Clients / Acme". */
          path?: string;
        }>;
        icon?: string | null;
        id?: string;
        /** The AI meeting summary, markdown, or null. */
        summary?: string | null;
        /** The body, markdown. */
        text?: string;
        title?: string;
        /** When the note last changed. Opaque version stamp: compare it as text, never reformat it. */
        updated_at?: string;
      };
      transcript?: Array<{
        lines?: Array<{
          speaker?: string | null;
          start_time?: string | null;
          text?: string | null;
        }>;
        source?: string | null;
        uploaded?: boolean | null;
      }> | null;
      transcript_total_lines?: number | null;
      transcript_truncated?: boolean | null;
    };
  };
  /** GET /v1/notes/folders */
  getNotesFolders: {
    method: "GET";
    path: "/v1/notes/folders";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: never;
    response: {
      folders?: Array<{
        description?: string | null;
        icon?: string | null;
        id?: string;
        name?: string;
        /** The listed folder this one sits in; null at the top level, or when its parent is not listed (deleted). */
        parent_id?: string | null;
        /** The folder's full path, root first, e.g. "Clients / Acme". */
        path?: string;
        updated_at?: string;
      }>;
    };
  };
  /** GET /v1/r/{hash} */
  getRByHash: {
    method: "GET";
    path: "/v1/r/{hash}";
    pathParams: {
      hash: string;
    };
    query: {
      /** Which stored copy to sign: original (default), pdf (an Office file's PDF copy), or a thumb, preview or display image. A copy that is not stored answers the original. */
      variant?: "original" | "thumb" | "preview" | "display" | "pdf";
    };
    body: never;
    /** The redirect's Location: the client does not follow it. */
    response: string;
  };
  /**
   * GET /v1/records/{object} — List records
   *
   * One keyset page. Soft-deleted records are excluded unless deleted=only.
   */
  getRecordsByObject: {
    method: "GET";
    path: "/v1/records/{object}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: {
      limit?: number;
      /** next_cursor from the previous page. */
      cursor?: string;
      /** A sort key; prefix with - for descending (e.g. -updated_at). */
      sort?: string;
      /** Search text. */
      q?: string;
      /** JSON object of filterable field → value, { "in": [...] } or { "contains": [...] }. */
      filter?: string;
      deleted?: "exclude" | "only";
      /** Comma-separated field keys (1 to 32, from GET /v1/records/{object}/fields), e.g. first_name,last_name: only these keys come back in each record's values. id, the timestamps and channels always come back. An unknown key, or an empty list, is 400 invalid_fields. Leave it out to get every field. */
      fields?: string;
    };
    body: never;
    response: {
      data?: Array<Shapes["Record"]>;
      has_more?: boolean;
      next_cursor?: string | null;
    };
  };
  /**
   * GET /v1/records/{object}/bulk/{job_id} — Get a bulk change's progress
   *
   * state is queued, running, completed or failed; matched, updated and skipped (by reason) count the records. A failed change carries error, and the batches written before it stay written. Only your own change on this table is found.
   */
  getRecordsByObjectBulkByJobId: {
    method: "GET";
    path: "/v1/records/{object}/bulk/{job_id}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The job_id POST /v1/records/{object}/bulk returned. */
      job_id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      error?: {
        code?: string;
        message?: string;
      };
      job_id?: string;
      matched?: number | null;
      object?: string;
      skipped?: Array<{
        count?: number;
        reason?: string;
      }>;
      state?: "queued" | "running" | "completed" | "failed";
      updated?: number;
    };
  };
  /**
   * GET /v1/records/{object}/{id} — Get a record
   *
   * Soft-deleted records are returned with deleted_at set. A merged-away contact id resolves to the survivor (resolved_from).
   */
  getRecordsByObjectById: {
    method: "GET";
    path: "/v1/records/{object}/{id}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The record id. A contact also accepts the id of one of its channels, or a merged-away id. */
      id: string;
    };
    query: {
      /** Comma-separated field keys (1 to 32, from GET /v1/records/{object}/fields), e.g. first_name,last_name: only these keys come back in each record's values. id, the timestamps and channels always come back. An unknown key, or an empty list, is 400 invalid_fields. Leave it out to get every field. */
      fields?: string;
    };
    body: never;
    response: Shapes["GetRecordsByObjectByIdResponse"];
  };
  /**
   * GET /v1/records/{object}/{id}/backlinks — Get links into a record
   *
   * Incoming linked_record fields, each source named only as far as this key may see it.
   */
  getRecordsByObjectByIdBacklinks: {
    method: "GET";
    path: "/v1/records/{object}/{id}/backlinks";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The record id. A contact also accepts the id of one of its channels, or a merged-away id. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      backlinks?: Array<{
        count?: number;
        field?: {
          api_name?: string;
          id?: string;
          label?: string;
        };
        records?: Array<{
          accessible?: boolean | null;
          deleted?: boolean | null;
          id?: string | null;
          name?: string | null;
        }>;
        source?: {
          label?: string;
          object?: string;
        };
        truncated?: boolean;
      }>;
      deal_parties?: {
        count?: number;
        records?: Array<{
          id?: string;
          name?: string | null;
          party_id?: string;
          role?: string;
        }>;
        truncated?: boolean;
      };
    };
  };
  /**
   * GET /v1/records/{object}/fields — Describe a record table
   *
   * The table's fields (types, writability, filter operators), sort keys and bulk-upsert match keys.
   */
  getRecordsByObjectFields: {
    method: "GET";
    path: "/v1/records/{object}/fields";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      default_match_on?: Array<string>;
      default_sort?: {
        direction?: string;
        field?: string;
      };
      description?: string | null;
      fields?: Array<{
        access?: unknown;
        create_only?: boolean;
        deprecated?: boolean;
        description?: string;
        filter_ops?: Array<string>;
        key?: string;
        option_labels?: {
          [key: string]: string;
        };
        option_terminal?: {
          [key: string]: string;
        };
        options?: Array<unknown>;
        primary?: boolean;
        reference?: {
          multiple?: boolean;
          object?: string;
          target_type_id?: string;
        };
        required_on_create?: boolean;
        scope?: "team";
        sortable?: boolean;
        source?: string;
        type?: string;
        writable?: boolean;
      }>;
      id?: string;
      kind?: "custom" | "builtin";
      label?: {
        plural?: string;
        singular?: string;
      };
      match_keys?: Array<{
        key?: string;
        opt_in?: boolean;
      }>;
      object?: string;
      searchable?: boolean;
      soft_delete?: boolean;
      sort_keys?: Array<string>;
      sources?: {
        kinds?: Array<"sheet" | "csv" | "attio" | "hubspot" | "salesforce" | "api" | "mcp" | "app">;
      };
    };
  };
  /** GET /v1/usage */
  getUsage: {
    method: "GET";
    path: "/v1/usage";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: never;
    response: {
      credits?: {
        balance_cents: number | null;
      };
      included: {
        limit_cents: number;
        percent_used: number | null;
        remaining_cents: number | null;
        used_cents: number | null;
      };
      period: {
        resets_at: string;
        start: string;
      };
      state: "ok" | "near" | "spent" | null;
    };
  };
  /**
   * PATCH /v1/records/{object}/{id} — Update a record
   *
   * Overwrites the given fields; null clears a field where allowed. A deleted record is 409 record_deleted.
   */
  patchRecordsByObjectById: {
    method: "PATCH";
    path: "/v1/records/{object}/{id}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The record id. A contact also accepts the id of one of its channels, or a merged-away id. */
      id: string;
    };
    query: Record<string, never>;
    body: {
      /** Field key → value. Keys and types: GET /v1/records/{object}/fields. At most 262144 characters serialized. */
      values?: {
        [key: string]: unknown;
      };
    };
    response: Shapes["GetRecordsByObjectByIdResponse"];
  };
  /** POST /v1/ai/query */
  postAiQuery: {
    method: "POST";
    path: "/v1/ai/query";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: {
      model?: string;
      prompt: string;
    };
    response: {
      content?: string;
      model?: string;
      tool_calls?: Array<unknown>;
      usage?: {
        input_tokens?: number;
        output_tokens?: number;
      };
    };
  };
  /**
   * POST /v1/contacts/{id}/notes — Add a note to a contact
   *
   * Adds one note and returns it with its id. Notes are add-only. Send an Idempotency-Key so a retry never saves the note twice. At most 2000 characters. A note whose text would be changed by cleaning (for example anything between < and >) is refused with invalid_note, and details.would_store shows what would have been kept.
   */
  postContactsByIdNotes: {
    method: "POST";
    path: "/v1/contacts/{id}/notes";
    pathParams: {
      /** The contact record id. A channel id is accepted too; a merged-away id is followed on a read and refused on an add (record_merged, with details.current_id). */
      id: string;
    };
    query: Record<string, never>;
    body: {
      /** The note, 1 to 2000 characters. */
      text?: unknown;
    };
    response: {
      contact_id?: string;
      note?: {
        created_at?: string | null;
        id?: string | null;
        owner_profile_id?: string | null;
        text?: string;
      };
    };
  };
  /**
   * POST /v1/deals/{id}/contacts — Link a person or company to a deal
   *
   * Links the party with a role, or changes the role of one already on the deal (outcome: linked, role_updated or unchanged). A person already on the deal through another channel of the key’s contact record for them is the same party. label is stored when the party is first linked and is not changed afterwards.
   */
  postDealsByIdContacts: {
    method: "POST";
    path: "/v1/deals/{id}/contacts";
    pathParams: {
      /** The deal id. */
      id: string;
    };
    query: Record<string, never>;
    body: {
      /** A company id in the deal’s workspace. On its own. */
      company_id?: unknown;
      /** A contact record id, a channel id, or a merged-away id. With or without label; never with company_id. */
      contact_id?: unknown;
      /** A free-text name: on its own, a person with no contact record yet; with contact_id, the name teammates who cannot see the contact read. */
      label?: unknown;
      /** A role key the deal accepts (GET …/contacts lists them in roles[]). */
      role?: unknown;
    };
    response: {
      outcome?: "linked" | "role_updated" | "unchanged";
      party?: Shapes["Party"];
    };
  };
  /**
   * POST /v1/email/send — Send an email from the workspace domain
   *
   * Sends one email from the workspace's own sending domain: as you, as your agent address (agent), or as a shared address an admin gave you (from). Needs a key with sending turned on (its send switch). Each real send is an automated send: it costs 10¢, from the workspace usage pool while the plan's included sends for the month last, then from the workspace's bought credits only, up to the workspace's monthly ceiling; a dry run does neither. The email is queued: 202 with job_id.
   */
  postEmailSend: {
    method: "POST";
    path: "/v1/email/send";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: {
      /** Optional agent tag, such as research: sends as your agent address (you+research@). */
      agent?: unknown;
      /** Required. Plain text, 1 to 20000 characters. Line breaks are kept. */
      body?: unknown;
      /** true checks who it would go out as and whether you may send, WITHOUT sending or charging the send. */
      dry_run?: unknown;
      /** Optional. Your own address, or a shared address on the workspace's domain (support@) you were given. Absent sends as you. */
      from?: unknown;
      /** Optional, at most 255 characters. Reuse it when retrying the same email; the Idempotency-Key header works too. */
      idempotency_key?: unknown;
      /** Required. 1 to 200 characters. */
      subject?: unknown;
      /** Required. The one address to send to (at most 320 characters). */
      to?: unknown;
    };
    response: {
      /** The address it goes out as. */
      from?: string | null;
      /** The queued send. */
      job_id?: string | null;
      /** true when this same email was already queued in the same ten-minute window: nothing new was queued (job_id is null) and it is not charged again. Absent otherwise. */
      repeat?: boolean;
      /** true: the email is queued. */
      sent?: boolean;
      subject?: string | null;
      to?: string | null;
      /** true on a dry run: you may send this, and nothing was sent. */
      would_send?: boolean;
    };
  };
  /**
   * POST /v1/messages/send — Send a message
   *
   * Sends one message (text, files, or both) to one of your own contacts or chats (a direct chat or a group), from your own linked account on the channel that chat is on. Pantheon shows it as sent by an agent. Needs a key with sending turned on (its send switch). Each real send is one automated send, however many files it carries: it costs 10¢, from the workspace usage pool while the plan's included sends for the month last, then from the workspace's bought credits only, up to the workspace's monthly ceiling; a dry run does neither. 200 when the channel accepted it; 202 with send.status sending when your phone or Mac sends it (WhatsApp, iMessage); 422 partial_dispatch when files stopped after some of it went out (counted as one send).
   */
  postMessagesSend: {
    method: "POST";
    path: "/v1/messages/send";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: {
      /** Optional. 1 to 8 files, as objects: [{ "id": "…" }], each once. id is the file id POST /v1/uploads/{id}/finish answered: only a file you uploaded with a developer key in this workspace can be sent. Every file is checked before anything goes out. */
      attachments?: unknown;
      /** Required. The chat to send to: a contact_id from GET /v1/chats or GET /v1/chats/search, or a contact record's id, when that chat is on one channel; or one channel's id from a contact record. */
      contact_id?: unknown;
      /** true checks who it goes to, on which channel, and whether you may send, WITHOUT sending or charging the send. */
      dry_run?: unknown;
      /** Optional, at most 255 characters. Reuse it when retrying the same message; the Idempotency-Key header works too. */
      idempotency_key?: unknown;
      /** Required, unless attachments are sent, when it is their caption. 1 to 4096 UTF-16 code units (JavaScript's text.length: most characters count 1, most emoji 2 or more), sent as written. */
      text?: unknown;
    };
    response: {
      /** The files it carries, in order. Absent when it carries none. */
      attachments?: Array<{
        /** The file id. */
        id?: string;
        mime_type?: string | null;
        name?: string | null;
        /** Bytes. */
        size?: number | null;
      }>;
      /** The channel it goes out on, such as telegram. New channels can be added. */
      channel?: string | null;
      /** Dry run only, when would_send is false: what a real send would answer. */
      refusal?: {
        code?: string;
        details?: {
          [key: string]: unknown;
        };
        message?: string;
      };
      /** The send. Absent on a dry run. */
      send?: {
        /** The send's id. Read its status with GET /v1/messages/sends/{id} when status is sending. */
        id?: string | null;
        /** sent: the channel accepted it, and there is no later status to read. sending: your phone or Mac is sending it (WhatsApp, iMessage); read the status by id. */
        status?: "sent" | "sending";
      };
      to?: {
        /** The contact_id you sent. */
        id?: string;
        /** The chat's name; null when it has none. */
        name?: string | null;
        /** The chat's type, as GET /v1/chats shows it; null when unknown. */
        type?: "private" | "saved" | "group" | "supergroup" | "channel" | "broadcast" | "community" | null;
      };
      /** Dry run only. Whether this would be sent; nothing was. */
      would_send?: boolean;
    };
  };
  /**
   * POST /v1/records/{object} — Create a record
   *
   * 201 when created; 200 with created=false when a contact with this identity already exists.
   */
  postRecordsByObject: {
    method: "POST";
    path: "/v1/records/{object}";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: {
      /** Field key → value. Keys and types: GET /v1/records/{object}/fields. At most 262144 characters serialized. */
      values?: {
        [key: string]: unknown;
      };
    };
    response: {
      created?: boolean;
      record?: Shapes["Record"];
    };
  };
  /**
   * POST /v1/records/{object}/bulk — Update or delete every record matching a filter
   *
   * Applies one change, set (fields) or action soft_delete, to every record of contacts, companies or deals the filter matches, inside what the key may reach. A dry run (the default) returns matched and up to 10 sample ids and writes nothing. With dry_run false it queues one job and returns its job_id; read progress with GET …/bulk/{job_id}. The filter is matched again when the job runs, at most 20000 records (more is 400 too_many_matches), written in batches of 500 through the same checks as a single PATCH or DELETE: a record one of those would refuse is skipped with its code. One bulk change per table runs at a time (409 bulk_in_progress). Needs write on the table, and the key's delete scope for soft_delete. Costs a list call, plus one record write per batch of 500 a queued change matched.
   */
  postRecordsByObjectBulk: {
    method: "POST";
    path: "/v1/records/{object}/bulk";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: {
      /** soft_delete: delete every matched record (restorable with POST …/{id}/restore). Needs the key's `delete` scope. */
      action?: "soft_delete";
      /** true (the default): return the match count and a sample of ids, write nothing. false: queue the change (requires an Idempotency-Key header). */
      dry_run?: boolean;
      /** Which records to change: the filter GET /v1/records/{object} takes, as a JSON object (required, not empty). Only live records match. */
      filter?: {
        [key: string]: unknown;
      };
      /** Field key → value to write on every matched record, as PATCH /v1/records/{object}/{id} takes it. At most 262144 characters serialized. Give set or action, not both. */
      set?: {
        [key: string]: unknown;
      };
    };
    response: {
      dry_run?: boolean;
      job_id?: string | null;
      matched?: number;
      object?: string;
      sample?: Array<string>;
      state?: string;
    };
  };
  /**
   * POST /v1/records/{object}/bulk-upsert — Bulk upsert records
   *
   * Up to 500 rows. Requires an Idempotency-Key header. A matched row is skipped unless on_match=fill_empty, which fills empty fields and never overwrites.
   */
  postRecordsByObjectBulkUpsert: {
    method: "POST";
    path: "/v1/records/{object}/bulk-upsert";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: Shapes["PostRecordsByObjectBulkUpsertBody"];
    response: Shapes["PostRecordsByObjectBulkUpsertPreviewResponse"];
  };
  /**
   * POST /v1/records/{object}/bulk-upsert/preview — Preview a bulk upsert (dry run)
   *
   * The exact plan POST …/bulk-upsert would execute; writes nothing. Needs only read access.
   */
  postRecordsByObjectBulkUpsertPreview: {
    method: "POST";
    path: "/v1/records/{object}/bulk-upsert/preview";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: Shapes["PostRecordsByObjectBulkUpsertBody"];
    response: Shapes["PostRecordsByObjectBulkUpsertPreviewResponse"];
  };
  /** POST /v1/records/{object}/bulk-upsert/stage — Stage an import for Actions review */
  postRecordsByObjectBulkUpsertStage: {
    method: "POST";
    path: "/v1/records/{object}/bulk-upsert/stage";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
    };
    query: Record<string, never>;
    body: {
      /** Optional UUID import run id */
      batch_id?: unknown;
      /** Array of the table's match keys, in precedence order (default: the table's own). */
      match_on?: unknown;
      /** upsert (default) | create_only | update_only */
      mode?: unknown;
      /** Array of 1 to 500 rows { id?, values, source? } — values as in POST /v1/records/{object}; a deal or company source is { kind, external_id, account?, ref? }, where account (the Attio workspace, HubSpot portal or Salesforce org the id lives in) is required for attio, hubspot and salesforce and refused for the other kinds. */
      records?: unknown;
      /** Source kind, identity and optional label */
      source?: unknown;
    };
    response: {
      batch?: {
        id?: string;
        status?: string;
        summary?: {
          [key: string]: number;
        };
      } | null;
      results?: Array<{
        candidates?: Array<string>;
        conflicts?: Array<{
          current?: unknown;
          field?: string;
          incoming?: unknown;
        }>;
        error?: {
          code?: string;
          details?: unknown;
          message?: string;
        };
        filled?: Array<string>;
        id?: string;
        index?: number;
        matched_by?: string;
        of_index?: number;
        reason?: string;
        review_item_id?: number;
        status?: string;
        warnings?: Array<{
          code?: string;
          message?: string;
        }>;
      }>;
      summary?: {
        [key: string]: number;
      };
    };
  };
  /** POST /v1/records/{object}/{id}/restore — Restore a soft-deleted record */
  postRecordsByObjectByIdRestore: {
    method: "POST";
    path: "/v1/records/{object}/{id}/restore";
    pathParams: {
      /** The record table: contacts, companies or deals (or a custom table). */
      object: string;
      /** The record id. A contact also accepts the id of one of its channels, or a merged-away id. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      already_live?: boolean;
      record?: Shapes["Record"];
    };
  };
  /**
   * POST /v1/uploads — Start a file upload
   *
   * Answers a one-time link. PUT the raw bytes to put_url with the file's Content-Type before expires_at (two hours), then finish the upload. Needs a key with sending turned on (its send switch). The file is the key holder's alone.
   */
  postUploads: {
    method: "POST";
    path: "/v1/uploads";
    pathParams: Record<string, never>;
    query: Record<string, never>;
    body: {
      /** Required. The file's MIME type, such as application/pdf. The bytes must be that type. */
      content_type?: unknown;
      /** Required. The file's name, at most 255 characters. */
      filename?: unknown;
      /** Required. The file's exact size in bytes, at most 52428800. */
      size?: unknown;
    };
    response: {
      upload?: {
        /** When put_url stops working. */
        expires_at?: string;
        /** Pass it to POST /v1/uploads/{id}/finish. */
        id?: string;
        max_bytes?: number;
        /** PUT the raw bytes here, once, with the file's Content-Type. Needs no Authorization header; anyone holding the link can use it. */
        put_url?: string;
      };
    };
  };
  /**
   * POST /v1/uploads/{id}/finish — Finish a file upload
   *
   * Checks the bytes sent to put_url (size, type and antivirus), stores them and answers the file. Send it again to get the same file. Nothing is extracted or transcribed from an upload.
   */
  postUploadsByIdFinish: {
    method: "POST";
    path: "/v1/uploads/{id}/finish";
    pathParams: {
      /** The upload id POST /v1/uploads answered. */
      id: string;
    };
    query: Record<string, never>;
    body: never;
    response: {
      file?: {
        /** The file id. */
        id?: string;
        mime_type?: string | null;
        name?: string | null;
        /** Bytes. */
        size?: number | null;
      };
    };
  };
}

export type OperationName = keyof Operations;
