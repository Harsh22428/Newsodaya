import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getConfig, getPublicReports } from '@/lib/api'
import { isLang } from '@/lib/routing'
import { ReportFab, ReportIntro, ReportItem } from '@/components/publicreport'
import { EmptyState } from '@/components/ui'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'पब्लिक रिपोर्ट',
  description: 'अपने इलाके की समस्या फोटो के साथ पोस्ट करें। हर पोस्ट मॉडरेशन के बाद प्रकाशित होती है।',
  alternates: { canonical: '/public-report' },
}

/**
 * NOTE: this route carries NO ad slots, on purpose.
 *
 * User-generated content on an ad-bearing page makes the publisher liable for
 * whatever is on it, and ADSENSE §2.4 recommends serving no ads here at all
 * until the account is approved and the moderation queue has a track record.
 */
export default async function PublicReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ city?: string; category?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { city, category } = await searchParams

  const [config, reports] = await Promise.all([
    getConfig(lang),
    getPublicReports({ city, category, limit: 30 }),
  ])
  const disclaimer = config.legal.ugcDisclaimer

  return (
    <div className="wrap max-w-[760px] py-6">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]">पब्लिक रिपोर्ट</h1>
      <ReportIntro disclaimer={disclaimer} />

      {reports.data.length === 0 ? (
        <EmptyState
          title="अभी कोई रिपोर्ट प्रकाशित नहीं हुई है"
          hint="पहली रिपोर्ट आप पोस्ट करें — मॉडरेशन के बाद यह सबको दिखेगी।"
        />
      ) : (
        <div>
          {reports.data.map((r) => (
            <ReportItem key={r.id} report={r} disclaimer={disclaimer} />
          ))}
        </div>
      )}

      <ReportFab />
    </div>
  )
}
