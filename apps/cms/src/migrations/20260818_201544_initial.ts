import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_articles_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__articles_v_version_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_short_news_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_public_reports_category" AS ENUM('road', 'water', 'electricity', 'sanitation', 'other');
  CREATE TYPE "payload"."enum_public_reports_status" AS ENUM('pending', 'approved', 'rejected', 'archived');
  CREATE TYPE "payload"."enum_public_reports_reject_reason" AS ENUM('defamatory', 'communal', 'unverified', 'obscene', 'duplicate', 'irrelevant', 'other');
  CREATE TYPE "payload"."enum_abuse_reports_entity_type" AS ENUM('public-report', 'article', 'short-news', 'comment');
  CREATE TYPE "payload"."enum_abuse_reports_reason" AS ENUM('defamation', 'communal', 'obscene', 'misinformation', 'privacy', 'copyright', 'other');
  CREATE TYPE "payload"."enum_abuse_reports_status" AS ENUM('open', 'reviewing', 'actioned', 'dismissed');
  CREATE TYPE "payload"."enum_authors_social_links_platform" AS ENUM('x', 'facebook', 'instagram', 'linkedin', 'youtube');
  CREATE TYPE "payload"."enum_horoscope_sign" AS ENUM('aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces');
  CREATE TYPE "payload"."enum_horoscope_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_adhyatm_posts_type" AS ENUM('pooja', 'vrat', 'temple', 'aarti');
  CREATE TYPE "payload"."enum_adhyatm_posts_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_adhyatm_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__adhyatm_posts_v_version_type" AS ENUM('pooja', 'vrat', 'temple', 'aarti');
  CREATE TYPE "payload"."enum__adhyatm_posts_v_version_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum__adhyatm_posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_job_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__job_posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_pages_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__pages_v_version_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_ad_slots_placement" AS ENUM('home-atf', 'home-feed', 'article-inline-1', 'article-inline-2', 'article-end', 'rail');
  CREATE TYPE "payload"."enum_ad_slots_platform" AS ENUM('all', 'web', 'app');
  CREATE TYPE "payload"."enum_cms_users_roles" AS ENUM('admin', 'editor', 'reporter', 'moderator');
  CREATE TABLE "payload"."articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"standfirst" varchar,
  	"hero_image_id" integer,
  	"body" jsonb,
  	"section_id" integer,
  	"author_id" integer,
  	"state_id" integer,
  	"district_id" integer,
  	"city_id" integer,
  	"language" "payload"."enum_articles_language" DEFAULT 'hi',
  	"translation_of_id" integer,
  	"is_breaking" boolean DEFAULT false,
  	"is_editor_pick" boolean DEFAULT false,
  	"published_at" timestamp(3) with time zone,
  	"view_count" numeric DEFAULT 0,
  	"created_by_id" integer,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"canonical_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."articles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer
  );
  
  CREATE TABLE "payload"."_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_standfirst" varchar,
  	"version_hero_image_id" integer,
  	"version_body" jsonb,
  	"version_section_id" integer,
  	"version_author_id" integer,
  	"version_state_id" integer,
  	"version_district_id" integer,
  	"version_city_id" integer,
  	"version_language" "payload"."enum__articles_v_version_language" DEFAULT 'hi',
  	"version_translation_of_id" integer,
  	"version_is_breaking" boolean DEFAULT false,
  	"version_is_editor_pick" boolean DEFAULT false,
  	"version_published_at" timestamp(3) with time zone,
  	"version_view_count" numeric DEFAULT 0,
  	"version_created_by_id" integer,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_canonical_url" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "payload"."_articles_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer
  );
  
  CREATE TABLE "payload"."short_news" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"image_id" integer,
  	"section_id" integer,
  	"author_id" integer,
  	"state_id" integer,
  	"district_id" integer,
  	"city_id" integer,
  	"language" "payload"."enum_short_news_language" DEFAULT 'hi' NOT NULL,
  	"is_editorial" boolean DEFAULT false,
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."public_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"category" "payload"."enum_public_reports_category" NOT NULL,
  	"status" "payload"."enum_public_reports_status" DEFAULT 'pending' NOT NULL,
  	"reject_reason" "payload"."enum_public_reports_reject_reason",
  	"reject_note" varchar,
  	"city_id" integer,
  	"state_id" integer,
  	"lat" numeric,
  	"lng" numeric,
  	"expires_at" timestamp(3) with time zone,
  	"pinned_by_admin" boolean DEFAULT false,
  	"published_at" timestamp(3) with time zone,
  	"author_user_id" varchar,
  	"author_name" varchar,
  	"author_phone" varchar,
  	"created_ip" varchar,
  	"created_device" varchar,
  	"moderated_by_id" integer,
  	"moderated_at" timestamp(3) with time zone,
  	"view_count" numeric DEFAULT 0,
  	"metoo_count" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."public_reports_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "payload"."abuse_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"entity_type" "payload"."enum_abuse_reports_entity_type" NOT NULL,
  	"entity_id" varchar NOT NULL,
  	"reason" "payload"."enum_abuse_reports_reason" NOT NULL,
  	"note" varchar,
  	"reporter_user_id" varchar,
  	"reporter_contact" varchar,
  	"reporter_ip" varchar,
  	"status" "payload"."enum_abuse_reports_status" DEFAULT 'open',
  	"acknowledged_at" timestamp(3) with time zone,
  	"resolution_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt_hi" varchar NOT NULL,
  	"alt_en" varchar,
  	"credit" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_og_url" varchar,
  	"sizes_og_width" numeric,
  	"sizes_og_height" numeric,
  	"sizes_og_mime_type" varchar,
  	"sizes_og_filesize" numeric,
  	"sizes_og_filename" varchar,
  	"sizes_w16x9_url" varchar,
  	"sizes_w16x9_width" numeric,
  	"sizes_w16x9_height" numeric,
  	"sizes_w16x9_mime_type" varchar,
  	"sizes_w16x9_filesize" numeric,
  	"sizes_w16x9_filename" varchar,
  	"sizes_w4x3_url" varchar,
  	"sizes_w4x3_width" numeric,
  	"sizes_w4x3_height" numeric,
  	"sizes_w4x3_mime_type" varchar,
  	"sizes_w4x3_filesize" numeric,
  	"sizes_w4x3_filename" varchar,
  	"sizes_w1x1_url" varchar,
  	"sizes_w1x1_width" numeric,
  	"sizes_w1x1_height" numeric,
  	"sizes_w1x1_mime_type" varchar,
  	"sizes_w1x1_filesize" numeric,
  	"sizes_w1x1_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar
  );
  
  CREATE TABLE "payload"."authors_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "payload"."enum_authors_social_links_platform",
  	"url" varchar
  );
  
  CREATE TABLE "payload"."authors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"display_name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"photo_id" integer,
  	"designation" varchar,
  	"bio_hi" varchar NOT NULL,
  	"bio_en" varchar,
  	"city_id" integer,
  	"user_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."sections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_hi" varchar NOT NULL,
  	"name_en" varchar,
  	"slug" varchar NOT NULL,
  	"parent_id" integer,
  	"sort_order" numeric DEFAULT 100,
  	"is_in_bottom_nav" boolean DEFAULT false,
  	"is_in_top_nav" boolean DEFAULT true,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_hi" varchar NOT NULL,
  	"name_en" varchar,
  	"slug" varchar NOT NULL,
  	"is_trending" boolean DEFAULT false,
  	"trending_rank" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."states" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_hi" varchar,
  	"name_en" varchar,
  	"slug" varchar NOT NULL,
  	"lgd_code" numeric,
  	"is_union_territory" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."districts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_hi" varchar,
  	"name_en" varchar,
  	"slug" varchar NOT NULL,
  	"lgd_code" numeric,
  	"state_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."cities" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_hi" varchar,
  	"name_en" varchar,
  	"slug" varchar NOT NULL,
  	"lgd_code" numeric,
  	"district_id" integer NOT NULL,
  	"state_id" integer NOT NULL,
  	"lat" numeric,
  	"lng" numeric,
  	"is_popular" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."horoscope" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sign" "payload"."enum_horoscope_sign" NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"language" "payload"."enum_horoscope_language" DEFAULT 'hi' NOT NULL,
  	"text" varchar NOT NULL,
  	"love" varchar,
  	"career" varchar,
  	"health" varchar,
  	"lucky_color" varchar,
  	"lucky_number" varchar,
  	"direction" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."adhyatm_posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"type" "payload"."enum_adhyatm_posts_type",
  	"image_id" integer,
  	"body" jsonb,
  	"language" "payload"."enum_adhyatm_posts_language" DEFAULT 'hi',
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_adhyatm_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."_adhyatm_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_type" "payload"."enum__adhyatm_posts_v_version_type",
  	"version_image_id" integer,
  	"version_body" jsonb,
  	"version_language" "payload"."enum__adhyatm_posts_v_version_language" DEFAULT 'hi',
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__adhyatm_posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload"."job_posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"department" varchar,
  	"qualification" varchar,
  	"vacancies" numeric,
  	"last_date" timestamp(3) with time zone,
  	"apply_url" varchar,
  	"state_id" integer,
  	"body" jsonb,
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_job_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."_job_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_department" varchar,
  	"version_qualification" varchar,
  	"version_vacancies" numeric,
  	"version_last_date" timestamp(3) with time zone,
  	"version_apply_url" varchar,
  	"version_state_id" integer,
  	"version_body" jsonb,
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__job_posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload"."pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"language" "payload"."enum_pages_language" DEFAULT 'hi',
  	"body" jsonb,
  	"show_in_footer" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_language" "payload"."enum__pages_v_version_language" DEFAULT 'hi',
  	"version_body" jsonb,
  	"version_show_in_footer" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload"."redirects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" varchar NOT NULL,
  	"to" varchar NOT NULL,
  	"permanent" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."ad_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"placement" "payload"."enum_ad_slots_placement" NOT NULL,
  	"platform" "payload"."enum_ad_slots_platform" DEFAULT 'all',
  	"creative_id" integer,
  	"target_url" varchar,
  	"city_id" integer,
  	"section_id" integer,
  	"starts_at" timestamp(3) with time zone,
  	"ends_at" timestamp(3) with time zone,
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."cms_users_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "payload"."enum_cms_users_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload"."cms_users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "payload"."cms_users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"city_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload"."payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload"."payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer,
  	"short_news_id" integer,
  	"public_reports_id" integer,
  	"abuse_reports_id" integer,
  	"media_id" integer,
  	"authors_id" integer,
  	"sections_id" integer,
  	"tags_id" integer,
  	"states_id" integer,
  	"districts_id" integer,
  	"cities_id" integer,
  	"horoscope_id" integer,
  	"adhyatm_posts_id" integer,
  	"job_posts_id" integer,
  	"pages_id" integer,
  	"redirects_id" integer,
  	"ad_slots_id" integer,
  	"cms_users_id" integer
  );
  
  CREATE TABLE "payload"."payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"cms_users_id" integer
  );
  
  CREATE TABLE "payload"."payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."site_config" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"lead_story_id" integer,
  	"ads_txt" varchar,
  	"ads_enabled" boolean DEFAULT false,
  	"adsense_publisher_id" varchar,
  	"min_app_version" varchar,
  	"app_store_url" varchar,
  	"play_store_url" varchar,
  	"grievance_officer_name" varchar,
  	"grievance_officer_email" varchar,
  	"grievance_officer_phone" varchar,
  	"grievance_officer_address" varchar,
  	"ugc_disclaimer" varchar DEFAULT 'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload"."site_config_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer,
  	"tags_id" integer
  );
  
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "payload"."sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "payload"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "payload"."districts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_translation_of_id_articles_id_fk" FOREIGN KEY ("translation_of_id") REFERENCES "payload"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles" ADD CONSTRAINT "articles_created_by_id_cms_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "payload"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."articles_rels" ADD CONSTRAINT "articles_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "payload"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_section_id_sections_id_fk" FOREIGN KEY ("version_section_id") REFERENCES "payload"."sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_author_id_authors_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "payload"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_state_id_states_id_fk" FOREIGN KEY ("version_state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_district_id_districts_id_fk" FOREIGN KEY ("version_district_id") REFERENCES "payload"."districts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_city_id_cities_id_fk" FOREIGN KEY ("version_city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_translation_of_id_articles_id_fk" FOREIGN KEY ("version_translation_of_id") REFERENCES "payload"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v" ADD CONSTRAINT "_articles_v_version_created_by_id_cms_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "payload"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "payload"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "payload"."sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "payload"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "payload"."districts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."short_news" ADD CONSTRAINT "short_news_created_by_id_cms_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "payload"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."public_reports" ADD CONSTRAINT "public_reports_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."public_reports" ADD CONSTRAINT "public_reports_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."public_reports" ADD CONSTRAINT "public_reports_moderated_by_id_cms_users_id_fk" FOREIGN KEY ("moderated_by_id") REFERENCES "payload"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."public_reports_rels" ADD CONSTRAINT "public_reports_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."public_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."public_reports_rels" ADD CONSTRAINT "public_reports_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "payload"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."authors_social_links" ADD CONSTRAINT "authors_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_user_id_cms_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "payload"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."sections" ADD CONSTRAINT "sections_parent_id_sections_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."districts" ADD CONSTRAINT "districts_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."cities" ADD CONSTRAINT "cities_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "payload"."districts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."cities" ADD CONSTRAINT "cities_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."adhyatm_posts" ADD CONSTRAINT "adhyatm_posts_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_adhyatm_posts_v" ADD CONSTRAINT "_adhyatm_posts_v_parent_id_adhyatm_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."adhyatm_posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_adhyatm_posts_v" ADD CONSTRAINT "_adhyatm_posts_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."job_posts" ADD CONSTRAINT "job_posts_state_id_states_id_fk" FOREIGN KEY ("state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_job_posts_v" ADD CONSTRAINT "_job_posts_v_parent_id_job_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."job_posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_job_posts_v" ADD CONSTRAINT "_job_posts_v_version_state_id_states_id_fk" FOREIGN KEY ("version_state_id") REFERENCES "payload"."states"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."ad_slots" ADD CONSTRAINT "ad_slots_creative_id_media_id_fk" FOREIGN KEY ("creative_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."ad_slots" ADD CONSTRAINT "ad_slots_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."ad_slots" ADD CONSTRAINT "ad_slots_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "payload"."sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."cms_users_roles" ADD CONSTRAINT "cms_users_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."cms_users_sessions" ADD CONSTRAINT "cms_users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."cms_users" ADD CONSTRAINT "cms_users_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "payload"."cities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "payload"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_short_news_fk" FOREIGN KEY ("short_news_id") REFERENCES "payload"."short_news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_public_reports_fk" FOREIGN KEY ("public_reports_id") REFERENCES "payload"."public_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_abuse_reports_fk" FOREIGN KEY ("abuse_reports_id") REFERENCES "payload"."abuse_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "payload"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sections_fk" FOREIGN KEY ("sections_id") REFERENCES "payload"."sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "payload"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_states_fk" FOREIGN KEY ("states_id") REFERENCES "payload"."states"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_districts_fk" FOREIGN KEY ("districts_id") REFERENCES "payload"."districts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cities_fk" FOREIGN KEY ("cities_id") REFERENCES "payload"."cities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_horoscope_fk" FOREIGN KEY ("horoscope_id") REFERENCES "payload"."horoscope"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_adhyatm_posts_fk" FOREIGN KEY ("adhyatm_posts_id") REFERENCES "payload"."adhyatm_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_job_posts_fk" FOREIGN KEY ("job_posts_id") REFERENCES "payload"."job_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "payload"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_slots_fk" FOREIGN KEY ("ad_slots_id") REFERENCES "payload"."ad_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cms_users_fk" FOREIGN KEY ("cms_users_id") REFERENCES "payload"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_cms_users_fk" FOREIGN KEY ("cms_users_id") REFERENCES "payload"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_config" ADD CONSTRAINT "site_config_lead_story_id_articles_id_fk" FOREIGN KEY ("lead_story_id") REFERENCES "payload"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_config_rels" ADD CONSTRAINT "site_config_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."site_config"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_config_rels" ADD CONSTRAINT "site_config_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "payload"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_config_rels" ADD CONSTRAINT "site_config_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "payload"."tags"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_slug_idx" ON "payload"."articles" USING btree ("slug");
  CREATE INDEX "articles_hero_image_idx" ON "payload"."articles" USING btree ("hero_image_id");
  CREATE INDEX "articles_section_idx" ON "payload"."articles" USING btree ("section_id");
  CREATE INDEX "articles_author_idx" ON "payload"."articles" USING btree ("author_id");
  CREATE INDEX "articles_state_idx" ON "payload"."articles" USING btree ("state_id");
  CREATE INDEX "articles_district_idx" ON "payload"."articles" USING btree ("district_id");
  CREATE INDEX "articles_city_idx" ON "payload"."articles" USING btree ("city_id");
  CREATE INDEX "articles_language_idx" ON "payload"."articles" USING btree ("language");
  CREATE INDEX "articles_translation_of_idx" ON "payload"."articles" USING btree ("translation_of_id");
  CREATE INDEX "articles_is_breaking_idx" ON "payload"."articles" USING btree ("is_breaking");
  CREATE INDEX "articles_is_editor_pick_idx" ON "payload"."articles" USING btree ("is_editor_pick");
  CREATE INDEX "articles_published_at_idx" ON "payload"."articles" USING btree ("published_at");
  CREATE INDEX "articles_created_by_idx" ON "payload"."articles" USING btree ("created_by_id");
  CREATE INDEX "articles_updated_at_idx" ON "payload"."articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "payload"."articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "payload"."articles" USING btree ("_status");
  CREATE INDEX "articles_rels_order_idx" ON "payload"."articles_rels" USING btree ("order");
  CREATE INDEX "articles_rels_parent_idx" ON "payload"."articles_rels" USING btree ("parent_id");
  CREATE INDEX "articles_rels_path_idx" ON "payload"."articles_rels" USING btree ("path");
  CREATE INDEX "articles_rels_tags_id_idx" ON "payload"."articles_rels" USING btree ("tags_id");
  CREATE INDEX "_articles_v_parent_idx" ON "payload"."_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "payload"."_articles_v" USING btree ("version_slug");
  CREATE INDEX "_articles_v_version_version_hero_image_idx" ON "payload"."_articles_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_articles_v_version_version_section_idx" ON "payload"."_articles_v" USING btree ("version_section_id");
  CREATE INDEX "_articles_v_version_version_author_idx" ON "payload"."_articles_v" USING btree ("version_author_id");
  CREATE INDEX "_articles_v_version_version_state_idx" ON "payload"."_articles_v" USING btree ("version_state_id");
  CREATE INDEX "_articles_v_version_version_district_idx" ON "payload"."_articles_v" USING btree ("version_district_id");
  CREATE INDEX "_articles_v_version_version_city_idx" ON "payload"."_articles_v" USING btree ("version_city_id");
  CREATE INDEX "_articles_v_version_version_language_idx" ON "payload"."_articles_v" USING btree ("version_language");
  CREATE INDEX "_articles_v_version_version_translation_of_idx" ON "payload"."_articles_v" USING btree ("version_translation_of_id");
  CREATE INDEX "_articles_v_version_version_is_breaking_idx" ON "payload"."_articles_v" USING btree ("version_is_breaking");
  CREATE INDEX "_articles_v_version_version_is_editor_pick_idx" ON "payload"."_articles_v" USING btree ("version_is_editor_pick");
  CREATE INDEX "_articles_v_version_version_published_at_idx" ON "payload"."_articles_v" USING btree ("version_published_at");
  CREATE INDEX "_articles_v_version_version_created_by_idx" ON "payload"."_articles_v" USING btree ("version_created_by_id");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "payload"."_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "payload"."_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "payload"."_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "payload"."_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "payload"."_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_latest_idx" ON "payload"."_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_autosave_idx" ON "payload"."_articles_v" USING btree ("autosave");
  CREATE INDEX "_articles_v_rels_order_idx" ON "payload"."_articles_v_rels" USING btree ("order");
  CREATE INDEX "_articles_v_rels_parent_idx" ON "payload"."_articles_v_rels" USING btree ("parent_id");
  CREATE INDEX "_articles_v_rels_path_idx" ON "payload"."_articles_v_rels" USING btree ("path");
  CREATE INDEX "_articles_v_rels_tags_id_idx" ON "payload"."_articles_v_rels" USING btree ("tags_id");
  CREATE INDEX "short_news_image_idx" ON "payload"."short_news" USING btree ("image_id");
  CREATE INDEX "short_news_section_idx" ON "payload"."short_news" USING btree ("section_id");
  CREATE INDEX "short_news_author_idx" ON "payload"."short_news" USING btree ("author_id");
  CREATE INDEX "short_news_state_idx" ON "payload"."short_news" USING btree ("state_id");
  CREATE INDEX "short_news_district_idx" ON "payload"."short_news" USING btree ("district_id");
  CREATE INDEX "short_news_city_idx" ON "payload"."short_news" USING btree ("city_id");
  CREATE INDEX "short_news_language_idx" ON "payload"."short_news" USING btree ("language");
  CREATE INDEX "short_news_is_editorial_idx" ON "payload"."short_news" USING btree ("is_editorial");
  CREATE INDEX "short_news_published_at_idx" ON "payload"."short_news" USING btree ("published_at");
  CREATE INDEX "short_news_created_by_idx" ON "payload"."short_news" USING btree ("created_by_id");
  CREATE INDEX "short_news_updated_at_idx" ON "payload"."short_news" USING btree ("updated_at");
  CREATE INDEX "short_news_created_at_idx" ON "payload"."short_news" USING btree ("created_at");
  CREATE INDEX "public_reports_category_idx" ON "payload"."public_reports" USING btree ("category");
  CREATE INDEX "public_reports_status_idx" ON "payload"."public_reports" USING btree ("status");
  CREATE INDEX "public_reports_city_idx" ON "payload"."public_reports" USING btree ("city_id");
  CREATE INDEX "public_reports_state_idx" ON "payload"."public_reports" USING btree ("state_id");
  CREATE INDEX "public_reports_author_user_id_idx" ON "payload"."public_reports" USING btree ("author_user_id");
  CREATE INDEX "public_reports_moderated_by_idx" ON "payload"."public_reports" USING btree ("moderated_by_id");
  CREATE INDEX "public_reports_updated_at_idx" ON "payload"."public_reports" USING btree ("updated_at");
  CREATE INDEX "public_reports_created_at_idx" ON "payload"."public_reports" USING btree ("created_at");
  CREATE INDEX "public_reports_rels_order_idx" ON "payload"."public_reports_rels" USING btree ("order");
  CREATE INDEX "public_reports_rels_parent_idx" ON "payload"."public_reports_rels" USING btree ("parent_id");
  CREATE INDEX "public_reports_rels_path_idx" ON "payload"."public_reports_rels" USING btree ("path");
  CREATE INDEX "public_reports_rels_media_id_idx" ON "payload"."public_reports_rels" USING btree ("media_id");
  CREATE INDEX "abuse_reports_entity_type_idx" ON "payload"."abuse_reports" USING btree ("entity_type");
  CREATE INDEX "abuse_reports_entity_id_idx" ON "payload"."abuse_reports" USING btree ("entity_id");
  CREATE INDEX "abuse_reports_status_idx" ON "payload"."abuse_reports" USING btree ("status");
  CREATE INDEX "abuse_reports_updated_at_idx" ON "payload"."abuse_reports" USING btree ("updated_at");
  CREATE INDEX "abuse_reports_created_at_idx" ON "payload"."abuse_reports" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "payload"."media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "payload"."media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "payload"."media" USING btree ("filename");
  CREATE INDEX "media_sizes_og_sizes_og_filename_idx" ON "payload"."media" USING btree ("sizes_og_filename");
  CREATE INDEX "media_sizes_w16x9_sizes_w16x9_filename_idx" ON "payload"."media" USING btree ("sizes_w16x9_filename");
  CREATE INDEX "media_sizes_w4x3_sizes_w4x3_filename_idx" ON "payload"."media" USING btree ("sizes_w4x3_filename");
  CREATE INDEX "media_sizes_w1x1_sizes_w1x1_filename_idx" ON "payload"."media" USING btree ("sizes_w1x1_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "payload"."media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "payload"."media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "authors_social_links_order_idx" ON "payload"."authors_social_links" USING btree ("_order");
  CREATE INDEX "authors_social_links_parent_id_idx" ON "payload"."authors_social_links" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "authors_slug_idx" ON "payload"."authors" USING btree ("slug");
  CREATE INDEX "authors_photo_idx" ON "payload"."authors" USING btree ("photo_id");
  CREATE INDEX "authors_city_idx" ON "payload"."authors" USING btree ("city_id");
  CREATE INDEX "authors_user_idx" ON "payload"."authors" USING btree ("user_id");
  CREATE INDEX "authors_updated_at_idx" ON "payload"."authors" USING btree ("updated_at");
  CREATE INDEX "authors_created_at_idx" ON "payload"."authors" USING btree ("created_at");
  CREATE UNIQUE INDEX "sections_slug_idx" ON "payload"."sections" USING btree ("slug");
  CREATE INDEX "sections_parent_idx" ON "payload"."sections" USING btree ("parent_id");
  CREATE INDEX "sections_updated_at_idx" ON "payload"."sections" USING btree ("updated_at");
  CREATE INDEX "sections_created_at_idx" ON "payload"."sections" USING btree ("created_at");
  CREATE UNIQUE INDEX "tags_slug_idx" ON "payload"."tags" USING btree ("slug");
  CREATE INDEX "tags_is_trending_idx" ON "payload"."tags" USING btree ("is_trending");
  CREATE INDEX "tags_updated_at_idx" ON "payload"."tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "payload"."tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "states_slug_idx" ON "payload"."states" USING btree ("slug");
  CREATE UNIQUE INDEX "states_lgd_code_idx" ON "payload"."states" USING btree ("lgd_code");
  CREATE INDEX "states_updated_at_idx" ON "payload"."states" USING btree ("updated_at");
  CREATE INDEX "states_created_at_idx" ON "payload"."states" USING btree ("created_at");
  CREATE INDEX "districts_slug_idx" ON "payload"."districts" USING btree ("slug");
  CREATE UNIQUE INDEX "districts_lgd_code_idx" ON "payload"."districts" USING btree ("lgd_code");
  CREATE INDEX "districts_state_idx" ON "payload"."districts" USING btree ("state_id");
  CREATE INDEX "districts_updated_at_idx" ON "payload"."districts" USING btree ("updated_at");
  CREATE INDEX "districts_created_at_idx" ON "payload"."districts" USING btree ("created_at");
  CREATE UNIQUE INDEX "cities_slug_idx" ON "payload"."cities" USING btree ("slug");
  CREATE UNIQUE INDEX "cities_lgd_code_idx" ON "payload"."cities" USING btree ("lgd_code");
  CREATE INDEX "cities_district_idx" ON "payload"."cities" USING btree ("district_id");
  CREATE INDEX "cities_state_idx" ON "payload"."cities" USING btree ("state_id");
  CREATE INDEX "cities_is_popular_idx" ON "payload"."cities" USING btree ("is_popular");
  CREATE INDEX "cities_updated_at_idx" ON "payload"."cities" USING btree ("updated_at");
  CREATE INDEX "cities_created_at_idx" ON "payload"."cities" USING btree ("created_at");
  CREATE INDEX "horoscope_sign_idx" ON "payload"."horoscope" USING btree ("sign");
  CREATE INDEX "horoscope_date_idx" ON "payload"."horoscope" USING btree ("date");
  CREATE INDEX "horoscope_language_idx" ON "payload"."horoscope" USING btree ("language");
  CREATE INDEX "horoscope_updated_at_idx" ON "payload"."horoscope" USING btree ("updated_at");
  CREATE INDEX "horoscope_created_at_idx" ON "payload"."horoscope" USING btree ("created_at");
  CREATE INDEX "adhyatm_posts_slug_idx" ON "payload"."adhyatm_posts" USING btree ("slug");
  CREATE INDEX "adhyatm_posts_type_idx" ON "payload"."adhyatm_posts" USING btree ("type");
  CREATE INDEX "adhyatm_posts_image_idx" ON "payload"."adhyatm_posts" USING btree ("image_id");
  CREATE INDEX "adhyatm_posts_language_idx" ON "payload"."adhyatm_posts" USING btree ("language");
  CREATE INDEX "adhyatm_posts_published_at_idx" ON "payload"."adhyatm_posts" USING btree ("published_at");
  CREATE INDEX "adhyatm_posts_updated_at_idx" ON "payload"."adhyatm_posts" USING btree ("updated_at");
  CREATE INDEX "adhyatm_posts_created_at_idx" ON "payload"."adhyatm_posts" USING btree ("created_at");
  CREATE INDEX "adhyatm_posts__status_idx" ON "payload"."adhyatm_posts" USING btree ("_status");
  CREATE INDEX "_adhyatm_posts_v_parent_idx" ON "payload"."_adhyatm_posts_v" USING btree ("parent_id");
  CREATE INDEX "_adhyatm_posts_v_version_version_slug_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_slug");
  CREATE INDEX "_adhyatm_posts_v_version_version_type_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_type");
  CREATE INDEX "_adhyatm_posts_v_version_version_image_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_image_id");
  CREATE INDEX "_adhyatm_posts_v_version_version_language_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_language");
  CREATE INDEX "_adhyatm_posts_v_version_version_published_at_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_published_at");
  CREATE INDEX "_adhyatm_posts_v_version_version_updated_at_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_adhyatm_posts_v_version_version_created_at_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_adhyatm_posts_v_version_version__status_idx" ON "payload"."_adhyatm_posts_v" USING btree ("version__status");
  CREATE INDEX "_adhyatm_posts_v_created_at_idx" ON "payload"."_adhyatm_posts_v" USING btree ("created_at");
  CREATE INDEX "_adhyatm_posts_v_updated_at_idx" ON "payload"."_adhyatm_posts_v" USING btree ("updated_at");
  CREATE INDEX "_adhyatm_posts_v_latest_idx" ON "payload"."_adhyatm_posts_v" USING btree ("latest");
  CREATE INDEX "job_posts_slug_idx" ON "payload"."job_posts" USING btree ("slug");
  CREATE INDEX "job_posts_last_date_idx" ON "payload"."job_posts" USING btree ("last_date");
  CREATE INDEX "job_posts_state_idx" ON "payload"."job_posts" USING btree ("state_id");
  CREATE INDEX "job_posts_published_at_idx" ON "payload"."job_posts" USING btree ("published_at");
  CREATE INDEX "job_posts_updated_at_idx" ON "payload"."job_posts" USING btree ("updated_at");
  CREATE INDEX "job_posts_created_at_idx" ON "payload"."job_posts" USING btree ("created_at");
  CREATE INDEX "job_posts__status_idx" ON "payload"."job_posts" USING btree ("_status");
  CREATE INDEX "_job_posts_v_parent_idx" ON "payload"."_job_posts_v" USING btree ("parent_id");
  CREATE INDEX "_job_posts_v_version_version_slug_idx" ON "payload"."_job_posts_v" USING btree ("version_slug");
  CREATE INDEX "_job_posts_v_version_version_last_date_idx" ON "payload"."_job_posts_v" USING btree ("version_last_date");
  CREATE INDEX "_job_posts_v_version_version_state_idx" ON "payload"."_job_posts_v" USING btree ("version_state_id");
  CREATE INDEX "_job_posts_v_version_version_published_at_idx" ON "payload"."_job_posts_v" USING btree ("version_published_at");
  CREATE INDEX "_job_posts_v_version_version_updated_at_idx" ON "payload"."_job_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_job_posts_v_version_version_created_at_idx" ON "payload"."_job_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_job_posts_v_version_version__status_idx" ON "payload"."_job_posts_v" USING btree ("version__status");
  CREATE INDEX "_job_posts_v_created_at_idx" ON "payload"."_job_posts_v" USING btree ("created_at");
  CREATE INDEX "_job_posts_v_updated_at_idx" ON "payload"."_job_posts_v" USING btree ("updated_at");
  CREATE INDEX "_job_posts_v_latest_idx" ON "payload"."_job_posts_v" USING btree ("latest");
  CREATE INDEX "pages_slug_idx" ON "payload"."pages" USING btree ("slug");
  CREATE INDEX "pages_language_idx" ON "payload"."pages" USING btree ("language");
  CREATE INDEX "pages_updated_at_idx" ON "payload"."pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "payload"."pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "payload"."pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "payload"."_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "payload"."_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_language_idx" ON "payload"."_pages_v" USING btree ("version_language");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "payload"."_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "payload"."_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "payload"."_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "payload"."_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "payload"."_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "payload"."_pages_v" USING btree ("latest");
  CREATE UNIQUE INDEX "redirects_from_idx" ON "payload"."redirects" USING btree ("from");
  CREATE INDEX "redirects_updated_at_idx" ON "payload"."redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "payload"."redirects" USING btree ("created_at");
  CREATE INDEX "ad_slots_placement_idx" ON "payload"."ad_slots" USING btree ("placement");
  CREATE INDEX "ad_slots_creative_idx" ON "payload"."ad_slots" USING btree ("creative_id");
  CREATE INDEX "ad_slots_city_idx" ON "payload"."ad_slots" USING btree ("city_id");
  CREATE INDEX "ad_slots_section_idx" ON "payload"."ad_slots" USING btree ("section_id");
  CREATE INDEX "ad_slots_is_active_idx" ON "payload"."ad_slots" USING btree ("is_active");
  CREATE INDEX "ad_slots_updated_at_idx" ON "payload"."ad_slots" USING btree ("updated_at");
  CREATE INDEX "ad_slots_created_at_idx" ON "payload"."ad_slots" USING btree ("created_at");
  CREATE INDEX "cms_users_roles_order_idx" ON "payload"."cms_users_roles" USING btree ("order");
  CREATE INDEX "cms_users_roles_parent_idx" ON "payload"."cms_users_roles" USING btree ("parent_id");
  CREATE INDEX "cms_users_sessions_order_idx" ON "payload"."cms_users_sessions" USING btree ("_order");
  CREATE INDEX "cms_users_sessions_parent_id_idx" ON "payload"."cms_users_sessions" USING btree ("_parent_id");
  CREATE INDEX "cms_users_city_idx" ON "payload"."cms_users" USING btree ("city_id");
  CREATE INDEX "cms_users_updated_at_idx" ON "payload"."cms_users" USING btree ("updated_at");
  CREATE INDEX "cms_users_created_at_idx" ON "payload"."cms_users" USING btree ("created_at");
  CREATE UNIQUE INDEX "cms_users_email_idx" ON "payload"."cms_users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload"."payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload"."payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload"."payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload"."payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload"."payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload"."payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload"."payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_short_news_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("short_news_id");
  CREATE INDEX "payload_locked_documents_rels_public_reports_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("public_reports_id");
  CREATE INDEX "payload_locked_documents_rels_abuse_reports_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("abuse_reports_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_authors_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("authors_id");
  CREATE INDEX "payload_locked_documents_rels_sections_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("sections_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_states_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("states_id");
  CREATE INDEX "payload_locked_documents_rels_districts_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("districts_id");
  CREATE INDEX "payload_locked_documents_rels_cities_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("cities_id");
  CREATE INDEX "payload_locked_documents_rels_horoscope_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("horoscope_id");
  CREATE INDEX "payload_locked_documents_rels_adhyatm_posts_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("adhyatm_posts_id");
  CREATE INDEX "payload_locked_documents_rels_job_posts_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("job_posts_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_locked_documents_rels_ad_slots_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("ad_slots_id");
  CREATE INDEX "payload_locked_documents_rels_cms_users_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("cms_users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload"."payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload"."payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload"."payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload"."payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload"."payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload"."payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_cms_users_id_idx" ON "payload"."payload_preferences_rels" USING btree ("cms_users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload"."payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload"."payload_migrations" USING btree ("created_at");
  CREATE INDEX "site_config_lead_story_idx" ON "payload"."site_config" USING btree ("lead_story_id");
  CREATE INDEX "site_config_rels_order_idx" ON "payload"."site_config_rels" USING btree ("order");
  CREATE INDEX "site_config_rels_parent_idx" ON "payload"."site_config_rels" USING btree ("parent_id");
  CREATE INDEX "site_config_rels_path_idx" ON "payload"."site_config_rels" USING btree ("path");
  CREATE INDEX "site_config_rels_articles_id_idx" ON "payload"."site_config_rels" USING btree ("articles_id");
  CREATE INDEX "site_config_rels_tags_id_idx" ON "payload"."site_config_rels" USING btree ("tags_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."articles" CASCADE;
  DROP TABLE "payload"."articles_rels" CASCADE;
  DROP TABLE "payload"."_articles_v" CASCADE;
  DROP TABLE "payload"."_articles_v_rels" CASCADE;
  DROP TABLE "payload"."short_news" CASCADE;
  DROP TABLE "payload"."public_reports" CASCADE;
  DROP TABLE "payload"."public_reports_rels" CASCADE;
  DROP TABLE "payload"."abuse_reports" CASCADE;
  DROP TABLE "payload"."media" CASCADE;
  DROP TABLE "payload"."authors_social_links" CASCADE;
  DROP TABLE "payload"."authors" CASCADE;
  DROP TABLE "payload"."sections" CASCADE;
  DROP TABLE "payload"."tags" CASCADE;
  DROP TABLE "payload"."states" CASCADE;
  DROP TABLE "payload"."districts" CASCADE;
  DROP TABLE "payload"."cities" CASCADE;
  DROP TABLE "payload"."horoscope" CASCADE;
  DROP TABLE "payload"."adhyatm_posts" CASCADE;
  DROP TABLE "payload"."_adhyatm_posts_v" CASCADE;
  DROP TABLE "payload"."job_posts" CASCADE;
  DROP TABLE "payload"."_job_posts_v" CASCADE;
  DROP TABLE "payload"."pages" CASCADE;
  DROP TABLE "payload"."_pages_v" CASCADE;
  DROP TABLE "payload"."redirects" CASCADE;
  DROP TABLE "payload"."ad_slots" CASCADE;
  DROP TABLE "payload"."cms_users_roles" CASCADE;
  DROP TABLE "payload"."cms_users_sessions" CASCADE;
  DROP TABLE "payload"."cms_users" CASCADE;
  DROP TABLE "payload"."payload_kv" CASCADE;
  DROP TABLE "payload"."payload_locked_documents" CASCADE;
  DROP TABLE "payload"."payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload"."payload_preferences" CASCADE;
  DROP TABLE "payload"."payload_preferences_rels" CASCADE;
  DROP TABLE "payload"."payload_migrations" CASCADE;
  DROP TABLE "payload"."site_config" CASCADE;
  DROP TABLE "payload"."site_config_rels" CASCADE;
  DROP TYPE "payload"."enum_articles_language";
  DROP TYPE "payload"."enum_articles_status";
  DROP TYPE "payload"."enum__articles_v_version_language";
  DROP TYPE "payload"."enum__articles_v_version_status";
  DROP TYPE "payload"."enum_short_news_language";
  DROP TYPE "payload"."enum_public_reports_category";
  DROP TYPE "payload"."enum_public_reports_status";
  DROP TYPE "payload"."enum_public_reports_reject_reason";
  DROP TYPE "payload"."enum_abuse_reports_entity_type";
  DROP TYPE "payload"."enum_abuse_reports_reason";
  DROP TYPE "payload"."enum_abuse_reports_status";
  DROP TYPE "payload"."enum_authors_social_links_platform";
  DROP TYPE "payload"."enum_horoscope_sign";
  DROP TYPE "payload"."enum_horoscope_language";
  DROP TYPE "payload"."enum_adhyatm_posts_type";
  DROP TYPE "payload"."enum_adhyatm_posts_language";
  DROP TYPE "payload"."enum_adhyatm_posts_status";
  DROP TYPE "payload"."enum__adhyatm_posts_v_version_type";
  DROP TYPE "payload"."enum__adhyatm_posts_v_version_language";
  DROP TYPE "payload"."enum__adhyatm_posts_v_version_status";
  DROP TYPE "payload"."enum_job_posts_status";
  DROP TYPE "payload"."enum__job_posts_v_version_status";
  DROP TYPE "payload"."enum_pages_language";
  DROP TYPE "payload"."enum_pages_status";
  DROP TYPE "payload"."enum__pages_v_version_language";
  DROP TYPE "payload"."enum__pages_v_version_status";
  DROP TYPE "payload"."enum_ad_slots_placement";
  DROP TYPE "payload"."enum_ad_slots_platform";
  DROP TYPE "payload"."enum_cms_users_roles";`)
}
