/* nertz.js — Nertz: each hand, +1 for every card played to the middle and -2 for every card left in the Nertz pile. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const PER_CARD = 1, PER_LEFT = 2;

  /** One player's hand: cards played to the middle, cards left in the Nertz pile. */
  function handScore(mid, left) { return PER_CARD * SP.n(mid) - PER_LEFT * SP.n(left); }
  function roundScores(round) { return round.p.map((c) => handScore(c && c.mid, c && c.left)); }

  SP.add({
    id: "nertz", name: "Nertz", group: "card", order: 70,
    blurb: "Middle cards minus pile",
    players: [2, 8],
    rowWord: "Hand",
    fields: [
      { key: "mid", label: "To middle", type: "num", max: 52, neg: false },
      { key: "left", label: "Pile left", type: "num", max: 13, neg: false, optional: true },
    ],
    options: [
      { key: "target", label: "Play to", type: "num", def: 100, max: 9999, help: "The game ends after the hand in which somebody reaches this score. The highest total wins. 0 means no target." },
    ],
    score: (round) => roundScores(round),
    cell: (round, p) => {
      const c = round.p[p] || {};
      return { t: String(handScore(c.mid, c.left)), s: SP.n(c.left) > 0 ? "−" + PER_LEFT * SP.n(c.left) : "" };
    },
    meta: (game, status) => "Hand " + (status.round + 1) + (SP.n(game.opts.target) > 0 ? " · to " + SP.n(game.opts.target) : ""),
    help: [
      "After each hand, sort the middle piles by card back and count each player's cards.",
      "Type the cards played to the middle, then the cards still in the Nertz pile. Leave the pile empty for whoever called Nertz.",
      "The sheet gives 1 point for each middle card and takes 2 for each pile card.",
    ],
    source: "pagat.com/patience/nerts.html (Nerts / Racing Demon). Checked 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { handScore, roundScores, PER_CARD, PER_LEFT };
})(typeof self !== "undefined" ? self : globalThis);
