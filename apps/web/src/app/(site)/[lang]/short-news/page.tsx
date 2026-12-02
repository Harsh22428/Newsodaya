import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getArticle, getFormatFeed, getShortNews } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { istDateKey } from '@/lib/format'
import { FlashItem } from '@/components/shortnews'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'
import { EditorialRail } from '@/components/home/EditorialRail'
import { VideoReels } from '@/components/shortnews/VideoReels'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const revalidate = 30

export const metadata: Metadata = {
  title: 'शॉर्ट खबरें',
  description: '60 शब्दों में आज की खबरें, हर घंटे अपडेट।',
  alternates: { canonical: '/short-news', languages: { hi: '/short-news', en: '/en/short-news' } },
}

export default async function ShortNewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ view?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const cards = (await searchParams).view === 'cards'

  const [feed, videoFeed] = await Promise.all([
    getShortNews({ lang, limit: 40 }),
    getFormatFeed('video', { lang, limit: 20 }),
  ])
  const videoResults = cards
    ? await Promise.allSettled(videoFeed.data.map((video) => getArticle(String(video.id), lang)))
    : []
  const articleVideos = videoResults.flatMap((result) =>
    result.status === 'fulfilled' && result.value.videoUrl ? [result.value] : [],
  )
  const shortNewsVideos = feed.data.flatMap((item) =>
    item.videoUrl
      ? [{
          id: `flash-${item.id}`,
          title: item.text,
          heroImage: item.image,
          videoUrl: item.videoUrl,
          publishedAt: item.publishedAt,
        }]
      : [],
  )
  const videos = [...shortNewsVideos, ...articleVideos].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  )
  const today = istDateKey()

  return (
    <div className="wrap max-w-[760px] py-6">
      {(feed.data.length > 0 || videoFeed.data.length > 0) && (
        <nav aria-label="व्यू" className="mb-4 flex gap-2 text-sm">
          <Link
            href={`${localePath('/short-news', lang)}?view=list`}
            aria-current={!cards ? 'page' : undefined}
            className="chip"
          >
            सूची
          </Link>
          <Link
            href={`${localePath('/short-news', lang)}?view=cards`}
            aria-current={cards ? 'page' : undefined}
            className="chip"
          >
            वीडियो रील
          </Link>
        </nav>
      )}

      {cards && videos.length > 0 && (
        <EditorialRail
          title="शॉर्ट वीडियो"
          lang={lang}
          articles={videos.map((video) => ({
            ...video,
            format: 'video',
            href: `/short-news?view=cards#video-${video.id}`,
          }))}
        />
      )}

      {cards ? (
        videos.length > 0 ? <VideoReels videos={videos} /> : <EmptyState title="अभी कोई शॉर्ट वीडियो प्रकाशित नहीं हुआ है" />
      ) : feed.data.length === 0 ? (
        <EmptyState title="आज अभी कोई शॉर्ट खबर नहीं" hint="दिन भर में खबरें जुड़ती रहेंगी।" />
      ) : (
        <div>
          {feed.data.map((item, i) => (
            <div key={item.id}>
              <FlashItem item={item} siteUrl={SITE_URL} dateKey={today} />
              {/* Ad every 8th flash. Any denser and the feed reads as an ad
                  break with news between it. */}
              {(i + 1) % 8 === 0 && (
                <AdSlot placement={`short-news-${i}`} size="300x250" className="my-6" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
