import Link from 'next/link'
import type { ShortNewsItem } from '@newsodaya/types'
import { ArticleImage, EditorialBadge } from '@/components/ui'
import { formatDate, formatTime } from '@/lib/format'
import { ShareRow } from '@/components/article/ShareRow'

/**
 * शॉर्ट खबरें (PRD §6.4), modelled on the News Flash pattern in the
 * competitor screenshots.
 *
 * Note what is NOT here: a link to a per-item page. A 60-word flash on its own
 * URL is textbook thin content and one of the four things flagged as likely to
 * get AdSense rejected (ADSENSE §2.2). These items exist only inside
 * /short-news/ and /short-news/<date>/, which are pages with thirty items on
 * them. Sharing targets the dated feed, not the item.
 */
export function FlashItem({
  item,
  siteUrl,
  dateKey,
}: {
  item: ShortNewsItem
  siteUrl: string
  dateKey: string
}) {
  return (
    <article className="flash">
      <time dateTime={item.publishedAt}>{formatTime(item.publishedAt)}</time>

      <div className="min-w-0 flex-1">
        <p className="text-base leading-body">
          {item.isEditorial && (
            <>
              <EditorialBadge /> <span> </span>
            </>
          )}
          {item.text}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {item.city && (
            <span className="text-xs font-bold text-[var(--dawn3)]">
              {item.city.name_hi ?? item.city.name_en}
            </span>
          )}
          <ShareRow
            url={`${siteUrl}/short-news/${dateKey}`}
            title={item.text.slice(0, 120)}
            compact
          />
        </div>
      </div>

      {item.image && (
        <div className="w-16 shrink-0 xs:w-20 sm:w-24">
          <ArticleImage image={item.image} ratio="1/1" sizes="(max-width: 480px) 80px, 96px" />
        </div>
      )}
    </article>
  )
}

export function FlashHeader({
  date,
  dates,
}: {
  date: string
  dates: { day: string; count: number }[]
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--fg)] pb-3">
      <h1 className="font-display text-2xl font-bold tracking-[-0.015em]">
        शॉर्ट खबरें — {formatDate(date)}
      </h1>

      {dates.length > 0 && (
        <nav aria-label="पिछले दिन" className="flex items-center gap-2 text-sm">
          <span className="text-[var(--fg-faint)]">पिछले दिन:</span>
          {dates.slice(0, 5).map((d) => (
            <Link
              key={d.day}
              href={`/short-news/${d.day}`}
              className="rounded-md border border-[var(--border)] px-2 py-1 hover:border-[var(--dawn2)]"
            >
              {formatDate(d.day).replace(/ \d{4}$/, '')}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}

/**
 * कार्ड व्यू — one flash per screen, flicked vertically.
 *
 * The format a 60-word flash was made for: nothing else on the screen, the
 * next one a thumb-flick away. It is a view of the same list at the same
 * URL (`?view=cards`), not a second page, so the no-per-item-URL rule in the
 * comment at the top of this file still holds.
 */
export function ShortNewsDeck({
  items,
  siteUrl,
  dateKey,
}: {
  items: ShortNewsItem[]
  siteUrl: string
  dateKey: string
}) {
  return (
    <div className="deck" tabIndex={0} aria-label="शॉर्ट खबरें, कार्ड व्यू">
      {items.map((f, i) => (
        <article key={f.id}>
          {f.image && (
            <ArticleImage
              image={f.image}
              ratio="16/9"
              sizes="(max-width: 760px) 100vw, 760px"
              className="rounded-none"
            />
          )}
          <div className="flex min-h-0 flex-1 flex-col p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-[var(--dawn3)]">
              <time dateTime={f.publishedAt}>{formatTime(f.publishedAt)}</time>
              {f.city && (
                <span className="font-normal text-[var(--fg-faint)]">
                  · {f.city.name_hi ?? f.city.name_en}
                </span>
              )}
              <span className="ml-auto font-normal text-[var(--fg-faint)] tabular-nums">
                {i + 1}/{items.length}
              </span>
            </p>
            <p className="mt-3 flex-1 overflow-y-auto text-xl leading-[1.6]">
              {f.isEditorial && (
                <>
                  <EditorialBadge />{' '}
                </>
              )}
              {f.text}
            </p>
            <div className="mt-4">
              <ShareRow url={`${siteUrl}/short-news/${dateKey}`} title={f.text.slice(0, 120)} compact />
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

/**
 * The phone teaser: flashes as cards to flick through.
 *
 * A 60-word flash is the one format on the site that is complete on a single
 * card, so on a phone it gets a card and a thumb gesture rather than five
 * clamped lines in a list. Each card is 80% of the screen so the edge of the
 * next one shows -- that sliver is what says the row moves.
 */
export function ShortNewsRail({ items, href }: { items: ShortNewsItem[]; href: string }) {
  if (!items.length) return null
  return (
    <ul className="hscroll wrap-bleed">
      {items.slice(0, 8).map((f) => (
        <li key={f.id} className="w-[80%] max-w-[320px]">
          <Link href={href} className="railbox flex h-full flex-col gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-[var(--dawn3)]">
              <time dateTime={f.publishedAt}>{formatTime(f.publishedAt)}</time>
              {f.city && (
                <span className="font-normal text-[var(--fg-faint)]">
                  · {f.city.name_hi ?? f.city.name_en}
                </span>
              )}
            </span>
            <span className="line-clamp-6 text-base leading-normal">
              {f.isEditorial && <EditorialBadge />} {f.text}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The home-page teaser: last 5 flashes + "और भी ▸". */
export function ShortNewsPreview({ items }: { items: ShortNewsItem[] }) {
  if (!items.length) return null
  return (
    <ul className="divide-y divide-[var(--border)]">
      {items.slice(0, 5).map((f) => (
        <li key={f.id} className="flex gap-3 py-3">
          <time
            dateTime={f.publishedAt}
            className="shrink-0 text-sm font-semibold text-[var(--dawn3)] tabular-nums"
          >
            {formatTime(f.publishedAt)}
          </time>
          <p className="line-clamp-2 text-sm">
            {f.isEditorial && <EditorialBadge />} {f.text}
          </p>
        </li>
      ))}
    </ul>
  )
}
