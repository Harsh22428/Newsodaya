'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * The red Breaking News strip. Auto-rotates through live headlines.
 *
 * The whole strip opens the /breaking list, where each headline links on to
 * its story. It runs on every page, home included -- home no longer has a
 * breaking box of its own.
 *
 * Respects prefers-reduced-motion by simply not rotating -- the first headline
 * stays put and remains a working link, which is the accessible outcome. A
 * fade or slide would be the wrong fix.
 */
export function BreakingTicker({
  items,
  lang,
}: {
  items: { href: string; title: string }[]
  lang: Lang
}) {
  const [i, setI] = useState(0)

  useEffect(() => {
    if (items.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setI((n) => (n + 1) % items.length), 4000)
    return () => clearInterval(id)
  }, [items.length])

  const item = items[i] ?? items[0]
  if (!item) return null

  return (
    // The red band stays full-bleed -- an inset breaking bar reads as a
    // component rather than an alert -- but its CONTENT sits on the same
    // gutter as the rest of the page, so on a wide screen the tag lines up
    // with the masthead instead of floating at the window edge.
    <div className="tickerbar">
      {/* aria-live so a screen reader announces a rotation rather than
          silently swapping the text under the user. */}
      <Link
        href={localePath('/breaking', lang)}
        className="wrap group flex items-center gap-2.5"
        aria-live="polite"
      >
        <span className="tag" lang="en">
          Breaking News
        </span>
        <span className="line-clamp-1 min-w-0 flex-1 group-hover:underline">{item.title}</span>
        <span aria-hidden className="shrink-0 text-xs opacity-90">
          ▸
        </span>
      </Link>
    </div>
  )
}
