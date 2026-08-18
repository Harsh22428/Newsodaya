CREATE SCHEMA IF NOT EXISTS "app";
--> statement-breakpoint
CREATE TABLE "app"."app_user" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(20),
	"password_hash" text,
	"name" varchar(120) NOT NULL,
	"photo_url" text,
	"city_id" integer,
	"language_pref" varchar(5) DEFAULT 'hi' NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"consent_accepted_at" timestamp with time zone,
	"consent_ip" varchar(64),
	"data_saver" boolean DEFAULT false NOT NULL,
	"reader_scale" real DEFAULT 1 NOT NULL,
	"notification_topics" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"banned_at" timestamp with time zone,
	"ban_reason" text
);
--> statement-breakpoint
CREATE TABLE "app"."audit_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"actor_type" varchar(16) NOT NULL,
	"actor_id" varchar(64),
	"action" varchar(64) NOT NULL,
	"entity_type" varchar(32) NOT NULL,
	"entity_id" varchar(64),
	"diff" jsonb,
	"ip" varchar(64),
	"user_agent" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."device" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"fcm_token" text NOT NULL,
	"platform" varchar(12) NOT NULL,
	"app_version" varchar(20),
	"city_id" integer,
	"topics" jsonb DEFAULT '[]'::jsonb,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."otp_request" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"phone" varchar(20) NOT NULL,
	"code_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."public_report_metoo" (
	"report_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "public_report_metoo_report_id_user_id_pk" PRIMARY KEY("report_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "app"."refresh_token" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"family_id" varchar(36) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"replaced_by" integer,
	"user_agent" text,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."user_bookmark" (
	"user_id" integer NOT NULL,
	"article_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_bookmark_user_id_article_id_pk" PRIMARY KEY("user_id","article_id")
);
--> statement-breakpoint
CREATE TABLE "app"."user_interest" (
	"user_id" integer NOT NULL,
	"kind" varchar(12) NOT NULL,
	"ref_id" integer NOT NULL,
	"score" real DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_interest_user_id_kind_ref_id_pk" PRIMARY KEY("user_id","kind","ref_id")
);
--> statement-breakpoint
CREATE TABLE "app"."user_read_event" (
	"id" bigserial NOT NULL,
	"user_id" integer,
	"device_id" varchar(64),
	"entity_type" varchar(24) NOT NULL,
	"entity_id" integer NOT NULL,
	"section_id" integer,
	"city_id" integer,
	"dwell_ms" integer,
	"completed" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "app_user_email_live_idx" ON "app"."app_user" USING btree ("email") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "app_user_phone_idx" ON "app"."app_user" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "app_user_city_idx" ON "app"."app_user" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "app"."audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_at_idx" ON "app"."audit_log" USING btree ("at");--> statement-breakpoint
CREATE UNIQUE INDEX "device_fcm_idx" ON "app"."device" USING btree ("fcm_token");--> statement-breakpoint
CREATE INDEX "device_user_idx" ON "app"."device" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "otp_request_phone_idx" ON "app"."otp_request" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "public_report_metoo_report_idx" ON "app"."public_report_metoo" USING btree ("report_id");--> statement-breakpoint
CREATE UNIQUE INDEX "refresh_token_hash_idx" ON "app"."refresh_token" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "refresh_token_user_idx" ON "app"."refresh_token" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_token_family_idx" ON "app"."refresh_token" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "user_bookmark_user_idx" ON "app"."user_bookmark" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "user_read_event_user_idx" ON "app"."user_read_event" USING btree ("user_id","read_at");--> statement-breakpoint
CREATE INDEX "user_read_event_entity_idx" ON "app"."user_read_event" USING btree ("entity_type","entity_id");