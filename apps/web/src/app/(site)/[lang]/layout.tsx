import { notFound } from 'next/navigation'
import { getBreaking, getConfig } from '@/lib/api'
import { getCurrentUser, getSelectedCity } from '@/lib/session'
import { isLang } from '@/lib/routing'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { BottomTabBar } from '@/components/layout/BottomTabBar'
import { HeaderOffset } from '@/components/layout/HeaderOffset'
import { OrganizationLd, WebSiteLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

/** hi and en are the only two trees; everything else 404s. */
export function generateStaticParams() {
  return [{ lang: 'hi' }, { lang: 'en' }]
}

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  // Both are cached and tagged, so this is one edge hit rather than a
  // round-trip per page render.
  const [config, breaking, user, citySlug] = await Promise.all([
    getConfig(lang),
    getBreaking(lang),
    getCurrentUser(),
    getSelectedCity(),
  ])

  return (
    <>
      <OrganizationLd siteUrl={SITE_URL} />
      <WebSiteLd siteUrl={SITE_URL} />

      <HeaderOffset />

      <Header
        config={config}
        lang={lang}
        breaking={breaking}
        user={user}
        city={citySlug ? { slug: citySlug, name: citySlug } : null}
      />

      {/* Clears the bottom tab bar, which only exists below md -- plus the
          iOS home indicator, or the last row sits under it on a notched
          phone. dvh rather than vh so the reserved height does not jump when
          mobile Safari's toolbar collapses. */}
      <main className="min-h-[60dvh] pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>

      <Footer config={config} lang={lang} />
      <BottomTabBar lang={lang} />
    </>
  )
}
