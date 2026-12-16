# Adding a score sheet

One file per sheet in `js/sheets/<id>.js`, plus `tests/<id>.test.js`. The shell (`js/ui.js`) and the registry (`js/core.js`) are never edited for a new sheet.

1. Write `js/sheets/<id>.js` (template below). It calls `ScorePad.add({...})`.
2. Add one `<script src="js/sheets/<id>.js?v=...">` line in `index.html` next to the others (skip if a stub file with that name is already listed).
3. Write `tests/<id>.test.js` with a **fully worked real example** whose numbers come from the rulebook or were added by hand, and say which in a comment. Watch it fail first (break the scoring line, run, restore).
4. `node tests/run.js` must pass. Bump the version (see CLAUDE.md).

A sheet holds **scoring categories and arithmetic only**. For a commercial game the game's name is the sheet's label and nothing else from the product goes in: no artwork, logos, card lists or rulebook wording. Help text is our own short words. Name the rules source in `source`.

## Template (rounds kind: rounds down, players across)

```js
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  SP.add({
    id: "golf", name: "Golf", group: "card", order: 30,   // group: any | card | board | dice | yard
    blurb: "9 holes, low score wins",                     // one short line in the list
    players: [2, 8],              // min, max columns
    side: "Player",               // or "Team" (columns are teams; the setup screen says Teams)
    rowWord: "Hole",              // "Round" by default
    low: true,                    // lowest total wins. May be a function (game) => bool
    fixedRounds: 9,               // 0 or missing = open-ended. May be (game) => number
    dealer: true,                 // a dealer marker that moves one seat each full round. May be (game) => bool
    turns: false,                 // true = the column being entered is marked as "whose turn"
    fields: [                     // what is entered for each player each round. May be (game) => [...]
      { key: "pts", label: "Points", type: "num", max: 999, neg: false, quick: [-5, -1, 1, 5] },
      // add optional: true to a num field that may stay empty (the round still counts as complete without it)
      // { key: "done", label: "Phase done", type: "check" },
      // { key: "how", label: "Went out", type: "seg", choices: [["", "No"], ["out", "Out"]] },
    ],
    roundFields: [                // one value for the whole round (tap only)
      // { key: "out", label: "Went out", type: "player" },      // value = column index
      // { key: "mode", label: "Deal", type: "seg", choices: [[1, "Single"], [2, "Double"]] },
    ],
    finals: [                     // end-of-game rows under the rounds: entered count x mult per player. May be (game) => [...]
      // { key: "rows", label: "Rows", mult: 2, max: 5 },
    ],
    options: [                    // asked on the setup screen, stored in game.opts
      // { key: "target", label: "Play to", type: "num", def: 100, max: 9999, help: "why, not what" },
      // { key: "deck", label: "Jokers", type: "seg", choices: [["no", "No"], ["yes", "Yes"]], def: "no" },
      // { key: "x", label: "Something", type: "switch", def: false },
    ],
    // ---- all optional from here ----
    rowLabel: (i, game) => String(i + 1),               // short label at the left of row i (6 characters or fewer)
    score: (round, game, i) => round.p.map((c) => SP.n(c.pts)),   // points for the round, one number per column
    cell: (round, p, game, i) => ({ t: "12", s: "✓" }),  // what a filled box shows (t) and a small mark (s); default = score
    totals: (game) => [/* one number per column */],     // replaces "sum of rounds + finals"
    finalScore: (game) => [/* per column */],            // replaces "count x mult" for the finals rows
    over: (game, totals, doneRounds) => false,           // replaces "fixedRounds reached, or somebody reached opts.target"
    winners: (game, totals) => [/* column indexes */],   // replaces "best total"
    leaders: (game, totals) => [/* column indexes */],   // who is ahead while the game runs, when that is not "best total" (Rummikub: most rounds won)
    extra: (game, p, totals) => "Phase 4",               // small line under a player's total
    meta: (game, status) => "Hand 4 · 7 cards",          // the small line under the sheet's name
    filled: (round, p, game, i) => true,                 // replaces "the first num field has an entry"
    help: ["Short line.", "Another short line."],        // the "?" sheet, our own words
    helpHTML: (game) => "<table class='mini'>…</table>", // optional extra for the "?" sheet (a scoring table)
    source: "Publisher's rulebook (year) / pagat.com/…",
  });
})(typeof self !== "undefined" ? self : globalThis);
```

### The game object
```js
game = { id, sheet, started, updated, names: ["Ann", "Ben"], opts: { target: 100 },
  rounds: [ { p: [ { pts: 12, done: true }, { pts: 40 } ],   // one object per column: its fields
              r: { out: 1 } } ],                             // the round's own fields
  finals: { rows: [2, null] },                                // finals[key][column]
  firstDealer: 0, x: {} }                                     // x = anything a custom sheet needs
```
- An empty box has **no key** (or null). `0` is a real entry. Always read numbers with `SP.n(v)` (empty → 0) and test for an entry with `SP.has(v)`.
- A game's rule choices live in `game.opts` (never in a global), so a finished game still adds up the same way later.
- `opts.target` (if the sheet has that option) ends the game after the round in which somebody reaches it, unless the sheet gives its own `over`.
- More than three or four fields per player makes a chip row that scrolls sideways on a phone (the shell keeps the active chip in view). Prefer fewer fields.
- A round field (`roundFields`) is tap-only; tapping the chosen value again clears it.
- Helpers on `ScorePad`: `n, has, sum, clamp, best(totals, low), status(game), roundScores(def, game, i), completeRounds(def, game), ensureRound(game, i), esc`.

## Custom kind (the sheet draws its own body: bowling frames, a dart board, a rally counter)

```js
SP.add({
  id: "rally", name: "Rally score", group: "yard", order: 40, kind: "custom",
  players: [2, 2], side: "Player", blurb: "Serve tracker, win by 2",
  options: [...], help: [...], source: "…",
  init(game) { game.x = { pts: [0, 0], server: 0, log: [] }; },
  // Everything the scoreboard shows. Only totals is required.
  status(game) { return { totals: game.x.pts, over: false, winners: [], turn: game.x.server, sub: ["serving", ""], note: "", low: false, round: 0, started: true }; },
  // HTML strings. body scrolls under the scoreboard; entry is the thumb area at the bottom (side panel on a laptop).
  render(game, h) { return { body: "…", entry: "…", meta: "Game to 11" }; },
  // A tap on anything with data-a="name" data-v="value" lands here. Change game.x. Return false if nothing changed,
  // or a string to show as a toast. The shell saves, keeps the undo step and redraws.
  act(game, a, v, h) { if (a === "pt") game.x.pts[+v]++; },
});
```
- `h.esc(text)`, `h.status` (the status above, normalised), `h.names`, `h.pad({ ok: "Enter", neg: false })` = the number pad's HTML. Its keys arrive as `act(game, "key", k)` with k = `"0".."9"`, `"back"`, `"neg"`, `"prev"`, `"ok"`. Keep the typed text in `game.x` and use `SP.typeKey(text, k, { max, neg, len })`. Typing keys are grouped into one undo step.
- Undo is automatic (a snapshot of the game before every `act` that changed the game; an `act` that returns false or changes nothing leaves no undo step). Never keep state outside `game`.
- Toasts show at the top of the screen, so they never cover the thumb area.
- Write user text through `h.esc`. No inline `onclick`; no browser dialogs.
- Put the pure scoring in named functions and export them for the test: `if (typeof module === "object") module.exports = { frameScores };`
- Sheet-only CSS: `css: ".bw-frame{…}"` on the definition (injected once). Prefix class names with the sheet id.

## Classes a sheet may use
`btn` (+ `primary`, `warm`, `ghost`, `sm`, `wide`), `seg` with `<button aria-pressed>`, `chip` (+ `aria-pressed`), `sec` (a filled panel), `muted`, `good`, `bad`, `warm`, `big-num`, `row` (a flex line with gap), `grow`, `table.mini` (right-aligned number table). Colours: `var(--text) --muted --line --card --card-hover --bg --bg-soft --accent --accent-warm --good --bad`. Tap targets at least 40 px; inputs are not needed (use the pad).

## Tests
```js
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("golf");          // mod = the sheet file's module.exports, if any
// play(SP, id, names, opts, rows, roundExtras): rows[i][p] is a number (pts) or a fields object
const g = play(SP, "golf", ["Ann", "Ben"], {}, [[4, 6], [{ pts: 3 }, { pts: 5 }]]);
test("totals", () => eq(SP.status(g).totals, [7, 11]));
```
Run one file with `node tests/golf.test.js`, everything with `node tests/run.js`.

## Looking at it
`node tools/ui-sweep.mjs <url or file:///…/index.html> <shots folder> [--desktop] [--only id,id] [--extras]` opens every sheet in one headless WebKit page at iPhone size (393 x 659), types a few rounds, opens the "?", finishes the game, and reports console errors, sideways overflow and whether the totals and the thumb area are on screen. Take a browser slot first and look at the screenshots it writes.
