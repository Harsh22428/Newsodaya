import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAllHoroscopes } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { formatDate, istDateKey } from '@/lib/format'
import { PredictionCard, RashifalDatePicker, ZodiacGrid, rashifalDay } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'

export const metadata: Metadata = {
  title: 'आज का राशिफल',
  description: 'सभी 12 राशियों का दैनिक राशिफल — लव, करियर, स्वास्थ्य, शुभ रंग और शुभ अंक।',
  alternates: { canonical: '/rashifal' },
}

export default async function RashifalPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ date?: string | string[] }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const today = istDateKey()
  const date = rashifalDay((await searchParams).date, today)
  if (!date) notFound()
  const all = await getAllHoroscopes(lang, date)
  const heading =
    date === today
      ? lang === 'en'
        ? 'Today’s horoscope'
        : 'आज का राशिफल'
      : lang === 'en'
        ? 'Daily horoscope'
        : 'दैनिक राशिफल'

  return (
    <div className="wrap max-w-[860px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">{heading}</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          <time dateTime={date}>{formatDate(date, lang)}</time>
        </p>
      </header>

      <RashifalDatePicker
        date={date}
        today={today}
        action={localePath('/rashifal', lang)}
        lang={lang}
      />
      <ZodiacGrid lang={lang} date={date === today ? undefined : date} />

      <AdSlot placement="rashifal-atf" size="300x250" className="my-7" />

      {all.length === 0 ? (
        <EmptyState
          title={
            lang === 'en'
              ? 'Horoscope unavailable for this date'
              : 'इस तारीख का राशिफल अभी उपलब्ध नहीं है'
          }
        />
      ) : (
        <div className="mt-6 grid gap-x-4 gap-y-6 md:mt-8 md:grid-cols-2 md:gap-y-8">
          {all.map((h) => (
            <PredictionCard key={h.sign} horoscope={h} />
          ))}
        </div>
      )}
    </div>
  )
}
