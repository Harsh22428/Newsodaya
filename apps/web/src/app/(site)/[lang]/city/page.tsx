import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCitiesByState, getStates, searchCities } from '@/lib/api'
import { isLang, localePath, type Lang } from '@/lib/routing'
import { EmptyState } from '@/components/ui'
import { selectCityAction } from '@/app/actions/auth'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'अपना शहर चुनें',
  description: 'अपना राज्य और शहर चुनकर स्थानीय खबरें सबसे ऊपर देखें।',
  alternates: { canonical: '/city' },
}

/**
 * City picker (PRD §6.8).
 *
 * Server-rendered search rather than a client-side filter over all 725 cities:
 * shipping that list to the browser would cost more than the page itself, and
 * a typeahead that works without JS is the right default on a budget Android.
 */
export default async function CityPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ q?: string; state?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { q, state } = await searchParams

  const [states, results, cities] = await Promise.all([
    getStates(),
    q && q.length >= 2 ? searchCities(q) : Promise.resolve([]),
    state ? getCitiesByState(state) : Promise.resolve([]),
  ])

  return (
    <div className="wrap max-w-[760px] py-6">
      <h1 className="mb-1 font-display text-3xl font-bold tracking-[-0.015em]">अपना शहर चुनें</h1>
      <p className="mb-5 text-sm text-[var(--fg-soft)]">
        शहर चुनते ही आपकी होम फ़ीड उसी शहर की खबरों से शुरू होगी।
      </p>

      <form action={localePath('/city', lang)} className="field mb-6 flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="शहर या ज़िला खोजें…"
          aria-label="शहर खोजें"
          minLength={2}
        />
        <button type="submit" className="btn btn-primary shrink-0 px-5">
          खोजें
        </button>
      </form>

      {q && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm tracking-[0.1em] text-[var(--fg-faint)] uppercase">
            खोज परिणाम
          </h2>
          {results.length === 0 ? (
            <EmptyState title={`"${q}" से कोई शहर नहीं मिला`} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {results.map((c) => (
                <li key={c.id}>
                  <CityChoice
                    slug={c.slug}
                    lang={lang}
                    className="flex w-full items-baseline justify-between py-3 text-left hover:text-[var(--dawn3)]"
                  >
                    <span>{c.name_hi ?? c.name_en}</span>
                    <span className="text-xs text-[var(--fg-faint)]">
                      {c.state_hi ?? c.state_en}
                    </span>
                  </CityChoice>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {state && cities.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm tracking-[0.1em] text-[var(--fg-faint)] uppercase">
            शहर
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 md:grid-cols-4">
            {cities.map((c) => (
              <li key={c.id}>
                <CityChoice
                  slug={c.slug}
                  lang={lang}
                  className="block w-full py-1.5 text-left text-sm hover:text-[var(--dawn3)]"
                >
                  {c.name_hi ?? c.name_en}
                </CityChoice>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm tracking-[0.1em] text-[var(--fg-faint)] uppercase">
          राज्य चुनें
        </h2>
        <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 md:grid-cols-4">
          {states.map((s) => (
            <li key={s.id}>
              <Link
                href={`${localePath('/city', lang)}?state=${s.slug}`}
                className={`block py-1.5 text-sm hover:text-[var(--dawn3)] ${
                  state === s.slug ? 'font-semibold text-[var(--dawn3)]' : ''
                }`}
              >
                {s.name_hi ?? s.name_en}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/**
 * One city in the picker. A form rather than a link, because choosing has to
 * save the city (the cookie the home page's आपके शहर की block reads) and not
 * just visit it. Still works without JS.
 */
function CityChoice({
  slug,
  lang,
  className,
  children,
}: {
  slug: string
  lang: Lang
  className: string
  children: React.ReactNode
}) {
  return (
    <form action={selectCityAction}>
      <input type="hidden" name="lang" value={lang} />
      <button type="submit" name="city" value={slug} className={className}>
        {children}
      </button>
    </form>
  )
}
