# Score Pad: project rules

Live: https://timothyhadfield.github.io/score-pad/ · Repo: https://github.com/TimothyHadfield/score-pad

Score sheets for games played in person. The phone keeps and adds the score; it never plays the game. Read `progress.md` first (START HERE), then `direction.md` (Tim's words).

- Static GitHub Pages site (branch `main`, root), no build step, $0. Plain UMD scripts loaded by `index.html` (order matters), shared by the browser and the node tests.
- **One file per sheet** in `js/sheets/`, registered with `ScorePad.add({...})`. The shell (`js/ui.js`) never names a sheet. How to add one: `docs/adding-a-sheet.md`.
- `js/core.js` is pure (no DOM): registry, totals, who is winning, undo snapshots. Keep it that way; the tests load it with `require`.
- Data: one localStorage key `scorePad:v1` through `js/store.js` (try/catch). Never change the shape in a way that drops a saved or finished game; add fields only.
- After changing any JS/CSS: bump `VERSION` in `js/store.js`, every `?v=` in `index.html`, and `data-version` on the pwa.js tag.
- `sw.js`, `js/pwa.js` and `tools/make-icons.mjs` are unchanged copies of `../_pwa/`. Never edit them here; re-copy. (The `_table` kit is not used: a score sheet has no card table.)
- `node tools/ui-sweep.mjs <url> <shots folder> [--desktop] [--extras]` opens every sheet headlessly and reports overflow, console errors and whether totals + thumb area are on screen (take a browser slot first).
- Tests: `node tests/run.js` (all sheets, a few seconds) or `node tests/<sheet>.test.js`. Each sheet has a fully worked real example checked against its rules source; every new test is seen failing first.
- Rules: a sheet's "?" names its source. Commercial games get scoring categories and arithmetic only: no artwork, logos, card lists or rulebook wording.
- UI: no page scroll, bottom tabs on phone, side rail on laptop, 1–3 word labels, "?" for explanations, choices in the setup screen or Settings. Check at 393 px and laptop width with `~/.claude/tools/phone-view.mjs`.
- Tim's global rules apply: no permission prompts, explicit `git add` paths, nothing inside `.claude` folders, no browser dialogs (`confirm`/`prompt`).
