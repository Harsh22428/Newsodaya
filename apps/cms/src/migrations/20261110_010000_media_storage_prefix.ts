import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(
    sql`ALTER TABLE "payload"."media" ADD COLUMN IF NOT EXISTS "prefix" varchar DEFAULT 'media'`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "payload"."media" DROP COLUMN IF EXISTS "prefix"`)
}
