// Generated from the Pantheon API's OpenAPI spec. Do not edit.

/** Pantheon as an OAuth server: who signs people in, which API the tokens are for, and what an app can ask for. */
export const PANTHEON_OAUTH = {
  issuer: "https://auth.pantheon.run",
  resource: "https://api.pantheon.run/v1",
  scopes: ["deals:read", "deals:write", "contacts:read", "contacts:write", "read", "send"],
} as const;
