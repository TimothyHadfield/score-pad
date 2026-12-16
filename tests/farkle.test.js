// Farkle: running totals, the 500 opening score, the last-turn rule after 10,000, the scoring table.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("farkle");
const NAMES = ["Ann", "Ben", "Cal"];

// Worked example (added by hand): a whole 3-player game to 10,000 with the 500 opening score.
// Ann's first turn is the sample turn in the Patch Products rules (50 + 100 + 400 + 100 + 300 = 950).
// Ben's first turn (300) is under 500, so it counts 0.
//  turn   Ann            Ben            Cal
//   1     950 =   950    300 →    0       0 =     0
//   2       0 =   950    600 =  600     550 =   550
//   3    1500 =  2450    350 =  950       0 =   550
//   4     400 =  2850      0 =  950    2500 =  3050
//   5       0 =  2850   1000 = 1950     300 =  3350
//   6    1050 =  3900   2000 = 3950       0 =  3350
//   7     600 =  4500    450 = 4400    1500 =  4850
//   8       0 =  4500   3000 = 7400     650 =  5500
//   9    2000 =  6500      0 = 7400    1000 =  6500
//  10    1500 =  8000   1150 = 8550       0 =  6500
//  11    2050 = 10050   1700 = 10250   3600 = 10100   Ann reaches 10,000; Ben and Cal get a last turn; Ben wins.
const GAME = [[950, 300, 0], [0, 600, 550], [1500, 350, 0], [400, 0, 2500], [0, 1000, 300], [1050, 2000, 0],
  [600, 450, 1500], [0, 3000, 650], [2000, 0, 1000], [1500, 1150, 0], [2050, 1700, 3600]];

test("whole game: totals, over, winner", () => {
  const s = SP.status(play(SP, "farkle", NAMES, {}, GAME));
  eq(s.totals, [10050, 10250, 10100]);
  eq(s.over, true);
  eq(s.winners, [1]);
});
test("running totals after turn 6", () => {
  const s = SP.status(play(SP, "farkle", NAMES, {}, GAME.slice(0, 6)));
  eq(s.totals, [3900, 3950, 3350]);
  eq(s.over, false);
});
test("opening score: a first turn under 500 counts 0 and shows a mark; with it off, it counts", () => {
  const g = play(SP, "farkle", NAMES, {}, GAME.slice(0, 1));
  eq(SP.status(g).totals, [950, 0, 0]);
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "0", s: "<500" });
  eq(def.cell(g.rounds[0], 0, g, 0), { t: "950", s: "" });
  eq(SP.status(g).sub, ["", "Needs 500", "Needs 500"]);
  eq(SP.status(play(SP, "farkle", NAMES, { open: 0 }, GAME)).totals, [10050, 10550, 10100]);
});
test("opening score: once on the board, small turns count", () => {
  eq(SP.status(play(SP, "farkle", NAMES, {}, [[500, 450, 100], [50, 550, 400], [100, 100, 500]])).totals, [650, 650, 500]);
});
test("last turn: reaching the target does not end the game until the others have had a turn", () => {
  const g = play(SP, "farkle", NAMES, {}, GAME.slice(0, 10));
  SP.ensureRound(g, 10).p[0] = { pts: 2050 };          // Ann is on 10,050; Ben and Cal still to roll
  let s = SP.status(g);
  eq(s.totals[0], 10050); eq(s.over, false); eq(s.sub, ["", "Last turn", "Last turn"]);
  g.rounds[10].p[1] = { pts: 1700 };
  s = SP.status(g);
  eq(s.over, false); eq(s.sub, ["", "", "Last turn"]);
  g.rounds[10].p[2] = { pts: 0 };                        // Cal farkles on the last turn
  s = SP.status(g);
  eq(s.over, true); eq(s.winners, [1]); eq(s.totals, [10050, 10250, 6500]);
});
test("last turn: when the middle player gets there first, the players before them roll once more in the next row", () => {
  const g = play(SP, "farkle", NAMES, { target: 2000, open: 0 }, [[500, 2100, 300]]);
  eq(SP.status(g).over, false);                          // Ann has not had her last turn
  eq(SP.status(g).sub, ["Last turn", "", ""]);
  SP.ensureRound(g, 1).p[0] = { pts: 1700 };             // 2200 beats 2100
  const s = SP.status(g);
  eq(s.over, true); eq(s.totals, [2200, 2100, 300]); eq(s.winners, [0]);
});
test("last turn: the last player reaching the target gives everybody one more turn", () => {
  const g = play(SP, "farkle", NAMES, { target: 2000, open: 0 }, [[500, 600, 2000], [900]]);
  eq(SP.status(g).over, false);
  g.rounds[1].p[1] = { pts: 1400 };
  const s = SP.status(g);
  eq(s.over, true); eq(s.totals, [1400, 2000, 2000]); eq(s.winners, [1, 2]);   // a tie shows both
});
test("no target: the game never ends by itself", () => {
  eq(SP.status(play(SP, "farkle", NAMES, { target: 0, open: 0 }, [[9000, 9000, 9000], [9000, 9000, 9000]])).over, false);
});
test("the pure functions: farkleWalk and farkleOver", () => {
  const g = play(SP, "farkle", NAMES, {}, GAME);
  const w = mod.farkleWalk(g);
  eq(w.trigger, { i: 10, p: 0 });
  eq(w.counted[0], [950, 0, 0]);
  eq(mod.farkleOver(g), true);
});
test("scoring table in the ? matches the source", () => {
  const t = Object.fromEntries(mod.TABLE);
  eq([t["Each 1"], t["Each 5"], t["Three 1s"], t["Three 2s"], t["Three 6s"]], [100, 50, 300, 200, 600]);
  eq([t["Four of a kind"], t["Five of a kind"], t["Six of a kind"]], [1000, 2000, 3000]);
  eq([t["Straight 1 to 6"], t["Three pairs"], t["Four of a kind + a pair"], t["Two triples"]], [1500, 1500, 1500, 2500]);
  const html = def.helpHTML({});
  ok(html.includes("<table class='mini'>") && html.includes("Two triples") && html.includes("2,500"));
});
