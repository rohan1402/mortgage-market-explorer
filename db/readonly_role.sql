-- Read-only login the web app uses (app/api). Run once on the hosted database, after etl/load.sh
-- or a restore, as the database owner:
--   psql "$ADMIN_URL" -v pw="'<password>'" -f db/readonly_role.sql
-- The app can only SELECT from schema mme; it cannot change data or the schema.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mme_reader') THEN
    CREATE ROLE mme_reader LOGIN;
  END IF;
END $$;
ALTER ROLE mme_reader PASSWORD :pw;
ALTER ROLE mme_reader SET statement_timeout = '10s';
GRANT USAGE ON SCHEMA mme TO mme_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA mme TO mme_reader;
-- user tables are empty and not used by the app (no sign-in, see docs/decisions.md)
REVOKE SELECT ON mme.app_user, mme.saved_investigation, mme.watchlist_item FROM mme_reader;
