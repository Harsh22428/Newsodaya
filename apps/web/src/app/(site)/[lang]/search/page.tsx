import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ArticleCard, ShortNewsItem } from '@newsodaya/types'
import { isLang, localePath } from '@/lib/routing'
import { apiFetch } from '@/lib/session'
import { getConfig } from '@/lib/api'
import { SearchBox } from '@/components/formats/SearchBox'
import { ArticleRow } from '@/components/home'
import { FlashItem } from '@/components/shortnews'
import { Chip, EmptyState } from '@/components/ui'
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

  const config = hasQuery ? null : await getConfig(lang)
  const results = res?.ok ? res.data : { articles: [], shortNews: [] }
  const total = results.articles.length + results.shortNews.length

  return (
    <div className="wrap max-w-[760px] py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]">खोजें</h1>

      {/* A GET form underneath: shareable URLs, back-button works, and it
          functions with no JS at all. Suggestions are layered on top. */}
      <SearchBox
        action={localePath('/search', lang)}
        initial={term}
        lang={lang}
        autoFocus={!hasQuery}
      />

      {!hasQuery ? (
        // An empty search page is a dead end. What other readers are looking
        // for is the one useful thing to put on it.
        <div>
          <p className="text-sm text-[var(--fg-soft)]">कम से कम दो अक्षर लिखकर खोजें।</p>
          {config && config.trendingChips.length > 0 && (
            <div className="mt-7">
              <h2 className="mb-3 text-sm font-bold text-[var(--fg-soft)]">अभी ट्रेंडिंग</h2>
              <div className="flex flex-wrap gap-2">
                {config.trendingChips.map((t) => (
                  <Chip key={t.slug} href={localePath(`/tag/${t.slug}`, lang)}>
                    {t.name_hi}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>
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
