/* any.js — the plain sheet for any game: rounds down, players across, running totals. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  SP.add({
    id: "any", name: "Any game", group: "any", order: 1,
    blurb: "Rounds down, players across",
    players: [1, 10],
    low: (g) => g.opts.win === "low",
    fixedRounds: (g) => g.opts.rounds,
    dealer: (g) => !!g.opts.dealer,
    fields: [{ key: "pts", label: "Points", type: "num", neg: true, max: 99999, quick: [-10, -5, -1, 1, 5, 10] }],
    options: [
      { key: "win", label: "Winner", type: "seg", choices: [["high", "High score"], ["low", "Low score"]], def: "high" },
      { key: "target", label: "Play to", type: "num", def: 0, max: 99999, help: "The game ends after the round in which somebody reaches this score. 0 means no target." },
      { key: "rounds", label: "Rounds", type: "num", def: 0, max: 99, help: "A set number of rounds. 0 means keep going until you finish the game yourself." },
      { key: "dealer", label: "Dealer marker", type: "switch", def: false },
    ],
    help: [
      "Tap a box, type the points for that round, tap Next.",
      "The top row is the running total. Green is whoever is winning.",
      "The quick buttons add to or take from the box you are on.",
    ],
    source: "No rules: you decide what the numbers mean.",
  });
})(typeof self !== "undefined" ? self : globalThis);
