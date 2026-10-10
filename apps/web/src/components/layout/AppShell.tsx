'use client'

import { useEffect, useState } from 'react'

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const READS_KEY = 'nd:reads'
const ASKED_KEY = 'nd:push-asked'

/** VAPID keys are URL-safe base64; pushManager wants the raw bytes. */
function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/**
 * Registers the service worker, and -- once -- asks about notifications.
 *
 * The ask is a strip of our own, never the browser's permission dialog on
 * arrival. Five of the eight sites in docs/ui-review put a sheet over the
 * first screen; a reader who has seen nothing yet has no reason to say yes,
 * and a "Block" there is permanent. So:
 *
 *   - nothing until the reader has opened two stories on this device
 *   - our strip first; the browser dialog only after a tap on "हाँ"
 *   - "अभी नहीं" is remembered and the strip does not come back
 *   - no VAPID key configured, no strip at all
 *
 * Reads are counted by <CountRead>, which article pages render.
 */
export function AppShell({ citySlug }: { citySlug?: string | null }) {
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    // After load: registering must never compete with the page's own requests.
    const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {})
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  useEffect(() => {
    const check = () => {
      try {
        const reads: number[] = JSON.parse(localStorage.getItem(READS_KEY) ?? '[]')
        setAsk(
          Boolean(VAPID) &&
            'PushManager' in window &&
            'Notification' in window &&
            Notification.permission === 'default' &&
            !localStorage.getItem(ASKED_KEY) &&
            reads.length >= 2,
        )
      } catch {
        // Storage blocked: never ask.
      }
    }
    check()
    window.addEventListener('nd:read', check)
    return () => window.removeEventListener('nd:read', check)
  }, [])

  if (!ask) return null

  const dismiss = () => {
    localStorage.setItem(ASKED_KEY, '1')
    setAsk(false)
  }

  const accept = async () => {
    setBusy(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted' && VAPID) {
        const reg = await navigator.serviceWorker.ready
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(VAPID),
        })
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...sub.toJSON(), citySlug: citySlug ?? undefined }),
        })
      }
    } catch {
      // A failed subscription is not worth an error message; the reader can
      // enable notifications from the browser later.
    }
    dismiss()
  }

  return (
    <div
      role="dialog"
      aria-label="नोटिफिकेशन"
      className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-[520px] items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[var(--shadow)] md:bottom-5"
    >
      <p className="min-w-0 flex-1 text-sm leading-snug">
        <b className="block">बड़ी खबर सबसे पहले पाएँ?</b>
        <span className="text-[var(--fg-soft)]">दिन में गिनी-चुनी सूचनाएँ, जब चाहें बंद करें।</span>
      </p>
      <button type="button" onClick={dismiss} className="btn btn-ghost px-3 py-2 text-sm">
        अभी नहीं
      </button>
      <button type="button" onClick={accept} disabled={busy} className="btn btn-primary px-3 py-2 text-sm">
        हाँ
      </button>
    </div>
  )
}

/** Marks one story as opened on this device. Rendered by article pages. */
export function CountRead({ articleId }: { articleId: number }) {
  useEffect(() => {
    try {
      const reads: number[] = JSON.parse(localStorage.getItem(READS_KEY) ?? '[]')
      if (!reads.includes(articleId)) {
        localStorage.setItem(READS_KEY, JSON.stringify([...reads, articleId].slice(-20)))
        window.dispatchEvent(new Event('nd:read'))
      }
    } catch {
      // Storage blocked: nothing to count.
    }
  }, [articleId])
  return null
}
