import type { Metadata } from 'next'
import Link from 'next/link'

/**
 * noindex is deliberate and belt-and-braces.
 *
 * With a real 404 status it is redundant, but any route that streams before
 * the existence check degrades to a soft 404 (status 200 with this body). The
 * noindex keeps such a page out of the index either way -- and indexed junk
 * URLs are exactly the "low value content" signal that gets a new Hindi news
 * domain rejected by AdSense.
 */
export const metadata: Metadata = {
  title: 'पेज नहीं मिला',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <div className="wrap grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="font-display text-6xl font-bold text-[var(--dawn3)]">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold">यह पेज नहीं मिला</h1>
        <p className="mt-2 text-[var(--fg-soft)]">
          हो सकता है खबर हटा दी गई हो या पता ग़लत हो।
        </p>
        <Link href="/" className="btn btn-primary mt-6 px-5 py-2.5">
          होम पर जाएँ
        </Link>
      </div>
    </div>
  )
}
