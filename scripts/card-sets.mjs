// Solve a PnL card against single wallets AND wallet sets (bundles).
//
//   node card-sets.mjs input.json
//
// input.json:
// {
//   "target": { "n": 57, "w": 20, "pnl": [370, 480] },      // exact number, [lo, hi], or {"value": x, "tol": 0.02}
//   "derived": { "winrate": [0.33, 0.37] },                   // optional: winrate = w/n, pct = pnl/cost, roi = value/cost
//   "wallets": { "0xabc": { "n": 55, "w": 14, "pnl": 462.3, "cost": 0, "value": 0 }, ... },
//   "edges": [["0xabc", "0xdef", "same funder 0x57…"], ...], // linkage evidence (see references/bundles.md)
//   "maxUnlinked": 3,                                         // how big the arithmetic-only sets go (default 3)
//   "maxLinked": 8                                            // biggest subset tried inside a linked group
// }
//
// Every numeric field in target is summed across a set. Prints: single fits, LINKED set fits
// (the only real candidates), the count of UNLINKED sets that fit by arithmetic (noise to
// report, not evidence), and the closest linked miss.
import fs from 'node:fs';

const inp = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const T = inp.target || {}, D = inp.derived || {};
const W = Object.entries(inp.wallets).map(([a, s]) => ({ a, s }));
const keys = Object.keys(T);

const range = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? [v.value * (1 - (v.tol ?? 0.02)), v.value * (1 + (v.tol ?? 0.02))] : [v, v]);
const R = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, range(v)]));
const RD = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, range(v)]));
const derive = s => ({ winrate: s.n ? s.w / s.n : 0, pct: s.cost ? s.pnl / s.cost : 0, roi: s.cost ? s.value / s.cost : 0 });

function sum(set) { const o = {}; for (const k of new Set([...keys, 'n', 'w', 'pnl', 'cost', 'value'])) o[k] = set.reduce((a, x) => a + (+x.s[k] || 0), 0); return o; }
function fits(s) {
  for (const k of keys) { const [lo, hi] = R[k]; if (s[k] < lo - 1e-9 || s[k] > hi + 1e-9) return false; }
  const d = derive(s); for (const k of Object.keys(RD)) { const [lo, hi] = RD[k]; if (d[k] < lo || d[k] > hi) return false; }
  return true;
}
function miss(s) { // normalised distance to the target box
  let m = 0; for (const k of keys) { const [lo, hi] = R[k]; const scale = Math.max(1, Math.abs((lo + hi) / 2)); m += s[k] < lo ? (lo - s[k]) / scale : s[k] > hi ? (s[k] - hi) / scale : 0; } return m;
}
const fmt = set => set.map(x => x.a).join(' + ');
const show = s => keys.map(k => `${k}=${+s[k].toFixed(2)}`).join(' ');

// 1. singles
const singles = W.filter(x => fits(sum([x])));
const nearest = W.map(x => [miss(sum([x])), x]).sort((a, b) => a[0] - b[0]).slice(0, 5);

// 2. linked groups = connected components of the edge graph
const adj = new Map(W.map(x => [x.a, new Set()]));
const why = new Map();
for (const [a, b, r] of inp.edges || []) { if (!adj.has(a) || !adj.has(b)) continue; adj.get(a).add(b); adj.get(b).add(a); why.set([a, b].sort().join('|'), r || 'linked'); }
const seen = new Set(), comps = [];
for (const x of W) { if (seen.has(x.a) || !adj.get(x.a).size) continue; const c = []; const st = [x.a]; seen.add(x.a); while (st.length) { const v = st.pop(); c.push(v); for (const u of adj.get(v)) if (!seen.has(u)) { seen.add(u); st.push(u); } } comps.push(c); }
const byA = new Map(W.map(x => [x.a, x]));
const maxLinked = inp.maxLinked || 8;
const linked = []; let linkedMiss = null; let linkedTried = 0;
function* combos(arr, k, start = 0, acc = []) { if (acc.length === k) { yield acc; return; } for (let i = start; i < arr.length; i++) yield* combos(arr, k, i + 1, [...acc, arr[i]]); }
for (const c of comps) {
  const members = c.map(a => byA.get(a));
  for (let k = 2; k <= Math.min(maxLinked, members.length); k++) for (const set of combos(members, k)) {
    // a set must be connected through edges, not just sit in one component
    const ids = new Set(set.map(x => x.a)); const q = [set[0].a], vis = new Set(q);
    while (q.length) { const v = q.pop(); for (const u of adj.get(v)) if (ids.has(u) && !vis.has(u)) { vis.add(u); q.push(u); } }
    if (vis.size !== set.length) continue;
    linkedTried++; const s = sum(set);
    if (fits(s)) linked.push([set, s]); else { const m = miss(s); if (!linkedMiss || m < linkedMiss[0]) linkedMiss = [m, set, s]; }
  }
}

// 3. unlinked arithmetic fits (pairs, triples...) for the record
const maxU = inp.maxUnlinked ?? 3; const unl = []; let unlCount = 0;
for (let k = 2; k <= maxU; k++) {
  if (k > 3 && W.length > 120) { console.log(`(skipping unlinked size ${k}: ${W.length} wallets is too many)`); break; }
  for (const set of combos(W, k)) { const s = sum(set); if (fits(s)) { unlCount++; if (unl.length < 10) unl.push([set, s]); } }
}

console.log(`wallets ${W.length}, linked groups ${comps.length}, linked sets tried ${linkedTried}`);
console.log(`\nSINGLE fits: ${singles.length}`); for (const x of singles) console.log('  ' + x.a + '  ' + show(sum([x])));
console.log('  nearest singles:'); for (const [m, x] of nearest) console.log(`    ${x.a}  ${show(sum([x]))}  miss ${m.toFixed(3)}`);
console.log(`\nLINKED set fits (candidates): ${linked.length}`);
for (const [set, s] of linked.slice(0, 20)) { console.log('  ' + fmt(set) + '  ' + show(s)); for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) { const r = why.get([set[i].a, set[j].a].sort().join('|')); if (r) console.log(`     link: ${set[i].a.slice(0, 10)}–${set[j].a.slice(0, 10)} ${r}`); } }
if (linkedMiss) console.log(`  closest linked miss: ${fmt(linkedMiss[1])}  ${show(linkedMiss[2])}  miss ${linkedMiss[0].toFixed(3)}`);
console.log(`\nUNLINKED sets that fit by arithmetic alone (sizes 2-${maxU}): ${unlCount}  <- noise unless a link is found`);
for (const [set, s] of unl) console.log('  ' + fmt(set) + '  ' + show(s));
