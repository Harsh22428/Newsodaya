import { getAdsTxt } from '@/lib/api'

/**
 * Served from the CMS, not a static file in the repo.
 *
 * AdSense expects publishers to update ads.txt whenever an ad partner changes,
 * and that cannot wait on a deploy (ADSENSE §3.3). An empty file is valid and
 * is what serves until the account exists.
 */
export const revalidate = 3600

export async function GET() {
  const { content } = await getAdsTxt()
  return new Response(content, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
