// Nertz: +1 for each card played to the middle, -2 for each card left in the Nertz pile, play to 100.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("nertz");

// Worked example (added by hand): a whole game to 100, 4 players, 13-card Nertz piles. "22/0" = 22 to the middle, 0 left.
// Hand   Ann           Ben           Cal            Dee
//  1     22/0 = 22     15/4 =  7      9/7 =  -5     18/2 =  14
//  2     12/5 =  2     25/0 = 25     14/3 =   8     10/6 =  -2
//  3     20/1 = 18     17/2 = 13     24/0 =  24      8/9 = -10
//  4     26/0 = 26     11/5 =  1     16/2 =  12     13/4 =   5
//  5     19/0 = 19     21/1 = 19      6/8 = -10     15/3 =   9
//   after 5 hands: 87 / 65 / 29 / 16
//  6     23/0 = 23     14/3 =  8     18/1 =  16     12/5 =   2
// totals      110           73             45             18      Ann passes 100 in hand 6 and wins
const C = (mid, left) => (left ? { mid, left } : { mid });       // whoever called Nertz leaves the pile box empty
const GAME = [
  [C(22, 0), C(15, 4), C(9, 7), C(18, 2)], [C(12, 5), C(25, 0), C(14, 3), C(10, 6)], [C(20, 1), C(17, 2), C(24, 0), C(8, 9)],
  [C(26, 0), C(11, 5), C(16, 2), C(13, 4)], [C(19, 0), C(21, 1), C(6, 8), C(15, 3)], [C(23, 0), C(14, 3), C(18, 1), C(12, 5)],
];
const NAMES = ["Ann", "Ben", "Cal", "Dee"];

test("worked game: each hand's score", () => {
  const g = play(SP, "nertz", NAMES, {}, GAME);
  eq(GAME.map((_, i) => SP.roundScores(def, g, i)), [[22, 7, -5, 14], [2, 25, 8, -2], [18, 13, 24, -10], [26, 1, 12, 5], [19, 19, -10, 9], [23, 8, 16, 2]]);
});
test("worked game: 87 is not enough after 5 hands; over at 110 after hand 6", () => {
  const s5 = SP.status(play(SP, "nertz", NAMES, {}, GAME.slice(0, 5)));
  eq(s5.totals, [87, 65, 29, 16]); eq(s5.over, false); eq(s5.leaders, [0]);
  const s6 = SP.status(play(SP, "nertz", NAMES, {}, GAME));
  eq(s6.totals, [110, 73, 45, 18]); eq(s6.over, true); eq(s6.winners, [0]);
});
test("one card: +1 in the middle, -2 in the pile; a full pile of 13 costs 26", () => {
  eq(mod.handScore(1, 0), 1); eq(mod.handScore(0, 1), -2); eq(mod.handScore(0, 13), -26);
  eq(mod.handScore(30, undefined), 30); eq(mod.handScore(undefined, undefined), 0);
});
test("an entered 0 in the middle counts as entered; an empty pile box is 0", () => {
  const g = play(SP, "nertz", ["Ann", "Ben"], {}, [[{ mid: 0, left: 13 }, { mid: 31 }]]);
  eq(SP.roundComplete(def, g, 0), true);
  eq(SP.status(g).totals, [-26, 31]);
  SP.ensureRound(g, 1).p[0] = { left: 4 };
  eq(SP.cellFilled(def, g, 1, 0), false);
});
test("the target is checked at the end of a hand, and two can pass it together", () => {
  const g = play(SP, "nertz", ["Ann", "Ben"], { target: 50 }, [[C(30, 0), C(28, 1)]]);
  SP.ensureRound(g, 1).p[0] = C(25, 0);                   // Ann is on 55 but Ben's hand is not entered yet
  eq(SP.status(g).over, false);
  g.rounds[1].p[1] = C(31, 0);                            // Ben 26 + 31 = 57
  const s = SP.status(g);
  eq(s.totals, [55, 57]); eq(s.over, true); eq(s.winners, [1]);
});
test("boxes show the hand's score and what the pile cost", () => {
  const g = play(SP, "nertz", NAMES, {}, GAME);
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "7", s: "−8" });
  eq(def.cell(g.rounds[0], 0, g, 0), { t: "22", s: "" });
  ok(def.options[0].def === 100);
});
