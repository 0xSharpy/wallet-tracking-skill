# Cards: what each one's numbers mean and how to solve it

Before fitting anything, decide what the numbers are. Most failed solves were a
misread card, not a missing wallet.

## The general solve

A card carries several independent equations. Satisfy them together:
- `invested_usd ÷ native_spent` = the native price at the buy minute. Check it against that
  minute's 1m OHLC (Binance/Hyperliquid). Use the NET amount that reached the pool, not the
  gross (fees in front of the curve move it ~3%).
- `position_usd ÷ balance` = the token price at card time, which the pool must have printed.
- **PnL% does not depend on the quote asset's price** (it cancels). It tie-breaks wallets with
  identical invested amounts.
- A card with no realized row = one open position: candidates must have a single clean entry,
  not five round trips.
- A constant round clip (exactly 3.0000 HYPE every time) is a bot preset and a fingerprint.
- The gap is fees, and it has a direction. On one wallet's Axiom cards "bought" was about 0.9% above the chain and
  position or sold about 1% below it, with one small buy 2.1% above. A gap with the wrong sign means the wrong wallet.
- Several cards from one person beat one card. Two ordinary cards with 16 and 12 candidates left a single
  wallet in both, and two more confirmed it.
- A "2 wallets, max" card has a free start date. If you have to pick the date to make the second wallet fit, it agrees
  with the answer and does not prove it.
- A break-even or size someone claims in chat can be off by 2 to 4 times. Use it to rank candidates, not to reject them.
- Throwaway numbers in the chat ("900" posted with the call, sell printed at 902K) are free
  corroboration when they fall out unfitted.
- Pin the card's time: closes after the post cannot be on it.

Then: sieve the whole field to the card's bands, show the top five, test sets
(`references/bundles.md`, `scripts/card-sets.mjs`).

## By terminal

| Card | What it is | How it was solved |
|---|---|---|
| **Cove** (TG, Elysium) | One wallet, one position. INVESTED on net native. | Two-equation solve + 1m candle top tick. |
| **Rick** (Discord/TG bot) | Not a PnL card: FDV, price, age, "first @ X". | FDV ÷ price = supply; "first @ X" pins the post second (trade whose price×supply ≈ X); Age pins launch. Use the caller's whole log of Rick cards. |
| **GMGN PnL card** | Prints the wallet's first and last 4 chars. | Map post time to a block/slot, scan the tape backwards for maker matching prefix…suffix, confirm Bought/Sold. |
| **GMGN calendar** | USD per day redrawn at the LIVE SOL price. | Convert cells at the SOL price at screenshot time; match with `daily_profits` one address at a time; a fit holds one constant ratio per month. A calendar proves some wallet had those numbers, not whose. |
| **Axiom** (spot) | The ACCOUNT's total across its wallets. | Find the main by `twitter_username`/display name, follow `FLASHX8D…` transfer_outs to the other wallets, sum sells across all. |
| **Axiom perps** | A Hyperliquid account. | Leaderboard + fills; same EVM address trades Robinhood/BNB. |
| **FOMO** | Usually account-level, cropped. | One wallet per chain with the same `platform_handle`. fomo.family needs a login: ask him or leave open. |
| **BasedBot** | Its "x" and "Held" are not value ÷ cost. | Find out what they mean before fitting. Public profile/leaderboard/search APIs (see sources.md). |
| **Zenith LP** (TG) | Realized PnL of CLOSED LP positions on one token, positions = NFTs, win rate = share of closes with PnL > 0, in local currency. | Rebuild every LP position on the token's pools (`scripts/v4-lp-ledger.mjs`), cut at post time, rank by closed / wins / realized, then sets of Zenith wallets. Unfilled single-sided closes return the deposit to the wei (PnL 0, not a win). Count V3 positions from the NPM's per-tokenId Increase/Decrease/Collect events: a hand-built tx list once missed two closes and turned an exact count match into a near miss. |
| **Meteora portfolio** ("Home \| Meteora", 30D, Avg Invested, Win Rate, Biggest Win, calendar) | Meteora's own page for one wallet. Day cells = realized SOL PnL of closes per UTC day; win rate = wins ÷ closes; avg invested = deposits ÷ closes; % = PnL ÷ deposits. | Keyless: `portfolio.datapi.meteora.ag/chart/calendar/<w>?month=YYYY-MM` returns every cell with closed count, wins, deposits and fees. Header shape first (PnL ÷ % = total deposits; ÷ avg = closes), then call it for each candidate. Has matched a posted calendar to the cell. |
| **bengbeng.fun** (Meteora) | Read-only viewer: anyone can paste any wallet. | Proves nothing alone. Match it to a wallet-signed tracker (LP Pool Party) to the dollar. |
| **LP Pool Party** | Opt-in tracker, wallet-signed. | `/api/users/<id>`, `/calendar`, `/leaderboard` from an lppool.party tab; match snapshot numbers, not calendar days. |
| **Jupiter Portfolio** | Can be wrong (he said so himself). | Treat as a claim to test, not a figure. |
| **Chart overlay + CA post** (caller) | Avg sell = volume-weighted mcap; caller holds before posting. | Avg sieves every seller (compute weighted and plain); CA time is a hard cut; position size breaks ties. |

## Currency

IDR cards: the bot's rate is unknown, so give a band (Rp 16,700-18,400 per $ in Dec 2026;
bengbeng used open.er-api at Rp 18,410). Do not let FX decide between candidates.

## Screen recordings

A clip is better evidence than a card, because it has a clock.

- Pull frames, read the chart clock or the post time, and take the coin's tape for those seconds.
- The "YOU" rows give sizes in the native coin. Match them to the dollar amounts at one price: six of six at the same rate is a
  proof, one of one is not. Several wallets filling in one second means the terminal is trading a group.
- The holders panel gives position, number of buys and funder. Filter the tape on all three at once.
- Wallet-group names in the side panel (Main, Side1, Multi) say how many wallets to look for.
- Confirm the set on a yearly or monthly card: its top three trades must each equal the set's sum on that coin.
