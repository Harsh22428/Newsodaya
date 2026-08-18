import 'server-only'
import { cookies } from 'next/headers'
import type { AuthUser } from '@newsodaya/types'

/**
 * Server-side session.
 *
 * Tokens live in httpOnly cookies on the WEB origin, set by the route handlers
 * in app/api/auth/. Nothing token-shaped is ever handed to client JS, so an
 * XSS on a page cannot lift a session -- which matters more here than usual,
 * because the article body is rich text authored by many people.
 *
 * The web app therefore acts as a thin BFF: browser -> Next route handler ->
 * API. The API's own cookie is bypassed (we send X-Client: app to get the
 * refresh token in the body) so the two origins do not have to share a domain.
 */

const ACCESS_COOKIE = 'nd_at'
const REFRESH_COOKIE = 'nd_rt'
const CITY_COOKIE = 'nd_city'

const API = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/v1'
const isProd = process.env.NODE_ENV === 'production'

export interface SessionTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

const cookieBase = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
}

export async function setSession(tokens: SessionTokens) {
  const jar = await cookies()
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...cookieBase, maxAge: tokens.expiresIn })
  jar.set(REFRESH_COOKIE, tokens.refreshToken, { ...cookieBase, maxAge: 30 * 24 * 60 * 60 })
}

export async function clearSession() {
  const jar = await cookies()
  jar.delete(ACCESS_COOKIE)
  jar.delete(REFRESH_COOKIE)
}

export async function getAccessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null
}

export async function getRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null
}

/**
 * Current reader, or null.
 *
 * A 401 here means the 15-minute access token has expired. Refreshing from a
 * Server Component is not possible -- cookies are read-only during render --
 * so this returns null and the proxy handles the rotation on the next
 * navigation. The alternative, refreshing in a layout, would make every page
 * render a write.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = await getAccessToken()
  if (!token) return null

  try {
    const res = await fetch(`${API}/me`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const body = (await res.json()) as { data: AuthUser }
    return body.data
  } catch {
    // The API being unreachable must not blank the whole page; the reader just
    // appears logged out until it recovers.
    return null
  }
}

/** Authenticated fetch for Server Components and Server Actions. */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<{ ok: true; data: T } | { ok: false; status: number; detail: string }> {
  const token = await getAccessToken()

  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    cache: 'no-store',
  })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const problem = (await res.json()) as { detail?: string; title?: string }
      detail = problem.detail ?? problem.title ?? detail
    } catch {
      /* non-JSON */
    }
    return { ok: false, status: res.status, detail }
  }

  if (res.status === 204) return { ok: true, data: undefined as T }
  const body = (await res.json()) as { data: T }
  return { ok: true, data: body.data }
}

/** The reader's chosen city, used to drive the local-first feed. */
export async function getSelectedCity(): Promise<string | null> {
  return (await cookies()).get(CITY_COOKIE)?.value ?? null
}

export async function setSelectedCity(slug: string) {
  const jar = await cookies()
  // Not httpOnly: this is a preference, not a credential, and the client-side
  // city switcher reads it. One year, because a reader's city rarely changes.
  jar.set(CITY_COOKIE, slug, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
  })
}

export { ACCESS_COOKIE, REFRESH_COOKIE, CITY_COOKIE, API }
