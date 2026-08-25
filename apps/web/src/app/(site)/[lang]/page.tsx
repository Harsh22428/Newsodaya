import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  getAllHoroscopes,
  getBreaking,
  getCityFeed,
  getConfig,
  getHomeFeed,
  getPublicReports,
  getSectionFeed,
  getShortNews,
} from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { istDateKey } from '@/lib/format'
import {
  BreakingBox,
  CardGrid,
  CityPrompt,
  CityStrip,
  EditorPicks,
  LeadStory,
  SectionStrip,
  TopStories,
} from '@/components/home'
import { ShortNewsPreview } from '@/components/shortnews'
import { RashifalStrip } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { BlockTitle, EmptyState } from '@/components/ui'
import { ItemListLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

/**
 * Sections given their own strip on the home page, in priority order.
 *
 * Three, not "all of them". Every strip is a fetch and roughly a screen of
 * height; sixteen would turn the home page into a sitemap. These three are
 * the ones the PRD's §5.1 ordering puts at the top of the section list, minus
 * `news` (which IS the main feed above) and the verticals (राशिफल, अध्यात्म
 * and जॉब्स already have their own rail boxes and tabs).
 */
const STRIP_SECTIONS = ['desh', 'rajya', 'crime'] as const

/**
 * Home (PRD §6.2).
 *
 * The block order below follows the sketch, with ONE deliberate change: the
 * 300×250 ATF ad now sits after the hero block instead of before it. Above
 * the lead story it pushed the LCP element off a 360px screen entirely, which
 * costs both the Core Web Vitals budget (PRD §10) and the one impression the
 * page exists to earn. Same slot, same reserved height, one position later.
 *
 *   1. breaking box (6 lines)   5. आपके शहर की / अपना शहर चुनें
 *   2. lead + मुख्य खबरें stack  6. section strips (देश, राज्य, क्राइम)
 *   3. ad slot 300×250          7. शॉर्ट खबरें + राशिफल (mobile)
 *   4. ताज़ा खबरें grid          8. और खबरें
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

  // One waterfall level, not several. Every one of these is independently
  // cached and tagged, so a cold render costs one round of parallel fetches.
  const [breaking, feed, shorts, horoscopes, reports, config, cityFeed, strips] = await Promise.all(
    [
      getBreaking(lang),
      getHomeFeed({ lang, city, limit: 18 }),
      getShortNews({ lang, limit: 5 }),
      getAllHoroscopes(lang),
      getPublicReports({ limit: 3 }),
      getConfig(lang),
      // Only fetched when a city is actually chosen -- the prompt is what
      // renders otherwise, and an unused feed is a wasted round trip.
      city
        ? getCityFeed(city, { lang, limit: 4 }).catch(() => null)
        : Promise.resolve(null),
      Promise.all(
        STRIP_SECTIONS.map((slug) =>
          getSectionFeed(slug, { lang, limit: 4 })
            .then((r) => ({ slug, articles: r.data, section: r.section }))
            // A section with no articles yet, or a failed fetch, drops out of
            // the page rather than rendering an empty block.
            .catch(() => ({ slug, articles: [], section: undefined })),
        ),
      ),
    ],
  )

  const articles = feed.data
  const [lead, ...rest] = articles
  // The hero's companion stack, then the grid, then the tail.
  const topStories = rest.slice(0, 4)
  const grid = rest.slice(4, 10)
  const more = rest.slice(10)
  const picks = articles.filter((a) => a.isEditorPick).slice(0, 5)
  const today = istDateKey()

  const sectionName = (slug: string) =>
    config.sections.find((s) => s.slug === slug)?.[lang === 'en' ? 'name_en' : 'name_hi'] ?? slug

  const cityName =
    cityFeed?.city?.name_hi ?? cityFeed?.city?.name_en ?? city ?? 'आपका शहर'

  return (
    <div className="wrap py-5">
      <ItemListLd articles={articles} siteUrl={SITE_URL} name="मुख्य खबरें" />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        {/* ------------------------------------------------ main column --- */}
        <div className="min-w-0 space-y-9">
          <BreakingBox items={breaking} lang={lang} />

          {/* --- the hero block: lead + companion headline stack --------- */}
          {lead ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
              <LeadStory article={lead} lang={lang} />
              <TopStories articles={topStories} lang={lang} />
            </div>
          ) : (
            <EmptyState
              title="अभी कोई खबर प्रकाशित नहीं हुई है"
              hint="संपादक के प्रकाशित करते ही खबरें यहाँ दिखेंगी।"
              action={{ href: localePath('/short-news', lang), label: 'शॉर्ट खबरें देखें' }}
            />
          )}

          <AdSlot placement="home-atf" size="300x250" />

          {grid.length > 0 && (
            <section>
              <BlockTitle title="ताज़ा खबरें" href={localePath('/news', lang)} />
              <CardGrid articles={grid} lang={lang} />
            </section>
          )}

          {/* --- the local-first hook (PRD §6.2 block 5) ----------------- */}
          {cityFeed && cityFeed.data.length > 0 ? (
            <CityStrip
              articles={cityFeed.data}
              cityName={cityName}
              href={localePath(`/city/${city}`, lang)}
              lang={lang}
            />
          ) : (
            !city && <CityPrompt lang={lang} />
          )}

          {/* --- one strip per top section ------------------------------- */}
          {strips.map((s) =>
            s.articles.length > 0 ? (
              <SectionStrip
                key={s.slug}
                title={s.section?.name_hi ?? sectionName(s.slug)}
                href={localePath(`/${s.slug}`, lang)}
                articles={s.articles}
                lang={lang}
              />
            ) : null,
          )}

          {/* --- verticals, for mobile ----------------------------------
              These have rail boxes on desktop. On a phone the rail stacks
              below EVERYTHING, so without this a reader would have to scroll
              past the entire feed to reach शॉर्ट खबरें -- one of the five
              things in the bottom tab bar. Hidden from lg up so desktop does
              not show them twice. */}
          <div className="grid gap-6 sm:grid-cols-2 lg:hidden">
            {shorts.data.length > 0 && (
              <section className="railbox">
                <BlockTitle title="शॉर्ट खबरें" href={localePath('/short-news', lang)} />
                <ShortNewsPreview items={shorts.data} />
              </section>
            )}
            {horoscopes.length > 0 && (
              <section className="railbox">
                <BlockTitle title="आज का राशिफल" href={localePath('/rashifal', lang)} />
                <RashifalStrip items={horoscopes} lang={lang} />
              </section>
            )}
          </div>

          {more.length > 0 && (
            <section>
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

          <EditorPicks articles={picks} lang={lang} />

          {/* Hidden below lg only because the mobile verticals block above
              already renders these two, much further up the page. The ad and
              the पब्लिक रिपोर्ट box below stay visible at every width. */}
          <div className="hidden space-y-6 lg:block">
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
          </div>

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
