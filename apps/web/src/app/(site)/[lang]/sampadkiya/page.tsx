import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getArticle, getSectionFeed } from '@/lib/api'
import { isLang, localePath } from '@/lib/routing'
import { timeAgo } from '@/lib/format'
import { ArticleImage, EmptyState } from '@/components/ui'
import { VideoPlayer } from '@/components/formats/VideoPlayer'
import { ItemListLd } from '@/components/seo/JsonLd'

export const revalidate = 60
export const metadata: Metadata = {
  title: 'संपादकीय',
  description: 'संपादकीय, विचार और वीडियो।',
  alternates: { canonical: '/sampadkiya', languages: { hi: '/sampadkiya', en: '/en/sampadkiya' } },
}

export default async function EditorialPage({ params, searchParams }: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ cursor?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { cursor } = await searchParams
  const feed = await getSectionFeed('sampadkiya', { lang, limit: 21, cursor })
  const [lead, ...articles] = feed.data
  const leadVideo = lead?.format === 'video' ? await getArticle(String(lead.id), lang) : null

  return (
    <div className="wrap space-y-5 py-5 sm:space-y-7">
      <ItemListLd articles={feed.data} siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'} name="संपादकीय" />
      <h1 className="border-b border-[var(--border)] pb-3 font-display text-2xl font-bold">संपादकीय</h1>
      {lead ? (
        <article className="w-full overflow-hidden pb-4">
          {leadVideo?.videoUrl ? (
            <VideoPlayer url={leadVideo.videoUrl} poster={lead.heroImage?.url} title={lead.title} duration={lead.videoDuration} />
          ) : (
            <Link href={localePath(lead.href, lang)}>
              <ArticleImage image={lead.heroImage} priority sizes="(max-width: 900px) 100vw, 900px" format={lead.format} label="संपादकीय" />
            </Link>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3 px-3 text-xs text-[var(--fg-faint)]">
            <span className="rounded-sm bg-[var(--breaking)] px-2 py-1 font-bold text-white">संपादकीय</span>
            {lead.city && <span>{lead.city.name_hi ?? lead.city.name_en}</span>}
            <time dateTime={lead.publishedAt}>{timeAgo(lead.publishedAt, lang)}</time>
          </div>
          <h2 className="mt-3 px-3 font-display text-2xl font-bold leading-snug sm:text-3xl">
            <Link href={localePath(lead.href, lang)} className="hover:underline">{lead.title}</Link>
          </h2>
          {lead.standfirst && <p className="mt-3 px-3 text-base leading-relaxed text-[var(--fg-soft)]">{lead.standfirst}</p>}
          {lead.author && <p className="mt-3 px-3 text-sm font-semibold">{lead.author.displayName}</p>}
        </article>
      ) : <EmptyState title="अभी कोई संपादकीय प्रकाशित नहीं हुआ है" />}
      <div className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
        {articles.map((article) => (
          <article key={article.id} className="min-w-0 border-b border-[var(--border)] pb-5">
            <Link href={localePath(article.href, lang)} className="group block">
              <ArticleImage image={article.heroImage} format={article.format} duration={article.videoDuration} label="संपादकीय" sizes="(max-width: 640px) 45vw, 360px" />
              <h2 className="mt-3 font-display text-lg font-bold leading-snug group-hover:underline sm:text-xl">{article.title}</h2>
            </Link>
          </article>
        ))}
      </div>
      {feed.meta?.nextCursor && (
        <Link className="btn btn-ghost" rel="next" href={`${localePath('/sampadkiya', lang)}?cursor=${encodeURIComponent(feed.meta.nextCursor)}`}>और संपादकीय</Link>
      )}
    </div>
  )
}
