// Prints EXPLAIN (ANALYZE, BUFFERS) for every query the API runs (median of 3 warm runs).
// Usage: DATABASE_URL=postgresql://localhost:5432/mme node scripts/explain.js
import pg from 'pg';
const c=new pg.Client(process.env.DATABASE_URL || 'postgresql://localhost:5432/mme');await c.connect();
const mods={stats:(await import('../api/county-stats.js')),amounts:(await import('../api/amounts.js')),tops:(await import('../api/top-lenders.js')),reasons:(await import('../api/denial-reasons.js')),merger:(await import('../api/merger.js'))};
const cases=[['county-stats',mods.stats.SQL,[]],['amounts',mods.amounts.SQL,[2025,1]],['top-lenders each county',mods.tops.SQL_EACH_COUNTY,[2025,1,null,0,2e9]],['top-lenders one county',mods.tops.SQL_ONE_COUNTY,[2025,1,29,360000,440000]],['denial-reasons',mods.reasons.SQL,[2025]],['denial-reasons with reason',mods.reasons.SQL_WITH_REASON,[2025]],['merger',mods.merger.SQL,[1]]];
for(const [n,q,p] of cases){const t=[];let plan;for(let i=0;i<4;i++){const r=await c.query('EXPLAIN (ANALYZE, BUFFERS) '+q,p);plan=r.rows.map(x=>x['QUERY PLAN']);t.push(parseFloat(plan.at(-1).match(/[\d.]+/)[0]));}
 t.shift();t.sort((a,b)=>a-b);console.log('=== '+n+' median ms '+t[1]);console.log(plan.filter(l=>/Scan|Aggregate|Join|Sort|Unique|Limit/.test(l)).map(l=>l.replace(/\s+\(cost=[^)]*\)/,'')).join('\n'));}
await c.end();
