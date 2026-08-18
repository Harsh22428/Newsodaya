/**
 * React Native flavour of the tokens.
 *
 * RN has no CSS custom properties, so the theme has to be a plain object
 * resolved at runtime. This is the reason tokens.ts (not the CSS) is the
 * source of truth -- the web and the app read the same numbers.
 *
 * Numeric where RN expects numbers (fontSize, spacing, radius); strings stay
 * strings for colors and font families.
 */
import { adSizes, font, letterSpacing, palette, semantic, type ThemeName } from './tokens.js'

const px = (v: string) => Number.parseFloat(v)

export const nativeFontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 36,
  '5xl': 48,
} as const

export const nativeLineHeight = {
  tight: 1.25,
  snug: 1.3,
  normal: 1.5,
  body: 1.65,
} as const

export const nativeRadius = {
  xs: 3,
  sm: 4,
  md: 6,
  lg: 9,
  xl: 12,
  '2xl': 18,
  '3xl': 26,
  full: 999,
} as const

export const nativeSpace = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const

/** RN resolves font families to the loaded font name, not a CSS stack. */
export const nativeFontFamily = {
  display: 'NotoSerifDevanagari-Bold',
  body: 'NotoSansDevanagari-Regular',
  bodyBold: 'NotoSansDevanagari-Bold',
  mono: 'Menlo',
} as const

export const buildNativeTheme = (name: ThemeName) => ({
  name,
  color: { ...palette, ...semantic[name] },
  fontFamily: nativeFontFamily,
  fontSize: nativeFontSize,
  lineHeight: nativeLineHeight,
  radius: nativeRadius,
  space: nativeSpace,
  letterSpacing: {
    display: px(letterSpacing.display),
    tight: px(letterSpacing.tight),
    label: px(letterSpacing.label),
  },
  adSizes,
})

export const lightTheme = buildNativeTheme('light')
export const darkTheme = buildNativeTheme('dark')
export type NativeTheme = ReturnType<typeof buildNativeTheme>

export { font, palette, semantic, adSizes }
