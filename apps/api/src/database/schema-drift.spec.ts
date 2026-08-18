/**
 * Schema drift guard.
 *
 * The read-models in schema/payload.ts are hand-written against tables Payload
 * owns and migrates. Adding or renaming a field in a Payload collection changes
 * the real table and nothing here, and the failure shows up at runtime as a
 * confusing "column does not exist" in a feed query.
 *
 * This test asks Postgres what the columns actually are and fails if any column
 * we model has disappeared. It deliberately does NOT fail on extra columns in
 * the database -- Payload adding a field we do not read is fine.
 *
 * Needs a migrated database. Run `pnpm db:up && pnpm --filter @newsodaya/cms db:migrate` first.
 */
import { describe, expect, it, beforeAll, afterAll } from 'vitest'
import postgres from 'postgres'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { payloadSchema } from './schema/payload'

const url = process.env.DATABASE_URL ?? 'postgres://newsodaya_api:newsodaya_dev_password@localhost:5432/newsodaya'

let sql: postgres.Sql
let actual: Map<string, Set<string>>

beforeAll(async () => {
  sql = postgres(url, { max: 2 })
  const rows = await sql<{ table_name: string; column_name: string }[]>`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'payload'
  `
  actual = new Map()
  for (const r of rows) {
    if (!actual.has(r.table_name)) actual.set(r.table_name, new Set())
    actual.get(r.table_name)!.add(r.column_name)
  }
}, 30_000)

afterAll(async () => {
  await sql?.end({ timeout: 5 })
})

describe('payload read-models match the live database', () => {
  for (const [key, table] of Object.entries(payloadSchema)) {
    const { name: tableName, columns } = getTableConfig(table)

    it(`${key} -> payload.${tableName}`, () => {
      const live = actual.get(tableName)
      expect(live, `table payload.${tableName} does not exist`).toBeDefined()

      const missing = columns.map((c) => c.name).filter((c) => !live!.has(c))

      expect(
        missing,
        `payload.${tableName} is missing column(s) we model: ${missing.join(', ')}. ` +
          `A Payload collection changed -- update src/database/schema/payload.ts.`,
      ).toEqual([])
    })
  }
})
