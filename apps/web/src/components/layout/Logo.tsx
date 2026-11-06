import type { Lang } from '@/lib/i18n'

/**
 * The masthead lockup: a rising-sun mark and the wordmark.
 *
 * The wordmark is the Latin "Newsodaya" with the two-tone split on both the
 * Hindi and the English site, so the name reads the same everywhere.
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
  size = 'md',
}: {
  /** Kept so call sites need not change; the wordmark is the same in both. */
  lang?: Lang
  size?: 'md' | 'lg'
}) {
  const text = size === 'lg' ? 'text-2xl' : 'text-[1.375rem] xs:text-2xl'
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <LogoMark size={size === 'lg' ? 28 : 26} />
      <span className={`font-display font-bold tracking-[-0.02em] ${text}`} lang="en">
        News<em className="not-italic text-[var(--dawn3)]">odaya</em>
      </span>
    </span>
  )
}
