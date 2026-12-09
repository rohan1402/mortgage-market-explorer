# Query Log — Behavior at Scale

> The biggest written section of the final. Log **queries the app actually runs**, not invented ones.
> For each: the SQL, which screen runs it, and `EXPLAIN (ANALYZE, BUFFERS)` output at 10k, 100k and 1M+ rows, before and after each change.
> "We added an index and it got faster" with no plan and no timing earns close to nothing.

## How to measure
```sql
-- Warm the cache once, then run 3 times and record the median execution time
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) <query>;

-- Sizes
SELECT relname, pg_size_pretty(pg_relation_size(relid)) AS table,
       pg_size_pretty(pg_indexes_size(relid)) AS indexes
FROM pg_catalog.pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC;
```
Data subsets: load 10k / 100k / full using the same loader with a row limit, so every query is tested at all three sizes.

## Template

### Q-NN — Short name
- **Screen:** Investigation N, step M
- **SQL:**
```sql
```
- **Results:**

| Rows in `application` | Change | Plan (scan type) | Time (ms) |
|---|---|---|---|
| 10k | baseline | | |
| 100k | baseline | | |
| 1M+ | baseline | | |
| 1M+ | + index on (…) | | |

- **What we learned:**

---

## Queries
<!-- Expected heavy hitters (from docs/investigations.md):
  - Inv 1: loan-amount band share by county vs. state (range filter + group by)
  - Inv 1: lender medians of rate / costs for similar loans (percentile_cont)
  - Inv 2: county vs. neighbors across many measures (adjacency join, conditional aggregation)
  - Inv 4: denial reason shares (denial table join vs. four columns)
  - Inv 3: year-over-year changes with LAG() — summary table vs. raw aggregation
  - Stretch: lender vs. peer share in majority-minority tracts
-->

### Q-03 — What changed? Counties whose year-over-year change is unusual
- **Screen:** Investigation 3, step 1 (the ranked list of counties). Also the D9 design-alternative evidence: the same question from `market_summary` (A) and straight from `application` (B).
- **What "unusual" means:** for each county and year, the percent change in home-purchase originations from the previous year (`LAG()`). A county is flagged when that change is more than 2 standard deviations from the average county's change in the same year. Counties with fewer than 30 originations in the previous year are skipped (minimum-volume rule), because small counties swing a lot by chance.
- **Checked:** both variants run against `db/schema.sql` + `etl/seed_reference.sql` and return identical rows (Juhun, 10/17, synthetic rows). On the real full load (10/18) they also return identical rows: Salem 2022 (z = 2.89), Salem 2023 (2.07) and Cumberland 2022 (2.04).
- **SQL (A, from `market_summary`):**
```sql
WITH yearly AS (
    SELECT county_id, year, SUM(originations) AS originations
    FROM mme.market_summary
    WHERE loan_purpose = 1                                   -- home purchase (D19)
    GROUP BY county_id, year
), change AS (
    SELECT county_id, year, originations,
           LAG(originations) OVER (PARTITION BY county_id ORDER BY year) AS prev
    FROM yearly
), pct AS (
    SELECT county_id, year, prev, originations,
           100.0 * (originations - prev) / prev AS pct_change
    FROM change
    WHERE prev >= 30                                         -- minimum-volume rule
), scored AS (
    SELECT p.*,
           (pct_change - AVG(pct_change) OVER (PARTITION BY year))
             / NULLIF(STDDEV_SAMP(pct_change) OVER (PARTITION BY year), 0) AS z
    FROM pct p
)
SELECT c.name AS county, s.year, s.prev, s.originations,
       ROUND(s.pct_change, 1) AS pct_change, ROUND(s.z, 2) AS z
FROM scored s
JOIN mme.county c USING (county_id)
WHERE ABS(s.z) >= 2
ORDER BY ABS(s.z) DESC, s.year;
```
- **SQL (B, from `application`):** identical except the first CTE:
```sql
WITH yearly AS (
    SELECT county_id, year, COUNT(*) FILTER (WHERE action_taken = 1) AS originations
    FROM mme.application
    WHERE loan_purpose = 1
    GROUP BY county_id, year
), ...
```
- **Results:**

| Rows in `application` | Variant | Plan (scan type) | Time (ms) |
|---|---|---|---|
| 10k (9,867) | B, live | Seq Scan on `application` | 2.6 |
| 10k (9,867) | A, summary | Seq Scan on `market_summary` | 1.4 |
| 100k (98,512) | B, live | Seq Scan on `application` | 17 |
| 100k (98,512) | A, summary | Seq Scan on `market_summary` | 5.2 |
| 1.54M (1,537,805) | B, live | Parallel Seq Scan on `application` | 97 |
| 1.54M (1,537,805) | A, summary | Seq Scan on `market_summary` | 21 |
| 1.54M (1,537,805) | B + index on (`loan_purpose`, `county_id`, `year`) | Parallel Seq Scan; the index is not used | 96 |
| 1.54M (1,537,805) | B + covering index on (`loan_purpose`, `county_id`, `year`) INCLUDE (`action_taken`) | Parallel Index Only Scan, Heap Fetches 0 (after VACUUM) | 57 |

- **How it was timed (10/18):** PostgreSQL 16, each load built with `etl/load.sh` (approximately 10k and 100k sampled loads, then full; the current loader takes fractions, not row counts). Each time is the median "Execution Time" of 7 `EXPLAIN ANALYZE` runs after one warm-up run. The two index rows were timed with the index created, then dropped again; neither index is in `db/schema.sql`.
- **What we learned:**
  - The summary table (A) is faster at every size, and the gap grows with the data: about 2x at 10k, 3x at 100k and 4.5x at 1.54M rows. This is the evidence for D9 (`decisions.md`).
  - The plain index is not used. Home purchases (`loan_purpose = 1`) are 38% of all rows, so Postgres reads the whole table anyway (96 ms, same as no index).
  - The covering index is used (index-only scan, 57 ms), but it adds 33 MB and is still slower than reading `market_summary` (21 ms). We did not add it. Logged under "Things that didn't work" in `decisions.md`.
- **Next step for the screen:** clicking a flagged county runs the same shape grouped by `lender_id` (joined through `lender_successor`, D17) and by `loan_purpose`, to show what moved.

---

## Queries the live app runs (12/5)
Each one is a file in `app/api/` (the SQL is the exported `SQL…` constant). Timings: full load, 1,856,124 rows in `application` (NJ 2021–2025), local Postgres 16 on a laptop, median of 3 warm runs from `node app/scripts/explain.js`. No secondary index on `application`: each query reads the table once with a parallel sequential scan, and every answer is cached for a day at Vercel's edge, so the database sees each distinct URL about once a day. A filter like `year = 2025 AND loan_purpose = 1` matches 6.6% of rows; an index on (year, loan_purpose) could help here, but with edge caching each query runs about once a day, so we have not added one without a measured need.

| ID | File | Screen | Plan | Time (ms) |
|---|---|---|---|---|
| Q-10 | `county-stats.js` | map, What changed?, Denial patterns | Parallel Seq Scan → Hash Join county → HashAggregate (525 groups) | 183 |
| Q-11 | `amounts.js` | A loan like mine, map (typical loan) | Parallel Seq Scan (filter year, purpose, action) → HashAggregate | 51 |
| Q-12a | `top-lenders.js` (each county) | map | Seq Scan → Hash Left Join lender_successor → HashAggregate → Sort → Unique (DISTINCT ON) | 69 |
| Q-12b | `top-lenders.js` (one county, amount range) | A loan like mine | Seq Scan → GroupAggregate → top-N heapsort, LIMIT 10 | 47 |
| Q-13a | `denial-reasons.js` | Denial patterns | Parallel Hash Join application_denial_reason → GroupAggregate | 83 |
| Q-13b | `denial-reasons.js` (denials that gave a reason) | Denial patterns | Parallel Hash Semi Join (EXISTS) → GroupAggregate | 63 |
| Q-14 | `merger.js` | What changed? | Seq Scan application, join filter on the two merged lender_ids → GroupAggregate | 139 |

### Q-10 — Counts per year, purpose and county
```sql
SELECT a.year, a.loan_purpose, c.county_fips,
       count(*)                                          AS applications,
       count(*) FILTER (WHERE a.action_taken = 1)        AS loans,
       count(*) FILTER (WHERE a.action_taken = 3)        AS denied,
       count(*) FILTER (WHERE a.action_taken IN (1,2,3)) AS decisions
FROM mme.application a
JOIN mme.county c ON c.county_id = a.county_id
WHERE a.action_taken BETWEEN 1 AND 5
  AND a.loan_purpose IN (1, 2, 31, 32, 4)
GROUP BY a.year, a.loan_purpose, c.county_fips;
```
- **Why not `market_summary`:** it counts preapproval denials (action 7) as denials and preapprovals as applications. The app's denial rate leaves preapprovals out, so it reads `application` directly. One call returns all 525 groups, and the page works out every county, neighbor and statewide rate from it.

### Q-11 — Loans made per county and amount
```sql
SELECT c.county_fips, a.loan_amount, count(*) AS n
FROM mme.application a
JOIN mme.county c ON c.county_id = a.county_id
WHERE a.year = $1 AND a.loan_purpose = $2 AND a.action_taken = 1
GROUP BY c.county_fips, a.loan_amount;
```
- The public file reports loan amounts as $10k band midpoints, so 2025 home purchase loans come back as 3,504 rows. From those the page computes exact medians (county, neighbors pooled, all NJ) and "loans within ±10% of $X" for any amount, without another query.

### Q-12 — Top lenders (mergers roll up to the successor, D17)
```sql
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
GROUP BY c.county_fips, l.lender_id, l.name
ORDER BY n DESC, l.name
LIMIT 10;
-- Q-12a wraps the same CTE in SELECT DISTINCT ON (county_fips) … ORDER BY county_fips, n DESC, name
```

### Q-13 — Denial reasons per purpose
```sql
SELECT a.loan_purpose, r.reason, count(*) AS n
FROM mme.application a
JOIN mme.application_denial_reason r ON r.application_id = a.application_id
WHERE a.year = $1 AND a.action_taken = 3 AND a.loan_purpose IN (1, 2, 31, 32, 4)
GROUP BY a.loan_purpose, r.reason;

-- denominator: denials that gave at least one reason
SELECT a.loan_purpose, count(*) AS n
FROM mme.application a
WHERE a.year = $1 AND a.action_taken = 3 AND a.loan_purpose IN (1, 2, 31, 32, 4)
  AND EXISTS (SELECT 1 FROM mme.application_denial_reason r WHERE r.application_id = a.application_id)
GROUP BY a.loan_purpose;
```

### Q-14 — Loans made by merged lenders, per year
```sql
SELECT s.successor_lender_id AS group_id, n.name AS successor_name, o.name AS predecessor_name,
       to_char(s.effective_date, 'YYYY-MM-DD') AS merged_on, a.year,
       (a.lender_id = s.lender_id) AS is_predecessor, count(*) AS loans
FROM mme.lender_successor s
JOIN mme.lender o ON o.lender_id = s.lender_id
JOIN mme.lender n ON n.lender_id = s.successor_lender_id
JOIN mme.application a ON a.lender_id IN (s.lender_id, s.successor_lender_id)
WHERE a.loan_purpose = $1 AND a.action_taken = 1
GROUP BY 1, 2, 3, 4, 5, 6
ORDER BY 1, 5;
```
- The merger query (139 ms; county-stats was slower at 183 ms in this run): the `IN (…)` join condition is checked against every home purchase row. An index on `application (lender_id)` would turn it into two index lookups, but it would cost about 40 MB for a screen that is cached for a day, so we left it out.
- 12/8: added `merged_on` (the merger date from `lender_successor`, one value per group) so the chart can mark when the merger happened. It adds one more grouping column on 2 to 3 rows per year; the plan is the same.

- **On Supabase (free tier), first call from Vercel:** 0.4–5 s per endpoint before caching; later calls are served from Vercel's edge cache in 0.2–0.4 s (checked 12/5).


## Current API queries at exact scales (12/7)

The shipped SQL was measured on PostgreSQL 18.7 / Ubuntu WSL2, D: drvfs storage, after a fresh five-year load. Exact nested cleaned-record samples contain 10,000 and 100,000 applications; the full database contains 1,856,124. No analytical index was added. All nine statements from the six API endpoints were run serially after VACUUM ANALYZE, with one warm-up and five measured runs; medians exclude planning and network time.

[Complete results](../analysis/benchmarks/2026-12-07/results.md) · [Reproduction instructions](../analysis/benchmarks/README.md) · [SQL, parameters and settings](../analysis/benchmarks/2026-12-07/manifest.json) · [Slowest full-scale plan](../analysis/benchmarks/2026-12-07/mme-county-stats.txt).

| Statement | 10,000 | 100,000 | 1,856,124 |
|---|---:|---:|---:|
| county-stats | 3.527 ms | 32.627 ms | 357.896 ms |
| amounts | 0.739 ms | 6.789 ms | 238.268 ms |
| top-lenders-each-county | 1.276 ms | 9.685 ms | 257.312 ms |
| top-lenders-one-county | 0.566 ms | 17.448 ms | 241.576 ms |
| denial-reasons | 0.825 ms | 7.734 ms | 199.797 ms |
| denial-reasons-with-reason | 0.767 ms | 7.953 ms | 205.033 ms |
| merger | 1.161 ms | 6.959 ms | 189.227 ms |
| meta-releases | 0.014 ms | 0.015 ms | 0.015 ms |
| meta-neighbors | 0.062 ms | 0.032 ms | 0.033 ms |

County-stats is the slowest by median. The median full-scale plan records two workers, 525 output groups, 6,153 shared hits, 15,097 shared reads, and no temporary blocks written. Parallel scanning, partial aggregation and finalization replace the small-scale serial aggregate. Shared-buffer reads may hit the OS cache; they are not proof of physical disk reads. Historical PostgreSQL 16 results above remain separate experiments, not a baseline for attributing this machine's slower times to a code change.


### Version note (12/9)

The December 7 raw benchmark artifacts preserve the SQL tested then. The merger API now also returns `merged_on` from `effective_date`, with adjusted GROUP BY/ORDER BY positions for the marker. Its December 7 timing is not a remeasurement of this revision. The other eight statement hashes match; 3D maps reuse the existing aggregates.
