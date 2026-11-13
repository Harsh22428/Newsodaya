import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getBreaking } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { BreakingBox } from '@/components/home'
import { EmptyState } from '@/components/ui'

export const revalidate = 30

export const metadata: Metadata = {
  title: 'Breaking News',
  description: 'अभी की सबसे बड़ी खबरें, एक जगह।',
  alternates: { canonical: '/breaking', languages: { hi: '/breaking', en: '/en/breaking' } },
}

/**
 * Every live breaking story, newest first. The red ticker in the header opens
 * this page; each row opens its story. Breaking lines are published articles
 * flagged `isBreaking`, so every row has a story behind it.
 */
export default async function BreakingPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const items = await getBreaking(lang, 30)

  return (
    <div className="wrap max-w-3xl py-6">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]" lang="en">
        Breaking News
      </h1>
      {items.length > 0 ? (
        <BreakingBox items={items} lang={lang} />
      ) : (
        <EmptyState
          title="अभी कोई ब्रेकिंग खबर नहीं है"
          hint="बड़ी खबर आते ही यहाँ दिखेगी।"
          action={{ href: localePath('/', lang), label: 'होम पर जाएँ' }}
        />
      )}
    </div>
  )
}
