// Keyless EVM helpers: retrying rpc, batches that never come back short, chunked getLogs,
// block-at-time bisection. Node 18+ (global fetch). No dependencies.
//
//   import { chain } from './lib/evm.mjs';
//   const c = chain('robinhood');            // or chain('https://some.rpc')
//   const head = await c.head();
//   const logs = await c.logs({ address, topics }, fromBlock, head);
//   const rcs = await c.receipts(hashes);
//   const b = await c.blockAt(unixSeconds);

export const RPCS = {
  robinhood: { url: 'https://rpc.mainnet.chain.robinhood.com', step: 100000 },
  elysium: { url: 'https://rpc.elysium.kinetiq.xyz', step: 50000 },
  bsc: { url: process.env.BSC_RPC || 'https://bsc-rpc.publicnode.com', step: 50000, serial: true }, // publicnode keeps little history: set BSC_RPC to a NodeReal key
  base: { url: 'https://mainnet.base.org', step: 10000 },
  eth: { url: 'https://eth.drpc.org', step: 10000 },
};

export const TOPIC = {
  transfer: '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
  v4Swap: '0x40e9cecb9f5f1f1c5b9c97dec2917b7ee92e57ba5563708daca94dd84ad7112f',
  v4Initialize: '0xdd466e674ea557f56295e2d0218a125ea4b4f0f6f3307b95f85e6110838d6438',
  v4ModifyLiquidity: '0xf208f4912782fd25c7f114ca3723a2d5dd6f3bcc3ac8db5af63baa85f711d5ec',
  v3Mint: '0x7a53080ba414158be7ec69b987b5fb7d07dee101fe85488f0853ae16239d0bde',
  v3Burn: '0x0c396cd989a39f4459b5fa1aed6a9a8dcdbc45908acfd67e028cd568da98982c',
  v3Swap: '0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67',
  npmIncrease: '0x3067048beee31b25b2f1681f88dac838c8bba36af25bfb2b7cf7473a5847e35f',
  npmDecrease: '0x26f6a048ee9138f2c0ce266f322cb99228e8d619ae2bff30c67f8dcf9d2377b4',
  npmCollect: '0x40d0efd1a53d60ecbf40971b9daf7dc90178c3aadc7aab1765632738fa8b8f01',
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAP = /logs count limit|too many results|more than \d+|query returned more|exceed|spans \d+ blocks|block range/i;

export const addrTopic = a => '0x' + '0'.repeat(24) + a.toLowerCase().slice(2);
export const topicAddr = t => '0x' + t.slice(26).toLowerCase();
export const int256 = hex => { let v = BigInt('0x' + hex); if (v >> 255n) v -= 1n << 256n; return v; };
export const words = data => (data.startsWith('0x') ? data.slice(2) : data).match(/.{64}/g) || [];

export function chain(nameOrUrl, opts = {}) {
  const cfg = RPCS[nameOrUrl] || { url: nameOrUrl, step: 10000 };
  const url = opts.url || cfg.url, step = opts.step || cfg.step;
  let id = 1;
  let last = 0;
  async function pace() { if (!cfg.serial) return; const w = 500 - (Date.now() - last); if (w > 0) await sleep(w); last = Date.now(); }

  async function rpc(method, params, tries = 8) {
    for (let i = 0; ; i++) {
      await pace();
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: id++, method, params }) });
        const j = await r.json();
        if (j.error) { const m = JSON.stringify(j.error); if (CAP.test(m)) { const e = new Error('CAP ' + m); e.cap = true; throw e; } throw new Error(m); }
        return j.result;
      } catch (e) {
        if (e.cap || i >= tries - 1) throw e;
        await sleep(1500 * (i + 1));
      }
    }
  }

  // Every call must come back; gaps are retried, and the whole batch throws if any remain.
  async function batch(calls, size = 25) {
    const out = new Array(calls.length);
    for (let s = 0; s < calls.length; s += size) {
      const part = calls.slice(s, s + size);
      for (let i = 0; ; i++) {
        try {
          await pace();
          const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(part.map((c, k) => ({ jsonrpc: '2.0', id: k, method: c[0], params: c[1] }))) });
          const j = await r.json();
          if (!Array.isArray(j)) throw new Error('batch refused');
          const m = new Map(j.map(x => [x.id, x.result]));
          const res = part.map((_, k) => m.get(k));
          if (res.some(x => x == null)) throw new Error('batch gap');
          res.forEach((x, k) => out[s + k] = x);
          break;
        } catch (e) { if (i >= 9) throw e; await sleep(2000 * (i + 1)); }
      }
    }
    return out;
  }

  const head = async () => parseInt(await rpc('eth_blockNumber', []));
  const block = async n => rpc('eth_getBlockByNumber', ['0x' + n.toString(16), false]);
  const ts = async n => parseInt((await block(n)).timestamp);

  async function blockAt(t) {
    let hi = await head(); if (await ts(hi) <= t) return hi;
    let lo = Math.max(1, hi - 1_000_000); while (await ts(lo) > t) { hi = lo; lo = Math.max(1, lo - 5_000_000); if (lo === 1) break; }
    while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); (await ts(m)) <= t ? lo = m : hi = m; }
    return lo;
  }

  // Chunked getLogs. Halves the chunk only on an explicit "too many" refusal.
  async function logs(filter, from, to, onChunk) {
    const out = []; let b = from, s = step;
    while (b <= to) {
      const e = Math.min(to, b + s - 1);
      try {
        const r = await rpc('eth_getLogs', [{ ...filter, fromBlock: '0x' + b.toString(16), toBlock: '0x' + e.toString(16) }]);
        out.push(...r); onChunk && onChunk(b, e, r.length, out.length); b = e + 1; s = Math.min(step, s * 2);
      } catch (err) { if (err.cap && s > 1) { s = Math.max(1, Math.floor(s / 2)); continue; } throw err; }
    }
    return out;
  }

  const receipts = hashes => batch(hashes.map(h => ['eth_getTransactionReceipt', [h]]));
  const txs = hashes => batch(hashes.map(h => ['eth_getTransactionByHash', [h]]));
  async function timestamps(blocks) {
    const u = [...new Set(blocks)]; const r = await batch(u.map(n => ['eth_getBlockByNumber', ['0x' + n.toString(16), false]]));
    return Object.fromEntries(u.map((n, i) => [n, parseInt(r[i].timestamp)]));
  }
  const code = async (a, tag = 'latest') => rpc('eth_getCode', [a, tag]);

  return { url, rpc, batch, head, block, ts, blockAt, logs, receipts, txs, timestamps, code };
}

// Token flows in one receipt, relative to a counterparty (PoolManager, pool, pair):
// +amount = left the counterparty (to the user), -amount = went into it.
export function flows(receipt, tokens, counterparty) {
  const cp = counterparty.toLowerCase(); const out = Object.fromEntries(tokens.map(t => [t.toLowerCase(), 0n]));
  for (const l of receipt.logs) {
    const a = l.address.toLowerCase(); if (!(a in out) || l.topics[0] !== TOPIC.transfer || l.topics.length !== 3) continue;
    const f = topicAddr(l.topics[1]), t = topicAddr(l.topics[2]), v = BigInt(l.data);
    if (f === cp && t !== cp) out[a] += v; else if (t === cp && f !== cp) out[a] -= v;
  }
  return out;
}

// Price from a V4/V3 sqrtPriceX96: currency1 per currency0, decimals-adjusted.
export function sqrtToPrice(sqrtX96, dec0 = 18, dec1 = 18) {
  const r = Number(BigInt(sqrtX96) * 10n ** 12n / (1n << 96n)) / 1e12;
  return r * r * 10 ** (dec0 - dec1);
}
