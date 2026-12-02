'use client'

import { useRef } from 'react'
import Link from 'next/link'
import type { ArticleCard } from '@newsodaya/types'
import { ArticleImage } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'

type RailStory = Pick<ArticleCard, 'id' | 'href' | 'title' | 'heroImage' | 'section' | 'format'>

export function EditorialRail({ title, articles, lang }: {
  title: string
  articles: RailStory[]
  lang: Lang
}) {
  const rail = useRef<HTMLUListElement>(null)
  if (!articles.length) return null

  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <span className="h-3 w-3 rounded-sm bg-[var(--breaking)]" aria-hidden />
          {title}
        </h2>
        <div className="flex gap-2">
          {([-1, 1] as const).map((direction) => (
            <button key={direction} type="button"
              aria-label={direction === -1 ? 'पिछले कार्ड' : 'अगले कार्ड'}
              className="grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] hover:bg-[var(--bg-alt)]"
              onClick={() => rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>
              <span aria-hidden>{direction === -1 ? '‹' : '›'}</span>
            </button>
          ))}
        </div>
      </div>
      <ul ref={rail} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
        {articles.map((article) => (
          <li key={article.id} className="w-[68vw] max-w-[230px] shrink-0 snap-start sm:w-[210px]">
            <Link href={localePath(article.href, lang)} className="group relative block aspect-[9/16] overflow-hidden rounded-md bg-[var(--fg)] text-[var(--bg)]">
              <div className="absolute inset-0 [&>div]:h-full [&>div]:rounded-none">
                <ArticleImage image={article.heroImage} sizes="230px" label={article.section?.name_hi} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                {article.format === 'video' && (
                  <span className="mb-3 ml-auto grid h-9 w-9 place-items-center rounded-full bg-[var(--breaking)]" aria-label="वीडियो">
                    <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden><path d="M2 1v14l11-7Z" fill="currentColor" /></svg>
                  </span>
                )}
                <h3 className="line-clamp-4 font-display text-lg font-bold leading-snug group-hover:underline">{article.title}</h3>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
