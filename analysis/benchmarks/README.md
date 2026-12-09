# Reproducing the final scale measurements

The runner is `app/scripts/benchmark-scale.js`. It imports the exact SQL exported
by all six live API modules (nine statements, including both metadata queries).
It creates exact 10,000- and 100,000-application databases from the fully cleaned
source, with an identical schema, the full reference tables, matching denial
child rows, and rebuilt summaries. The smaller sample is nested in the larger
one: selection orders IDs by `md5(application_id || ':mme-scale-v1')`, then inserts
in application-ID order. The fixed snapshot and seed reproduce the same samples.

Reference tables and `data_release` preserve the source snapshot. Their recorded
release totals therefore describe the source, not the sampled fact population;
the benchmark summary records actual sample counts and year/purpose composition.
These benchmarks model growth of the fact data, not a reduction in reference data.

## Local isolation and prerequisites

Use `./setup.sh` to obtain the full source data and database. On Debian/Ubuntu,
the optional `PGDATA_DIR` and `PGPORT=55432` settings create an isolated
`mme-benchmark` cluster. A data directory on a Windows drive under WSL requires
Unix ownership support (a metadata-enabled drvfs mount or a Linux filesystem).
Do not point the loader at a production database: it rebuilds schema `mme`.

Install the locked Node dependencies with `npm ci --prefix app`. Provide a pg
connection JSON file outside the repository with `host`, `port`, `user`,
`password`, and `database`. The runner accepts only loopback port 55432 and source
database `mme`. The user must be able to create new benchmark databases. It
refuses to overwrite `mme_bench_10000` or `mme_bench_100000` if either exists.
Credentials are never included in the output.

Example in PowerShell, after local setup (replace the config path):

```powershell
$env:BENCH_CONFIG = 'D:/mme-benchmark-data/connection.json'
node app/scripts/benchmark-scale.js
```

`BENCH_OUTPUT` optionally changes the output directory. The source data is not
deleted or rewritten; `VACUUM ANALYZE` refreshes physical/statistical state.
Keep other database workloads idle while measuring. A failed or completed run
leaves its databases intact for inspection; rerunning requires a deliberately
prepared fresh local cluster or removal of only the disposable benchmark DBs.

## Measurement protocol and artifacts

For each scale the runner executes `VACUUM ANALYZE`, then each query serially:
one warm-up followed by five measured `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`
runs. The reported value is the median **Execution Time**, excluding planning,
network transfer, and page rendering. An additional text-plan run is captured
for readability and is not included in the median. No indexes are added.

- `manifest.json`: SQL and parameters, source release records, PostgreSQL
  settings/version, schema digest, client hardware, and timestamps.
- `summary.json`: actual counts, year/purpose populations, database sizes,
  all five timings, medians, ranges, and result row counts.
- `<database>-<query>.json`: complete warm-up and five measured execution plans.
- `<database>-<query>.txt`: full plan from the extra text-format run.
- Source-file digests and the full setup/load log accompany the final run.

Warm sequential measurements do not measure cold storage, simultaneous users,
Vercel caching, or worst-case latency. Record the server filesystem and hardware
alongside results; this local run is not a direct comparison with the older
PostgreSQL 16 laptop measurements.
