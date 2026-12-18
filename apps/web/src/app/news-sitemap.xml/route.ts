import { getHomeFeed } from '@/lib/api'
import { PUBLIC_LANG } from '@/lib/i18n'

/**
 * Google News sitemap.
 *
 * Distinct from the regular sitemap and bound by Google's own rules: only
 * articles from the last 48 hours, at most 1000 URLs. Including anything older
 * makes Google ignore the file rather than just skipping the stale entries
 * (ARCHITECTURE.md §6).
 */
export const revalidate = 300

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const PUBLICATION_NAME = 'Newsodaya'
const TWO_DAYS_MS = 48 * 60 * 60 * 1000

const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  )

export async function GET() {
  const feed = await getHomeFeed({ lang: PUBLIC_LANG, limit: 50 })
  const cutoff = Date.now() - TWO_DAYS_MS

  const recent = feed.data
    .filter((a) => a.language === PUBLIC_LANG && new Date(a.publishedAt).getTime() >= cutoff)
    .slice(0, 1000)

  const urls = recent
    .map(
      (a) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${a.href}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${PUBLICATION_NAME}</news:name>
        <news:language>${a.language}</news:language>
      </news:publication>
      <news:publication_date>${new Date(a.publishedAt).toISOString()}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
