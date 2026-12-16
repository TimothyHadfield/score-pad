// Bowling: strikes, spares, the tenth frame, running scores shown only when known, whose turn.
// Standard ten-pin scoring (USBC): strike = 10 + next two rolls, spare = 10 + next roll.
const { test, eq, ok, load } = require("./t.js");
const { SP, def, mod } = load("bowling");
const { frames, frameScores, total, soFar, standing, marks, upNext, finished } = mod;

const H = { esc: SP.esc };
const fill = (n, v) => Array.from({ length: n }, () => v);
function start(names) { return SP.newGame("bowling", names, {}, 1765800000000); }
function roll(g, pins) { return def.act(g, "roll", String(pins), H); }

// An ordinary game, worked by hand frame by frame:
//  frame  rolls    frame score              running
//   1     7 2      9                           9
//   2     X        10 + 8 + 2 = 20            29
//   3     8 /      10 + 9     = 19            48
//   4     9 -      9                          57
//   5     X        10 + 10 + 7 = 27           84
//   6     X        10 + 7 + 1  = 18          102
//   7     7 1      8                         110
//   8     6 /      10 + 0     = 10           120
//   9     - 8      8                         128
//  10     X 9 /    10 + 9 + 1 = 20           148
const MIXED = [7, 2, 10, 8, 2, 9, 0, 10, 10, 7, 1, 6, 4, 0, 8, 10, 9, 1];
const MIXED_RUN = [9, 29, 48, 57, 84, 102, 110, 120, 128, 148];

// Published examples, read at the source on 2026-12-15 (not our own arithmetic):
// 1. USBC Playing Rules, Rule 3a, the sample scoresheet printed under the rule:
//    X | X | X | 7 2 | 8 / | F 9 | X | 7 / | 9 - | X X 8   running 30 57 76 85 95 104 124 143 152 180   (F = a foul, no pins)
const USBC = [10, 10, 10, 7, 2, 8, 2, 0, 9, 10, 7, 3, 9, 0, 10, 10, 8];
const USBC_RUN = [30, 57, 76, 85, 95, 104, 124, 143, 152, 180];
// 2. bowl.com/keeping-score, the game it walks through:
//    8 - | 5 / | 3 5 | 8 1 | 7 1 | X | 9 / | X | X | 8 / 6    running 8 21 29 38 46 66 86 114 134 150
const BOWLCOM = [8, 0, 5, 5, 3, 5, 8, 1, 7, 1, 10, 9, 1, 10, 10, 8, 2, 6];
const BOWLCOM_RUN = [8, 21, 29, 38, 46, 66, 86, 114, 134, 150];
test("USBC rule book sample scoresheet (Rule 3a): 180, every frame as printed", () => {
  eq(frameScores(USBC), USBC_RUN);
  eq(total(USBC), 180); eq(finished(USBC), true);
  eq(marks(USBC), [["", "X"], ["", "X"], ["", "X"], ["7", "2"], ["8", "/"], ["-", "9"], ["", "X"], ["7", "/"], ["9", "-"], ["X", "X", "8"]]);
});
test("USBC Rule 3c and 3d: a double counts 20 plus the next roll, a triple counts 30", () => {
  eq(frameScores([10, 10, 7])[0], 27);
  eq(frameScores([10, 10, 10])[0], 30);
});
test("bowl.com Keeping Score example game: 150, every frame as published", () => {
  eq(frameScores(BOWLCOM), BOWLCOM_RUN);
  eq(total(BOWLCOM), 150); eq(finished(BOWLCOM), true);
});
test("perfect game: twelve strikes is 300", () => {
  const r = fill(12, 10);
  eq(frameScores(r), [30, 60, 90, 120, 150, 180, 210, 240, 270, 300]);
  eq(total(r), 300); eq(finished(r), true); eq(standing(r), 0);
  eq(marks(r)[0], ["", "X"]); eq(marks(r)[9], ["X", "X", "X"]);
});
test("all spares with 5s (21 rolls of 5) is 150", () => {
  const r = fill(21, 5);
  eq(frameScores(r), [15, 30, 45, 60, 75, 90, 105, 120, 135, 150]);
  eq(total(r), 150); eq(finished(r), true);
  eq(marks(r)[3], ["5", "/"]); eq(marks(r)[9], ["5", "/", "5"]);
});
test("all 9-and-miss is 90", () => {
  const r = []; for (let i = 0; i < 10; i++) r.push(9, 0);
  eq(frameScores(r), [9, 18, 27, 36, 45, 54, 63, 72, 81, 90]);
  eq(total(r), 90); eq(finished(r), true);
  eq(marks(r)[9], ["9", "-", ""]);
});
test("gutter game is 0 and still finishes after 20 rolls", () => {
  const r = fill(20, 0);
  eq(total(r), 0); eq(finished(r), true); eq(frameScores(r)[9], 0);
});
test("the mixed game worked by hand: every running score, 148 at the end", () => {
  eq(frameScores(MIXED), MIXED_RUN);
  eq(total(MIXED), 148); eq(finished(MIXED), true);
  eq(marks(MIXED), [["7", "2"], ["", "X"], ["8", "/"], ["9", "-"], ["", "X"], ["", "X"], ["7", "1"], ["6", "/"], ["-", "8"], ["X", "9", "/"]]);
});
test("a frame's running score appears only when it can be known", () => {
  const N = null;
  eq(frameScores([]), fill(10, N));
  eq(frameScores([7]), fill(10, N));
  eq(frameScores([7, 2]), [9, N, N, N, N, N, N, N, N, N]);
  eq(frameScores([7, 2, 10]), [9, N, N, N, N, N, N, N, N, N]);             // strike: needs two more rolls
  eq(frameScores([7, 2, 10, 8]), [9, N, N, N, N, N, N, N, N, N]);
  eq(frameScores([7, 2, 10, 8, 2]), [9, 29, N, N, N, N, N, N, N, N]);      // strike known, spare still waiting
  eq(frameScores([7, 2, 10, 8, 2, 9]), [9, 29, 48, N, N, N, N, N, N, N]);  // spare known after one roll
  eq(total([7, 2, 10, 8, 2]), 29);
  eq(frameScores([10, 10])[0], N);
  eq(frameScores([10, 10, 4]).slice(0, 2), [24, N]);
  eq(frameScores([10, 10, 4, 3]).slice(0, 3), [24, 41, 48]);
});
test("ninth-frame strike is known from the tenth's first two rolls, before the tenth is finished", () => {
  const r = fill(16, 4).concat([10, 10, 6]);                // eight frames of 4 4, X in the ninth, then X 6
  eq(frameScores(r).slice(7), [64, 90, null]);              // 64 + 10 + 10 + 6
  eq(frameScores(r.concat([2]))[9], 108);                   // tenth: 10 + 6 + 2
});
test("tenth frame: open gets two rolls, spare gets one more, strike gets two more", () => {
  const nine = fill(18, 3);                                 // nine frames of 3 3 = 54
  eq(finished(nine.concat([4, 5])), true);  eq(total(nine.concat([4, 5])), 63);
  eq(finished(nine.concat([4, 6])), false); eq(total(nine.concat([4, 6, 7])), 71);      // 54 + 10 + 7
  eq(finished(nine.concat([10, 3])), false); eq(total(nine.concat([10, 3, 4])), 71);    // 54 + 17
  eq(total(nine.concat([10, 10, 10])), 84);
  eq(marks(nine.concat([4, 6, 10]))[9], ["4", "/", "X"]);
  eq(marks(nine.concat([10, 3, 7]))[9], ["X", "3", "/"]);
  eq(marks(nine.concat([10, 10, 0]))[9], ["X", "X", "-"]);
  eq(frames(nine.concat([4, 5, 9]))[9].r, [4, 5]);          // a stray roll after an open tenth is not part of the game
});
test("pins still standing limit the next roll", () => {
  eq(standing([]), 10); eq(standing([3]), 7); eq(standing([3, 7]), 10); eq(standing([10]), 10); eq(standing([0]), 10);
  const nine = fill(18, 3);
  eq(standing(nine), 10);
  eq(standing(nine.concat([4])), 6);
  eq(standing(nine.concat([4, 6])), 10);                    // spare: a fresh rack for the last roll
  eq(standing(nine.concat([4, 5])), 0);                     // open: finished
  eq(standing(nine.concat([10])), 10);
  eq(standing(nine.concat([10, 4])), 6);                    // strike then 4: only 6 left
  eq(standing(nine.concat([10, 10])), 10);
  eq(standing(nine.concat([10, 10, 10])), 0);
});
test("one bowler through the sheet: the mixed game by taps", () => {
  const g = start(["Ann"]);
  eq(SP.status(g).leaders, []); eq(SP.status(g).turn, 0);
  MIXED.forEach((p) => roll(g, p));
  const s = SP.status(g);
  eq(s.totals, [148]); eq(s.over, true); eq(s.winners, [0]); eq(s.turn, -1);
  eq(roll(g, 5), false);                                    // no rolls after the game
  eq(g.x.rolls[0].length, 18);
});
test("taps that cannot happen are refused", () => {
  const g = start(["Ann"]);
  roll(g, 7);
  eq(roll(g, 4), false); eq(roll(g, -1), false); eq(roll(g, "x"), false); eq(roll(g, 2.5), false);
  eq(def.act(g, "other", "1", H), false);
  eq(g.x.rolls[0], [7]);
  roll(g, 3);
  eq(g.x.rolls[0], [7, 3]);
});
test("two bowlers: turns go frame by frame, a strike ends the frame in one roll", () => {
  const g = start(["Ann", "Ben"]);
  eq(upNext(g.x.rolls), { p: 0, f: 0, ball: 1 });
  roll(g, 7); eq(SP.status(g).turn, 0); eq(SP.status(g).sub, ["Frame 1, ball 2", ""]);
  roll(g, 2); eq(SP.status(g).turn, 1);
  roll(g, 10); eq(SP.status(g).turn, 0);                    // Ben's strike: straight back to Ann
  eq(SP.status(g).sub, ["Frame 2, ball 1", ""]);
  eq(SP.status(g).totals, [9, 0]);                          // Ben's strike is not known yet...
  eq(SP.status(g).leaders, [1]);                            // ...but he is ahead counting every roll (10 to 9)
});
test("two bowlers, whole game: Ann bowls the mixed game (148), Ben all 9-and-miss (90)", () => {
  const g = start(["Ann", "Ben"]);
  const ann = [[7, 2], [10], [8, 2], [9, 0], [10], [10], [7, 1], [6, 4], [0, 8], [10, 9, 1]];
  for (let f = 0; f < 10; f++) {
    eq(SP.status(g).turn, 0, "Ann up in frame " + (f + 1));
    ann[f].forEach((p) => roll(g, p));
    eq(SP.status(g).turn, 1, "Ben up in frame " + (f + 1));
    eq(SP.status(g).over, false);
    roll(g, 9); roll(g, 0);
  }
  const s = SP.status(g);
  eq(s.totals, [148, 90]); eq(s.over, true); eq(s.winners, [0]); eq(s.leaders, [0]);
  eq(SP.summarize(g, 1).totals, [148, 90]); eq(SP.summarize(g, 1).winners, [0]);
});
test("a tie has two winners", () => {
  const g = start(["Ann", "Ben"]);
  for (let i = 0; i < 10; i++) { roll(g, 9); roll(g, 0); roll(g, 0); roll(g, 9); }
  eq(SP.status(g).totals, [90, 90]); eq(SP.status(g).winners, [0, 1]);
});
test("so-far count never runs ahead of the final score", () => {
  eq(soFar([10]), 10); eq(soFar([10, 10]), 30); eq(soFar([5, 5]), 10); eq(soFar([5, 5, 3]), 16);
  eq(soFar(MIXED), 148); eq(soFar(fill(12, 10)), 300); eq(soFar(fill(21, 5)), 150);
});
test("render: ten boxes a bowler, only possible pins enabled, names escaped", () => {
  const g = start(["<Ann>", "Ben"]);
  roll(g, 7);
  let r = def.render(g, H);
  ok(typeof r.body === "string" && typeof r.entry === "string");
  eq(r.body.split('class="bowling-f').length - 1 - 2, 20);  // 2 x 10 boxes (the two bowling-frames wrappers also match)
  ok(r.body.includes("&lt;Ann&gt;") && !r.body.includes("<Ann>") && !r.entry.includes("<Ann>"));
  ok(r.entry.includes('data-v="3">3<') && r.entry.includes('data-v="4" disabled>4<'));
  ok(r.entry.includes("3 standing"));
  eq(r.meta, "Frame 1 of 10");
  const done = start(["Ann"]); MIXED.forEach((p) => roll(done, p));
  r = def.render(done, H);
  ok(r.entry.includes("Final score 148") && !r.entry.includes("data-a"));
  ok(r.body.includes(">148<")); eq(r.meta, "Game over");
});
