import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'इंटरनेट नहीं है',
  robots: { index: false, follow: false },
}

/**
 * What the service worker shows when a navigation fails.
 *
 * Static on purpose -- it is cached at install and must render with no
 * network and no API. The reload is a plain link to the home page rather than
 * a script, so it works even if the page's JavaScript never arrived.
 */
export default function OfflinePage() {
  return (
    <div className="wrap max-w-[560px] py-16 text-center">
      <p className="font-display text-3xl font-bold">इंटरनेट नहीं है</p>
      <p className="mt-3 text-base text-[var(--fg-soft)]">
        लगता है आपका कनेक्शन चला गया है। नेटवर्क लौटते ही ताज़ा खबरें यहीं मिलेंगी।
      </p>
      <Link href="/" className="btn btn-primary mt-6 px-5 py-2.5">
        फिर कोशिश करें
      </Link>
    </div>
  )
}
