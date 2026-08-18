import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLang } from '@/lib/routing'
import { getConfig } from '@/lib/api'
import { AbuseForm } from '@/components/publicreport/AbuseForm'

export const metadata: Metadata = {
  title: 'शिकायत दर्ज करें',
  robots: { index: false, follow: false },
}

/**
 * Complaint mechanism, reachable from every UGC post.
 *
 * Required under IT Rules 2021 §3(1)(d), and deliberately open to anyone —
 * logged in or not. The Grievance Officer's contact is shown alongside,
 * because the rules require it to be publicly listed, not merely on file.
 */
export default async function ReportAbusePage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>
}) {
  const { lang, id } = await params
  if (!isLang(lang)) notFound()

  const config = await getConfig(lang)
  const officer = config.legal.grievanceOfficer

  return (
    <div className="wrap max-w-[560px] py-8">
      <h1 className="mb-1 font-display text-3xl font-bold tracking-[-0.015em]">शिकायत दर्ज करें</h1>
      <p className="mb-6 text-sm text-[var(--fg-soft)]">
        इस पोस्ट में कोई आपत्तिजनक या ग़लत सामग्री है? हमें बताएँ।
      </p>

      <AbuseForm entityType="public-report" entityId={id} />

      {officer?.name && (
        <div className="mt-8 rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm">
          <h2 className="mb-1 font-semibold">शिकायत अधिकारी</h2>
          <p className="text-[var(--fg-soft)]">
            {officer.name}
            {officer.email && (
              <>
                {' · '}
                <a href={`mailto:${officer.email}`} className="text-[var(--dawn3)] hover:underline">
                  {officer.email}
                </a>
              </>
            )}
          </p>
          {officer.address && <p className="mt-1 text-[var(--fg-soft)]">{officer.address}</p>}
          <p className="mt-2 text-xs text-[var(--fg-faint)]">
            शिकायत की पावती 24 घंटे में और निपटारा 15 दिन में किया जाएगा।
          </p>
        </div>
      )}
    </div>
  )
}
