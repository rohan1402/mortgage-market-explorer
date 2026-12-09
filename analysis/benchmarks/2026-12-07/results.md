# Scale benchmark results — December 7, 2026

Measured from the live API SQL on a local PostgreSQL 18.7 server under Ubuntu 26.04 WSL2. These results are not Vercel/Supabase latency measurements.

## Method

- Server: Intel Core i5-12400, 12 logical CPUs, about 7.6 GiB assigned to WSL; Windows client has about 16 GiB.
- Storage: D: through metadata-enabled WSL drvfs. PostgreSQL shared_buffers 128 MiB, work_mem 4 MiB, up to 2 workers per gather; defaults retained.
- Exact nested samples: 10,000 and 100,000 cleaned applications selected by a fixed MD5 ordering; full source is 1,856,124 rows. Reference data is retained and denial children are restricted to matching applications.
- VACUUM ANALYZE before measurements. One warm-up and five measured runs per statement, executed serially. Median PostgreSQL Execution Time excludes planning and network. Additional text-plan executions are not included in medians.
- No new analytical indexes were added. All raw plans, SQL, parameters, settings, input hashes and run ranges are retained.

## Execution time (milliseconds)

| Query | 10,000 | 100,000 | 1,856,124 | Full-scale min–max |
|---|---:|---:|---:|---:|
| county-stats | 3.527 | 32.627 | 357.896 | 324.321–391.106 |
| amounts | 0.739 | 6.789 | 238.268 | 235.438–258.463 |
| top-lenders-each-county | 1.276 | 9.685 | 257.312 | 235.455–267.774 |
| top-lenders-one-county | 0.566 | 17.448 | 241.576 | 220.261–337.898 |
| denial-reasons | 0.825 | 7.734 | 199.797 | 182.544–253.472 |
| denial-reasons-with-reason | 0.767 | 7.953 | 205.033 | 197.891–215.915 |
| merger | 1.161 | 6.959 | 189.227 | 172.617–216.565 |
| meta-releases | 0.014 | 0.015 | 0.015 | 0.010–0.020 |
| meta-neighbors | 0.062 | 0.032 | 0.033 | 0.032–0.038 |

The slowest statement by median is **county-stats (357.896 ms)**. [Full text plan](mme-county-stats.txt) · [All five measured JSON plans](mme-county-stats.json).

## Integrity and reproduction

All three databases have exact intended application counts, zero orphan denial-reason rows, and summary application totals equal to fact counts. The 10,000-row sample is contained in the 100,000-row sample. See [validation.json](validation.json). Full-scale query result sizes include 525 county-stat groups and 3,504 county/amount groups.

The full ETL took 398 seconds on this environment, excluding package installation and downloads. The database measured approximately 253 MiB; fresh source counts match the previously deployed snapshot. See [load-output.txt](load-output.txt), [successful setup rerun](setup-rerun.txt), [source hashes](source-files.json), [server environment](server-environment.txt), [manifest](manifest.json), and [machine-readable summary](summary.json).

[Reproduction instructions](../README.md). These are warm single-query measurements, not concurrent-load or cold-storage tests. Shared-buffer reads can be served by the operating-system cache and do not prove physical disk I/O. The smaller samples contain fewer observed result groups; missing rare combinations are expected. Historical PostgreSQL 16 laptop timings are a separate experiment.
