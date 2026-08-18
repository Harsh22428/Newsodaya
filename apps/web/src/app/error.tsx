'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    // Server-side detail never reaches the reader; this is for the browser
    // console during development and for Sentry later.
    console.error(error)
  }, [error])

  return (
    <div className="wrap grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <h1 className="font-display text-2xl font-bold">कुछ गड़बड़ हो गई</h1>
        <p className="mt-2 text-[var(--fg-soft)]">
          पेज लोड नहीं हो सका। कृपया दोबारा कोशिश करें।
        </p>
        <button type="button" onClick={reset} className="btn btn-primary mt-6 px-5 py-2.5">
          दोबारा कोशिश करें
        </button>
      </div>
    </div>
  )
}
