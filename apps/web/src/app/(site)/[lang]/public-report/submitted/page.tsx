import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'

export const metadata: Metadata = {
  title: 'रिपोर्ट भेज दी गई',
  robots: { index: false, follow: false },
}

export default async function SubmittedPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  return (
    <div className="wrap max-w-[560px] py-16 text-center">
      <p className="text-5xl" aria-hidden>
        ✓
      </p>
      <h1 className="mt-4 font-display text-2xl font-bold">आपकी रिपोर्ट भेज दी गई है</h1>
      <p className="mt-2 text-[var(--fg-soft)]">
        मॉडरेशन के बाद यह पब्लिक रिपोर्ट में दिखेगी। स्थिति आप अपनी प्रोफाइल में देख सकते हैं।
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link href={localePath('/profile', lang)} className="btn btn-primary px-5 py-2.5">
          मेरी रिपोर्ट देखें
        </Link>
        <Link href={localePath('/public-report', lang)} className="btn btn-ghost px-5 py-2.5">
          पब्लिक रिपोर्ट
        </Link>
      </div>
    </div>
  )
}
