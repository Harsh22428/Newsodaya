import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAllHoroscopes } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { formatDate } from '@/lib/format'
import { PredictionCard, ZodiacGrid } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'

export const revalidate = 1800

export const metadata: Metadata = {
  title: 'आज का राशिफल',
  description: 'सभी 12 राशियों का दैनिक राशिफल — लव, करियर, स्वास्थ्य, शुभ रंग और शुभ अंक।',
  alternates: { canonical: '/rashifal' },
}

export default async function RashifalPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const all = await getAllHoroscopes(lang)

  return (
    <div className="wrap max-w-[860px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">आज का राशिफल</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          {formatDate(new Date().toISOString())} · रोज़ सुबह 5 बजे अपडेट
        </p>
      </header>

      <ZodiacGrid lang={lang} />

      <AdSlot placement="rashifal-atf" size="300x250" className="my-7" />

      {all.length === 0 ? (
        <EmptyState title="आज का राशिफल जल्द उपलब्ध होगा" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {all.map((h) => (
            <PredictionCard key={h.sign} horoscope={h} />
          ))}
        </div>
      )}
    </div>
  )
}
