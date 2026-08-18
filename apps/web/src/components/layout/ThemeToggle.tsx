'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

/**
 * Light/dark switch.
 *
 * Renders a fixed-size placeholder until mounted. The server cannot know the
 * reader's theme, so rendering the real icon immediately would either mismatch
 * on hydration or shift the header once resolved.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'लाइट मोड' : 'डार्क मोड'}
      className="grid h-8 w-8 place-items-center rounded-md text-[var(--fg-soft)] hover:text-[var(--fg)]"
    >
      <span aria-hidden>{mounted ? (isDark ? '☀' : '☾') : '·'}</span>
    </button>
  )
}
