'use client'

import { ThemeProvider as NextThemes } from 'next-themes'

/**
 * attribute="data-theme" matches how design/newsodaya-ui.html is authored:
 * a prefers-color-scheme block covers the pre-hydration paint, and
 * [data-theme] overrides it once the reader has chosen. Both paths must work,
 * which is why the token CSS defines each palette twice.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  )
}
