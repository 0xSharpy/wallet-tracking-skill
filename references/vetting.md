# Vetting traders: a leaderboard, a tracker list, "is this one worth following"

A leaderboard ranks wallets by profit. "Worth following" is a different question: most names on
a board make money, and nearly all of them lose money for whoever copies them. In one sweep
(Robinhood Chain, Dec 2026, 356 wallets, 125 copy-tested) two traders stayed ahead three seconds
late without their three best coins, each by under 1% a coin. Thirty seconds late, none did.

## 1. Build the field

- The board: `references/gmgn.md`, "Leaderboards". Sort it several ways and read several tags,
  because each sort shows a different top 100.
- The user's own list: their signed-in Chrome, or the copy a signed-out browser still holds
  (same section). Give its date; it may be months old. Names and follows are stored apart: in one list 30 of 164 names
  had no follow, so check before telling anyone to remove a wallet.
- Drop what is not a trader: bridge wallets, routers, liquidity providers (their "buys" feed pools).

## 2. Score the person, not the wallet

- Find the side wallets first (`bundles.md`), then pool them. Public wallets showed a quarter to
  a half of the real profit in three cases, and about twice the real profit in two others.
- Use your own ledger over a fixed window (30 days): swap fees and token tax in, transfers between
  the person's own wallets out.
- Look both ways. A person whose named wallets lose can be earning in a hidden set: one lost $1.8K in public on 21
  coins while three unnamed wallets made $16K on eight.
- **Count what they still hold at today's price**, and at zero when the market is gone
  (liquidity under about $200). Skip this and a wallet that keeps its losers, or a launcher stuck
  with its own dead coins, looks like a steady winner. One price feed is not enough to call a coin dead: look it up
  on Dexscreener and GeckoTerminal too. The reverse also happens, a price with $0 left in the pool.
- Report coins, net, **net without the three best coins**, win rate, green days out of days
  traded, the four weeks separately, median hold, and average size.
- Test everyone who is ahead without their best three, however small. The survivors were not the
  names at the top of the board.

## 3. The copy test

- Re-price every buy and sell from the chain at the block 1, 3 and 30 seconds later, with fees,
  token tax and the price impact of the follower's own order ($100, then $300).
- Run it two ways: a scaled mirror of every trade, and "sell the same percentage of the holding",
  which is what copy bots do. Thin winners pass one and fail the other.
- Say how much of the money could be re-priced. Under 70%, the result is a best case.
- Split it into halves by date. A wallet that copied well in the older half and not in the newer
  one has been found by others.
- With a hundred traders tested, a 1% edge can be luck. Say so. Run the finalists again on a window that ends a day
  later: in one sweep both traders that had passed no longer passed the strict test both ways.
- Check it against real bots: who buys within 8 s of them on 20% or more of their coins, and what
  did that bot make on those coins?

## 4. Are the followers the exit

- Price 0.5, 3, 10 and 30 s after their first buy, other people's dollars in the first 3 s, and
  the price 3 and 30 s after their sells. If the price is up 20% half a second after the entry,
  nobody can follow, whatever the win rate.
- Hidden exits: `bundles.md`, "Hidden exit wallets".
- Referral income: one address paying many of the board's known names regularly is probably the
  app's referral payer. Compare that income with their trading profit.
- The launch test (`bundles.md`) on every finalist and on anything near the top of the board.

## 5. Verdicts

Use a small fixed set, and say what to do: track as an alert, watch first, alert only (a fast sniper
tells you which launch is live), good but copying loses, farms followers, launches its own coins,
not a trader, not active. Slow holds (hours) are the only ones a person can act on. Give each alert a
minimum size taken from their own trade sizes, or it fires on every small top-up.

## 6. Before it goes out

Let a script write every number in the tables. Then re-derive the ones typed by hand: in one case file
four of them were wrong on the second look (a bot count, a "same second", a coverage share, a sample
size), and all four read perfectly well.
