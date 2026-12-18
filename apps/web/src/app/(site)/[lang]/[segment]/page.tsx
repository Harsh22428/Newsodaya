import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCityFeed, getHomeFeed, getSectionFeed, getShortNews, getStates, ApiError } from '@/lib/api'
import { isLang, localePath, resolveSegment } from '@/lib/routing'
import { sectionLabel } from '@/lib/i18n'
import { ArticleRow, CardGrid, LeadStory, TopStories } from '@/components/home'
import { AdSlot } from '@/components/ads/AdSlot'
import { BlockTitle, Chip, EmptyState } from '@/components/ui'
import { ShortNewsPreview } from '@/components/shortnews'
import { orderStates, PRIORITY_STATE_COUNT } from '@/lib/geo'
import { BreadcrumbLd, ItemListLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const revalidate = 60

/**
 * One route for two URL shapes.
 *
 * PRD §5.2 puts sections and cities both at the root -- /crime/ and /lucknow/
 * are indistinguishable to the router, so this resolves which it is and picks
 * the template. Route groups or a middleware rewrite would split that decision
 * across two files and let them drift.
 */
async function load(segment: string, lang: 'hi' | 'en', cursor?: string) {
  const resolved = await resolveSegment(segment)
  if (resolved.kind === 'unknown') return null

  if (resolved.kind === 'section') {
    const feed = await getSectionFeed(segment, { lang, limit: 21, cursor })
    return {
      kind: 'section' as const,
      title: sectionLabel(
        {
          slug: resolved.slug,
          name_hi: feed.section?.name_hi ?? resolved.name_hi ?? segment,
          name_en: feed.section?.name_en ?? resolved.name_en,
        },
        lang,
      ),
      articles: feed.data,
      nextCursor: feed.meta?.nextCursor ?? null,
    }
  }

  try {
    const feed = await getCityFeed(segment, { lang, limit: 21, cursor })
    return {
      kind: 'city' as const,
      title: feed.city?.name_hi ?? feed.city?.name_en ?? segment,
      articles: feed.data,
      nextCursor: feed.meta?.nextCursor ?? null,
    }
  } catch (err) {
    // Neither a section nor a city -- a genuine 404, not an error page.
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; segment: string }>
}): Promise<Metadata> {
  const { lang, segment } = await params
  if (!isLang(lang)) return {}
  const data = await load(segment, lang)
  if (!data) return {}

  const title =
    segment === 'news'
      ? data.title
      : data.kind === 'city'
        ? `${data.title} की खबरें`
        : `${data.title} — ताज़ा खबरें`
  const path = localePath(`/${segment}`, lang)

  return {
    title,
    description:
      segment === 'news'
        ? 'स्थानीय, राज्य और राष्ट्रीय ख़बरें हिन्दी में।'
        : data.kind === 'city'
          ? `${data.title} और आसपास की ताज़ा खबरें, हिन्दी में।`
          : `${data.title} की ताज़ा खबरें, हिन्दी में।`,
    alternates: { canonical: path },
    openGraph: { title, url: path, type: 'website' },
  }
}

export default async function SegmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; segment: string }>
  searchParams: Promise<{ cursor?: string }>
}) {
  const { lang, segment } = await params
  if (!isLang(lang)) notFound()
  const { cursor } = await searchParams

  const data = await load(segment, lang, cursor)
  if (!data) notFound()

  // Page two onwards is a plain list. The lead-and-stack front belongs to
  // the newest stories; repeating that shape for stories 22-42 would dress
  // last week's item as today's lead.
  const lead = cursor ? undefined : data.articles[0]
  const rest = cursor ? [] : data.articles.slice(1)
  // The lead shares the hero row with the next four headlines, exactly as on
  // home. Given the full 1180px column to itself it rendered a 1120x630
  // photograph -- a billboard, not a section front -- and pushed every other
  // story in the section below the fold.
  const topStories = rest.slice(0, 4)
  const grid = rest.slice(4, 10)
  const list = rest.slice(10)

  const heading = data.kind === 'city' ? `${data.title} की खबरें` : data.title

  // Rail content. All three are reads the home page already keeps warm.
  const [latest, shorts, states] = await Promise.all([
    getHomeFeed({ lang, limit: 18 }),
    getShortNews({ lang, limit: 5 }),
    segment === 'rajya' ? getStates() : Promise.resolve([]),
  ])
  const onPage = new Set(data.articles.map((a) => String(a.id)))
  const elsewhere = latest.data.filter((a) => !onPage.has(String(a.id))).slice(0, 6)

  return (
    <div className="wrap py-6">
      <BreadcrumbLd
        siteUrl={SITE_URL}
        items={[
          { name: 'होम', path: localePath('/', lang) },
          { name: heading, path: localePath(`/${segment}`, lang) },
        ]}
      />
      <ItemListLd articles={data.articles} siteUrl={SITE_URL} name={heading} />

      <header className="mb-6 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">{heading}</h1>
        {data.kind === 'city' && (
          <p className="mt-1 text-sm text-[var(--fg-soft)]">
            आपके शहर की ताज़ा खबरें, सबसे नई पहले।
          </p>
        )}
      </header>

      {/* राज्य is the one section with an obvious second level: which state.
          The chips open that state's district list. */}
      {states.length > 0 && (
        <nav aria-label="राज्य चुनें" className="chiprow chiprow-fade wrap-bleed mb-6">
          {orderStates(states)
            .slice(0, PRIORITY_STATE_COUNT)
            .map((s) => (
              <Chip key={s.slug} href={`${localePath('/city', lang)}?state=${s.slug}`}>
                {s.name_hi ?? s.name_en}
              </Chip>
            ))}
          <Chip href={localePath('/city', lang)}>सभी राज्य ▸</Chip>
        </nav>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0">

      {cursor && data.articles.length > 0 ? (
        <div>
          {data.articles.map((a) => (
            <ArticleRow key={a.id} article={a} lang={lang} />
          ))}
        </div>
      ) : !lead ? (
        <EmptyState
          title="इस सेक्शन में अभी कोई खबर नहीं है"
          hint="जैसे ही कोई खबर प्रकाशित होगी, यहाँ दिखेगी।"
        />
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <LeadStory article={lead} lang={lang} />
            <TopStories articles={topStories} lang={lang} title="इस सेक्शन में और" />
          </div>

          <AdSlot placement="section-atf" size="728x90" className="my-8" />

          {grid.length > 0 && <CardGrid articles={grid} lang={lang} />}

          {list.length > 0 && (
            <section className="mt-10">
              <BlockTitle title="और खबरें" />
              <div>
                {list.map((a) => (
                  <ArticleRow key={a.id} article={a} lang={lang} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

        </div>

        {/* The same job the home rail does: something to read that is not
            this section, so the page is not a dead end for a reader who has
            seen everything in it. */}
        <aside className="min-w-0 space-y-6 self-start">
          {elsewhere.length > 0 && (
            <section className="railbox">
              <BlockTitle title="ताज़ा खबरें" href={localePath('/', lang)} more="होम" />
              <ol className="ranklist">
                {elsewhere.map((a, i) => (
                  <li key={a.id}>
                    <span className="rank" aria-hidden>
                      {i + 1}
                    </span>
                    <Link href={localePath(a.href, lang)} className="group min-w-0 flex-1">
                      <h3 className="line-clamp-3 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn3)]">
                        {a.title}
                      </h3>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {shorts.data.length > 0 && (
            <section className="railbox">
              <BlockTitle title="शॉर्ट खबरें" href={localePath('/short-news', lang)} />
              <ShortNewsPreview items={shorts.data} />
            </section>
          )}
          <div className="hidden lg:block lg:rail-sticky">
            <AdSlot placement="section-rail" size="300x250" />
          </div>
        </aside>
      </div>

      {/* A section front used to stop at 21 stories with no way to the 22nd.
          A plain link, not a client-side "load more": each page is its own
          cacheable, crawlable URL. */}
      {(cursor || data.nextCursor) && (
        <nav
          aria-label="और पेज"
          className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5"
        >
          {cursor ? (
            <Link
              href={localePath(`/${segment}`, lang)}
              className="btn btn-ghost px-4 py-2.5 text-sm"
            >
              <span aria-hidden>◂</span> ताज़ा खबरें
            </Link>
          ) : (
            <span />
          )}
          {data.nextCursor && (
            <Link
              href={`${localePath(`/${segment}`, lang)}?cursor=${encodeURIComponent(data.nextCursor)}`}
              rel="next"
              className="btn btn-primary px-4 py-2.5 text-sm"
            >
              और खबरें <span aria-hidden>▸</span>
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
