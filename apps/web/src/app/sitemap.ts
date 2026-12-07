import type { MetadataRoute } from 'next'
import { getConfig, getHomeFeed } from '@/lib/api'
import { POLICY_LINKS, PUBLIC_LANG } from '@/lib/i18n'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const revalidate = 3600

const STATIC_PATHS = [
  '',
  '/short-news',
  '/video',
  '/photos',
  '/web-stories',
  '/quiz',
  '/public-report',
  '/rashifal',
  '/city',
  ...POLICY_LINKS.map(({ slug }) => `/p/${slug}`),
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [config, feed] = await Promise.all([
    getConfig(PUBLIC_LANG),
    getHomeFeed({ lang: PUBLIC_LANG, limit: 50 }),
  ])
  const now = new Date()

  return [
    ...STATIC_PATHS.map((p) => ({
      url: `${SITE_URL}${p}`,
      lastModified: now,
      changeFrequency: (p === '' ? 'hourly' : 'daily') as 'hourly' | 'daily',
      priority: p === '' ? 1 : 0.6,
    })),
    ...config.sections.map((s) => ({
      url: `${SITE_URL}/${s.slug}`,
      lastModified: now,
      changeFrequency: 'hourly' as const,
      priority: 0.8,
    })),
    ...feed.data.filter((a) => a.language === PUBLIC_LANG).map((a) => ({
      url: `${SITE_URL}${a.href}`,
      lastModified: new Date(a.publishedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
