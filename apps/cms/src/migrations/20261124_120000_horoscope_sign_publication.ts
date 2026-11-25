import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.horoscope ADD COLUMN publish_at timestamp(3) with time zone;

    -- Carry over the existing release for the same row the public API selected.
    -- Keep older copies without making them publishable when a newer one is withdrawn.
    WITH current_predictions AS (
      SELECT DISTINCT ON (edition_id, sign, language) id, edition_id
      FROM payload.horoscope
      ORDER BY edition_id, sign, language, updated_at DESC, id DESC
    )
    UPDATE payload.horoscope AS prediction
    SET publish_at = edition.publish_at
    FROM current_predictions AS current
    JOIN payload.horoscope_editions AS edition ON edition.id = current.edition_id
    WHERE prediction.id = current.id;

    CREATE INDEX horoscope_publish_at_idx ON payload.horoscope (publish_at);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.horoscope DROP COLUMN publish_at;
  `)
}
