// What is loaded: one row per yearly import, plus county neighbors for the map.
import { query, handler } from '../lib/db.js';

export const SQL_RELEASES = `
SELECT year, rows_read, rows_loaded, to_char(loaded_at, 'YYYY-MM-DD') AS loaded_on
FROM mme.data_release ORDER BY year`;

export const SQL_NEIGHBORS = `
SELECT county_fips, neighbor_fips FROM mme.county_adjacency
WHERE neighbor_fips IN (SELECT county_fips FROM mme.county)`;

export default handler(async () => {
  const [releases, adj] = await Promise.all([query(SQL_RELEASES), query(SQL_NEIGHBORS)]);
  const neighbors = {};
  adj.forEach(r => (neighbors[r.county_fips] ||= []).push(r.neighbor_fips));
  return { releases, neighbors };
});
