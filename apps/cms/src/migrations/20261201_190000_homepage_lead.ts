import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.articles ADD COLUMN set_as_homepage_lead boolean DEFAULT false;
    ALTER TABLE payload._articles_v ADD COLUMN version_set_as_homepage_lead boolean DEFAULT false;

    ALTER TABLE payload.site_config ADD COLUMN lead_story_en_id integer;
    ALTER TABLE payload.site_config ADD CONSTRAINT site_config_lead_story_en_id_articles_id_fk
      FOREIGN KEY (lead_story_en_id) REFERENCES payload.articles(id) ON DELETE SET NULL;
    CREATE INDEX site_config_lead_story_en_idx ON payload.site_config (lead_story_en_id);

    UPDATE payload.site_config AS config
    SET lead_story_en_id = config.lead_story_id, lead_story_id = NULL
    FROM payload.articles AS article
    WHERE article.id = config.lead_story_id AND article.language = 'en';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE payload.site_config SET lead_story_id = lead_story_en_id WHERE lead_story_id IS NULL;
    ALTER TABLE payload.site_config DROP COLUMN lead_story_en_id;
    ALTER TABLE payload._articles_v DROP COLUMN version_set_as_homepage_lead;
    ALTER TABLE payload.articles DROP COLUMN set_as_homepage_lead;
  `)
}
