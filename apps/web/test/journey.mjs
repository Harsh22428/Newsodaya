/**
 * Full user journey against the running stack.
 *
 *   node apps/web/test/journey.mjs
 *
 * Walks what a real reader does: land, search, sign up, save an article, submit
 * a Public Report, see it pending, report abuse, delete the account. Uses a
 * cookie jar so the session behaves exactly as a browser's would.
 */
const WEB = process.env.WEB_BASE ?? 'http://localhost:3000'
const API = process.env.API_BASE ?? 'http://localhost:8080/v1'

let pass = 0
let fail = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
  if (ok) pass++
  else fail++
}

// --- a cookie jar, so httpOnly session cookies behave like a browser's -----
const jar = new Map()

const cookieHeader = () =>
  [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ')

const absorb = (res) => {
  for (const raw of res.headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(';')
    const idx = pair.indexOf('=')
    const name = pair.slice(0, idx).trim()
    const value = pair.slice(idx + 1).trim()
    if (value === '' || /Max-Age=0/i.test(raw)) jar.delete(name)
    else jar.set(name, value)
  }
}

const visit = async (path, init = {}) => {
  const res = await fetch(`${WEB}${path}`, {
    redirect: 'manual',
    ...init,
    headers: { cookie: cookieHeader(), ...init.headers },
  })
  absorb(res)
  const body = res.status < 400 || res.status === 404 ? await res.text() : ''
  return { status: res.status, body, headers: res.headers }
}

/**
 * Server Actions need a real form POST with the action id Next embeds in the
 * page. Rather than reverse-engineer that wire format, the journey exercises
 * the same API the actions call, then verifies the rendered pages reflect it.
 */
const apiCall = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-client': 'app',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const json = await res.json().catch(() => null)
  return { status: res.status, json }
}

console.log(`\nUser journey — ${WEB}\n`)

// --- anonymous browsing ----------------------------------------------------
const home = await visit('/')
check('a logged-out reader can read the home page', home.status === 200)
check('header offers login when logged out', home.body.includes('लॉगिन'))

const search = await visit('/search?q=%E0%A4%B8%E0%A4%B0%E0%A4%AF%E0%A5%82')
check('search returns 200', search.status === 200, `got ${search.status}`)
check('search finds the Saryu story', search.body.includes('सरयू'))
check('search pages are noindex (thin-content trap)', /noindex/i.test(search.body))

const emptySearch = await visit('/search')
check('search with no query does not error', emptySearch.status === 200)

// --- gated routes redirect -------------------------------------------------
for (const [path, label] of [
  ['/profile', 'profile'],
  ['/bookmarks', 'bookmarks'],
  ['/public-report/new', 'report composer'],
]) {
  const r = await visit(path)
  const loc = r.headers.get('location') ?? ''
  check(
    `${label} redirects a logged-out reader to login`,
    r.status === 307 || r.status === 308 || loc.includes('/login'),
    `got ${r.status} -> ${loc}`,
  )
}

// --- public report reading stays open --------------------------------------
const pr = await visit('/public-report')
check('Public Report is readable without a login (PRD §6.5)', pr.status === 200)

const abuse = await visit('/public-report/1/report-abuse')
check('abuse reporting is reachable without a login (IT Rules 2021)', abuse.status === 200)
check('abuse form lists the grievance reasons', abuse.body.includes('मानहानि'))

// --- register through the API, as the Server Action does -------------------
const email = `journey+${Date.now()}@example.com`
const registerBody = {
  name: 'सुरेश यादव',
  email,
  password: 'JourneyPass#2026',
  language: 'hi',
  consentAccepted: true,
}

// Registration is throttled to 5/minute per IP, which repeated runs of this
// script hit legitimately. Back off once rather than reporting the limiter
// working as a failure.
let reg = await apiCall('/auth/register', { method: 'POST', body: registerBody })
if (reg.status === 429) {
  console.log('  ....  rate limited (as designed) — waiting 60s and retrying once')
  await new Promise((r) => setTimeout(r, 61_000))
  reg = await apiCall('/auth/register', { method: 'POST', body: registerBody })
}

check('registration succeeds', reg.status === 201, `got ${reg.status}`)
const tokens = reg.json?.data?.tokens
check('registration returns tokens', Boolean(tokens?.accessToken))

if (!tokens?.accessToken) {
  console.log(`
${pass} passed, ${fail} failed — aborting: no session to continue with
`)
  process.exit(1)
}

// --- authenticated API surface ---------------------------------------------
const me = await apiCall('/me', { token: tokens.accessToken })
check('/me returns the new reader', me.status === 200 && me.json?.data?.email === email)

const bookmarkAdd = await apiCall('/me/bookmarks/1', { method: 'POST', token: tokens.accessToken })
check('an article can be bookmarked', bookmarkAdd.status === 201 || bookmarkAdd.status === 200, `got ${bookmarkAdd.status}`)

const bookmarks = await apiCall('/me/bookmarks', { token: tokens.accessToken })
check('the bookmark appears in the list', (bookmarks.json?.data ?? []).some((a) => Number(a.id) === 1))

const bookmarkTwice = await apiCall('/me/bookmarks/1', { method: 'POST', token: tokens.accessToken })
check('bookmarking twice is idempotent, not an error', bookmarkTwice.status < 400)

const bookmarkRemove = await apiCall('/me/bookmarks/1', { method: 'DELETE', token: tokens.accessToken })
check('a bookmark can be removed', bookmarkRemove.status === 200)

// --- public report submission ----------------------------------------------
const cities = await apiCall('/geo/cities/search?q=gonda')
const gondaId = cities.json?.data?.[0]?.id
check('the city lookup resolves Gonda', Boolean(gondaId))

const noPhotos = await apiCall('/public-reports', {
  method: 'POST',
  token: tokens.accessToken,
  body: { title: 'सड़क खुदी है', description: 'x'.repeat(30), category: 'road', photoIds: [], cityId: gondaId },
})
check('a report without a photo is rejected', noPhotos.status === 422, `got ${noPhotos.status}`)

const shortDesc = await apiCall('/public-reports', {
  method: 'POST',
  token: tokens.accessToken,
  body: { title: 'सड़क खुदी है', description: 'छोटा', category: 'road', photoIds: [1], cityId: gondaId },
})
check('a too-short description is rejected', shortDesc.status === 422, `got ${shortDesc.status}`)

const created = await apiCall('/public-reports', {
  method: 'POST',
  token: tokens.accessToken,
  body: {
    title: 'वार्ड 12 में सड़क तीन महीने से खुदी पड़ी है',
    description:
      'नाली के काम के बाद सड़क नहीं बनी। बारिश में पूरा मोहल्ला कीचड़ से भर जाता है और बच्चों का स्कूल जाना मुश्किल है।',
    category: 'road',
    photoIds: [1],
    cityId: gondaId,
  },
})
check('a valid report is accepted', created.status === 201, `got ${created.status}`)
check('the report lands as PENDING, not published', created.json?.data?.status === 'pending')
check(
  'the reader is told it needs moderation',
  String(created.json?.data?.message ?? '').includes('समीक्षा'),
)

const reportId = created.json?.data?.id

const publicList = await apiCall('/public-reports')
check(
  'a pending report is NOT publicly visible (pre-moderation holds)',
  !(publicList.json?.data ?? []).some((r) => r.id === reportId),
)

const mine = await apiCall('/me/public-reports', { token: tokens.accessToken })
check('the author can see their own pending report', (mine.json?.data ?? []).some((r) => r.id === reportId))

// --- abuse reporting is open -----------------------------------------------
const abuseSubmit = await apiCall('/abuse-reports', {
  method: 'POST',
  body: {
    entityType: 'public-report',
    entityId: String(reportId ?? 1),
    reason: 'defamation',
    note: 'journey test',
  },
})
check('an anonymous abuse report is accepted', abuseSubmit.status === 201 || abuseSubmit.status === 200, `got ${abuseSubmit.status}`)

// --- verticals -------------------------------------------------------------
for (const [path, label] of [
  ['/jobs', 'jobs'],
  ['/adhyatm', 'adhyatm'],
]) {
  const r = await visit(path)
  check(`${label} page renders`, r.status === 200, `got ${r.status}`)
}

const jobsApi = await apiCall('/jobs')
check('/v1/jobs responds', jobsApi.status === 200)
const adhyatmApi = await apiCall('/adhyatm')
check('/v1/adhyatm responds', adhyatmApi.status === 200)

// --- account deletion ------------------------------------------------------
const del = await apiCall('/me', { method: 'DELETE', token: tokens.accessToken })
check('the account can be deleted in-app (Play Store requirement)', del.status === 200)

const loginAfter = await apiCall('/auth/login', {
  method: 'POST',
  body: { email, password: 'JourneyPass#2026' },
})
check('a deleted account cannot log back in', loginAfter.status === 401, `got ${loginAfter.status}`)

console.log(`\n${pass} passed, ${fail} failed\n`)
process.exit(fail ? 1 : 0)
