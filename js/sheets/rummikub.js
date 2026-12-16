/* rummikub.js — Rummikub: each round the losers score minus the tiles on their rack, the winner plus the sum. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  /**
   * One round from the value of the tiles left on each rack (null = not entered yet).
   * The player who went out enters 0: losers score minus their rack, the winner plus the sum of the others'.
   * If the round is fully entered and nobody has 0 (the pool ran out), the lowest rack wins:
   * each loser scores minus (their rack - the winner's) and the winner gets the sum. Tied winners split it (rounded down).
   */
  function rummikubRound(vals) {
    const entered = vals.map((v) => SP.has(v));
    const nums = vals.map((v) => Math.abs(SP.n(v)));
    const zeros = nums.some((v, p) => entered[p] && v === 0);
    const all = entered.every(Boolean);
    const base = !zeros && all && nums.length ? Math.min(...nums) : 0;
    const winners = zeros || all ? nums.map((v, p) => (entered[p] && v === base ? p : -1)).filter((p) => p >= 0) : [];
    const out = vals.map(() => 0);
    let pot = 0;
    nums.forEach((v, p) => { if (!entered[p]) return; const loss = v - base; out[p] = 0 - loss; pot += loss; });
    const share = winners.length ? Math.floor(pot / winners.length) : 0;
    winners.forEach((p) => { out[p] = share; });
    return out;
  }

  SP.add({
    id: "rummikub", name: "Rummikub", group: "board", order: 20,
    blurb: "Tiles left on each rack",
    players: [2, 4],
    fields: [{ key: "pts", label: "Tiles left", type: "num", max: 999, neg: false, quick: [30] }],
    score: (round) => rummikubRound(round.p.map((c) => (c && SP.has(c.pts) ? c.pts : null))),
    help: [
      "After each round, enter the value of the tiles left on each rack. The player who went out enters 0.",
      "Losers score minus their tiles. The winner scores plus the sum of everybody else's. Highest total wins.",
      "A joker left on a rack costs 30 (the +30 button).",
      "If the pool runs out and nobody can go out, enter every rack: the lowest rack wins and the others lose only the difference.",
    ],
    source: "Rummikub rules (rummikub.com / Pressman).",
  });

  if (typeof module === "object" && module.exports) module.exports = { rummikubRound };
})(typeof self !== "undefined" ? self : globalThis);
