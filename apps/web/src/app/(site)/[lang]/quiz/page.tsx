import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getQuizzes } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { formatDate } from '@/lib/format'
import { QuizCard } from '@/components/formats/QuizCard'
import { EmptyState } from '@/components/ui'

export const revalidate = 600

export const metadata: Metadata = {
  title: 'आज का क्विज़',
  description: 'रोज़ एक सवाल — खबरों और सामान्य ज्ञान से।',
  alternates: { canonical: '/quiz', languages: { hi: '/quiz', en: '/en/quiz' } },
}

export default async function QuizPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const quizzes = await getQuizzes(lang, 7)
  const [today, ...earlier] = quizzes

  return (
    <div className="wrap max-w-[760px] py-6">
      <header className="mb-6 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">आज का क्विज़</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">रोज़ एक सवाल — खबरों और सामान्य ज्ञान से।</p>
      </header>

      {!today ? (
        <EmptyState
          title="आज का सवाल अभी नहीं आया"
          hint="थोड़ी देर में फिर देखें।"
          action={{ href: localePath('/', lang), label: 'होम पर जाएँ' }}
        />
      ) : (
        <>
          <section className="railbox border-t-[3px] border-t-[var(--dawn3)]">
            <p className="mb-2 text-xs font-bold text-[var(--dawn3)]">{formatDate(today.date, lang)}</p>
            <QuizCard quiz={today} />
          </section>

          {earlier.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 border-b-2 border-[var(--fg)] pb-2 font-display text-xl font-bold">
                पिछले सवाल
              </h2>
              <div className="space-y-6">
                {earlier.map((q) => (
                  <div key={q.id} className="railbox">
                    <p className="mb-2 text-xs text-[var(--fg-faint)]">{formatDate(q.date, lang)}</p>
                    <QuizCard quiz={q} compact />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
