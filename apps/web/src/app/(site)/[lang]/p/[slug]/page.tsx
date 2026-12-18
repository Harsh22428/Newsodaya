import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { POLICY_LINKS, PUBLIC_LANG } from '@/lib/i18n'

export const revalidate = 3600

/**
 * Policy pages (Privacy, Terms, Grievance Officer, Editorial Policy…).
 *
 * Required four times over: IT Rules 2021, the DPDP Act, Play Store, and
 * AdSense (ADSENSE §3.1). The slugs are seeded from day one so the routes and
 * footer links exist; the copy is written into the CMS by the client, since it
 * has to name a real entity and a real postal address.
 */
const getPolicy = (slug: string) => POLICY_LINKS.find((policy) => policy.slug === slug)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const policy = getPolicy(slug)
  return policy ? { title: policy.label, alternates: { canonical: `/p/${slug}` } } : {}
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>
}) {
  const { lang, slug } = await params
  const policy = getPolicy(slug)
  if (lang !== PUBLIC_LANG || !policy) notFound()

  return (
    <div className="wrap max-w-[760px] py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-[-0.015em]">
        {policy.label}
      </h1>
      <div className="disclaimer">
        यह पेज अभी तैयार किया जा रहा है। सामग्री CMS से प्रकाशित की जाएगी।
      </div>
    </div>
  )
}
