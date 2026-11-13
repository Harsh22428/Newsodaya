import type { ArticleCard } from '@newsodaya/types'
import { getFormatFeed, getHomeFeed, getSectionFeed } from '@/lib/api'

/**
 * Stories for the nav's hover panel: GET /api/nav-preview?slug=crime&lang=hi.
 *
 * Reads the same cached, tagged feeds the section pages render from, so a
 * CMS publish refreshes the panel along with the page and a hover costs no
 * API round trip when the cache is warm. Always answers 200 with a list: a
 * failed preview must look like "nothing to preview", not an error.
 */
const FORMAT_HUBS = { video: 'video', photos: 'photo' } as const

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get('slug') ?? ''
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'hi'

  // Slugs go into an API path, so only the slug shape gets through.
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return Response.json({ data: [] })

  let stories: ArticleCard[] = []
  try {
    if (slug === 'home') {
      stories = (await getHomeFeed({ lang, limit: 8 })).data
    } else if (slug in FORMAT_HUBS) {
      const format = FORMAT_HUBS[slug as keyof typeof FORMAT_HUBS]
      stories = (await getFormatFeed(format, { lang, limit: 8 })).data
    } else {
      stories = (await getSectionFeed(slug, { lang, limit: 8 })).data
    }
  } catch {
    stories = []
  }

  return Response.json(
    {
      data: stories.slice(0, 8).map((a) => ({
        id: a.id,
        href: a.href,
        title: a.title,
        heroImage: a.heroImage ?? null,
        section: a.section?.name_hi ?? null,
        city: a.city ? (a.city.name_hi ?? a.city.name_en ?? null) : null,
        publishedAt: a.publishedAt,
        format: a.format,
        videoDuration: a.videoDuration ?? null,
      })),
    },
    { headers: { 'cache-control': 'public, max-age=60, stale-while-revalidate=300' } },
  )
}
