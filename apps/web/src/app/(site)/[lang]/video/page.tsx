import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatFeed } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { FormatHub } from '@/components/formats/FormatHub'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'वीडियो — ताज़ा वीडियो खबरें',
  description: 'देश, राज्य और आपके शहर की वीडियो खबरें, हिन्दी में।',
  alternates: { canonical: '/video', languages: { hi: '/video', en: '/en/video' } },
}

export default async function VideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ cursor?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { cursor } = await searchParams

  const feed = await getFormatFeed('video', { lang, cursor, limit: 21 })

  return (
    <FormatHub
      title="वीडियो"
      intro="खबरें, जो देखकर समझ आती हैं।"
      path="/video"
      format="video"
      articles={feed.data}
      nextCursor={feed.meta?.nextCursor ?? null}
      cursor={cursor}
      lang={lang}
      emptyTitle="अभी कोई वीडियो नहीं है"
    />
  )
}
