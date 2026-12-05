// Why lenders said no: denied applications per loan purpose and reason, for one year.
// A denial can list up to four reasons (application_denial_reason).
import { query, handler, intParam } from '../lib/db.js';

export const SQL = `
SELECT a.loan_purpose, r.reason, count(*) AS n
FROM mme.application a
JOIN mme.application_denial_reason r ON r.application_id = a.application_id
WHERE a.year = $1 AND a.action_taken = 3 AND a.loan_purpose IN (1, 2, 31, 32, 4)
GROUP BY a.loan_purpose, r.reason`;

export const SQL_WITH_REASON = `
SELECT a.loan_purpose, count(*) AS n
FROM mme.application a
WHERE a.year = $1 AND a.action_taken = 3 AND a.loan_purpose IN (1, 2, 31, 32, 4)
  AND EXISTS (SELECT 1 FROM mme.application_denial_reason r WHERE r.application_id = a.application_id)
GROUP BY a.loan_purpose`;

export default handler(async (q) => {
  const year = intParam(q.year, { min: 2021, max: 2025 });
  if (!year) return { error: 'year is required' };
  const [reasons, totals] = await Promise.all([query(SQL, [year]), query(SQL_WITH_REASON, [year])]);
  return { reasons: reasons.map(r => [r.loan_purpose, r.reason, +r.n]),
           withReason: Object.fromEntries(totals.map(r => [r.loan_purpose, +r.n])) };
});
