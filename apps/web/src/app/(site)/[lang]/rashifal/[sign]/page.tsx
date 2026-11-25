import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ZODIAC_SIGNS } from '@newsodaya/types'
import { getHoroscope, ApiError } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { formatDate, istDateKey } from '@/lib/format'
import {
  PredictionCard,
  RashifalDatePicker,
  ZODIAC,
  ZodiacGrid,
  rashifalDay,
} from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'

export function generateStaticParams() {
  return ZODIAC_SIGNS.map((sign) => ({ sign }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sign: string }>
}): Promise<Metadata> {
  const { sign } = await params
  const z = ZODIAC.find((x) => x.key === sign)
  if (!z) return {}
  return {
    title: `${z.hi} दैनिक राशिफल`,
    description: `${z.hi} राशि का दैनिक राशिफल: लव, करियर, स्वास्थ्य, शुभ रंग और शुभ अंक।`,
    alternates: { canonical: `/rashifal/${sign}` },
  }
}

export default async function SignPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; sign: string }>
  searchParams: Promise<{ date?: string | string[] }>
}) {
  const { lang, sign } = await params
  if (!isLang(lang) || !(ZODIAC_SIGNS as readonly string[]).includes(sign)) notFound()

  const today = istDateKey()
  const date = rashifalDay((await searchParams).date, today)
  if (!date) notFound()
  let horoscope = null
  try {
    horoscope = await getHoroscope(sign, lang, date)
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 404)) throw err
  }

  const z = ZODIAC.find((x) => x.key === sign)!

  return (
    <div className="wrap max-w-[760px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">{z.hi} राशिफल</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          <time dateTime={date}>{formatDate(date, lang)}</time>
        </p>
      </header>

      <RashifalDatePicker
        date={date}
        today={today}
        action={localePath(`/rashifal/${sign}`, lang)}
        lang={lang}
      />

      {horoscope ? (
        <PredictionCard horoscope={horoscope} />
      ) : (
        <EmptyState
          title={
            lang === 'en'
              ? 'Horoscope unavailable for this date'
              : 'इस तारीख का राशिफल अभी उपलब्ध नहीं है'
          }
        />
      )}

      <AdSlot placement="rashifal-sign" size="336x280" className="my-7" />

      <h2 className="mt-4 mb-3 font-display text-xl font-bold">अन्य राशियाँ</h2>
      <ZodiacGrid selected={sign} lang={lang} date={date === today ? undefined : date} />
    </div>
  )
}
