/* wingspan.js — Wingspan: the end-of-game scoring categories as fixed rows, high total wins. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  // [short row label, full name]. Categories and arithmetic only.
  const BASE = [
    ["Birds", "Points printed on your birds"],
    ["Bonus", "Bonus cards"],
    ["Goals", "End-of-round goals"],
    ["Eggs", "Eggs, 1 point each"],
    ["Food", "Food stored on birds, 1 point each"],
    ["Tucked", "Cards tucked under birds, 1 point each"],
  ];
  const NECTAR = ["Nectar", "Nectar spent, in each habitat: 5 for the most, 2 for second"];

  /** The category rows for this game: six, or seven with the nectar row switched on. */
  function categories(game) { return game.opts && game.opts.nectar ? BASE.concat([NECTAR]) : BASE; }
  function rowCount(game) { return game.opts && game.opts.nectar ? 7 : 6; }

  SP.add({
    id: "wingspan", name: "Wingspan", group: "board", order: 40,
    blurb: "End-of-game categories added up",
    players: [1, 5],
    rowWord: "Category",
    fixedRounds: rowCount,
    fields: [{ key: "pts", label: "Points", type: "num", max: 300, neg: false }],
    options: [
      { key: "nectar", label: "Nectar row", type: "switch", def: false, help: "For the Oceania expansion: adds a row for nectar points." },
    ],
    rowLabel: (i, game) => { const c = categories(game)[i]; return c ? c[0] : String(i + 1); },
    meta: (game, status) => { const c = categories(game)[status ? SP.n(status.round) : 0]; return c ? c[1] : ""; },
    help: [
      "At the end of the game, enter each player's points one category at a time.",
      "Eggs, stored food and tucked cards are 1 point each: just count them.",
      "The sheet adds the categories. Highest total wins.",
      "A tie goes to whoever has more unused food tokens.",
      "Nectar row (Oceania): score each of the three habitats. You need at least 1 nectar there. Tied players add the places they share and split them, rounded down: two tied for most get 3 each.",
    ],
    helpHTML: (game) => "<table class='mini'><tr><th>Row</th><th>What to count</th></tr>" +
      categories(game || {}).map((c) => "<tr><td>" + SP.esc(c[0]) + "</td><td>" + SP.esc(c[1]) + "</td></tr>").join("") + "</table>",
    source: "Stonemaier Games' Wingspan rulebook (Game End and Scoring) and Oceania Expansion rulebook r9 (nectar), linked from stonemaiergames.com/games/wingspan/rules; the files were read as copies at cs.uwaterloo.ca/~dtompkin/archive/dtlib/base/Wingspan.pdf and concordlibrary.org/uploads/pages/doc/WS_OE_Rulebook_r9.pdf. Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { categories, rowCount };
})(typeof self !== "undefined" ? self : globalThis);
