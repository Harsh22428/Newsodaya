import Link from 'next/link'
import type { AppConfig, AuthUser } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'
import { formatTime } from '@/lib/format'
import { Avatar, Chip, LinkButton } from '@/components/ui'
import { BreakingTicker } from './BreakingTicker'
import { Logo } from './Logo'
import { NavRow } from './NavRow'
import { ThemeToggle } from './ThemeToggle'
import { HeaderCalendar } from './HeaderCalendar'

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

// English on both editions: these are English words, and written in
// Devanagari (वीडियो, वेब स्टोरीज़) they read worse, not more Hindi.
const FORMAT_NAV = [
  { slug: 'video', label: 'Video' },
  { slug: 'photos', label: 'Photos' },
  { slug: 'web-stories', label: 'Web Stories' },
]

/**
 * Global chrome.
 *
 *   date line        scrolls away
 *   logo row         sticky  (slides out on a phone while scrolling down)
 *   section nav      sticky
 *   breaking ticker  scrolls away; opens the /breaking list
 *   trending chips   scrolls away
 *
 * All five used to sit inside one sticky element. Measured on a 412x839
 * phone that held 211px -- a quarter of the screen -- for the whole read,
 * against 24-128px on the eight sites in docs/ui-review, and with the bottom
 * tab bar it left 69% of the glass for news. Only the two rows a reader
 * navigates with stay now.
 */
export function Header({
  config,
  lang,
  breaking,
  city,
  user,
  updatedAt,
}: {
  config: AppConfig
  lang: Lang
  breaking: { href: string; title: string }[]
  city?: { slug: string; name: string } | null
  user?: AuthUser | null
  /** When the newest story was published, for the date line. */
  updatedAt?: string
}) {
  // Only when it is today's: "updated" beside a time from last week would be
  // a claim the page cannot back.
  const fresh = updatedAt && Date.now() - new Date(updatedAt).getTime() < 24 * 60 * 60 * 1000

  const topNav = config.sections.filter((s) => (s as { isInTopNav?: boolean }).isInTopNav !== false)
  const otherLang: Lang = lang === 'hi' ? 'en' : 'hi'

  return (
    <>
      {/* A dated front page is the cheapest "this is a newsroom" signal there
          is; seven of the eight reference sites lead with one. */}
      <div className="border-b border-[var(--border)] bg-[var(--surface2)]">
        <div className="wrap flex items-center justify-between gap-3 py-1.5 text-xs text-[var(--fg-soft)]">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <HeaderCalendar lang={lang} />
            {fresh && (
              <>
                <span aria-hidden> · </span>
                {lang === 'en' ? 'Updated' : 'अपडेटेड'}{' '}
                <time dateTime={updatedAt}>{formatTime(updatedAt!, lang)}</time>
              </>
            )}
          </div>
          <span className="hidden shrink-0 text-[var(--fg-faint)] lg:inline">
            {lang === 'en' ? 'The first ray of truth' : 'सच की पहली किरण'}
          </span>
        </div>
      </div>

      <header className="siteheader sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div data-masthead className="wrap flex items-center gap-2 py-2.5 sm:gap-3 sm:py-3">
          {/* shrink-0 on the masthead and on the controls, min-w-0 on the city
              chip: this row has six things in it and no wrap, so SOMETHING has
              to give when a 360px phone cannot hold them all. The chip is the
              one that can -- it truncates. */}
          <Link href={localePath('/', lang)} className="shrink-0" aria-label="Newsodaya — Home">
            <Logo lang={lang} />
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
                note "Profile नीचे-ऊपर सेम ही रहेगा". */}
            {user ? (
              <Link
                href={localePath('/profile', lang)}
                className="ml-1 flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 hover:bg-[var(--surface2)]"
                aria-label="Profile"
              >
                <Avatar name={user.name} size={28} />
                <span className="hidden text-sm font-medium sm:inline">
                  {user.name.split(' ')[0] ?? 'Profile'}
                </span>
              </Link>
            ) : (
              <LinkButton
                href={localePath('/login', lang)}
                size="sm"
                className="ml-1 shrink-0 px-2.5 whitespace-nowrap sm:px-3"
              >
                Login
              </LinkButton>
            )}
          </div>
        </div>

        <nav className="navband" aria-label="सेक्शन">
          <div className="wrap">
            <NavRow
              homeHref={localePath('/', lang)}
              homeLabel="Home"
              lang={lang}
              items={[
                ...topNav.map((s) => ({
                  slug: s.slug,
                  href: localePath(`/${s.slug}`, lang),
                  label: lang === 'en' ? (s.name_en ?? s.name_hi) : s.name_hi,
                })),
                // The format hubs are not CMS sections -- they cut across all
                // of them -- so they are appended here rather than seeded.
                ...FORMAT_NAV.map((f) => ({
                  slug: f.slug,
                  href: localePath(`/${f.slug}`, lang),
                  label: f.label,
                })),
              ]}
            />
          </div>
        </nav>
      </header>

      {/* Only rendered when there IS breaking news, so it does not occupy
          height on a quiet day. */}
      {breaking.length > 0 && <BreakingTicker items={breaking} lang={lang} />}

      {config.trendingChips.length > 0 && (
        <div className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="wrap py-2">
            <div className="chiprow chiprow-fade wrap-bleed">
              <span
                aria-hidden
                className="flex flex-none items-center pr-1 text-xs font-bold tracking-[var(--tracking-label)] text-[var(--fg-faint)] uppercase"
              >
                Trending
              </span>
              {config.trendingChips.map((t) => (
                <Chip key={t.slug} href={localePath(`/tag/${t.slug}`, lang)}>
                  {lang === 'en' ? (t.name_en ?? t.name_hi) : t.name_hi}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
