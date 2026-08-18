import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ZODIAC_SIGNS } from '@newsodaya/types'
import { getHoroscope, ApiError } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { formatDate } from '@/lib/format'
import { PredictionCard, ZODIAC, ZodiacGrid } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'

export const revalidate = 1800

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
    title: `${z.hi} राशिफल — आज`,
    description: `${z.hi} राशि का आज का राशिफल: लव, करियर, स्वास्थ्य, शुभ रंग और शुभ अंक।`,
    alternates: { canonical: `/rashifal/${sign}` },
  }
}

export default async function SignPage({
  params,
}: {
  params: Promise<{ lang: string; sign: string }>
}) {
  const { lang, sign } = await params
  if (!isLang(lang) || !(ZODIAC_SIGNS as readonly string[]).includes(sign)) notFound()

  let horoscope = null
  try {
    horoscope = await getHoroscope(sign, lang)
  } catch (err) {
    // No entry for today is a normal state before the 5am update, not a 404.
    if (!(err instanceof ApiError && err.status === 404)) throw err
  }

  const z = ZODIAC.find((x) => x.key === sign)!

  return (
    <div className="wrap max-w-[760px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">
          {z.hi} राशिफल
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          {z.dates} · {formatDate(new Date().toISOString())}
        </p>
      </header>

      {horoscope ? (
        <PredictionCard horoscope={horoscope} />
      ) : (
        <EmptyState title="आज का राशिफल जल्द उपलब्ध होगा" hint="रोज़ सुबह 5 बजे अपडेट होता है।" />
      )}

      <AdSlot placement="rashifal-sign" size="336x280" className="my-7" />

      <h2 className="mb-3 font-display text-xl font-bold">अन्य राशियाँ</h2>
      <ZodiacGrid selected={sign} lang={lang} />
    </div>
  )
}
