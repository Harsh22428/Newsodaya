import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE payload.staff_profile_photos (
      id serial PRIMARY KEY,
      owner_id integer,
      prefix varchar DEFAULT 'staff-profile-photos',
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      url varchar,
      thumbnail_u_r_l varchar,
      filename varchar,
      mime_type varchar,
      filesize numeric,
      width numeric,
      height numeric,
      focal_x numeric,
      focal_y numeric,
      CONSTRAINT staff_profile_photos_owner_id_cms_users_id_fk
        FOREIGN KEY (owner_id) REFERENCES payload.cms_users(id) ON DELETE SET NULL
    );
    CREATE INDEX staff_profile_photos_owner_idx ON payload.staff_profile_photos (owner_id);
    CREATE INDEX staff_profile_photos_updated_at_idx ON payload.staff_profile_photos (updated_at);
    CREATE INDEX staff_profile_photos_created_at_idx ON payload.staff_profile_photos (created_at);
    CREATE UNIQUE INDEX staff_profile_photos_filename_idx ON payload.staff_profile_photos (filename);

    ALTER TABLE payload.cms_users ADD COLUMN profile_picture_id integer;
    ALTER TABLE payload.cms_users ADD CONSTRAINT cms_users_profile_picture_id_staff_profile_photos_id_fk
      FOREIGN KEY (profile_picture_id) REFERENCES payload.staff_profile_photos(id) ON DELETE SET NULL;
    CREATE INDEX cms_users_profile_picture_idx ON payload.cms_users (profile_picture_id);

    ALTER TABLE payload.payload_locked_documents_rels ADD COLUMN staff_profile_photos_id integer;
    ALTER TABLE payload.payload_locked_documents_rels ADD CONSTRAINT payload_locked_documents_rels_staff_profile_photos_fk
      FOREIGN KEY (staff_profile_photos_id) REFERENCES payload.staff_profile_photos(id) ON DELETE CASCADE;
    CREATE INDEX payload_locked_documents_rels_staff_profile_photos_id_idx
      ON payload.payload_locked_documents_rels (staff_profile_photos_id);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.payload_locked_documents_rels DROP COLUMN staff_profile_photos_id;
    ALTER TABLE payload.cms_users DROP COLUMN profile_picture_id;
    DROP TABLE payload.staff_profile_photos;
  `)
}
