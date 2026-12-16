// core.js and the Any game sheet: totals, who is winning, targets, round counts, keypad, history stats.
const { test, eq, ok, load, play } = require("./t.js");
const { SP } = load("any");

// Worked example (added by hand): a 4-player, 3-round game.
//        Ann  Ben  Cal  Dee
// R1      12    7   20    0
// R2      -5   15    3    9
// R3       8    8   10   31
// total   15   30   33   40
const ROWS = [[12, 7, 20, 0], [-5, 15, 3, 9], [8, 8, 10, 31]];
const NAMES = ["Ann", "Ben", "Cal", "Dee"];

test("running totals add every round, negatives included", () => {
  const g = play(SP, "any", NAMES, {}, ROWS);
  eq(SP.status(g).totals, [15, 30, 33, 40]);
});
test("high score wins by default; low score wins when chosen", () => {
  eq(SP.status(play(SP, "any", NAMES, {}, ROWS)).leaders, [3]);
  eq(SP.status(play(SP, "any", NAMES, { win: "low" }, ROWS)).leaders, [0]);
});
test("a tie shows every leader", () => {
  eq(SP.status(play(SP, "any", NAMES, {}, [[5, 5, 1, 0]])).leaders, [0, 1]);
});
test("nobody leads before the first entry", () => {
  const g = SP.newGame("any", NAMES, {});
  eq(SP.status(g).leaders, []);
  eq(SP.status(g).over, false);
});
test("target: the game ends after the round in which somebody reaches it", () => {
  const g = play(SP, "any", NAMES, { target: 40 }, ROWS.slice(0, 2));
  eq(SP.status(g).over, false);                       // best is 23 after two rounds
  const g2 = play(SP, "any", NAMES, { target: 40 }, ROWS);
  eq(SP.status(g2).over, true);
  eq(SP.status(g2).winners, [3]);
});
test("target: not over while the round is half entered", () => {
  const g = play(SP, "any", NAMES, { target: 40 }, ROWS.slice(0, 2));
  SP.ensureRound(g, 2).p[3] = { pts: 31 };            // Dee is on 40 but the others have not been entered
  eq(SP.status(g).totals[3], 40);
  eq(SP.status(g).over, false);
});
test("low score with a target: lowest total wins once somebody passes the target", () => {
  const s = SP.status(play(SP, "any", NAMES, { win: "low", target: 40 }, ROWS));
  eq(s.over, true); eq(s.winners, [0]);
});
test("round count: over after that many full rounds", () => {
  eq(SP.status(play(SP, "any", NAMES, { rounds: 3 }, ROWS.slice(0, 2))).over, false);
  eq(SP.status(play(SP, "any", NAMES, { rounds: 3 }, ROWS)).over, true);
});
test("an entered 0 fills a box; an empty box does not", () => {
  const g = play(SP, "any", NAMES, {}, [[0, 0, 0, 0]]);
  eq(SP.roundComplete(SP.get("any"), g, 0), true);
  delete g.rounds[0].p[2].pts;
  eq(SP.roundComplete(SP.get("any"), g, 0), false);
});
test("dealer marker moves one seat each full round", () => {
  const g = play(SP, "any", NAMES, { dealer: true }, ROWS.slice(0, 1));
  eq(SP.status(g).dealer, 1);
  eq(SP.status(play(SP, "any", NAMES, { dealer: true }, [])).dealer, 0);
  eq(SP.status(play(SP, "any", NAMES, {}, ROWS)).dealer, -1);
});
test("keypad: digits, backspace, sign, limits", () => {
  eq(SP.typeKey("", "5"), "5");
  eq(SP.typeKey("5", "0"), "50");
  eq(SP.typeKey("0", "7"), "7");
  eq(SP.typeKey("50", "back"), "5");
  eq(SP.typeKey("-5", "back"), "");
  eq(SP.typeKey("12", "neg"), "-12");
  eq(SP.typeKey("-12", "neg"), "12");
  eq(SP.typeKey("12", "neg", { neg: false }), "12");
  eq(SP.typeKey("99", "9", { max: 180 }), "99");
  eq(SP.typeKey("18", "0", { max: 180 }), "180");
  eq(SP.typeKey("12345", "6"), "12345");
  eq(SP.parseTyped(""), null); eq(SP.parseTyped("-"), null); eq(SP.parseTyped("-12"), -12); eq(SP.parseTyped("0"), 0);
});
test("history stats: games, wins, average, best per player", () => {
  const a = SP.summarize(play(SP, "any", NAMES, {}, ROWS), 1);                              // Dee wins with 40
  const b = SP.summarize(play(SP, "any", ["Ann", "Ben"], {}, [[50, 10], [10, 10]]), 2);     // Ann wins 60-20
  eq(a.winners, [3]); eq(a.totals, [15, 30, 33, 40]);
  const st = SP.stats([a, b], "any");
  const ann = st.find((s) => s.name === "Ann"), dee = st.find((s) => s.name === "Dee");
  eq([ann.games, ann.wins, ann.avg, ann.best], [2, 1, 37.5, 60]);
  eq([dee.games, dee.wins, dee.avg, dee.best], [1, 1, 40, 40]);
  eq(SP.stats([a, b], "other"), []);
});
test("history stats: best is the lowest total when low wins", () => {
  const a = SP.summarize(play(SP, "any", ["Ann", "Ben"], { win: "low" }, [[9, 4]]), 1);
  const b = SP.summarize(play(SP, "any", ["Ann", "Ben"], { win: "low" }, [[3, 8]]), 2);
  const ann = SP.stats([a, b], "any").find((s) => s.name === "Ann");
  eq([ann.wins, ann.best], [1, 3]);
});
test("names with HTML in them are escaped", () => {
  ok(!SP.esc("<b>&'\"x").includes("<"));
  eq(SP.esc("<b>&'\"x"), "&lt;b&gt;&amp;&#39;&quot;x");
});
