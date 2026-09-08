'use client'

import { useEffect } from 'react'

/**
 * Publishes the sticky header's real height as `--header-h` on <html>.
 *
 * The header is 2-4 stacked rows: the top bar always, the section nav always,
 * the red ticker only when something is breaking, and the trending chips only
 * when there are any. Its height therefore differs page to page and, once the
 * nav row takes its coarse-pointer padding, device to device -- so anything
 * that has to clear it (the sticky rail, and any scroll-into-view target)
 * cannot use a hardcoded number without either overlapping or leaving a gap.
 *
 * A ResizeObserver rather than one measurement on mount: the ticker appears
 * and disappears as breaking news lands, and the row count changes on
 * client-side navigation between sections.
 */
export function HeaderOffset() {
  useEffect(() => {
    const el = document.querySelector('header')
    if (!el) return

    const apply = () => {
      document.documentElement.style.setProperty(
        '--header-h',
        `${Math.round(el.getBoundingClientRect().height) + 16}px`,
      )
    }

    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return null
}
