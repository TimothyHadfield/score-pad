/* golf.js — Golf, the card game: 9 holes (or 18), low total wins. Entries may be below zero. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  /** How many holes this game runs: 9 unless 18 was chosen. */
  function holes(game) { return SP.n(game && game.opts && game.opts.holes) === 18 ? 18 : 9; }
  /** Points for one hole: the value of each player's layout, minus numbers included. */
  function holeScores(round) { return round.p.map((c) => SP.n(c && c.pts)); }

  SP.add({
    id: "golf", name: "Golf", group: "card", order: 30,
    blurb: "9 holes, low score wins",
    players: [2, 8],
    rowWord: "Hole",
    low: true,
    fixedRounds: (g) => holes(g),
    dealer: true,
    fields: [{ key: "pts", label: "Points", type: "num", max: 99, neg: true }],
    options: [
      { key: "holes", label: "Holes", type: "seg", choices: [[9, "9"], [18, "18"]], def: 9 },
    ],
    score: (round) => holeScores(round),
    meta: (game, status) => "Hole " + (status.round + 1) + " of " + holes(game),
    help: [
      "After each hole, type the value of each player's cards. Use the minus key for a score below zero.",
      "After the last hole the lowest total wins.",
      "The table is the usual six-card game. In the four-card game a 2 counts 2 and pairs do not cancel. House rules vary, so agree first.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Card</th><th>Points</th></tr>" +
      "<tr><td>Ace</td><td>1</td></tr><tr><td>2</td><td>&minus;2</td></tr><tr><td>3 to 10</td><td>its number</td></tr>" +
      "<tr><td>Jack, Queen</td><td>10</td></tr><tr><td>King</td><td>0</td></tr>" +
      "<tr><td>Two equal cards in a column</td><td>0</td></tr></table>",
    source: "pagat.com/draw/golf.html (six-card and four-card Golf). Checked 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { holes, holeScores };
})(typeof self !== "undefined" ? self : globalThis);
