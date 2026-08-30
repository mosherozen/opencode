/**
 * Google Workspace OAuth Worker template.
 *
 * Handles user OAuth 2.0, stores refresh tokens in Cloudflare KV, and maps an
 * opaque HTTP-only session cookie to the authenticated Google user.
 */

interface Env {
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  BASE_URL: string
  TOKENS: KVNamespace
}

interface TokenResponse {
  access_token: string
  refresh_token?: string
  expires_in: number
}

interface StoredTokens {
  access_token: string
  refresh_token: string
  expires_at: number
}

interface GoogleUser {
  id: string
  email: string
}

type AccessTokenResult =
  | { ok: true; accessToken: string }
  | { ok: false; status: number; message: string }

const OAUTH_STATE_TTL_SECONDS = 10 * 60
const SESSION_TTL_SECONDS = 24 * 60 * 60
const SESSION_COOKIE = 'workspace_session'
const OAUTH_STATE_COOKIE = 'workspace_oauth_state'

// Replace these with the minimum scopes needed by your integration.
const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/gmail.readonly',
]

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    switch (url.pathname) {
      case '/auth':
        return handleAuth(env)
      case '/callback':
        return handleCallback(request, env)
      case '/api/example':
        return handleApiCall(request, env)
      default:
        return new Response('Not found', { status: 404 })
    }
  },
}

async function handleAuth(env: Env): Promise<Response> {
  const state = crypto.randomUUID()
  await env.TOKENS.put(`oauth-state:${state}`, 'pending', {
    expirationTtl: OAUTH_STATE_TTL_SECONDS,
  })

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID)
  authUrl.searchParams.set('redirect_uri', `${env.BASE_URL}/callback`)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', SCOPES.join(' '))
  authUrl.searchParams.set('access_type', 'offline')
  authUrl.searchParams.set('prompt', 'consent')
  authUrl.searchParams.set('state', state)

  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl.toString(),
      'Set-Cookie': [
        `${OAUTH_STATE_COOKIE}=${state}`,
        'HttpOnly',
        'Secure',
        'SameSite=Lax',
        'Path=/callback',
        `Max-Age=${OAUTH_STATE_TTL_SECONDS}`,
      ].join('; '),
    },
  })
}

async function handleCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const oauthError = url.searchParams.get('error')
  const stateCookie = readCookie(
    request.headers.get('Cookie'),
    OAUTH_STATE_COOKIE,
  )

  if (oauthError) {
    return new Response(`OAuth authorization failed: ${oauthError}`, {
      status: 400,
    })
  }

  if (!code || !state || state !== stateCookie) {
    return new Response('Missing OAuth code or state', { status: 400 })
  }

  const pendingState = await env.TOKENS.get(`oauth-state:${state}`)
  if (!pendingState) {
    return new Response('Invalid or expired OAuth state', { status: 400 })
  }
  await env.TOKENS.delete(`oauth-state:${state}`)

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${env.BASE_URL}/callback`,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenResponse.ok) {
    return upstreamError('Token exchange failed', tokenResponse)
  }

  const tokenPayload: unknown = await tokenResponse.json()
  if (!isTokenResponse(tokenPayload) || !tokenPayload.refresh_token) {
    return new Response(
      'Token response did not include a refresh token; revoke the prior grant and consent again',
      { status: 400 },
    )
  }

  const userResponse = await fetch(
    'https://www.googleapis.com/oauth2/v2/userinfo',
    {
      headers: {
        Authorization: `Bearer ${tokenPayload.access_token}`,
      },
    },
  )

  if (!userResponse.ok) {
    return upstreamError('User lookup failed', userResponse)
  }

  const userPayload: unknown = await userResponse.json()
  if (!isGoogleUser(userPayload)) {
    return new Response('Google returned an invalid user profile', {
      status: 502,
    })
  }

  const storedTokens: StoredTokens = {
    access_token: tokenPayload.access_token,
    refresh_token: tokenPayload.refresh_token,
    expires_at: Date.now() + tokenPayload.expires_in * 1000,
  }
  await env.TOKENS.put(
    `user:${userPayload.id}`,
    JSON.stringify(storedTokens),
  )

  const sessionId = crypto.randomUUID()
  await env.TOKENS.put(`session:${sessionId}`, userPayload.id, {
    expirationTtl: SESSION_TTL_SECONDS,
  })

  const headers = new Headers({ 'Content-Type': 'application/json' })
  headers.append('Set-Cookie', [
    `${SESSION_COOKIE}=${sessionId}`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ].join('; '))
  headers.append('Set-Cookie', [
    `${OAUTH_STATE_COOKIE}=`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Path=/callback',
    'Max-Age=0',
  ].join('; '))

  return new Response(
    JSON.stringify({ authenticated: true, email: userPayload.email }),
    { status: 200, headers },
  )
}

async function handleApiCall(request: Request, env: Env): Promise<Response> {
  const userId = await getSessionUser(request, env)
  if (!userId) {
    return new Response('Authentication required', { status: 401 })
  }

  const tokenResult = await getValidToken(userId, env)
  if (!tokenResult.ok) {
    return new Response(tokenResult.message, { status: tokenResult.status })
  }

  const response = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/labels',
    {
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
      },
    },
  )

  return new Response(await response.text(), {
    status: response.status,
    headers: {
      'Content-Type':
        response.headers.get('Content-Type') ?? 'application/json',
    },
  })
}

async function getSessionUser(
  request: Request,
  env: Env,
): Promise<string | null> {
  const sessionId = readCookie(request.headers.get('Cookie'), SESSION_COOKIE)
  if (!sessionId) {
    return null
  }
  return env.TOKENS.get(`session:${sessionId}`)
}

async function getValidToken(
  userId: string,
  env: Env,
): Promise<AccessTokenResult> {
  const stored = await env.TOKENS.get(`user:${userId}`)
  if (!stored) {
    return {
      ok: false,
      status: 401,
      message: 'No OAuth tokens found; authenticate again',
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(stored)
  } catch {
    return {
      ok: false,
      status: 500,
      message: 'Stored OAuth tokens are corrupted',
    }
  }

  if (!isStoredTokens(parsed)) {
    return {
      ok: false,
      status: 500,
      message: 'Stored OAuth tokens have an invalid shape',
    }
  }

  if (Date.now() <= parsed.expires_at - 5 * 60 * 1000) {
    return { ok: true, accessToken: parsed.access_token }
  }

  const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: parsed.refresh_token,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      grant_type: 'refresh_token',
    }),
  })

  if (!refreshResponse.ok) {
    return {
      ok: false,
      status: refreshResponse.status === 400 ? 401 : 502,
      message: 'Token refresh failed; authenticate again',
    }
  }

  const refreshPayload: unknown = await refreshResponse.json()
  if (!isTokenResponse(refreshPayload)) {
    return {
      ok: false,
      status: 502,
      message: 'Google returned an invalid refresh response',
    }
  }

  const updatedTokens: StoredTokens = {
    access_token: refreshPayload.access_token,
    refresh_token: refreshPayload.refresh_token ?? parsed.refresh_token,
    expires_at: Date.now() + refreshPayload.expires_in * 1000,
  }
  await env.TOKENS.put(`user:${userId}`, JSON.stringify(updatedTokens))

  return { ok: true, accessToken: updatedTokens.access_token }
}

async function upstreamError(
  context: string,
  response: Response,
): Promise<Response> {
  const body = await response.text()
  return new Response(`${context}: ${body}`, { status: response.status })
}

function readCookie(
  cookieHeader: string | null,
  name: string,
): string | null {
  if (!cookieHeader) {
    return null
  }

  for (const part of cookieHeader.split(';')) {
    const [cookieName, ...valueParts] = part.trim().split('=')
    if (cookieName === name) {
      return valueParts.join('=') || null
    }
  }
  return null
}

function isTokenResponse(value: unknown): value is TokenResponse {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.access_token === 'string' &&
    typeof value.expires_in === 'number' &&
    (value.refresh_token === undefined ||
      typeof value.refresh_token === 'string')
  )
}

function isStoredTokens(value: unknown): value is StoredTokens {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.access_token === 'string' &&
    typeof value.refresh_token === 'string' &&
    typeof value.expires_at === 'number'
  )
}

function isGoogleUser(value: unknown): value is GoogleUser {
  if (!isRecord(value)) {
    return false
  }
  return typeof value.id === 'string' && typeof value.email === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
