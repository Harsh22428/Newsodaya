import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getShortNews, getShortNewsDates } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { formatDate } from '@/lib/format'
import { FlashHeader, FlashItem } from '@/components/shortnews'
import { EmptyState } from '@/components/ui'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ date: string }>
}): Promise<Metadata> {
  const { date } = await params
  if (!DATE_RE.test(date)) return {}
  return {
    title: `शॉर्ट खबरें — ${formatDate(date)}`,
    alternates: { canonical: `/short-news/${date}` },
  }
}

/**
 * Dated archive. This is the ONLY per-item URL shape short news gets: a page
 * with thirty flashes on it, never one page per 60-word flash (ADSENSE §2.2).
 */
export default async function ShortNewsDatePage({
  params,
}: {
  params: Promise<{ lang: string; date: string }>
}) {
  const { lang, date } = await params
  if (!isLang(lang) || !DATE_RE.test(date)) notFound()

  const [feed, dates] = await Promise.all([
    getShortNews({ lang, date, limit: 50 }),
    getShortNewsDates(lang),
  ])

  return (
    <div className="wrap max-w-[760px] py-6">
      <FlashHeader date={date} dates={dates} />
      {feed.data.length === 0 ? (
        <EmptyState title="इस दिन कोई शॉर्ट खबर नहीं थी" />
      ) : (
        feed.data.map((item) => (
          <FlashItem key={item.id} item={item} siteUrl={SITE_URL} dateKey={date} />
        ))
      )}
    </div>
  )
}
