import 'server-only'
import { unstable_cache } from 'next/cache'
import { getConfig, getStates } from './api'

/**
 * Root-segment resolution.
 *
 * PRD §5.2 puts both section slugs and city slugs at the URL root:
 *
 *   /crime/    -> section
 *   /lucknow/  -> city
 *
 * Both are a single segment, so one route has to resolve which it is. The
 * alternative -- middleware rewrites or route groups -- means the answer lives
 * in two places and drifts. A cached lookup in one resolver keeps it in one.
 */

/**
 * Slugs a city or section may never take, because a real route already owns
 * them. Enforced here rather than only in the CMS, since a city could also be
 * imported by a seed.
 */
export const RESERVED_SLUGS = new Set([
  'en',
  'hi',
  'tag',
  'author',
  'search',
  'city',
  'p',
  'rss',
  'api',
  'admin',
  'login',
  'signup',
  'profile',
  'bookmarks',
  'short-news',
  'public-report',
  'rashifal',
  'jobs',
  'adhyatm',
  'sitemap.xml',
  'news-sitemap.xml',
  'robots.txt',
  'ads.txt',
  'favicon.ico',
  '_next',
  'kitchen-sink',
  'video',
  'photos',
  'web-stories',
  'quiz',
  'live',
  'manifest.webmanifest',
  'sw.js',
  'offline',
])

export type SegmentKind = 'section' | 'city' | 'unknown'

export interface ResolvedSegment {
  kind: SegmentKind
  slug: string
  name_hi?: string | null
  name_en?: string | null
}

/**
 * Section slugs come from /v1/config, which is small and already cached.
 *
 * City slugs are NOT preloaded -- there are 725 of them and growing, and
 * holding the whole list in memory to answer one lookup is the wrong trade.
 * Anything that is not a known section is tried as a city against the API,
 * which 404s cheaply if it is neither.
 */
// Returns a plain object, NOT a Map. unstable_cache serialises its result to
// JSON, and a Map survives that as {} -- which fails silently on a cache hit
// and only surfaces as "sections.get is not a function" on the second request.
const loadSectionSlugs = unstable_cache(
  async (): Promise<Record<string, { name_hi: string; name_en?: string | null }>> => {
    const config = await getConfig()
    return Object.fromEntries(
      config.sections.map((s) => [s.slug, { name_hi: s.name_hi, name_en: s.name_en }]),
    )
  },
  ['section-slugs'],
  { revalidate: 300, tags: ['config'] },
)

export async function resolveSegment(segment: string): Promise<ResolvedSegment> {
  const slug = segment.toLowerCase()

  if (RESERVED_SLUGS.has(slug)) return { kind: 'unknown', slug }

  const sections = await loadSectionSlugs()
  const section = sections[slug]
  if (section) return { kind: 'section', slug, ...section }

  // Not a section, so it is either a city or a 404. The city feed endpoint
  // answers both in one call.
  return { kind: 'city', slug }
}

export { LANGS, isLang, localePath, parseArticleSlug, type Lang } from './i18n'

export async function getStateOptions() {
  return getStates()
}
