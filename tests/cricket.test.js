// Darts Cricket: marks, closing, points, who wins, the three-dart limit, cut-throat.
const { test, eq, ok, load } = require("./t.js");
const { SP, def, mod } = load("cricket");
const { addMark, dartsNeeded, cricketWinners, cricketLeaders } = mod;

const H = { esc: SP.esc, pad: () => "<pad>" };
const K = { 20: 0, 19: 1, 18: 2, 17: 3, 16: 4, 15: 5, B: 6 };
function game(names, opts) { return SP.newGame("cricket", names, opts || {}, 1765800000000); }
/** One turn: tap each mark, then Next player. hits like [20, 20, 20, 19] or ["B"]. */
function turn(g, hits) {
  const out = hits.map((n) => def.act(g, "hit", String(K[n]), H));
  def.act(g, "next", "1", H);
  return out;
}

// Worked example, added by hand: a whole 2-player game, Ann throws first.
//  T1 Ann: T20, 20, 19      20 closed, +20 (Ben has 20 open), one mark on 19        Ann 20
//  T1 Ben: T19, 19, miss    19 closed, +19 (Ann has 19 open)                        Ben 19
//  T2 Ann: T18, 20, 20      18 closed, +40                                          Ann 60
//  T2 Ben: T20, D19, miss   20 closed (Ann's 20s stop scoring), +38                 Ben 57
//  T3 Ann: D19, T17, 18     19 closed (Ben's 19s stop scoring), 17 closed, +18      Ann 78
//  T3 Ben: T18, T17, miss   18 and 17 closed                                        Ben 57
//  T4 Ann: T16, 16, 16      16 closed, +32                                          Ann 110
//  T4 Ben: T16, T15, 15     16 and 15 closed, +15 (Ann has 15 open)                 Ben 72
//  T5 Ann: T15, bull, inner bull   15 and the bull closed: everything closed with 110 to 72, Ann wins
const TURNS = [
  [20, 20, 20, 20, 19], [19, 19, 19, 19],
  [18, 18, 18, 20, 20], [20, 20, 20, 19, 19],
  [19, 19, 17, 17, 17, 18], [18, 18, 18, 17, 17, 17],
  [16, 16, 16, 16, 16], [16, 16, 16, 15, 15, 15, 15],
  [15, 15, 15, "B", "B", "B"],
];
const AFTER = [[20, 0], [20, 19], [60, 19], [60, 57], [78, 57], [78, 57], [110, 57], [110, 72], [110, 72]];
test("worked game: points after every turn", () => {
  const g = game(["Ann", "Ben"]);
  TURNS.forEach((hits, i) => {
    turn(g, hits);
    eq(SP.status(g).totals, AFTER[i], "after turn " + (i + 1));
    eq(SP.status(g).over, i === 8, "over after turn " + (i + 1));
  });
});
test("worked game: Ann wins with everything closed and more points", () => {
  const g = game(["Ann", "Ben"]);
  TURNS.forEach((hits) => turn(g, hits));
  const s = SP.status(g);
  eq(s.over, true); eq(s.winners, [0]); eq(s.totals, [110, 72]); eq(s.low, false); eq(s.turn, -1);
  eq(g.x.marks[0], [3, 3, 3, 3, 3, 3, 3]);
  eq(g.x.marks[1], [3, 3, 3, 3, 3, 3, 0]);
  eq(s.sub, ["7/7 closed", "6/7 closed"]);
  eq(def.act(g, "hit", "6", H), false);                       // nothing more is accepted
  eq(def.act(g, "next", "1", H), false);
});
test("worked game: the turn passes on Next player and the leader is tracked", () => {
  const g = game(["Ann", "Ben"]);
  eq(SP.status(g).leaders, []); eq(SP.status(g).turn, 0);
  turn(g, TURNS[0]);
  eq(SP.status(g).turn, 1); eq(SP.status(g).leaders, [0]);
  turn(g, []);                                                // three misses
  eq(SP.status(g).turn, 0); eq(SP.status(g).totals, [20, 0]);
});

test("marks: one, two, closed; the fourth scores only while an opponent has it open", () => {
  const marks = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]], pts = [0, 0];
  eq([addMark(marks, pts, 0, 0), addMark(marks, pts, 0, 0), addMark(marks, pts, 0, 0)], ["mark", "mark", "mark"]);
  eq(marks[0][0], 3); eq(pts, [0, 0]);
  eq(addMark(marks, pts, 0, 0), "score"); eq(pts, [20, 0]);
  marks[1][0] = 3;                                            // Ben closes 20
  eq(addMark(marks, pts, 0, 0), "dead"); eq(pts, [20, 0]); eq(marks[0][0], 3);
});
test("the bull is worth 25 a mark", () => {
  const marks = [[0, 0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 0, 0, 0]], pts = [0, 0];
  addMark(marks, pts, 0, 6); addMark(marks, pts, 0, 6);
  eq(pts, [50, 0]);
});
test("three players: it scores while at least one opponent has it open", () => {
  const marks = [[3, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0, 0]], pts = [0, 0, 0];
  eq(addMark(marks, pts, 0, 0), "score"); eq(pts, [20, 0, 0]);
  marks[2][0] = 3;
  eq(addMark(marks, pts, 0, 0), "dead"); eq(pts, [20, 0, 0]);
});
test("a closed-for-everybody number takes no taps", () => {
  const g = game(["Ann", "Ben"]);
  g.x.marks[0][1] = 3; g.x.marks[1][1] = 3;
  ok(/closed/.test(def.act(g, "hit", "1", H)));
  eq(g.x.turn, []); eq(g.x.pts, [0, 0]);
});

const FULL = [3, 3, 3, 3, 3, 3, 3];
test("winner: everything closed but behind on points plays on, and wins on catching up", () => {
  eq(cricketWinners([FULL, [3, 3, 3, 3, 3, 0, 0]], [40, 60], false), []);
  const g = game(["Ann", "Ben"]);
  g.x.marks = [[3, 3, 3, 3, 3, 3, 2], [3, 3, 3, 3, 3, 0, 0]]; g.x.pts = [40, 60];
  def.act(g, "hit", "6", H);                                  // Ann closes the bull: all closed, 40 to 60
  eq(SP.status(g).over, false);
  def.act(g, "hit", "6", H);                                  // +25 = 65
  eq(SP.status(g).totals, [65, 60]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [0]);
});
test("winner: the other player closes out while ahead", () => {
  const g = game(["Ann", "Ben"]);
  g.x.marks = [FULL.slice(), [3, 3, 3, 3, 3, 3, 1]]; g.x.pts = [40, 60]; g.x.cur = 1;
  def.act(g, "hit", "6", H); def.act(g, "hit", "6", H);
  eq(SP.status(g).over, true); eq(SP.status(g).winners, [1]);
});
test("winner: level on points (also 0 to 0), the first to close everything wins", () => {
  eq(cricketWinners([FULL, [3, 3, 3, 3, 3, 3, 2]], [0, 0], false), [0]);
  eq(cricketWinners([FULL, [3, 3, 3, 3, 3, 3, 2]], [57, 57], false), [0]);
  eq(cricketWinners([[3, 3, 3, 3, 3, 3, 2], [3, 3, 3, 3, 3, 3, 2]], [99, 0], false), []);
});
test("leaders: points first, then marks", () => {
  eq(cricketLeaders([[3, 1, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0]], [0, 0], false), [0]);
  eq(cricketLeaders([[3, 3, 3, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0]], [0, 20], false), [1]);
  eq(cricketLeaders([[1, 0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 0]], [0, 0], false), [0, 1]);
});

test("three darts a turn: nine marks at most, six on the bull", () => {
  eq(dartsNeeded([]), 0); eq(dartsNeeded([0, 0, 0]), 1); eq(dartsNeeded([0, 0, 0, 0]), 2);
  eq(dartsNeeded([0, 0, 0, 1, 1, 1, 2, 2, 2]), 3); eq(dartsNeeded([6, 6, 6]), 2); eq(dartsNeeded([6, 6, 6, 6, 6, 6]), 3);
  eq(dartsNeeded([0, 1, 2, 3]), 4);
  const g = game(["Ann", "Ben"]);
  const out = [20, 20, 20, 19, 19, 19, 18, 18, 18, 17].map((n) => def.act(g, "hit", String(K[n]), H));
  ok(/three darts/.test(out[9]));                             // the tenth mark is refused
  eq(g.x.turn.length, 9); eq(g.x.marks[0], [3, 3, 3, 0, 0, 0, 0]);
  const g2 = game(["Ann", "Ben"]);
  ["B", "B", "B", "B"].forEach((n) => def.act(g2, "hit", String(K[n]), H));
  def.act(g2, "hit", "0", H);                                 // two bull darts and a 20: fine
  ok(/three darts/.test(def.act(g2, "hit", "1", H)));         // a fourth dart is not
  eq(SP.status(g2).totals, [25, 0]);
});

test("cut-throat: the points go to every opponent with it open, and the fewest wins", () => {
  const g = game(["Ann", "Ben", "Cal"], { mode: "cut" });
  g.x.marks[2][0] = 3;                                        // Cal has 20 closed
  turn(g, [20, 20, 20, 20]);                                  // Ann closes 20, then one more: Ben +20, Cal nothing
  const s = SP.status(g);
  eq(s.totals, [0, 20, 0]); eq(s.low, true);
  eq(cricketWinners([FULL, [3, 3, 3, 3, 3, 3, 0]], [40, 20], true), []);     // closed but more points: play on
  eq(cricketWinners([FULL, [3, 3, 3, 3, 3, 3, 0]], [20, 40], true), [0]);
  eq(cricketLeaders([[3, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]], [0, 20], true), [0]);
});

test("the screen: marks grid, the turn so far, buttons for each number", () => {
  const g = game(["Ann", "<Ben>"]);
  [20, 20, 20, 20, 19].forEach((n) => def.act(g, "hit", String(K[n]), H));
  let r = def.render(g, H);
  ok(r.entry.includes("20 ×4, 19"));
  eq((r.entry.match(/data-a='hit'/g) || []).length, 7); ok(r.entry.includes("data-a='next'"));
  ok(r.body.includes("cricket-o")); ok(r.body.includes("&lt;Ben&gt;")); ok(!r.body.includes("<Ben>"));
  eq((r.body.match(/<tr/g) || []).length, 8);                 // the header and seven numbers
  ok(r.entry.includes("scores"));                             // Ann's 20 button
  g.x.marks[1][0] = 3;
  r = def.render(g, H);
  ok(r.entry.includes("disabled")); ok(r.body.includes("cricket-dead"));
  const done = game(["Ann", "Ben"]);
  TURNS.forEach((hits) => turn(done, hits));
  r = def.render(done, H);
  ok(r.entry.includes("wins")); ok(!r.entry.includes("data-a='hit'"));
});
