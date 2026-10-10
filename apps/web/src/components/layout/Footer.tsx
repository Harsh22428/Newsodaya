import Link from 'next/link'
import type { AppConfig } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'
import { orderStates, PRIORITY_STATE_COUNT, type StateRef } from '@/lib/geo'
import { Logo } from './Logo'
import { SocialLinks } from '@/components/formats'

/**
 * Footer.
 *
 * The legal block is not decoration. IT Rules 2021 requires the Grievance
 * Officer's name, email and address to be *publicly listed*; the DPDP Act
 * requires a reachable privacy policy; AdSense requires both plus About and
 * Contact before it will approve a news site (ADSENSE §3.1). All four rules
 * point at the same set of links, so they live here on every page.
 */
/** The verticals. They have tabs on mobile but were unreachable from the
 *  footer, which is where a desktop reader looks for them. */
const FEATURE_LINKS = [
  { href: '/short-news', label: 'शॉर्ट खबरें' },
  { href: '/video', label: 'वीडियो' },
  { href: '/photos', label: 'फोटो' },
  { href: '/web-stories', label: 'वेब स्टोरीज़' },
  { href: '/quiz', label: 'आज का क्विज़' },
  { href: '/rashifal', label: 'राशिफल' },
  { href: '/adhyatm', label: 'अध्यात्म' },
  { href: '/jobs', label: 'जॉब्स' },
  { href: '/public-report', label: 'पब्लिक रिपोर्ट' },
  { href: '/city', label: 'अपना शहर चुनें' },
]

const LEGAL_LINKS = [
  { slug: 'about', label: 'हमारे बारे में' },
  { slug: 'contact', label: 'संपर्क करें' },
  { slug: 'privacy-policy', label: 'गोपनीयता नीति' },
  { slug: 'terms', label: 'नियम व शर्तें' },
  { slug: 'editorial-policy', label: 'संपादकीय नीति' },
  { slug: 'corrections-policy', label: 'सुधार नीति' },
  { slug: 'grievance-officer', label: 'शिकायत अधिकारी' },
  { slug: 'disclaimer', label: 'अस्वीकरण' },
]

export function Footer({
  config,
  lang,
  states = [],
}: {
  config: AppConfig
  lang: Lang
  states?: StateRef[]
}) {
  const topStates = orderStates(states).slice(0, PRIORITY_STATE_COUNT)
  const officer = config.legal.grievanceOfficer
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface2)]">
      {/* Four columns from lg. With three, the brand column was given 1.4fr
          for three short lines and the footer ended in a wide empty rectangle
          under the wordmark. */}
      <div className="wrap grid gap-x-8 gap-y-9 py-9 sm:grid-cols-2 md:py-11 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo lang={lang} size="lg" />
          <p className="mt-1 text-sm text-[var(--fg-soft)]">सच की पहली किरण</p>
          <p className="mt-4 max-w-[42ch] text-sm leading-normal text-[var(--fg-soft)]">
            स्थानीय खबरें, शॉर्ट खबरें और पब्लिक रिपोर्ट — एक ही जगह।
          </p>
          <div className="mt-4">
            <SocialLinks social={config.social} />
          </div>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--fg-faint)]">
            <Link href={localePath('/short-news', lang)} className="hover:text-[var(--dawn3)]">
              आज की शॉर्ट खबरें ▸
            </Link>
            <a href="/rss/news" className="hover:text-[var(--dawn3)]">
              RSS फ़ीड
            </a>
          </p>
        </div>

        <nav aria-label="सेक्शन">
          <h2 className="mb-3 text-sm font-semibold tracking-[var(--tracking-label)] uppercase text-[var(--fg-faint)]">
            सेक्शन
          </h2>
          <ul className="space-y-2 text-sm">
            {config.sections.slice(0, 8).map((s) => (
              <li key={s.slug}>
                <Link href={localePath(`/${s.slug}`, lang)} className="hover:text-[var(--dawn3)]">
                  {s.name_hi}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="फ़ीचर्स">
          <h2 className="mb-3 text-sm font-semibold tracking-[var(--tracking-label)] uppercase text-[var(--fg-faint)]">
            फ़ीचर्स
          </h2>
          <ul className="space-y-2 text-sm">
            {FEATURE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={localePath(l.href, lang)} className="hover:text-[var(--dawn3)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="कानूनी जानकारी">
          <h2 className="mb-3 text-sm font-semibold tracking-[var(--tracking-label)] uppercase text-[var(--fg-faint)]">
            कानूनी जानकारी
          </h2>
          <ul className="space-y-2 text-sm">
            {LEGAL_LINKS.map((l) => (
              <li key={l.slug}>
                <Link href={localePath(`/p/${l.slug}`, lang)} className="hover:text-[var(--dawn3)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* State links. A reader looking for their state's news goes to the
          footer when the nav does not have it, and these are the internal
          links a section-only footer was missing. */}
      {topStates.length > 0 && (
        <nav
          aria-label="राज्य"
          className="wrap flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-[var(--border)] py-4 text-sm"
        >
          <h2 className="font-semibold tracking-[var(--tracking-label)] text-[var(--fg-faint)] uppercase">
            राज्य
          </h2>
          {topStates.map((s) => (
            <Link
              key={s.slug}
              href={`${localePath('/city', lang)}?state=${s.slug}`}
              className="hover:text-[var(--dawn3)]"
            >
              {lang === 'en' ? (s.name_en ?? s.name_hi) : (s.name_hi ?? s.name_en)}
            </Link>
          ))}
          <Link
            href={localePath('/city', lang)}
            className="font-medium text-[var(--dawn3)] hover:underline"
          >
            सभी राज्य <span aria-hidden>▸</span>
          </Link>
        </nav>
      )}

      {officer?.name && (
        <div className="wrap border-t border-[var(--border)] py-4 text-sm text-[var(--fg-soft)]">
          <p>
            <strong className="text-[var(--fg)]">शिकायत अधिकारी:</strong> {officer.name}
            {officer.email && (
              <>
                {' · '}
                <a href={`mailto:${officer.email}`} className="hover:text-[var(--dawn3)]">
                  {officer.email}
                </a>
              </>
            )}
            {officer.phone && ` · ${officer.phone}`}
          </p>
          {officer.address && <p className="mt-1">{officer.address}</p>}
        </div>
      )}

      <div className="wrap flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-[var(--border)] py-5 text-sm text-[var(--fg-faint)]">
        <span>© {year} Newsodaya. सर्वाधिकार सुरक्षित।</span>
        {/* The one-line statement of how the newsroom works, with the two
            documents that back it. Readers and ad reviewers both look for it. */}
        <span>
          हम अपनी{' '}
          <Link href={localePath('/p/editorial-policy', lang)} className="underline hover:text-[var(--dawn3)]">
            संपादकीय नीति
          </Link>{' '}
          और{' '}
          <Link href={localePath('/p/corrections-policy', lang)} className="underline hover:text-[var(--dawn3)]">
            सुधार नीति
          </Link>{' '}
          का पालन करते हैं।
        </span>
      </div>
    </footer>
  )
}
