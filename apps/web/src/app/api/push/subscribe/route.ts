import { API } from '@/lib/session'

/**
 * Stores a browser's push subscription, proxied to the API.
 *
 * The body is whatever `PushSubscription.toJSON()` produced plus the reader's
 * city; the API validates it. Failures are reported honestly here (unlike the
 * analytics sink) because the prompt tells the reader whether it worked.
 */
export async function POST(req: Request) {
  try {
    const res = await fetch(`${API}/push/subscribe`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': req.headers.get('x-forwarded-for') ?? '',
      },
      body: await req.text(),
      cache: 'no-store',
    })
    return new Response(null, { status: res.ok ? 204 : 502 })
  } catch {
    return new Response(null, { status: 502 })
  }
}
