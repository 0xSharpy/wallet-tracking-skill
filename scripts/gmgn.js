// GMGN helper for a gmgn.ai tab. Paste this whole file into ONE javascript_tool call
// (built-in pane: preview_start url https://gmgn.ai/robots.txt). It installs window.G.
//
// Short calls return directly; anything long runs as a job so the 45 s tool limit never bites:
//   G.start('tape', G.tape('robinhood', ca, { to: 1796815775 }))   // fire and forget
//   G.status()                                                      // poll: { tape: 'running 1350 rows' | 'done' }
//   G.jobs.tape.result                                              // read when done
//
// API (chain = sol | bsc | base | eth | robinhood | elysium ...; EVM addresses lower-cased for you):
//   await G.search('handle', ['sol','robinhood'])   -> { coins:[...], wallets:[{chain,address,twitter,name}] }
//   await G.who('sol', [w1, w2])                     -> [{ w, twitter, platforms:[{platform,name,handle,x}], funder, fundedAt }]
//   G.tape(chain, ca, { maker, event, from, to, cursor, max })  -> every trade row (follows next; 50/page)
//   await G.traders(chain, ca, 'profit')             -> top traders (one page, cursor is ignored by GMGN)
//   G.activity(chain, wallet, { max, types })        -> wallet_activity rows
//   await G.candles(chain, ca, fromMs, toMs, '1m')   -> [[t,open,close,high,low], ...]
//   G.slot(row.id)                                   -> slot/block number from a trade id
//   G.dump(obj)                                      -> writes JSON into <article id="__dump"> for get_page_text
(() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const evm = c => !['sol', 'solana', 'tron'].includes(c);
  const norm = (c, a) => (evm(c) && a ? a.toLowerCase() : a);
  const G = window.G = window.G || {};
  G.jobs = G.jobs || {};
  G.gap = 350;
  let last = 0;

  G.get = async function get(path, opt = {}) {
    for (let i = 0; i < 6; i++) {
      const w = G.gap - (Date.now() - last); if (w > 0) await sleep(w); last = Date.now();
      try {
        const r = await fetch(path, { credentials: 'include', ...opt });
        const t = await r.text();
        if (r.status === 429 || r.status === 403 || t.startsWith('<')) throw new Error('blocked ' + r.status);
        const j = JSON.parse(t);
        if (j.code && j.code !== 0) throw new Error('gmgn ' + j.code + ' ' + (j.reason || j.message));
        return j.data;
      } catch (e) { if (i === 5) throw e; await sleep(1500 * (i + 1)); }
    }
  };

  G.start = (name, promise, progress) => {
    const job = G.jobs[name] = { state: 'running', progress: progress || 0, started: Date.now() };
    promise.then(r => { job.state = 'done'; job.result = r; }, e => { job.state = 'error'; job.error = String(e); });
    return name;
  };
  G.status = () => Object.fromEntries(Object.entries(G.jobs).map(([k, j]) => [k, j.state === 'running' ? 'running ' + (j.progress || '') : j.state + (j.error ? ' ' + j.error : '')]));

  G.search = async (q, chains = ['sol', 'bsc', 'base', 'eth', 'robinhood', 'elysium']) => {
    const out = { coins: [], wallets: [] };
    for (const c of chains) {
      const d = await G.get(`/vas/api/v1/search_v3?chain=${c}&q=${encodeURIComponent(q)}`).catch(() => null);
      if (!d) continue;
      for (const x of d.coins || []) out.coins.push({ chain: c, symbol: x.symbol, name: x.name, address: x.address, liquidity: x.liquidity, open: x.open_timestamp });
      for (const w of d.wallets || []) out.wallets.push({ chain: c, address: w.address, twitter: w.twitter_username, name: w.name });
    }
    return out;
  };

  G.who = async (chain, wallets, par = 4) => {
    const out = []; const q = [...wallets];
    await Promise.all(Array.from({ length: par }, async () => {
      while (q.length) {
        const w = norm(chain, q.shift());
        const d = await G.get(`/api/v1/wallet_common_stat/${chain}/${w}`).catch(e => ({ err: String(e) }));
        out.push({ w, twitter: d && d.twitter_username || null, err: d && d.err,
          platforms: ((d && d.profile && d.profile.platforms) || []).map(p => ({ platform: p.platform, name: p.platform_display_name, handle: p.platform_handle, x: p.twitter_handle })).filter(p => p.name || p.handle || p.x),
          funder: d && d.fund_from_address || null, fundedAt: d && d.fund_from_ts || null, tags: d && d.tags });
      }
    }));
    return out;
  };

  G.tape = async (chain, ca, o = {}) => {
    const rows = []; let cursor = o.cursor || ''; const job = Object.values(G.jobs).find(j => j.state === 'running');
    for (let p = 0; p < (o.max || 2000); p++) {
      const qs = new URLSearchParams({ limit: '100', revert: String(o.revert !== false) });
      if (o.event) qs.set('event', o.event); if (o.maker) qs.set('maker', norm(chain, o.maker));
      if (o.from) qs.set('from', o.from); if (o.to) qs.set('to', o.to); if (cursor) qs.set('cursor', cursor);
      const d = await G.get(`/vas/api/v1/token_trades/${chain}/${norm(chain, ca)}?${qs}`);
      const h = d.history || d.list || [];
      rows.push(...h); if (job) job.progress = rows.length + ' rows';
      if (!d.next || !h.length) break; cursor = d.next;
    }
    return rows;
  };

  G.traders = async (chain, ca, orderby = 'profit') => (await G.get(`/vas/api/v1/token_traders/${chain}/${norm(chain, ca)}?limit=100&orderby=${orderby}&direction=desc`)).list;

  G.activity = async (chain, wallet, o = {}) => {
    const types = o.types || ['buy', 'sell', 'transferIn', 'transferOut'];
    const rows = []; let cursor = ''; const job = Object.values(G.jobs).find(j => j.state === 'running');
    for (let p = 0; p < (o.max || 100); p++) {
      const d = await G.get(`/vas/api/v1/wallet_activity/${chain}?${types.map(t => 'type=' + t).join('&')}&wallet=${norm(chain, wallet)}&limit=50&cursor=${encodeURIComponent(cursor)}`);
      const a = d.activities || []; rows.push(...a); if (job) job.progress = rows.length + ' events';
      if (!d.next || !a.length) break; cursor = d.next;
    }
    return rows;
  };

  G.candles = async (chain, ca, fromMs, toMs, res = '1m') => {
    const step = { '1s': 1000, '1m': 60000, '5m': 300000, '1h': 3600000 }[res] * 900; const out = [];
    for (let f = fromMs; f < toMs; f += step) {
      const d = await G.get(`/api/v1/token_candles/${chain}/${norm(chain, ca)}?resolution=${res}&from=${f}&to=${Math.min(toMs, f + step)}&limit=1000`);
      out.push(...(d.list || []).map(c => [c.time / 1000, +c.open, +c.close, +c.high, +c.low]));
    }
    return out;
  };

  G.slot = id => +atob(id).slice(0, -8);

  G.dump = obj => {
    let el = document.getElementById('__dump');
    if (!el) { el = document.createElement('article'); el.id = '__dump'; el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;white-space:pre-wrap;overflow:auto;font:11px monospace'; document.body.appendChild(el); }
    el.textContent = typeof obj === 'string' ? obj : JSON.stringify(obj);
    return el.textContent.length;
  };
  G.undump = () => { const el = document.getElementById('__dump'); if (el) el.remove(); };

  return 'G ready: ' + Object.keys(G).filter(k => typeof G[k] === 'function').join(', ');
})();
