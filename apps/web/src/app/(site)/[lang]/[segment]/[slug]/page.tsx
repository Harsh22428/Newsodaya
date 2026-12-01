import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  getArticle,
  getConfig,
  getHomeFeed,
  getRelated,
  getSectionFeed,
  ApiError,
} from '@/lib/api'
import { getCurrentUser } from '@/lib/session'
import { isLang, localePath, parseArticleSlug } from '@/lib/routing'
import { ArticleImage, BlockTitle, Chip } from '@/components/ui'
import { ArticleCard, ArticleRow } from '@/components/home'
import { Byline, ReadingProgress, TextSizeControl } from '@/components/article'
import { BookmarkButton } from '@/components/article/BookmarkButton'
import { ReadTracker } from '@/components/article/ReadTracker'
import { ShareRow } from '@/components/article/ShareRow'
import { RichText } from '@/components/article/RichText'
import { AdSlot } from '@/components/ads/AdSlot'
import { BreadcrumbLd, NewsArticleLd } from '@/components/seo/JsonLd'
import { FollowRow, Gallery, Highlights, LiveTimeline, NextStory } from '@/components/formats'
import { VideoPlayer } from '@/components/formats/VideoPlayer'
import { ListenButton } from '@/components/formats/ListenButton'
import { CountRead } from '@/components/layout/AppShell'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const revalidate = 300

async function load(slugWithId: string, lang: 'hi' | 'en') {
  // The -<id> suffix is what actually resolves. A headline edit changes the
  // slug freely and the link keeps working (PRD §5.2).
  const { id } = parseArticleSlug(slugWithId)
  try {
    return await getArticle(id ? String(id) : slugWithId, lang)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; segment: string; slug: string }>
}): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLang(lang)) return {}
  const article = await load(slug, lang)
  if (!article) return {}

  const title = article.seoTitle ?? article.title
  const description = article.seoDescription ?? article.standfirst ?? undefined
  const img = article.heroImage
  // Fall back to the site card when a story has no hero. A WhatsApp share with
  // no preview image gets materially less engagement, and WhatsApp is the
  // single biggest share surface in this market -- so every article ships one.
  const ogImage = img?.og ?? img?.w16x9 ?? img?.url ?? '/og-default.svg'

  return {
    title,
    description,
    alternates: {
      canonical: article.canonicalUrl ?? localePath(article.href, lang),
      ...(article.translation
        ? {
            languages: {
              [article.language]: localePath(article.href, lang),
              [article.translation.language]: article.translation.href,
            },
          }
        : {}),
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: localePath(article.href, lang),
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt ?? undefined,
      authors: article.author ? [article.author.displayName] : undefined,
      section: article.section?.name_hi,
      // 1200×630, which is what WhatsApp reads for the link preview -- the
      // most important share surface in this market.
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: img?.alt ?? title }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ lang: string; segment: string; slug: string }>
}) {
  const { lang, segment, slug } = await params
  if (!isLang(lang)) notFound()

  const loaded = await load(slug, lang)
  if (!loaded) notFound()
  // The web app and the API deploy separately, and a cached response can
  // predate a field. A story must still render when the newer fields are
  // absent -- it is simply a standard story then.
  const article = {
    ...loaded,
    format: loaded.format ?? 'standard',
    highlights: loaded.highlights ?? [],
    liveUpdates: loaded.liveUpdates ?? [],
    gallery: loaded.gallery ?? [],
  }

  const sectionSlug = article.section?.slug ?? segment

  const [related, config, user, latest, sectionFeed] = await Promise.all([
    getRelated(article.id),
    getConfig(lang),
    getCurrentUser(),
    getHomeFeed({ lang, limit: 8 }),
    getSectionFeed(sectionSlug, { lang, limit: 10 }).catch(() => null),
  ])
  const url = `${SITE_URL}${localePath(article.href, lang)}`
  const sectionHref = localePath(`/${sectionSlug}`, lang)
  const sectionName = article.section?.name_hi ?? segment

  // Three onward lists, no story in two of them. Related is the tightest
  // match so it claims its stories first; the section list and the rail take
  // what is left.
  const seen = new Set<string>([String(article.id), ...related.map((r) => String(r.id))])
  const moreFromSection = (sectionFeed?.data ?? [])
    .filter((a) => !seen.has(String(a.id)))
    .slice(0, 6)
  moreFromSection.forEach((a) => seen.add(String(a.id)))
  const railLatest = latest.data.filter((a) => !seen.has(String(a.id))).slice(0, 6)

  const [firstRelated] = related
  const alsoRead =
    sectionSlug !== 'sampadkiya' && firstRelated
      ? { href: localePath(firstRelated.href, lang), title: firstRelated.title }
      : null

  // The one story offered at the very end. Section first: a reader who
  // finished a crime story is likelier to want another than the top story.
  const nextStory = moreFromSection[0] ?? railLatest[0] ?? related[1] ?? null

  const isLive = article.format === 'live'
  const poster = article.heroImage?.w16x9 ?? article.heroImage?.card ?? article.heroImage?.url

  return (
    <>
      <ReadingProgress />
      <CountRead articleId={Number(article.id)} />
      <ReadTracker
        entityType="article"
        entityId={Number(article.id)}
        sectionId={article.section ? Number(article.section.id) : null}
        cityId={article.city ? Number(article.city.id) : null}
      />

      {/* Reading column plus a rail from lg. The column keeps its 760px
          measure; alone on a 1440px screen it left blank paper either side
          and gave a reader who finished the story nowhere to go but back. */}
      <div className="wrap grid gap-10 py-5 lg:grid-cols-[minmax(0,760px)_300px] lg:justify-between xl:gap-14">
        <div className="min-w-0">
          <article id="story">
            <NewsArticleLd article={article} siteUrl={SITE_URL} />
            {isLive && article.liveUpdates.length > 0 && (
              // LiveBlogPosting is what makes Google show the red LIVE label
              // and the latest updates under the result. Only the updates are
              // declared; the article itself is covered by NewsArticle above.
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify({
                    '@context': 'https://schema.org',
                    '@type': 'LiveBlogPosting',
                    '@id': `${url}#live`,
                    headline: article.title.slice(0, 110),
                    datePublished: article.publishedAt,
                    dateModified: article.liveUpdates[0]!.at,
                    coverageStartTime: article.publishedAt,
                    liveBlogUpdate: article.liveUpdates.slice(0, 30).map((u) => ({
                      '@type': 'BlogPosting',
                      headline: (u.title ?? u.text).slice(0, 110),
                      datePublished: u.at,
                      articleBody: u.text,
                      url: `${url}#u-${u.id}`,
                    })),
                  }).replace(/</g, '\\u003c'),
                }}
              />
            )}
            <BreadcrumbLd
              siteUrl={SITE_URL}
              items={[
                { name: 'होम', path: localePath('/', lang) },
                { name: sectionName, path: sectionHref },
                { name: article.title, path: localePath(article.href, lang) },
              ]}
            />

            {/* The same trail the structured data declares, where a reader
                can use it. It was only in the JSON-LD. */}
            <div className="mb-3 flex items-center justify-between gap-3">
              <nav aria-label="ब्रेडक्रंब" className="crumbs">
                <Link href={localePath('/', lang)}>होम</Link>
                <span aria-hidden>›</span>
                <Link href={sectionHref} className="font-semibold text-[var(--dawn3)]">
                  {sectionName}
                </Link>
                {article.city && (
                  <>
                    <span aria-hidden>›</span>
                    <Link href={localePath(`/${article.city.slug}`, lang)}>
                      {article.city.name_hi ?? article.city.name_en}
                    </Link>
                  </>
                )}
              </nav>
              {article.translation && (
                <Link
                  href={article.translation.href}
                  hrefLang={article.translation.language}
                  className="shrink-0 text-sm text-[var(--fg-soft)] hover:text-[var(--fg)]"
                >
                  {article.translation.language === 'en' ? 'Read in English' : 'हिन्दी में पढ़ें'}
                </Link>
              )}
            </div>

            <h1 className="font-display text-[1.7rem] leading-tight font-bold tracking-[-0.015em] text-balance sm:text-3xl md:text-4xl">
              {isLive && (
                <span className="mr-2 inline-flex items-center gap-1.5 rounded-xs bg-[var(--breaking)] px-2 py-1 align-middle font-body text-xs font-bold tracking-normal text-white">
                  <span className="livedot" aria-hidden />
                  LIVE
                </span>
              )}
              {article.title}
            </h1>

            {article.standfirst && (
              <p className="mt-3 text-base leading-body text-[var(--fg-soft)] sm:text-lg">
                {article.standfirst}
              </p>
            )}

            {/* The photograph comes straight after the words that sell it.
                It used to follow four rows of controls -- byline, share, save,
                text size -- so on a phone the first screen of a news story
                was buttons. */}
            {article.format === 'video' && article.videoUrl ? (
              // The player stands where the photograph would: same box, same
              // place, so a video story does not push its text further down
              // than a text story does.
              <div className="mt-5" data-nolisten>
                <VideoPlayer
                  url={article.videoUrl}
                  poster={poster}
                  title={article.title}
                  duration={article.videoDuration}
                />
              </div>
            ) : article.heroImage && (
              <figure className="mt-5">
                <ArticleImage
                  image={article.heroImage}
                  ratio="16/9"
                  priority
                  sizes="(max-width: 800px) 100vw, 760px"
                />
                {article.heroImage.credit && (
                  <figcaption className="mt-1.5 text-xs text-[var(--fg-faint)]">
                    {article.heroImage.credit}
                  </figcaption>
                )}
              </figure>
            )}

            <div className="mt-5 border-y border-[var(--border)] py-3">
              <Byline
                author={article.author ?? null}
                publishedAt={article.publishedAt}
                updatedAt={article.updatedAt}
              />
            </div>

            {/* One row of small controls instead of three rows of large
                ones. The full-width share row is at the end of the story,
                which is where a reader decides to share it. */}
            <div
              className="mt-3 mb-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
              data-nolisten
            >
              <ShareRow url={url} title={article.title} compact />
              <div className="flex flex-wrap items-center gap-2">
                <ListenButton selector="#story" lang={lang} />
                <BookmarkButton
                  articleId={Number(article.id)}
                  initial={false}
                  isLoggedIn={Boolean(user)}
                />
                <TextSizeControl />
              </div>
            </div>

            <Highlights points={article.highlights} />

            <RichText content={article.body} alsoRead={alsoRead} />

            {isLive && <LiveTimeline updates={article.liveUpdates} lang={lang} />}
            {article.format === 'photo' && <Gallery items={article.gallery} />}

            <AdSlot placement="article-end" size="336x280" className="my-8" />

            {article.tags?.length > 0 && (
              <div className="chiprow mt-8 flex-wrap">
                {article.tags.map((t) => (
                  <Chip key={t.slug} href={localePath(`/tag/${t.slug}`, lang)}>
                    {t.name_hi}
                  </Chip>
                ))}
              </div>
            )}

            <div data-nolisten>
              <FollowRow social={config.social} />
              <div className="mt-6 border-t border-[var(--border)] pt-6">
                <ShareRow url={url} title={article.title} />
              </div>
            </div>
          </article>

          {nextStory && <NextStory article={nextStory} lang={lang} />}

          {related.length > 0 && (
            <section className="mt-10">
              <BlockTitle title="संबंधित खबरें" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
                {related.map((r) => (
                  <ArticleCard key={r.id} article={r} lang={lang} />
                ))}
              </div>
            </section>
          )}

          {moreFromSection.length > 0 && (
            <section className="mt-10">
              <BlockTitle title={`${sectionName} की और खबरें`} href={sectionHref} />
              <div>
                {moreFromSection.map((a) => (
                  <ArticleRow key={a.id} article={a} lang={lang} />
                ))}
              </div>
            </section>
          )}

          {/* Corrections policy link on every article. AdSense and the Press
              Council norms both expect a visible route to report an error. */}
          <div className="mt-10 text-xs text-[var(--fg-faint)]">
            <Link href={localePath('/p/corrections-policy', lang)} className="hover:underline">
              खबर में कोई त्रुटि है? हमें बताएँ — सुधार नीति
            </Link>
            {config.legal.grievanceOfficer?.email && (
              <>
                {' · '}
                <a
                  href={`mailto:${config.legal.grievanceOfficer.email}`}
                  className="hover:underline"
                >
                  {config.legal.grievanceOfficer.email}
                </a>
              </>
            )}
          </div>
        </div>

        {/* On a phone this lands under the story, which is the right place
            for it there too: more to read once the story is finished. */}
        <aside className="min-w-0 space-y-6 self-start lg:pt-9">
          {railLatest.length > 0 && (
            <section className="railbox">
              <BlockTitle title="ताज़ा खबरें" href={localePath('/news', lang)} />
              <ol className="ranklist">
                {railLatest.map((a, i) => (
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

          <div className="hidden lg:block lg:rail-sticky">
            <AdSlot placement="article-rail" size="300x250" />
          </div>
        </aside>
      </div>
    </>
  )
}
