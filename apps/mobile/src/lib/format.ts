/**
 * Hindi formatting, IST-anchored.
 *
 * Duplicated from the web rather than shared, because the web copy imports
 * `server-only`. The rules themselves are identical and small enough that a
 * shared package would cost more than it saves.
 */
const IST = 'Asia/Kolkata'

const MONTHS_HI = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
]

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const s = Math.max(0, Math.floor((Date.now() - then) / 1000))
  if (s < 60) return 'अभी'
  if (s < 3600) return `${Math.floor(s / 60)} मिनट पहले`
  if (s < 86_400) return `${Math.floor(s / 3600)} घंटे पहले`
  const d = Math.floor(s / 86_400)
  if (d === 1) return 'कल'
  if (d < 30) return `${d} दिन पहले`
  return formatDate(iso)
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${Number(get('day'))} ${MONTHS_HI[Number(get('month')) - 1] ?? ''} ${get('year')}`
}

export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  })
    .format(d)
    .toUpperCase()
}
