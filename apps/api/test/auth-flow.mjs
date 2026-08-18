/**
 * End-to-end auth check against a running API.
 *
 *   node apps/api/test/auth-flow.mjs
 *
 * The one that matters is REUSE DETECTION: replaying an already-rotated
 * refresh token must not only fail, it must kill every token in that family.
 * Without that, a single leaked refresh token is 30 days of silent access.
 */
const BASE = process.env.API_BASE ?? 'http://localhost:8080/v1'
const EMAIL = `test+${Date.now()}@example.com`

let pass = 0
let fail = 0

const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
  if (ok) pass++
  else fail++
}

const call = async (path, { method = 'GET', body, token, client = 'app' } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-client': client,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  let json = null
  try {
    json = await res.json()
  } catch {
    /* 304 and empty bodies */
  }
  return { status: res.status, json, headers: res.headers }
}

console.log(`\nAuth flow — ${BASE}\n`)

// --- register --------------------------------------------------------------
const reg = await call('/auth/register', {
  method: 'POST',
  body: {
    name: 'Suresh Yadav',
    email: EMAIL,
    password: 'TestPass#2026',
    language: 'hi',
    consentAccepted: true,
  },
})
check('register returns 201', reg.status === 201, `got ${reg.status}`)
const reg1 = reg.json?.data ?? reg.json
check('register returns an access token', Boolean(reg1?.tokens?.accessToken))
check('app client gets the refresh token in the body', Boolean(reg1?.tokens?.refreshToken))

// --- validation ------------------------------------------------------------
const noConsent = await call('/auth/register', {
  method: 'POST',
  body: { name: 'X', email: `x+${Date.now()}@e.com`, password: 'TestPass#2026' },
})
check('registration without consent is rejected', noConsent.status === 422, `got ${noConsent.status}`)
check(
  'validation errors are RFC 7807 with a field map',
  Boolean(noConsent.json?.errors) && noConsent.json?.status === 422,
)

const dupe = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Dup', email: EMAIL, password: 'TestPass#2026', consentAccepted: true },
})
check('duplicate email is rejected', dupe.status === 409, `got ${dupe.status}`)

// --- me --------------------------------------------------------------------
const me = await call('/me', { token: reg1.tokens.accessToken })
check('/me with a valid token returns the user', me.status === 200 && (me.json?.data ?? me.json)?.email === EMAIL)

const meNoAuth = await call('/me')
check('/me without a token is 401', meNoAuth.status === 401, `got ${meNoAuth.status}`)
check('401 body is problem+json', meNoAuth.json?.type === 'about:blank' && meNoAuth.json?.status === 401)

// --- login -----------------------------------------------------------------
const badLogin = await call('/auth/login', {
  method: 'POST',
  body: { email: EMAIL, password: 'WrongPassword#1' },
})
check('wrong password is 401', badLogin.status === 401, `got ${badLogin.status}`)

const unknownUser = await call('/auth/login', {
  method: 'POST',
  body: { email: `nobody+${Date.now()}@example.com`, password: 'WrongPassword#1' },
})
check(
  'unknown email and wrong password give the same message (no enumeration oracle)',
  unknownUser.status === badLogin.status && unknownUser.json?.detail === badLogin.json?.detail,
)

const login = await call('/auth/login', {
  method: 'POST',
  body: { email: EMAIL, password: 'TestPass#2026' },
})
check('login succeeds', login.status === 201 || login.status === 200, `got ${login.status}`)

// --- rotation + reuse detection -------------------------------------------
const rt0 = (login.json?.data ?? login.json).tokens.refreshToken

const rot1 = await call('/auth/refresh', { method: 'POST', body: { refreshToken: rt0 } })
const rt1 = (rot1.json?.data ?? rot1.json)?.tokens?.refreshToken
check('refresh succeeds', rot1.status === 200 || rot1.status === 201, `got ${rot1.status}`)
check('refresh issues a DIFFERENT token (rotation)', Boolean(rt1) && rt1 !== rt0)

const replay = await call('/auth/refresh', { method: 'POST', body: { refreshToken: rt0 } })
check('replaying the OLD refresh token is rejected', replay.status === 401, `got ${replay.status}`)

const afterReplay = await call('/auth/refresh', { method: 'POST', body: { refreshToken: rt1 } })
check(
  'REUSE DETECTION: the whole family is revoked, so the NEW token is dead too',
  afterReplay.status === 401,
  `got ${afterReplay.status}`,
)

// --- logout ----------------------------------------------------------------
const login2 = await call('/auth/login', {
  method: 'POST',
  body: { email: EMAIL, password: 'TestPass#2026' },
})
const rt2 = (login2.json?.data ?? login2.json).tokens.refreshToken
await call('/auth/logout', { method: 'POST', body: { refreshToken: rt2 } })
const afterLogout = await call('/auth/refresh', { method: 'POST', body: { refreshToken: rt2 } })
check('a logged-out refresh token cannot be used', afterLogout.status === 401, `got ${afterLogout.status}`)

// --- account deletion ------------------------------------------------------
const login3 = await call('/auth/login', {
  method: 'POST',
  body: { email: EMAIL, password: 'TestPass#2026' },
})
const at3 = (login3.json?.data ?? login3.json).tokens.accessToken
const del = await call('/me', { method: 'DELETE', token: at3 })
check('account deletion succeeds', del.status === 200, `got ${del.status}`)

const loginDeleted = await call('/auth/login', {
  method: 'POST',
  body: { email: EMAIL, password: 'TestPass#2026' },
})
check('a deleted account cannot log in', loginDeleted.status === 401, `got ${loginDeleted.status}`)

console.log(`\n${pass} passed, ${fail} failed\n`)
process.exit(fail ? 1 : 0)
