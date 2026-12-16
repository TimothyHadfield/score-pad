// Cornhole: hole 3, board 1, cancellation scoring, 21 or more at the end of a frame, who throws first.
// Rules checked against the American Cornhole League rules (section 4), read 2026-12-15.
const { test, eq, ok, load } = require("./t.js");
const { SP, def, mod } = load("cornhole");
const { sidePoints, frameNet, tally, bustTo } = mod;

const NAMES = ["Ann", "Ben"];
const H = { esc: SP.esc, names: NAMES };
function start(opts) { return SP.newGame("cornhole", NAMES, opts || {}, 1765800000000); }
function tap(g, a, v) { return def.act(g, a, v, H); }
/** Enter one frame the way a thumb does: + taps for each side's hole and board bags, then Score frame. */
function frame(g, a, b) {
  [a, b].forEach((side, s) => {
    for (let i = 0; i < side[0]; i++) tap(g, "inc", s + ":h");
    for (let i = 0; i < side[1]; i++) tap(g, "inc", s + ":b");
  });
  return tap(g, "score");
}

// A whole game, added by hand. [hole, board] for Ann then Ben. Ann throws first in frame 1.
//  #   Ann          Ben          frame      score     throws first next
//  1   1h 2b = 5    0h 3b = 3    Ann +2      2- 0     Ann
//  2   0h 2b = 2    2h 1b = 7    Ben +5      2- 5     Ben
//  3   1h 1b = 4    1h 1b = 4    no points   2- 5     Ben (stays)
//  4   3h 1b = 10   1h 0b = 3    Ann +7      9- 5     Ann
//  5   2h 2b = 8    1h 2b = 5    Ann +3     12- 5     Ann
//  6   0h 1b = 1    2h 2b = 8    Ben +7     12-12     Ben
//  7   2h 1b = 7    0h 4b = 4    Ann +3     15-12     Ann
//  8   1h 3b = 6    1h 3b = 6    no points  15-12     Ann (stays)
//  9   3h 1b = 10   1h 2b = 5    Ann +5     20-12     Ann
// 10   0h 2b = 2    1h 3b = 6    Ben +4     20-16     Ben
// 11   2h 2b = 8    1h 1b = 4    Ann +4     24-16     game over, Ann wins
const GAME = [
  [[1, 2], [0, 3]], [[0, 2], [2, 1]], [[1, 1], [1, 1]], [[3, 1], [1, 0]], [[2, 2], [1, 2]], [[0, 1], [2, 2]],
  [[2, 1], [0, 4]], [[1, 3], [1, 3]], [[3, 1], [1, 2]], [[0, 2], [1, 3]], [[2, 2], [1, 1]],
];
const SCORES = [[2, 0], [2, 5], [2, 5], [9, 5], [12, 5], [12, 12], [15, 12], [15, 12], [20, 12], [20, 16], [24, 16]];
const FIRST = [0, 1, 1, 0, 0, 1, 0, 0, 0, 1];           // who throws first after frames 1 to 10

test("a side's points: 3 a bag in the hole, 1 a bag on the board", () => {
  eq(sidePoints(0, 0), 0); eq(sidePoints(1, 2), 5); eq(sidePoints(4, 0), 12); eq(sidePoints(0, 4), 4); eq(sidePoints(3, 1), 10);
});
test("cancellation: only the difference counts, for the side that threw more", () => {
  eq(frameNet({ h: [1, 0], b: [2, 3] }), { raw: [5, 3], pts: [2, 0], scorer: 0 });
  eq(frameNet({ h: [0, 2], b: [2, 1] }), { raw: [2, 7], pts: [0, 5], scorer: 1 });
  eq(frameNet({ h: [1, 1], b: [1, 1] }), { raw: [4, 4], pts: [0, 0], scorer: -1 });
  eq(frameNet({ h: [4, 0], b: [0, 0] }).pts, [12, 0]);  // the most one frame can give
});
test("worked game: the score and who throws first after every frame", () => {
  const g = start();
  eq(SP.status(g).turn, 0);
  eq(SP.status(g).leaders, []);                          // nobody leads before the first frame
  GAME.forEach((f, i) => {
    frame(g, f[0], f[1]);
    const s = SP.status(g);
    eq(s.totals, SCORES[i], "score after frame " + (i + 1));
    if (i < 10) { eq(s.over, false, "not over after frame " + (i + 1)); eq(s.turn, FIRST[i], "first throw after frame " + (i + 1)); }
  });
  const s = SP.status(g);
  eq(s.totals, [24, 16]); eq(s.over, true); eq(s.winners, [0]); eq(s.turn, -1); eq(s.round, 11);
});
test("worked game: the pure tally gives the same rows", () => {
  const frames = GAME.map((f) => ({ h: [f[0][0], f[1][0]], b: [f[0][1], f[1][1]] }));
  const r = tally(frames, { target: 21 }, 0);
  eq(r.rows.map((x) => x.after), SCORES);
  eq(r.rows.map((x) => x.scorer), [0, 1, -1, 0, 0, 1, 0, -1, 0, 1, 0]);
  eq([r.over, r.winner], [true, 0]);
});
test("the game ends at 21 or more at the end of a frame: 20 is not enough, 21 exactly is", () => {
  const g = start();
  frame(g, [4, 0], [0, 0]);                              // 12-0
  frame(g, [3, 0], [0, 1]);                              // +8 = 20-0
  eq(SP.status(g).totals, [20, 0]); eq(SP.status(g).over, false);
  frame(g, [0, 1], [0, 0]);                              // +1 = 21-0
  eq(SP.status(g).totals, [21, 0]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [0]);
});
test("no win by two in the league rules: 21-20 wins", () => {
  const r = tally([{ h: [0, 4], b: [0, 0] }, { h: [0, 2], b: [0, 2] }, { h: [4, 0], b: [0, 0] }, { h: [3, 0], b: [0, 1] }, { h: [0, 0], b: [1, 0] }], { target: 21 }, 0);
  eq(r.totals, [21, 20]); eq([r.over, r.winner], [true, 0]);
});
test("win by 2 option: 21-20 plays on until the lead is two", () => {
  const frames = [{ h: [0, 4], b: [0, 0] }, { h: [0, 2], b: [0, 2] }, { h: [4, 0], b: [0, 0] }, { h: [3, 0], b: [0, 1] }, { h: [0, 0], b: [1, 0] }];
  const r = tally(frames, { target: 21, by2: true }, 0);
  eq(r.totals, [21, 20]); eq(r.over, false);
  const r2 = tally(frames.concat([{ h: [0, 0], b: [1, 0] }]), { target: 21, by2: true }, 0);
  eq(r2.totals, [22, 20]); eq([r2.over, r2.winner], [true, 0]);
});
test("bust option: going over 21 drops that side to 15, and only 21 exactly wins", () => {
  eq(bustTo(21), 15);
  const g = start({ over: "bust" });
  GAME.forEach((f) => frame(g, f[0], f[1]));             // frame 11 would be 24: bust back to 15
  eq(SP.status(g).totals, [15, 16]); eq(SP.status(g).over, false);
  eq(SP.status(g).turn, 0);                              // Ann still scored last
  frame(g, [2, 0], [0, 0]);                              // +6 = 21 exactly
  eq(SP.status(g).totals, [21, 16]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [0]);
});
test("play-to option: a short game to 11", () => {
  const g = start({ target: 11 });
  frame(g, [3, 1], [0, 0]);                              // 10-0
  eq(SP.status(g).over, false);
  frame(g, [0, 0], [0, 1]);                              // 10-1
  frame(g, [1, 0], [0, 1]);                              // +2 = 12-1
  eq(SP.status(g).totals, [12, 1]); eq(SP.status(g).over, true);
});
test("at most 4 bags a side, never below 0", () => {
  const g = start();
  for (let i = 0; i < 6; i++) tap(g, "inc", "0:h");
  eq(g.x.cur.h[0], 4);
  eq(tap(g, "inc", "0:b"), false);                       // all four are already in the hole
  eq(tap(g, "dec", "0:b"), false);
  tap(g, "dec", "0:h"); tap(g, "inc", "0:b");
  eq([g.x.cur.h[0], g.x.cur.b[0]], [3, 1]);
  eq(tap(g, "inc", "9:h"), false); eq(tap(g, "inc", "0:z"), false);
  tap(g, "score");
  eq(SP.status(g).totals, [10, 0]);
  eq(g.x.cur, { h: [0, 0], b: [0, 0] });                 // the steppers start again at 0
});
test("first throw can be switched before frame 1 only", () => {
  const g = start();
  tap(g, "first", "1");
  eq(SP.status(g).turn, 1); eq(SP.status(g).sub, ["", "Throws first"]);
  frame(g, [1, 0], [1, 0]);                              // no points: Ben keeps the first throw
  eq(SP.status(g).turn, 1);
  eq(tap(g, "first", "0"), false);
});
test("nothing is scored after the game is over", () => {
  const g = start({ target: 3 });
  frame(g, [1, 0], [0, 0]);
  eq(SP.status(g).over, true);
  eq(tap(g, "inc", "1:h"), false); eq(tap(g, "score"), false);
  eq(SP.status(g).totals, [3, 0]);
});
test("render: strings, the taps it needs, names escaped, newest frame first", () => {
  const g = SP.newGame("cornhole", ["<Ann>", "Ben"], {}, 1765800000000);
  let r = def.render(g, H);
  ok(typeof r.body === "string" && typeof r.entry === "string" && typeof r.meta === "string");
  ok(r.entry.includes('data-a="score"') && r.entry.includes('data-a="inc" data-v="1:b"'));
  ok(r.entry.includes("&lt;Ann&gt;") && !r.entry.includes("<Ann>") && !r.body.includes("<Ann>"));
  eq(r.meta, "Frame 1 · to 21");
  frame(g, [1, 2], [0, 3]); frame(g, [0, 2], [2, 1]);
  r = def.render(g, H);
  ok(r.body.indexOf('<div class="cornhole-no">2</div>') < r.body.indexOf('<div class="cornhole-no">1</div>'));
  ok(r.body.includes("+5") && r.body.includes("2 in · 1 on = 7"));
  eq(r.meta, "Frame 3 · to 21");
  const done = start({ target: 3 }); frame(done, [1, 0], [0, 0]);
  ok(def.render(done, H).entry.includes("Ann wins 3 to 0"));
});
test("summary for History: totals and the winner", () => {
  const g = start();
  GAME.forEach((f) => frame(g, f[0], f[1]));
  const s = SP.summarize(g, 1);
  eq(s.totals, [24, 16]); eq(s.winners, [0]);
});
