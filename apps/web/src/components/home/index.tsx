import Link from 'next/link'
import type { ArticleCard as Card, BreakingLine } from '@newsodaya/types'
import { ArticleImage, Kicker } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * Home-screen blocks, in the order the sketch specifies (PRD §6.2):
 * breaking box → ad → lead → card grid → city strip → short news → राशिफल.
 */

/**
 * The red bordered box. The sketch is explicit: "6 लाइन होगी".
 *
 * It renders six ROWS regardless of how many stories exist -- the empty ones
 * are dashes. A box that grows from three lines to six as stories land is a
 * layout shift on the highest-value block on the page, which is exactly what
 * the reserved-height rule exists to prevent.
 */
export function BreakingBox({ items, lang }: { items: BreakingLine[]; lang: Lang }) {
  const rows = Array.from({ length: 6 }, (_, i) => items[i] ?? null)

  return (
    <section className="breakingbox" aria-labelledby="breaking-heading">
      <header>
        <h2 id="breaking-heading" className="flex items-center gap-2">
          <span className="livedot" aria-hidden />
          ब्रेकिंग न्यूज़
        </h2>
        {/* Count, not a bare bullet. It tells the reader whether the box is
            worth scanning before they scan it. */}
        <span className="tabular text-[11px] opacity-90">
          {items.length > 0 ? `${items.length} लाइव` : 'शांत'}
        </span>
      </header>
      <ol className="px-1 py-1">
        {rows.map((item, i) => (
          <li key={item?.id ?? `empty-${i}`} className="flex items-baseline gap-2 px-3 py-2">
            <span aria-hidden className="text-xs font-bold text-[var(--breaking)]">
              ▸
            </span>
            {item ? (
              <Link
                href={localePath(item.href, lang)}
                className="line-clamp-1 flex-1 text-[15px] hover:underline"
              >
                {item.title}
              </Link>
            ) : (
              <span className="flex-1 text-[15px] text-[var(--fg-faint)]" aria-hidden>
                —
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * Full-width hero. `priority` on the image because this is the LCP element.
 *
 * The section label sits ON the photo rather than above the headline. It is
 * the only place on the page where an overlay is worth the contrast risk: the
 * lead is the one story whose "which desk is this from" the reader wants
 * before they have read a word, and putting it inline would add a fourth
 * horizontal band between the image and the headline.
 */
export function LeadStory({ article, lang }: { article: Card; lang: Lang }) {
  const section = article.section?.name_hi

  return (
    <article>
      <Link href={localePath(article.href, lang)} className="group block">
        <div className="relative">
          <ArticleImage
            image={article.heroImage}
            ratio="16/9"
            priority
            sizes="(max-width: 720px) 100vw, 760px"
          />
          {section && (
            <span className="absolute top-3 left-3 rounded-xs bg-[var(--dawn3)] px-2 py-1 text-xs font-bold tracking-[var(--tracking-label)] text-white uppercase">
              {section}
            </span>
          )}
        </div>
        <h2 className="mt-3 font-display text-3xl leading-tight font-bold tracking-[-0.015em] text-balance group-hover:text-[var(--dawn3)] md:text-4xl">
          {article.title}
        </h2>
      </Link>
      {article.standfirst && (
        <p className="mt-2 line-clamp-2 text-lg text-[var(--fg-soft)]">{article.standfirst}</p>
      )}
      <div className="mt-2.5">
        {/* No `section` here -- it is already on the photo above, and the same
            word twice in 40px of vertical space reads as a bug. */}
        <Kicker
          city={article.city?.name_hi ?? article.city?.name_en}
          author={article.author?.displayName}
          publishedAt={article.publishedAt}
          lang={lang}
        />
      </div>
    </article>
  )
}

/** Feed card. 4:3 on mobile per the sketch's 2-column grid. */
export function ArticleCard({
  article,
  lang,
  ratio = '4/3',
}: {
  article: Card
  lang: Lang
  ratio?: '16/9' | '4/3' | '1/1'
}) {
  return (
    <article>
      <Link href={localePath(article.href, lang)} className="group block">
        <ArticleImage
          image={article.heroImage}
          ratio={ratio}
          sizes="(max-width: 560px) 45vw, (max-width: 960px) 30vw, 300px"
        />
        <h3 className="mt-2.5 line-clamp-3 font-display text-base leading-snug font-bold tracking-[-0.01em] group-hover:text-[var(--dawn3)]">
          {article.title}
        </h3>
      </Link>
      <div className="mt-1.5">
        <Kicker
          section={article.section?.name_hi}
          city={article.city?.name_hi ?? article.city?.name_en}
          publishedAt={article.publishedAt}
          lang={lang}
        />
      </div>
    </article>
  )
}

/** A horizontal row card, for list contexts where an image column reads better. */
export function ArticleRow({ article, lang }: { article: Card; lang: Lang }) {
  return (
    <article className="flex gap-3 border-b border-[var(--border)] py-4 last:border-0">
      <div className="w-28 shrink-0 sm:w-36">
        <Link href={localePath(article.href, lang)}>
          <ArticleImage image={article.heroImage} ratio="4/3" sizes="144px" />
        </Link>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={localePath(article.href, lang)} className="group">
          <h3 className="line-clamp-2 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn3)] sm:text-lg">
            {article.title}
          </h3>
        </Link>
        {article.standfirst && (
          <p className="mt-1 line-clamp-2 text-sm text-[var(--fg-soft)]">{article.standfirst}</p>
        )}
        <div className="mt-1.5">
          <Kicker
            section={article.section?.name_hi}
            city={article.city?.name_hi ?? article.city?.name_en}
            publishedAt={article.publishedAt}
            lang={lang}
          />
        </div>
      </div>
    </article>
  )
}

/** 2 columns on mobile, 3 from tablet up — the sketch's 3×2 grid. */
export function CardGrid({ articles, lang }: { articles: Card[]; lang: Lang }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3">
      {articles.map((a) => (
        <ArticleCard key={a.id} article={a} lang={lang} />
      ))}
    </div>
  )
}

/** Inline prompt when no city is chosen — the local-first hook (PRD §6.2). */
export function CityPrompt({ lang }: { lang: Lang }) {
  return (
    <Link
      href={localePath('/city', lang)}
      className="group relative block overflow-hidden rounded-lg bg-linear-[135deg,var(--indigo),var(--dawn3)] px-5 py-6 text-white"
    >
      {/* A sunrise arc, echoing the सच की पहली किरण tagline. Pure CSS, so it
          costs nothing and never fails to load. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -bottom-16 h-44 w-44 rounded-full bg-[var(--dawn1)]/25 blur-xl"
      />
      <p className="relative font-display text-xl font-bold">अपना शहर चुनें</p>
      <p className="relative mt-1 text-sm opacity-90">
        अपने शहर और ज़िले की खबरें सबसे ऊपर देखें।
      </p>
      <span className="relative mt-3 inline-block rounded-md bg-white/20 px-3 py-1.5 text-sm font-semibold transition-colors group-hover:bg-white/30">
        शहर चुनें <span aria-hidden>▸</span>
      </span>
    </Link>
  )
}
