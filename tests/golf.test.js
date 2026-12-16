// Golf (card game): 9 or 18 holes, entries may be negative, low total wins.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("golf");

// Worked example (added by hand): 9 holes of six-card golf, 4 players.
// Hole 1, Ann's layout as a check on the table (pagat values): columns K/K (0), A/2 (1 - 2 = -1), 7/J (17) = 16.
// Hole   Ann  Ben  Cal  Dee
//  1      16    9   -2   21
//  2       4   12    7    0
//  3      -4   18   10    5
//  4      11    3   25   -1
//  5       0    8    6   14
//  6       7   -3   19    9
//  7      13   10    2   30
//  8       2    6   -2   11
//  9       5   15    8    4
// total   54   78   73   93     Ann 16+4-4+11+0+7+13+2+5. Ben 9+12+18+3+8-3+10+6+15. Cal -2+7+10+25+6+19+2-2+8. Dee 21+0+5-1+14+9+30+11+4.
const ROWS = [[16, 9, -2, 21], [4, 12, 7, 0], [-4, 18, 10, 5], [11, 3, 25, -1], [0, 8, 6, 14], [7, -3, 19, 9], [13, 10, 2, 30], [2, 6, -2, 11], [5, 15, 8, 4]];
const NAMES = ["Ann", "Ben", "Cal", "Dee"];

test("worked game: 9 holes, minus scores included, lowest wins", () => {
  const s = SP.status(play(SP, "golf", NAMES, {}, ROWS));
  eq(s.totals, [54, 78, 73, 93]);
  eq(s.over, true); eq(s.winners, [0]); eq(s.low, true);
});
test("not over after 8 holes", () => {
  const s = SP.status(play(SP, "golf", NAMES, {}, ROWS.slice(0, 8)));
  eq(s.totals, [49, 63, 65, 89]); eq(s.over, false); eq(s.leaders, [0]);
});
test("a total below zero leads", () => {
  const s = SP.status(play(SP, "golf", ["Ann", "Ben"], {}, [[3, -2], [1, -4]]));
  eq(s.totals, [4, -6]); eq(s.leaders, [1]);
});
test("18 holes when chosen: 9 holes is only half way", () => {
  const g = play(SP, "golf", NAMES, { holes: 18 }, ROWS);
  eq(SP.status(g).over, false);
  eq(def.meta(g, SP.status(g)), "Hole 10 of 18");
  const s = SP.status(play(SP, "golf", NAMES, { holes: 18 }, ROWS.concat(ROWS)));
  eq(s.totals, [108, 156, 146, 186]); eq(s.over, true); eq(s.winners, [0]);
});
test("ties share the win; the hole count falls back to 9", () => {
  const rows = ROWS.map((r) => r.slice()); rows[2] = [-4, 0, 10, 5]; rows[8] = [5, 9, 8, 4];   // Ben 78 - 18 - 6 = 54
  eq(SP.status(play(SP, "golf", NAMES, {}, rows)).winners, [0, 1]);
  eq(mod.holes({ opts: {} }), 9); eq(mod.holes({ opts: { holes: 18 } }), 18); eq(mod.holes({ opts: { holes: 7 } }), 9);
});
test("the pad allows a minus entry and the dealer moves each hole", () => {
  ok(def.fields[0].neg === true);
  eq(SP.status(play(SP, "golf", NAMES, {}, ROWS.slice(0, 5))).dealer, 1);
  const g = SP.newGame("golf", NAMES, {});
  eq(def.meta(g, SP.status(g)), "Hole 1 of 9");
});
