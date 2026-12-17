# Free sources outside GMGN

| Source | Use | Notes |
|---|---|---|
| `api.fxtwitter.com/<h>` | Bio, links, joined, avatar (`_normal`→`_200x200`) | 404s at random: retry. x.com is blocked in the pane and 402s to WebFetch |
| `api.fxtwitter.com/2/profile/<h>/statuses` | Posts with exact `created_at`, media URLs | Pins the post second |
| `api.fxtwitter.com/2/profile/<h>/following` / `followers` | Follow lists, ~50/page, `?cursor=` | Keyless |
| `opencli twitter tweets <u> --limit 400 -f json` | Long timelines | Read-only |
| `pump.fun/profile/<username>` (try the Discord username too) | `canonical_svm_wallet`, `canonical_evm_wallet`, `x_username` in server HTML | Open in Chrome, regex the source |
| Dexscreener `api.dexscreener.com/latest/dex/search?q=` and `/pairs/<chain>/<pair>` | Every pool for a ticker, quote tokens, pool ids, created time | Chain id `robinhood`, `solana`, `bsc` |
| GeckoTerminal `api.geckoterminal.com/api/v2/networks/<net>/...` | Pools, trades, OHLC | Covers Elysium |
| Solscan (`r.jina.ai/https://solscan.io/...` or the UI) | Labels: CEX deposits, solvers, Jito | api-v2 obfuscated |
| `chainid.network/chains.json` | Any EVM chain's public RPCs and explorers | |
| `brianleect/etherscan-labels` | Old CEX hot-wallet labels | BSC combined file |
| `t.me/<bot>` og:description | What a Telegram bot does | `curl` + grep meta |
| BasedBot `api.basedbot.app/api/v1/profile/<u>`, `/search/wallet?q=<handle>`, `/leaderboard/live` | Public wallets per username | Bulk by-wallets lookups: ask the user first |
| LP Pool Party `/api/users/<id>`, `/calendar`, `/leaderboard` | Wallet-signed Meteora LP stats | From an lppool.party tab |
| Meteora DLMM `dlmm.datapi.meteora.ag/pools?query=` | DLMM pools | old `dlmm-api` 404s |
| Meteora portfolio `portfolio.datapi.meteora.ag/chart/calendar/<w>?month=YYYY-MM`, `/chart/cumulative/<w>`; `dlmm.datapi.meteora.ag/portfolio/total?user=<w>`, `/portfolio/open?user=<w>`; `damm-v2.datapi.meteora.ag/wallets/<w>/total` | Any wallet's LP PnL per day, closes, wins, deposits, fees; open positions with pool, bin step, fee, deposit | Keyless, curl works. Routes found in meteora.ag's `pages/portfolio-*.js` |
| Hyperliquid `api.hyperliquid.xyz/info` | Fills, positions, spot ctx | 1 call/s |

## Group chats

Read only, through the user's own running apps (their Discord, their browser's Telegram Web).
`local.md` says which groups and how they are set up.

- **Discord:** search `from:Rick mentions:<user>` for a caller's whole call log, and `from:<user>`
  for their username (autocomplete shows it). Zoom out to read cards. Re-pin card dates from
  the tape.
- **Telegram Web:** the chat list is cached in IndexedDB (`tt-data`). Open a chat through the
  left search, and read long text through an `<article>` overlay and `get_page_text`. Public
  channels are at `t.me/s/<name>`. Opening a chat marks it read.
- Move data between tabs with `window.open` and `postMessage`, not through tool output.
- The safety rules in SKILL.md apply to all of it.

- **Nicknames are copied.** One moderator had nine lookalike accounts in the search list. Match the
  username to the X handle before reading anyone's posts.
- **Paid groups have a payments wallet.** If a suspect wallet sends a round monthly amount to an address that
  gets the same amount from hundreds of others, that address may be the group's dues. A payment from your
  candidate is a second check on membership. It does not say which member. Do not turn the payer list into a
  list of names.

## What does not work (Dec 2026)

Arkham and Dune (walled), BscScan/Blockscout from curl (Cloudflare), Relay's requests API
(needs a key), X syndication (429).
