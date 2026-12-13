// Rebuild every LP position on a token's Uniswap V4 (and V3) pools and score each owner:
// closed positions, wins, realized PnL in USD, up to a cutoff time. Built for LP-bot cards
// (Zenith LP: "realized PnL of this token's closed positions, N closed, win rate X%").
//
//   node v4-lp-ledger.mjs config.json
//
// config.json (example: CLAWDE on Robinhood Chain, 9 Dec 2026):
// {
//   "chain": "robinhood",
//   "token": "0x9fae5c14252275bea63cb5bcaac9793cd87c1e18", "tokenDecimals": 18,
//   "quote": "0x5fc5360d0400a0fd4f2af552add042d716f1d168", "quoteDecimals": 6, "quoteUsd": 1,
//   "v4": { "poolManager": "0x8366a39cc670b4001a1121b8f6a443a643e40951",
//           "positionManager": "0x58daec3116aae6d93017baaea7749052e8a04fa7",
//           "poolIds": ["0x4836…", "0x7f79…", "0xdc6d…"] },
//   "v3": { "pools": ["0x49b920781c52eebf9c614a5f2f31eaa16db0765d"], "npm": "0x73991a25c818bf1f1128deaab1492d45638de0d3" },
//   "price": { "poolId": "0x2843…", "other": "0xbbb6c29bcc3a1028a2b54310df73f4f7a3bcb373", "otherDecimals": 18, "otherUsd": 116.15 },
//   "from": 1796770000, "cut": 1796815775,
//   "helpers": ["0x56044b4f8709fb30d4f5130fc035395fcd284b7c", "0x221fa33581bd8a81b194f15d56c1531bcfa3c3c6"],
//   "out": "C:/path/to/workdir"
// }
// "price" is the DENSEST pool holding the token (thin pools mis-price by hundreds of dollars).
// If the token's densest pool is against the quote itself, set other = quote and otherUsd = quoteUsd.
//
// Writes <out>/ledger.json (per owner) and <out>/card-sets-input.json (wallets map for card-sets.mjs;
// add "target" and "edges" by hand). Caches logs and receipts in <out>/cache-*.json.
import fs from 'node:fs';
import path from 'node:path';
import { chain, TOPIC, addrTopic, topicAddr, int256, words, flows } from './lib/evm.mjs';

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const c = chain(cfg.chain);
const out = cfg.out; fs.mkdirSync(out, { recursive: true });
const low = a => a.toLowerCase();
const TOKEN = low(cfg.token), QUOTE = low(cfg.quote);
const dT = cfg.tokenDecimals ?? 18, dQ = cfg.quoteDecimals ?? 18, qUsd = cfg.quoteUsd ?? 1;
const helpers = new Set((cfg.helpers || []).map(low));
const ZERO = '0x0000000000000000000000000000000000000000';
const log = (...a) => console.error(...a);
const cache = (name, fn) => async () => { const f = path.join(out, 'cache-' + name + '.json'); if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); const v = await fn(); fs.writeFileSync(f, JSON.stringify(v)); return v; };

const head = await c.head();
const fromB = await c.blockAt(cfg.from), cutB = await c.blockAt(cfg.cut);
log('blocks', fromB, '→', cutB, 'head', head);

// ---- price series (USD per token) from the densest pool's swaps
const P = cfg.price;
const priceRows = await cache('price', async () => {
  const L = await c.logs({ address: low(cfg.v4.poolManager), topics: [TOPIC.v4Swap, low(P.poolId)] }, fromB, cutB, (b, e, n, t) => log('price', b, n, t));
  return L.map(l => [parseInt(l.blockNumber), words(l.data)[2]]);
})();
const otherIs0 = low(P.other) < TOKEN; const dO = P.otherDecimals ?? 18;
const series = priceRows.map(([b, sq]) => {
  const r = Number(BigInt('0x' + sq) * 10n ** 12n / (1n << 96n)) / 1e12; const raw = r * r; // currency1 per currency0, raw units
  const c1per0 = otherIs0 ? raw * 10 ** (dO - dT) : raw * 10 ** (dT - dO); // human
  const tokInOther = otherIs0 ? 1 / c1per0 : c1per0;
  return [b, tokInOther * P.otherUsd];
}).sort((a, b) => a[0] - b[0]);
if (!series.length) throw new Error('no swaps in the price pool');
function price(b) { let lo = 0, hi = series.length - 1; if (b < series[0][0]) return series[0][1]; while (lo < hi) { const m = (lo + hi + 1) >> 1; series[m][0] <= b ? lo = m : hi = m - 1; } return series[lo][1]; }
log('price points', series.length, 'last', series.at(-1)[1]);

const usd = (tokRaw, quoteRaw, b) => Number(tokRaw) / 10 ** dT * price(b) + Number(quoteRaw) / 10 ** dQ * qUsd;

// LP pool orientation for tick math: currency0 is the lower address
const q0 = QUOTE < TOKEN; const dec0 = q0 ? dQ : dT, dec1 = q0 ? dT : dQ;
function share(L, tl, tu, b) { // [amount0, amount1] raw for liquidity L at block b's price
  const usd0 = q0 ? qUsd : price(b), usd1 = q0 ? price(b) : qUsd;
  const sp = Math.sqrt((usd0 / usd1) * 10 ** (dec1 - dec0));
  const a = Math.pow(1.0001, tl / 2), bb = Math.pow(1.0001, tu / 2), s = Math.min(Math.max(sp, a), bb);
  return [L * (1 / s - 1 / bb), L * (s - a)];
}

// ---- V4 positions
const owners = {};
const own = o => owners[o] ||= { closed: [], open: 0, helper: false, txs: 0 };
if (cfg.v4 && cfg.v4.poolIds && cfg.v4.poolIds.length) {
  const PM = low(cfg.v4.poolManager), POSM = low(cfg.v4.positionManager);
  const ml = await cache('v4ml', async () => (await c.logs({ address: PM, topics: [TOPIC.v4ModifyLiquidity, cfg.v4.poolIds.map(low)] }, fromB, cutB, (b, e, n, t) => log('v4 ML', b, n, t))).map(l => {
    const w = words(l.data); return { pool: l.topics[1], sender: topicAddr(l.topics[2]), tl: Number(int256(w[0])), tu: Number(int256(w[1])), liq: int256(w[2]).toString(), salt: '0x' + w[3], block: parseInt(l.blockNumber), tx: l.transactionHash };
  }))();
  const rows = ml.filter(r => r.sender === POSM);
  log('v4 events', ml.length, 'via PositionManager', rows.length, 'other senders', [...new Set(ml.filter(r => r.sender !== POSM).map(r => r.sender))].join(','));
  const ids = new Set(rows.map(r => r.salt));
  const mints = await cache('v4mint', async () => {
    const minB = Math.min(...rows.map(r => r.block)) - 100;
    const L = await c.logs({ address: POSM, topics: [TOPIC.transfer, addrTopic(ZERO)] }, minB, cutB, (b, e, n, t) => log('v4 mints', b, n, t));
    return L.filter(l => ids.has(l.topics[3])).map(l => [l.topics[3], topicAddr(l.topics[2])]);
  })();
  const minter = Object.fromEntries(mints);
  const rc = await cache('v4rc', async () => {
    const hashes = [...new Set(rows.map(r => r.tx))]; const o = {};
    for (let i = 0; i < hashes.length; i += 200) {
      const part = hashes.slice(i, i + 200); const res = await c.receipts(part);
      part.forEach((h, k) => { const f = flows(res[k], [TOKEN, QUOTE], PM); o[h] = { from: low(res[k].from), to: low(res[k].to || ''), t: f[TOKEN].toString(), q: f[QUOTE].toString() }; });
      log('v4 receipts', i + part.length, '/', hashes.length);
    }
    return o;
  })();
  const byTx = {}; for (const r of rows) (byTx[r.tx] ||= []).push(r);
  const pos = {}; for (const r of rows) (pos[r.salt] ||= []).push(r);
  for (const [salt, evs] of Object.entries(pos)) {
    const o = minter[salt] || rc[evs[0].tx].from; const O = own(o);
    let L = 0n, v = 0, lastB = 0; const seenTx = new Set();
    for (const e of evs.sort((a, b) => a.block - b.block)) {
      if (e.block > cutB || seenTx.has(e.tx)) continue; seenTx.add(e.tx);
      const mine = byTx[e.tx].filter(x => (minter[x.salt] || rc[x.tx].from) === o);
      let t = Number(rc[e.tx].t), q = Number(rc[e.tx].q);
      if (mine.length > 1) { // split the tx's flows by each position's liquidity share at this block's price
        const sh = mine.map(x => share(Math.abs(Number(BigInt(x.liq))), x.tl, x.tu, x.block));
        const t0 = sh.reduce((a, x) => a + x[0], 0), t1 = sh.reduce((a, x) => a + x[1], 0);
        let f0 = 0, f1 = 0; mine.forEach((x, i) => { if (x.salt === salt) { f0 += t0 ? sh[i][0] / t0 : 1 / mine.length; f1 += t1 ? sh[i][1] / t1 : 1 / mine.length; } });
        const [fq, ft] = q0 ? [f0, f1] : [f1, f0]; t *= ft; q *= fq;
      }
      L += BigInt(e.liq); v += usd(t, q, e.block); lastB = e.block;
      if (helpers.has(rc[e.tx].to)) O.helper = true; O.txs++;
    }
    if (!seenTx.size) continue;
    if (L === 0n) O.closed.push({ id: salt, v: 'v4', pnl: v, closedAt: lastB }); else O.open++;
  }
}

// ---- V3 positions (NonfungiblePositionManager)
if (cfg.v3 && cfg.v3.pools && cfg.v3.pools.length) {
  const NPM = low(cfg.v3.npm);
  for (const pool of cfg.v3.pools.map(low)) {
    // Every tx that touched the pool's liquidity (Mint, Burn, Collect), then the NPM's own per-tokenId
    // events inside those receipts: IncreaseLiquidity / DecreaseLiquidity (liquidity, amount0, amount1)
    // and Collect (recipient, amount0, amount1 = principal + fees). Exact per position, no splitting.
    const V3_POOL_COLLECT = '0x70935338e69775456a85ddef226c395fb668b63fa0115f5f20610b388e6ca9c0';
    const txs = await cache('v3tx-' + pool.slice(2, 10), async () => [...new Set((await c.logs({ address: pool, topics: [[TOPIC.v3Mint, TOPIC.v3Burn, V3_POOL_COLLECT]] }, fromB, cutB)).map(l => l.transactionHash))])();
    const ev = await cache('v3ev-' + pool.slice(2, 10), async () => {
      const res = await c.receipts(txs); const o = [];
      res.forEach(r => {
        const b = parseInt(r.blockNumber), from = low(r.from), to = low(r.to || '');
        const mints = Object.fromEntries(r.logs.filter(l => low(l.address) === NPM && l.topics[0] === TOPIC.transfer && l.topics[1] === addrTopic(ZERO)).map(l => [BigInt(l.topics[3]).toString(), topicAddr(l.topics[2])]));
        for (const l of r.logs) {
          if (low(l.address) !== NPM) continue; const k = l.topics[0]; const w = words(l.data); const id = l.topics[1] && BigInt(l.topics[1]).toString();
          if (k === TOPIC.npmIncrease || k === TOPIC.npmDecrease) o.push({ id, kind: k === TOPIC.npmIncrease ? 'inc' : 'dec', liq: BigInt('0x' + w[0]).toString(), a0: BigInt('0x' + w[1]).toString(), a1: BigInt('0x' + w[2]).toString(), b, from, to, owner: mints[id] || null });
          else if (k === TOPIC.npmCollect) o.push({ id, kind: 'col', a0: BigInt('0x' + w[1]).toString(), a1: BigInt('0x' + w[2]).toString(), b, from, to });
        }
      });
      return o;
    })();
    // Amounts are in pool order: currency0 is the lower address.
    const val = (e) => q0 ? usd(e.a1, e.a0, e.b) : usd(e.a0, e.a1, e.b);
    const byId = {}; for (const e of ev) if (e.b <= cutB) (byId[e.id] ||= []).push(e);
    for (const [id, es] of Object.entries(byId)) {
      es.sort((a, b) => a.b - b.b);
      const inc = es.filter(e => e.kind === 'inc'), dec = es.filter(e => e.kind === 'dec');
      const o = (es.find(e => e.owner) || {}).owner || es[0].from; const O = own(o);
      if (!inc.length) { O.v3NoOpen = (O.v3NoOpen || 0) + 1; continue; } // opened before the scan window: widen "from"
      if (es.some(e => helpers.has(e.to))) O.helper = true;
      const L = inc.reduce((a, e) => a + BigInt(e.liq), 0n) - dec.reduce((a, e) => a + BigInt(e.liq), 0n);
      const pnl = es.filter(e => e.kind === 'col').reduce((a, e) => a + val(e), 0) - inc.reduce((a, e) => a + val(e), 0);
      if (L === 0n && dec.length) O.closed.push({ id, v: 'v3', pnl, closedAt: es.at(-1).b }); else O.open++;
    }
  }
}

// ---- per-owner summary
const ledger = Object.entries(owners).map(([a, O]) => ({ a, n: O.closed.length, w: O.closed.filter(x => x.pnl > 0.005).length, pnl: +O.closed.reduce((s, x) => s + x.pnl, 0).toFixed(2), open: O.open, helper: O.helper, v3NoOpen: O.v3NoOpen || 0, positions: O.closed }))
  .filter(x => x.n || x.open).sort((a, b) => b.pnl - a.pnl);
fs.writeFileSync(path.join(out, 'ledger.json'), JSON.stringify(ledger));
fs.writeFileSync(path.join(out, 'card-sets-input.json'), JSON.stringify({ target: {}, edges: [], wallets: Object.fromEntries(ledger.filter(x => x.n).map(x => [x.a, { n: x.n, w: x.w, pnl: x.pnl }])) }, null, 1));
console.log(`owners ${ledger.length}, with helper contracts ${ledger.filter(x => x.helper).length}, cut at block ${cutB}`);
console.log('top by realized PnL:');
for (const x of ledger.slice(0, 15)) console.log(`  ${x.a}  closed ${x.n}  wins ${x.w} (${x.n ? Math.round(x.w / x.n * 100) : 0}%)  $${x.pnl}  open ${x.open}${x.helper ? '  [helper]' : ''}${x.v3NoOpen ? '  v3 opened before window: ' + x.v3NoOpen : ''}`);
