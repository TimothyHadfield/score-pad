// Classic Canasta: canastas 500 / 300, red threes 100 (800 for four, minus with no meld), out 100 / concealed 200, to 5000.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("canasta");

// Worked example (added by hand): a whole game to 5000, two partnerships. Values from pagat's Classic Canasta.
// H1  N-S: 1 natural 500 + 2 mixed 600 + 2 red threes 200 + cards 320 + out 100            = 1720
//     E-W: 1 mixed 300 + 1 red three 100 + cards 85                                         =  485
// H2  N-S: never melded: 1 red three -100 + cards -145                                      = -245
//     E-W: 2 natural 1000 + 1 mixed 300 + 3 red threes 300 + cards 410 + out concealed 200  = 2210
// H3  N-S: 1 natural 500 + 1 mixed 300 + cards 265                                          = 1065
//     E-W: 1 natural 500 + 3 mixed 900 + all four red threes 800 + cards 380 + out 100      = 2680
// Running: N-S 1720, 1475, 2540.  E-W 485, 2695, 5375.  E-W pass 5000 in hand 3 and win.
// Opening meld needed: start 50 / 50; after H1 90 / 50; after H2 50 / 90.
const GAME = [
  [{ nat: 1, mix: 2, red3: 2, cards: 320 }, { mix: 1, red3: 1, cards: 85 }],
  [{ red3: 1, nomeld: true, cards: -145 }, { nat: 2, mix: 1, red3: 3, cards: 410 }],
  [{ nat: 1, mix: 1, cards: 265 }, { nat: 1, mix: 3, red3: 4, cards: 380 }],
];
const OUT = [{ out: 0 }, { out: 1, conc: "yes" }, { out: 1, conc: "" }];
const NAMES = ["N-S", "E-W"];

test("worked game: each hand's score", () => {
  const g = play(SP, "canasta", NAMES, {}, GAME, OUT);
  eq(GAME.map((_, i) => SP.roundScores(def, g, i)), [[1720, 485], [-245, 2210], [1065, 2680]]);
});
test("worked game: running totals, the opening meld line, over at 5000", () => {
  const want = [[1720, 485], [1475, 2695], [2540, 5375]];
  const open = [["Open 90", "Open 50"], ["Open 50", "Open 90"], ["Open 90", "Open 120"]];
  want.forEach((w, i) => {
    const s = SP.status(play(SP, "canasta", NAMES, {}, GAME.slice(0, i + 1), OUT));
    eq(s.totals, w); eq(s.sub, open[i]); eq(s.over, i === 2);
  });
  eq(SP.status(play(SP, "canasta", NAMES, {}, GAME, OUT)).winners, [1]);
  eq(SP.status(SP.newGame("canasta", NAMES, {})).sub, ["Open 50", "Open 50"]);
});
test("opening meld by total: the edges", () => {
  eq([-5, 0, 1495, 1500, 2995, 3000, 7000].map(mod.minMeld), [15, 50, 50, 90, 90, 120, 120]);
});
test("red threes: 100 each, 800 for all four, against a side with no meld", () => {
  eq([0, 1, 2, 3, 4].map((c) => mod.redThrees(c, false)), [0, 100, 200, 300, 800]);
  eq([1, 3, 4].map((c) => mod.redThrees(c, true)), [-100, -300, -800]);
  eq(mod.redThrees(undefined, true), 0);
});
test("going out 100, concealed 200, and only for the side that went out", () => {
  eq(mod.sideScore({ cards: 100 }, "out"), 200);
  eq(mod.sideScore({ cards: 100 }, "concealed"), 300);
  eq(mod.sideScore({ cards: 100 }, ""), 100);
  const g = play(SP, "canasta", NAMES, {}, [[{ cards: 100 }, { cards: 60 }]], [{ conc: "yes" }]);   // nobody went out: the stock ran dry
  eq(SP.status(g).totals, [100, 60]);
});
test("both sides pass 5000 in the same hand: the higher total wins; level totals share it", () => {
  const big = { nat: 8, mix: 3, cards: 300 };              // 4000 + 900 + 300 = 5200
  const s = SP.status(play(SP, "canasta", NAMES, {}, [[big, { nat: 8, mix: 3, cards: 250 }]], [{ out: 1 }]));
  eq(s.totals, [5200, 5250]); eq(s.over, true); eq(s.winners, [1]);
  const t = SP.status(play(SP, "canasta", NAMES, {}, [[big, big]]));
  eq(t.winners, [0, 1]);
});
test("a negative total needs only 15; a side is entered once its card points are in", () => {
  const g = play(SP, "canasta", NAMES, {}, [[{ red3: 2, nomeld: true, cards: -90 }, { nat: 1 }]]);
  eq(SP.status(g).totals, [-290, 500]);
  eq(SP.status(g).sub[0], "Open 15");
  eq(SP.cellFilled(def, g, 0, 0), true); eq(SP.cellFilled(def, g, 0, 1), false);
  eq(SP.status(g).over, false);
  ok(def.options[0].def === 5000);
});
