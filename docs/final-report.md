# Mortgage Market Explorer — Final Report

**Course:** Data Management for Advanced Data Science Applications, Fall 2026  
**Team:** Alex Goferman, Rohan Pant, Junemo Moon, Juhun Kim  
**Updated:** December 10, 2026
**Application:** [Mortgage Market Explorer](https://mortgage-market-explorer.vercel.app)  
**Code:** [GitHub repository](https://github.com/rohan1402/mortgage-market-explorer)  
**Project page source:** [final-page.md](final-page.md)

> **Evidence status:** The December 7 API query versions were measured at exactly 10,000, 100,000, and 1,856,124 application rows. Complete execution plans, repeated timings, source hashes, and reproduction instructions accompany the code. Historical PostgreSQL 16 results are identified separately from the new PostgreSQL 18.7 run. Basic deployed-screen checks were completed December 9 and county-input checks December 10. Canvas publication remains a separate submission task.

## 1. Value proposition

Mortgage Market Explorer helps homebuyers and housing researchers answer specific questions about New Jersey mortgage activity without assembling their own analysis from large public files. A homebuyer can enter an amount and see where loans of that size were made and which lenders originated them. A researcher can compare a county with its neighbors, follow lending changes over five years, and examine denial patterns by loan purpose.

The practical alternative is to work through the HMDA Data Browser or download records, decide which outcomes belong in each denominator, join lender and geography information, aggregate the data, and build comparisons in a spreadsheet or notebook. Our application packages those repeated steps into four investigations. Its value is the path from a question to an explained comparison, rather than exclusive access to the data. A researcher who needs arbitrary variables or a different population would still need the source files.

The shipped application provides:

| Investigation | What the user receives |
|---|---|
| A loan like mine | Up to five counties ranked by originated loans within an adjustable amount range, the matching share of each county's originations, and qualifying leading lenders in the top county. |
| Market vs. its neighbors | An interactive 3D county map and comparisons of denial rates, median loan amounts, and year-over-year origination changes with neighboring counties and the state. |
| What changed? | Application and origination trends from 2021 to 2025, top-three/bottom-three county lists over that interval, and a predecessor/successor lender comparison with a dated merger marker. |
| Denial patterns | County denial comparisons, statewide reported denial reasons, and differences between loan purposes. |

The December 8–9 release adds a rotating 3D map on the start page and raised top-five counties on A loan like mine. On Market vs. its neighbors, users can drag to rotate, scroll to zoom, click a county to fly in, switch years with the year buttons, and choose **Show all of New Jersey** to return to the statewide view. Height represents originations and color the selected metric. What changed? lists the three counties that dropped the most and the three that held up best, and marks the recorded merger date with a dashed line. The updated [user guide](https://github.com/rohan1402/mortgage-market-explorer/blob/main/docs/user-guide.md) includes 13 screenshots.

Year, loan purpose, and sample thresholds can be changed on the four investigation screens; the start page has Download and About data but no Filters control; the amount screen also supports a tolerance setting. Filter values are carried in the URL, and screen figures can be downloaded as CSV or JSON. In What changed?, the selected year highlights the charts while the endpoints remain 2021 and 2025.

We shipped a public read-only application. Homebuyer and researcher are entry paths, not access-control roles. Accounts, saved investigations, watchlists, and loan-pricing comparisons from earlier plans were not implemented. The numbers describe historical lending activity; they do not recommend a lender, predict approval, or establish why a county's outcomes differ. Findings are generated from templates and query results, not an LLM at runtime.

## 2. Working with the data

### Sources and volume

The primary source is the HMDA public Loan/Application Register for New Jersey, downloaded through the FFIEC/CFPB Data Browser API. Supporting inputs are the HMDA filers list for lender names, Census county adjacency data, and a small maintained lender-successor file with event sources. The final database covers 21 NJ counties and 2021–2025.

| Year | Source rows read | Application rows loaded |
|---|---:|---:|
| 2021 | 707,685 | 626,538 |
| 2022 | 414,459 | 363,145 |
| 2023 | 293,775 | 259,961 |
| 2024 | 323,940 | 288,161 |
| 2025 | 370,769 | 318,319 |
| **Total** | **2,110,628** | **1,856,124** |

These figures match both the previously deployed release metadata and a fresh local download/load on December 7. The five-year loader excluded 254,504 records: 240,702 purchased loans, 12,679 records without a usable NJ county, and 1,123 without a loan amount. The 2025 portion contributed 48,316, 3,924, and 210 respectively. These are measured exclusion counts, not estimates. See [the complete five-year load output](../analysis/benchmarks/2026-12-07/load-output.txt) and [source-file hashes](../analysis/benchmarks/2026-12-07/source-files.json).

### Why the source could not be loaded unchanged

The source contains more than completed loans. Purchased loans are loans acquired from another institution, not new applications, so we exclude action code 6 during loading. Preapprovals remain in the database but are excluded by the live application's application and denial queries. This distinction prevents the large stored row count from being confused with the denominator of a particular chart.

The loader stages CSV fields as text before conversion. It handles missing or nonnumeric values, validates county membership and lender identifier length, drops records without required loan amount or occupancy/lien information, and checks numeric ranges before populating narrow columns. Optional values that cannot be represented safely are stored as missing rather than causing an uncontrolled cast. DTI values include ranges as well as numbers, so they are mapped to explicit buckets. A malformed tract identifier can be left null without discarding an otherwise usable county-level record.

Denial reasons arrive in up to four columns. We unpivot valid reason codes into `application_denial_reason`, use an application/reason composite key, and remove duplicate pairs. Non-applicable and exempt reason codes are not counted as substantive reasons. Consequently, the reason-share denominator is denials with at least one reported reason, and percentages may exceed 100% when added together. The denial-rate denominator is different: originated, approved-not-accepted, and denied applications, with preapprovals excluded.

County adjacency introduces another boundary issue. The reference table can retain neighbors outside NJ, but the app compares only neighbors for which NJ application data is available. Lender identities can also change over time. A sourced successor mapping keeps a linked merger visible as a continuing group; it is a maintained mapping, not a comprehensive automatic merger-resolution service.

### Schema and storage decisions

The main table stores integer lender and county keys instead of repeating long identifiers, and small numeric category codes instead of labels. Reference tables retain the readable values. Foreign keys enforce lender, county, and code relationships, and the denial child table preserves its application relationship. The schema contains 18 tables, including the unused account-related tables from the earlier design. The application role cannot read those user tables. [Schema](../db/schema.sql) · [ER diagram](erd.md)

The initial four-year load occupied roughly 305 MB. Narrowing the representation reduced the documented application-row footprint from 129 to 94 bytes; combined with exclusion of purchased loans, the database fell to approximately 211.6 MB. Because both representation and record population changed, the total reduction is not a controlled estimate of normalization alone. The earlier five-year deployment was documented at approximately 254 MB. Our fresh PostgreSQL 18.7 local load measured approximately 253 MiB; storage figures depend on the database version and physical state.

The download script retries failed requests, writes temporary files before renaming completed downloads, and skips existing inputs. The loader rebuilds the schema and derived summaries and records import provenance. The retained four-year run took 64 seconds on the original machine. The new five-year ETL completed in 398 seconds on Ubuntu WSL2 with its database files on D: through drvfs, excluding installation and download time. These timings describe different workloads and storage environments. Reproducibility also depends on preserving source snapshots: a fixed download URL does not guarantee that its contents will never be revised. [Download and load documentation](../etl/README.md) · [Loader](../etl/load.sh)

## 3. Behavior at scale

### Dataset construction and measurement method

On December 7 we downloaded and loaded the complete five-year source, then built separate databases with **exactly 10,000, 100,000, and 1,856,124 applications** using the same schema. The small datasets are nested deterministic samples of cleaned records, selected by an MD5 ordering of application ID and a fixed seed across all years. They were inserted in original ID order. We retained the full reference tables, copied only matching denial-reason children, and rebuilt market summaries. This tests growth in fact-table volume while keeping reference coverage stable. It is a sampled population, not an assertion that rare categories have the same prevalence at every scale.

Integrity checks found the intended counts, no orphan denial rows, and summary totals equal to application counts. The samples contain 2,079 and 20,766 denial-reason rows respectively; the full database contains 388,051. The smaller sample is contained in the larger one. Release metadata intentionally describes the full source; actual sample composition is recorded separately in the benchmark output.

The server was PostgreSQL **18.7 on Ubuntu 26.04 under WSL2**, using an Intel Core i5-12400 (12 logical CPUs), approximately 7.6 GiB available to WSL, and D: storage through a metadata-enabled drvfs mount. Settings included 128 MiB shared buffers, 4 MiB work memory, and at most two workers per gather. No new analytical indexes were added. The Windows Node 22 client and server settings are recorded in the manifest.

After VACUUM ANALYZE, each of the nine SQL statements exported by the six API modules ran serially with one warm-up and **five measured executions**. We report median PostgreSQL Execution Time from EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON); it excludes planning, network transfer, and browser rendering. Complete JSON plans for all measured runs are retained. An additional text-format execution was captured for readability and excluded from the median.

The measured SQL was imported directly from the app modules at the time of the December 7 run. Eight statements remain unchanged in the December 10 checkout; the merger statement now also returns the effective date and adjusts its grouping/order for the chart marker. Its timings below refer to the preserved December 7 SQL, not to a new run of the revised statement. The complete original SQL is retained in the manifest. The 3D maps themselves reuse existing data rather than adding a query. Parameters are fixed at year 2025 and home purchase where applicable; the single-county lender case uses county ID 29 and $360,000–$440,000. This prevents a changing filter from being mistaken for a scale effect. [Runner](../app/scripts/benchmark-scale.js) · [Method and reproduction](../analysis/benchmarks/README.md) · [Environment and SQL manifest](../analysis/benchmarks/2026-12-07/manifest.json)

### Results: December 7 API query versions

Median execution time in milliseconds:

| Query / real page | 10,000 rows | 100,000 rows | 1,856,124 rows |
|---|---:|---:|---:|
| County statistics (map, changes, denials) | 3.527 | 32.627 | 357.896 |
| Amount distribution (loan screen, map) | 0.739 | 6.789 | 238.268 |
| Top lender per county (map) | 1.276 | 9.685 | 257.312 |
| Top lenders in one county/range (loan screen) | 0.566 | 17.448 | 241.576 |
| Denial-reason counts (denials) | 0.825 | 7.734 | 199.797 |
| Denials with a reported reason (denials) | 0.767 | 7.953 | 205.033 |
| Merged lender history (changes; December 7 SQL) | 1.161 | 6.959 | 189.227 |
| Release metadata (all screens) | 0.014 | 0.015 | 0.015 |
| County adjacency metadata (all screens) | 0.062 | 0.032 | 0.033 |

County statistics is slowest by median at every scale: **3.527 → 32.627 → 357.896 ms**. Its full-scale measured range was 324.321–391.106 ms. The roughly 186-fold increase in application count from the smallest to largest dataset resulted in roughly 101-fold growth in this query's median, with different parallel plans and cache behavior along the way. This is an observation from this environment, not a universal scaling law.

Metadata queries stay very small because their reference inputs are held constant. Analytical result cardinality also changes: the smallest sample contains 515 county-stat groups versus 525 at full size, and the amount query returns 377 versus 3,504 groups. Sparse samples naturally omit some combinations. Full timings, ranges, populations, and result counts are in [results.md](../analysis/benchmarks/2026-12-07/results.md) and [summary.json](../analysis/benchmarks/2026-12-07/summary.json).

### Captured plan for the slowest full-scale query

County statistics filters supported outcomes and purposes, joins application rows to the 21 counties, and computes four conditional counts grouped by year, purpose, and county. Its captured full-scale plan proceeds as follows:

1. A **parallel sequential scan** reads the application table. Two workers plus the leader participate. The measured median run reports approximately 617,726 qualifying rows per participant, or about 1.85 million total. The predicate keeps almost all of this cleaned population, which explains why a broad scan is reasonable.
2. A **hash join** maps the fact rows to the small county table. Each participant builds a small hash of 21 county records.
3. A **partial hash aggregate** reduces each participant's input to year/purpose/county groups. Each participant sorts its small set of groups; **Gather Merge** combines the ordered outputs.
4. A **Finalize GroupAggregate** produces 525 rows. The final group estimate was 630, about 20% above the actual result; the plan therefore is not perfectly estimated even though the output remains small.

The median run records **6,153 shared-buffer hits and 15,097 reads**, with zero temporary blocks written. The smaller scales had no shared-buffer reads in their median county-stat runs. The full application table is about 166 MiB, larger than the 128 MiB shared-buffer setting. Warm-up does not imply the entire full-scale working set remains in PostgreSQL's buffer pool. A buffer read can still be served by the operating-system cache; these counts do not prove physical disk reads, and I/O timing was not enabled.

The full plan shows in-memory partial aggregation/sorts rather than a temporary-file spill. At 10,000 rows the query uses a nonparallel sequential scan and hash aggregation; at 100,000 rows one parallel worker is launched, and at full scale two are launched. Worker startup and changes in plan shape help explain why individual query timings do not grow uniformly with row count.

The [complete JSON plans](../analysis/benchmarks/2026-12-07/mme-county-stats.json) contain the warm-up and all five measured runs, including the 357.896 ms median. The [complete text plan](../analysis/benchmarks/2026-12-07/mme-county-stats.txt) is the additional 354.023 ms execution; its node counts and timing must not be presented as the median run itself.

### Design decisions and historical experiments

An earlier PostgreSQL 16 experiment measured Q-03, an older change-detection query, against direct aggregation and a summary table. Its median of seven timed runs after warm-up was:

| Actual rows (older dataset) | Direct aggregation | Summary table |
|---|---:|---:|
| 9,867 | 2.6 ms | 1.4 ms |
| 98,512 | 17 ms | 5.2 ms |
| 1,537,805 | 97 ms | 21 ms |

An ordinary index on loan purpose, county, and year was not selected and left execution around 96 ms. A covering version including action taken enabled an index-only scan after vacuuming, reaching 57 ms with zero recorded heap fetches, but added about 33 MB and remained slower than the summary alternative. Neither experimental index was retained. These are historical design experiments, not before/after results from the new PostgreSQL 18.7 run. [Historical query log](query-log.md)

The schema retains market_summary, but the shipped APIs aggregate application records directly. The summary includes preapprovals in its application and denial counts, unlike the final screens. Reusing it unchanged would produce the wrong denominator. The shipped approach uses explicit filters, compact aggregate responses, and edge caching. A replacement summary must demonstrate result equivalence before a timing improvement is meaningful.

The amount endpoint returns a frequency distribution by county and reported amount, allowing the browser to calculate medians and tolerance-window counts without another amount query on each change. Lender rankings still require a county/range query. Caching reduces repeated work, not the cost of an uncached request: distinct ranges and concurrent misses can still multiply work.

The earlier December 5 laptop measurements (including 183 ms for county statistics) used PostgreSQL 16 and a different machine. Our 357.896 ms result is not evidence that a code change caused a regression. PostgreSQL version, filesystem, memory, and machine differences prevent that conclusion. Neither run measures simultaneous users, cold physical storage, or Vercel request latency. The new measurements satisfy the three-volume query experiment, but do not establish production capacity.

## 4. Engineering difficulties

**Fitting real records into a constrained database.** A direct representation of the public file exceeded the original hosting target before additional analytical indexes. The response was to change the representation and define the analytical population, not simply increase capacity. Narrow keys improved storage, but also made correct lookup joins and code handling essential. The retained load logs and schema explain those choices.

**An optimization that did not help.** The ordinary Q-03 index consumed additional storage without being chosen by the planner. The covering index improved that one query but was still an inferior tradeoff to the summary experiment. This taught us to compare plans and storage alongside timing and to avoid keeping an index just because it appeared plausible.

**Reconciling definitions across layers.** The summary-table denominator differed from the final UI's denominator. Separately, the first amount-ranking implementation checked total county originations against the sample threshold rather than matching-range originations. A county with many loans overall could therefore rank on fewer than 30 relevant loans. PR #12 changed eligibility to the relevant count. Executing the deployed data-adapter code against live data verified that, for 2025 home purchases near $3 million ±10%, minimum 23 includes Essex with 23 matches, while minimum 24 or 30 includes no county. The general lesson is that a plausible-looking chart is not evidence that its population is correct.

**Reproducing the system on Windows.** The first WSL setup attempt failed because checked-out shell scripts used Windows CRLF endings. We normalized them and added Git attributes to preserve LF. An isolated PostgreSQL data directory on D: also needed Unix permission support and a WSL-compatible cluster start path. The corrected setup completed a full load and then successfully skipped existing data on a repeat run. This exposed a portability issue that code inspection alone had missed.

**Turning a demo into a deployed system.** The final implementation uses six Node API routes, handwritten parameterized queries, a read-only database role, and a browser data adapter. Successful API responses and JavaScript syntax were checked, and filter calculations were exercised against live data. These checks do not replace browser interaction tests or regression coverage. A review exposed a real validation defect: malformed county text silently fell back to an unfiltered lender query. PR #18 fixed it by validating the county format before querying. December 10 checks against the deployed API confirmed HTTP 400 for `garbage` and the non-NJ code `36013`, HTTP 200 with county results for both `34013` and `013`, and statewide results when county is omitted. A syntactically accepted but nonexistent code such as `34999` returns an empty list; the validator checks format, not membership in the county table. This change affects request validation, not the benchmarked SQL.

## 5. Sustainability

### Hosting and cost

The course deployment uses Vercel and Supabase free plans. At current documented allowances, Supabase Free includes a 500 MB database and can pause after a week of insufficient activity; the approximately 254 MB application database fits today, but that does not account for future growth, staging space, or service overhead. Supabase Pro starts at $25 per month before additional usage. These are provider terms checked December 7, not a bill or a commitment to upgrade. [Supabase pricing](https://supabase.com/pricing) · [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)

Vercel Hobby is free for personal, non-commercial use and has usage limits. A continuing organizational or commercial service would need its hosting eligibility and budget reassessed, including compute, transfer, and database charges. The free course deployment is not evidence of zero operating cost at arbitrary traffic. [Vercel Hobby](https://vercel.com/docs/plans/hobby)

### Keeping the data current

There is no scheduled ingestion service. A maintainer must obtain and archive new or revised HMDA inputs, validate their format and counts, update the loader's year list and the frontend/API year limits, review lender-successor mappings, and rebuild the data. Existing downloads are skipped, so upstream revisions will not automatically replace an old local snapshot. Source checksums and explicit release versions would make this process auditable.

The current loader drops and recreates the `mme` schema. Running it directly against the serving database risks downtime and partial availability if a later load step fails. A sustainable release process would build in a separate database or staging environment, validate counts and key queries, reapply the reader grants, and switch the app only after validation. Cache invalidation must accompany a new release so old aggregates are not mixed with new metadata. The current cache policy includes a stale-while-revalidate window; merely finishing an import does not immediately refresh every response.

### Ownership and likely failure points

No post-semester maintainer is assigned. Continued operation needs a named owner with access to the repository, Vercel, Supabase, and recovery procedures, plus a backup owner. That role includes dependency updates, secret rotation, restore checks, data releases, and responding to outages. These are proposed responsibilities, not confirmed team commitments.

With little traffic, inactivity-related database pausing is a likely availability problem. With more data, storage and rebuild working space become constraints. With more users, uncached full scans, high numbers of distinct range URLs, and concurrent serverless connections can strain the shared database. The pool limit of two is per running application instance, not a global limit of two connections. Growth beyond NJ would require measurement before selecting new indexes, materialized summaries, larger infrastructure, or a different query design.

## 6. Given more time

Our first priority would be **correctness and workload coverage**, rather than a fifth investigation. With the three-scale benchmark and full plans now captured, add automated checks for denominators, matching-range thresholds, empty results, and invalid parameters, followed by concurrent-request and cold-start tests. Those tasks address whether the answers remain trustworthy as the system grows. Browser tests should cover shared filters, map selection, downloads, and mobile use. Hosted TLS certificate verification should also be tightened before treating this as a continuing service.

The next priority would be **safe data updates**: versioned source snapshots, a validated staging import, explicit cache invalidation, and a recoverable deployment procedure. A system that works for one frozen release is not yet a maintained data product.

After those foundations, a revised aggregate table with exactly the live screens' definitions would be worth benchmarking against raw aggregation. Its adoption should depend on measured latency, storage, and equality of results. Accounts and saved investigations would come later, and only if users need persistence beyond the existing filtered URLs and exports; they would introduce authentication, ownership checks, and additional maintenance without first fixing the present evidence gaps.

## Appendix A. Measurement evidence and reproduction

The December 7 measurements and their raw evidence are stored with the code:

- [Results and timing ranges](../analysis/benchmarks/2026-12-07/results.md) and [machine-readable summary](../analysis/benchmarks/2026-12-07/summary.json).
- [Full slowest-query text plan](../analysis/benchmarks/2026-12-07/mme-county-stats.txt) and [all measured JSON plans](../analysis/benchmarks/2026-12-07/mme-county-stats.json). The same pair of files exists for every query and scale.
- [Manifest](../analysis/benchmarks/2026-12-07/manifest.json): exact SQL, parameters, version, relevant settings, source releases and schema hash.
- [Source hashes](../analysis/benchmarks/2026-12-07/source-files.json), [load output](../analysis/benchmarks/2026-12-07/load-output.txt), [integrity checks](../analysis/benchmarks/2026-12-07/validation.json), and [successful setup rerun](../analysis/benchmarks/2026-12-07/setup-rerun.txt).
- [Reproduction instructions](../analysis/benchmarks/README.md) and [benchmark runner](../app/scripts/benchmark-scale.js).

The exact-size runner samples the fully cleaned dataset; it does not use the ETL's fractional SAMPLE setting. The older query-log wording SAMPLE=10000/100000 is not a valid instruction for the current fractional loader. Use the new runner for exact-sized databases. Keep benchmark credentials outside the repository. The runner accepts only the isolated local cluster and refuses to overwrite existing sample databases.

## Appendix B. Recreating and reviewing the codebase

The project uses real public records rather than a synthetic generator. Its data-generation equivalent is the download/transform/load pipeline: [download.sh](../etl/download.sh), [load.sh](../etl/load.sh), [seed_reference.sql](../etl/seed_reference.sql), and [lender_successor.csv](../etl/lender_successor.csv). The [root README](../README.md) documents `./setup.sh`; Windows setup uses WSL. The [application README](../app/README.md) documents Node startup and deployment. Node 20 or newer is required by the package manifest; database setup and app startup are separate stages.

The code separates schema, ETL, API queries, the shared database helper, and the browser application. The main browser page remains a large HTML/JavaScript file; the new 3D maps have separate map3d.js and start3d.js modules plus vendored Three.js/OrbitControls. Further modularization and automated tests remain maintenance improvements. The final project page links the live application, schema/ERD, and the existing user guide. The guide is now merged into main through PRs #11 and #15 at [docs/user-guide.md](user-guide.md), with 13 screenshots covering the new 3D maps and changes layout. Local WSL setup, a full real-data rebuild, and a repeat setup run were verified on December 7. On December 9, basic browser checks confirmed populated results on all four investigation screens and the loan-screen 3D rendering. All six deployed API endpoints responded successfully, and release metadata totaled 1,856,124 applications. These smoke checks are separate from the December 7 database benchmark; they do not establish coverage of every filter combination, downloads, mobile interactions, or concurrent users.
