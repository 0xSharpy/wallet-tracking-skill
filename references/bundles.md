# Bundles, crews, farms and sides

"Bundle" means several wallets run by one person or one tool. Always look for one: a card
may be several wallets summed, a "trader" may be a crew, a launch may be a farm.

## Linkage tests, strongest first

| Test | What it proves | How |
|---|---|---|
| Same app account | One owner | `profile.platforms` display name / handle equal; Axiom, FOMO, pump.fun, GMGN |
| Co-signing | One keyholder | Wallet A signs B's txs; multi-signer buy txs at launch |
| Money between them | One owner or payer | Transfers, sweeps to one wallet, retired wallet's last transfer names the next |
| Rent-claim roster (Solana, Axiom) | One Axiom account, once a second link agrees | Axiom claims rent wallet by wallet through an account: read every block of that run. Steps below |
| Same fee-back address (BasedBot, Robinhood) | One account, after a purity test | The bot pays part of every fee to one address per account. Steps below |
| Emptied in the same block (Solana) | One owner, once a second link agrees | Read the whole block of a known sweep for unknown wallets paying a known one. Steps below |
| Same slot IN and OUT | One operator's multi-wallet | Ahead of the subject only inside his own slot AND sells in his sell slots (19/19). A copier can't precede its leader. |
| Same-second lockstep | Multi-buy (Axiom/GMGN) | Share of last 200 trades with same token, side and second (110/200 = his second wallet). Always 30-80 s behind = a copier. |
| Consecutive positions in one slot (Solana) | One multi-wallet order | Decode the trade `id` to slot + position. The same wallets sitting at n, n+1, n+2 in many coins, with fixed sizes, is one order. Once is luck |
| Same tx envelope | One private executor | Group swaps by `(tx.to, maxPriorityFeePerGas, gas)`; a private executor with fixed gas links a holder farm no funder shows |
| Shared first funder | Weak, support only | Kill CEX hot wallets and rails first (labels + fan-out: hundreds of distinct counterparties = rail) |
| CEX deposit address | One exchange account | Solscan tags `Deposit Address`; other people paying him land there too: separate with lockstep |
| Identical tick ranges (LP) | Usually a shared preset | Needs same block and same ladder shape too |

**Not links:** same funder that is a CEX or rail, `…7777` Flap suffix, ÷0.81 buy sizes, same
router (public), same launchpad, one-off co-occurrence, Jupiter route legs, wrapped-SOL ATAs,
one-shot addresses that forward everything within minutes (exchange deposits).

## Find the wallets you don't have yet (Solana)

Same-slot matching only finds wallets that bought the coins you sampled. These two read whole
blocks, so they also name wallets you never looked for. Run both before saying a set is complete.
Use `getBlock` with `jsonParsed` and full transactions, one call at a time.

**Rent-claim roster (Axiom accounts).** "Claim rent" closes empty token accounts for one wallet after
another, seconds apart, and every claim is co-signed by Axiom's
`AxiomRYAid8ZDhS1bJUAzEaNSr69aTWB9ATfdDLfUbnc`.

1. Find a claim by a known wallet: a transaction with that co-signer. Start from a quiet side,
   because a famous main's signature list can be buried in spam.
2. Call `getBlocks` over the window first, so a skipped slot is not mistaken for a failed read. Then
   read every block both ways until the known wallets stop appearing (one account took 22 s, 119 blocks).
3. List the other signers on every transaction Axiom co-signed. Those are the candidates.
4. The co-signer serves every Axiom customer, so a stranger can sit in the run. Check each unknown
   wallet's first funder, trade size and trading hours, and ask for one more link before adding it.

It misses wallets opened after the claim, wallets with nothing to claim and other Axiom accounts.

**Sweep block.** Wallets that are emptied together often land in one block.

1. Take a transfer that emptied a known wallet and read its block, plus the one on each side.
2. Keep the plain SOL transfers of 0.02 or more into any known wallet. An unknown sender is a candidate.
3. Confirm it with a second link, usually same-slot trades with the set. An exchange or a bot service
   can pay into the same wallet.
4. Run it again on each wallet it finds, until nothing new appears. In one case a single block named
   eight unknown wallets.

Most of what a sweep finds is retired. For wallets still in use, read the payments out of the live
sides as well.

## Find the wallets you don't have yet (BasedBot, Robinhood Chain)

BasedBot pays part of every fee back to one address per account, and all wallets of the account name the
same address in the fee event (format in `chains.md`). 8,123 of 8,196 wallets always named the same one.

1. Read every fee event of the wallets you know, as far back as it goes, and note the fee-back address.
2. Turn it round: list every wallet whose events name that address.
3. **Purity test.** A wallet belongs only if nearly all its events name that address. Ignore events where the
   field is the zero address. Copy bots fail this: one had 4 of 28 events on the account and seven accounts in all.
4. **Follow the address's own payments out.** Owners send that money to whichever wallet they use at the time, so
   the recipients are their wallets, with dates. 77 addresses had paid 179 wallets. 88 were already known, seven of
   the others were still buying, and one led to four hidden wallets behind a public one that looked idle.
5. For each new wallet, look at who sent it ETH within the same minute. Wallets emptied into it are more of the set.
6. A recipient that never trades and sends everything to a bridge or an exchange is a cash-out, not a trader.

Some people go through a wallet every two or three weeks (one address had paid 11 in five months). When a followed
wallet goes quiet, look at where its fee-back address pays now. Do not group by the referrer field: that is whoever
invited them. A few accounts hold 40 to 174 wallets, so check that the set trades together before calling it one person.
A wallet that never used the bot is untested, not cleared.

## Card as a set (`scripts/card-sets.mjs`)

1. Build per-wallet stats for the coin up to the post time (`n` closed, `w` wins, `pnl`,
   `cost`, `value`, whatever the card shows).
2. Build linkage edges from the table above.
3. Search singles, then linked groups (every subset of each connected component), then all
   pairs and triples for the record.
4. Report: linked fits (candidates), unlinked fits (count only: arithmetic noise), closest
   linked miss with its gap.

## Does he launch the coins himself (the launch test)

Side wallets that trade in lockstep are often there to buy their owner's own launches. Run
this on EVERY wallet of the set, not only the main: in one case GMGN showed 4 created coins on
the main and the set had made 197, from 15 wallets.

1. Quick pass: `creator_created_count` in GMGN `wallet_stat`, then
   `/api/v1/dev_created_tokens/sol/<wallet>` for the list.
2. From the chain: in each wallet's transactions, a second signer ending in `pump` is a mint
   being created by that wallet. Confirm with `Instruction: Create` in the logs and the wallet
   as fee payer. Launchpads without the `pump` suffix are missed, so say so.
3. For each mint, list which wallets of the set bought it, how many slots after the create, and
   which buys were one transaction signed by two or three of them (that is co-signing: proof).
4. Read the tape from the create to about 150 s: what the set bought and sold, what outsiders
   bought, and any outside wallet in the launch slot (a side not found yet). Check the last
   timestamp returned: a page cap cuts the busiest launches short.
5. Count only the launches paid in SOL when adding up SOL; some are bought with another coin.
   Creator fees are separate.

6. **Look one wallet out.** A trader with few launches of their own may buy a launcher's coins seconds after
   each create. Join the trader's first buys to the creator of each coin: 11 launches by one creator
   bought 1 to 14 seconds after the create found a wallet with 1,253. Then look for money and a shared
   bank. That proves they are run together, not that they are one person.

If it is positive, say it in the answer: a side's buy in a coin's first seconds may be a buy
of its owner's own coin, so check the creator before copying.

On EVM launchpads the same test is one receipt: if the token is minted inside the wallet's own
first-buy transaction, the wallet launched it, and its amount over the minted supply is the share it
took. Sample the last 12 coins or more; six miss an occasional launcher.

## Hidden exit wallets

The public wallet sends part of a bag to a wallet nobody follows, and that one sells.

- Signal: tokens out to a wallet that sells them, with ETH or dollars coming back. $0 sends to
  lookalike addresses are poisoning, not this.
- Who sells first: compare the **dollar-weighted average exit** of each side, coin by coin. The
  first sell misleads, because someone who scales out in pieces is early or late by accident. One
  trader looked hours early by first sell and had no clear order by average.
- Say how much it matters: coins affected out of all coins, dollars sold in hiding against in
  public, and the price each side got. A hidden wallet that sells last is harmless.
- Someone who uses one still may be worth following. Then put an alert on the exit wallet too.

## Hidden wallets that buy first, or buy alongside

- On the coins both wallets traded, count how often the hidden one bought first and by how much, and the same for the
  sells. One public wallet bought after its own hidden one on 27 of 36 coins, in the middle case 32 seconds later.
- Score the public wallet alone and then the whole set. That one fell from +$1,279 to +$854.
- A public wallet with three trades in a month can be one of five that buy in the same block. Don't drop a
  well-followed name for having too few coins until its sides are checked.

## One query for a whole set (Blockscout)

`/api/v2/advanced-filters?address_relation=and&transaction_types=COIN_TRANSFER,ERC-20&from_address_hashes_to_include=<all>&to_address_hashes_to_include=<all>`
returns every transfer inside the set, native and token, newest 50 first. Give it a timeout and
retry. An empty answer is not proof of no link: older rows are cut off.

## Same block, or the block after

On a fast chain (Robinhood makes about 9.35 blocks a second) the gap says who it is. The same block
again and again is one hand, or several customers of one bot service: check the router and the fee
wallet before calling it one person. The next block (0.1 s) is an outside copy bot.

## Who is in before him (the bundles he trades behind)

- For each of his tokens, the tape before his entry (GMGN: pass his buy id as `cursor`; EVM:
  Transfer logs ~20 min before his block, owner by net delta).
- Drop contracts (`eth_getCode`), drop chain-wide bots (on >55% of his tokens, or thousands
  of trades a day), drop the creator/deployer (check first: often his own deployer).
- Cluster on exact shared (token, block/slot) pairs: ≥3 shared and Jaccard ≥0.5.
- Score each bundle by what HE made following it, against his own baseline, with a binomial
  tail; count how many pass by chance. Fast lead time is not edge.
- A hidden own wallet: share of appearances within 3 s before him (42 of 56 in one case), confirmed
  by transfers.

## Crew vs farm vs bot

- **Lifetime token count** (two `eth_getLogs`): a crew trades tens of tokens with matched sell
  counts; a farm hundreds; a bot thousands a day.
- **Crew test:** same token set AND same-second first buys from both wallets' own tapes
  (46-50 of 51-99 shared, median gap 0 s). Same tokens but 31 s gaps = watches the same calls.
- **Launch farm:** list every token the farm's wallets ever RECEIVED, group by token, read
  each mint tx (launch-batch selector, first-block buyers). Compare farms by shared tokens,
  not shared tree members. Mass-airdrop tokens poison the list.
- **Bundle fingerprint at launch:** N wallets, same second, identical USD size, mcap stepping
  monotonically = one tx walking its own price. pump.fun bundles are proven at the EXIT
  (accounts closed in one second, swept to one fresh wallet whose senders are the operation).

## Is it worth copying (only if asked)

For spot traders, and for a whole leaderboard or tracker list, follow `vetting.md`.

**LP wallets (Meteora DLMM):**
- Pull every closed position with `dlmm.datapi.meteora.ag/positions/<pool>/pnl?user=<w>&status=closed`.
  The pool list comes from `/portfolio?user=<w>&days_back=30`.
- Split each position's fees by GeckoTerminal minute volume while the price was in its range. The
  follower keeps the share after the delay and takes the full price leg.
- Then test late exits: the token side left at exit × the price move. Then capacity: his size
  against the pool's TVL.
- Example, a memecoin DLMM LPer (Dec 2026): 95% kept at 1 min, 86% at 5 min. Long holds carry
  the fees; capacity is the limit.

Matched control, not a base rate: same hour (K=25 nearest launches), same venue, same entry
rule (their median lead), same price source; stratify only on PRE-entry activity. Copy test
at a 3 s delay with 1s candles: most profitable snipers fail it.
