// Shared database helper for the API routes.
// Connects with a read-only role (mme_reader) through DATABASE_URL.
// Every query is hand-written SQL with $1.. parameters (see docs/query-log.md).
import pg from 'pg';

let pool;
function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 2,
      idleTimeoutMillis: 10000,
      ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export async function query(text, params = []) {
  const { rows } = await getPool().query(text, params);
  return rows;
}

// HMDA loan_purpose codes used by the app
export const PURPOSE_CODES = { purchase: 1, improvement: 2, refinance: 31, 'cash-out refinance': 32, other: 4 };
export const YEARS = [2021, 2022, 2023, 2024, 2025];

export function intParam(v, { min, max }) {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// The data only changes when etl/load.sh runs, so responses are cached at Vercel's edge.
export function send(res, status, body) {
  res.setHeader('Content-Type', 'application/json');
  if (status === 200) res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(status).send(JSON.stringify(body));
}

export function handler(fn) {
  return async (req, res) => {
    if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
    try {
      const out = await fn(req.query || {});
      if (out && out.error) return send(res, 400, out);
      send(res, 200, out);
    } catch (e) {
      console.error(e);
      send(res, 500, { error: 'Database error' });
    }
  };
}
