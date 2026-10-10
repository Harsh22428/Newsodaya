import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getWebStories } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { WebStoryCardLink } from '@/components/formats'
import { EmptyState } from '@/components/ui'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'वेब स्टोरीज़',
  description: 'तस्वीरों और चंद शब्दों में खबरें — टैप करते जाएँ।',
  alternates: {
    canonical: '/web-stories',
    languages: { hi: '/web-stories', en: '/en/web-stories' },
  },
}

export default async function WebStoriesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const stories = await getWebStories({ lang, limit: 30 })

  return (
    <div className="wrap py-6">
      <header className="mb-6 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">वेब स्टोरीज़</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">
          तस्वीरों और चंद शब्दों में खबरें — टैप करते जाएँ।
        </p>
      </header>

      {stories.length === 0 ? (
        <EmptyState
          title="अभी कोई वेब स्टोरी नहीं है"
          hint="जल्द ही यहाँ नई स्टोरीज़ दिखेंगी।"
          action={{ href: localePath('/', lang), label: 'होम पर जाएँ' }}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {stories.map((s) => (
            <li key={s.id}>
              <WebStoryCardLink story={s} lang={lang} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
