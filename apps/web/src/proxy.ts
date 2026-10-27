import { NextResponse, type NextRequest } from 'next/server'

/**
 * Language routing.
 *
 * Canonical Hindi URLs carry NO prefix (/crime/, /lucknow/) because that is
 * the URL people share, and PRD §5.2 fixes it. English mirrors live under /en.
 * Internally both render from one [lang] tree, so there is a single copy of
 * every page and hreflang generation is mechanical.
 *
 *   /crime      -> rewrite to /hi/crime   (URL unchanged)
 *   /en/crime   -> rewrite to /en/crime   (already correct)
 *   /hi/crime   -> redirect to /crime     (one canonical URL per page)
 */
// The manifest and the service worker are root files with no language: a
// worker served from /hi/sw.js would also have the wrong scope.
// rss and the sitemaps must be listed: without them /rss/news is rewritten
// to /hi/rss/news, which happily matches [lang]/[segment]/[slug] and returns
// an HTML article page where a feed reader expects XML.
const PASSTHROUGH =
  /^\/(_next|api|rss|favicon\.ico|robots\.txt|ads\.txt|manifest\.webmanifest|sw\.js|.*sitemap.*\.xml|.*\.(?:png|jpg|jpeg|svg|webp|avif|ico|txt|xml|json))/

export default function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (PASSTHROUGH.test(pathname)) return NextResponse.next()

  // An explicit /hi prefix is a duplicate of the canonical URL. Redirect
  // rather than rewrite, so search engines only ever index one of them.
  if (pathname === '/hi' || pathname.startsWith('/hi/')) {
    const url = req.nextUrl.clone()
    url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 308)
  }

  if (pathname === '/en' || pathname.startsWith('/en/')) return NextResponse.next()

  const url = req.nextUrl.clone()
  url.pathname = `/hi${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url + (search && !url.search ? search : ''))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
