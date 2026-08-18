import { API, getAccessToken } from '@/lib/session'

/**
 * Read-event sink, proxied to the API.
 *
 * Always answers 204, even on failure. This is called by sendBeacon during
 * page unload -- there is nothing on the client left to handle an error, and
 * a lost analytics event must never surface as a console error to a reader.
 */
export async function POST(req: Request) {
  const body = await req.text()
  const token = await getAccessToken()

  try {
    await fetch(`${API}/events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        // Forward the real client IP so rate limiting sees the reader, not us.
        'x-forwarded-for': req.headers.get('x-forwarded-for') ?? '',
      },
      body,
      cache: 'no-store',
    })
  } catch {
    /* analytics is best-effort by design */
  }

  return new Response(null, { status: 204 })
}
