import type { Article, ArticleCard } from '@newsodaya/types'

/**
 * Structured data (ARCHITECTURE.md §6). All P0 for Google News and Discover.
 *
 * The image array is the part most sites get wrong: Google wants the SAME
 * image at 16:9, 4:3 and 1:1, each at least 1200px wide. That is exactly why
 * the CMS generates those three crops at upload instead of trusting editors to
 * crop three ways.
 */

const SITE_NAME = 'Newsodaya'

function publisherLogo(siteUrl: string) {
  return { '@type': 'ImageObject', url: `${siteUrl}/icon-512.png`, width: 512, height: 512 }
}

function Ld({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // The payload is built here from typed data, never from user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export function OrganizationLd({ siteUrl }: { siteUrl: string }) {
  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'NewsMediaOrganization',
        name: SITE_NAME,
        url: siteUrl,
        slogan: 'सच की पहली किरण',
        logo: publisherLogo(siteUrl),
        // 2026 Discover leans on local authority signals, so the country is
        // stated explicitly rather than inferred from the TLD.
        areaServed: { '@type': 'Country', name: 'India' },
        inLanguage: ['hi', 'en'],
      }}
    />
  )
}

export function WebSiteLd({ siteUrl }: { siteUrl: string }) {
  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: siteUrl,
        inLanguage: 'hi',
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      }}
    />
  )
}

export function NewsArticleLd({
  article,
  siteUrl,
}: {
  article: Article & { author?: { slug?: string; displayName?: string; bio?: string | null } | null }
  siteUrl: string
}) {
  const img = article.heroImage
  // 16:9, 4:3 and 1:1 of the same photo. Google picks per surface.
  const images = [img?.w16x9, img?.w4x3, img?.w1x1, img?.og, img?.url]
    .filter(Boolean)
    .map((u) => (u!.startsWith('http') ? u! : `${siteUrl}${u}`))

  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${siteUrl}${article.href}` },
        // Discover truncates past ~110 characters, so it is capped rather than
        // sent long and cut arbitrarily.
        headline: (article.seoTitle ?? article.title).slice(0, 110),
        description: article.seoDescription ?? article.standfirst ?? undefined,
        image: images.length ? images : undefined,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt ?? article.publishedAt,
        inLanguage: article.language,
        articleSection: article.section?.name_hi,
        keywords: article.tags?.map((t) => t.name_hi).join(', ') || undefined,
        author: article.author
          ? {
              '@type': 'Person',
              name: article.author.displayName,
              url: article.author.slug ? `${siteUrl}/author/${article.author.slug}` : undefined,
            }
          : undefined,
        publisher: {
          '@type': 'NewsMediaOrganization',
          name: SITE_NAME,
          logo: publisherLogo(siteUrl),
        },
      }}
    />
  )
}

/** Author pages carry Person schema — a strong local-authority signal. */
export function PersonLd({
  author,
  siteUrl,
}: {
  author: { slug: string; displayName: string; designation?: string | null; bio_hi?: string | null; photoUrl?: string | null }
  siteUrl: string
}) {
  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: author.displayName,
        url: `${siteUrl}/author/${author.slug}`,
        jobTitle: author.designation ?? undefined,
        description: author.bio_hi ?? undefined,
        image: author.photoUrl ?? undefined,
        worksFor: { '@type': 'NewsMediaOrganization', name: SITE_NAME, url: siteUrl },
        // India-based authorship is the signal the Feb-2026 Discover update
        // rewards; without it a local-first site reads as generic.
        nationality: { '@type': 'Country', name: 'India' },
      }}
    />
  )
}

export function BreadcrumbLd({
  items,
  siteUrl,
}: {
  items: { name: string; path: string }[]
  siteUrl: string
}) {
  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: it.name,
          item: `${siteUrl}${it.path}`,
        })),
      }}
    />
  )
}

export function ItemListLd({
  articles,
  siteUrl,
  name,
}: {
  articles: ArticleCard[]
  siteUrl: string
  name: string
}) {
  return (
    <Ld
      data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name,
        itemListElement: articles.slice(0, 20).map((a, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${siteUrl}${a.href}`,
          name: a.title,
        })),
      }}
    />
  )
}
