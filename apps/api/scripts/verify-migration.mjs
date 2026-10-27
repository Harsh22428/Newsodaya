/**
 * Verifies a migration actually landed.
 *
 * `drizzle-kit migrate` exits 0 even when every statement failed on a
 * permission error -- we hit exactly that, and the only symptom was an empty
 * schema. This asserts the tables the code needs are really there, so a broken
 * migration fails the deploy instead of the first request.
 */
import postgres from 'postgres'

const EXPECTED = [
  'app_user',
  'refresh_token',
  'otp_request',
  'user_bookmark',
  'user_read_event',
  'user_interest',
  'device',
  'public_report_metoo',
  'audit_log',
  'push_subscription',
]

const url = process.env.DATABASE_URL
if (!url) {
  console.error('[verify] DATABASE_URL is not set')
  process.exit(1)
}

const sql = postgres(url, { max: 1 })

try {
  const rows = await sql`
    SELECT tablename FROM pg_tables WHERE schemaname = 'app'
  `
  const found = new Set(rows.map((r) => r.tablename))
  const missing = EXPECTED.filter((t) => !found.has(t))

  if (missing.length) {
    console.error(`[verify] FAILED — app schema is missing: ${missing.join(', ')}`)
    console.error('[verify] The migration reported success but did not apply.')
    process.exit(1)
  }

  console.log(`[verify] ok — all ${EXPECTED.length} app tables present`)
} finally {
  await sql.end({ timeout: 5 })
}
