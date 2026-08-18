-- Newsodaya database bootstrap.
--
-- Two schemas, two owners. Payload CMS's Postgres adapter is authoritative over
-- its own schema (in dev push mode it will DROP columns it doesn't recognise),
-- so NestJS gets its own region rather than sharing tables. Cross-schema joins
-- still work, which is what bookmarks and interest scoring need.

CREATE SCHEMA IF NOT EXISTS payload;
CREATE SCHEMA IF NOT EXISTS app;

-- Roles ----------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'newsodaya_cms') THEN
    CREATE ROLE newsodaya_cms LOGIN PASSWORD 'newsodaya_dev_password';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'newsodaya_api') THEN
    CREATE ROLE newsodaya_api LOGIN PASSWORD 'newsodaya_dev_password';
  END IF;
END
$$;

ALTER SCHEMA payload OWNER TO newsodaya_cms;
ALTER SCHEMA app     OWNER TO newsodaya_api;

GRANT CONNECT ON DATABASE newsodaya TO newsodaya_cms, newsodaya_api;

-- CMS: owns payload, full DML on app (writes audit_log via hooks).
GRANT USAGE ON SCHEMA app TO newsodaya_cms;
ALTER DEFAULT PRIVILEGES FOR ROLE newsodaya_api IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO newsodaya_cms;
ALTER DEFAULT PRIVILEGES FOR ROLE newsodaya_api IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO newsodaya_cms;

-- API: owns app, reads payload. Write access to payload is granted narrowly
-- after Payload creates its tables (see 02-grants.sql, run by `pnpm db:grant`).
GRANT USAGE ON SCHEMA payload TO newsodaya_api;
ALTER DEFAULT PRIVILEGES FOR ROLE newsodaya_cms IN SCHEMA payload
  GRANT SELECT ON TABLES TO newsodaya_api;
ALTER DEFAULT PRIVILEGES FOR ROLE newsodaya_cms IN SCHEMA payload
  GRANT USAGE, SELECT ON SEQUENCES TO newsodaya_api;

-- Keep each role in its own lane by default.
ALTER ROLE newsodaya_cms SET search_path = payload, public;
ALTER ROLE newsodaya_api SET search_path = app, payload, public;

-- Postgres full-text search for Hindi. Devanagari has no stemmer in core
-- Postgres, so 'simple' (no stemming, no stopwords) is the correct config --
-- an English stemmer would mangle Hindi tokens. Unaccent helps transliterated
-- Latin queries match.
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Each role may create its own schema, so a migration run against an EMPTY
-- database (Cloud SQL, CI) is self-sufficient and does not depend on this
-- bootstrap script having run first.
GRANT CREATE ON DATABASE newsodaya TO newsodaya_cms, newsodaya_api;
