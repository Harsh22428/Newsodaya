import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLang } from '@/lib/routing'
import { apiFetch } from '@/lib/session'
import { ArticleImage } from '@/components/ui'
import { RichText } from '@/components/article/RichText'
import { formatDate } from '@/lib/format'

export const revalidate = 1800

interface AdhyatmDetail {
  id: number
  slug: string
  title: string
  type: string
  body: unknown
  image: { url: string; alt: string; w16x9?: string } | null
  publishedAt: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const res = await apiFetch<AdhyatmDetail>(`/adhyatm/${slug}`)
  if (!res.ok) return {}
  return { title: res.data.title, alternates: { canonical: `/adhyatm/${slug}` } }
}

export default async function AdhyatmDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>
}) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()

  const res = await apiFetch<AdhyatmDetail>(`/adhyatm/${slug}`)
  if (!res.ok) notFound()
  const post = res.data

  return (
    <article className="wrap max-w-[760px] py-6">
      <h1 className="font-display text-3xl leading-tight font-bold tracking-[-0.015em] text-balance">
        {post.title}
      </h1>
      <p className="mt-2 text-sm text-[var(--fg-soft)]">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      </p>

      {post.image && (
        <figure className="my-6">
          <ArticleImage image={post.image as never} ratio="16/9" priority sizes="760px" />
        </figure>
      )}

      {/* No ads inside devotional content — it reads as disrespectful and the
          engagement is worse than the inventory is worth. */}
      <RichText content={post.body} withAds={false} />
    </article>
  )
}
