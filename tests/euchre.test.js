// Euchre. The numbers (1 for 3 or 4 tricks, 2 for all 5, 4 for all 5 alone, 2 to the other side for a euchre,
// game to 5, 7 or 10) are from Bicycle's rules, bicyclecards.com/how-to-play/euchre, read 2026-12-15.
// The worked game below was added up by hand.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, mod } = load("euchre");
const tr = (a, b) => [{ tr: a }, { tr: b }];

test("makers with 3 or 4 tricks score 1", () => {
  eq(mod.handResult([3, 2], 0, false).pts, [1, 0]);
  eq(mod.handResult([1, 4], 1, false).pts, [0, 1]);
});
test("all 5 tricks: 2, or 4 when alone", () => {
  eq(mod.handResult([5, 0], 0, false).pts, [2, 0]);
  eq(mod.handResult([0, 5], 1, true).pts, [0, 4]);
});
test("alone with 3 or 4 tricks still scores 1", () => eq(mod.handResult([1, 4], 1, true).pts, [0, 1]));
test("euchred: the other team scores 2, alone or not", () => {
  eq(mod.handResult([3, 2], 1, false).pts, [2, 0]);
  eq(mod.handResult([1, 4], 0, true).pts, [0, 2]);
});

// By hand: Us 1 + 2 + 2 = 5, Them 4 + 1 + 2 = 7.
const rows = [tr(3, 2), tr(5, 0), tr(3, 2), tr(0, 5), tr(1, 4), tr(1, 4)];
const extras = [{ maker: 0 }, { maker: 0 }, { maker: 1 }, { maker: 1, alone: "y" }, { maker: 1, alone: "y" }, { maker: 0, alone: "y" }];
test("worked game of six hands", () => {
  const g = play(SP, "euchre", ["Us", "Them"], { target: 10 }, rows, extras);
  const st = SP.status(g);
  eq(st.totals, [5, 7]);
  eq(st.over, false);
});
test("the game ends when a team reaches the target", () => {
  const g = play(SP, "euchre", ["Us", "Them"], { target: 5 }, rows.slice(0, 3), extras);
  const st = SP.status(g);
  eq(st.totals, [5, 0]);
  eq(st.over, true);
  eq(st.winners, [0]);
});
test("a hand scores nothing until the calling team is tapped", () => {
  const g = play(SP, "euchre", ["Us", "Them"], { target: 10 }, [tr(5, 0)], [{}]);
  eq(SP.status(g).totals, [0, 0]);
});
test("the default target is 10", () => ok(SP.newGame("euchre", ["A", "B"]).opts.target === 10));
