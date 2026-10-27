'use server'

import { redirect } from 'next/navigation'
import { RegisterBodySchema, LoginBodySchema } from '@newsodaya/types'
import { API, clearSession, getRefreshToken, setSession, setSelectedCity } from '@/lib/session'
import { localePath } from '@/lib/i18n'

/**
 * Auth Server Actions.
 *
 * These run on the server, so the API call and the cookie write happen in one
 * place and the browser never sees a token. They also work without JS, which
 * matters on the budget Androids this product targets -- a login form that
 * needs hydration before it submits is a login form that fails on a slow 3G
 * first paint.
 */

export interface FormState {
  ok: boolean
  message?: string
  errors?: Record<string, string[]>
  values?: Record<string, string>
}

const asRecord = (fd: FormData) => {
  const out: Record<string, unknown> = {}
  for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v
  return out
}

/** Echoed back so a failed submit does not wipe what the reader typed. */
const keepValues = (raw: Record<string, unknown>) => {
  // The password is deliberately dropped: echoing it back into the HTML would
  // put it in the page source and in any proxy log along the way.
  const { password: _password, ...rest } = raw
  return Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v ?? '')]))
}

async function callAuth(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    // X-Client: app makes the API return the refresh token in the body rather
    // than setting its own cookie, which the browser would never see anyway
    // because the API is a different origin.
    headers: { 'content-type': 'application/json', 'x-client': 'app' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const json = (await res.json().catch(() => null)) as
    | { data?: { user: unknown; tokens: { accessToken: string; refreshToken: string; expiresIn: number } } }
    | { detail?: string; title?: string; errors?: Record<string, string[]> }
    | null
  return { res, json }
}

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = asRecord(formData)
  // The consent checkbox arrives as "on" or is absent; the schema wants a
  // literal true, and DPDP consent must be an explicit act.
  raw.consentAccepted = formData.get('consentAccepted') === 'on'
  if (raw.cityId === '') delete raw.cityId
  if (raw.phone === '') delete raw.phone

  const parsed = RegisterBodySchema.safeParse(raw)
  if (!parsed.success) {
    const errors: Record<string, string[]> = {}
    for (const i of parsed.error.issues) {
      const key = i.path.join('.') || '_'
      ;(errors[key] ??= []).push(i.message)
    }
    return { ok: false, errors, values: keepValues(raw) }
  }

  const { res, json } = await callAuth('/auth/register', parsed.data)

  if (!res.ok) {
    const err = json as { detail?: string; errors?: Record<string, string[]> } | null
    return {
      ok: false,
      message: err?.detail ?? 'खाता नहीं बन सका। दोबारा कोशिश करें।',
      errors: err?.errors,
      values: keepValues(raw),
    }
  }

  const data = (json as { data: { tokens: { accessToken: string; refreshToken: string; expiresIn: number } } }).data
  await setSession(data.tokens)
  redirect('/profile')
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = asRecord(formData)

  const parsed = LoginBodySchema.safeParse(raw)
  if (!parsed.success) {
    const errors: Record<string, string[]> = {}
    for (const i of parsed.error.issues) {
      const key = i.path.join('.') || '_'
      ;(errors[key] ??= []).push(i.message)
    }
    return { ok: false, errors, values: keepValues(raw) }
  }

  const { res, json } = await callAuth('/auth/login', parsed.data)

  if (!res.ok) {
    return {
      ok: false,
      message: (json as { detail?: string } | null)?.detail ?? 'ईमेल या पासवर्ड ग़लत है।',
      values: keepValues(raw),
    }
  }

  const data = (json as { data: { tokens: { accessToken: string; refreshToken: string; expiresIn: number } } }).data
  await setSession(data.tokens)

  const next = String(formData.get('next') ?? '/profile')
  // Only same-site paths, so a crafted ?next=https://evil.example cannot turn
  // the login form into an open redirect.
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/profile')
}

export async function logoutAction() {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    // Best effort: revoke server-side so the token is dead everywhere, not
    // just missing from this browser.
    await fetch(`${API}/auth/logout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-client': 'app' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => undefined)
  }
  await clearSession()
  redirect('/')
}

/**
 * The city picker's submit. Saves the choice, then lands on that city's feed.
 *
 * The slug comes straight from a form, so it is checked against the slug shape
 * before it reaches the cookie or redirect(): "//evil.com" would otherwise be
 * an open redirect.
 */
export async function selectCityAction(formData: FormData) {
  const slug = String(formData.get('city') ?? '').trim()
  const lang = formData.get('lang') === 'en' ? 'en' : 'hi'
  if (!/^[a-z0-9-]+$/.test(slug)) redirect(localePath('/city', lang))
  await setSelectedCity(slug)
  redirect(localePath(`/${slug}`, lang))
}
