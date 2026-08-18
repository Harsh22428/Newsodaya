import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAuthor, ApiError } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { ArticleRow } from '@/components/home'
import { Avatar, EmptyState } from '@/components/ui'
import { BreadcrumbLd, PersonLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
export const revalidate = 600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  try {
    const { author } = await getAuthor(slug)
    return {
      title: author.displayName,
      description: author.bio_hi ?? undefined,
      alternates: { canonical: `/author/${slug}` },
    }
  } catch {
    return {}
  }
}

/**
 * Author page.
 *
 * Not in the original sketches, but one of the strongest Discover signals a
 * new brand has: a real byline with an India-based bio and a body of work
 * behind it (ARCHITECTURE.md §6, PRD §4.3).
 */
export default async function AuthorPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>
}) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()

  let data
  try {
    data = await getAuthor(slug)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound()
    throw err
  }

  const { author, articles } = data
  const bio = lang === 'en' ? (author.bio_en ?? author.bio_hi) : author.bio_hi

  return (
    <div className="wrap max-w-[860px] py-6">
      <PersonLd author={author} siteUrl={SITE_URL} />
      <BreadcrumbLd
        siteUrl={SITE_URL}
        items={[
          { name: 'होम', path: localePath('/', lang) },
          { name: author.displayName, path: localePath(`/author/${slug}`, lang) },
        ]}
      />

      <header className="mb-7 flex gap-4 border-b border-[var(--border)] pb-6">
        <Avatar src={author.photoUrl} name={author.displayName} size={72} />
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.015em]">
            {author.displayName}
          </h1>
          {author.designation && (
            <p className="text-sm text-[var(--dawn3)]">{author.designation}</p>
          )}
          {bio && <p className="mt-2 max-w-[62ch] text-sm text-[var(--fg-soft)]">{bio}</p>}
        </div>
      </header>

      <h2 className="mb-3 font-display text-xl font-bold">इनकी खबरें</h2>
      {articles.length === 0 ? (
        <EmptyState title="अभी कोई प्रकाशित खबर नहीं" />
      ) : (
        articles.map((a) => <ArticleRow key={a.id} article={a} lang={lang} />)
      )}
    </div>
  )
}
