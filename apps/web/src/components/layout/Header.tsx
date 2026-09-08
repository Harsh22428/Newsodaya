import Link from 'next/link'
import type { AppConfig, AuthUser } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'
import { Avatar, Chip, LinkButton } from '@/components/ui'
import { BreakingTicker } from './BreakingTicker'
import { ThemeToggle } from './ThemeToggle'

/**
 * Inline SVG, not an icon package.
 *
 * Two glyphs do not justify a dependency, and inline paths render with the
 * first HTML byte -- an icon font or a client-side sprite would flash on a
 * 3G connection, which is the connection this site is built for.
 */
function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
      <path
        d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

/**
 * Sticky global chrome, matching design/newsodaya-ui.html §6.1:
 *
 *   row 1  hamburger · logo · भाषा · profile
 *   row 2  horizontally scrolling section nav
 *   row 3  red breaking ticker (only when something is live)
 *   row 4  trending chips
 */
export function Header({
  config,
  lang,
  breaking,
  currentSection,
  city,
  user,
}: {
  config: AppConfig
  lang: Lang
  breaking: { href: string; title: string }[]
  currentSection?: string
  city?: { slug: string; name: string } | null
  user?: AuthUser | null
}) {
  const topNav = config.sections.filter((s) => (s as { isInTopNav?: boolean }).isInTopNav !== false)
  const otherLang: Lang = lang === 'hi' ? 'en' : 'hi'

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      {/* row 1 */}
      <div className="wrap flex items-center gap-2 py-2.5 sm:gap-3 sm:py-3">
        {/* shrink-0 on the masthead and on the controls, min-w-0 on the city
            chip: this row has six things in it and no wrap, so SOMETHING has
            to give when a 360px phone cannot hold them all. The chip is the
            one that can -- it truncates -- and without min-w-0 a flex item's
            automatic minimum size keeps it at its full label width and pushes
            लॉगिन off the screen instead. */}
        <Link
          href={localePath('/', lang)}
          className="shrink-0 font-display text-xl font-bold tracking-[-0.02em] whitespace-nowrap xs:text-2xl"
        >
          News<em className="not-italic text-[var(--dawn3)]">odaya</em>
        </Link>

        {/* अपना शहर चुनें — the local-first hook. First-class, not buried.
            A chosen city is tinted; an unchosen one stays a plain outline, so
            "you have not picked yet" is visible without reading the label. */}
        <Link
          href={localePath('/city', lang)}
          className={`ml-1 hidden min-w-0 shrink items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors sm:inline-flex sm:px-3 ${
            city
              ? 'border-[color-mix(in_srgb,var(--dawn3)_35%,transparent)] bg-[color-mix(in_srgb,var(--dawn3)_8%,transparent)] font-medium text-[var(--dawn3)]'
              : 'border-[var(--border)] text-[var(--fg-soft)] hover:border-[var(--dawn2)]'
          }`}
        >
          <span className="shrink-0">
            <PinIcon />
          </span>
          <span className="truncate">{city ? city.name : 'अपना शहर चुनें'}</span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {/* Search is an icon, not the word खोजें. A magnifier is the one
              control every reader already knows without reading it -- and it
              buys back the width Devanagari labels eat in this row. */}
          <Link href={localePath('/search', lang)} className="iconbtn" aria-label="खोजें">
            <SearchIcon />
          </Link>

          {/* The language switch keeps its word. An icon here would be a
              guess, and switching language by accident is expensive. */}
          <Link
            href={otherLang === 'en' ? '/en' : '/'}
            className="rounded-md px-1.5 py-1.5 text-sm font-medium text-[var(--fg-soft)] hover:text-[var(--fg)] sm:px-2.5"
            hrefLang={otherLang}
          >
            {otherLang === 'en' ? 'EN' : 'हिं'}
          </Link>

          <ThemeToggle />

          {/* Profile is anchored top-right AND bottom-right, per the sketch
              note "Profile नीचे-ऊपर सेम ही रहेगा". Signed in, it shows the
              reader's initial -- an avatar is a stronger "this is you" than
              a first name truncated to fit. */}
          {user ? (
            <Link
              href={localePath('/profile', lang)}
              className="ml-1 flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 hover:bg-[var(--surface2)]"
              aria-label="प्रोफाइल"
            >
              <Avatar name={user.name} size={28} />
              <span className="hidden text-sm font-medium sm:inline">
                {user.name.split(' ')[0] ?? 'प्रोफाइल'}
              </span>
            </Link>
          ) : (
            <LinkButton
              href={localePath('/login', lang)}
              size="sm"
              className="ml-1 shrink-0 px-2.5 whitespace-nowrap sm:px-3"
            >
              लॉगिन
            </LinkButton>
          )}
        </div>
      </div>

      {/* row 2 */}
      <nav className="wrap" aria-label="सेक्शन">
        <div className="navrow wrap-bleed">
          <Link href={localePath('/', lang)} aria-current={!currentSection ? 'page' : undefined}>
            होम
          </Link>
          {topNav.map((s) => (
            <Link
              key={s.slug}
              href={localePath(`/${s.slug}`, lang)}
              aria-current={currentSection === s.slug ? 'page' : undefined}
            >
              {lang === 'en' ? (s.name_en ?? s.name_hi) : s.name_hi}
            </Link>
          ))}
        </div>
      </nav>

      {/* row 3 — only rendered when there IS breaking news, so it does not
          occupy height on a quiet day */}
      {breaking.length > 0 && <BreakingTicker items={breaking} />}

      {/* row 4 */}
      {config.trendingChips.length > 0 && (
        <div className="wrap border-t border-[var(--border)] py-2">
          <div className="chiprow chiprow-fade wrap-bleed">
            <span
              aria-hidden
              className="flex flex-none items-center pr-1 text-xs font-bold tracking-[var(--tracking-label)] text-[var(--fg-faint)] uppercase"
            >
              ट्रेंडिंग
            </span>
            {config.trendingChips.map((t) => (
              <Chip key={t.slug} href={localePath(`/tag/${t.slug}`, lang)}>
                {lang === 'en' ? (t.name_en ?? t.name_hi) : t.name_hi}
              </Chip>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
