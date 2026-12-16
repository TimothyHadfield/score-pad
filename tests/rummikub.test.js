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
// The publisher's own sample score table (rummikub.com rules PDF 2600-English-1.pdf, "Sample score table", read 2026-12-15):
//           A     B     C     D
// Game 1  +24    -5   -16    -3     racks 0, 5, 16, 3
// Game 2   -6   -11   +22    -5     racks 6, 11, 0, 5
// Game 3  -32   -13    -2   +47     racks 32, 13, 2, 0
// Total   -14   -29    +4   +39
const SAMPLE = [[0, 5, 16, 3], [6, 11, 0, 5], [32, 13, 2, 0]];
test("publisher's sample score table: every game and the totals", () => {
  eq(mod.rummikubRound(SAMPLE[0]), [24, -5, -16, -3]);
  eq(mod.rummikubRound(SAMPLE[1]), [-6, -11, 22, -5]);
  eq(mod.rummikubRound(SAMPLE[2]), [-32, -13, -2, 47]);
  eq(SP.status(play(SP, "rummikub", NAMES, { win: "games" }, SAMPLE)).totals, [-14, -29, 4, 39]);
});
test("publisher's rule: most games won wins; equal games go to the higher score", () => {
  // Sample table: A, C and D won one game each, so the highest score (D, +39) is ahead.
  const s = SP.status(play(SP, "rummikub", NAMES, { win: "games" }, SAMPLE));
  eq(mod.gamesWon(play(SP, "rummikub", NAMES, { win: "games" }, SAMPLE)), [1, 0, 1, 1]);
  eq(s.leaders, [3]);
  // Added by hand: Ann wins two small games (+5, +4), Ben one big one (+60). Totals Ann -51, Ben +51.
  const g = play(SP, "rummikub", ["Ann", "Ben"], { win: "games" }, [[0, 5], [0, 4], [60, 0]]);
  eq(SP.status(g).totals, [-51, 51]);
  eq(mod.gamesWon(g), [2, 1]);
  eq(SP.status(g).leaders, [0]);                       // Ann: more games won, although behind on points
  eq(SP.status(g).sub, ["Won 2", "Won 1"]);
  eq(SP.summarize(g, 1).winners, [0]);                 // what History records
});
test("option Top score: the highest total is ahead, as many tables play it", () => {
  const g = play(SP, "rummikub", ["Ann", "Ben"], { win: "score" }, [[0, 5], [0, 4], [60, 0]]);
  eq(SP.status(g).leaders, [1]);
});
test("a new game uses the publisher's rule; a game saved before the option existed keeps top score", () => {
  eq(SP.newGame("rummikub", ["Ann", "Ben"]).opts.win, "games");
  const old = play(SP, "rummikub", ["Ann", "Ben"], {}, [[0, 5], [0, 4], [60, 0]]);
  delete old.opts.win;
  eq(SP.status(old).leaders, [1]);
});
test("a round still being typed in counts for nobody", () => {
  const g = play(SP, "rummikub", ["Ann", "Ben", "Cal"], { win: "games" }, [[0, 5, 9], [0, 7, {}]]);
  eq(mod.gamesWon(g), [1, 0, 0]);
});
test("two players", () => {
  eq(SP.status(play(SP, "rummikub", ["Ann", "Ben"], {}, [[0, 17], [44, 0]])).totals, [-27, 27]);
});
