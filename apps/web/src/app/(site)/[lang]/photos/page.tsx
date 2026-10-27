import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatFeed } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { FormatHub } from '@/components/formats/FormatHub'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'फोटो गैलरी — तस्वीरों में खबरें',
  description: 'तस्वीरों में देश, राज्य और आपके शहर की खबरें।',
  alternates: { canonical: '/photos', languages: { hi: '/photos', en: '/en/photos' } },
}

export default async function PhotosPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ cursor?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { cursor } = await searchParams

  const feed = await getFormatFeed('photo', { lang, cursor, limit: 21 })

  return (
    <FormatHub
      title="फोटो"
      intro="तस्वीरों में खबरें।"
      path="/photos"
      format="photo"
      articles={feed.data}
      nextCursor={feed.meta?.nextCursor ?? null}
      cursor={cursor}
      lang={lang}
      emptyTitle="अभी कोई फोटो गैलरी नहीं है"
    />
  )
}
