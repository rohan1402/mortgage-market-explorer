// Counts per year, loan purpose and county. Feeds the map, "What changed?" and "Denial patterns".
// Preapprovals (7, 8) are left out; applications = actions 1-5, decisions = 1-3.
import { query, handler } from '../lib/db.js';

export const SQL = `
SELECT a.year, a.loan_purpose, c.county_fips,
       count(*)                                        AS applications,
       count(*) FILTER (WHERE a.action_taken = 1)      AS loans,
       count(*) FILTER (WHERE a.action_taken = 3)      AS denied,
       count(*) FILTER (WHERE a.action_taken IN (1,2,3)) AS decisions
FROM mme.application a
JOIN mme.county c ON c.county_id = a.county_id
WHERE a.action_taken BETWEEN 1 AND 5
  AND a.loan_purpose IN (1, 2, 31, 32, 4)
GROUP BY a.year, a.loan_purpose, c.county_fips`;

export default handler(async () => {
  const rows = await query(SQL);
  return { rows: rows.map(r => [r.year, r.loan_purpose, r.county_fips, +r.applications, +r.loans, +r.denied, +r.decisions]),
           columns: ['year', 'purpose', 'county', 'applications', 'loans', 'denied', 'decisions'] };
});
