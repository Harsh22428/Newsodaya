import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_cartoons_language" AS ENUM('hi', 'en');
  CREATE TABLE "payload"."cartoons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"image_id" integer NOT NULL,
  	"caption" varchar,
  	"date" timestamp(3) with time zone NOT NULL,
  	"language" "payload"."enum_cartoons_language" DEFAULT 'hi' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "cartoons_id" integer;
  ALTER TABLE "payload"."cartoons" ADD CONSTRAINT "cartoons_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cartoons_image_idx" ON "payload"."cartoons" USING btree ("image_id");
  CREATE INDEX "cartoons_date_idx" ON "payload"."cartoons" USING btree ("date");
  CREATE INDEX "cartoons_language_idx" ON "payload"."cartoons" USING btree ("language");
  CREATE INDEX "cartoons_updated_at_idx" ON "payload"."cartoons" USING btree ("updated_at");
  CREATE INDEX "cartoons_created_at_idx" ON "payload"."cartoons" USING btree ("created_at");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cartoons_fk" FOREIGN KEY ("cartoons_id") REFERENCES "payload"."cartoons"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_cartoons_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("cartoons_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."cartoons" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."cartoons" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_cartoons_fk";
  
  DROP INDEX "payload"."payload_locked_documents_rels_cartoons_id_idx";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "cartoons_id";
  DROP TYPE "payload"."enum_cartoons_language";`)
}
