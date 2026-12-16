// Azul: placing points minus the floor-line penalty each round (never below 0), then the end-of-game bonuses.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("azul");
const NAMES = ["Ann", "Ben"];

// Worked example (added by hand): a whole 2-player game of five rounds.
// Floor penalty by number of tiles: 1→1, 2→2, 3→4, 4→6, 5→8, 6→11, 7→14.
//        Ann                          Ben
// R1     3, floor 0        =  3       2, floor 3 (-4) → would be -2, stays 0
// R2     7, floor 1 (-1)   =  9       6, floor 0      =  6
// R3    12, floor 0        = 21      10, floor 1 (-1) = 15
// R4     9, floor 2 (-2)   = 28      14, floor 0      = 29
// R5    15, floor 0        = 43      11, floor 4 (-6) = 34
// end   1 row (2) + 1 column (7)     2 rows (4) + 1 color (10)
// final 52                           48        (without the 0 floor in R1 Ben would have 46)
const ROUNDS = [
  [{ pts: 3, floor: 0 }, { pts: 2, floor: 3 }],
  [{ pts: 7, floor: 1 }, { pts: 6 }],
  [{ pts: 12 }, { pts: 10, floor: 1 }],
  [{ pts: 9, floor: 2 }, { pts: 14, floor: 0 }],
  [{ pts: 15 }, { pts: 11, floor: 4 }],
];

// Rules read at the source 2026-12-15 (Azul rulebook, Plan B Games / Next Move: Scoring, End of the game). The floor line
// reads -1 -1 -2 -2 -2 -3 -3, and the rulebook's own example loses 8 for four tiles plus the starting player marker (5 spaces).
test("floor penalty table", () => {
  eq([0, 1, 2, 3, 4, 5, 6, 7].map(mod.floorPenalty), [0, 1, 2, 4, 6, 8, 11, 14]);
  eq(mod.floorPenalty(9), 14);                          // only seven spaces: extra tiles cost nothing more
  eq(mod.floorPenalty(null), 0);
});
test("rounds: running totals, an empty floor box means no floor tiles", () => {
  const g = play(SP, "azul", NAMES, {}, ROUNDS);
  eq(SP.status(g).totals, [43, 34]);
  eq(mod.azulRounds(g).deltas, [[3, 0], [6, 6], [12, 9], [7, 14], [15, 5]]);
});
test("a score never drops below 0", () => {
  const g = play(SP, "azul", NAMES, {}, ROUNDS.slice(0, 1));
  eq(SP.status(g).totals, [3, 0]);
  // later in a game: on 5, places 1, seven floor tiles (-14) → 0, so the round takes away only 5
  const g2 = play(SP, "azul", NAMES, {}, [[{ pts: 5 }, { pts: 4 }], [{ pts: 1, floor: 7 }, { pts: 4 }]]);
  eq(SP.status(g2).totals, [0, 8]);
  eq(mod.azulRounds(g2).deltas[1], [-5, 4]);
});
test("whole game with end bonuses: rows x2, columns x7, colors x10", () => {
  const g = play(SP, "azul", NAMES, {}, ROUNDS);
  g.finals = { rows: [1, 2], cols: [1, 0], colors: [0, 1] };
  const s = SP.status(g);
  eq(s.totals, [52, 48]);
  eq(s.leaders, [0]);
});
test("what a box shows: the round's real change and the floor penalty", () => {
  const g = play(SP, "azul", NAMES, {}, ROUNDS);
  eq(def.cell(g.rounds[1], 0, g, 1), { t: "6", s: "−1" });
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "0", s: "−4" });
  eq(def.cell(g.rounds[2], 0, g, 2), { t: "12", s: "" });
});
test("a tie goes to the player with more complete rows", () => {
  // Ann 20 + 2 rows (4) = 24; Ben 22 + 1 row (2) = 24.
  const g = play(SP, "azul", NAMES, {}, [[{ pts: 20 }, { pts: 22 }]]);
  g.finals = { rows: [2, 1] };
  eq(SP.status(g).totals, [24, 24]);
  eq(mod.azulWinners(g, [24, 24]), [0]);
  g.finals = { rows: [1, 1], cols: [0, 0] };
  eq(mod.azulWinners(g, [22, 24]), [1]);
  eq(mod.azulWinners(g, [24, 24]), [0, 1]);             // still tied: shared
});
test("a round counts as entered once the placing points are in; the floor box is optional", () => {
  const g = play(SP, "azul", NAMES, {}, [[{ pts: 3 }, { pts: 2 }]]);
  eq(SP.completeRounds(def, g), 1);
  ok(def.helpHTML({}).includes("−14"));
});
