import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getConfig, getPublicReports } from '@/lib/api'
import { isLang } from '@/lib/routing'
import {
  ReportFab,
  ReportFeature,
  ReportIntro,
  ReportItem,
  ReportRail,
  UgcDisclaimer,
} from '@/components/publicreport'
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

  const [first, ...rest] = reports.data

  return (
    <div className="wrap py-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_336px] xl:gap-10">
        <div className="min-w-0">
          <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]">पब्लिक रिपोर्ट</h1>
          <ReportIntro />

          {!first ? (
            <EmptyState
              title="अभी कोई रिपोर्ट प्रकाशित नहीं हुई है"
              hint="पहली रिपोर्ट आप पोस्ट करें — मॉडरेशन के बाद यह सबको दिखेगी।"
            />
          ) : (
            <div>
              <ReportFeature report={first} />
              {rest.map((r) => (
                <ReportItem key={r.id} report={r} />
              ))}
            </div>
          )}
        </div>

        <ReportRail reports={reports.data} active={category} />
      </div>

      <div className="mt-6">
        <UgcDisclaimer text={disclaimer} />
      </div>

      {/* On a wide screen the rail carries the same call to action. */}
      <div className="lg:hidden">
        <ReportFab />
      </div>
    </div>
  )
}
