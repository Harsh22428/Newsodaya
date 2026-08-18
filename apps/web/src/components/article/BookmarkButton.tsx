'use client'

import { useOptimistic, useTransition } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Save-for-later.
 *
 * Optimistic: the icon flips immediately and reverts if the request fails.
 * A bookmark is a low-stakes action taken mid-scroll, so waiting on a round
 * trip before acknowledging it feels broken on a slow connection.
 */
export function BookmarkButton({
  articleId,
  initial,
  isLoggedIn,
}: {
  articleId: number
  initial: boolean
  isLoggedIn: boolean
}) {
  const [saved, setSaved] = useOptimistic(initial)
  const [, start] = useTransition()
  const router = useRouter()

  const toggle = () => {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    start(async () => {
      setSaved(!saved)
      const res = await fetch(`/api/bookmarks/${articleId}`, {
        method: saved ? 'DELETE' : 'POST',
      })
      if (!res.ok) router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      className="btn btn-ghost px-3 py-2 text-sm"
    >
      <span aria-hidden>{saved ? '★' : '☆'}</span>
      {saved ? 'सेव किया' : 'सेव करें'}
    </button>
  )
}
