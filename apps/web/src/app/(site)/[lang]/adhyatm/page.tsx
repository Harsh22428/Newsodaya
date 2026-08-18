import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'
import { apiFetch } from '@/lib/session'
import { ArticleImage, EmptyState } from '@/components/ui'
import { formatDate } from '@/lib/format'

export const revalidate = 1800

export const metadata: Metadata = {
  title: 'अध्यात्म',
  description: 'पूजा विधि, व्रत और त्योहार, मंदिरों की जानकारी, आरती और चालीसा।',
  alternates: { canonical: '/adhyatm' },
}

const TYPE_LABELS: Record<string, string> = {
  pooja: 'पूजा विधि',
  vrat: 'व्रत / त्योहार',
  temple: 'धार्मिक स्थल',
  aarti: 'आरती / चालीसा',
}

interface AdhyatmPost {
  id: number
  slug: string
  title: string
  type: string
  image: { url: string; alt: string; card?: string; thumb?: string } | null
  publishedAt: string
}

export default async function AdhyatmPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { type } = await searchParams

  const res = await apiFetch<AdhyatmPost[]>(
    `/adhyatm?limit=30&lang=${lang}${type ? `&type=${type}` : ''}`,
  )
  const posts = res.ok ? res.data : []

  return (
    <div className="wrap max-w-[860px] py-6">
      <header className="mb-5 border-b-2 border-[var(--fg)] pb-3">
        <h1 className="font-display text-3xl font-bold tracking-[-0.015em]">अध्यात्म</h1>
      </header>

      <nav className="chiprow mb-6 flex-wrap" aria-label="श्रेणी">
        <Link href={localePath('/adhyatm', lang)} className="chip">
          सभी
        </Link>
        {Object.entries(TYPE_LABELS).map(([k, label]) => (
          <Link
            key={k}
            href={`${localePath('/adhyatm', lang)}?type=${k}`}
            className={`chip ${type === k ? 'border-[var(--dawn3)] text-[var(--dawn3)]' : ''}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <EmptyState title="अभी कोई पोस्ट नहीं" hint="नई सामग्री जल्द जोड़ी जाएगी।" />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3">
          {posts.map((p) => (
            <article key={p.id}>
              <Link href={localePath(`/adhyatm/${p.slug}`, lang)} className="group block">
                <ArticleImage
                  image={p.image as never}
                  ratio="4/3"
                  sizes="(max-width: 560px) 45vw, 280px"
                />
                <h2 className="mt-2.5 line-clamp-3 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn3)]">
                  {p.title}
                </h2>
              </Link>
              <p className="kicker mt-1.5">
                <b>{TYPE_LABELS[p.type] ?? p.type}</b>
                <span aria-hidden>·</span>
                <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
