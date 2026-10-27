CREATE TABLE "app"."push_subscription" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" varchar(200) NOT NULL,
	"auth" varchar(100) NOT NULL,
	"city_slug" varchar(80),
	"lang" varchar(4) DEFAULT 'hi' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "push_subscription_endpoint_idx" ON "app"."push_subscription" USING btree ("endpoint");