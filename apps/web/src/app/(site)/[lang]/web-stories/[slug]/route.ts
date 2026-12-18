import { getWebStory, ApiError } from '@/lib/api'
import { PUBLIC_LANG } from '@/lib/i18n'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const revalidate = 600

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const abs = (url: string) => (url.startsWith('http') ? url : `${SITE_URL}${url}`)

/**
 * A web story, served as an AMP story document.
 *
 * A route handler, not a page: an AMP story is a complete HTML document with
 * its own <html amp> root, the AMP runtime and nothing else -- the site
 * layout, React and our stylesheet must not be in it, or it stops validating
 * and Google stops treating it as a story. This is the one URL on the site
 * that deliberately renders outside the layout.
 *
 * Everything interpolated is escaped; the only markup here is ours.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
) {
  const { lang, slug } = await params
  if (lang !== PUBLIC_LANG) return new Response('यह वेब स्टोरी उपलब्ध नहीं है।', { status: 404 })

  let story
  try {
    story = await getWebStory(slug, lang)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return new Response('यह वेब स्टोरी उपलब्ध नहीं है।', { status: 404 })
    }
    throw err
  }

  const canonical = `${SITE_URL}/web-stories/${story.slug}`
  const poster = story.cover ? abs(story.cover.w4x3 ?? story.cover.url) : `${SITE_URL}/og-default.svg`

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: canonical,
    headline: story.title.slice(0, 110),
    image: [poster],
    datePublished: story.publishedAt,
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: 'Newsodaya',
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
    },
  }

  const page = (id: string, image: string, alt: string, heading?: string | null, caption?: string | null) => `
    <amp-story-page id="${id}" auto-advance-after="7s">
      <amp-story-grid-layer template="fill">
        <amp-img src="${esc(abs(image))}" width="720" height="1280" layout="responsive" alt="${esc(alt)}"></amp-img>
      </amp-story-grid-layer>
      <amp-story-grid-layer template="vertical" class="scrim">
        <div class="text">
          ${heading ? `<h1>${esc(heading)}</h1>` : ''}
          ${caption ? `<p>${esc(caption)}</p>` : ''}
        </div>
      </amp-story-grid-layer>
    </amp-story-page>`

  const pages = [
    page('cover', story.cover?.w4x3 ?? story.cover?.url ?? '/og-default.svg', story.cover?.alt ?? '', story.title),
    ...story.slides.map((s, i) =>
      page(`s${i + 1}`, s.image.w4x3 ?? s.image.url, s.image.alt, s.heading, s.caption),
    ),
  ].join('')

  const html = `<!doctype html>
<html amp lang="${lang}">
<head>
<meta charset="utf-8">
<title>${esc(story.title)} — Newsodaya</title>
<link rel="canonical" href="${canonical}">
<meta name="viewport" content="width=device-width,minimum-scale=1,initial-scale=1">
<meta property="og:title" content="${esc(story.title)}">
<meta property="og:image" content="${esc(poster)}">
<style amp-boilerplate>body{-webkit-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-moz-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-ms-animation:-amp-start 8s steps(1,end) 0s 1 normal both;animation:-amp-start 8s steps(1,end) 0s 1 normal both}@-webkit-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-moz-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-ms-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-o-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}</style><noscript><style amp-boilerplate>body{-webkit-animation:none;-moz-animation:none;-ms-animation:none;animation:none}</style></noscript>
<script async src="https://cdn.ampproject.org/v0.js"></script>
<script async custom-element="amp-story" src="https://cdn.ampproject.org/v0/amp-story-1.0.js"></script>
<style amp-custom>
amp-story{font-family:"Noto Sans Devanagari","Nirmala UI",sans-serif;color:#fff}
.scrim{align-content:end;background:linear-gradient(to top,rgba(12,9,16,.88) 0%,rgba(12,9,16,.5) 30%,rgba(12,9,16,0) 58%)}
.text{padding:0 4px 28px}
h1{font-family:"Noto Serif Devanagari","Nirmala UI",serif;font-size:26px;line-height:1.3;font-weight:700;margin:0}
p{font-size:17px;line-height:1.55;margin:10px 0 0}
</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<amp-story standalone title="${esc(story.title)}" publisher="Newsodaya" publisher-logo-src="${SITE_URL}/icon-192.png" poster-portrait-src="${esc(poster)}">
${pages}
</amp-story>
</body>
</html>`

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=600, stale-while-revalidate=3600',
      'x-robots-tag': 'googlebot: notranslate',
    },
  })
}
