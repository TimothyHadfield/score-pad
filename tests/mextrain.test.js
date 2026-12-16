// Mexican Train: one round per double, pips left, low total wins.
const { test, eq, load, play } = require("./t.js");
const { SP, def, mod } = load("mextrain");
const NAMES = ["Ann", "Ben", "Cal"];

// Worked example (added by hand): a whole double-12 game, 13 rounds, three players. Entered = pips left in hand.
//  start   Ann        Ben        Cal
//  12-12     0 =   0   34 =  34   57 =  57
//  11-11    18 =  18    0 =  34   42 =  99
//  10-10    25 =  43   61 =  95    0 =  99
//   9-9      0 =  43   12 = 107   30 = 129
//   8-8     44 =  87    7 = 114    0 = 129
//   7-7      9 =  96    0 = 114   23 = 152
//   6-6      0 =  96   28 = 142   15 = 167
//   5-5     31 = 127   16 = 158    0 = 167
//   4-4      6 = 133    0 = 158   48 = 215
//   3-3      0 = 133   19 = 177   11 = 226
//   2-2     13 = 146    0 = 177   27 = 253
//   1-1     22 = 168    5 = 182    0 = 253
//   0-0      0 = 168    8 = 190   14 = 267      Ann wins with the lowest total.
const GAME = [[0, 34, 57], [18, 0, 42], [25, 61, 0], [0, 12, 30], [44, 7, 0], [9, 0, 23], [0, 28, 15], [31, 16, 0], [6, 0, 48], [0, 19, 11], [13, 0, 27], [22, 5, 0], [0, 8, 14]];

test("whole double-12 game: totals, over after 13 rounds, lowest wins", () => {
  const s = SP.status(play(SP, "mextrain", NAMES, {}, GAME));
  eq(s.totals, [168, 190, 267]);
  eq(s.low, true);
  eq(s.over, true);
  eq(s.winners, [0]);
});
test("not over after 12 rounds; running totals", () => {
  const s = SP.status(play(SP, "mextrain", NAMES, {}, GAME.slice(0, 12)));
  eq(s.totals, [168, 182, 253]);
  eq(s.over, false);
  eq(s.round, 12);
});
test("row labels are the starting doubles, 12-12 down to 0-0", () => {
  const g = play(SP, "mextrain", NAMES, {}, []);
  eq([0, 1, 11, 12].map((i) => def.rowLabel(i, g)), ["12-12", "11-11", "1-1", "0-0"]);
  eq(mod.startDouble(g, 12), 0);
  eq(mod.startDouble(g, 13), -1);
});
test("the set option changes the number of rounds and the labels", () => {
  const g9 = play(SP, "mextrain", NAMES, { set: 9 }, GAME.slice(0, 10));
  eq(mod.roundsFor(g9), 10);
  eq(def.rowLabel(0, g9), "9-9"); eq(def.rowLabel(9, g9), "0-0");
  eq(SP.status(g9).over, true);
  eq(SP.status(g9).totals, [133, 177, 226]);
  const g15 = play(SP, "mextrain", NAMES, { set: 15 }, GAME);
  eq(mod.roundsFor(g15), 16);
  eq(def.rowLabel(0, g15), "15-15");
  eq(SP.status(g15).over, false);                       // 13 of 16 rounds
  eq(mod.roundsFor(play(SP, "mextrain", NAMES, { set: "12" }, [])), 13);   // a stored "12" still means 12
});
test("the small line names the double the next round starts on", () => {
  const g = play(SP, "mextrain", NAMES, {}, GAME.slice(0, 3));
  eq(def.meta(g, SP.status(g)), "Starts on the double 9");
});
test("a tie for lowest shows both", () => {
  eq(SP.status(play(SP, "mextrain", NAMES, {}, [[10, 0, 4], [0, 10, 9]])).leaders, [0, 1]);
});
