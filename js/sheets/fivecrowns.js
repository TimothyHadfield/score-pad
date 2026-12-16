/* fivecrowns.js — Five Crowns: 11 rounds (3 cards up to 13), the wild rank rises each round, low total wins. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const ROUNDS = 11;
  const SHORT = ["3s", "4s", "5s", "6s", "7s", "8s", "9s", "10s", "Js", "Qs", "Ks"];
  const LONG = ["3s", "4s", "5s", "6s", "7s", "8s", "9s", "10s", "Jacks", "Queens", "Kings"];

  /** Cards dealt in round i (0-based): 3 in the first round, 13 in the last. */
  function cardsIn(i) { return SP.clamp(i, 0, ROUNDS - 1) + 3; }
  /** The wild rank of round i, short ("Js") or long ("Jacks"). */
  function wildOf(i, long) { return (long ? LONG : SHORT)[SP.clamp(i, 0, ROUNDS - 1)]; }
  function metaLine(i) { return "Round " + (i + 1) + " · " + cardsIn(i) + " cards · " + wildOf(i, true) + " wild"; }
  /** Points for one round: what was left in hand. */
  function roundScores(round) { return round.p.map((c) => SP.n(c && c.pts)); }

  SP.add({
    id: "fivecrowns", name: "Five Crowns", group: "card", order: 20,
    blurb: "11 rounds, low score wins",
    players: [2, 7],
    low: true,
    fixedRounds: ROUNDS,
    dealer: true,
    fields: [{ key: "pts", label: "Points left", type: "num", max: 650, neg: false, quick: [20, 50] }],
    rowLabel: (i) => wildOf(i, false),
    score: (round) => roundScores(round),
    meta: (game, status) => metaLine(status.round),
    help: [
      "After each round, type the points left in each player's hand. Whoever went out gets 0.",
      "The label on each row is that round's wild rank. The line under the name says how many cards to deal.",
      "After round 11 (Kings wild) the lowest total wins.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Card left in hand</th><th>Points</th></tr>" +
      "<tr><td>3 to 10</td><td>its number</td></tr><tr><td>Jack</td><td>11</td></tr><tr><td>Queen</td><td>12</td></tr><tr><td>King</td><td>13</td></tr>" +
      "<tr><td>This round's wild rank</td><td>20</td></tr><tr><td>Joker</td><td>50</td></tr></table>",
    source: "Five Crowns instructions from the maker, setgame.com/sites/default/files/instructions/FIVE%20CROWNS%20-%20ENGLISH_0.pdf (card values, eleven hands, low score wins). Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { cardsIn, wildOf, metaLine, roundScores, ROUNDS };
})(typeof self !== "undefined" ? self : globalThis);
