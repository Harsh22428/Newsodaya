import type { MetadataRoute } from 'next'
import { getConfig, getHomeFeed } from '@/lib/api'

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
  '/p/about',
  '/p/contact',
  '/p/privacy-policy',
  '/p/terms',
  '/p/editorial-policy',
  '/p/corrections-policy',
  '/p/grievance-officer',
  '/p/disclaimer',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [config, feed] = await Promise.all([getConfig(), getHomeFeed({ limit: 50 })])
  const now = new Date()

  return [
    ...STATIC_PATHS.map((p) => ({
      url: `${SITE_URL}${p}`,
      lastModified: now,
      changeFrequency: (p === '' ? 'hourly' : 'daily') as 'hourly' | 'daily',
      priority: p === '' ? 1 : 0.6,
      // hreflang pairs, so the two trees are read as translations rather than
      // duplicates.
      alternates: { languages: { hi: `${SITE_URL}${p}`, en: `${SITE_URL}/en${p}` } },
    })),
    ...config.sections.map((s) => ({
      url: `${SITE_URL}/${s.slug}`,
      lastModified: now,
      changeFrequency: 'hourly' as const,
      priority: 0.8,
      alternates: { languages: { hi: `${SITE_URL}/${s.slug}`, en: `${SITE_URL}/en/${s.slug}` } },
    })),
    ...feed.data.map((a) => ({
      url: `${SITE_URL}${a.href}`,
      lastModified: new Date(a.publishedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
