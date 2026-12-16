// Hand and Foot: books 500 / 300 / 1500, red threes +-100, card points, 100 for going out, 4 rounds, opening meld 50/90/120/150.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("handfoot");

// Worked example (added by hand): a whole 4-round partnership game. Values from pagat's table.
// R1  Us:   2 clean 1000 + 3 dirty 900 + 2 red threes 200 + cards 385 + out 100          = 2585
//     Them: 1 clean  500 + 2 dirty 600 + 1 red three  100 + cards -45 (caught in the foot) = 1155
// R2  Us:   1 clean  500 + 2 dirty 600 + a red three still held -100 + cards 120          = 1120
//     Them: 3 clean 1500 + 2 dirty 600 + 1 wild 1500 + 3 red threes 300 + cards 540 + out 100 = 4540
// R3  Us:   2 clean 1000 + 2 dirty 600 + 1 red three 100 + cards 410 + out 100            = 2210
//     Them: 2 clean 1000 + 1 dirty 300 + cards 265                                         = 1565
// R4  Us:   3 clean 1500 + 3 dirty 900 + 2 red threes 200 + cards 610 + out 100           = 3310
//     Them: 1 dirty 300 + 1 red three 100 + cards -130                                     =  270
// Running: Us 2585, 3705, 5915, 9225.  Them 1155, 5695, 7260, 7530.  Us win.
const GAME = [
  [{ clean: 2, dirty: 3, red3: 2, cards: 385 }, { clean: 1, dirty: 2, red3: 1, cards: -45 }],
  [{ clean: 1, dirty: 2, red3: -1, cards: 120 }, { clean: 3, dirty: 2, wild: 1, red3: 3, cards: 540 }],
  [{ clean: 2, dirty: 2, red3: 1, cards: 410 }, { clean: 2, dirty: 1, cards: 265 }],
  [{ clean: 3, dirty: 3, red3: 2, cards: 610 }, { dirty: 1, red3: 1, cards: -130 }],
];
const OUT = [{ out: 0 }, { out: 1 }, { out: 0 }, { out: 0 }];
const NAMES = ["Us", "Them"];

test("worked game: each round's score", () => {
  const g = play(SP, "handfoot", NAMES, {}, GAME, OUT);
  eq(GAME.map((_, i) => SP.roundScores(def, g, i)), [[2585, 1155], [1120, 4540], [2210, 1565], [3310, 270]]);
});
test("worked game: running totals, over after round 4, highest wins", () => {
  const want = [[2585, 1155], [3705, 5695], [5915, 7260], [9225, 7530]];
  want.forEach((w, i) => {
    const s = SP.status(play(SP, "handfoot", NAMES, {}, GAME.slice(0, i + 1), OUT));
    eq(s.totals, w); eq(s.over, i === 3);
  });
  eq(SP.status(play(SP, "handfoot", NAMES, {}, GAME, OUT)).winners, [0]);
  eq(SP.status(play(SP, "handfoot", NAMES, {}, GAME.slice(0, 2), OUT)).leaders, [1]);
});
test("going out is worth 100 and only to the side that went out; nobody out = no bonus", () => {
  eq(mod.sideScore({ cards: 200 }, true), 300);
  eq(mod.sideScore({ cards: 200 }, false), 200);
  const g = play(SP, "handfoot", NAMES, {}, [[{ cards: 200 }, { cards: 150 }]]);          // stock ran out
  eq(SP.status(g).totals, [200, 150]);
});
test("single values: each kind of book, red threes both ways, cards caught in hand", () => {
  eq(mod.sideScore({ clean: 1 }), 500); eq(mod.sideScore({ dirty: 1 }), 300); eq(mod.sideScore({ wild: 1 }), 1500);
  eq(mod.sideScore({ red3: 1 }), 100); eq(mod.sideScore({ red3: -2 }), -200); eq(mod.sideScore({ cards: -75 }), -75);
  eq(mod.sideScore({}), 0);
});
test("the opening meld rises: 50, 90, 120, 150", () => {
  eq([0, 1, 2, 3].map(mod.meldFor), [50, 90, 120, 150]);
  const g0 = SP.newGame("handfoot", NAMES, {});
  eq(def.meta(g0, SP.status(g0)), "Round 1 of 4 · open with 50");
  const g2 = play(SP, "handfoot", NAMES, {}, GAME.slice(0, 2), OUT);
  eq(def.meta(g2, SP.status(g2)), "Round 3 of 4 · open with 120");
  const g4 = play(SP, "handfoot", NAMES, {}, GAME, OUT);
  eq(def.meta(g4, SP.status(g4)), "Round 4 of 4 · open with 150");
});
test("a side is entered once its card points are in, even with no books", () => {
  const g = play(SP, "handfoot", NAMES, {}, [[{ clean: 2 }, { cards: -60 }]]);
  eq(SP.cellFilled(def, g, 0, 0), false); eq(SP.cellFilled(def, g, 0, 1), true);
  eq(SP.roundComplete(def, g, 0), false);
});
test("wild books can be switched off on the setup screen; three sides can play", () => {
  eq(SP.fieldsOf(def, SP.newGame("handfoot", NAMES, {})).map((f) => f.key), ["clean", "dirty", "wild", "red3", "cards"]);
  eq(SP.fieldsOf(def, SP.newGame("handfoot", NAMES, { wild: false })).map((f) => f.key), ["clean", "dirty", "red3", "cards"]);
  const g = play(SP, "handfoot", ["A", "B", "C"], {}, [[{ clean: 1, cards: 100 }, { dirty: 1, cards: 50 }, { cards: -20 }]], [{ out: 2 }]);
  eq(SP.status(g).totals, [600, 350, 80]);
  ok(def.helpHTML(g).includes("1500"));
});
