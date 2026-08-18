import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLang } from '@/lib/routing'
import { apiFetch } from '@/lib/session'
import { formatDate } from '@/lib/format'
import { AdSlot } from '@/components/ads/AdSlot'
import { EmptyState } from '@/components/ui'

export const revalidate = 600

export const metadata: Metadata = {
  title: 'जॉब्स',
  description: 'सरकारी और निजी नौकरियों की ताज़ा सूचनाएँ — पद, योग्यता, अंतिम तिथि और आवेदन लिंक।',
  alternates: { canonical: '/jobs' },
}

interface Job {
  id: number
  title: string
  department: string | null
  qualification: string | null
  vacancies: number | null
  lastDate: string | null
  applyUrl: string | null
  state: { name_hi: string | null; name_en: string | null } | null
  publishedAt: string
}

export default async function JobsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const res = await apiFetch<Job[]>('/jobs?limit=30')
  const jobs = res.ok ? res.data : []

  return (
    <div className="wrap max-w-[760px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">जॉब्स</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          अंतिम तिथि के हिसाब से — जो सबसे पहले बंद हो रही है, वह सबसे ऊपर।
        </p>
      </header>

      {jobs.length === 0 ? (
        <EmptyState title="अभी कोई भर्ती सूचना नहीं" hint="नई सूचनाएँ आते ही यहाँ दिखेंगी।" />
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {jobs.map((j, i) => (
            <div key={j.id}>
              <article className="py-5">
                <h2 className="font-display text-lg font-bold">{j.title}</h2>
                <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  {j.department && (
                    <div className="flex gap-2">
                      <dt className="text-[var(--fg-faint)]">विभाग</dt>
                      <dd>{j.department}</dd>
                    </div>
                  )}
                  {j.vacancies != null && (
                    <div className="flex gap-2">
                      <dt className="text-[var(--fg-faint)]">पद</dt>
                      <dd className="tabular-nums">{j.vacancies}</dd>
                    </div>
                  )}
                  {j.state && (
                    <div className="flex gap-2">
                      <dt className="text-[var(--fg-faint)]">राज्य</dt>
                      <dd>{j.state.name_hi ?? j.state.name_en}</dd>
                    </div>
                  )}
                  {j.lastDate && (
                    <div className="flex gap-2">
                      <dt className="text-[var(--fg-faint)]">अंतिम तिथि</dt>
                      <dd className="font-semibold text-[var(--dawn3)]">{formatDate(j.lastDate)}</dd>
                    </div>
                  )}
                </dl>
                {j.qualification && (
                  <p className="mt-2 text-sm text-[var(--fg-soft)]">{j.qualification}</p>
                )}
                {j.applyUrl && (
                  <a
                    href={j.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="btn btn-primary mt-3 px-4 py-2 text-sm"
                  >
                    आवेदन करें ▸
                  </a>
                )}
              </article>
              {(i + 1) % 6 === 0 && <AdSlot placement={`jobs-${i}`} size="300x250" className="my-6" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
