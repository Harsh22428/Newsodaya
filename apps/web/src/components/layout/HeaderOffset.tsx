'use client'

import { useEffect } from 'react'

/**
 * Publishes the sticky header's measurements and the scroll direction.
 *
 *   --header-h     the sticky header's height, for anything that has to
 *                  clear it (the sticky rail, scroll-into-view targets)
 *   --masthead-h   the height of the logo row alone
 *   data-scrolldir "down" | "up" on <html>
 *
 * The last two exist for phones. The sticky header is the logo row plus the
 * section nav; on a phone that is a tenth of the screen held for the whole
 * read, on top of the bottom tab bar. Scrolling down slides the logo row out
 * and leaves the nav; any scroll up brings it back. CSS does the moving (see
 * `.siteheader` in globals.css) -- this only reports which way the reader is
 * going.
 *
 * A ResizeObserver rather than one measurement on mount: the row heights
 * change with the coarse-pointer padding and on rotation.
 */
export function HeaderOffset() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.siteheader')
    if (!el) return
    const root = document.documentElement

    const measure = () => {
      root.style.setProperty('--header-h', `${Math.round(el.getBoundingClientRect().height) + 16}px`)
      const mast = el.querySelector<HTMLElement>('[data-masthead]')
      if (mast) root.style.setProperty('--masthead-h', `${Math.round(mast.offsetHeight)}px`)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)

    let last = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        // 8px of slack so a thumb resting on the glass does not flap the
        // header, and nothing hides until the reader is clearly into the page.
        if (y > last + 8 && y > 240) root.dataset.scrolldir = 'down'
        else if (y < last - 8 || y <= 240) root.dataset.scrolldir = 'up'
        last = y
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return null
}
