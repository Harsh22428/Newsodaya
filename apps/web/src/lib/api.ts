import 'server-only'
import type {
  AppConfig,
  Article,
  ArticleCard,
  BreakingLine,
  Horoscope,
  PublicReport,
  Quiz,
  Cartoon,
  ShortNewsItem,
  Weather,
  WebStory,
  WebStoryCard,
} from '@newsodaya/types'

/**
 * Server-side API client.
 *
 * Every call here runs in an RSC or a route handler, never in the browser.
 * That is the whole point of keeping the API separate (ARCHITECTURE.md §2):
 * the page is rendered to HTML on the server and Cloudflare caches the HTML,
 * rather than shipping a client-side SPA that Google indexes worse and that is
 * slower on Indian 4G.
 *
 * Cache tags mirror the ones the CMS webhook purges (see hooks/revalidate.ts
 * in apps/cms), so publishing a story drops exactly the pages it affects
 * instead of waiting out a TTL.
 */

const BASE =
  process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/v1'

export interface Envelope<T> {
  data: T
  meta?: { nextCursor: string | null; count?: number }
}

interface FetchOpts {
  tags?: string[]
  /** Seconds. Mirrors the s-maxage the API sets for the same resource. */
  revalidate?: number
  lang?: string
}

class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, opts: FetchOpts = {}): Promise<Envelope<T>> {
  const url = `${BASE}${path}`
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    next: { tags: opts.tags, revalidate: opts.revalidate ?? 60 },
  })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const problem = (await res.json()) as { detail?: string; title?: string }
      detail = problem.detail ?? problem.title ?? detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, path, detail)
  }

  return (await res.json()) as Envelope<T>
}

/**
 * Read that tolerates the API being down.
 *
 * A dead rail widget must not take the whole homepage with it -- a news site
 * that 500s during a traffic spike is worse than one missing its horoscope
 * strip. Genuine 404s still propagate so pages can call notFound().
 */
async function soft<T>(path: string, fallback: T, opts: FetchOpts = {}): Promise<T> {
  try {
    return (await request<T>(path, opts)).data
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) throw err
    console.error(`[api] ${path} failed:`, (err as Error).message)
    return fallback
  }
}

const qs = (params: Record<string, string | number | undefined>) => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

// ------------------------------------------------------------------- config

export const getConfig = (lang = 'hi') =>
  soft<AppConfig>(
    '/config',
    {
      sections: [],
      trendingChips: [],
      ads: { enabled: false, publisherId: null },
      legal: {
        ugcDisclaimer:
          'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
        grievanceOfficer: null,
      },
      app: { minAppVersion: null, playStoreUrl: null, appStoreUrl: null },
      social: {},
      rates: null,
      election: null,
    },
    { tags: ['config'], revalidate: 300, lang },
  )

export const getAdsTxt = () =>
  soft<{ content: string }>('/config/ads-txt', { content: '' }, {
    tags: ['config'],
    revalidate: 3600,
  })

// --------------------------------------------------------------------- feed

export const getBreaking = (lang = 'hi', limit?: number) =>
  soft<BreakingLine[]>(`/breaking${qs({ lang, limit })}`, [], {
    tags: ['breaking'],
    revalidate: 30,
  })

interface ArticleFeedOptions {
  lang?: string
  cursor?: string
  limit?: number
  placement?: 'homepage'
}

export const getHomeFeed = (opts: ArticleFeedOptions & { city?: string } = {}) =>
  request<ArticleCard[]>(`/feed/home${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, {
    tags: ['feed:home', ...(opts.city ? [`feed:city:${opts.city}`] : [])],
    revalidate: 60,
  }).catch(() => ({ data: [] as ArticleCard[], meta: { nextCursor: null } }))

export const getHomepageLead = (lang: string) =>
  request<ArticleCard | null>(`/feed/home/lead${qs({ lang })}`, { revalidate: 0 })
    .then((result) => result.data)
    .catch(() => null)

export const getSectionFeed = (
  slug: string,
  opts: { lang?: string; city?: string; cursor?: string; limit?: number } = {},
) =>
  request<ArticleCard[]>(`/feed/section/${slug}${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, {
    tags: [`feed:section:${slug}`],
    revalidate: 60,
  }) as Promise<Envelope<ArticleCard[]> & { section?: { slug: string; name_hi: string; name_en?: string | null } }>

export const getCityFeed = (
  slug: string,
  opts: ArticleFeedOptions = {},
) =>
  request<ArticleCard[]>(`/feed/city/${slug}${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, {
    tags: [`feed:city:${slug}`],
    revalidate: 60,
  }) as Promise<Envelope<ArticleCard[]> & { city?: { slug: string; name_hi?: string | null; name_en?: string | null } }>

/** Everything in one format, newest first: the video and photo hubs, live blogs. */
export const getFormatFeed = (
  format: 'live' | 'photo' | 'video',
  opts: ArticleFeedOptions = {},
) =>
  request<ArticleCard[]>(`/feed/format/${format}${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, {
    tags: ['feed:home', `feed:format:${format}`],
    revalidate: 60,
  }).catch(() => ({ data: [] as ArticleCard[], meta: { nextCursor: null } }))

// --------------------------------------------------- stories, quiz, weather

export const getWebStories = (opts: { lang?: string; limit?: number } = {}) =>
  soft<WebStoryCard[]>(`/web-stories${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, [], {
    tags: ['web-stories'],
    revalidate: 300,
  })

export const getWebStory = (slug: string) =>
  request<WebStory>(`/web-stories/${encodeURIComponent(slug)}`, {
    tags: ['web-stories'],
    revalidate: 600,
  }).then((r) => r.data)

export const getQuizzes = (lang = 'hi', limit = 5) =>
  soft<Quiz[]>(`/quiz${qs({ lang, limit })}`, [], { tags: ['quiz'], revalidate: 600 })

/** आज का कार्टून: the newest one, or null when none has been uploaded. */
export const getCartoon = (lang = 'hi') =>
  soft<Cartoon[]>(`/cartoons${qs({ lang, limit: 1 })}`, [], {
    tags: ['cartoon'],
    revalidate: 300,
  }).then((list) => list[0] ?? null)

/** Null when the city is unknown or the weather service is down. */
export const getWeather = (citySlug: string) =>
  request<Weather>(`/weather/${encodeURIComponent(citySlug)}`, { revalidate: 1800 })
    .then((r) => r.data)
    .catch(() => null)

// ----------------------------------------------------------------- articles

export const getArticle = (idOrSlug: string, lang = 'hi') =>
  request<Article & { author?: { bio?: string | null } }>(
    `/articles/${encodeURIComponent(idOrSlug)}${qs({ lang })}`,
    { tags: [`article:${idOrSlug}`, 'feed:home'], revalidate: 300 },
  ).then((r) => r.data)

export const getRelated = (id: number | string) =>
  soft<ArticleCard[]>(`/articles/${id}/related`, [], {
    tags: [`article:${id}`],
    revalidate: 300,
  })

export const getTagArticles = (slug: string, opts: { cursor?: string; limit?: number } = {}) =>
  request<ArticleCard[]>(`/tags/${slug}/articles${qs(opts)}`, {
    tags: [`tag:${slug}`],
    revalidate: 300,
  }) as Promise<Envelope<ArticleCard[]> & { tag?: { slug: string; name_hi: string } }>

export const getAuthor = (slug: string) =>
  request<{
    author: {
      id: number
      slug: string
      displayName: string
      designation: string | null
      bio_hi: string | null
      bio_en: string | null
      photoUrl: string | null
    }
    articles: ArticleCard[]
  }>(`/authors/${slug}`, { tags: [`author:${slug}`], revalidate: 600 }).then((r) => r.data)

// --------------------------------------------------------------- short news

export const getShortNews = (opts: { lang?: string; date?: string; city?: string; cursor?: string; limit?: number } = {}) =>
  request<ShortNewsItem[]>(`/short-news${qs({ ...opts, lang: opts.lang ?? 'hi' })}`, {
    tags: ['short-news'],
    revalidate: 30,
  }).catch(() => ({ data: [] as ShortNewsItem[], meta: { nextCursor: null } }))

export const getShortNewsDates = (lang = 'hi') =>
  soft<{ day: string; count: number }[]>(`/short-news/dates${qs({ lang })}`, [], {
    tags: ['short-news'],
    revalidate: 3600,
  })

// ---------------------------------------------------------- public reports

export const getPublicReports = (opts: { city?: string; category?: string; cursor?: string; limit?: number } = {}) =>
  request<PublicReport[]>(`/public-reports${qs(opts)}`, {
    tags: ['public-reports'],
    revalidate: 60,
  }).catch(() => ({ data: [] as PublicReport[], meta: { nextCursor: null } }))

// ---------------------------------------------------------------- horoscope

export const getHoroscope = (sign: string, lang = 'hi', date?: string) =>
  request<Horoscope>(`/horoscope/${sign}${qs({ lang, date })}`, {
    revalidate: 0,
  }).then((r) => r.data)

export const getAllHoroscopes = (lang = 'hi', date?: string) =>
  soft<Horoscope[]>(`/horoscope${qs({ lang, date })}`, [], { revalidate: 0 })

// --------------------------------------------------------------------- geo

export interface GeoCity {
  id: number
  slug: string
  name_hi: string | null
  name_en: string | null
  state?: number
}

export const getStates = () =>
  soft<{ id: number; slug: string; name_hi: string | null; name_en: string | null }[]>(
    '/geo/states',
    [],
    { tags: ['geo'], revalidate: 86_400 },
  )

export const getCitiesByState = (stateSlug: string) =>
  soft<GeoCity[]>(`/geo/cities${qs({ state: stateSlug })}`, [], {
    tags: ['geo'],
    revalidate: 86_400,
  })

export const searchCities = (q: string) =>
  soft<(GeoCity & { state_en: string | null; state_hi: string | null })[]>(
    `/geo/cities/search${qs({ q })}`,
    [],
    { tags: ['geo'], revalidate: 3600 },
  )

export { ApiError }
