# Score Pad: chat log

One entry per session, newest first.

## 2026-12-30: new-user test fixes (builder, briefed by the portfolio manager)
- Found by the tester: Next with nothing typed, then Undo, deleted the previous player's real score; Back with help open left the game; "yahtzee" found nothing.
- Cause: only typed scores went on the undo list, so Undo skipped the empty Next and took back the score before it. Pop-ups had no history entry.
- Fixed as in progress.md. An empty Next is not stored as a 0. `tests/ui.browser.mjs` failed on the old code at both sizes, passes now; `node tests/run.js` green.

## 2026-12-15: rules check and two new sheets (builder "rules", briefed by the portfolio manager)
- Brief: check the scoring of 12 sheets against the maker's rulebook or the governing body's rules at the source, fix what is wrong with a test seen failing first, put the link and date in each "?" and in `docs/rules-check.md`; then add sheets from a list as time allows.
- Wrong and fixed: Rummikub's overall winner (most rounds won, then score), Rook calling a level game over. Added: Mini golf 7-stroke option, four help lines, source links and dates on all 12, published worked examples as tests for bowling (USBC sample 180, bowl.com 150) and the darts checkout table.
- No bug found in the other nine. Pickleball could not be read at the source (site would not load).
- New: Gin Rummy and Euchre sheets (Bicycle's rules), Yacht link under "Has its own page".
- Shipped as `09f1b02` (version 2026-12-15c) and `efd5434` (version 2026-12-15d), both confirmed live by curl; live sweep at phone width clean for the five sheets with visible changes.
- Not done: the other twelve sheets on the list (time), real iPhone.

## 2026-12-15: first build (builder, briefed by the portfolio manager)
- Tim's ask: "having like score calculators for in-person games of various sorts that just help and aren't used as the game themselves might be good."
- Built and shipped: the shell, Any game, 19 game sheets, History with per-player stats, Settings with export / import. Details and the verification list are in progress.md.
- How: core + store + shell written by one builder; the 19 sheets written by four helper builders in their own worktrees from one shared contract (`docs/adding-a-sheet.md`), merged into `build`, pushed as `main`.
- Found and fixed while looking at screenshots: Start button below the fold on the setup screen (now a sticky footer); toast covered the thumb buttons (moved to the top) and stretched full height on a laptop (a leftover `bottom` rule); Darts Cricket board needed a scroll to see Bull (rows tightened); long field-chip rows now keep the active chip in view and wrap on a laptop.
- Dropped: the `_table` kit copy (unused) and an unused "keep awake" setting.
- Not done: Hub card (Hub repo off limits), real-iPhone check, pwa-check, rules for mini golf and volleyball checked online.
