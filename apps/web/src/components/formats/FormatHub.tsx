import Link from 'next/link'
import type { ArticleCard as Card } from '@newsodaya/types'
import { ArticleCard } from '@/components/home'
import { ArticleImage, EmptyState, Kicker } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * The listing page for one format: /video and /photos.
 *
 * One large card for the newest, then a grid. The page-two link is a plain
 * URL for the same reason it is on section pages: each page is cacheable and
 * crawlable.
 */
export function FormatHub({
  title,
  intro,
  path,
  format,
  articles,
  nextCursor,
  cursor,
  lang,
  emptyTitle,
}: {
  title: string
  intro: string
  path: string
  format: 'video' | 'photo'
  articles: Card[]
  nextCursor: string | null
  cursor?: string
  lang: Lang
  emptyTitle: string
}) {
  // Page two onwards is all grid: the big card belongs to the newest item.
  const lead = cursor ? undefined : articles[0]
  const grid = cursor ? articles : articles.slice(1)

  return (
    <div className="wrap py-6">
      <header className="mb-6 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">{title}</h1>
        <p className="mt-1 text-sm text-[var(--fg-soft)]">{intro}</p>
      </header>

      {articles.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          hint="जैसे ही कुछ प्रकाशित होगा, यहाँ दिखेगा।"
          action={{ href: localePath('/', lang), label: 'होम पर जाएँ' }}
        />
      ) : (
        <>
          {lead && (
            <article className="mb-9 grid gap-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-center">
              <Link href={localePath(lead.href, lang)} className="group block">
                <ArticleImage
                  image={lead.heroImage}
                  ratio="16/9"
                  priority
                  sizes="(max-width: 767px) 100vw, 700px"
                  format={format}
                  duration={lead.videoDuration}
                />
              </Link>
              <div>
                <Link href={localePath(lead.href, lang)} className="group">
                  <h2 className="font-display text-2xl leading-tight font-bold tracking-[-0.015em] text-balance group-hover:text-[var(--dawn3)] md:text-3xl">
                    {lead.title}
                  </h2>
                </Link>
                {lead.standfirst && (
                  <p className="mt-2.5 line-clamp-3 text-base text-[var(--fg-soft)]">{lead.standfirst}</p>
                )}
                <div className="mt-2.5">
                  <Kicker
                    section={lead.section?.name_hi}
                    city={lead.city?.name_hi ?? lead.city?.name_en}
                    publishedAt={lead.publishedAt}
                    lang={lang}
                  />
                </div>
              </div>
            </article>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
            {grid.map((a) => (
              <ArticleCard key={a.id} article={a} lang={lang} />
            ))}
          </div>
        </>
      )}

      {(cursor || nextCursor) && (
        <nav
          aria-label="और पेज"
          className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5"
        >
          {cursor ? (
            <Link href={localePath(path, lang)} className="btn btn-ghost px-4 py-2.5 text-sm">
              <span aria-hidden>◂</span> सबसे नए
            </Link>
          ) : (
            <span />
          )}
          {nextCursor && (
            <Link
              href={`${localePath(path, lang)}?cursor=${encodeURIComponent(nextCursor)}`}
              rel="next"
              className="btn btn-primary px-4 py-2.5 text-sm"
            >
              और देखें <span aria-hidden>▸</span>
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
