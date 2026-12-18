# GMGN

GMGN is the main tool. It names wallets, keeps the trade tape with app-account names on
every row, knows first funders, and draws candles. It is Cloudflare-walled to curl and
node, but every endpoint answers a `fetch` from a gmgn.ai tab.

## How to run it

- **Built-in browser pane (default, logged out is fine):** `preview_start` with
  `url: https://gmgn.ai/robots.txt`, then `javascript_tool` with relative paths. Load the
  helper first: paste `scripts/gmgn.js` into one `javascript_tool` call; it installs
  `window.G` (see the file header). State lives on `window` and is lost when the pane
  closes or navigates; keep results you need in files.
- **The user's own Chrome (Claude in Chrome)** only when you need their login: their GMGN tracker list
  (`following_wallets_v2`, captured by hooking XHR and toggling Track → Wallet), their
  renames. Its `javascript_tool` returns ~1 KB: write data into an off-screen
  `<article id="__dump">` and read it with `get_page_text`. It sometimes masks base58/hex
  addresses: compute in the page and return prefixes, or read a full address from a
  helper tab's URL (`gmgn.ai/<chain>/address/<w>`). Never encode around the mask.
- **45-second limit:** a `javascript_tool` call dies at 45 s but its promise keeps running.
  Start long loops without `await`, write into `window.X`, poll in later calls. In
  background tabs `setTimeout` is throttled; that is fine for polling.
- **Pacing:** 2 workers × ~350 ms or ~6 in parallel for short bursts; past that Cloudflare
  429s ("Just a moment"). Back off seconds, not milliseconds.
- **Addresses lower-case** for EVM. Mixed case returns empty lists and all-zero stats,
  which look like a dead token, not an error.
- Discover more endpoints with `read_network_requests` on the token or wallet page.

## Chain slugs

`sol`, `bsc`, `base`, `eth`, `robinhood` (Pons), `elysium`, `monad` etc. Same endpoints.

## Identity

| Endpoint | Gives |
|---|---|
| `/vas/api/v1/search_v3?chain=<c>&q=<text>` | `coins` and `wallets` matched by X handle, X name, app display name. Search every chain. Old handles too. |
| `/api/v1/wallet_common_stat/<c>/<w>` | `profile.platforms[]` = `{platform: axiom/pumpfun/fomo/gmgn, platform_display_name, platform_handle, twitter_handle}`; `twitter_username`; `fund_from_address`, `fund_from_ts`; tags |
| `/api/v1/wallet_stat/<c>/<w>/30d` | `twitter_username`, `realized_profit`, `all_pnl`, `fund_tx_hash`, `follow_count`, `remark_count` (how many users track/renamed it). **Use 30d**: 7d is all zeros on several chains |
| `/vas/api/v1/callout/token?chain=<c>&token=<t>&platforms=fomo&limit=100` | FOMO caller tape: handle, followers, mcap at callout, text, caller's PnL |

`remark_count` > 0 means people renamed it; it may already be in the user's own GMGN Renames.

## The tape

| Endpoint | Notes |
|---|---|
| `/vas/api/v1/token_trades/<c>/<t>?limit=100&revert=true&event=buy&maker=<w>&from=<s>&to=<s>&cursor=` | **50 rows a page whatever `limit` says**; follow `data.next`. `revert=true` runs from the first trade. Rows: `maker`, `event`, `amount_usd`, `base_amount`, `price_usd`, `timestamp`, `tx_hash`, `maker_platform_name`, `maker_platform_handle`, `maker_twitter_username`, `maker_token_tags`, and that maker's `realized_profit` on the coin. `maker=` gives one wallet's whole closed history (a zero balance is not "never held"). |
| trade `id` | base64 of slot/block + 8-digit position: `atob(id).slice(0,-8)` = slot/block. Same-slot grouping needs no RPC. The id IS a valid `cursor`: pass the subject's own buy id to start the tape at his entry. |
| `/vas/api/v1/token_traders/<c>/<t>?limit=100&orderby=profit&direction=desc` | Top traders with `history_bought_cost`, `profit`, `realized_profit`, `twitter_username`, `native_transfer.from_address` (first funder). Ignores `cursor` (repeats page 1). |
| `/vas/api/v1/token_holders/<c>/<t>?limit=100&orderby=amount_percentage&direction=desc` | Holders, same identity fields |
| `/api/v1/tokens/top_buyers/<c>/<t>` | First 70 buyers, `statusNow.holding_rate` |
| `/vas/api/v1/token_holder_stat/<c>/<t>` | bot, fresh, sniper, fomo, axiom counts |
| `/api/v1/token_stat/<c>/<t>` | bundler / insider / fresh rates (often blind to real bundles) |
| `/api/v1/token_info/<c>/<t>` | `creation_timestamp` (t0, not `open_timestamp`), supply, liquidity |
| `/api/v1/token_fee_info/<c>/<t>` | fee recipients, hook, launchpad, migration |
| `/api/v1/dev_created_tokens_multi_chain/<dev>` | every token a dev made, `cto_flag`, launchpad, ATH |

## Wallet activity and prices

| Endpoint | Notes |
|---|---|
| `/vas/api/v1/wallet_activity/<c>?type=buy&type=sell&type=transferIn&type=transferOut&wallet=<w>&limit=50&cursor=` | Event types come back as `transfer_out` (underscore). On Solana, transferOut includes Jupiter route legs to AMM authorities: decode before calling one a sibling. |
| `/api/v1/token_candles/<c>/<t>?resolution=1m&from=<ms>&to=<ms>&limit=1000` | 1s/1m/... candles. `token_mcap_candles` same in mcap. `token_kline` wants other args. |
| `POST /pf/api/v1/wallets/sol/daily_profits` `{wallet_addresses,start_at,end_at}` | Daily PnL, no login. Several addresses are SUMMED (good for bundle tests, bad for single tests). ~6-week ranges. |
| `wallet_holdings` | 403 / empty on several chains. Rebuild holdings from activity or RPC. |

## Leaderboards and the user's own list

| Route | Notes |
|---|---|
| `/api/v1/rank/<c>/wallets/7d?tag=smart_degen&tag=pump_smart&orderby=<o>&direction=desc&limit=200` | The board, logged out. Rows in `rank`: `wallet_address`, `twitter_username`, `tags`, `follow_count`, `remark_count`, PnL and win rates. `orderby`: `pnl_1d`, `pnl_7d`, `realized_profit_7d`, `realized_profit_30d`. Never more than 100 rows, so join several sorts (12 sorts of the smart tab gave all 127 wallets on it). Other tags: `renowned` (KOL), `launchpad_smart`. An unknown tag is ignored and quietly returns the unfiltered board. |
| `POST /api/v1/mutil_window_token_info` `{chain, addresses: [up to 10]}` | Price, liquidity, `creation_timestamp` and dev for many coins at once (the typo is theirs). |

A browser that was once signed in still holds the follow list after signing out: IndexedDB `gmgn`, store
`app_state`, keys `following_wallet_v2_sol` and `following_wallet_v2_evm`, with the user's renames. It is as
old as their last visit, so give its date. Renames also sit on their own in `mark_wallet_v1_evm`, and that list
includes wallets the user never followed. A follow whose `chain` is `evm` covers every EVM chain (131 of 134 in one list),
so before telling anyone to remove a wallet, check whether it still trades on the others.
Even while signed in, that store can lag far behind the account: one held 95 Solana renames against 581 on the
server, and missed a name the user had put on a case wallet. Before writing any name, read the server's list
(signed in: `GET /api/v1/follow/get_remark_info/<c>?network=<c>&limit=100&cursor=`, rows in `data.remark_info[]`
with `address` and `remark`, next page from `data.cursor`) and never overwrite one of the user's names.
Writing many names from the user's own signed-in tab: save the old names and follows first, so any of them can be put back.
The session token rotates within minutes, so a request replayed with an Authorization captured earlier fails with
40101612; take the newest one the app itself sent. The server list reads short while writes are still landing (the same
list read 270, 311, then 355 rows), so read it again once they settle before calling a row missing. Other tools may be
writing names at the same moment: compare each row's current name with the saved one and skip it if it changed.

## Names that prove little

- A GMGN login wallet bound to someone's X can have no trades at all. It proves the name and nothing else, so follow
  its funder and keep looking for the wallet that trades.
- A wallet with thousands of renames is famous. Finding one in front of a call is weak, because it is in front of
  many. Look up its ENS name and public profile before linking it to anyone.
- Count everyone who bought before the call, not just the wallet you like. One "match" turned out to be one of 868.

## Fields not to trust

- `winrate`, `token_num`, 7d stats: zero on Elysium and Robinhood. Compute from the tape.
- `profit` where tokens left by transfer: marked at spot, can be wildly wrong.
- `avg_cost × supply` is a volume-weighted average, not the entry mcap.
- `realized_profit` is a good cross-check of your own ledger (within ~1-6%) where trades
  are plain swaps. Quote your own ledger, use GMGN's to check it.
