import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE payload.short_news_videos (
      id serial PRIMARY KEY,
      prefix varchar DEFAULT 'short-news-videos',
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      url varchar,
      thumbnail_u_r_l varchar,
      filename varchar,
      mime_type varchar,
      filesize numeric,
      width numeric,
      height numeric
    );
    CREATE UNIQUE INDEX short_news_videos_filename_idx ON payload.short_news_videos (filename);
    CREATE INDEX short_news_videos_updated_at_idx ON payload.short_news_videos (updated_at);
    CREATE INDEX short_news_videos_created_at_idx ON payload.short_news_videos (created_at);

    ALTER TABLE payload.short_news ADD COLUMN video_id integer;
    ALTER TABLE payload.short_news ADD CONSTRAINT short_news_video_id_short_news_videos_id_fk
      FOREIGN KEY (video_id) REFERENCES payload.short_news_videos (id) ON DELETE SET NULL;
    CREATE INDEX short_news_video_idx ON payload.short_news (video_id);

    ALTER TABLE payload.payload_locked_documents_rels ADD COLUMN short_news_videos_id integer;
    ALTER TABLE payload.payload_locked_documents_rels
      ADD CONSTRAINT payload_locked_documents_rels_short_news_videos_fk
      FOREIGN KEY (short_news_videos_id) REFERENCES payload.short_news_videos (id) ON DELETE CASCADE;
    CREATE INDEX payload_locked_documents_rels_short_news_videos_id_idx
      ON payload.payload_locked_documents_rels (short_news_videos_id);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.payload_locked_documents_rels DROP COLUMN short_news_videos_id;
    ALTER TABLE payload.short_news DROP COLUMN video_id;
    DROP TABLE payload.short_news_videos;
  `)
}
