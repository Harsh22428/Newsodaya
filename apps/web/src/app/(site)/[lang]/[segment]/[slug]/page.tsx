import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getArticle, getRelated, getConfig, ApiError } from '@/lib/api'
import { getCurrentUser } from '@/lib/session'
import { isLang, localePath, parseArticleSlug } from '@/lib/routing'
import { ArticleImage, BlockTitle, Chip } from '@/components/ui'
import { ArticleCard } from '@/components/home'
import { Byline, ReadingProgress, TextSizeControl } from '@/components/article'
import { BookmarkButton } from '@/components/article/BookmarkButton'
import { ReadTracker } from '@/components/article/ReadTracker'
import { ShareRow } from '@/components/article/ShareRow'
import { RichText } from '@/components/article/RichText'
import { AdSlot } from '@/components/ads/AdSlot'
import { BreadcrumbLd, NewsArticleLd } from '@/components/seo/JsonLd'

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

  const article = await load(slug, lang)
  if (!article) notFound()

  const [related, config, user] = await Promise.all([
    getRelated(article.id),
    getConfig(lang),
    getCurrentUser(),
  ])
  const url = `${SITE_URL}${localePath(article.href, lang)}`

  return (
    <>
      <ReadingProgress />
      <ReadTracker
        entityType="article"
        entityId={Number(article.id)}
        sectionId={article.section ? Number(article.section.id) : null}
        cityId={article.city ? Number(article.city.id) : null}
      />

      <article className="wrap max-w-[760px] py-6">
        <NewsArticleLd article={article} siteUrl={SITE_URL} />
        <BreadcrumbLd
          siteUrl={SITE_URL}
          items={[
            { name: 'होम', path: localePath('/', lang) },
            {
              name: article.section?.name_hi ?? segment,
              path: localePath(`/${article.section?.slug ?? segment}`, lang),
            },
            { name: article.title, path: localePath(article.href, lang) },
          ]}
        />

        <div className="mb-2 flex items-center justify-between gap-3">
          <Link
            href={localePath(`/${article.section?.slug ?? segment}`, lang)}
            className="text-sm font-bold tracking-[0.08em] text-[var(--dawn3)] uppercase"
          >
            {article.section?.name_hi}
          </Link>
          {article.translation && (
            <Link
              href={article.translation.href}
              hrefLang={article.translation.language}
              className="text-sm text-[var(--fg-soft)] hover:text-[var(--fg)]"
            >
              {article.translation.language === 'en' ? 'Read in English' : 'हिन्दी में पढ़ें'}
            </Link>
          )}
        </div>

        <h1 className="font-display text-[1.7rem] leading-tight font-bold tracking-[-0.015em] text-balance sm:text-3xl md:text-4xl">
          {article.title}
        </h1>

        {article.standfirst && (
          <p className="mt-3 text-base leading-body text-[var(--fg-soft)] sm:text-lg">
            {article.standfirst}
          </p>
        )}

        <div className="mt-5 border-y border-[var(--border)] py-3">
          <Byline
            author={article.author ?? null}
            publishedAt={article.publishedAt}
            updatedAt={article.updatedAt}
          />
        </div>

        <ShareRow url={url} title={article.title} />

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <BookmarkButton
            articleId={Number(article.id)}
            initial={false}
            isLoggedIn={Boolean(user)}
          />
          <TextSizeControl />
        </div>

        {article.heroImage && (
          <figure className="mb-6">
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

        <RichText content={article.body} />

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

        <div className="mt-8 border-t border-[var(--border)] pt-6">
          <ShareRow url={url} title={article.title} />
        </div>
      </article>

      {related.length > 0 && (
        <section className="wrap max-w-[760px] pb-10">
          <BlockTitle title="संबंधित खबरें" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
            {related.map((r) => (
              <ArticleCard key={r.id} article={r} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {/* Corrections policy link on every article. AdSense and the Press
          Council norms both expect a visible route to report an error. */}
      <div className="wrap max-w-[760px] pb-10 text-xs text-[var(--fg-faint)]">
        <Link href={localePath('/p/corrections-policy', lang)} className="hover:underline">
          खबर में कोई त्रुटि है? हमें बताएँ — सुधार नीति
        </Link>
        {config.legal.grievanceOfficer?.email && (
          <>
            {' · '}
            <a href={`mailto:${config.legal.grievanceOfficer.email}`} className="hover:underline">
              {config.legal.grievanceOfficer.email}
            </a>
          </>
        )}
      </div>
    </>
  )
}
