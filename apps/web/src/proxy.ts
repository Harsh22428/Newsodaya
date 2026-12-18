import { NextResponse, type NextRequest } from 'next/server'
import { PUBLIC_LANG, stripLanguagePrefix } from './lib/i18n'

/**
 * Language routing.
 *
 * The public site is Hindi. Legacy language-prefixed URLs move to the
 * canonical paths, while Next renders them through the internal Hindi tree.
 *
 *   /crime      -> rewrite to /hi/crime   (URL unchanged)
 *   /en/crime   -> redirect to /crime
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
  const { pathname } = req.nextUrl
  const canonicalPath = stripLanguagePrefix(pathname)

  if (canonicalPath !== pathname) {
    const url = req.nextUrl.clone()
    url.pathname = canonicalPath
    return NextResponse.redirect(url, 308)
  }

  if (PASSTHROUGH.test(pathname)) return NextResponse.next()

  const url = req.nextUrl.clone()
  url.pathname = `/${PUBLIC_LANG}${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
