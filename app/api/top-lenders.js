// Who made the most loans. Mergers (lender_successor, D17) roll up to the successor's name.
//  - with county (+ optional amount range): top 10 lenders in that county
//  - without county: the single top lender in every county
import { query, handler, PURPOSE_CODES, intParam } from '../lib/db.js';

const GROUPED = `
WITH made AS (
  SELECT a.county_id, coalesce(s.successor_lender_id, a.lender_id) AS group_id
  FROM mme.application a
  LEFT JOIN mme.lender_successor s ON s.lender_id = a.lender_id
  WHERE a.year = $1 AND a.loan_purpose = $2 AND a.action_taken = 1
    AND ($3::smallint IS NULL OR a.county_id = $3)
    AND a.loan_amount BETWEEN $4 AND $5
)
SELECT c.county_fips, l.name, count(*) AS n
FROM made m
JOIN mme.lender l ON l.lender_id = m.group_id
JOIN mme.county c ON c.county_id = m.county_id
GROUP BY c.county_fips, l.lender_id, l.name`;

export const SQL_ONE_COUNTY = GROUPED + `
ORDER BY n DESC, l.name
LIMIT 10`;

export const SQL_EACH_COUNTY = `
SELECT DISTINCT ON (county_fips) county_fips, name, n
FROM (` + GROUPED + `) g
ORDER BY county_fips, n DESC, name`;

export default handler(async (q) => {
  const year = intParam(q.year, { min: 2021, max: 2025 });
  const purpose = PURPOSE_CODES[q.purpose];
  if (!year || !purpose) return { error: 'year and purpose are required' };
  // county is a NJ FIPS code: "34013" or just "013". Anything else is an error,
  // so a typo never falls back to the statewide list. A well-formed code with no
  // data (e.g. 34999) gives an empty list.
  let county = null;
  if (q.county !== undefined && q.county !== '') {
    const m = /^(?:34)?(\d{3})$/.exec(String(q.county));
    county = m ? intParam(m[1], { min: 1, max: 999 }) : null;
    if (county === null) return { error: 'county must be a NJ county FIPS code, like 34013' };
  }
  const lo = q.lo ? intParam(q.lo, { min: 0, max: 2e9 }) : 0;
  const hi = q.hi ? intParam(q.hi, { min: 0, max: 2e9 }) : 2e9;
  if (lo === null || hi === null) return { error: 'bad amount range' };
  const rows = await query(county ? SQL_ONE_COUNTY : SQL_EACH_COUNTY, [year, purpose, county, lo, hi]);
  return { rows: rows.map(r => [r.county_fips, r.name || 'Unnamed lender', +r.n]) };
});
