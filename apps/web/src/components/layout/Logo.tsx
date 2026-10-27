import type { Lang } from '@/lib/i18n'

/**
 * The masthead lockup: a rising-sun mark and the wordmark.
 *
 * Hindi gets the Devanagari wordmark. Every established Hindi masthead leads
 * with its name in the script its readers read, and a Latin-only wordmark on
 * a Hindi front page is the first thing that says "not from here". English
 * keeps the Latin wordmark with the two-tone split.
 *
 * The Devanagari name is one colour on purpose: the natural split falls
 * inside a conjunct (ज़ + ो), and colouring half of one breaks the shaping.
 * The mark carries the brand colour instead.
 *
 * The mark is the tagline drawn -- सच की पहली किरण, the first ray.
 */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      focusable="false"
      className="shrink-0 text-[var(--dawn3)]"
    >
      <path d="M6 23a10 10 0 0 1 20 0Z" fill="currentColor" />
      <path
        d="M16 4v5M5.4 9.4l3.5 3.5M26.6 9.4l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M2 27h28" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({
  lang,
  size = 'md',
}: {
  lang: Lang
  size?: 'md' | 'lg'
}) {
  const text = size === 'lg' ? 'text-2xl' : 'text-[1.375rem] xs:text-2xl'
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <LogoMark size={size === 'lg' ? 28 : 26} />
      {lang === 'en' ? (
        <span className={`font-display font-bold tracking-[-0.02em] ${text}`}>
          News<em className="not-italic text-[var(--dawn3)]">odaya</em>
        </span>
      ) : (
        <span className={`font-display leading-none font-bold ${text}`} lang="hi">
          न्यूज़ोदय
        </span>
      )}
    </span>
  )
}
