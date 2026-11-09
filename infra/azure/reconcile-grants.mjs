import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
const require = createRequire(new URL('../../apps/api/package.json', import.meta.url))
const postgres = require('postgres')
if (!process.env.DATABASE_ADMIN_URL) throw new Error('DATABASE_ADMIN_URL is required')
const sql = postgres(process.env.DATABASE_ADMIN_URL, { max: 1, ssl: { rejectUnauthorized: true } })
try {
  await sql.unsafe(
    await readFile(new URL('../docker/initdb/02-grants.sql', import.meta.url), 'utf8'),
  )
  console.log('Cross-schema privileges reconciled.')
} finally {
  await sql.end({ timeout: 5 })
}
