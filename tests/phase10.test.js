// Phase 10: points left in hand add up, phases are counted from the ticks, low total wins among those who finished phase 10.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("phase10");

// Worked example (added by hand): a whole 12-hand game, 3 players. Every number is a real hand value
// (1-9 = 5, 10-12 = 10, Skip 15, Wild 25, so always a multiple of 5). * = finished the phase that hand.
//        Ann    Ben    Cal
// H1      0*    35*    60
// H2     15*     0*    25*
// H3     40     10*     0*
// H4      0*    55     20*
// H5      5*     0*    85
// H6      0*    30*    10*
// H7     25*     0*    45*
// H8      0*    15*     5*
// H9     50      0*    30*
// H10    10*    20*     0*
//   after 10 hands: totals 145 / 165 / 280, phases finished 8 / 9 / 8
// H11     0*    65     15*      -> 145 / 230 / 295, phases 9 / 9 / 9
// H12    20*     0*    40       -> 165 / 230 / 335, phases 10 / 10 / 9: Ann and Ben both finish, Ann is lower and wins
const Y = (pts) => ({ pts, done: true });
const N = (pts) => ({ pts });
const GAME = [
  [Y(0), Y(35), N(60)], [Y(15), Y(0), Y(25)], [N(40), Y(10), Y(0)], [Y(0), N(55), Y(20)], [Y(5), Y(0), N(85)],
  [Y(0), Y(30), Y(10)], [Y(25), Y(0), Y(45)], [Y(0), Y(15), Y(5)], [N(50), Y(0), Y(30)], [Y(10), Y(20), Y(0)],
  [Y(0), N(65), Y(15)], [Y(20), Y(0), N(40)],
];
const NAMES = ["Ann", "Ben", "Cal"];

test("worked game: totals and phases after 10 hands", () => {
  const g = play(SP, "phase10", NAMES, {}, GAME.slice(0, 10));
  const s = SP.status(g);
  eq(s.totals, [145, 165, 280]);
  eq(s.sub, ["Phase 9", "Phase 10", "Phase 9"]);
  eq(s.over, false);
});
test("worked game: hand 11, nobody has finished phase 10 yet", () => {
  const s = SP.status(play(SP, "phase10", NAMES, {}, GAME.slice(0, 11)));
  eq(s.totals, [145, 230, 295]);
  eq(s.sub, ["Phase 10", "Phase 10", "Phase 10"]);
  eq(s.over, false); eq(s.winners, []);
});
test("worked game: two finish phase 10 in hand 12, the lower total wins", () => {
  const s = SP.status(play(SP, "phase10", NAMES, {}, GAME));
  eq(s.totals, [165, 230, 335]);
  eq(s.sub, ["Finished", "Finished", "Phase 10"]);
  eq(s.over, true); eq(s.winners, [0]);
});
test("a lower total does not win without finishing phase 10", () => {
  // Ann finishes a phase every hand with 30 left (300); Ben never finishes one with 5 left (50).
  const rows = Array.from({ length: 10 }, () => [Y(30), N(5)]);
  const s = SP.status(play(SP, "phase10", ["Ann", "Ben"], {}, rows));
  eq(s.totals, [300, 50]); eq(s.over, true); eq(s.winners, [0]);
});
test("finishers tied on points share the win", () => {
  const rows = Array.from({ length: 10 }, () => [Y(10), Y(10), N(0)]);
  eq(SP.status(play(SP, "phase10", NAMES, {}, rows)).winners, [0, 1]);
});
test("not over while the last hand is half entered", () => {
  const g = play(SP, "phase10", NAMES, {}, GAME.slice(0, 11));
  SP.ensureRound(g, 11).p[0] = Y(20);                     // Ann's tenth phase is in, Ben and Cal are not entered yet
  const s = SP.status(g);
  eq(s.sub[0], "Finished"); eq(s.over, false);
});
test("the phase count stops at 10 and a blank game starts on phase 1", () => {
  const rows = Array.from({ length: 12 }, () => [Y(0), N(5)]);
  const g = play(SP, "phase10", ["Ann", "Ben"], {}, rows);
  eq(mod.phasesDone(g, 0), 10); eq(mod.phasesDone(g, 1), 0); eq(mod.phasesDone(g, 0, 4), 4);
  eq(SP.status(SP.newGame("phase10", ["Ann", "Ben"], {})).sub, ["Phase 1", "Phase 1"]);
});
test("dealer moves each hand; boxes show the points and a tick", () => {
  const g = play(SP, "phase10", NAMES, {}, GAME.slice(0, 2));
  eq(SP.status(g).dealer, 2);
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "35", s: "✓" });
  eq(def.cell(g.rounds[0], 2, g, 0), { t: "60", s: "" });
  ok(def.helpHTML(g).includes("Wild"));
});
