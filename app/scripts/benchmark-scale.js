// Reproduce page-query benchmarks against a local, disposable PostgreSQL cluster.
// BENCH_CONFIG=/absolute/path/connection.json node scripts/benchmark-scale.js
// Config is a pg connection object (never committed). Source database must be mme
// on loopback port 55432. This script creates NEW mme_bench_10000/100000 databases;
// it refuses to overwrite existing databases and never rebuilds the source.
import pg from 'pg';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as stats from '../api/county-stats.js';
import * as amounts from '../api/amounts.js';
import * as tops from '../api/top-lenders.js';
import * as reasons from '../api/denial-reasons.js';
import * as merger from '../api/merger.js';
import * as meta from '../api/meta.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const config = JSON.parse(await fs.readFile(process.env.BENCH_CONFIG, 'utf8'));
if (!['127.0.0.1', 'localhost'].includes(config.host) || Number(config.port) !== 55432 || config.database !== 'mme') {
  throw new Error('Only the isolated loopback:55432/mme benchmark source is allowed');
}
const output = path.resolve(process.env.BENCH_OUTPUT || path.join(root, 'analysis/benchmarks/2026-12-07'));
await fs.mkdir(output, { recursive: true });
const connect = async database => { const c = new pg.Client({ ...config, database }); await c.connect(); return c; };
const save = async (name, value) => fs.writeFile(path.join(output, name), JSON.stringify(value, null, 2) + '\n');
const source = await connect('mme');
const cases = [
  ['county-stats', stats.SQL, []],
  ['amounts', amounts.SQL, [2025, 1]],
  ['top-lenders-each-county', tops.SQL_EACH_COUNTY, [2025, 1, null, 0, 2e9]],
  ['top-lenders-one-county', tops.SQL_ONE_COUNTY, [2025, 1, 29, 360000, 440000]],
  ['denial-reasons', reasons.SQL, [2025]],
  ['denial-reasons-with-reason', reasons.SQL_WITH_REASON, [2025]],
  ['merger', merger.SQL, [1]],
  ['meta-releases', meta.SQL_RELEASES, []],
  ['meta-neighbors', meta.SQL_NEIGHBORS, []],
];
const settings = (await source.query(`SELECT name, setting, unit FROM pg_settings
  WHERE name IN ('server_version','shared_buffers','work_mem','effective_cache_size',
    'max_parallel_workers_per_gather','max_parallel_workers','jit','random_page_cost',
    'seq_page_cost','track_io_timing','data_directory') ORDER BY name`)).rows;
const manifest = {
  startedAt: new Date().toISOString(), client: { node: process.version, os: os.platform(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, memoryBytes: os.totalmem() },
  serverVersion: (await source.query('SELECT version()')).rows[0].version, settings,
  methodology: 'Nested deterministic MD5 sample of cleaned application IDs; identical reference tables; matching denial child rows; rebuilt summary; VACUUM ANALYZE; one warm-up plus five timed runs per query, serial execution; median execution time excludes planning and network; separate additional text-plan run.',
  seed: 'mme-scale-v1',
  schemaSha256: crypto.createHash('sha256').update(await fs.readFile(path.join(root, 'db/schema.sql'))).digest('hex'),
  queries: cases.map(([name, sql, params]) => ({ name, sql, params, sha256: crypto.createHash('sha256').update(sql).digest('hex') })),
  sourceReleases: (await source.query('SELECT * FROM mme.data_release ORDER BY year')).rows,
};
await save('manifest.json', manifest);

// An exact-size nested sample across all years; lower MD5 values select records,
// then insertion follows original ID order to avoid sorting by a query predicate.
const sampled = (await source.query(`SELECT * FROM (
  SELECT * FROM mme.application ORDER BY md5(application_id::text || ':mme-scale-v1'), application_id LIMIT 100000
) s ORDER BY application_id`)).rows;
if (sampled.length !== 100000) throw new Error('Source has fewer than 100,000 applications');
const hashes = new Map(sampled.map(r => [r.application_id,
  crypto.createHash('md5').update(r.application_id + ':mme-scale-v1').digest('hex')]));
const byHash = [...sampled].sort((a, b) =>
  hashes.get(a.application_id).localeCompare(hashes.get(b.application_id)) || a.application_id - b.application_id);
const tables = ['action_taken_code','loan_type_code','loan_purpose_code','denial_reason_code','occupancy_code','dti_bucket_code',
  'county','county_adjacency','census_tract','lender','lender_successor','data_release'];
const references = {};
for (const table of tables) references[table] = (await source.query(`SELECT * FROM mme.${table}`)).rows;
async function insert(c, table, rows) {
  for (let i = 0; i < rows.length; i += 2000) {
    await c.query(`INSERT INTO mme.${table} SELECT * FROM json_populate_recordset(NULL::mme.${table}, $1::json)`, [JSON.stringify(rows.slice(i, i + 2000))]);
  }
}
const admin = await connect('postgres');
for (const n of [10000, 100000]) {
  const name = `mme_bench_${n}`;
  if ((await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [name])).rowCount) throw new Error(`${name} already exists; refusing to overwrite`);
  await admin.query(`CREATE DATABASE ${name}`);
  const c = await connect(name);
  try {
    await c.query(await fs.readFile(path.join(root, 'db/schema.sql'), 'utf8'));
    await c.query('BEGIN');
    for (const t of tables) await insert(c, t, references[t]);
    const rows = byHash.slice(0, n).sort((a, b) => a.application_id - b.application_id);
    await insert(c, 'application', rows);
    const children = (await source.query('SELECT * FROM mme.application_denial_reason WHERE application_id=ANY($1::int[]) ORDER BY application_id,reason', [rows.map(r => r.application_id)])).rows;
    await insert(c, 'application_denial_reason', children);
    await c.query(`INSERT INTO mme.market_summary
      SELECT year,county_id,lender_id,loan_purpose,loan_type,count(*),
        count(*) FILTER (WHERE action_taken=1),count(*) FILTER (WHERE action_taken IN (3,7)),
        count(*) FILTER (WHERE action_taken=4),coalesce(sum(loan_amount) FILTER (WHERE action_taken=1),0)
      FROM mme.application GROUP BY 1,2,3,4,5`);
    await c.query('COMMIT');
    await c.query('VACUUM ANALYZE');
    console.log(`Prepared ${name}: ${n} applications, ${children.length} denial-reason rows`);
  } finally { await c.end(); }
}
await admin.end();
await source.end();

const summaries = [];
for (const database of ['mme_bench_10000', 'mme_bench_100000', 'mme']) {
  const c = await connect(database);
  try {
    await c.query('VACUUM ANALYZE');
    const population = (await c.query('SELECT year,loan_purpose,count(*)::int AS n FROM mme.application GROUP BY 1,2 ORDER BY 1,2')).rows;
    const rowCount = population.reduce((s, r) => s + r.n, 0);
    const size = (await c.query('SELECT pg_database_size(current_database())::text AS bytes')).rows[0];
    const item = { database, rowCount, databaseBytes: size.bytes, population, results: [] };
    for (const [name, sql, params] of cases) {
      const runs = [];
      for (let i = 0; i < 6; i++) {
        const result = await c.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' + sql, params);
        runs.push(result.rows[0]['QUERY PLAN'][0]);
      }
      const times = runs.slice(1).map(r => r['Execution Time']).sort((a, b) => a - b);
      const textPlan = (await c.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ' + sql, params)).rows.map(r => r['QUERY PLAN']).join('\n');
      await save(`${database}-${name}.json`, { database, rowCount, sql, params, warmup: runs[0], measuredRuns: runs.slice(1) });
      await fs.writeFile(path.join(output, `${database}-${name}.txt`), textPlan + '\n');
      const entry = { name, medianMs: times[2], minMs: times[0], maxMs: times[4], executionMs: runs.slice(1).map(r => r['Execution Time']), resultRows: runs[1].Plan['Actual Rows'] };
      item.results.push(entry);
      console.log(`${database} ${name}: ${entry.medianMs} ms`);
    }
    summaries.push(item);
    await save('summary.json', summaries);
  } finally { await c.end(); }
}
manifest.finishedAt = new Date().toISOString();
await save('manifest.json', manifest);
console.log(`Saved complete plans and measurements to ${output}`);
