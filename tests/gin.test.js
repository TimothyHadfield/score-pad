// Gin Rummy. The numbers (gin 20, undercut 10, game 100, 20 a hand, shutout 100) are from Bicycle's rules,
// bicyclecards.com/how-to-play/gin-rummy, read 2026-12-15. The worked game below was added up by hand.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, mod } = load("gin");
const dw = (a, b) => [{ dw: a }, { dw: b }];

test("knock: the knocker scores the difference", () => {
  eq(mod.handResult([6, 30], 0), { pts: [24, 0], how: "knock", win: 0 });
});
test("gin: the other count plus 20", () => {
  eq(mod.handResult([0, 41], 0), { pts: [61, 0], how: "gin", win: 0 });
});
test("undercut: the other player scores the difference plus 10, and 10 when level", () => {
  eq(mod.handResult([5, 8], 1), { pts: [13, 0], how: "undercut", win: 0 });
  eq(mod.handResult([10, 10], 0), { pts: [0, 10], how: "undercut", win: 1 });
});
test("nobody tapped as the knocker: the lower count is taken, level counts score nothing", () => {
  eq(mod.handResult([6, 30], undefined).pts, [24, 0]);
  eq(mod.handResult([9, 9], undefined).pts, [0, 0]);
});

// By hand: Ann 24 + 13 + 61 = 98 after three hands; Ben then 18 + 10 = 28; Ann 9 more = 107, game.
// Bonuses: Ann 107 + 100 (game) + 4 hands x 20 = 287. Ben 28 + 2 hands x 20 = 68.
const rows = [dw(6, 30), dw(5, 8), dw(0, 41), dw(20, 2), dw(10, 10), dw(3, 12)];
const knock = [{ knock: 0 }, { knock: 1 }, { knock: 0 }, { knock: 1 }, { knock: 0 }, { knock: 0 }];
test("a game in progress shows the running points, no bonus yet", () => {
  const g = play(SP, "gin", ["Ann", "Ben"], { target: 100 }, rows.slice(0, 5), knock);
  const st = SP.status(g);
  eq(st.totals, [98, 28]);
  eq(st.over, false);
  eq(st.sub, ["Won 3", "Won 2"]);
});
test("worked game: bonuses are added when a player reaches 100", () => {
  const g = play(SP, "gin", ["Ann", "Ben"], { target: 100 }, rows, knock);
  const st = SP.status(g);
  eq(mod.tally(g), { pts: [107, 28], hands: [4, 2] });
  eq(st.totals, [287, 68]);
  eq(st.over, true);
  eq(st.winners, [0]);
});
test("shutout: 100 more when the loser won no hand", () => {
  // Ben gin three times: 45 + 20, 30 + 20, 10 + 20 = 145. 145 + 100 + 100 + 3 x 20 = 405.
  const g = play(SP, "gin", ["Ann", "Ben"], { target: 100 }, [dw(45, 0), dw(30, 0), dw(10, 0)], [{ knock: 1 }, { knock: 1 }, { knock: 1 }]);
  eq(SP.status(g).totals, [0, 405]);
});
test("the player who reached the target wins even if the loser's hand bonuses add up to more", () => {
  // Ben wins 11 small hands (9 each = 99), then Ann gins against 81: 101. Ann 101 + 100 + 20 = 221, Ben 99 + 220 = 319.
  const many = [], kn = [];
  for (let i = 0; i < 11; i++) { many.push(dw(10, 1)); kn.push({ knock: 1 }); }
  many.push(dw(0, 81)); kn.push({ knock: 0 });
  const st = SP.status(play(SP, "gin", ["Ann", "Ben"], { target: 100 }, many, kn));
  eq(st.totals, [221, 319]);
  eq(st.winners, [0]);
});
test("a half-typed hand scores nothing", () => {
  const g = play(SP, "gin", ["Ann", "Ben"], { target: 100 }, [[{ dw: 0 }, {}]], [{ knock: 0 }]);
  eq(SP.status(g).totals, [0, 0]);
});
test("the default target is 100", () => ok(SP.newGame("gin", ["A", "B"]).opts.target === 100));
