'use client'

import Link from 'next/link'
import type { ImageVariants } from '@newsodaya/types'
import { ArticleImage, ChevronBullet } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'
import { timeAgo } from '@/lib/format'

/** The trimmed card /api/nav-preview returns. */
export type PreviewStory = {
  id: string | number
  href: string
  title: string
  heroImage: ImageVariants | null
  section: string | null
  city: string | null
  publishedAt: string
  format?: string | null
  videoDuration?: string | null
}

/**
 * The hover panel under the section nav: four photo cards for the section's
 * top stories, and a rail with the section name, the next four headlines and
 * a way into the full section. The ABP-style mega menu, in this site's type.
 *
 * Presentational only -- NavRow owns opening, closing and fetching.
 * `stories === null` is the loading state.
 */
export function NavPreview({
  label,
  href,
  lang,
  stories,
}: {
  label: string
  href: string
  lang: Lang
  stories: PreviewStory[] | null
}) {
  const cards = stories?.slice(0, 4) ?? []
  const more = stories?.slice(4, 8) ?? []

  return (
    <div className="wrap grid grid-cols-[13rem_1fr] gap-8 py-6 xl:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col border-r border-[var(--border)] pr-6">
        <p className="kicker mb-1 text-[var(--dawn3)]">{lang === 'en' ? 'Top stories' : 'टॉप खबरें'}</p>
        <h2 className="font-display text-2xl leading-tight font-bold tracking-[-0.015em]">{label}</h2>

        {more.length > 0 && (
          <ul className="mt-4 space-y-2.5">
            {more.map((s) => (
              <li key={s.id} className="flex gap-1.5 text-sm leading-snug">
                <ChevronBullet className="text-[var(--dawn3)]" />
                <Link
                  href={localePath(s.href, lang)}
                  className="line-clamp-2 hover:text-[var(--dawn3)]"
                >
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href={href}
          className="group/all mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-[var(--dawn3)]"
        >
          {lang === 'en' ? `All ${label}` : `सभी ${label} खबरें`}
          <span aria-hidden className="transition-transform group-hover/all:translate-x-0.5">
            →
          </span>
        </Link>
      </aside>

      {stories === null ? (
        <ul className="grid grid-cols-4 gap-5" aria-busy="true" aria-label="लोड हो रहा है">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i}>
              <div className="aspect-video animate-pulse rounded-md bg-[var(--surface2)]" />
              <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-[var(--surface2)]" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-[var(--surface2)]" />
              <div className="mt-1.5 h-4 w-4/5 animate-pulse rounded bg-[var(--surface2)]" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-4 gap-5">
          {cards.map((s) => (
            <li key={s.id}>
              <Link href={localePath(s.href, lang)} className="group block">
                <ArticleImage
                  image={s.heroImage}
                  ratio="16/9"
                  sizes="(max-width: 1279px) 22vw, 280px"
                  format={s.format}
                  duration={s.videoDuration}
                  label={s.section}
                />
                <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--fg-faint)]">
                  {(s.city ?? s.section) && (
                    <span className="font-semibold text-[var(--dawn3)]">{s.city ?? s.section}</span>
                  )}
                  {(s.city ?? s.section) && <span aria-hidden>·</span>}
                  <time dateTime={s.publishedAt}>{timeAgo(s.publishedAt, lang)}</time>
                </p>
                <h3 className="mt-1 line-clamp-3 text-base leading-snug font-semibold group-hover:text-[var(--dawn3)]">
                  {s.title}
                </h3>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
