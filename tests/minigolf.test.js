// Mini golf / disc golf: strokes per hole, par per hole, each player's score against par, low total wins.
const { test, eq, load, play } = require("./t.js");
const { SP, def, mod } = load("minigolf");
const NAMES = ["Ann", "Ben", "Cal"];

// Worked example (added by hand): a 9-hole round. Usual par 3; holes 1, 4 and 8 were set to par 2, hole 6 to par 4.
//  hole  par   Ann  Ben  Cal
//   1     2     2    3    1
//   2     3     3    4    3
//   3     3     4    3    2
//   4     2     2    3    2
//   5     3     3    2    3
//   6     4     5    6    4
//   7     3     2    4    3
//   8     2     1    2    2
//   9     3     3    4    3
//  total 25    25   31   23
//  vs par       E   +6   −2       Cal wins.
const HOLES = [[2, 3, 1], [3, 4, 3], [4, 3, 2], [2, 3, 2], [3, 2, 3], [5, 6, 4], [2, 4, 3], [1, 2, 2], [3, 4, 3]];
const PARS = [{ par: 2 }, null, null, { par: 2 }, null, { par: 4 }, null, { par: 2 }, null];
const MINUS = "−";

test("whole 9-hole round: totals, vs par, over, lowest wins", () => {
  const s = SP.status(play(SP, "minigolf", NAMES, { holes: 9 }, HOLES, PARS));
  eq(s.totals, [25, 31, 23]);
  eq(s.sub, ["E", "+6", MINUS + "2"]);
  eq(s.low, true);
  eq(s.over, true);
  eq(s.winners, [2]);
});
test("par per hole: the tapped par, else the usual par from setup", () => {
  const g = play(SP, "minigolf", NAMES, { holes: 9 }, HOLES, PARS);
  eq([0, 1, 5, 7].map((i) => mod.parFor(g, i)), [2, 3, 4, 2]);
  eq(mod.vsPar(g, 0), { holes: 9, strokes: 25, par: 25, diff: 0 });
  const g2 = play(SP, "minigolf", NAMES, { holes: 9, par: 2 }, HOLES);          // usual par 2, nothing tapped: par 18
  eq(SP.status(g2).sub, ["+7", "+13", "+5"]);
});
test("vs par counts only the holes a player has a score on", () => {
  const g = play(SP, "minigolf", NAMES, { holes: 9 }, HOLES.slice(0, 3), PARS);   // par 2 + 3 + 3 = 8
  eq(SP.status(g).sub, ["+1", "+2", MINUS + "2"]);
  SP.ensureRound(g, 3).p[0] = { pts: 2 }; g.rounds[3].r = { par: 2 };            // only Ann has played hole 4
  eq(SP.status(g).sub, ["+1", "+2", MINUS + "2"]);
  eq(mod.vsPar(g, 0).holes, 4); eq(mod.vsPar(g, 1).holes, 3);
  eq(SP.status(play(SP, "minigolf", NAMES, {}, [])).sub, ["", "", ""]);          // nothing before the first hole
});
test("18 holes by default: a 9-hole card is only half way", () => {
  const g = play(SP, "minigolf", NAMES, {}, HOLES, PARS);
  eq(mod.holesOf(g), 18);
  eq(SP.status(g).over, false);
  eq(def.meta(g, SP.status(g)), "Hole 10 of 18 · par 3");
});
test("the small line shows the hole and its par", () => {
  const g = play(SP, "minigolf", NAMES, { holes: 9 }, HOLES.slice(0, 5), PARS);
  eq(def.meta(g, SP.status(g)), "Hole 6 of 9 · par 3");     // hole 6's par has not been tapped yet in this game
  SP.ensureRound(g, 5).r = { par: 4 };
  eq(def.meta(g, SP.status(g)), "Hole 6 of 9 · par 4");
});
// British Minigolf Association Competition Rules (January 2026), 3.3.1, read 2026-12-15:
// every stroke counts; a ball not holed after six strokes stops there and the hole scores seven.
test("stroke limit 7 (minigolf competition rule): more than six strokes scores 7", () => {
  const rows = [[2, 9, 7], [3, 6, 8]];
  const s = SP.status(play(SP, "minigolf", NAMES, { holes: 9, cap: 7 }, rows));
  eq(s.totals, [5, 13, 14]);                                             // Ben 7 + 6, Cal 7 + 7
  eq(s.sub, [MINUS + "1", "+7", "+8"]);
  const g = play(SP, "minigolf", NAMES, { holes: 9, cap: 7 }, rows);
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "7", s: "max" });
  eq(def.cell(g.rounds[0], 0, g, 0), { t: "2", s: "" });
});
test("no stroke limit by default (disc golf has none: PDGA 808 counts every throw)", () => {
  eq(SP.newGame("minigolf", NAMES).opts.cap, 0);
  eq(SP.status(play(SP, "minigolf", NAMES, { holes: 9 }, [[2, 9, 7]])).totals, [2, 9, 7]);
});
test("par text", () => {
  eq([0, 3, -2, 12].map(mod.parText), ["E", "+3", MINUS + "2", "+12"]);
});
test("a hole in one on every hole is still a real score", () => {
  eq(SP.status(play(SP, "minigolf", ["Ann"], { holes: 9 }, HOLES.map(() => [1]))).sub, [MINUS + "18"]);
});
