import type { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

/**
 * Mediapartners-Google MUST be allowed explicitly. It is the AdSense crawler,
 * and blocking it is a rejection cause even when Googlebot is allowed
 * (ADSENSE §3.3).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: 'Googlebot', allow: '/' },
      { userAgent: 'Mediapartners-Google', allow: '/' },
      { userAgent: 'Googlebot-News', allow: '/' },
      { userAgent: 'Googlebot-Image', allow: '/' },
      {
        userAgent: '*',
        allow: '/',
        // Auth and account routes carry no indexable content and would only
        // dilute the crawl budget.
        disallow: ['/api/', '/login', '/signup', '/profile', '/bookmarks', '/kitchen-sink'],
      },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
    host: SITE_URL,
  }
}
