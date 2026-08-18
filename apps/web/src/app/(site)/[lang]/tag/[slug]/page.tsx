import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTagArticles, ApiError } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { ArticleRow } from '@/components/home'
import { EmptyState } from '@/components/ui'
import { BreadcrumbLd } from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  return { title: `${slug} — खबरें`, alternates: { canonical: `/tag/${slug}` } }
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>
}) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()

  let feed
  try {
    feed = await getTagArticles(slug, { limit: 30 })
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound()
    throw err
  }

  const title = feed.tag?.name_hi ?? slug

  return (
    <div className="wrap max-w-[860px] py-6">
      <BreadcrumbLd
        siteUrl={SITE_URL}
        items={[
          { name: 'होम', path: localePath('/', lang) },
          { name: title, path: localePath(`/tag/${slug}`, lang) },
        ]}
      />
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <p className="text-xs tracking-[0.1em] text-[var(--fg-faint)] uppercase">टॉपिक</p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">{title}</h1>
      </header>

      {feed.data.length === 0 ? (
        <EmptyState title="इस टॉपिक पर अभी कोई खबर नहीं" />
      ) : (
        feed.data.map((a) => <ArticleRow key={a.id} article={a} lang={lang} />)
      )}
    </div>
  )
}
