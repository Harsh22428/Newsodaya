-- Run AFTER `payload migrate` has created the CMS tables.
--   pnpm db:grant
--
-- Default privileges (01-schemas.sql) only cover tables created *after* they
-- were set, so this backfills anything Payload made and narrows the API's
-- write surface to exactly what it needs.

GRANT SELECT ON ALL TABLES IN SCHEMA payload TO newsodaya_api;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA payload TO newsodaya_api;

-- The API creates Public Reports directly (status=pending) and bumps article
-- view counts. Everything else in payload stays read-only for it.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='payload' AND table_name='public_reports') THEN
    GRANT INSERT, UPDATE ON payload.public_reports TO newsodaya_api;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='payload' AND table_name='public_report_media') THEN
    GRANT INSERT, UPDATE, DELETE ON payload.public_report_media TO newsodaya_api;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='payload' AND table_name='articles') THEN
    GRANT UPDATE ON payload.articles TO newsodaya_api;
  END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO newsodaya_cms;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO newsodaya_cms;

-- Abuse reports are a legally-required complaint mechanism (IT Rules 2021
-- §3(1)(d)). The API inserts them directly rather than hopping to the CMS over
-- HTTP: a complaint route that fails when another service is slow is not a
-- complaint route. The collection has no Payload hooks, so nothing is lost.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='payload' AND table_name='abuse_reports') THEN
    GRANT INSERT ON payload.abuse_reports TO newsodaya_api;
    GRANT USAGE, SELECT ON SEQUENCE payload.abuse_reports_id_seq TO newsodaya_api;
  END IF;
END
$$;
