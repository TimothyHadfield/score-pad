# Score Pad: chat log

One entry per session, newest first.

## 2026-12-15: first build (builder, briefed by the portfolio manager)
- Tim's ask: "having like score calculators for in-person games of various sorts that just help and aren't used as the game themselves might be good."
- Built and shipped: the shell, Any game, 19 game sheets, History with per-player stats, Settings with export / import. Details and the verification list are in progress.md.
- How: core + store + shell written by one builder; the 19 sheets written by four helper builders in their own worktrees from one shared contract (`docs/adding-a-sheet.md`), merged into `build`, pushed as `main`.
- Found and fixed while looking at screenshots: Start button below the fold on the setup screen (now a sticky footer); toast covered the thumb buttons (moved to the top) and stretched full height on a laptop (a leftover `bottom` rule); Darts Cricket board needed a scroll to see Bull (rows tightened); long field-chip rows now keep the active chip in view and wrap on a laptop.
- Dropped: the `_table` kit copy (unused) and an unused "keep awake" setting.
- Not done: Hub card (Hub repo off limits), real-iPhone check, pwa-check, rules for mini golf and volleyball checked online.
