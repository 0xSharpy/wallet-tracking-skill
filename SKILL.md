---
name: wallet-tracking
description: Find, prove and map the wallets behind a trader, caller, PnL card or launch, on Solana, BNB, Robinhood Chain, Elysium, Base/Ethereum or Hyperliquid. Use whenever the user asks "find this guy's wallet", sends a PnL card, Rick/GMGN/Axiom/FOMO/Cove/BasedBot/Zenith card or calendar screenshot, a Discord/Telegram caller, an X handle, a CA to check for bundles, a "who deployed this", "is this a bundle", "find his sides", "who is in before him", "is this wallet worth copying", a GMGN leaderboard link, or "who should I track". Uses GMGN from a browser tab (its search, app-account names, trade tape, traders, funders, activity), the chains' public RPCs, and free tools (fxtwitter, Solscan, Dexscreener, GeckoTerminal, pump.fun profiles). Every card and every wallet is tested as a possible bundle of several wallets. Ends with a written case file: the wallets, how sure, the proof, what was tested and what is not settled.
argument-hint: "<card image | @handle | discord user | CA | wallet> [chain]"
---

# Wallet tracking

The user sends a screenshot, a handle or a CA and wants a wallet: proven, with its sides
and the bundles it trades behind. Do it the same way every time.

Detail lives in `references/`, code in `scripts/`. Read the reference for the chain and
card type before starting.

**Local add-on.** If a `local.md` sits next to this file, read it first. It is gitignored
and holds the user's own setup: where results land and how they are published, which
group chats to read and how, private RPC keys, and past cases.

| Read | When |
|---|---|
| `references/gmgn.md` | Always. Every endpoint, its quirks, how to run it |
| `references/chains.md` | Always, the section for the chain |
| `references/cards.md` | A screenshot of a card, calendar or chart |
| `references/bundles.md` | Always. Bundle, crew, farm and sides tests |
| `references/vetting.md` | A leaderboard, a tracker list, "who should I track", "is this worth copying" |
| `references/sources.md` | Identity outside GMGN: X, Discord, Telegram, pump.fun, CEX labels |
| `references/deliverable.md` | Writing the case file and the closing message |

## The five rules that decide every case

1. **Name before numbers.** An app account that names the wallet (GMGN X binding, Axiom /
   pump.fun / FOMO display name, a pump.fun profile, a co-signature, money moving between
   them) is proof. Arithmetic alone never is. Try the name routes first; they take minutes.
2. **Every card may be a bundle.** Terminals (Axiom, GMGN, FOMO, BasedBot, Padre, Zenith)
   sum several wallets into one card. Test wallet SETS before saying nothing fits, and say
   how many sets were tested.
3. **A set counts only if it is linked.** Linked = same app account, same-second/same-slot
   buys that also sell together, shared non-CEX funder, money or co-signing between them,
   same private executor and gas envelope. Unlinked wallets that add up to the card are
   noise: with hundreds of wallets, dozens of triples always fit. Report that count.
4. **Prove uniqueness, don't stop at a fit.** Sieve the whole field (every holder or
   trader the card's constraints allow), show the runner-up, and say why it loses.
5. **Say what is not settled.** "Possible lead, counts don't match" is a finished answer.
   Never force a fit. Name the one thing that would settle it (usually a question for him
   to ask in the group).

## Workflow

### 0. Intake (2 minutes)
- Write down every number on the card and every word of its chrome (bot name, ref link,
  "realized only", date, invite code, the 4+4 address characters a GMGN card prints).
- Pin the post time to the second: fxtwitter `/2/profile/<h>/statuses` for X, Rick's
  "first @ X" or the message time for Discord/Telegram (WIB). Closes after the post
  cannot be on the card.
- Pin the coin: the card's ticker, then `search_v3?chain=<c>&q=<ticker>`; same-name
  copycats are common, so take the one the thread is about and say so.
- Work out what the card's numbers MEAN for that terminal (`references/cards.md`).
  Realized only? Account total? Gross or net of fees? Which FX rate?

### 1. Identity pass (GMGN + free tools)
- `search_v3?chain=<each chain>&q=<X handle | Discord username | display name | old handle>`.
  Search the Discord USERNAME (autocomplete shows it), and the X handle before a rename.
- On the coin's tape and traders, filter for `maker_platform_handle`,
  `maker_twitter_username`, `twitter_username` matching the person.
- `wallet_common_stat/<chain>/<w>` → `profile.platforms[]` (app, display name, handle,
  linked X) and `fund_from_address`. A login wallet often FUNDED the trading wallet.
- pump.fun profile page, fxtwitter bio/links, Discord profile links (fomo.family, etc.).
- One FOMO account = one wallet per chain with the same `platform_handle`. An Axiom
  account can hold SEVERAL EVM wallets. Each is one address across the EVM chains, and one of
  them is its Hyperliquid account. Finding one is not finding them all: run the lockstep and
  funding tests from it.

### 2. Rebuild the tape
- GMGN `token_trades` (50 rows a page, follow `next`, CA lower-case) from launch to the
  post time, or the chain's own logs when GMGN can't reach t0 or the venue is LP/V4.
- Per wallet: cost in, proceeds out, balance, first and last trade, slot/second of each.
- Value at the right price: the pool's own price in that block, from the DENSEST pool.
  Check against GMGN 1m candles at three or four times.

### 3. Solve the card
- Single wallets first, with the card's independent equations (invested ÷ native = native
  price at that minute; position ÷ balance = token price; PnL% is quote-price free).
- Then sets (`scripts/card-sets.mjs`): every linked group from `references/bundles.md`,
  plus all pairs/triples for the record. Keep only linked sets as candidates.
- Sieve the field to the card's bands and print the top five with the gap to the card.

### 4. Map the person (the standing ask)
- **Sides:** money pass (first funder, transfers out, co-signers, sweeps, CEX deposit
  address as a cluster key), same-slot in-and-out wallets, GMGN name search on every chain.
- **Coins he launches:** run the launch test (`references/bundles.md`) on every side wallet,
  early. The created count on the main alone hides it, because the launches sit on the sides.
- **Bundles he trades behind:** for his tokens, who was in before him, clustered on exact
  shared (token, block/slot) pairs; drop contracts and chain-wide bots; score each bundle
  by what HE made following it, not by the bundle's own book. Name the best one.
- **Timezone** if useful: quietest 7-hour window of his tx hours.

### 5. Deliver
- `references/deliverable.md`: the case file. If `local.md` names a registry or a site
  to publish to, follow it there.
- Closing message: the wallet(s) with how sure, the proof in one line each, what was
  tested (counts), what is not settled and the one thing that settles it.

## Hard safety rules (these came from real accidents)

- **Discord / Telegram are read-only.** Never type in a composer. Never put `type` and
  `Return` in one batch. Focus search with Ctrl+F, zoom on BOTH the search box and the
  composer before any Return. If anything is sent: stop and tell the user the exact text. Never press bot inline buttons.
- Never navigate or reload the user's Discord/Telegram tabs.
- Never call per-user endpoints with someone else's user id (GMGN `gmgngo/*`), never bulk
  wallet→username maps without asking first. The classifier treats both as unauthorized.
- Never obfuscate output to get past the Chrome extension's address filter.
- Never enter passwords or bypass CAPTCHAs. Keep the user's own details out of every
  request to an outside service.
- Case files name real people next to wallets: keep them private unless the user says
  otherwise.
