/* euchre.js — Euchre (two teams): each hand, which team called trump, whether it went alone, and the tricks each team took.
 * Makers take 3 or 4 tricks = 1. All 5 = 2 (4 when alone). Fewer than 3 = euchred, the other team scores 2. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const MADE = 1, MARCH = 2, LONE_MARCH = 4, EUCHRED = 2;

  /** One hand. tricks = [a, b]; maker = 0 or 1 (anything else: nobody scores, the sheet cannot tell); alone = bool.
   *  Returns { pts: [a, b], how: "march" | "alone" | "euchred" | "" }. */
  function handResult(tricks, maker, alone) {
    const pts = [0, 0];
    if (maker !== 0 && maker !== 1) return { pts, how: "", maker: -1 };
    const m = SP.n(tricks[maker]);
    if (m >= 5) { pts[maker] = alone ? LONE_MARCH : MARCH; return { pts, how: alone ? "alone" : "march", maker }; }
    if (m >= 3) { pts[maker] = MADE; return { pts, how: "", maker }; }
    pts[1 - maker] = EUCHRED;
    return { pts, how: "euchred", maker };
  }
  function roundResult(round) {
    const c = round.p || [], r = round.r || {};
    const maker = SP.has(r.maker) ? +r.maker : -1;
    if (maker < 0 || !SP.has(c[maker] && c[maker].tr)) return { pts: [0, 0], how: "", maker };
    return handResult([c[0] && c[0].tr, c[1] && c[1].tr], maker, r.alone === "y");
  }

  SP.add({
    id: "euchre", name: "Euchre", group: "card", order: 82,
    blurb: "March, euchred, alone",
    players: [2, 2],
    side: "Team",
    rowWord: "Hand",
    fields: [{ key: "tr", label: "Tricks", type: "num", max: 5, neg: false }],
    roundFields: [
      { key: "maker", label: "Called trump", type: "player" },
      { key: "alone", label: "Alone", type: "seg", choices: [["y", "Yes"]] },
    ],
    options: [
      { key: "target", label: "Play to", type: "seg", choices: [[5, "5"], [7, "7"], [10, "10"]], def: 10, help: "The first team to reach this score wins. The rules allow 5, 7 or 10, agreed before the game." },
    ],
    score: (round) => roundResult(round).pts,
    cell: (round, p) => {
      const r = roundResult(round);
      if (r.maker < 0) return { t: "0", s: "" };
      return { t: String(r.pts[p]), s: r.how === "euchred" ? (p === r.maker ? "euchred" : "") : (p === r.maker ? r.how : "") };
    },
    meta: (game, status) => "Hand " + (status.round + 1) + " · to " + SP.n(game.opts.target),
    help: [
      "After each hand, tap the team that called trump, tap Alone if one of them played without a partner, then type the tricks each team took.",
      "The team that called trump scores 1 for 3 or 4 tricks and 2 for all 5.",
      "Alone and all 5 tricks scores 4. Alone with 3 or 4 tricks still scores 1.",
      "With fewer than 3 tricks that team is euchred and the other team scores 2.",
      "A hand scores nothing until the team that called trump is tapped.",
    ],
    source: "Bicycle (The United States Playing Card Company), bicyclecards.com/how-to-play/euchre. Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { handResult, MADE, MARCH, LONE_MARCH, EUCHRED };
})(typeof self !== "undefined" ? self : globalThis);
