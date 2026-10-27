'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * The section nav.
 *
 * A client component for one reason: the header is rendered by the layout,
 * which does not know which page it is wrapping, so the "you are here" mark
 * was never set and होम stayed highlighted on every page of the site. The
 * path is the only thing that knows. An article at /crime/<slug> lights
 * क्राइम, because the first segment is the section.
 */
export function NavRow({
  items,
  homeHref,
  homeLabel,
}: {
  items: { slug: string; href: string; label: string }[]
  homeHref: string
  homeLabel: string
}) {
  const pathname = usePathname()
  const row = useRef<HTMLDivElement>(null)

  const path = pathname.startsWith('/en') ? pathname.slice(3) || '/' : pathname
  const first = path.split('/')[1] ?? ''
  const isHome = path === '/'

  // On a phone the row scrolls, and the active item can start off-screen --
  // a reader on खेल would see no highlight at all. Scrolls the ROW only:
  // scrollIntoView would also move the page.
  useEffect(() => {
    const el = row.current
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!el || !active) return
    const target = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2
    el.scrollTo({ left: Math.max(0, target) })
  }, [first])

  return (
    <div ref={row} className="navrow wrap-bleed">
      <Link href={homeHref} aria-current={isHome ? 'page' : undefined}>
        {homeLabel}
      </Link>
      {items.map((s) => (
        <Link key={s.slug} href={s.href} aria-current={first === s.slug ? 'page' : undefined}>
          {s.label}
        </Link>
      ))}
    </div>
  )
}
