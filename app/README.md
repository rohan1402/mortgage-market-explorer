# app/

The web app: one page (`public/index.html`) with the five screens, and a small read-only API (`api/`) that runs our hand-written SQL against Postgres.

- **Stack:** plain HTML/JS front end (from the design demo in `demo/`), Node serverless functions on Vercel, PostgreSQL on Supabase. No sign-in: the data is public and read-only.
- **Database access:** the API connects as `mme_reader`, a role that can only `SELECT` (`db/readonly_role.sql`). Every query uses `$1` parameters. Each query is in `docs/query-log.md`.
- **Caching:** the data only changes when `etl/load.sh` runs, so API answers are cached at Vercel's edge for a day.
- **Minimum volume:** the API returns counts; the page applies the minimum-sample rule (default 30) before ranking or comparing anything.

| File | Screen | What it returns |
|---|---|---|
| `api/county-stats.js` | map, What changed?, Denial patterns | applications, loans, denials per year × purpose × county |
| `api/amounts.js` | A loan like mine, map (typical loan) | loans made per county × loan amount |
| `api/top-lenders.js` | A loan like mine, map | top lenders (mergers roll up to the successor) |
| `api/denial-reasons.js` | Denial patterns | denials per purpose × reason |
| `api/merger.js` | What changed? | loans per year for merged lenders |
| `api/meta.js` | all | data releases, county neighbors |

## Run it locally
```bash
cd app && npm install
DATABASE_URL=postgresql://localhost:5432/mme npm run dev     # http://localhost:3000
```
`DATABASE_URL=postgresql://localhost:5432/mme node scripts/explain.js` prints `EXPLAIN (ANALYZE, BUFFERS)` for every API query.

## Deploy
Vercel project with **Root Directory = `app`** and one environment variable, `DATABASE_URL` (the `mme_reader` connection string from Supabase's pooler). Pushing to `main` redeploys.
