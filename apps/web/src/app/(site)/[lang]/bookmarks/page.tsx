import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import type { ArticleCard } from '@newsodaya/types'
import { isLang, localePath } from '@/lib/routing'
import { apiFetch, getCurrentUser } from '@/lib/session'
import { ArticleRow } from '@/components/home'
import { EmptyState } from '@/components/ui'

export const metadata: Metadata = {
  title: 'सेव की गई खबरें',
  robots: { index: false, follow: false },
}

export default async function BookmarksPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const user = await getCurrentUser()
  if (!user) redirect(localePath('/login?next=/bookmarks', lang))

  const res = await apiFetch<ArticleCard[]>('/me/bookmarks')
  const saved = res.ok ? res.data : []

  return (
    <div className="wrap max-w-[760px] py-8">
      <h1 className="mb-5 border-b-2 border-[var(--fg)] pb-3 font-display text-3xl font-bold tracking-[-0.015em]">
        सेव की गई खबरें
      </h1>

      {saved.length === 0 ? (
        <EmptyState
          title="अभी कोई खबर सेव नहीं की गई"
          hint="किसी खबर पर सेव का बटन दबाएँ — वह यहाँ दिखेगी और ऑफलाइन भी पढ़ी जा सकेगी।"
        />
      ) : (
        saved.map((a) => <ArticleRow key={a.id} article={a} lang={lang} />)
      )}
    </div>
  )
}
