// Five Crowns: 11 fixed rounds, wild rank per round, low total wins.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("fivecrowns");

// Worked example (added by hand): a whole 11-round game, 3 players. 0 = went out.
// Round (wild)   Ann  Ben  Cal
//  1 (3s)          0    7   23      Ben was left holding a 7; Cal a 10 and a King (10 + 13)
//  2 (4s)         12    0    9
//  3 (5s)          0   31    5
//  4 (6s)         25    8    0
//  5 (7s)          6    0   50      a Joker caught in hand
//  6 (8s)          0   14   11
//  7 (9s)         33    0   20      one wild 9 caught
//  8 (10s)         0   45    7
//  9 (Jacks)      18    9    0
// 10 (Queens)      0   27   62
// 11 (Kings)      41    0   13
// totals         135  141  200      Ann: 12+25+6+33+18+41 = 135. Ben: 7+31+8+14+45+9+27 = 141. Cal: 23+9+5+50+11+20+7+62+13 = 200.
const ROWS = [[0, 7, 23], [12, 0, 9], [0, 31, 5], [25, 8, 0], [6, 0, 50], [0, 14, 11], [33, 0, 20], [0, 45, 7], [18, 9, 0], [0, 27, 62], [41, 0, 13]];
const NAMES = ["Ann", "Ben", "Cal"];

test("worked game: totals after 11 rounds, lowest wins", () => {
  const s = SP.status(play(SP, "fivecrowns", NAMES, {}, ROWS));
  eq(s.totals, [135, 141, 200]);
  eq(s.over, true); eq(s.winners, [0]); eq(s.low, true);
});
test("not over after 10 rounds; the running leader is the lowest", () => {
  const s = SP.status(play(SP, "fivecrowns", NAMES, {}, ROWS.slice(0, 10)));
  eq(s.totals, [94, 141, 187]);                           // Ann 135-41, Ben 141-0, Cal 200-13
  eq(s.over, false); eq(s.leaders, [0]); eq(s.winners, []);
});
test("a tie for the lowest total is shared", () => {
  const rows = ROWS.map((r) => r.slice()); rows[5] = [0, 8, 11];                           // Ben 141 - 14 + 8 = 135
  const s = SP.status(play(SP, "fivecrowns", NAMES, {}, rows));
  eq(s.totals, [135, 135, 200]); eq(s.winners, [0, 1]);
});
test("cards and wild rank for every round", () => {
  eq([0, 1, 7, 8, 9, 10].map((i) => mod.cardsIn(i)), [3, 4, 10, 11, 12, 13]);
  eq(Array.from({ length: 11 }, (_, i) => def.rowLabel(i)), ["3s", "4s", "5s", "6s", "7s", "8s", "9s", "10s", "Js", "Qs", "Ks"]);
  ok(Array.from({ length: 11 }, (_, i) => def.rowLabel(i)).every((l) => l.length <= 6));
});
test("the line under the name follows the round being played", () => {
  const g0 = SP.newGame("fivecrowns", NAMES, {});
  eq(def.meta(g0, SP.status(g0)), "Round 1 · 3 cards · 3s wild");
  const g8 = play(SP, "fivecrowns", NAMES, {}, ROWS.slice(0, 8));
  eq(def.meta(g8, SP.status(g8)), "Round 9 · 11 cards · Jacks wild");
  const g11 = play(SP, "fivecrowns", NAMES, {}, ROWS);
  eq(def.meta(g11, SP.status(g11)), "Round 11 · 13 cards · Kings wild");
});
test("dealer moves one seat each round", () => {
  eq(SP.status(play(SP, "fivecrowns", NAMES, {}, ROWS.slice(0, 4))).dealer, 1);
});
