import Link from 'next/link'
import type { PublicReport } from '@newsodaya/types'
import { REPORT_CATEGORY_LABELS, type ReportCategory } from '@newsodaya/types'
import { ArticleImage, StatusPill } from '@/components/ui'
import { formatCount, timeAgo } from '@/lib/format'

/**
 * पब्लिक रिपोर्ट (PRD §6.5).
 *
 * Three things here are legal requirements, not design choices, and must not
 * be removed to tidy the layout:
 *
 *   1. The UGC disclaimer at the top of the feed — a reader must never
 *      mistake a citizen complaint for reporting (PRD §11.4).
 *   2. A report-abuse route on every post (IT Rules 2021 §3(1)(d)).
 *   3. No ads on this route at all until AdSense is approved, since UGC on an
 *      ad-bearing page makes us liable for whatever is on it (ADSENSE §2.4).
 */

export function UgcDisclaimer({ text }: { text: string }) {
  return (
    <p className="disclaimer" role="note">
      {text}
    </p>
  )
}

export function ReportIntro({ disclaimer }: { disclaimer: string }) {
  return (
    <div className="mb-6 space-y-3">
      <p className="text-[var(--fg-soft)]">
        अपने इलाके की समस्या — सड़क, पानी, बिजली, सफाई — फोटो के साथ यहाँ पोस्ट करें। हर पोस्ट
        मॉडरेशन के बाद ही सार्वजनिक होती है और सात दिन तक दिखती है।
      </p>
      <UgcDisclaimer text={disclaimer} />
    </div>
  )
}

/** The reporter's initial in a circle -- citizens post without a photo. */
function ReporterAvatar({ name }: { name?: string | null }) {
  const initial = name?.trim().charAt(0) || '?'
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--nav-bg)] text-xs font-bold text-[var(--nav-fg)]"
    >
      {initial}
    </span>
  )
}

/** Avatar, name, then category · city · time on one line. */
function ReportByline({ report }: { report: PublicReport }) {
  const category = REPORT_CATEGORY_LABELS[report.category as ReportCategory] ?? report.category
  return (
    <div className="flex items-center gap-2">
      <ReporterAvatar name={report.reporterName} />
      <div className="min-w-0 text-xs leading-tight text-[var(--fg-soft)]">
        <b className="block truncate text-sm text-[var(--fg)]">
          {report.reporterName ?? 'नागरिक रिपोर्टर'}
        </b>
        <span className="flex flex-wrap items-center gap-x-1.5">
          <span className="font-bold text-[var(--dawn3)]">{category}</span>
          {report.city && <span>· {report.city.name_hi ?? report.city.name_en}</span>}
          {report.publishedAt && (
            <time dateTime={report.publishedAt}>· {timeAgo(report.publishedAt)}</time>
          )}
        </span>
      </div>
      <span className="ml-auto shrink-0">
        <StatusPill status={report.status} />
      </span>
    </div>
  )
}

/** मैं भी प्रभावित हूँ and the abuse link. */
function ReportFooter({ report }: { report: PublicReport }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
      <span className="rounded-md border border-[var(--border)] px-2.5 py-1">
        मैं भी प्रभावित हूँ · {formatCount(report.metooCount)}
      </span>
      {/* Non-negotiable under IT Rules 2021. Reachable without a login. */}
      <Link
        href={`/public-report/${report.id}/report-abuse`}
        className="text-[var(--fg-faint)] underline underline-offset-2 hover:text-[var(--breaking)]"
      >
        शिकायत करें
      </Link>
    </div>
  )
}

/**
 * The newest report, given the page's one big photograph: picture on top,
 * headline and text under it.
 */
export function ReportFeature({ report }: { report: PublicReport }) {
  return (
    <article className="border-b border-[var(--border)] pb-6">
      <ArticleImage
        image={report.photos?.[0] ?? null}
        ratio="16/9"
        sizes="(min-width: 1024px) 760px, 100vw"
        priority
        label="पब्लिक रिपोर्ट"
      />
      <div className="mt-4">
        <ReportByline report={report} />
        <h2 className="mt-3 font-display text-2xl leading-tight font-bold tracking-[-0.015em] sm:text-3xl">
          {report.title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-[var(--fg-soft)]">{report.description}</p>
        <ReportFooter report={report} />
      </div>
    </article>
  )
}

/** A row: photo on the left; reporter, headline and text on the right. */
export function ReportItem({ report }: { report: PublicReport }) {
  return (
    <article className="flex gap-4 border-b border-[var(--border)] py-5 last:border-0">
      <div className="w-28 shrink-0 sm:w-44">
        <ArticleImage
          image={report.photos?.[0] ?? null}
          ratio="4/3"
          sizes="(min-width: 640px) 176px, 112px"
          label="पब्लिक रिपोर्ट"
        />
      </div>

      <div className="min-w-0 flex-1">
        <ReportByline report={report} />
        <h3 className="mt-2 font-display text-base leading-snug font-bold sm:text-lg">
          {report.title}
        </h3>
        <p className="mt-1 line-clamp-3 text-sm text-[var(--fg-soft)]">{report.description}</p>
        <ReportFooter report={report} />
      </div>
    </article>
  )
}

/**
 * Rail for the feed: the call to post, a category filter, and what the feed
 * holds. No ad slots -- see the route's note.
 */
export function ReportRail({
  reports,
  active,
}: {
  reports: PublicReport[]
  active?: string
}) {
  const counts = new Map<string, number>()
  for (const r of reports) counts.set(r.category, (counts.get(r.category) ?? 0) + 1)
  const affected = reports.reduce((n, r) => n + r.metooCount, 0)

  return (
    <aside className="min-w-0 space-y-6 self-start">
      <section className="railbox">
        <h2 className="font-display text-lg font-bold">अपने इलाके की समस्या बताएँ</h2>
        <p className="mt-1.5 text-sm text-[var(--fg-soft)]">
          सड़क, पानी, बिजली या सफाई — फोटो के साथ पोस्ट करें। मॉडरेशन के बाद यह यहाँ दिखेगी।
        </p>
        <Link href="/public-report/new" className="btn btn-primary mt-3 w-full py-2.5">
          ＋ समस्या पोस्ट करें
        </Link>
      </section>

      <section className="railbox">
        <h2 className="mb-3 font-display text-lg font-bold">श्रेणी</h2>
        <ul className="space-y-1 text-sm">
          <li>
            <Link
              href="/public-report"
              className={`flex justify-between rounded-md px-2 py-1.5 hover:bg-[var(--surface2)] ${active ? '' : 'bg-[var(--surface2)] font-bold'}`}
            >
              सभी रिपोर्ट
            </Link>
          </li>
          {(Object.keys(REPORT_CATEGORY_LABELS) as ReportCategory[]).map((c) => (
            <li key={c}>
              <Link
                href={`/public-report?category=${c}`}
                className={`flex justify-between rounded-md px-2 py-1.5 hover:bg-[var(--surface2)] ${active === c ? 'bg-[var(--surface2)] font-bold' : ''}`}
              >
                <span>{REPORT_CATEGORY_LABELS[c]}</span>
                {!active && (
                  <span className="tabular text-[var(--fg-faint)]">{counts.get(c) ?? 0}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {reports.length > 0 && (
        <section className="railbox grid grid-cols-2 gap-3 text-center">
          <div>
            <b className="tabular block font-display text-2xl">{formatCount(reports.length)}</b>
            <span className="text-xs text-[var(--fg-soft)]">सक्रिय रिपोर्ट</span>
          </div>
          <div>
            <b className="tabular block font-display text-2xl">{formatCount(affected)}</b>
            <span className="text-xs text-[var(--fg-soft)]">लोग प्रभावित</span>
          </div>
        </section>
      )}
    </aside>
  )
}

/** "＋ समस्या पोस्ट करें" — the sketch's floating action button. */
export function ReportFab() {
  return (
    <Link
      href="/public-report/new"
      className="btn btn-primary fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 px-4 py-3 text-sm shadow-[var(--shadow)] sm:text-base md:right-6 md:bottom-6"
    >
      ＋ समस्या पोस्ट करें
    </Link>
  )
}
