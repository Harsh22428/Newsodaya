import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { notFound } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'
import { getCurrentUser } from '@/lib/session'
import { LoginForm } from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'लॉगिन',
  // Auth pages have no indexable content and only dilute the crawl budget.
  robots: { index: false, follow: false },
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ next?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { next } = await searchParams

  if (await getCurrentUser()) redirect(localePath('/profile', lang))

  return (
    <div className="wrap max-w-[420px] py-10">
      <h1 className="mb-1 font-display text-3xl font-bold tracking-[-0.015em]">लॉगिन</h1>
      <p className="mb-6 text-sm text-[var(--fg-soft)]">
        पब्लिक रिपोर्ट पोस्ट करने और खबरें सेव करने के लिए लॉगिन करें।
      </p>

      <LoginForm next={next} />

      <p className="mt-6 text-sm text-[var(--fg-soft)]">
        खाता नहीं है?{' '}
        <Link href={localePath('/signup', lang)} className="font-semibold text-[var(--dawn3)] hover:underline">
          अकाउंट बनाएँ
        </Link>
      </p>
    </div>
  )
}
