'use client'

import { useEffect, useRef } from 'react'

/**
 * Server-side read tracking (PRD §9).
 *
 * This exists because ad blockers and low-end Androids eat 20-30% of GA4's
 * client events — undercounting exactly the audience we sell to advertisers.
 * Events go to our own endpoint instead, batched.
 *
 * Fires once per article on unload or when the tab is hidden, carrying dwell
 * time and whether the reader passed 80% scroll (the article_read_complete
 * threshold). sendBeacon so it survives the navigation that ends the read.
 */
export function ReadTracker({
  entityType,
  entityId,
  sectionId,
  cityId,
}: {
  entityType: 'article' | 'short-news' | 'public-report'
  entityId: number
  sectionId?: number | null
  cityId?: number | null
}) {
  const start = useRef(Date.now())
  const deepest = useRef(0)
  const sent = useRef(false)

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      if (max > 0) deepest.current = Math.max(deepest.current, h.scrollTop / max)
    }

    const flush = () => {
      if (sent.current) return
      sent.current = true

      const deviceId = getDeviceId()
      const payload = JSON.stringify({
        deviceId,
        events: [
          {
            entityType,
            entityId,
            sectionId: sectionId ?? undefined,
            cityId: cityId ?? undefined,
            dwellMs: Math.min(Date.now() - start.current, 3_600_000),
            completed: deepest.current >= 0.8,
          },
        ],
      })

      // sendBeacon survives the unload that a normal fetch would be killed by.
      navigator.sendBeacon?.('/api/events', new Blob([payload], { type: 'application/json' }))
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)

    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [entityType, entityId, sectionId, cityId])

  return null
}

/** Anonymous, per-browser. Not a login and never joined to one server-side. */
function getDeviceId(): string {
  const KEY = 'nd:device-id'
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(KEY, id)
  }
  return id
}
