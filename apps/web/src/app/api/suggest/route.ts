import { API } from '@/lib/session'

/**
 * Headline suggestions for the search box, proxied to the API so the browser
 * only ever talks to this origin. Always answers 200 with a list: a failed
 * suggestion lookup must look like "no suggestions", not an error.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') ?? '').slice(0, 80)
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'hi'

  try {
    const res = await fetch(`${API}/suggest?q=${encodeURIComponent(q)}&lang=${lang}`, {
      next: { revalidate: 120 },
    })
    if (!res.ok) return Response.json({ data: [] })
    return Response.json(await res.json(), {
      headers: { 'cache-control': 'public, max-age=60' },
    })
  } catch {
    return Response.json({ data: [] })
  }
}
