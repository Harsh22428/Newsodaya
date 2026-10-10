'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

/**
 * Light/dark switch.
 *
 * Renders a fixed-size placeholder until mounted. The server cannot know the
 * reader's theme, so rendering the real icon immediately would either mismatch
 * on hydration or shift the header once resolved.
 *
 * `mounted` has to gate the LABEL as well as the icon. next-themes resolves
 * the theme synchronously in the provider, so the very first client render
 * already knows the OS is dark while the server markup says otherwise -- and
 * a mismatched aria-label makes React abandon patching that whole subtree,
 * which it reports as a hydration error on every page load.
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
      aria-label={mounted ? (isDark ? 'लाइट मोड' : 'डार्क मोड') : 'थीम बदलें'}
      className="iconbtn"
    >
      {/* Unicode ☀/☾ render at wildly different weights across Android
          system fonts -- one is a hairline, the other a solid blob. Drawn
          paths are the only way both states look like the same control. */}
      {mounted ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
          {isDark ? (
            <>
              <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2" />
              <path
                d="M12 2.6v2.2M12 19.2v2.2M21.4 12h-2.2M4.8 12H2.6M18.6 5.4l-1.6 1.6M7 17l-1.6 1.6M18.6 18.6 17 17M7 7 5.4 5.4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          ) : (
            <path
              d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          )}
        </svg>
      ) : (
        // Same 18px box before hydration, so the header does not shift.
        <span className="block h-[18px] w-[18px]" aria-hidden />
      )}
    </button>
  )
}
