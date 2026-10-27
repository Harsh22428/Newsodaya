'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * The red ब्रेकिंग strip. Auto-rotates through live headlines.
 *
 * Respects prefers-reduced-motion by simply not rotating -- the first headline
 * stays put and remains a working link, which is the accessible outcome. A
 * fade or slide would be the wrong fix.
 */
export function BreakingTicker({ items }: { items: { href: string; title: string }[] }) {
  const [i, setI] = useState(0)
  const pathname = usePathname()

  useEffect(() => {
    if (items.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setI((n) => (n + 1) % items.length), 4000)
    return () => clearInterval(id)
  }, [items.length])

  const item = items[i] ?? items[0]
  if (!item) return null

  // Home already opens with the breaking box. Running the same headlines in
  // a red band two rows above it said everything twice and pushed the lead
  // story most of a phone screen down the page.
  if (pathname === '/' || pathname === '/en') return null

  return (
    // The red band stays full-bleed -- an inset breaking bar reads as a
    // component rather than an alert -- but its CONTENT sits on the same
    // gutter as the rest of the page, so on a wide screen the ब्रेकिंग tag
    // lines up with the masthead instead of floating at the window edge.
    <div className="tickerbar">
      <div className="wrap flex items-center gap-2.5">
        <span className="tag">ब्रेकिंग</span>
        {/* aria-live so a screen reader announces a rotation rather than
            silently swapping the text under the user. */}
        <Link
          href={item.href}
          className="line-clamp-1 min-w-0 flex-1 hover:underline"
          aria-live="polite"
        >
          {item.title}
        </Link>
      </div>
    </div>
  )
}
