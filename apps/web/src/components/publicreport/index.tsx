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
 *   1. The UGC disclaimer on the feed AND on every post — a reader must never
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

export function ReportItem({ report, disclaimer }: { report: PublicReport; disclaimer: string }) {
  const category = REPORT_CATEGORY_LABELS[report.category as ReportCategory] ?? report.category

  return (
    <article className="flex gap-3 border-b border-[var(--border)] py-5 last:border-0">
      <div className="w-20 shrink-0 sm:w-24">
        <ArticleImage image={report.photos?.[0] ?? null} ratio="1/1" sizes="96px" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-[var(--fg-soft)]">
          <span className="font-bold text-[var(--dawn3)]">{category}</span>
          {report.city && <span>· {report.city.name_hi ?? report.city.name_en}</span>}
          {report.publishedAt && (
            <time dateTime={report.publishedAt}>· {timeAgo(report.publishedAt)}</time>
          )}
          {report.reporterName && <span>· {report.reporterName}</span>}
          <StatusPill status={report.status} />
        </div>

        <h3 className="font-display text-base leading-snug font-bold sm:text-lg">{report.title}</h3>
        <p className="mt-1 line-clamp-3 text-sm text-[var(--fg-soft)]">{report.description}</p>

        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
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

        <p className="mt-2 text-[11px] leading-snug text-[var(--fg-faint)]">{disclaimer}</p>
      </div>
    </article>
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
