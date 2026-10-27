import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_articles_format" AS ENUM('standard', 'live', 'photo', 'video');
  CREATE TYPE "payload"."enum__articles_v_version_format" AS ENUM('standard', 'live', 'photo', 'video');
  CREATE TYPE "payload"."enum_web_stories_language" AS ENUM('hi', 'en');
  CREATE TYPE "payload"."enum_quizzes_language" AS ENUM('hi', 'en');
  CREATE TABLE "payload"."articles_live_updates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"at" timestamp(3) with time zone,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."articles_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar
  );
  
  CREATE TABLE "payload"."_articles_v_version_live_updates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"at" timestamp(3) with time zone,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_articles_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."web_stories_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"heading" varchar,
  	"caption" varchar
  );
  
  CREATE TABLE "payload"."web_stories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"cover_id" integer NOT NULL,
  	"language" "payload"."enum_web_stories_language" DEFAULT 'hi' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."quizzes_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."quizzes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer_index" numeric NOT NULL,
  	"explanation" varchar,
  	"date" timestamp(3) with time zone NOT NULL,
  	"language" "payload"."enum_quizzes_language" DEFAULT 'hi' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."site_config_mandi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"crop" varchar NOT NULL,
  	"market" varchar,
  	"price" numeric NOT NULL
  );
  
  CREATE TABLE "payload"."site_config_election_parties" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"won" numeric DEFAULT 0,
  	"leading" numeric DEFAULT 0,
  	"color" varchar
  );
  
  ALTER TABLE "payload"."articles" ADD COLUMN "highlights" varchar;
  ALTER TABLE "payload"."articles" ADD COLUMN "highlights_approved" boolean DEFAULT false;
  ALTER TABLE "payload"."articles" ADD COLUMN "format" "payload"."enum_articles_format" DEFAULT 'standard';
  ALTER TABLE "payload"."articles" ADD COLUMN "video_url" varchar;
  ALTER TABLE "payload"."articles" ADD COLUMN "video_duration" varchar;
  ALTER TABLE "payload"."_articles_v" ADD COLUMN "version_highlights" varchar;
  ALTER TABLE "payload"."_articles_v" ADD COLUMN "version_highlights_approved" boolean DEFAULT false;
  ALTER TABLE "payload"."_articles_v" ADD COLUMN "version_format" "payload"."enum__articles_v_version_format" DEFAULT 'standard';
  ALTER TABLE "payload"."_articles_v" ADD COLUMN "version_video_url" varchar;
  ALTER TABLE "payload"."_articles_v" ADD COLUMN "version_video_duration" varchar;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "web_stories_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "quizzes_id" integer;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_whatsapp_channel_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_google_news_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_facebook_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_x_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_instagram_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "social_youtube_url" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_as_of" timestamp(3) with time zone;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_city" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_gold" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_silver" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_petrol" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "rates_diesel" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_enabled" boolean DEFAULT false;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_title" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_total_seats" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_majority" numeric;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_note" varchar;
  ALTER TABLE "payload"."site_config" ADD COLUMN "election_link" varchar;
  ALTER TABLE "payload"."articles_live_updates" ADD CONSTRAINT "articles_live_updates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."articles_gallery" ADD CONSTRAINT "articles_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."articles_gallery" ADD CONSTRAINT "articles_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v_version_live_updates" ADD CONSTRAINT "_articles_v_version_live_updates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v_version_gallery" ADD CONSTRAINT "_articles_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_articles_v_version_gallery" ADD CONSTRAINT "_articles_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."web_stories_slides" ADD CONSTRAINT "web_stories_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."web_stories_slides" ADD CONSTRAINT "web_stories_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."web_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."web_stories" ADD CONSTRAINT "web_stories_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."quizzes_options" ADD CONSTRAINT "quizzes_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_config_mandi" ADD CONSTRAINT "site_config_mandi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_config"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_config_election_parties" ADD CONSTRAINT "site_config_election_parties_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_config"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_live_updates_order_idx" ON "payload"."articles_live_updates" USING btree ("_order");
  CREATE INDEX "articles_live_updates_parent_id_idx" ON "payload"."articles_live_updates" USING btree ("_parent_id");
  CREATE INDEX "articles_gallery_order_idx" ON "payload"."articles_gallery" USING btree ("_order");
  CREATE INDEX "articles_gallery_parent_id_idx" ON "payload"."articles_gallery" USING btree ("_parent_id");
  CREATE INDEX "articles_gallery_image_idx" ON "payload"."articles_gallery" USING btree ("image_id");
  CREATE INDEX "_articles_v_version_live_updates_order_idx" ON "payload"."_articles_v_version_live_updates" USING btree ("_order");
  CREATE INDEX "_articles_v_version_live_updates_parent_id_idx" ON "payload"."_articles_v_version_live_updates" USING btree ("_parent_id");
  CREATE INDEX "_articles_v_version_gallery_order_idx" ON "payload"."_articles_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_articles_v_version_gallery_parent_id_idx" ON "payload"."_articles_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_articles_v_version_gallery_image_idx" ON "payload"."_articles_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "web_stories_slides_order_idx" ON "payload"."web_stories_slides" USING btree ("_order");
  CREATE INDEX "web_stories_slides_parent_id_idx" ON "payload"."web_stories_slides" USING btree ("_parent_id");
  CREATE INDEX "web_stories_slides_image_idx" ON "payload"."web_stories_slides" USING btree ("image_id");
  CREATE UNIQUE INDEX "web_stories_slug_idx" ON "payload"."web_stories" USING btree ("slug");
  CREATE INDEX "web_stories_cover_idx" ON "payload"."web_stories" USING btree ("cover_id");
  CREATE INDEX "web_stories_language_idx" ON "payload"."web_stories" USING btree ("language");
  CREATE INDEX "web_stories_published_at_idx" ON "payload"."web_stories" USING btree ("published_at");
  CREATE INDEX "web_stories_updated_at_idx" ON "payload"."web_stories" USING btree ("updated_at");
  CREATE INDEX "web_stories_created_at_idx" ON "payload"."web_stories" USING btree ("created_at");
  CREATE INDEX "quizzes_options_order_idx" ON "payload"."quizzes_options" USING btree ("_order");
  CREATE INDEX "quizzes_options_parent_id_idx" ON "payload"."quizzes_options" USING btree ("_parent_id");
  CREATE INDEX "quizzes_date_idx" ON "payload"."quizzes" USING btree ("date");
  CREATE INDEX "quizzes_language_idx" ON "payload"."quizzes" USING btree ("language");
  CREATE INDEX "quizzes_updated_at_idx" ON "payload"."quizzes" USING btree ("updated_at");
  CREATE INDEX "quizzes_created_at_idx" ON "payload"."quizzes" USING btree ("created_at");
  CREATE INDEX "site_config_mandi_order_idx" ON "payload"."site_config_mandi" USING btree ("_order");
  CREATE INDEX "site_config_mandi_parent_id_idx" ON "payload"."site_config_mandi" USING btree ("_parent_id");
  CREATE INDEX "site_config_election_parties_order_idx" ON "payload"."site_config_election_parties" USING btree ("_order");
  CREATE INDEX "site_config_election_parties_parent_id_idx" ON "payload"."site_config_election_parties" USING btree ("_parent_id");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_web_stories_fk" FOREIGN KEY ("web_stories_id") REFERENCES "payload"."web_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "payload"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_format_idx" ON "payload"."articles" USING btree ("format");
  CREATE INDEX "_articles_v_version_version_format_idx" ON "payload"."_articles_v" USING btree ("version_format");
  CREATE INDEX "payload_locked_documents_rels_web_stories_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("web_stories_id");
  CREATE INDEX "payload_locked_documents_rels_quizzes_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("quizzes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."articles_live_updates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."articles_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_articles_v_version_live_updates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_articles_v_version_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."web_stories_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."web_stories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."quizzes_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."quizzes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."site_config_mandi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."site_config_election_parties" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."articles_live_updates" CASCADE;
  DROP TABLE "payload"."articles_gallery" CASCADE;
  DROP TABLE "payload"."_articles_v_version_live_updates" CASCADE;
  DROP TABLE "payload"."_articles_v_version_gallery" CASCADE;
  DROP TABLE "payload"."web_stories_slides" CASCADE;
  DROP TABLE "payload"."web_stories" CASCADE;
  DROP TABLE "payload"."quizzes_options" CASCADE;
  DROP TABLE "payload"."quizzes" CASCADE;
  DROP TABLE "payload"."site_config_mandi" CASCADE;
  DROP TABLE "payload"."site_config_election_parties" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_web_stories_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_quizzes_fk";
  
  DROP INDEX "payload"."articles_format_idx";
  DROP INDEX "payload"."_articles_v_version_version_format_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_web_stories_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_quizzes_id_idx";
  ALTER TABLE "payload"."articles" DROP COLUMN "highlights";
  ALTER TABLE "payload"."articles" DROP COLUMN "highlights_approved";
  ALTER TABLE "payload"."articles" DROP COLUMN "format";
  ALTER TABLE "payload"."articles" DROP COLUMN "video_url";
  ALTER TABLE "payload"."articles" DROP COLUMN "video_duration";
  ALTER TABLE "payload"."_articles_v" DROP COLUMN "version_highlights";
  ALTER TABLE "payload"."_articles_v" DROP COLUMN "version_highlights_approved";
  ALTER TABLE "payload"."_articles_v" DROP COLUMN "version_format";
  ALTER TABLE "payload"."_articles_v" DROP COLUMN "version_video_url";
  ALTER TABLE "payload"."_articles_v" DROP COLUMN "version_video_duration";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "web_stories_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "quizzes_id";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_whatsapp_channel_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_google_news_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_facebook_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_x_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_instagram_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "social_youtube_url";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_as_of";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_city";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_gold";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_silver";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_petrol";
  ALTER TABLE "payload"."site_config" DROP COLUMN "rates_diesel";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_enabled";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_title";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_total_seats";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_majority";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_note";
  ALTER TABLE "payload"."site_config" DROP COLUMN "election_link";
  DROP TYPE "payload"."enum_articles_format";
  DROP TYPE "payload"."enum__articles_v_version_format";
  DROP TYPE "payload"."enum_web_stories_language";
  DROP TYPE "payload"."enum_quizzes_language";`)
}
