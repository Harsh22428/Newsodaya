import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'

const require = createRequire(new URL('../../apps/api/package.json', import.meta.url))
const postgres = require('postgres')
for (const key of ['DATABASE_ADMIN_URL', 'CMS_DATABASE_PASSWORD', 'API_DATABASE_PASSWORD']) {
  if (!process.env[key]) throw new Error(`${key} is required`)
}
const sql = postgres(process.env.DATABASE_ADMIN_URL, { max: 1, ssl: { rejectUnauthorized: true } })
const literal = (value) => `'${value.replaceAll("'", "''")}'`
try {
  // Fixed role names, separately generated passwords, no development credentials.
  for (const [role, password] of [
    ['newsodaya_cms', process.env.CMS_DATABASE_PASSWORD],
    ['newsodaya_api', process.env.API_DATABASE_PASSWORD],
  ]) {
    const exists = await sql`SELECT 1 FROM pg_roles WHERE rolname = ${role}`
    if (!exists.length) await sql.unsafe(`CREATE ROLE ${role} LOGIN PASSWORD ${literal(password)}`)
  }
  await sql.unsafe('GRANT newsodaya_cms, newsodaya_api TO newsodaya_owner')
  let bootstrap = await readFile(
    new URL('../docker/initdb/01-schemas.sql', import.meta.url),
    'utf8',
  )
  bootstrap = bootstrap
    .replace("'newsodaya_dev_password'", literal(process.env.CMS_DATABASE_PASSWORD))
    .replace("'newsodaya_dev_password'", literal(process.env.API_DATABASE_PASSWORD))
  await sql.unsafe(bootstrap)
  console.log('Database roles, schemas, privileges, and search extensions initialized.')
} finally {
  await sql.end({ timeout: 5 })
}
