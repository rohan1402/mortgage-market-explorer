# Mortgage Market Explorer — Final Project

**Course:** Data Management for Advanced Data Science Applications, Fall 2026  
**Team:** Alex Goferman, Rohan Pant, Junemo Moon, Juhun Kim  
**Updated:** December 10, 2026

<!-- Publishing notes for the team (omit from Canvas):
This is the final Canvas project page source, adapted from midterm-page.md.
Use Canvas's rich-text editor; do not assume it renders pasted Markdown.
The user guide and all 13 screenshots are now on main (PRs #11 and #15).
Links below point to that current guide and its refreshed 3D-map screenshots.
Upload docs/images/erd.png to Canvas and embed it in section 4. The screenshot
links in section 2 identify the existing guide images to upload/embed if desired.
The Final Report is docs/final-report.md. The HTML publishing kit converts
relative links to GitHub URLs; an optional field accepts a Canvas report URL.
The report now includes measured current-query timings at all three scales and
complete captured plans. Keep the evidence links when publishing.
Before publishing, verify the links and image permissions using student access.
This file has not been published to Canvas.
-->

## 1. Overview and access

Mortgage Market Explorer turns public mortgage records into four guided investigations of New Jersey lending. A homebuyer can explore where loans near a target amount are common and which lenders made them. A researcher can compare neighboring counties, examine changes over time, and investigate denial patterns. Each screen combines a question, a comparison, and a finding generated from query results.

| Resource | Link |
|---|---|
| Live application | [Open Mortgage Market Explorer](https://mortgage-market-explorer.vercel.app) |
| Codebase | [GitHub repository](https://github.com/rohan1402/mortgage-market-explorer) |
| User guide | [Screen-by-screen instructions and screenshots](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/user-guide.md) |
| Final report | [Read the written report](final-report.md) |
| Data setup and reproduction | [Repository setup instructions](https://github.com/rohan1402/mortgage-market-explorer/blob/main/README.md#setup) |
| Setup and deployment | [Application README](https://github.com/rohan1402/mortgage-market-explorer/blob/main/app/README.md) |

**No sample account is required.** The final application is public and read-only. Homebuyer and researcher entry points lead to the same available investigations; they are not permission roles. Findings use templates filled with query results, without an LLM generating claims at runtime.

Since the midterm, the project has moved from mockups to a deployed application, expanded from four years to five, and grown from 1,537,805 to **1,856,124 application records**. Accounts, saved investigations, and watchlists are outside the implemented final scope.

## 2. Implemented investigations

### A loan like mine

Choose a loan amount, year, purpose, and tolerance. The screen ranks up to five counties by the number of originated loans within that amount range and shows qualifying leading lenders in the top county. It also reports the matching loans as a share of that county's originations.

The top-five county results also appear as raised blocks on a 3D map, with height showing matching loan volume.

The default minimum sample is 30. Eligibility uses the number of loans **inside the selected amount range**, for both county and lender rankings. These counts describe lending activity, not which lender offers the best terms.

[View the homebuyer screen: $400,000 example](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/guide/03-loan-400k.png)

### Market vs. its neighbors

The map is now interactive and three-dimensional: drag to rotate, scroll to zoom, and click a county to fly to it or choose one from the list. Block height shows loans made; color shows the selected measure. Year buttons beneath the map switch years, and **Show all of New Jersey** returns to the statewide view. Compare its denial rate, median originated loan amount, or change in originations with neighboring counties and New Jersey as a whole. Neighbor comparisons pool the underlying counts or loan amounts; they do not average county rates or medians. Only New Jersey neighbors are included in the app's comparisons.

[View the county comparison screen](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/guide/05-map-essex-denials.png)

### What changed?

Four cards show application activity, originations, county changes, and a linked lender merger. The comparison spans **2021 to 2025**; the Year setting highlights a year in the charts rather than changing the comparison endpoints. The county card now lists the **three counties that dropped the most** and the **three that held up best**, subject to the minimum sample in both endpoint years. The merger chart includes a dashed date marker (for example, **Merged, May 2024**) using the recorded effective date, so a predecessor and successor can be followed together.

[View the changes screen: trends](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/guide/10-what-changed.png) · [County rankings and merger marker](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/guide/10b-what-changed-bottom.png)

### Denial patterns

Compare county denial rates for a selected loan purpose, see statewide reasons reported for denials, and compare statewide rates across five purposes. Reason labels can be displayed in plain language or reported terminology.

**Denial rate = denied / (originated + approved-not-accepted + denied).** Preapprovals are excluded. Reason percentages use denied applications with at least one reported reason as their denominator. Because an application can have multiple reasons, those percentages can total more than 100%.

[View the denial-patterns screen](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/guide/08-denials-home-purchase.png)

### Shared controls

The start page has a slowly rotating 3D NJ map behind the entry cards. Download and About data are available throughout; Filters appears on the four investigation screens, not on the start page. Filters support 2021–2025, five loan purposes, and an adjustable minimum sample size (1–10,000). The loan-amount screen also supports ±5%, ±10%, ±15%, and ±20% tolerance. Shared filter values are carried in the URL. CSV and JSON downloads export the current screen's figures and conditions; About data explains the source and denominator.

## 3. Data and loading

The dataset combines the HMDA public Loan/Application Register, HMDA lender names, Census county adjacency data, and a maintained lender-successor mapping. The scope is **New Jersey's 21 counties, 2021–2025**.

The following counts come from the deployed application's release metadata, checked December 7, 2026. All five releases show a load date of December 5, 2026.

| Year | Source rows read | Application rows loaded |
|---|---:|---:|
| 2021 | 707,685 | 626,538 |
| 2022 | 414,459 | 363,145 |
| 2023 | 293,775 | 259,961 |
| 2024 | 323,940 | 288,161 |
| 2025 | 370,769 | 318,319 |
| **Total** | **2,110,628** | **1,856,124** |

The loader stages raw fields, converts valid values, excludes purchased loans and records with unusable required fields, logs exclusion reasons, and rebuilds derived summaries. It also checks lender identifiers and numeric ranges before insertion. Stored application records include outcomes that individual screens later exclude; the database row count is therefore not the denominator of every chart.

The repository's `./setup.sh` handles database setup, download, and loading. `etl/load.sh` rebuilds the schema from empty, so it is a rebuild operation rather than an incremental update. Raw downloads are not committed to GitHub. Application startup and deployment are documented separately in the application README.

Sources and transformation details: [ETL documentation](https://github.com/rohan1402/mortgage-market-explorer/blob/main/etl/README.md), [download script](https://github.com/rohan1402/mortgage-market-explorer/blob/main/etl/download.sh), and [loader](https://github.com/rohan1402/mortgage-market-explorer/blob/main/etl/load.sh).

## 4. ER diagram and schema

[![Database ER diagram](images/erd.png)](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/images/erd.png)

The diagram covers the schema, including retained tables that the final app does not use. Full definitions and constraints are in [db/schema.sql](https://github.com/rohan1402/mortgage-market-explorer/blob/main/db/schema.sql); the diagram's source is in [docs/erd.md](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/erd.md).

| Table group | Purpose and relationships |
|---|---|
| `application` | Main fact table; integer lender and county foreign keys and compact category codes keep records narrow. |
| `application_denial_reason` | One row per application/reason pair, with a composite primary key and an application foreign key. |
| `lender`, `lender_successor` | Lender identifiers and names, plus predecessor/successor relationships. |
| `county`, `county_adjacency`, `census_tract` | Geography and neighbors; tract attributes are keyed by tract and year. |
| Code lookup tables | Labels for action, purpose, loan type, occupancy, denial reason, and DTI codes. |
| `data_release` | Import provenance and row counts, unique by year and state. |
| `market_summary` | Import-time aggregates retained for the measured summary-table design alternative. The live APIs currently query application records directly. |
| `app_user`, `saved_investigation`, `watchlist_item` | Retained from the earlier account design; unused by the final app and inaccessible to its database reader role. |

## 5. Architecture and access control

**Browser (HTML/JavaScript with Three.js 3D maps) → Vercel Node API → PostgreSQL on Supabase.**

Six API endpoints provide release metadata, county statistics, loan-amount distributions, lender rankings, denial reasons, and merger history. The server uses handwritten parameterized SQL through `pg`. The browser derives comparisons and template-based findings from the returned aggregates.

The API connects through an environment-provided `DATABASE_URL` using `mme_reader`. Its permissions allow reads of the analytical tables and explicitly exclude the unused user tables. Imports run separately under an administrative connection. Successful API responses request a one-day edge-cache lifetime, with stale-while-revalidate support.

Implementation: [API routes](https://github.com/rohan1402/mortgage-market-explorer/tree/main/app/api), [database helper](https://github.com/rohan1402/mortgage-market-explorer/blob/main/app/lib/db.js), and [reader permissions](https://github.com/rohan1402/mortgage-market-explorer/blob/main/db/readonly_role.sql).

## 6. Design alternatives and measured performance

The midterm experiments compared narrow records, precomputed summaries, and indexes. On the earlier 2021–2024 dataset, storage fell from roughly 305 MB to 211.6 MB after changing the representation and filtering purchased loans. The later five-year database is documented at approximately 254 MB; these figures describe different dataset versions.

For the historical Q-03 comparison, the median of seven measured runs after warm-up was:

| Application rows | Direct aggregation | Summary table |
|---|---:|---:|
| 9,867 (approximately 10,000) | 2.6 ms | 1.4 ms |
| 98,512 (approximately 100,000) | 17 ms | 5.2 ms |
| 1,537,805 | 97 ms | 21 ms |

A tested ordinary index was not selected by PostgreSQL for this broad query. A covering index reduced execution to 57 ms but added about 33 MB and remained slower than the summary-table alternative. Neither experimental index was retained.

**The live application uses a different query path.** The existing summary includes preapproval outcomes, while the live app's denial denominator excludes them. The live APIs therefore aggregate the application records directly and cache responses.

The December 7 version of the API SQL was measured using PostgreSQL 18.7 under Ubuntu WSL2, with the database on D:. Exact nested samples of 10,000 and 100,000 cleaned applications were compared with the complete 1,856,124-row dataset. Each query ran once for warm-up and five times for measurement after VACUUM ANALYZE. No analytical indexes were added.

Selected median execution times in milliseconds:

| Query | 10,000 rows | 100,000 rows | 1,856,124 rows |
|---|---:|---:|---:|
| County statistics | 3.527 | 32.627 | 357.896 |
| Loan-amount distribution | 0.739 | 6.789 | 238.268 |
| Top lenders in one county/range | 0.566 | 17.448 | 241.576 |
| Denial-reason counts | 0.825 | 7.734 | 199.797 |
| Merged lender history | 1.161 | 6.959 | 189.227 |

County statistics was slowest by median. Its full-scale plan uses a parallel sequential scan, a hash join to county, partial hash aggregation, and a final grouped aggregation. Two workers plus the leader reduce roughly 1.85 million qualifying records to 525 groups. Complete plans and all five runs are retained for all nine API statements as they existed on December 7, including the two metadata queries. The later 3D maps reuse the same aggregates. The merger query subsequently added the effective-date field for the chart marker; its table entry above is the earlier SQL measurement, not a remeasurement of that change.

These are database execution times, not page-load or hosted-service timings. The new PostgreSQL 18.7/WSL environment is different from the historical PostgreSQL 16 laptop experiments, so the numbers do not show a code regression. [All results and methodology](../analysis/benchmarks/2026-12-07/results.md) · [Full slowest-query plan](../analysis/benchmarks/2026-12-07/mme-county-stats.txt) · [Final Report](final-report.md).

## 7. Validation and limitations

December 7 checks confirmed successful responses from all six deployed API endpoints and a release-metadata total exceeding one million application records. JavaScript syntax checks passed. Year, purpose, and tolerance calculations were exercised against the deployed APIs.

A review found that amount-based county rankings had applied the minimum sample to all county originations. [PR #12](https://github.com/rohan1402/mortgage-market-explorer/pull/12) corrected eligibility to use matching-range originations. Executing the deployed page's data-adapter code against live data verified the boundary: for 2025 home purchases near $3 million (±10%), minimum 23 includes Essex with 23 matches; minimum 24 and minimum 30 return no eligible counties.

A fresh five-year ETL rebuild completed in 398 seconds, excluding download and installation, and reproduced the deployed application count. The benchmark databases have exact target counts, no orphan denial-reason records, and matching summary totals. A repeat setup run also passed. These checks do not constitute a complete browser interaction or concurrent-load test. On December 9, basic browser checks confirmed populated results on all four investigation screens, including the loan-screen 3D map, and all six deployed API endpoints responded successfully. Automated regression tests, exhaustive browser coverage and concurrent-load testing remain future work.

[PR #18](https://github.com/rohan1402/mortgage-market-explorer/pull/18) fixed the malformed-county fallback. December 10 checks against the deployed top-lenders endpoint confirmed HTTP 400 for `garbage` and non-NJ code `36013`; both `34013` and `013` return the selected county, while omitting county returns statewide results. A format-valid but nonexistent code such as `34999` returns an empty list. Request validation changed; the query SQL did not.

The data describes reported historical activity, not current mortgage offers or individual approval probabilities. Public loan amounts are reported as $10,000 band midpoints. County comparisons do not control for borrower characteristics and should not be interpreted as causal explanations of denial differences. The final app provides no accounts, saved investigations, watchlists, or loan-pricing comparison feature.

## 8. Final report

The [Final Report](final-report.md) covers the implemented value proposition, data cleaning and schema decisions, behavior at scale, engineering difficulties, sustainability, and prioritized next steps. It includes the new three-scale measurements and full execution-plan evidence, while distinguishing them from historical design experiments.

The data pipeline uses public records rather than generated synthetic data. The [download and transformation scripts](https://github.com/rohan1402/mortgage-market-explorer/tree/main/etl) and [setup instructions](https://github.com/rohan1402/mortgage-market-explorer/blob/main/README.md#setup) accompany the codebase so the dataset can be recreated.
