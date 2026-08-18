import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'
import { getCurrentUser } from '@/lib/session'
import { SignupForm } from '@/components/auth/SignupForm'

export const metadata: Metadata = {
  title: 'अकाउंट बनाएँ',
  robots: { index: false, follow: false },
}

export default async function SignupPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  if (await getCurrentUser()) redirect(localePath('/profile', lang))

  return (
    <div className="wrap max-w-[460px] py-10">
      <h1 className="mb-1 font-display text-3xl font-bold tracking-[-0.015em]">अकाउंट बनाएँ</h1>
      <p className="mb-6 text-sm text-[var(--fg-soft)]">
        खाता बनाने के बाद ही आप पब्लिक रिपोर्ट पर पोस्ट कर सकते हैं।
      </p>

      <SignupForm />

      <p className="mt-6 text-sm text-[var(--fg-soft)]">
        पहले से खाता है?{' '}
        <Link href={localePath('/login', lang)} className="font-semibold text-[var(--dawn3)] hover:underline">
          लॉगिन करें
        </Link>
      </p>
    </div>
  )
}
