import { revalidateTag } from 'next/cache'
import { timingSafeEqual } from 'node:crypto'

/**
 * Cache purge webhook, called by the CMS on publish or edit.
 *
 * This is what makes "static speed, live news" work (ARCHITECTURE.md §2): the
 * site serves CDN-cached HTML, and an edit drops exactly the tags it touched
 * instead of waiting out a TTL.
 */
function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  // Compare lengths first, then constant-time -- timingSafeEqual throws on a
  // length mismatch, and a plain === leaks the secret one byte at a time.
  if (ab.length !== bb.length) return false
  return timingSafeEqual(ab, bb)
}

export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET
  if (!secret) {
    return Response.json({ error: 'REVALIDATE_SECRET is not configured' }, { status: 500 })
  }

  const provided = req.headers.get('x-revalidate-secret') ?? ''
  if (!safeEqual(provided, secret)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  let tags: string[] = []
  try {
    const body = (await req.json()) as { tags?: string[] }
    tags = Array.isArray(body.tags) ? body.tags.filter((t) => typeof t === 'string') : []
  } catch {
    return Response.json({ error: 'invalid body' }, { status: 400 })
  }

  if (!tags.length) return Response.json({ error: 'no tags' }, { status: 400 })

  // Next 16 requires a cacheLife profile. `{ expire: 0 }` drops the entry now
  // rather than at the end of its normal window -- which is the whole point of
  // a publish webhook on a breaking story.
  for (const tag of tags.slice(0, 50)) revalidateTag(tag, { expire: 0 })

  return Response.json({ revalidated: tags, at: new Date().toISOString() })
}
