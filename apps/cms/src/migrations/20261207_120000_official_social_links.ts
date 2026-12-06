import { sql, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE payload.site_config
    SET social_facebook_url = 'https://www.facebook.com/newsodaya/',
        social_x_url = 'https://x.com/Newsodaya',
        social_instagram_url = 'https://www.instagram.com/newsodaya/',
        social_whatsapp_channel_url = NULL,
        social_google_news_url = NULL,
        social_youtube_url = NULL;
  `)
}

export async function down(): Promise<void> {
  // The corrected profile values are valid for older versions too.
}
