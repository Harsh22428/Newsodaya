'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Avatar } from '@/components/ui'
import { formatDate } from '@/lib/format'

/** Thin progress bar. Cheap engagement signal, and the sketch asks for it. */
export function ReadingProgress() {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      setPct(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className="sticky top-0 z-50 h-0.5 bg-[var(--border)]"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="पढ़ने की प्रगति"
    >
      <div className="h-full bg-[var(--dawn3)]" style={{ width: `${pct}%` }} />
    </div>
  )
}

/**
 * A− A A+ text size control.
 *
 * Writes --reader-scale on <html>; only .prose-hi multiplies its font-size by
 * it, so the chrome stays put while the body text grows. Persisted, because a
 * reader who needs larger text needs it on every article, not just this one.
 */
const SCALES = [0.9, 1, 1.15, 1.3] as const

export function TextSizeControl() {
  const [idx, setIdx] = useState(1)

  useEffect(() => {
    const saved = Number(localStorage.getItem('nd:reader-scale'))
    const found = SCALES.findIndex((s) => s === saved)
    if (found >= 0) setIdx(found)
  }, [])

  useEffect(() => {
    const scale = SCALES[idx] ?? 1
    document.documentElement.style.setProperty('--reader-scale', String(scale))
    localStorage.setItem('nd:reader-scale', String(scale))
  }, [idx])

  return (
    <div className="flex items-center gap-1" role="group" aria-label="टेक्स्ट का आकार">
      <button
        type="button"
        onClick={() => setIdx((i) => Math.max(0, i - 1))}
        disabled={idx === 0}
        className="btn btn-ghost px-2.5 py-1 text-sm disabled:opacity-40"
        aria-label="छोटा करें"
      >
        A−
      </button>
      <button
        type="button"
        onClick={() => setIdx(1)}
        className="btn btn-ghost px-2.5 py-1 text-sm"
        aria-label="सामान्य आकार"
      >
        A
      </button>
      <button
        type="button"
        onClick={() => setIdx((i) => Math.min(SCALES.length - 1, i + 1))}
        disabled={idx === SCALES.length - 1}
        className="btn btn-ghost px-2.5 py-1 text-sm disabled:opacity-40"
        aria-label="बड़ा करें"
      >
        A+
      </button>
    </div>
  )
}

/**
 * Byline linking to the author page.
 *
 * Real bylines with an India-based bio are one of the strongest Discover
 * signals available to a new brand (ARCHITECTURE.md §6), which is why the
 * author is a required field on every article rather than free text.
 */
export function Byline({
  author,
  publishedAt,
  updatedAt,
}: {
  author?: { slug: string; displayName: string; designation?: string | null; photoUrl?: string | null } | null
  publishedAt: string
  updatedAt?: string | null
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--fg-soft)]">
      {author && (
        <Link href={`/author/${author.slug}`} className="flex items-center gap-2 hover:text-[var(--fg)]">
          <Avatar src={author.photoUrl} name={author.displayName} size={32} />
          <span>
            <span className="block font-semibold text-[var(--fg)]">{author.displayName}</span>
            {author.designation && <span className="block text-xs">{author.designation}</span>}
          </span>
        </Link>
      )}
      <span className="ml-auto text-xs">
        <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
        {updatedAt && updatedAt !== publishedAt && (
          <>
            {' · '}
            <span>अपडेट {formatDate(updatedAt)}</span>
          </>
        )}
      </span>
    </div>
  )
}
