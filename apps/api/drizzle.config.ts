import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/app.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL! },
  // CRITICAL. Without these, drizzle-kit introspects Payload's tables (which
  // it knows nothing about) and generates DROP statements for every one of
  // them. schema/payload.ts is read-only modelling and must never be migrated.
  schemaFilter: ['app'],
  tablesFilter: ['app.*'],
  verbose: true,
  // strict:true prompts for confirmation, which silently no-ops in CI and
  // in any non-TTY shell. Migrations are reviewed in the PR instead.
  strict: false,
})
