---
name: google-workspace
description: Use when building or troubleshooting Google Workspace API integrations that need user OAuth in a Cloudflare Worker or Google Chat webhooks, events, cards, spaces, memberships, or reactions.
---

# Google Workspace APIs

This skill routes to the Google Workspace implementations that are present in
this repository. It does not claim local coverage for every Workspace API.

## Supported Content

| Need | Load |
| --- | --- |
| User OAuth 2.0 in a Cloudflare Worker, token refresh, KV token storage | [templates/oauth-worker.ts](templates/oauth-worker.ts) |
| Google Chat webhooks, event handlers, Cards v2, spaces, memberships, reactions, request verification | [references/chat-api.md](references/chat-api.md) |

For Gmail, Calendar, Drive, Sheets, Docs, Meet, Forms, Tasks, Admin SDK, or
People API details not demonstrated by the OAuth template, use the relevant
[official Google Workspace documentation](https://developers.google.com/workspace)
rather than inventing a local reference.

## Authentication Routing

Choose the credential model before writing API code:

1. **User OAuth 2.0** - Use when acting on a user's data and consent is
   appropriate. Start from the OAuth Worker template.
2. **Service account** - Use only where the target API and operation support
   application credentials. Domain-wide delegation also requires explicit
   administrator authorization.
3. **Google Chat incoming webhook** - Use for one-way notifications to a
   configured space. The webhook URL is a secret.
4. **Google Chat app event endpoint** - Verify every Google-signed bearer token
   before processing the event. Load the Chat reference.

Do not substitute a service account for user consent merely because it is
easier to automate. Support varies by API and operation.

## OAuth Worker Workflow

The [OAuth Worker template](templates/oauth-worker.ts) includes:

- authorization and callback routes with one-time `state` validation
- authorization-code exchange with explicit response checks
- secure refresh-token storage in Cloudflare KV
- an opaque, HTTP-only session cookie mapped to the authenticated Google user
- access-token refresh before expiry
- a sample authenticated Gmail labels request

Before adapting it:

1. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `BASE_URL` as Worker
   secrets or variables; never commit client secrets.
2. Bind a KV namespace as `TOKENS`.
3. Replace `SCOPES` with the minimum scopes required by the selected API.
4. Replace the example API route and preserve its upstream status handling.
5. Add application authorization around `/auth` and the callback if the Worker
   is not intended for public use.

The template is a starting point, not a complete user-management system.

## Shared API Rules

- Send OAuth access tokens as `Authorization: Bearer <token>`.
- Request the minimum scopes and re-run consent after scopes change.
- Check `response.ok` before consuming success-shaped JSON.
- Follow each API's current quota page and `Retry-After` guidance. Retry only
  transient failures such as `429` and selected `5xx` responses, with bounded
  exponential backoff and jitter.
- Handle pagination until the response omits its next-page token.
- Store client secrets, refresh tokens, service-account keys, Chat webhook URLs,
  and API tokens in a secrets manager.
- Do not assume a generic batch endpoint. Use batching only when the target
  API's current documentation defines an endpoint and request format.

## Common OAuth Failures

| Symptom | Check |
| --- | --- |
| `invalid_grant` during refresh | Refresh token revocation/expiry, redirect URI, client credentials, and clock skew |
| No refresh token returned | `access_type=offline`, consent behavior, and whether a prior grant already exists |
| `access_denied` | Consent-screen test users, organization policy, and requested scopes |
| `403 insufficientPermissions` | Granted scopes, API enablement, and resource-level permissions |
| `429` or quota error | API-specific quota, retry headers, and request volume |

Surface the upstream error status and body without logging credentials or
tokens.

## Google Chat Routing

Load [references/chat-api.md](references/chat-api.md) when the task involves:

- incoming webhooks
- Chat app interaction events
- Cards v2 or dialogs
- spaces, memberships, messages, or reactions
- verifying requests from Google Chat

Use the official Chat API reference for operations not covered locally.

## Roadmap

Local topic guides for Gmail, Calendar, Drive, Sheets, Docs, Meet, Forms, Tasks,
Admin SDK, and People are not implemented. This list intentionally contains no
links until those files exist.

## Official Documentation

- [Google Workspace APIs](https://developers.google.com/workspace)
- [OAuth 2.0](https://developers.google.com/identity/protocols/oauth2)
- [Service accounts](https://cloud.google.com/iam/docs/service-accounts)
- [Google Chat API](https://developers.google.com/workspace/chat)
- [Verify requests from Google Chat](https://developers.google.com/workspace/chat/verify-requests-from-chat)
