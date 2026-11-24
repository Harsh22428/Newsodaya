import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE payload.horoscope_editions (
      id serial PRIMARY KEY NOT NULL,
      date varchar NOT NULL,
      publish_at timestamp(3) with time zone,
      updated_at timestamp(3) with time zone NOT NULL DEFAULT now(),
      created_at timestamp(3) with time zone NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX horoscope_editions_date_idx ON payload.horoscope_editions (date);
    CREATE INDEX horoscope_editions_publish_at_idx ON payload.horoscope_editions (publish_at);
    CREATE INDEX horoscope_editions_updated_at_idx ON payload.horoscope_editions (updated_at);
    CREATE INDEX horoscope_editions_created_at_idx ON payload.horoscope_editions (created_at);

    -- Existing records use a UTC calendar date. Preserve today's visibility,
    -- and queue any future edition for 05:00 IST on its existing date.
    INSERT INTO payload.horoscope_editions (date, publish_at)
    SELECT to_char(day, 'YYYY-MM-DD'),
      CASE WHEN day = (now() AT TIME ZONE 'Asia/Kolkata')::date
        THEN LEAST((day + time '05:00') AT TIME ZONE 'Asia/Kolkata', now())
        ELSE (day + time '05:00') AT TIME ZONE 'Asia/Kolkata'
      END
    FROM (SELECT DISTINCT (date AT TIME ZONE 'UTC')::date AS day FROM payload.horoscope) AS days;

    ALTER TABLE payload.horoscope ADD COLUMN edition_id integer;
    UPDATE payload.horoscope AS prediction SET edition_id = edition.id
    FROM payload.horoscope_editions AS edition
    WHERE edition.date = to_char(prediction.date AT TIME ZONE 'UTC', 'YYYY-MM-DD');

    ALTER TABLE payload.horoscope ALTER COLUMN edition_id SET NOT NULL;
    ALTER TABLE payload.horoscope ADD CONSTRAINT horoscope_edition_id_horoscope_editions_id_fk
      FOREIGN KEY (edition_id) REFERENCES payload.horoscope_editions (id) ON DELETE RESTRICT;
    CREATE INDEX horoscope_edition_idx ON payload.horoscope (edition_id);

    ALTER TABLE payload.payload_locked_documents_rels ADD COLUMN horoscope_editions_id integer;
    ALTER TABLE payload.payload_locked_documents_rels ADD CONSTRAINT payload_locked_documents_rels_horoscope_editions_fk
      FOREIGN KEY (horoscope_editions_id) REFERENCES payload.horoscope_editions (id) ON DELETE CASCADE;
    CREATE INDEX payload_locked_documents_rels_horoscope_editions_id_idx
      ON payload.payload_locked_documents_rels (horoscope_editions_id);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.payload_locked_documents_rels DROP COLUMN horoscope_editions_id;
    ALTER TABLE payload.horoscope DROP COLUMN edition_id;
    DROP TABLE payload.horoscope_editions;
  `)
}
