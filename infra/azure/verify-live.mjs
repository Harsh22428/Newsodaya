import { readFile } from 'node:fs/promises'

const suffix = 'greenisland-f5fc4a1f.eastasia.azurecontainerapps.io'
const cms = `https://newsodaya-cms.${suffix}`
const site = `https://newsodaya-web.${suffix}`
const api = `https://newsodaya-api.${suffix}/v1`
async function checked(url, init = {}) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(120_000) })
  if (!response.ok) throw new Error(`${new URL(url).pathname}: HTTP ${response.status}`)
  return response
}
const readyResponse = await (await checked(`${api}/health/ready`)).json()
const ready = readyResponse.data ?? readyResponse
if (ready.db !== 'up') throw new Error('API database readiness failed')
console.log('PASS API database readiness')
const config = await (await checked(`${api}/config`)).json()
if (!config.data?.sections?.length) throw new Error('Seeded taxonomy missing')
console.log('PASS seeded site configuration')
const login = await (
  await checked(`${cms}/api/cms-users/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@newsodaya.com',
      password: process.env.SEED_ADMIN_PASSWORD,
    }),
  })
).json()
if (!login.token || !login.user?.roles?.includes('admin'))
  throw new Error('Admin authentication failed')
console.log('PASS administrator authentication')
const headers = { Authorization: `JWT ${login.token}` }
let mediaId
try {
  const form = new FormData()
  form.set('_payload', JSON.stringify({ alt_hi: 'परिनियोजन जाँच चित्र', credit: 'Newsodaya' }))
  form.set(
    'file',
    new Blob(
      [await readFile(process.env.VERIFY_ICON_PATH ?? '/workspace/apps/web/public/icon-192.png')],
      { type: 'image/png' },
    ),
    'deployment-verification.png',
  )
  const upload = await (
    await checked(`${cms}/api/media`, { method: 'POST', headers, body: form })
  ).json()
  mediaId = upload.doc?.id
  if (!mediaId || !upload.doc.url) throw new Error('Media upload did not return a document')
  const imageUrl = new URL(upload.doc.url, cms).href
  if (!imageUrl.startsWith(`${cms}/`))
    throw new Error('Media bypassed the CMS private-storage proxy')
  const image = await checked(imageUrl)
  if (!(image.headers.get('content-type') ?? '').startsWith('image/'))
    throw new Error('Media response is not an image')
  console.log('PASS durable private Blob upload and anonymous CMS image delivery')
} finally {
  if (mediaId) await checked(`${cms}/api/media/${mediaId}`, { method: 'DELETE', headers })
}
const page = await (await checked(site)).text()
if (!/newsodaya/i.test(page)) throw new Error('Website HTML missing product identity')
await checked(`${site}/api/health`)
await checked(`${site}/ads.txt`)
console.log('PASS public website, health, and ads.txt')
