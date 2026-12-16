// Scrabble: running totals per turn and the end-of-game tiles-left row.
const { test, eq, load, play } = require("./t.js");
const { SP, mod } = load("scrabble");

// Worked example (added by hand): a whole 2-player game, 14 turns for Ann and 13 for Ben.
// Ann plays first and goes out on her 14th turn; Ben is left holding V, I, I = 4 + 1 + 1 = 6.
//  turn   Ann          Ben
//   1      22 =  22     14 =  14
//   2       9 =  31     72 =  86   (22 + 50 for all seven tiles)
//   3      30 =  61     18 = 104
//   4      16 =  77     27 = 131
//   5       0 =  77     33 = 164   (Ann swaps tiles)
//   6      64 = 141     11 = 175   (14 + 50)
//   7      24 = 165     20 = 195
//   8      13 = 178     39 = 234
//   9      45 = 223      8 = 242
//  10      18 = 241     26 = 268
//  11      36 = 277     15 = 283
//  12      21 = 298     22 = 305
//  13      12 = 310      9 = 314
//  14       7 = 317      -
//  tiles    0  (+6)      6  (-6)
//  final  323          308
const TURNS = [[22, 14], [9, 72], [30, 18], [16, 27], [0, 33], [64, 11], [24, 20], [13, 39], [45, 8], [18, 26], [36, 15], [21, 22], [12, 9], [7]];
const NAMES = ["Ann", "Ben"];

test("running totals before the tiles are counted; the game is not over yet", () => {
  const s = SP.status(play(SP, "scrabble", NAMES, {}, TURNS));
  eq(s.totals, [317, 314]);
  eq(s.over, false);
  eq(s.leaders, [0]);
});
test("whole game: the player who went out gains the other's tiles", () => {
  const g = play(SP, "scrabble", NAMES, {}, TURNS);
  g.finals.left = [0, 6];
  const s = SP.status(g);
  eq(s.totals, [323, 308]);
  eq(s.over, true);
  eq(s.winners, [0]);
});
test("tiles left half entered: only what is entered counts, and the game is not over", () => {
  const g = play(SP, "scrabble", NAMES, {}, TURNS);
  g.finals.left = [null, 6];
  eq(SP.status(g).totals, [317, 308]);
  eq(SP.status(g).over, false);
});
test("four players, one went out: +21, -7, -3, -11", () => {
  eq(mod.tilesLeftScores([0, 7, 3, 11]), [21, -7, -3, -11]);
});
test("nobody went out (everybody passed): each player only loses their own tiles", () => {
  eq(mod.tilesLeftScores([5, 3, 12]), [-5, -3, -12]);
  const g = play(SP, "scrabble", ["Ann", "Ben", "Cal"], {}, [[20, 30, 25], [0, 0, 0], [0, 0, 0]]);
  g.finals.left = [5, 3, 12];
  eq(SP.status(g).totals, [15, 27, 13]);
  eq(SP.status(g).winners, [1]);
});
test("an empty box is not a 0: no going-out bonus until a real 0 is entered", () => {
  eq(mod.tilesLeftScores([null, 7, 3]), [0, -7, -3]);
  eq(mod.tilesLeftScores([0, 7, null]), [7, -7, 0]);
  eq(mod.tilesLeftScores([0, 0, 9]), [0, 0, -9]);        // two zeros: nobody can be the one who went out
});
test("a tie goes to whoever was ahead before the tiles were counted", () => {
  // Ann 100, Ben 96 before; Ben goes out and Ann holds 2: 98 each. Ann was ahead before, so Ann wins.
  const g = play(SP, "scrabble", NAMES, {}, [[60, 50], [40, 46]]);
  g.finals.left = [2, 0];
  const s = SP.status(g);
  eq(s.totals, [98, 98]);
  eq(s.winners, [0]);
  eq(mod.turnTotals(g), [100, 96]);
});
