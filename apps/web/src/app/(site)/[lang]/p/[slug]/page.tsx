import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLang } from '@/lib/routing'

export const revalidate = 3600

/**
 * Policy pages (Privacy, Terms, Grievance Officer, Editorial Policy…).
 *
 * Required four times over: IT Rules 2021, the DPDP Act, Play Store, and
 * AdSense (ADSENSE §3.1). The slugs are seeded from day one so the routes and
 * footer links exist; the copy is written into the CMS by the client, since it
 * has to name a real entity and a real postal address.
 */
const KNOWN = new Set([
  'privacy-policy',
  'terms',
  'about',
  'contact',
  'editorial-policy',
  'corrections-policy',
  'grievance-officer',
  'disclaimer',
])

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  return { title: slug.replace(/-/g, ' '), alternates: { canonical: `/p/${slug}` } }
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>
}) {
  const { lang, slug } = await params
  if (!isLang(lang) || !KNOWN.has(slug)) notFound()

  return (
    <div className="wrap max-w-[760px] py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em] capitalize">
        {slug.replace(/-/g, ' ')}
      </h1>
      <div className="disclaimer">
        यह पेज अभी तैयार किया जा रहा है। सामग्री CMS से प्रकाशित की जाएगी।
      </div>
    </div>
  )
}
