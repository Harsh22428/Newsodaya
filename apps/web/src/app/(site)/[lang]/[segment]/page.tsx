import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCityFeed, getSectionFeed, ApiError } from '@/lib/api'
import { isLang, localePath, resolveSegment } from '@/lib/routing'
import { ArticleRow, CardGrid, LeadStory, TopStories } from '@/components/home'
import { AdSlot } from '@/components/ads/AdSlot'
import { BlockTitle, EmptyState } from '@/components/ui'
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
async function load(segment: string, lang: 'hi' | 'en') {
  const resolved = await resolveSegment(segment)
  if (resolved.kind === 'unknown') return null

  if (resolved.kind === 'section') {
    const feed = await getSectionFeed(segment, { lang, limit: 21 })
    return {
      kind: 'section' as const,
      title: feed.section?.name_hi ?? resolved.name_hi ?? segment,
      articles: feed.data,
    }
  }

  try {
    const feed = await getCityFeed(segment, { lang, limit: 21 })
    return {
      kind: 'city' as const,
      title: feed.city?.name_hi ?? feed.city?.name_en ?? segment,
      articles: feed.data,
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
    data.kind === 'city' ? `${data.title} की खबरें` : `${data.title} — ताज़ा खबरें`
  const path = localePath(`/${segment}`, lang)

  return {
    title,
    description:
      data.kind === 'city'
        ? `${data.title} और आसपास की ताज़ा खबरें, हिन्दी में।`
        : `${data.title} की ताज़ा खबरें, हिन्दी में।`,
    alternates: {
      canonical: path,
      // hreflang between the two trees. Both must point at each other or
      // Google treats them as duplicates rather than translations.
      languages: { hi: `/${segment}`, en: `/en/${segment}` },
    },
    openGraph: { title, url: path, type: 'website' },
  }
}

export default async function SegmentPage({
  params,
}: {
  params: Promise<{ lang: string; segment: string }>
}) {
  const { lang, segment } = await params
  if (!isLang(lang)) notFound()

  const data = await load(segment, lang)
  if (!data) notFound()

  const [lead, ...rest] = data.articles
  // The lead shares the hero row with the next four headlines, exactly as on
  // home. Given the full 1180px column to itself it rendered a 1120x630
  // photograph -- a billboard, not a section front -- and pushed every other
  // story in the section below the fold.
  const topStories = rest.slice(0, 4)
  const grid = rest.slice(4, 10)
  const list = rest.slice(10)

  const heading = data.kind === 'city' ? `${data.title} की खबरें` : data.title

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

      {!lead ? (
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
  )
}
