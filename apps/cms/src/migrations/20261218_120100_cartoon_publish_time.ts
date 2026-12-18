import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE payload.cartoons ALTER COLUMN date DROP NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE payload.cartoons SET date = created_at WHERE date IS NULL;
    ALTER TABLE payload.cartoons ALTER COLUMN date SET NOT NULL;
  `)
}
