import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ArticleCard, ShortNewsItem } from '@newsodaya/types'
import { isLang, localePath } from '@/lib/routing'
import { apiFetch } from '@/lib/session'
import { ArticleRow } from '@/components/home'
import { FlashItem } from '@/components/shortnews'
import { EmptyState } from '@/components/ui'
import { istDateKey } from '@/lib/format'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const metadata: Metadata = {
  title: 'खोजें',
  // Search result pages are the classic thin-content trap: unlimited URLs with
  // no original content on them. Never index them (ADSENSE §2).
  robots: { index: false, follow: true },
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ q?: string; city?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { q, city } = await searchParams

  const term = (q ?? '').trim()
  const hasQuery = term.length >= 2

  const res = hasQuery
    ? await apiFetch<{ query: string; articles: ArticleCard[]; shortNews: ShortNewsItem[] }>(
        `/search?q=${encodeURIComponent(term)}${city ? `&city=${city}` : ''}&lang=${lang}`,
      )
    : null

  const results = res?.ok ? res.data : { articles: [], shortNews: [] }
  const total = results.articles.length + results.shortNews.length

  return (
    <div className="wrap max-w-[760px] py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]">खोजें</h1>

      {/* A GET form: shareable URLs, back-button works, and it functions with
          no JS at all. */}
      <form action={localePath('/search', lang)} className="field mb-7 flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={term}
          minLength={2}
          required
          autoFocus={!hasQuery}
          aria-label="खबरें खोजें"
          placeholder="खबर, विषय या जगह खोजें…"
        />
        <button type="submit" className="btn btn-primary shrink-0 px-5">
          खोजें
        </button>
      </form>

      {!hasQuery ? (
        <p className="text-sm text-[var(--fg-soft)]">कम से कम दो अक्षर लिखकर खोजें।</p>
      ) : total === 0 ? (
        <EmptyState
          title={`"${term}" से कुछ नहीं मिला`}
          hint="दूसरे शब्दों से कोशिश करें, या सेक्शन से खबरें देखें।"
        />
      ) : (
        <>
          <p className="mb-5 text-sm text-[var(--fg-soft)]">
            "{term}" के लिए {total} परिणाम
          </p>

          {results.articles.length > 0 && (
            <section className="mb-9">
              <h2 className="mb-2 border-b-2 border-[var(--fg)] pb-2 font-display text-xl font-bold">
                खबरें
              </h2>
              {results.articles.map((a) => (
                <ArticleRow key={a.id} article={a} lang={lang} />
              ))}
            </section>
          )}

          {results.shortNews.length > 0 && (
            <section>
              <h2 className="mb-2 border-b-2 border-[var(--fg)] pb-2 font-display text-xl font-bold">
                शॉर्ट खबरें
              </h2>
              {results.shortNews.map((f) => (
                <FlashItem key={f.id} item={f} siteUrl={SITE_URL} dateKey={istDateKey()} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  )
}
