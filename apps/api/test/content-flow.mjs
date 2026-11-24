/**
 * End-to-end content check against a running API with demo data seeded.
 *
 *   pnpm --filter @newsodaya/cms seed:demo
 *   node apps/api/test/content-flow.mjs
 */
const BASE = process.env.API_BASE ?? 'http://localhost:8080/v1'

let pass = 0
let fail = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
  if (ok) pass++
  else fail++
}

const get = async (path) => {
  const res = await fetch(`${BASE}${path}`)
  let json = null
  try {
    json = await res.json()
  } catch {
    /* empty */
  }
  return { status: res.status, json, headers: res.headers }
}

console.log(`\nContent flow — ${BASE}\n`)

// --- breaking box ----------------------------------------------------------
const breaking = await get('/breaking')
check('/breaking returns 200', breaking.status === 200)
const lines = breaking.json?.data ?? []
check('breaking box returns at most 6 lines (PRD §6.2)', lines.length <= 6, `got ${lines.length}`)
check('every breaking line has an href and a title', lines.every((l) => l.href && l.title))
check(
  'breaking hrefs carry the -<id> suffix that keeps links alive',
  lines.every((l) => /-\d+$/.test(l.href)),
  lines[0]?.href,
)

// --- home feed -------------------------------------------------------------
const home = await get('/feed/home?lang=hi&limit=5')
check('/feed/home returns 200', home.status === 200)
const items = home.json?.data ?? []
check('home feed returns items', items.length > 0, `got ${items.length}`)
check(
  'home feed is capped at the requested limit',
  items.length <= 5,
  `got ${items.length}`,
)
check(
  'breaking stories outrank non-breaking (100·is_breaking dominates)',
  items.length > 1 ? items[0].isBreaking === true : true,
  `top: "${items[0]?.title?.slice(0, 40)}" breaking=${items[0]?.isBreaking}`,
)
check('home feed sets a public s-maxage', /s-maxage=60/.test(home.headers.get('cache-control') ?? ''))
check('home feed exposes stale-while-revalidate', /stale-while-revalidate/.test(home.headers.get('cache-control') ?? ''))

// --- city ranking ----------------------------------------------------------
const gonda = await get('/feed/home?lang=hi&city=gonda&limit=8')
const gondaItems = gonda.json?.data ?? []
const topThreeGonda = gondaItems.slice(0, 3).filter((i) => i.city?.slug === 'gonda').length
check(
  'selecting a city lifts that city into the top of the feed (60·city_match)',
  topThreeGonda >= 2,
  `${topThreeGonda}/3 of the top items are Gonda`,
)

// --- cursor pagination -----------------------------------------------------
const p1 = await get('/feed/home?lang=hi&limit=3')
check('page 1 returns a nextCursor', Boolean(p1.json?.meta?.nextCursor))
const p2 = await get(`/feed/home?lang=hi&limit=3&cursor=${encodeURIComponent(p1.json.meta.nextCursor)}`)
const ids1 = new Set((p1.json?.data ?? []).map((i) => i.id))
const ids2 = (p2.json?.data ?? []).map((i) => i.id)
check('page 2 returns items', ids2.length > 0, `got ${ids2.length}`)
check(
  'keyset pagination does not repeat rows across the page boundary',
  ids2.every((id) => !ids1.has(id)),
)
const badCursor = await get('/feed/home?lang=hi&cursor=not-a-real-cursor')
check('a malformed cursor degrades to page 1 rather than 500ing', badCursor.status === 200)

// --- article ---------------------------------------------------------------
const first = items[0]
const article = await get(`/articles/${first.slug}-${first.id}`)
check('/articles/<slug>-<id> returns 200', article.status === 200)
const a = article.json?.data ?? {}
check('article carries a body', Boolean(a.body))
check('article carries a byline (Discover E-E-A-T)', Boolean(a.author?.displayName), a.author?.displayName)
check('article carries its section and city', Boolean(a.section) && Boolean(a.city))

const byIdOnly = await get(`/articles/${first.id}`)
check('a bare numeric id also resolves', byIdOnly.status === 200)

const renamed = await get(`/articles/completely-different-headline-${first.id}`)
check(
  'a changed slug still resolves via the id suffix (links never break)',
  renamed.status === 200 && (renamed.json?.data ?? {}).id === first.id,
)

const missing = await get('/articles/does-not-exist-999999')
check('a missing article is 404, not 500', missing.status === 404)

// --- related ---------------------------------------------------------------
const related = await get(`/articles/${first.id}/related`)
check('/related returns 200', related.status === 200)
check('related returns at most 6 (PRD §6.3)', (related.json?.data ?? []).length <= 6)
check(
  'related never includes the source article',
  !(related.json?.data ?? []).some((r) => r.id === first.id),
)

// --- section ---------------------------------------------------------------
const section = await get('/feed/section/news?lang=hi')
check('/feed/section/news returns 200', section.status === 200)
check('section response names the section', Boolean(section.json?.section?.name_hi))
check(
  'every item in a section feed belongs to it',
  (section.json?.data ?? []).every((i) => i.section?.slug === 'news'),
)
const noSuchSection = await get('/feed/section/not-a-section')
check('an unknown section is 404', noSuchSection.status === 404)

// --- short news ------------------------------------------------------------
const shorts = await get('/short-news?lang=hi')
check('/short-news returns 200', shorts.status === 200)
const flashes = shorts.json?.data ?? []
check('short news returns items', flashes.length > 0, `got ${flashes.length}`)
check(
  'short news items have NO slug or href (thin-content risk, ADSENSE §2.2)',
  flashes.every((f) => !('slug' in f) && !('href' in f)),
)
check('an editorial flash is flagged for the संपादकीय badge', flashes.some((f) => f.isEditorial))
check(
  'short news is reverse-chronological',
  flashes.every((f, i) => i === 0 || new Date(flashes[i - 1].publishedAt) >= new Date(f.publishedAt)),
)

const dates = await get('/short-news/dates')
check('/short-news/dates powers the archive picker', dates.status === 200 && (dates.json?.data ?? []).length > 0)

// --- horoscope -------------------------------------------------------------
const todayInIst = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date())
const dailyRashi = await get(`/horoscope?lang=hi&date=${todayInIst}`)
const dailyPredictions = dailyRashi.json?.data ?? []
check(
  'horoscope list returns predictions for the selected day only',
  dailyRashi.status === 200 &&
    dailyPredictions.length > 0 &&
    dailyPredictions.every((row) => row.date === todayInIst),
)
const futureRashi = await get('/horoscope?lang=hi&date=2099-01-01')
check(
  'future horoscope editions are hidden',
  futureRashi.status === 200 && futureRashi.json?.data?.length === 0,
)
const invalidRashi = await get('/horoscope?date=2026-02-30')
check('invalid horoscope dates return 400', invalidRashi.status === 400)
const invalidRashiLang = await get('/horoscope?lang=xx')
check('invalid horoscope languages return 400', invalidRashiLang.status === 400)
const rashi = await get('/horoscope/aries?lang=hi')
check('/horoscope/aries returns 200', rashi.status === 200)
check('horoscope has the fields the design shows', Boolean((rashi.json?.data ?? {}).luckyColor))
const badSign = await get('/horoscope/not-a-sign')
check('an invalid sign is 404', badSign.status === 404)

// --- author ----------------------------------------------------------------
const author = await get('/authors/ramesh-kumar-verma')
check('/authors/<slug> returns 200', author.status === 200)
check('author page carries a bio (Person schema)', Boolean((author.json?.data ?? {}).author?.bio_hi))
check('author page lists their articles', ((author.json?.data ?? {}).articles ?? []).length > 0)

// --- public reports --------------------------------------------------------
const reports = await get('/public-reports')
check('/public-reports is readable without a login', reports.status === 200)
check('nothing unapproved is visible', (reports.json?.data ?? []).every((r) => r.status === 'approved'))

console.log(`\n${pass} passed, ${fail} failed\n`)
process.exit(fail ? 1 : 0)
