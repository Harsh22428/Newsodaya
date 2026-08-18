import { Noto_Sans_Devanagari, Noto_Serif_Devanagari } from 'next/font/google'

/**
 * Devanagari webfonts, self-hosted via next/font (downloaded at build time --
 * no runtime request to Google, which also keeps the DPDP posture clean).
 *
 * FOUR FILES TOTAL, deliberately. A Devanagari woff2 runs 90-150KB per weight
 * against a <400KB total page budget (PRD §8), so weights are rationed:
 *   - Sans 400/600/700 for body, UI and emphasis
 *   - Serif 700 only; every headline in the design is bold, so serif 400 would
 *     be ~130KB of never-rendered glyphs
 */
export const sans = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-noto-sans-dev',
  preload: true,
  // Metric-matched fallback, so the swap from Nirmala UI does not shift text.
  adjustFontFallback: true,
})

export const serif = Noto_Serif_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['700'],
  display: 'swap',
  variable: '--font-noto-serif-dev',
  preload: true,
  adjustFontFallback: true,
})
