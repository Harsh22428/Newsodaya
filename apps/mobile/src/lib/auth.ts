import * as SecureStore from 'expo-secure-store'
import { createClient, type NewsodayaClient } from '@newsodaya/api-client'

/**
 * Session storage and the API client for the app.
 *
 * Tokens go in SecureStore, not AsyncStorage: SecureStore is the Keychain on
 * iOS and EncryptedSharedPreferences on Android, so a rooted device or a
 * filesystem backup does not hand over a 30-day refresh token.
 *
 * The app identifies itself with X-Client: app, which makes the API return the
 * refresh token in the response body instead of setting a cookie. Cookies are
 * the right answer on web and the wrong one here.
 */

const ACCESS_KEY = 'nd.accessToken'
const REFRESH_KEY = 'nd.refreshToken'

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/v1'

let accessToken: string | null = null

export async function loadSession() {
  accessToken = await SecureStore.getItemAsync(ACCESS_KEY)
  return accessToken
}

export async function saveSession(tokens: { accessToken: string; refreshToken?: string }) {
  accessToken = tokens.accessToken
  await SecureStore.setItemAsync(ACCESS_KEY, tokens.accessToken)
  if (tokens.refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, tokens.refreshToken)
}

export async function clearSession() {
  accessToken = null
  await SecureStore.deleteItemAsync(ACCESS_KEY)
  await SecureStore.deleteItemAsync(REFRESH_KEY)
}

/**
 * Rotates the refresh token on a 401.
 *
 * Returns null when the refresh itself fails, which the client treats as
 * "give up" rather than retrying -- the server revokes an entire token family
 * on reuse, so a failed refresh means the session is genuinely gone and
 * hammering it would only produce more 401s.
 */
async function refreshSession(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY)
  if (!refreshToken) return null

  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-client': 'app' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) {
      await clearSession()
      return null
    }
    const body = (await res.json()) as {
      data: { tokens: { accessToken: string; refreshToken?: string } }
    }
    await saveSession(body.data.tokens)
    return body.data.tokens.accessToken
  } catch {
    return null
  }
}

export const api: NewsodayaClient = createClient({
  baseUrl: API_URL,
  client: 'app',
  getAccessToken: () => accessToken,
  onUnauthorized: refreshSession,
})
