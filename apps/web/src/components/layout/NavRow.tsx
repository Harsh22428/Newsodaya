'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Lang } from '@/lib/i18n'
import { NavPreview, type PreviewStory } from './NavPreview'

type Item = { slug: string; href: string; label: string }

/**
 * Nav items whose page is not a list of articles -- a product with its own
 * layout (राशिफल, short news, Public Report, web stories, trending chips).
 * There is nothing article-shaped to preview, so they stay plain links.
 */
const NO_PREVIEW = new Set(['web-stories', 'rashifal', 'short-news', 'public-report', 'trending'])

/** Long enough that sweeping the pointer across the bar opens nothing. */
const OPEN_DELAY = 150
/** Long enough to cross from the link down into the panel. */
const CLOSE_DELAY = 200

/** Mouse and a wide screen: the only place a hover panel makes sense. */
const canPreview = () =>
  window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches

/**
 * The section nav.
 *
 * A client component for two reasons. The header is rendered by the layout,
 * which does not know which page it is wrapping, so the "you are here" mark
 * was never set and होम stayed highlighted on every page of the site -- the
 * path is the only thing that knows. An article at /crime/<slug> lights
 * क्राइम, because the first segment is the section.
 *
 * And on desktop, hovering an item opens NavPreview with that section's top
 * stories. Stories are fetched when the pointer arrives, before the open
 * delay runs out, and kept for the visit, so the panel usually opens full.
 */
export function NavRow({
  items,
  homeHref,
  homeLabel,
  lang,
}: {
  items: Item[]
  homeHref: string
  homeLabel: string
  lang: Lang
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

  // ------------------------------------------------------------- preview

  const [open, setOpen] = useState<Item | null>(null)
  const [stories, setStories] = useState<Record<string, PreviewStory[]>>({})
  const requested = useRef(new Set<string>())
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const load = useCallback(
    (slug: string) => {
      if (requested.current.has(slug)) return
      requested.current.add(slug)
      fetch(`/api/nav-preview?slug=${encodeURIComponent(slug)}&lang=${lang}`)
        .then((r) => r.json() as Promise<{ data?: PreviewStory[] }>)
        .then((j) => setStories((s) => ({ ...s, [slug]: j.data ?? [] })))
        .catch(() => setStories((s) => ({ ...s, [slug]: [] })))
    },
    [lang],
  )

  const enter = (item: Item) => {
    if (NO_PREVIEW.has(item.slug) || !canPreview()) return
    clearTimeout(closeTimer.current)
    clearTimeout(openTimer.current)
    load(item.slug)
    // Already open: moving along the bar switches at once, like a menu bar.
    if (open) setOpen(item)
    else openTimer.current = setTimeout(() => setOpen(item), OPEN_DELAY)
  }

  const leave = () => {
    clearTimeout(openTimer.current)
    closeTimer.current = setTimeout(() => setOpen(null), CLOSE_DELAY)
  }

  const close = () => {
    clearTimeout(openTimer.current)
    clearTimeout(closeTimer.current)
    setOpen(null)
  }

  // A click navigates; the panel must not survive onto the next page.
  useEffect(close, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(
    () => () => {
      clearTimeout(openTimer.current)
      clearTimeout(closeTimer.current)
    },
    [],
  )

  // A section with nothing published gets no panel rather than an empty one.
  const openStories = open ? (stories[open.slug] ?? null) : null
  const showPanel = open && (openStories === null || openStories.length > 0)

  const all: Item[] = [{ slug: 'home', href: homeHref, label: homeLabel }, ...items]

  return (
    <>
      <div ref={row} className="navrow wrap-bleed" onPointerLeave={leave}>
        {all.map((s) => (
          <Link
            key={s.slug}
            href={s.href}
            aria-current={(s.slug === 'home' ? isHome : first === s.slug) ? 'page' : undefined}
            data-preview={showPanel && open?.slug === s.slug ? '' : undefined}
            onPointerEnter={(e) => e.pointerType === 'mouse' && enter(s)}
            onClick={close}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {showPanel && (
        <div
          className="navpreview absolute inset-x-0 top-full z-30 border-b border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] max-lg:hidden"
          onPointerEnter={() => clearTimeout(closeTimer.current)}
          onPointerLeave={leave}
        >
          <NavPreview label={open.label} href={open.href} lang={lang} stories={openStories} />
        </div>
      )}
    </>
  )
}
