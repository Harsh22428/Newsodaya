import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: section names that are English words were written in Devanagari
 * (न्यूज़, क्राइम, जॉब्स ...). They now read in English on the Hindi site too.
 *
 * Each row is matched on slug AND its old seeded name, so a section an editor
 * has already renamed in the admin is left alone. Hindi words (देश, खेल,
 * राशिफल ...) are not touched.
 */
const RENAMES: [slug: string, from: string, to: string][] = [
  ['news', 'न्यूज़', 'News'],
  ['politics', 'पॉलिटिक्स', 'Politics'],
  ['crime', 'क्राइम', 'Crime'],
  ['trending', 'ट्रेंडिंग', 'Trending'],
  ['health', 'हेल्थ न्यूज़', 'Health News'],
  ['jobs', 'जॉब्स', 'Jobs'],
  ['public-report', 'पब्लिक रिपोर्ट', 'Public Report'],
  ['short-news', 'शॉर्ट खबरें', 'Short News'],
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [slug, from, to] of RENAMES) {
    await db.execute(sql`
      UPDATE "payload"."sections" SET "name_hi" = ${to}, "updated_at" = now()
      WHERE "slug" = ${slug} AND "name_hi" = ${from};`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [slug, from, to] of RENAMES) {
    await db.execute(sql`
      UPDATE "payload"."sections" SET "name_hi" = ${from}, "updated_at" = now()
      WHERE "slug" = ${slug} AND "name_hi" = ${to};`)
  }
}
