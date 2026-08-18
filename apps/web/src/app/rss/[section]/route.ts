import { getSectionFeed } from '@/lib/api'

/** Per-section RSS. Cheap to serve, and still a real distribution channel for
 *  Indian news aggregators. */
export const revalidate = 600

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  )

export async function GET(_req: Request, ctx: { params: Promise<{ section: string }> }) {
  const { section } = await ctx.params

  let feed
  try {
    feed = await getSectionFeed(section, { limit: 30 })
  } catch {
    return new Response('Not found', { status: 404 })
  }

  const items = feed.data
    .map(
      (a) => `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(`${SITE_URL}${a.href}`)}</link>
      <guid isPermaLink="true">${escapeXml(`${SITE_URL}${a.href}`)}</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      ${a.standfirst ? `<description>${escapeXml(a.standfirst)}</description>` : ''}
    </item>`,
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Newsodaya — ${escapeXml(feed.section?.name_hi ?? section)}</title>
    <link>${SITE_URL}/${section}</link>
    <description>सच की पहली किरण</description>
    <language>hi</language>
${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=1800',
    },
  })
}
