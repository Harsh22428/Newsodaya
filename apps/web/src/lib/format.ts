/**
 * Hindi-first formatting helpers.
 *
 * Everything is IST, because "आज" and "कल" mean the reader's day in Gonda, not
 * UTC's. Dates are formatted with a fixed timeZone rather than the server's
 * locale, so an article published at 00:30 IST does not render as yesterday.
 */

export const IST = 'Asia/Kolkata'

const RELATIVE_HI: [limitSeconds: number, divisor: number, unit: string][] = [
  [60, 1, 'सेकंड'],
  [3600, 60, 'मिनट'],
  [86_400, 3600, 'घंटे'],
]

/** "18 मिनट पहले" — the kicker format from the design deck. */
export function timeAgo(iso: string, lang: 'hi' | 'en' = 'hi'): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000))

  if (lang === 'en') {
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
    if (seconds < 86_400) return `${Math.floor(seconds / 3600)} hr ago`
    const d = Math.floor(seconds / 86_400)
    return d === 1 ? 'yesterday' : `${d} days ago`
  }

  if (seconds < 60) return 'अभी'
  for (const [limit, div, unit] of RELATIVE_HI) {
    if (seconds < limit) return `${Math.floor(seconds / div)} ${unit} पहले`
  }
  const days = Math.floor(seconds / 86_400)
  if (days === 1) return 'कल'
  if (days < 30) return `${days} दिन पहले`
  return formatDate(iso, lang)
}

const MONTHS_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
]

/** "26 जुलाई 2026" — the शॉर्ट खबरें date header. */
export function formatDate(iso: string, lang: 'hi' | 'en' = 'hi'): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  if (lang === 'en') {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: IST,
    }).format(d)
  }
  // Intl's hi-IN month names are inconsistent across runtimes, so the list
  // above is used directly. The day and year still come from IST parts.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const month = MONTHS_HI[Number(get('month')) - 1] ?? ''
  return `${Number(get('day'))} ${month} ${get('year')}`
}

/**
 * "दोपहर 1:00" — the per-item timestamp in the short-news feed.
 *
 * Hindi readers say the part of the day, not AM/PM, and a Latin "1:00 PM" in
 * a Devanagari column reads as a foreign string. English keeps "1:00 PM".
 */
export function formatTime(iso: string, lang: 'hi' | 'en' = 'hi'): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const clock = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  })
    .format(d)
    .toUpperCase()
  if (lang === 'en') return clock

  const hour24 = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: IST }).format(d),
  )
  const period =
    hour24 >= 4 && hour24 < 12
      ? 'सुबह'
      : hour24 >= 12 && hour24 < 16
        ? 'दोपहर'
        : hour24 >= 16 && hour24 < 20
          ? 'शाम'
          : 'रात'
  return `${period} ${clock.replace(/\s?[AP]M$/, '')}`
}

const WEEKDAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार']

/** "शनिवार, 10 अक्टूबर 2026" — the masthead date line. */
export function formatDateLine(d: Date = new Date(), lang: 'hi' | 'en' = 'hi'): string {
  if (lang === 'en') {
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: IST,
    }).format(d)
  }
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: IST }).format(d)
  const idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday)
  return `${WEEKDAYS_HI[idx] ?? ''}, ${formatDate(d.toISOString(), 'hi')}`
}

/** YYYY-MM-DD in IST, for /short-news/<date>/ */
export function istDateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

/** Devanagari digits, for counts where the design uses them. */
export function toHindiDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)]!)
}

export function formatCount(n: number, lang: 'hi' | 'en' = 'hi'): string {
  if (n < 1000) return String(n)
  if (n < 100_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}${lang === 'hi' ? ' हज़ार' : 'k'}`
  return `${(n / 100_000).toFixed(1).replace(/\.0$/, '')}${lang === 'hi' ? ' लाख' : 'L'}`
}
