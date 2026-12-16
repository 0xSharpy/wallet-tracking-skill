# wallet-tracking

A Claude Code skill: find, prove and map the wallets behind a trader, caller, PnL card or
launch, across Solana, BNB, Robinhood Chain, Elysium, Base/Ethereum and Hyperliquid. GMGN
first, the chains' public RPCs second, free tools around them, and every card tested as a
possible bundle of several wallets.

Install by cloning into your Claude Code skills folder:

```bash
git clone https://github.com/0xSharpy/wallet-tracking-skill ~/.claude/skills/wallet-tracking
```

Optional: put your own setup (where results go, group chats to read, private RPC keys) in
`local.md` beside `SKILL.md`. It is gitignored, and the skill reads it first.

It is a research method, not a trading tool. Everything it reads is public on-chain data or a
free public API.

| Path | What |
|---|---|
| `SKILL.md` | The workflow and the rules every case follows |
| `references/gmgn.md` | GMGN endpoints, fields, quirks, how to run them from a browser tab |
| `references/chains.md` | RPCs, contracts and traps per chain |
| `references/cards.md` | What each terminal's card means and how it was solved |
| `references/bundles.md` | Linkage tests, set solving, crews, farms, sides |
| `references/vetting.md` | Scoring a leaderboard or a tracker list: the copy test, follower farming, hidden exits |
| `references/sources.md` | fxtwitter, pump.fun, Dexscreener, GeckoTerminal, Solscan, Meteora, group chats |
| `references/deliverable.md` | The case file and the closing message |
| `scripts/gmgn.js` | Paste into a gmgn.ai tab: `window.G` (search, who, tape, traders, activity, candles, jobs) |
| `scripts/lib/evm.mjs` | Keyless EVM: retrying rpc, gap-free batches, chunked getLogs, block-at-time, token flows |
| `scripts/card-sets.mjs` | Solve a card against single wallets, linked sets and (for the record) unlinked sets |
| `scripts/v4-lp-ledger.mjs` | Every Uniswap V4/V3 LP position on a token: closed, wins, realized USD per owner |

When a case teaches a new rule, add it to the right reference file. Keep the case itself
anonymous here.
