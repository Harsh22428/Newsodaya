import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  getAllHoroscopes,
  getBreaking,
  getCityFeed,
  getConfig,
  getFormatFeed,
  getHomeFeed,
  getPublicReports,
  getQuizzes,
  getRelated,
  getSectionFeed,
  getShortNews,
  getStates,
  getWeather,
  getWebStories,
} from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { getSelectedCity } from '@/lib/session'
import { istDateKey } from '@/lib/format'
import {
  BreakingBox,
  CardGrid,
  CityPrompt,
  CityStrip,
  EditorPicks,
  LeadStory,
  SectionStrip,
  StateBlock,
  TopStories,
} from '@/components/home'
import { ShortNewsPreview, ShortNewsRail } from '@/components/shortnews'
import { RashifalStrip } from '@/components/rashifal'
import { AdSlot } from '@/components/ads/AdSlot'
import { BlockTitle, Chip, EmptyState } from '@/components/ui'
import { ElectionBoard, RatesStrip, VideoBlock, WebStoriesRow } from '@/components/formats'
import { QuizCard } from '@/components/formats/QuizCard'
import { ItemListLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

/**
 * Sections that never get a home strip, whatever the nav says.
 *
 * `news` IS the main feed above. The rest are not article sections at all:
 * they are products with their own page and their own block on this one.
 */
const NO_STRIP = new Set(['news', 'rashifal', 'trending', 'public-report', 'short-news'])

/**
 * One strip per section in the top nav, in nav order, capped here.
 *
 * It used to be three hardcoded slugs, and the page that produced was six
 * phone screens with 93 links on it -- against 18 to 37 screens and 230 to
 * 660 links on the eight sites in docs/ui-review. A front page that short
 * reads as a site with nothing on it, and a reader who wants खेल has to
 * leave the page to find out whether there is any. The cap stops the page
 * becoming a sitemap; a section with no stories drops out on its own.
 *
 * Each strip is one cached, tagged fetch, and all of them go out in the same
 * parallel round as everything else on the page.
 */
const MAX_STRIPS = 10

/**
 * Home (PRD §6.2).
 *
 * Block order, main column:
 *
 *   1. lead + मुख्य खबरें stack     (first on a phone)
 *   2. breaking box                 (first from tablet up)
 *   3. ad slot, when ads are on
 *   4. ताज़ा खबरें grid
 *   5. आपके शहर की / अपना शहर चुनें
 *   6. शॉर्ट खबरें swipe row         (phone and tablet)
 *   7. four section strips
 *   8. राज्यवार खबरें
 *   9. the remaining section strips
 *  10. राशिफल                        (phone and tablet)
 *  11. और खबरें
 *
 * The rail carries संपादक की पसंद, शॉर्ट खबरें, राशिफल, पब्लिक रिपोर्ट and
 * ट्रेंडिंग on desktop and stacks below the main column on a phone.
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
  // ?city= overrides for a one-off look; otherwise the reader's saved city.
  // The layout already reads cookies, so this does not make the page any
  // less cacheable than it is.
  const city = (await searchParams).city ?? (await getSelectedCity()) ?? undefined

  // Config first: it decides which sections get a strip. It is cached for
  // five minutes and the layout has already asked for it on this request, so
  // this is a memoised read, not a second waterfall level.
  const config = await getConfig(lang)
  const stripSlugs = config.sections
    .filter((s) => (s as { isInTopNav?: boolean }).isInTopNav !== false)
    .map((s) => s.slug)
    .filter((slug) => !NO_STRIP.has(slug))
    .slice(0, MAX_STRIPS)

  // Every one of these is independently cached and tagged, so a cold render
  // costs one round of parallel fetches.
  const [
    breaking,
    feed,
    shorts,
    horoscopes,
    reports,
    states,
    cityFeed,
    strips,
    videos,
    photos,
    stories,
    quizzes,
    weather,
  ] = await Promise.all(
    [
      getBreaking(lang),
      getHomeFeed({ lang, city, limit: 18 }),
      getShortNews({ lang, limit: 8 }),
      getAllHoroscopes(lang),
      getPublicReports({ limit: 3 }),
      getStates(),
      // Only fetched when a city is actually chosen -- the prompt is what
      // renders otherwise, and an unused feed is a wasted round trip.
      city
        ? getCityFeed(city, { lang, limit: 4 }).catch(() => null)
        : Promise.resolve(null),
      Promise.all(
        stripSlugs.map((slug) =>
          getSectionFeed(slug, { lang, limit: 5 })
            .then((r) => ({ slug, articles: r.data, section: r.section }))
            // A section with no articles yet, or a failed fetch, drops out of
            // the page rather than rendering an empty block.
            .catch(() => ({ slug, articles: [], section: undefined })),
        ),
      ),
      getFormatFeed('video', { lang, limit: 4 }),
      getFormatFeed('photo', { lang, limit: 3 }),
      getWebStories({ lang, limit: 8 }),
      getQuizzes(lang, 1),
      // Weather for the reader's own city, or Lucknow as the masthead city
      // until they pick one -- a strip with a temperature in it is the proof
      // that the page was made today.
      getWeather(city ?? 'lucknow'),
    ],
  )

  const articles = feed.data
  const [lead, ...rest] = articles
  // The hero's companion stack, then the grid, then the tail.
  const topStories = rest.slice(0, 4)
  const grid = rest.slice(4, 10)
  const more = rest.slice(10)
  const picks = articles.filter((a) => a.isEditorPick).slice(0, 5)
  // One more cached read, and only when there is a lead to hang it on.
  const leadRelated = lead ? await getRelated(lead.id) : []
  const today = istDateKey()

  const sectionName = (slug: string) =>
    config.sections.find((s) => s.slug === slug)?.[lang === 'en' ? 'name_en' : 'name_hi'] ?? slug

  const cityName =
    cityFeed?.city?.name_hi ?? cityFeed?.city?.name_en ?? city ?? 'आपका शहर'

  const liveStrips = strips.filter((s) => s.articles.length > 0)
  const STRIPS_BEFORE_STATES = 4

  return (
    <div className="wrap py-4 sm:py-5 lg:py-6">
      <ItemListLd articles={articles} siteUrl={SITE_URL} name="मुख्य खबरें" />

      {/* Two columns only from lg (1024px) up. Below that the rail stacks,
          because a 300px ad plus a readable feed does not fit in a tablet's
          portrait width -- and the rail is given a fixed 300px rather than a
          ratio so the ad slots inside it are never squeezed narrower than the
          creative they reserve height for. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:gap-10 xl:grid-cols-[minmax(0,1fr)_336px]">
        {/* ------------------------------------------------ main column --- */}
        {/* flex + gap rather than space-y, so the hero can be reordered
            ahead of the breaking box on a phone without the margins landing
            on the wrong siblings. */}
        <div className="flex min-w-0 flex-col gap-8 sm:gap-9">
          <BreakingBox items={breaking} lang={lang} />

          {/* --- the hero block: lead + companion headline stack ---------
              First on a phone, ahead of the breaking box. Box-then-lead put
              the lead headline at 738px of an 839px screen; the lead is the
              page's one editorial judgement and has to be what the first
              screen shows. From md the box is a thin two-column strip and
              goes back on top. */}
          {lead ? (
            <div className="grid gap-6 max-md:-order-1 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
              <LeadStory article={lead} lang={lang} related={leadRelated} />
              <TopStories articles={topStories} lang={lang} />
            </div>
          ) : (
            <EmptyState
              title="अभी कोई खबर प्रकाशित नहीं हुई है"
              hint="संपादक के प्रकाशित करते ही खबरें यहाँ दिखेंगी।"
              action={{ href: localePath('/short-news', lang), label: 'शॉर्ट खबरें देखें' }}
            />
          )}

          {/* in-article, not 300x250: a fixed 300px creative centred in a
              700px column leaves ~200px of blank paper on each side and reads
              as a rendering failure. This unit fills the measure. */}
          {/* Counting day only: the desk switches this on in the CMS. Under
              the lead, not over it -- the board is context for the lead story,
              and on results day the lead IS the result. */}
          {config.election && <ElectionBoard election={config.election} lang={lang} />}

          <RatesStrip rates={config.rates} weather={weather} />

          <AdSlot placement="home-atf" size="in-article" />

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
              href={localePath(`/${city}`, lang)}
              lang={lang}
            />
          ) : (
            !city && <CityPrompt lang={lang} />
          )}

          {/* --- शॉर्ट खबरें, for phones and tablets ----------------------
              A swipe row, high on the page. It has a rail box on desktop; on
              a phone the rail stacks below EVERYTHING, so without this a
              reader would scroll past the whole feed to reach one of the
              five things in the bottom tab bar. */}
          {shorts.data.length > 0 && (
            <section className="lg:hidden">
              <BlockTitle title="शॉर्ट खबरें" href={localePath('/short-news', lang)} />
              <ShortNewsRail items={shorts.data} href={localePath('/short-news', lang)} />
            </section>
          )}

          {/* --- one strip per section, alternating shape ----------------- */}
          {liveStrips.slice(0, STRIPS_BEFORE_STATES).map((s, i) => (
            <SectionStrip
              key={s.slug}
              title={s.section?.name_hi ?? sectionName(s.slug)}
              href={localePath(`/${s.slug}`, lang)}
              articles={s.articles}
              lang={lang}
              variant={i % 2 === 0 ? 'lead' : 'cards'}
            />
          ))}

          <VideoBlock videos={videos.data} lang={lang} />

          {/* Mid-page on purpose: after the reader has seen what the national
              sections hold, before the long tail. */}
          <StateBlock states={states} lang={lang} />

          <WebStoriesRow stories={stories} lang={lang} />

          {photos.data.length > 0 && (
            <SectionStrip
              title="फोटो"
              href={localePath('/photos', lang)}
              articles={photos.data}
              lang={lang}
              variant={photos.data.length >= 3 ? 'cards' : 'lead'}
            />
          )}

          {liveStrips.slice(STRIPS_BEFORE_STATES).map((s, i) => (
            <SectionStrip
              key={s.slug}
              title={s.section?.name_hi ?? sectionName(s.slug)}
              href={localePath(`/${s.slug}`, lang)}
              articles={s.articles}
              lang={lang}
              variant={(i + STRIPS_BEFORE_STATES) % 2 === 0 ? 'lead' : 'cards'}
            />
          ))}

          {/* राशिफल for phones; desktop has it in the rail. */}
          {horoscopes.length > 0 && (
            <section className="railbox lg:hidden">
              <BlockTitle title="आज का राशिफल" href={localePath('/rashifal', lang)} />
              <RashifalStrip items={horoscopes} lang={lang} />
            </section>
          )}

          {more.length > 0 && (
            <section>
              <BlockTitle title="और खबरें" />
              <CardGrid articles={more} lang={lang} />
            </section>
          )}
        </div>

        {/* ------------------------------------------------------- rail ---
            Flows with the page; only the low ad sticks. The rail carries
            enough modules now to run most of the main column's length, which
            is what stops the right half of a laptop screen going blank. */}
        <aside className="min-w-0 space-y-6 self-start">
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

          {quizzes[0] && (
            <section className="railbox">
              <BlockTitle title="आज का क्विज़" href={localePath('/quiz', lang)} more="पिछले सवाल" />
              <QuizCard quiz={quizzes[0]} compact />
            </section>
          )}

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

          {/* A second unit low in the rail. Without it the rail ended a third
              of the way down and the right half of a laptop screen was blank
              paper for the rest of the page. */}
          <div className="hidden lg:block lg:rail-sticky">
            <AdSlot placement="rail-mid" size="300x250" />
          </div>

          {config.trendingChips.length > 0 && (
            <section className="railbox hidden lg:block">
              <BlockTitle title="ट्रेंडिंग" />
              <div className="flex flex-wrap gap-2">
                {config.trendingChips.map((t) => (
                  <Chip key={t.slug} href={localePath(`/tag/${t.slug}`, lang)}>
                    {lang === 'en' ? (t.name_en ?? t.name_hi) : t.name_hi}
                  </Chip>
                ))}
              </div>
            </section>
          )}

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
