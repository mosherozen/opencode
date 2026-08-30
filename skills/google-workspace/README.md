# Google Workspace Skill

## Current Implemented Scope

This directory currently provides two implemented resources:

1. [OAuth Worker template](templates/oauth-worker.ts) - A Cloudflare Worker
   starting point for user OAuth 2.0, one-time state validation, refresh-token
   storage in KV, session cookies, and token refresh.
2. [Google Chat API reference](references/chat-api.md) - Guidance for incoming
   webhooks, Chat app events, Cards v2, request verification, spaces,
   memberships, and reactions.

The routing instructions and shared safety rules are in
[SKILL.md](SKILL.md).

## When It Applies

Use this skill for:

- Google Workspace user OAuth in a Cloudflare Worker
- OAuth callback, refresh-token, or scope troubleshooting
- Google Chat webhooks and HTTP endpoint apps
- Google Chat Cards v2 and interaction events
- Google Chat REST operations covered by the local reference

The local examples are starting points. Adapt scopes, application
authorization, storage, error handling, and deployment settings to the target
system.

## Roadmap

Dedicated local guides are not yet implemented for:

- Gmail
- Calendar
- Drive
- Sheets
- Docs
- Meet
- Forms
- Tasks
- Admin SDK
- People API

Until those guides exist, use the relevant
[official Google Workspace documentation](https://developers.google.com/workspace).
The OAuth template contains one Gmail labels request only as an authentication
example; it is not a Gmail API guide.

## Dependencies

- The OAuth template targets Cloudflare Workers and requires a KV binding.
- The Chat request-verification example uses `jose`.
- API enablement, credentials, scopes, and administrator approval depend on the
  integration being built.
