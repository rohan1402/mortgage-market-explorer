// Loans made (originated) per county and loan amount, for one year and purpose.
// The public HMDA file rounds amounts to $10k band midpoints, so this stays small
// and the browser can work out medians and "loans near $X" from it.
import { query, handler, PURPOSE_CODES, intParam } from '../lib/db.js';

export const SQL = `
SELECT c.county_fips, a.loan_amount, count(*) AS n
FROM mme.application a
JOIN mme.county c ON c.county_id = a.county_id
WHERE a.year = $1 AND a.loan_purpose = $2 AND a.action_taken = 1
GROUP BY c.county_fips, a.loan_amount`;

export default handler(async (q) => {
  const year = intParam(q.year, { min: 2021, max: 2025 });
  const purpose = PURPOSE_CODES[q.purpose];
  if (!year || !purpose) return { error: 'year and purpose are required' };
  const rows = await query(SQL, [year, purpose]);
  return { rows: rows.map(r => [r.county_fips, r.loan_amount, +r.n]) };
});
