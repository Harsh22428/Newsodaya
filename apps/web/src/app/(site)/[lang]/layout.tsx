import { notFound } from 'next/navigation'
import { getBreaking, getConfig } from '@/lib/api'
import { getCurrentUser, getSelectedCity } from '@/lib/session'
import { isLang } from '@/lib/routing'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { BottomTabBar } from '@/components/layout/BottomTabBar'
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

      <Header
        config={config}
        lang={lang}
        breaking={breaking}
        user={user}
        city={citySlug ? { slug: citySlug, name: citySlug } : null}
      />

      {/* pb-16 keeps the last row clear of the bottom tab bar on mobile. */}
      <main className="min-h-[60vh] pb-16 md:pb-0">{children}</main>

      <Footer config={config} lang={lang} />
      <BottomTabBar lang={lang} />
    </>
  )
}
