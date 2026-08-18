/**
 * Post-processes drizzle-kit output.
 *
 * drizzle-kit emits a bare `CREATE SCHEMA "app";`, which fails when the schema
 * already exists -- as it does locally, where infra/docker/initdb creates it.
 * Worse, `drizzle-kit migrate` SWALLOWS that error and exits 0, so the whole
 * migration silently does nothing and the failure only surfaces later as a
 * missing table in an unrelated query.
 *
 * IF NOT EXISTS keeps the migration self-sufficient on an empty database
 * (Cloud SQL, CI) and idempotent on a bootstrapped one.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'drizzle')
let patched = 0

for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql'))) {
  const p = join(dir, f)
  const before = readFileSync(p, 'utf8')
  const after = before.replace(/CREATE SCHEMA "([^"]+)";/g, 'CREATE SCHEMA IF NOT EXISTS "$1";')
  if (after !== before) {
    writeFileSync(p, after, 'utf8')
    patched++
  }
}

console.log(`[drizzle] patched ${patched} migration file(s)`)
