import { notFound } from 'next/navigation'
import { getBreaking, getCityFeed, getConfig, getHomeFeed, getStates } from '@/lib/api'
import { getCurrentUser, getSelectedCity } from '@/lib/session'
import { isLang } from '@/lib/routing'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { BottomTabBar } from '@/components/layout/BottomTabBar'
import { HeaderOffset } from '@/components/layout/HeaderOffset'
import { AppShell } from '@/components/layout/AppShell'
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
  const [config, breaking, user, citySlug, states, latest] = await Promise.all([
    getConfig(lang),
    getBreaking(lang),
    getCurrentUser(),
    getSelectedCity(),
    getStates(),
    // The same cached read the home page makes; here it only supplies the
    // "अपडेटेड" time in the date line.
    getHomeFeed({ lang, limit: 18 }),
  ])
  const updatedAt = latest.data
    .map((a) => a.publishedAt)
    .sort()
    .at(-1)

  // The cookie holds a slug. Showing it raw put "kanpur-nagar" in the header
  // of a Hindi page; the city feed already carries both names and is cached.
  const cityInfo = citySlug
    ? await getCityFeed(citySlug, { lang, limit: 1 })
        .then((r) => r.city ?? null)
        .catch(() => null)
    : null
  const cityName =
    (lang === 'en' ? cityInfo?.name_en : (cityInfo?.name_hi ?? cityInfo?.name_en)) ?? citySlug

  return (
    // data-lang scopes script-specific type rules: label tracking is switched
    // off for Devanagari (see --tracking-label in globals.css). <html lang>
    // is fixed by the root layout, so it cannot carry this.
    <div data-lang={lang} className="contents">
      <OrganizationLd siteUrl={SITE_URL} />
      <WebSiteLd siteUrl={SITE_URL} />

      <HeaderOffset />

      <Header
        config={config}
        lang={lang}
        breaking={breaking}
        user={user}
        updatedAt={updatedAt}
        city={citySlug ? { slug: citySlug, name: cityName ?? citySlug } : null}
      />

      {/* Clears the bottom tab bar, which only exists below md -- plus the
          iOS home indicator, or the last row sits under it on a notched
          phone. dvh rather than vh so the reserved height does not jump when
          mobile Safari's toolbar collapses. */}
      <main className="min-h-[60dvh] pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>

      <Footer config={config} lang={lang} states={states} />
      <BottomTabBar lang={lang} />
      <AppShell citySlug={citySlug} />
    </div>
  )
}
