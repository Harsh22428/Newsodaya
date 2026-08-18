import Link from 'next/link'
import type { AppConfig } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * Footer.
 *
 * The legal block is not decoration. IT Rules 2021 requires the Grievance
 * Officer's name, email and address to be *publicly listed*; the DPDP Act
 * requires a reachable privacy policy; AdSense requires both plus About and
 * Contact before it will approve a news site (ADSENSE §3.1). All four rules
 * point at the same set of links, so they live here on every page.
 */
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

export function Footer({ config, lang }: { config: AppConfig; lang: Lang }) {
  const officer = config.legal.grievanceOfficer
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface-2)]">
      <div className="wrap grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-bold tracking-[-0.02em]">
            News<em className="not-italic text-[var(--dawn3)]">odaya</em>
          </p>
          <p className="mt-1 text-sm text-[var(--fg-soft)]">सच की पहली किरण</p>
          <p className="mt-4 max-w-[46ch] text-sm text-[var(--fg-soft)]">
            स्थानीय खबरें, शॉर्ट खबरें और पब्लिक रिपोर्ट — एक ही जगह।
          </p>
        </div>

        <nav aria-label="सेक्शन">
          <h2 className="mb-3 text-sm font-semibold tracking-[0.1em] uppercase text-[var(--fg-faint)]">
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

        <nav aria-label="कानूनी जानकारी">
          <h2 className="mb-3 text-sm font-semibold tracking-[0.1em] uppercase text-[var(--fg-faint)]">
            लीगल इनफार्मेशन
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

      <div className="wrap border-t border-[var(--border)] py-5 text-sm text-[var(--fg-faint)]">
        © {year} Newsodaya. सर्वाधिकार सुरक्षित।
      </div>
    </footer>
  )
}
