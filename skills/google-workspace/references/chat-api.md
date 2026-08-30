# Google Chat API Reference

Use this reference for incoming webhooks and HTTP endpoint Chat apps. Treat
webhook URLs and OAuth tokens as secrets.

## Choose the Integration Type

| Type | Use for | Authentication |
| --- | --- | --- |
| Incoming webhook | One-way notifications to one configured space | Secret webhook URL |
| HTTP endpoint Chat app | Messages, card clicks, dialogs, and lifecycle events | Verify every Google-signed bearer JWT |
| Chat REST API | Spaces, memberships, messages, and reactions | OAuth token with operation-specific scopes |

## Common Scopes

Request only the scopes required by the operations being implemented:

| Scope | Access |
| --- | --- |
| `chat.bot` | Chat app access |
| `chat.spaces.readonly` | Read spaces |
| `chat.spaces` | Manage spaces |
| `chat.memberships.readonly` | Read memberships |
| `chat.memberships` | Manage memberships |
| `chat.messages.readonly` | Read messages |
| `chat.messages` | Manage messages |
| `chat.messages.reactions` | Manage reactions |

Confirm each method's supported authentication mode in the current REST
reference; user and app authentication are not interchangeable for every
method.

## Incoming Webhook

```typescript
async function sendNotification(webhookUrl: string, message: string) {
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: message,
      cardsV2: [{
        cardId: `notification-${Date.now()}`,
        card: {
          header: { title: 'Alert' },
          sections: [{
            widgets: [{ textParagraph: { text: message } }],
          }],
        },
      }],
    }),
  })

  if (!response.ok) {
    throw new Error(`Chat webhook failed with status ${response.status}`)
  }
}
```

Never log the webhook URL. Rotate it if it is disclosed.

## Verify Chat App Requests

Google Chat signs requests to an HTTP endpoint. Verify the JWT signature,
issuer, audience, and expiry before parsing or acting on the event. The default
audience is the numeric Google Cloud project number; if the Chat app is
configured with an endpoint URL audience, verify that exact URL instead.

```typescript
import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
} from 'jose'

const CHAT_ISSUER = 'chat@system.gserviceaccount.com'
const CHAT_JWKS = createRemoteJWKSet(new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/' +
  'chat@system.gserviceaccount.com'
))

async function verifyGoogleChatRequest(
  request: Request,
  audience: string
): Promise<boolean> {
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return false
  }

  try {
    await jwtVerify(authorization.slice('Bearer '.length), CHAT_JWKS, {
      issuer: CHAT_ISSUER,
      audience,
    })
    return true
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return false
    }
    throw error
  }
}
```

Do not rely on decoding without signature verification, and do not use a
token-info endpoint as a substitute for local verification.

## Interaction Event Handler

```typescript
interface Env {
  GOOGLE_CHAT_AUDIENCE: string
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!await verifyGoogleChatRequest(
      request,
      env.GOOGLE_CHAT_AUDIENCE
    )) {
      return new Response('Unauthorized', { status: 401 })
    }

    const event: unknown = await request.json()
    if (!isEvent(event)) {
      return Response.json({ text: 'Invalid event' }, { status: 400 })
    }

    switch (event.type) {
      case 'ADDED_TO_SPACE':
        return Response.json({ text: 'Thanks for adding me!' })
      case 'MESSAGE':
        return handleMessage(event)
      case 'CARD_CLICKED':
        return handleCardClick(event)
      case 'REMOVED_FROM_SPACE':
        return new Response('OK')
      default:
        return Response.json({ text: 'Unsupported event' }, { status: 400 })
    }
  },
}

function isEvent(value: unknown): value is Record<string, unknown> & {
  type: string
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof value.type === 'string'
  )
}
```

Keep the handler fast. Offload slow work when the hosting platform and Chat
event contract require a prompt response.

## Cards v2

```typescript
const card = {
  cardsV2: [{
    cardId: 'approval-request',
    card: {
      header: {
        title: 'Approval required',
        subtitle: 'Review the request',
      },
      sections: [{
        header: 'Details',
        widgets: [
          { textParagraph: { text: '<b>Owner:</b> Alex' } },
          {
            buttonList: {
              buttons: [{
                text: 'Approve',
                onClick: {
                  action: { function: 'approve' },
                },
              }],
            },
          },
        ],
      }],
    },
  }],
}
```

Common widgets include `textParagraph`, `buttonList`, `textInput`,
`selectionInput`, `dateTimePicker`, `divider`, `image`, and `decoratedText`.
Card text supports a documented subset of HTML; do not assume arbitrary
Markdown renders in card widgets. Check current payload and widget limits in the
Cards v2 reference.

## REST API Patterns

Use the shared bearer header and check every response:

```typescript
async function chatApi<T>(
  accessToken: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${accessToken}`)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(
    `https://chat.googleapis.com/v1/${path}`,
    {
      ...init,
      headers,
    }
  )

  if (!response.ok) {
    throw new Error(`Chat API failed with status ${response.status}`)
  }
  return response.json()
}
```

### Spaces

```typescript
const spaces = await chatApi<{ spaces?: unknown[]; nextPageToken?: string }>(
  accessToken,
  'spaces?pageSize=100'
)

const created = await chatApi(
  accessToken,
  'spaces',
  {
    method: 'POST',
    body: JSON.stringify({
      spaceType: 'SPACE',
      displayName: 'Project room',
      spaceDetails: { description: 'Created via API' },
    }),
  }
)
```

Follow `nextPageToken` when listing resources. Search syntax and supported
space types can vary by method and authentication mode; use the REST method
reference for the exact request.

### Memberships

```typescript
const membership = await chatApi(
  accessToken,
  `${spaceName}/members`,
  {
    method: 'POST',
    body: JSON.stringify({
      member: { name: `users/${userEmail}`, type: 'HUMAN' },
      role: 'ROLE_MEMBER',
    }),
  }
)
```

### Reactions

```typescript
const reaction = await chatApi(
  accessToken,
  `${messageName}/reactions`,
  {
    method: 'POST',
    body: JSON.stringify({ emoji: { unicode: '👍' } }),
  }
)
```

## Dialogs and Validation

Open a dialog from an interaction:

```typescript
function openDialog() {
  return {
    actionResponse: {
      type: 'DIALOG',
      dialogAction: {
        dialog: {
          body: {
            sections: [{
              header: 'Confirm action',
              widgets: [{
                textParagraph: { text: 'Are you sure?' },
              }],
            }],
          },
        },
      },
    },
  }
}
```

Return a user-visible validation error:

```typescript
return Response.json({
  actionResponse: {
    type: 'DIALOG',
    dialogAction: {
      actionStatus: {
        statusCode: 'INVALID_ARGUMENT',
        userFacingMessage: 'Email is required',
      },
    },
  },
})
```

## Quotas and Errors

- Check current quotas for each operation instead of copying fixed numbers.
- Honor `Retry-After` and use bounded exponential backoff with jitter for `429`
  and transient `5xx` responses.
- Treat `401` as missing/invalid credentials or failed request verification.
- Treat `403` as a scope, authentication-mode, policy, or permission problem.
- Validate card field names and nesting on `400`.
- Follow pagination tokens until absent.

## Official Documentation

- [Google Chat API](https://developers.google.com/workspace/chat)
- [Verify requests from Google Chat](https://developers.google.com/workspace/chat/verify-requests-from-chat)
- [Cards v2 REST reference](https://developers.google.com/workspace/chat/api/reference/rest/v1/cards)
- [Incoming webhooks](https://developers.google.com/workspace/chat/quickstart/webhooks)
