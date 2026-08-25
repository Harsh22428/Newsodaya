import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  getAllHoroscopes,
  getBreaking,
  getHomeFeed,
  getPublicReports,
  getShortNews,
} from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { istDateKey } from '@/lib/format'
import { BreakingBox, CardGrid, CityPrompt, LeadStory } from '@/components/home'
import { ShortNewsPreview } from '@/components/shortnews'
import { RashifalStrip } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { BlockTitle, EmptyState } from '@/components/ui'
import { ItemListLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

/**
 * Home (PRD §6.2). Block order is the sketch's, not rearranged for taste:
 *
 *   1. breaking box (6 lines)   5. आपके शहर की खबरें
 *   2. ad slot 300×250          6. शॉर्ट खबरें preview
 *   3. lead story               7. राशिफल strip
 *   4. card grid                8. more feed
 */
export const revalidate = 60

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ city?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { city } = await searchParams

  const [breaking, feed, shorts, horoscopes, reports] = await Promise.all([
    getBreaking(lang),
    getHomeFeed({ lang, city, limit: 13 }),
    getShortNews({ lang, limit: 5 }),
    getAllHoroscopes(lang),
    getPublicReports({ limit: 3 }),
  ])

  const articles = feed.data
  const [lead, ...rest] = articles
  const grid = rest.slice(0, 6)
  const more = rest.slice(6)
  const today = istDateKey()

  return (
    <div className="wrap py-5">
      <ItemListLd articles={articles} siteUrl={SITE_URL} name="मुख्य खबरें" />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        {/* ------------------------------------------------ main column --- */}
        <div className="min-w-0">
          <BreakingBox items={breaking} lang={lang} />

          <AdSlot placement="home-atf" size="300x250" className="my-6" />

          {lead ? (
            <LeadStory article={lead} lang={lang} />
          ) : (
            <EmptyState
              title="अभी कोई खबर प्रकाशित नहीं हुई है"
              hint="संपादक के प्रकाशित करते ही खबरें यहाँ दिखेंगी।"
            />
          )}

          {grid.length > 0 && (
            <section className="mt-9">
              <BlockTitle title="ताज़ा खबरें" href={localePath('/news', lang)} />
              <CardGrid articles={grid} lang={lang} />
            </section>
          )}

          {/* The local-first hook. Prompt when no city is chosen, city strip
              when one is (PRD §6.2 block 5). */}
          {!city && (
            <section className="mt-9">
              <CityPrompt lang={lang} />
            </section>
          )}

          {more.length > 0 && (
            <section className="mt-9">
              <BlockTitle title="और खबरें" />
              <CardGrid articles={more} lang={lang} />
            </section>
          )}
        </div>

        {/* ------------------------------------------------------- rail ---
            Sticky from `lg` up: the main column runs several screens longer
            than the rail, and without this the शॉर्ट खबरें and राशिफल boxes
            are stranded at the top of the page after the first scroll. */}
        <aside className="space-y-6 self-start lg:rail-sticky">
          <AdSlot placement="rail-top" size="300x250" />

          <section className="railbox">
            <BlockTitle title="शॉर्ट खबरें" href={localePath('/short-news', lang)} />
            {shorts.data.length ? (
              <ShortNewsPreview items={shorts.data} />
            ) : (
              <p className="text-sm text-[var(--fg-soft)]">अभी कोई फ़्लैश नहीं।</p>
            )}
          </section>

          <section className="railbox">
            <BlockTitle title="आज का राशिफल" href={localePath('/rashifal', lang)} />
            {horoscopes.length ? (
              <RashifalStrip items={horoscopes} lang={lang} />
            ) : (
              <p className="text-sm text-[var(--fg-soft)]">आज का राशिफल जल्द।</p>
            )}
          </section>

          <section className="railbox">
            <BlockTitle title="पब्लिक रिपोर्ट" href={localePath('/public-report', lang)} />
            {reports.data.length ? (
              <ul className="space-y-2.5 text-sm">
                {reports.data.map((r) => (
                  <li key={r.id}>
                    <Link href={localePath('/public-report', lang)} className="hover:underline">
                      <b className="text-[var(--dawn3)]">
                        {r.city?.name_hi ?? r.city?.name_en ?? 'स्थानीय'}
                      </b>
                      <span className="text-[var(--fg-soft)]">
                        {' '}
                        — {r.title} · {r.metooCount} प्रभावित
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--fg-soft)]">
                अभी कोई रिपोर्ट प्रकाशित नहीं हुई है।
              </p>
            )}
          </section>

          <p className="text-xs text-[var(--fg-faint)]">
            <Link href={`/short-news/${today}`} className="hover:underline">
              आज की सभी शॉर्ट खबरें ▸
            </Link>
          </p>
        </aside>
      </div>
    </div>
  )
}
