import type { ZodiacSign } from '@newsodaya/types'

export const HOROSCOPE_SIGNS = [
  { label: 'मेष (Aries)', value: 'aries' },
  { label: 'वृषभ (Taurus)', value: 'taurus' },
  { label: 'मिथुन (Gemini)', value: 'gemini' },
  { label: 'कर्क (Cancer)', value: 'cancer' },
  { label: 'सिंह (Leo)', value: 'leo' },
  { label: 'कन्या (Virgo)', value: 'virgo' },
  { label: 'तुला (Libra)', value: 'libra' },
  { label: 'वृश्चिक (Scorpio)', value: 'scorpio' },
  { label: 'धनु (Sagittarius)', value: 'sagittarius' },
  { label: 'मकर (Capricorn)', value: 'capricorn' },
  { label: 'कुम्भ (Aquarius)', value: 'aquarius' },
  { label: 'मीन (Pisces)', value: 'pisces' },
] satisfies { label: string; value: ZodiacSign }[]

export const HOROSCOPE_DETAILS = [
  { name: 'love', label: 'प्रेम' },
  { name: 'career', label: 'करियर' },
  { name: 'health', label: 'स्वास्थ्य' },
  { name: 'luckyColor', label: 'शुभ रंग' },
  { name: 'luckyNumber', label: 'शुभ अंक' },
  { name: 'direction', label: 'दिशा' },
] as const
