// Rummikub: losers score minus their rack, the winner plus the sum of the others'.
const { test, eq, load, play } = require("./t.js");
const { SP, mod } = load("rummikub");
const NAMES = ["Ann", "Ben", "Cal", "Dee"];

// Worked example (added by hand): three rounds, four players. Entered = value of the tiles left on the rack.
//          Ann   Ben   Cal   Dee
// R1 rack    0    23    41     8     Ann out. Cal's 41 = a joker (30) + an 11.   → +72  -23  -41   -8
// R2 rack   15     0     6    52     Ben out.                                    → -15  +73   -6  -52
// R3 rack   31    12     0     4     Cal out.                                    → -31  -12  +47   -4
// total                                                                             26   38    0  -64   (adds to 0)
const ROUNDS = [[0, 23, 41, 8], [15, 0, 6, 52], [31, 12, 0, 4]];

test("one round: the winner gets the sum of the losers' racks", () => {
  eq(mod.rummikubRound([0, 23, 41, 8]), [72, -23, -41, -8]);
});
test("whole example: totals and the leader", () => {
  const s = SP.status(play(SP, "rummikub", NAMES, {}, ROUNDS));
  eq(s.totals, [26, 38, 0, -64]);
  eq(s.leaders, [1]);
  eq(s.totals.reduce((a, b) => a + b, 0), 0);
  eq(s.over, false);                                   // open-ended: the table decides when to stop
});
test("running totals after two rounds", () => {
  eq(SP.status(play(SP, "rummikub", NAMES, {}, ROUNDS.slice(0, 2))).totals, [57, 50, -47, -60]);
});
test("a round half entered: losers already count, the winner has what is entered so far", () => {
  eq(mod.rummikubRound([0, 23, null, null]), [23, -23, 0, 0]);
  eq(mod.rummikubRound([null, 23, null, 8]), [0, -23, 0, -8]);      // nobody has entered 0 yet: no winner yet
});
test("pool ran out, nobody went out: lowest rack wins, the others lose the difference", () => {
  // racks 12, 5, 30, 9: Ben (5) wins. Ann -7, Cal -25, Dee -4, Ben +36.
  eq(mod.rummikubRound([12, 5, 30, 9]), [-7, 36, -25, -4]);
});
test("pool ran out with a tie for lowest: the tied players split the sum", () => {
  eq(mod.rummikubRound([5, 5, 30, 9]), [14, 14, -25, -4]);           // 25 + 4 = 29, split 14 each (rounded down)
});
test("two players", () => {
  eq(SP.status(play(SP, "rummikub", ["Ann", "Ben"], {}, [[0, 17], [44, 0]])).totals, [-27, 27]);
});
