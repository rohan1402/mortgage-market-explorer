// Loans made per year by lenders that merged (lender_successor, D17), for one loan purpose.
import { query, handler, PURPOSE_CODES } from '../lib/db.js';

export const SQL = `
SELECT s.successor_lender_id AS group_id, n.name AS successor_name, o.name AS predecessor_name,
       to_char(s.effective_date, 'YYYY-MM-DD') AS merged_on, a.year, (a.lender_id = s.lender_id) AS is_predecessor, count(*) AS loans
FROM mme.lender_successor s
JOIN mme.lender o ON o.lender_id = s.lender_id
JOIN mme.lender n ON n.lender_id = s.successor_lender_id
JOIN mme.application a ON a.lender_id IN (s.lender_id, s.successor_lender_id)
WHERE a.loan_purpose = $1 AND a.action_taken = 1
GROUP BY 1, 2, 3, 4, 5, 6
ORDER BY 1, 5`;

export default handler(async (q) => {
  const purpose = PURPOSE_CODES[q.purpose];
  if (!purpose) return { error: 'purpose is required' };
  const rows = await query(SQL, [purpose]);
  return { rows: rows.map(r => ({ group: r.group_id, successor: r.successor_name, predecessor: r.predecessor_name, mergedOn: r.merged_on,
                                  year: r.year, isPredecessor: r.is_predecessor, loans: +r.loans })) };
});
