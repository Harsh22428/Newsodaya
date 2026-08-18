import Link from 'next/link'
import type { AppConfig, AuthUser } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'
import { Chip } from '@/components/ui'
import { BreakingTicker } from './BreakingTicker'
import { ThemeToggle } from './ThemeToggle'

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
      <div className="wrap flex items-center gap-3 py-3">
        <Link href={localePath('/', lang)} className="font-display text-2xl font-bold tracking-[-0.02em]">
          News<em className="not-italic text-[var(--dawn3)]">odaya</em>
        </Link>

        {/* अपना शहर चुनें — the local-first hook. First-class, not buried. */}
        <Link
          href={localePath('/city', lang)}
          className="ml-1 hidden items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-sm text-[var(--fg-soft)] hover:border-[var(--dawn2)] sm:inline-flex"
        >
          <span aria-hidden>◎</span>
          {city ? city.name : 'अपना शहर चुनें'}
        </Link>

        <div className="ml-auto flex items-center gap-1">
          <Link
            href={localePath('/search', lang)}
            className="rounded-md px-2.5 py-1.5 text-sm text-[var(--fg-soft)] hover:text-[var(--fg)]"
          >
            खोजें
          </Link>
          <Link
            href={otherLang === 'en' ? '/en' : '/'}
            className="rounded-md px-2.5 py-1.5 text-sm text-[var(--fg-soft)] hover:text-[var(--fg)]"
            hrefLang={otherLang}
          >
            {otherLang === 'en' ? 'English' : 'हिन्दी'}
          </Link>
          <ThemeToggle />
          {/* Profile is anchored top-right AND bottom-right, per the sketch
              note "Profile नीचे-ऊपर सेम ही रहेगा". */}
          <Link
            href={localePath(user ? '/profile' : '/login', lang)}
            className="rounded-md px-2.5 py-1.5 text-sm text-[var(--fg-soft)] hover:text-[var(--fg)]"
          >
            {user ? (user.name.split(' ')[0] ?? 'प्रोफाइल') : 'लॉगिन'}
          </Link>
        </div>
      </div>

      {/* row 2 */}
      <nav className="wrap" aria-label="सेक्शन">
        <div className="navrow">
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
          <div className="chiprow">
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
