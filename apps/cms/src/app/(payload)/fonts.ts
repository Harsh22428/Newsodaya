import { Noto_Sans_Devanagari, Noto_Serif_Devanagari } from 'next/font/google'

/**
 * The same two faces the reader site uses (apps/web/src/app/fonts.ts),
 * self-hosted by next/font so the admin makes no runtime request to Google.
 *
 * Before this, custom.css named 'Noto Sans Devanagari' but nothing loaded it:
 * staff without the font installed got Nirmala UI or a system fallback, so
 * the CMS looked different on every desk.
 *
 * Sans gets 500 on top of the web's 400/600/700 -- nav items, table headers
 * and buttons sit at 500 in the admin and would otherwise be faked.
 */
export const sans = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--nd-font-sans',
  adjustFontFallback: true,
})

export const serif = Noto_Serif_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['700'],
  display: 'swap',
  variable: '--nd-font-serif',
  adjustFontFallback: true,
})
