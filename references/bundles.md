# Bundles, crews, farms and sides

"Bundle" means several wallets run by one person or one tool. Always look for one: a card
may be several wallets summed, a "trader" may be a crew, a launch may be a farm.

## Linkage tests, strongest first

| Test | What it proves | How |
|---|---|---|
| Same app account | One owner | `profile.platforms` display name / handle equal; Axiom, FOMO, pump.fun, GMGN |
| Co-signing | One keyholder | Wallet A signs B's txs; multi-signer buy txs at launch |
| Money between them | One owner or payer | Transfers, sweeps to one wallet, retired wallet's last transfer names the next |
| Same slot IN and OUT | One operator's multi-wallet | Ahead of the subject only inside his own slot AND sells in his sell slots (19/19). A copier can't precede its leader. |
| Same-second lockstep | Multi-buy (Axiom/GMGN) | Share of last 200 trades with same token, side and second (110/200 = his second wallet). Always 30-80 s behind = a copier. |
| Same tx envelope | One private executor | Group swaps by `(tx.to, maxPriorityFeePerGas, gas)`; a private executor with fixed gas links a holder farm no funder shows |
| Shared first funder | Weak, support only | Kill CEX hot wallets and rails first (labels + fan-out: hundreds of distinct counterparties = rail) |
| CEX deposit address | One exchange account | Solscan tags `Deposit Address`; other people paying him land there too: separate with lockstep |
| Identical tick ranges (LP) | Usually a shared preset | Needs same block and same ladder shape too |

**Not links:** same funder that is a CEX or rail, `…7777` Flap suffix, ÷0.81 buy sizes, same
router (public), same launchpad, one-off co-occurrence, Jupiter route legs, wrapped-SOL ATAs,
one-shot addresses that forward everything within minutes (exchange deposits).

## Card as a set (`scripts/card-sets.mjs`)

1. Build per-wallet stats for the coin up to the post time (`n` closed, `w` wins, `pnl`,
   `cost`, `value`, whatever the card shows).
2. Build linkage edges from the table above.
3. Search singles, then linked groups (every subset of each connected component), then all
   pairs and triples for the record.
4. Report: linked fits (candidates), unlinked fits (count only: arithmetic noise), closest
   linked miss with its gap.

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
