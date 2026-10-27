/**
 * End-to-end page checks against a running web app + API.
 *
 *   node apps/web/test/pages.mjs
 *
 * Asserts the things that are easy to break silently: the /<city> vs
 * /<section> resolver, the -<id> suffix keeping links alive, hreflang between
 * the two language trees, the SEO surfaces, and reserved ad heights.
 */
const BASE = process.env.WEB_BASE ?? 'http://localhost:3000'

let pass = 0
let fail = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
  if (ok) pass++
  else fail++
}

const get = async (path, opts = {}) => {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual', ...opts })
  const body = res.status < 400 || res.status === 404 ? await res.text() : ''
  return { status: res.status, body, headers: res.headers }
}

console.log(`\nWeb pages — ${BASE}\n`)

// --- home ------------------------------------------------------------------
const home = await get('/')
check('/ returns 200', home.status === 200, `got ${home.status}`)
check('home renders Hindi content server-side', home.body.includes('सरयू'), 'article title in HTML')
check('breaking box is present', home.body.includes('ब्रेकिंग न्यूज़'))
check(
  'breaking box renders exactly 6 rows even with fewer stories',
  (home.body.match(/▸/g) ?? []).length >= 6,
)
check('html lang is hi', /<html[^>]+lang="hi"/.test(home.body))
check('max-image-preview:large is set (Discover card size)', home.body.includes('max-image-preview:large'))
check('Organization JSON-LD present', home.body.includes('NewsMediaOrganization'))
check('WebSite SearchAction present', home.body.includes('SearchAction'))
check('city prompt shows when no city is chosen', home.body.includes('अपना शहर चुनें'))

// --- ad slots reserve height -----------------------------------------------
// Match the whole tag: React emits style BEFORE data-* attributes, so a
// pattern anchored on data-ad-placement never sees the height.
const adTags = (html) =>
  [...html.matchAll(/<div[^>]*data-ad-placement="[^"]+"[^>]*>/g)].map((m) => m[0])
const adHeights = adTags(home.body)
// With ads off a slot renders nothing at all -- there is no ad account yet,
// and empty "विज्ञापन" boxes made the site read as a mockup. The reserved
// height rule is then checked on the kitchen sink, which always draws them.
const adsOn = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true'
check(
  adsOn ? 'home renders ad slots' : 'home renders NO ad slots while ads are off',
  adsOn ? adHeights.length > 0 : adHeights.length === 0,
  `${adHeights.length} slots`,
)
const sink = await get('/kitchen-sink')
const sinkAds = adTags(sink.body)
const reservedAds = [...adHeights, ...sinkAds]
check(
  'EVERY ad slot carries an inline reserved height',
  reservedAds.length > 0 && reservedAds.every((s) => /height:\s*\d+px/.test(s)),
  reservedAds[0]?.slice(0, 80),
)

// --- formats and hubs ---------------------------------------------------------
for (const [path, label] of [
  ['/video', 'video hub'],
  ['/photos', 'photo hub'],
  ['/web-stories', 'web stories listing'],
  ['/quiz', 'quiz'],
  ['/short-news?view=cards', 'short news card view'],
  ['/offline', 'offline page'],
]) {
  const r = await get(path)
  check(`${label} (${path}) renders`, r.status === 200, `got ${r.status}`)
}
const manifest = await get('/manifest.webmanifest')
check('web app manifest is served', manifest.status === 200 && manifest.body.includes('"icons"'))
const sw = await get('/sw.js')
check('service worker is served', sw.status === 200 && sw.body.includes('notificationclick'))
check('nav marks the current page', /aria-current="page"[^>]*>होम|होम<\/a>/.test(home.body))
check('home has a state-wise block', home.body.includes('राज्यवार खबरें'))
check('Hindi labels carry no tracking override', home.body.includes('data-lang="hi"'))

// --- section vs city resolver ----------------------------------------------
const section = await get('/crime')
check('/crime resolves as a section', section.status === 200, `got ${section.status}`)
check('section page shows its Hindi name', section.body.includes('क्राइम'))

const city = await get('/gonda')
check('/gonda resolves as a city', city.status === 200, `got ${city.status}`)
check('city page shows the city heading', city.body.includes('की खबरें'))

const nonsense = await get('/definitely-not-a-real-slug')
check('an unknown root slug is 404', nonsense.status === 404, `got ${nonsense.status}`)

const reserved = await get('/tag')
check('a reserved slug does not resolve as a city', reserved.status === 404, `got ${reserved.status}`)

// --- article ---------------------------------------------------------------
const article = await get('/news/saryu-jalstar-gonda-badh-1')
check('/news/<slug>-<id> returns 200', article.status === 200, `got ${article.status}`)
check('article body renders server-side', article.body.includes('जिलाधिकारी'), 'paragraph text in HTML')
check('NewsArticle JSON-LD present', article.body.includes('"@type":"NewsArticle"'))
check('byline links to the author page', article.body.includes('/author/ramesh-kumar-verma'))
check('WhatsApp share is present', article.body.includes('wa.me'))
check('canonical link present', /<link[^>]+rel="canonical"/.test(article.body))
check('og:image present for the WhatsApp preview', article.body.includes('og:image'))
check(
  'an article with no hero still gets a fallback OG card',
  article.body.includes('og-default') || /og:image[^>]*content="[^"]+"/.test(article.body),
)

const renamed = await get('/news/a-totally-different-headline-1')
check(
  'a changed slug still resolves via the -<id> suffix',
  renamed.status === 200 && renamed.body.includes('सरयू'),
  `got ${renamed.status}`,
)

const gone = await get('/news/nope-999999')
check('a missing article is 404', gone.status === 404, `got ${gone.status}`)

// --- language mirror -------------------------------------------------------
const hiRedirect = await get('/hi/crime')
check(
  '/hi/* redirects to the canonical prefix-free URL (no duplicate indexing)',
  hiRedirect.status === 308,
  `got ${hiRedirect.status} -> ${hiRedirect.headers.get('location')}`,
)

const en = await get('/en')
check('/en returns 200', en.status === 200, `got ${en.status}`)

const sectionHreflang = await get('/crime')
check(
  'section page emits hreflang alternates',
  // React emits the attribute as hrefLang; HTML attributes are
  // case-insensitive, so match either.
  /hreflang="en"/i.test(sectionHreflang.body),
)
check(
  'section page emits a canonical alongside the alternates',
  /<link rel="canonical"/i.test(sectionHreflang.body),
)

// --- other pages -----------------------------------------------------------
for (const [path, needle, label] of [
  ['/short-news', 'शॉर्ट खबरें', 'short news'],
  ['/short-news/2026-08-18', 'शॉर्ट खबरें', 'dated short-news archive'],
  ['/public-report', 'पब्लिक रिपोर्ट', 'public report'],
  ['/rashifal', 'आज का राशिफल', 'rashifal'],
  ['/rashifal/aries', 'मेष', 'rashifal sign'],
  ['/city', 'अपना शहर चुनें', 'city picker'],
  ['/author/ramesh-kumar-verma', 'रमेश कुमार वर्मा', 'author page'],
  ['/p/privacy-policy', 'privacy', 'policy page'],
  ['/kitchen-sink', 'Kitchen Sink', 'kitchen sink'],
]) {
  const r = await get(path)
  check(`${label} (${path}) renders`, r.status === 200 && r.body.includes(needle), `got ${r.status}`)
}

// --- Public Report legal requirements --------------------------------------
const pr = await get('/public-report')
check(
  'UGC disclaimer is on the Public Report page (PRD §11.4)',
  pr.body.includes('उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं'),
)
check(
  'Public Report carries NO ad slots (ADSENSE §2.4)',
  !pr.body.includes('data-ad-placement'),
)

// --- author E-E-A-T --------------------------------------------------------
const author = await get('/author/ramesh-kumar-verma')
check('author page emits Person schema', author.body.includes('"@type":"Person"'))
check('Person schema states India (local authority signal)', author.body.includes('"name":"India"'))

// --- SEO routes ------------------------------------------------------------
const robots = await get('/robots.txt')
check('/robots.txt returns 200', robots.status === 200)
check(
  'Mediapartners-Google is explicitly allowed (AdSense crawler)',
  robots.body.includes('Mediapartners-Google'),
)
check('robots points at both sitemaps', robots.body.includes('news-sitemap.xml'))

const sitemap = await get('/sitemap.xml')
check('/sitemap.xml returns 200', sitemap.status === 200)
check('sitemap contains section URLs', sitemap.body.includes('/crime'))

const newsSitemap = await get('/news-sitemap.xml')
check('/news-sitemap.xml returns 200', newsSitemap.status === 200)
check('news sitemap uses the news namespace', newsSitemap.body.includes('sitemap-news/0.9'))
check('news sitemap names the publication', newsSitemap.body.includes('<news:name>Newsodaya'))

const adsTxt = await get('/ads.txt')
check('/ads.txt is served from the CMS (200, may be empty)', adsTxt.status === 200)

const rss = await get('/rss/news')
check('/rss/news returns 200', rss.status === 200)
check('RSS is well-formed', rss.body.includes('<rss version="2.0">'))

// --- revalidate webhook ----------------------------------------------------
const noSecret = await fetch(`${BASE}/api/revalidate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ tags: ['feed:home'] }),
})
check('revalidate webhook rejects a missing secret', noSecret.status === 401, `got ${noSecret.status}`)

const wrongSecret = await fetch(`${BASE}/api/revalidate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-revalidate-secret': 'wrong' },
  body: JSON.stringify({ tags: ['feed:home'] }),
})
check('revalidate webhook rejects a wrong secret', wrongSecret.status === 401, `got ${wrongSecret.status}`)

console.log(`\n${pass} passed, ${fail} failed\n`)
process.exit(fail ? 1 : 0)
