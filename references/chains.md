# Chains: where the data is, and the traps

`scripts/lib/evm.mjs` wraps the EVM side (retrying rpc, batch, chunked getLogs, block-at-time,
receipts). All public endpoints below are keyless and were working in Dec 2026.

## Solana

- **RPC:** `api.mainnet-beta.solana.com` (full history, slow), `solana-rpc.publicnode.com`
  (~1 day of history, fast), Tatum gateway `solana-mainnet.gateway.tatum.io` (~3 s/tx), the
  pump.fun Helius-backed RPC for bulk `getTransaction` (jsonParsed, batches of 50). drpc,
  ankr, helius public: unusable. Browser pages cannot call Solana RPC (CORS); run in node.
- Pass `maxSupportedTransactionVersion: 1` or `getTransaction` errors.
- `getSignaturesForAddress` on the token account (ATA) or the mint is far smaller than on a
  busy wallet. A transfer into an existing ATA does not list the owner: decode from the
  SENDER's signatures.
- Holdings: `getTokenAccountsByOwner`; prices: `lite-api.jup.ag/price/v3?ids=`.
- **Solscan** labels CEX deposit addresses and solvers. `r.jina.ai/https://solscan.io/account/<a>`
  works from curl; its own api-v2 is obfuscated, so scrape `[role=row]` with `?page_size=100`.
  USDC token page with `?value=<lo>&value=<hi>` finds a transfer by size.
- Traps: amounts like 1.2345679 / 0.790123 are amount ÷ 0.81, a tool default shared by many
  snipers (not a fingerprint). `haqq6q…` is on every pump.fun launch. Axiom's `FLASHX8D…`
  moves bags to the account's other wallets seconds after a buy. Lookalike addresses (same
  first/last 4) sending dust are poisoning. Burner fleets are funded by same-size exchange
  withdrawals and swept back; stake-account init+withdraw is used to hide sweeps.
- Slots ran ~0.23 s in late 2026: fit the rate from two known trades, don't assume.
- **Signature list buried in failed transactions.** Bots can push 40,000 failed calls through a known wallet in 20 minutes,
  so paging never reaches its real history. Read its USDC token account instead: it has its own, clean list.
- **Follow the first money into a new wallet.** People open a new main from an old one. The first USDC or SOL in, then
  who funded that wallet, gave seven older wallets in one case.

## BNB Chain

- Logs: a NodeReal endpoint (free key; set `BSC_RPC`), `eth_getLogs` ≤50,000 blocks, `nr_getAssetTransfers` for funding traces. One request at a
  time, ~0.5 s apart, 15-60 s backoff. BscScan/publicnode history are walled.
- **Funder clustering is nearly worthless on BSC**: most shared funders are Binance hot
  wallets. Check `brianleect/etherscan-labels` `data/bscscan/combined/combinedAllLabels.json`
  and the fan-out test (a rail touches hundreds of distinct counterparties) before claiming one.
- Flap.sh tokens all end `7777` (CREATE2), so a matching suffix proves nothing. Real dev =
  tx `from`, not the launchpad contract.

## Robinhood Chain (4663)

- RPC `rpc.mainnet.chain.robinhood.com`, `eth_getLogs` ≤100,000 blocks. Explorer Blockscout
  403s curl but opens in the built-in browser pane: call its own `/api/v2/addresses/<w>/…` from that
  tab, ~1.3 s apart (150 requests per 3 minutes). Its times are UTC. Pons tokens often end `…1e18`.
- Uniswap V4: PoolManager `0x8366a39cc670b4001a1121b8f6a443a643e40951` (also the most common
  "maker" on GMGN, it is on every launch: drop it), PositionManager
  `0x58daec3116aae6d93017baaea7749052e8a04fa7`. V3 NPM `0x73991a25c818bf1f1128deaab1492d45638de0d3`.
- Routers: Axiom `0x9689992f…`; GMGN `0x09a78d77…`, `0x65050a9b…`; BasedBot (naos)
  `0x92475293e578c7d88651d160d2b0e45e04e4528b`; Zenith LP helpers V4 `0x56044b4f…4b7c`,
  V3 `0x221fa335…c3c6` (owner `0xb660aced…6fec`).
- BasedBot fee event: topic 0 `0x2ed5a8749a7e3a68a074750cc77850912a0708dc62ab7ea42b0c3e5beb36f017`, the user in topic 1.
  Data words: 0 amount in, 1 amount out, 2 total fee, then address and amount pairs: 3-4 the treasury, 5-6 the
  referrer, 7-8 the account's own fee-back address. About 36 router contracts have emitted it since July, so filter on the
  topic and not on an address. What to do with it: `bundles.md`.
- `eth_getLogs` without an address is capped at 30,000 blocks. Up to about 1,000 wallets fit in one topic filter.
- Quotes include ANT (tokenized Anthropic), USDG, ETH/WETH. Price off the densest pool.
- FOMO app trades do not look like swaps: USDG `0x5fc5360d0400a0fd4f2af552add042d716f1d168` goes to the
  Relay depository `0x4cd00e387622c35bddb9b4c962c136462338bc31` and the tokens arrive from the Relay
  router `0x0729e2a4716d9f7dd17858d5d504426d228697f7`. Pair the two legs yourself. GMGN overstates these
  wallets (one showed $14.1K where the closed trades add up to $8.2K).
- Bot services whose customers land in the same block: router `0x81680557ae450a86b4d8e2414ae7065c1b547467`
  (fee wallet `0x71d4fa616f7e4171265cddd6ab7ca128ecda1c3e`) and router
  `0xf2c69db0311b3ded8ec7f39e80f555a200cc2839` (fee wallet `0xbabc0473313c7fe5be0a5bc647341a18f03504d0`).
  Sharing one is not a link.
- `0xf70da97812cb96acdf810712aa562db8dfa3dbef` is the Relay bridge. It turns up in tracker lists as a trader.
- Launches: the token is minted in the launcher's first-buy transaction. `collectFees` calls on the Pons
  locker `0x736d76699c26d0d966744cae304c000d471f7f35` count a wallet's launches.
- Prices in bulk: Dexscreener `/tokens/v1/robinhood/<up to 30 addresses>`, then GMGN's token info (`gmgn.md`)
  for the coins it misses. About half of those still had a live market.
- An Axiom account can hold several EVM wallets here (one case had at least seven, trading in
  the same second). Each is the same address on BSC, and one of them is the Hyperliquid account.

## Elysium (99901, Kinetiq L2)

- RPC `rpc.elysium.kinetiq.xyz` (Conduit; per-call rate limits; CORS-blocked from pages).
  Every log carries `blockTimestamp`. Block time is not constant (0.09-0.18 s): oversize
  ranges and filter on timestamp. Match the "too many logs" message explicitly; back off in
  seconds on everything else (blind recursive splitting hung a job for 40 minutes).
- V4 PoolManager `0xe2e105d3…23f1`. Launchpads montra and ascend; quotes are native HYPE or
  WHYPE on either side, sometimes KNTQ, MONTRA, USDC or tokenized equities.
- Native P&L comes from `eth_getBalance` at block-1 vs block plus gas, never from
  `Swap.amount0`. V4 Swap amounts are the CALLER's delta (amount1 > 0 = bought currency1).
- The maker is not `tx.from`: resolve the owner inside the receipt (addresses that both
  receive and send the token are plumbing).
- Sells hidden behind a one-hop proxy: `XFER a→b` and `SELL b→pool` in one block.
- Bundles handed off through the pool (one net sender and one net receiver EOA in a tx) are
  links, not trades. Holder farms show up only in the tx envelope test (see bundles.md).
- GeckoTerminal covers it (`api.geckoterminal.com/api/v2/networks/elysium/...`).

## Base / Ethereum

- Archive: `eth.drpc.org`, `gateway.tenderly.co/public/mainnet`, `eth-pokt.nodies.app`
  (publicnode 403s on old blocks). Base: public RPC, block time changed over 2026, bisect.
- Small-nonce wallet with no indexer: bisect `eth_getTransactionCount(addr, block)`.
- App buys (FOMO, pump.fun app) go through relayers: the tape maker is the relayer; take
  the token Transfer recipient from the receipt. Disperse `0x9c5a7290…` (`c73a2d60`): the real
  recipient is the second Transfer log.

## Relay bridge: follow money across chains by order id

Most app bridging (GMGN, Axiom, pump.fun) runs on Relay. A deposit and its payout carry the same
32-byte order id, so a match is proof, not timing:

| Side | Where the id is |
|---|---|
| EVM deposit to `0x4cd00e387622c35bddb9b4c962c136462338bc31` | last 64 hex of the calldata |
| Solana deposit, program `99vQwtBwYtrqqD9YSXbdum3KBdxPAVxYTaQ3cfnJSrN2` | last 32 bytes of the instruction data |
| EVM payout from solver `0xf70da97812cb96acdf810712aa562db8dfa3dbef`, or through `0x0729e2a4716d9f7dd17858d5d504426d228697f7`, `0x5567954cd026cebfe486062cb75848e0f1c12e58`, `0xb92fe925dc43a0ecde6c8b1a2709c170ec4fff4f`, `0xccc88a9d1b4ed6b0eaba998850414b24f1c315be` | in the calldata |
| Solana payout from `F7p3dFrjRTbtRp8FRF6qHLomXbKRBzpvBLjtQcfcgmNe` | in the memo |

- **Into Solana is nearly free.** `getSignaturesForAddress` returns the `memo`, so every payout into a
  wallet comes from its signature list alone. Read the USDC token account as well: USDC payouts do
  not show under the owner.
- **Into an EVM chain:** bisect to the deposit's second, read the next 10–20 seconds of full blocks
  (72 on Ethereum) and search the calldata for the id. Skip the deposit itself (`to` = depository).
- **Out of Solana is slow:** each transaction has to be opened to see the deposit.
- `F7p3…` and `0xf70d…` are the bridge, not an exchange. Two wallets funded by them share nothing.
- A payout to a different wallet than the depositor is a link between the two.
- **Start with Relay's public page**: `relay.link/transactions?address=<wallet>&toChainId=<id>` (or
  `fromChainId`; Robinhood 4663, BNB 56, Base 8453, Ethereum 1). It names the recipient on every chain,
  Hyperliquid and Arc included, in one page load. It shows the newest 20 per route and no more, so fewer
  than 20 rows means the route is complete. The API needs a key; the page does not.
- **An id match is not a payment.** On BNB, rival fillers send transactions in the same second with the same
  id and recipient that move nothing. Count a payout only if it goes through an address above, or
  carries the value or token to the recipient. Reading past this mislabelled 12 of 35 deposits once.
- **Payout to a Solana wallet you don't know:** find a `F7p3…` transaction in a block about 15 minutes after
  the deposit, use it as `before`, and page that wallet's signatures back through the minute. The memo
  has the id; the balances give the receiver.
- **A FOMO account is a Solana wallet plus an EVM smart account.** The app spends the Solana USDC through
  Relay and the coin lands in the EVM one, so it has few direct buys on the tape. A gas-sponsored Solana
  wallet with many Relay deposits is the sign; its page gives the EVM side.

## deBridge: a keyless order lookup

`POST https://stats-api.dln.trade/api/Orders/filteredList` with `{"giveChainIds":[],"takeChainIds":[],"orderStates":[],
"externalCallStates":[],"filter":"<address>","skip":0,"take":50}` takes an address from any chain and lists its orders.
`GET /api/Orders/<orderId>` gives `makerSrc` (sender) and `receiverDst` (receiver). It goes back years and needs no browser.

- **Run every known wallet through it, old ones too.** It tied a dead Solana main to a dead BNB main in one call.
- Solana payouts come from `2snHHreXbpJ7UwZxPe37gnUNf7Wx7wv6UKDSR2JckKuS`, EVM orders go to `0x663dc15d3c1ac63ff12e45ab68fea3f0a883c251`.
  Both are the bridge, not a person.
- An order can swap first (ETH to USDG inside the same transaction), so the wallet shows no token log at all. Use the order list, not `eth_getLogs`.

## Follow the cash-out to the end

Token transfers find the trading wallets. The banks, vaults and old wallets only show in plain SOL and ETH moves, so a set that
looks closed on tokens is not closed. From the hub, follow SOL and USDC out until it reaches an exchange deposit address (holds
nothing, forwards to the exchange's hot wallet within minutes). Then list **everyone who ever paid that address**, and look each
bridge payout up on Relay and deBridge. One case went from 24 wallets to 34 this way, the largest balance included.

**A poisoning lookalike points at a real wallet.** Fake transfers copy the first and last four characters of an address the victim
really paid. The fake is not theirs, but the one it imitates is, so note the pattern and watch for the match. Fakes trail the real payment by
hours, so do not search the blocks just before them. Walk back from a bridge order instead.

## Hyperliquid

- Leaderboard `stats-data.hyperliquid.xyz/Mainnet/leaderboard`; `userFillsByTime` one call at
  a time ~1.1 s apart. (entry − close) × size = closedPnl. Axiom fills carry `builderFee`,
  referral code `AXIOM`. Margin = PnL ÷ ROE.
- Deposits arrive via Relay solver `0xf70da978…dbef`; on Solana the user pays Relay's vault
  `7uTT8Xi5…Xi8pZ` and HL credits 1 second later. Withdrawals: user sends to
  `0x66cf0aac…2224`, Relay's Solana solver `F7p3dFrj…` pays 1 s later at 0.540% fee.
