'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Ad container with a reserved height.
 *
 * This is the most important component in the app and the rule is simple: the
 * box occupies its full height from first paint, whether an ad loads, fails,
 * or is switched off entirely. CLS from ads is the single biggest reason
 * Indian publishers fail Core Web Vitals (PRD §10, ADSENSE §3.3, design
 * non-negotiable #1), and it is the thing the competitor screenshots get
 * wrong.
 *
 * Consequences of that rule, all deliberate:
 *   - `height`, never `min-height`.
 *   - The placeholder renders at the same height as a real ad would.
 *   - Lazy loading fills a box that already exists; it never creates one.
 */

export const AD_SIZES = {
  '300x250': { w: 300, h: 250 },
  '336x280': { w: 336, h: 280 },
  '728x90': { w: 728, h: 90 },
  '320x50': { w: 320, h: 50 },
  '320x100': { w: 320, h: 100 },
  'in-article': { w: 0, h: 280 },
} as const

export type AdSize = keyof typeof AD_SIZES

export interface AdSlotProps {
  /** Where this slot sits, e.g. home-atf. Used as the ad-unit key. */
  placement: string
  size: AdSize
  className?: string
  /** Sponsored labelling is required by Google policy and by PRD §10. */
  label?: string
  /** Draw the placeholder even with ads off. Only the kitchen sink sets it. */
  preview?: boolean
}

export function AdSlot({
  placement,
  size,
  className = '',
  label = 'विज्ञापन',
  preview = false,
}: AdSlotProps) {
  const { w, h } = AD_SIZES[size]
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true'

  useEffect(() => {
    if (!enabled || inView) return
    const el = ref.current
    if (!el) return

    // 200px rootMargin: start loading just before the slot scrolls in, so the
    // ad is there by the time the reader arrives without loading everything
    // above the fold at once.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [enabled, inView])

  useEffect(() => {
    if (!enabled || !inView) return
    try {
      // AdSense's queue. Pushing is a no-op until its script loads.
      const w = window as unknown as { adsbygoogle?: unknown[] }
      ;(w.adsbygoogle = w.adsbygoogle ?? []).push({})
    } catch {
      // A failed ad must never break the page.
    }
  }, [enabled, inView])

  // With ads off the slot is absent, not empty. There is no ad account yet,
  // and a page of dashed "विज्ञापन" boxes makes a live site read as a mockup.
  // Absent on every load means nothing shifts; the reserved height below
  // comes back in the same release that turns ads on.
  if (!enabled && !preview) return null

  return (
    <div
      ref={ref}
      className={className}
      // Height is inline and unconditional. Putting it in a class risks it
      // being purged or overridden; putting it in state risks it being 0 on
      // first paint. Neither is acceptable here.
      style={{ height: h, maxWidth: w || undefined, marginInline: w ? 'auto' : undefined }}
      data-ad-placement={placement}
      aria-label={label}
    >
      {enabled && inView ? (
        <ins
          className="adsbygoogle block h-full w-full"
          data-ad-client={process.env.NEXT_PUBLIC_ADSENSE_CLIENT}
          data-ad-slot={placement}
          data-full-width-responsive="true"
        />
      ) : (
        <div className="adslot h-full w-full">
          <span className="text-center">
            {label}
            <small className="block normal-case tracking-normal opacity-70">
              {w ? `${w} × ${h}` : `${h}px`}
            </small>
          </span>
        </div>
      )}
    </div>
  )
}
