/**
 * Newsodaya design tokens.
 *
 * Source of truth: design/newsodaya-ui.html lines 19-93.
 * This TS object is hand-authored; dist/tokens.css is GENERATED from it by
 * build-css.ts. Never edit the CSS directly -- the two would drift, and React
 * Native (which has no CSS custom properties) can only consume the TS side.
 */

/** Raw palette. "Dawn" comes from the tagline -- सच की पहली किरण, first ray. */
export const palette = {
  ink: '#16121c',
  ink2: '#241d2e',
  paper: '#faf7f2',
  paper2: '#f1ece3',
  line: '#ded6c9',
  text: '#1d1822',
  textSoft: '#5d5464',
  textFaint: '#8b8194',

  dawn1: '#f7c948', // first light
  dawn2: '#ef8a2b', // horizon
  dawn3: '#d61f26', // primary action colour -- the same red as `breaking`, so the site has one red
  indigo: '#2a2350', // night still on the page

  /** Semantic. Never used decoratively -- see design non-negotiable #5. */
  breaking: '#d61f26',
  ok: '#1f7a4d',
  warn: '#b26a00',

  white: '#ffffff',
  whatsapp: '#25d366',
} as const

/** In-app chrome. Always light in the deck regardless of page theme. */
export const appSurface = {
  bg: '#ffffff',
  line: '#e7e3dc',
  text: '#14121a',
  soft: '#6b6572',
} as const

const shadowLight = '0 1px 2px rgba(22,18,28,.06), 0 12px 32px -12px rgba(22,18,28,.18)'
const shadowDark = '0 1px 2px rgba(0,0,0,.5), 0 16px 40px -16px rgba(0,0,0,.7)'

/**
 * The semantic layer components actually consume. Swapping these two objects
 * is what a theme change *is* -- components never reference the raw palette.
 */
export const semantic = {
  light: {
    bg: palette.paper,
    surface: palette.white,
    surface2: palette.paper2,
    border: palette.line,
    fg: palette.text,
    fgSoft: palette.textSoft,
    fgFaint: palette.textFaint,
    shadow: shadowLight,
    /** Section nav band: royal blue with the dawn yellow as its accent. */
    navBg: '#1e3a8a',
    navFg: palette.white,
    navFgSoft: 'rgba(255,255,255,.86)',
    navAccent: palette.dawn1,
  },
  dark: {
    bg: palette.ink,
    surface: palette.ink2,
    surface2: '#1c1626',
    border: '#3a3147',
    fg: '#f3eee9',
    fgSoft: '#b6adbf',
    fgFaint: '#837a8e',
    shadow: shadowDark,
    // Deeper than the light band, so it does not glare on a dark page.
    navBg: '#172554',
    navFg: '#f3eee9',
    navFgSoft: 'rgba(243,238,233,.8)',
    navAccent: palette.dawn1,
  },
} as const

export const font = {
  /** Headlines, wordmark, card titles. Always 700 -- we ship no serif 400. */
  display: '"Noto Serif Devanagari", "Nirmala UI", Georgia, "Times New Roman", serif',
  body: '"Noto Sans Devanagari", "Nirmala UI", -apple-system, "Segoe UI", Roboto, sans-serif',
  /** Timestamps, URLs, spec labels. tabular-nums is applied at use site. */
  mono: 'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace',
} as const

/**
 * Production type scale. NOTE: the design deck's phone mock uses 11-13px
 * because its 340px frame stands in for a 390px device. Those are mock-scale
 * values -- production body text is 16px minimum (PRD 8, design
 * non-negotiable #3).
 */
export const fontSize = {
  xs: '0.75rem', // 12px -- kickers, meta only, never body
  sm: '0.875rem', // 14px -- captions
  base: '1rem', // 16px -- MINIMUM for body copy
  lg: '1.125rem', // 18px -- article body
  xl: '1.25rem', // 20px -- card headline
  '2xl': '1.5rem', // 24px -- section headline
  '3xl': '1.75rem', // 28px -- lead headline mobile
  '4xl': '2.25rem', // 36px -- lead headline desktop
  '5xl': '3rem', // 48px -- wordmark
} as const

/**
 * Devanagari needs more leading than Latin -- the shirorekha (top bar) and
 * stacked matras collide at Latin's 1.5. Do not lower `body`.
 */
export const lineHeight = {
  tight: '1.25', // display headlines
  snug: '1.3',
  normal: '1.5',
  body: '1.65', // Devanagari body copy -- the floor
} as const

export const letterSpacing = {
  display: '-0.015em',
  tight: '-0.02em',
  normal: '0',
  wide: '0.06em',
  label: '0.1em', // uppercase eyebrows / badges
  wider: '0.16em',
} as const

export const radius = {
  xs: '3px',
  sm: '4px',
  md: '6px',
  lg: '9px',
  xl: '12px',
  '2xl': '18px',
  '3xl': '26px',
  full: '999px',
} as const

export const space = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const

export const layout = {
  /**
   * Content column max width. Was 1180px; on a 1920px monitor that left a
   * third of the screen as empty paper, so the page now runs wider and the
   * extra room goes to the main column (article text keeps its own measure).
   */
  wrap: '1440px',
  /** Breakpoints, matching the design file's media queries. */
  screens: {
    sm: '560px',
    md: '620px',
    lg: '720px',
    xl: '860px',
  },
} as const

/**
 * Ad slot heights. Every value here is a HARD height, reserved even when the
 * slot is empty or ads are disabled -- CLS from ads is the #1 cause of Indian
 * publishers failing Core Web Vitals (PRD 10, ADSENSE 3.3).
 */
export const adSizes = {
  '300x250': { w: 300, h: 250 },
  '336x280': { w: 336, h: 280 },
  '728x90': { w: 728, h: 90 },
  '320x50': { w: 320, h: 50 },
  '320x100': { w: 320, h: 100 },
  'in-article': { w: 0, h: 280 },
} as const

export type AdSize = keyof typeof adSizes
export type ThemeName = keyof typeof semantic
export type SemanticTokens = (typeof semantic)['light']

export const tokens = {
  palette,
  appSurface,
  semantic,
  font,
  fontSize,
  lineHeight,
  letterSpacing,
  radius,
  space,
  layout,
  adSizes,
} as const

export default tokens
