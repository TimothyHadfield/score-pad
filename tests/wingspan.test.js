// Wingspan: six end-of-game categories (seven with nectar) added per player, high total wins.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("wingspan");
const NAMES = ["Ann", "Ben", "Cal"];

// Worked example (added by hand): a 3-player game.
//           Ann  Ben  Cal
// Birds      42   51   38
// Bonus       7    3   11
// Goals      14   17    9
// Eggs       18   10   21
// Food        4    0    6
// Tucked      6   12    0
// total      91   93   85      Ben wins.
// Nectar      5    2    7      (Oceania row) → 96, 95, 92: Ann wins.
const ROWS = [[42, 51, 38], [7, 3, 11], [14, 17, 9], [18, 10, 21], [4, 0, 6], [6, 12, 0]];

test("base game: six categories, totals, over, winner", () => {
  const s = SP.status(play(SP, "wingspan", NAMES, {}, ROWS));
  eq(s.totals, [91, 93, 85]);
  eq(s.over, true);
  eq(s.winners, [1]);
});
test("not over while a category is missing", () => {
  const s = SP.status(play(SP, "wingspan", NAMES, {}, ROWS.slice(0, 5)));
  eq(s.totals, [85, 81, 85]);
  eq(s.over, false);
  eq(s.round, 5);
});
test("nectar row: a seventh category, and the game is not over until it is in", () => {
  const g = play(SP, "wingspan", NAMES, { nectar: true }, ROWS);
  eq(SP.status(g).over, false);
  eq(mod.rowCount(g), 7);
  const g2 = play(SP, "wingspan", NAMES, { nectar: true }, ROWS.concat([[5, 2, 7]]));
  const s = SP.status(g2);
  eq(s.totals, [96, 95, 92]);
  eq(s.over, true);
  eq(s.winners, [0]);
});
test("row labels are short (6 characters or fewer) and in scoring order", () => {
  const g = play(SP, "wingspan", NAMES, {}, []);
  const labels = [0, 1, 2, 3, 4, 5].map((i) => def.rowLabel(i, g));
  eq(labels, ["Birds", "Bonus", "Goals", "Eggs", "Food", "Tucked"]);
  ok(labels.every((l) => l.length <= 6));
  eq(def.rowLabel(6, play(SP, "wingspan", NAMES, { nectar: true }, [])), "Nectar");
  eq(mod.rowCount(g), 6);
});
test("the small line gives the full name of the category being entered", () => {
  const g = play(SP, "wingspan", NAMES, {}, ROWS.slice(0, 2));
  eq(def.meta(g, SP.status(g)), "End-of-round goals");
  const fresh = play(SP, "wingspan", NAMES, {}, []);
  eq(def.meta(fresh, SP.status(fresh)), "Points printed on your birds");
});
test("one player (the solo game) just adds up", () => {
  eq(SP.status(play(SP, "wingspan", ["Ann"], {}, ROWS.map((r) => [r[0]]))).totals, [91]);
});
test("a tie shows both", () => {
  eq(SP.status(play(SP, "wingspan", ["Ann", "Ben"], {}, [[40, 38], [5, 7], [10, 10], [12, 12], [3, 3], [0, 0]])).winners, [0, 1]);
});
