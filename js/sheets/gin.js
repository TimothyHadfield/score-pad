/* gin.js — Gin Rummy (2 players): each hand, who knocked and the unmatched card points each player was left with.
 * Knock = the knocker scores the difference. Gin (knocker left with 0) = the other count plus 20.
 * Undercut (the other player is level or lower) = that player scores the difference plus 10.
 * At the target the game ends and the bonuses are added: 100 for the game, 20 for every hand won, 100 for a shutout. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const GIN = 20, UNDERCUT = 10, GAME = 100, PER_HAND = 20, SHUTOUT = 100;

  /** One hand. dw = unmatched points [a, b]; knocker = 0 or 1 (anything else: the lower count is taken as the knocker,
   *  and level counts score nothing). Returns { pts: [a, b], how: "gin" | "undercut" | "knock" | "", win: column or -1 }. */
  function handResult(dw, knocker) {
    const d = [SP.n(dw[0]), SP.n(dw[1])], pts = [0, 0];
    const k = knocker === 0 || knocker === 1 ? knocker : (d[0] < d[1] ? 0 : d[1] < d[0] ? 1 : -1);
    if (k < 0) return { pts, how: "", win: -1 };
    const o = 1 - k;
    if (d[k] === 0) { pts[k] = d[o] + GIN; return { pts, how: "gin", win: k }; }
    if (d[o] <= d[k]) { pts[o] = d[k] - d[o] + UNDERCUT; return { pts, how: "undercut", win: o }; }
    pts[k] = d[o] - d[k];
    return { pts, how: "knock", win: k };
  }
  function roundResult(round) {
    const c = round.p || [];
    if (!SP.has(c[0] && c[0].dw) || !SP.has(c[1] && c[1].dw)) return { pts: [0, 0], how: "", win: -1 };   // half typed: nothing yet
    return handResult([c[0].dw, c[1].dw], round.r && SP.has(round.r.knock) ? +round.r.knock : -1);
  }
  /** Points and hands won so far, before any end-of-game bonus. */
  function tally(game) {
    const t = { pts: [0, 0], hands: [0, 0] };
    for (const rd of game.rounds) {
      const r = roundResult(rd);
      t.pts[0] += r.pts[0]; t.pts[1] += r.pts[1];
      if (r.win >= 0) t.hands[r.win]++;
    }
    return t;
  }
  function targetOf(game) { return SP.n(game.opts && game.opts.target); }
  /** The column that reached the target, or -1 while the game is still on. Only one player scores in a hand. */
  function gameWinner(game) {
    const t = tally(game), target = targetOf(game);
    if (!(target > 0) || Math.max(t.pts[0], t.pts[1]) < target) return -1;
    return t.pts[0] >= t.pts[1] ? 0 : 1;
  }
  /** Totals: the running points, plus the bonuses once somebody has reached the target. */
  function ginTotals(game) {
    const t = tally(game), w = gameWinner(game);
    if (w < 0) return t.pts;
    return t.pts.map((v, p) => v + PER_HAND * t.hands[p] + (p === w ? GAME + (t.hands[1 - w] === 0 ? SHUTOUT : 0) : 0));
  }

  SP.add({
    id: "gin", name: "Gin Rummy", group: "card", order: 80,
    blurb: "Knock, gin, undercut",
    players: [2, 2],
    rowWord: "Hand",
    fields: [{ key: "dw", label: "Unmatched", type: "num", max: 110, neg: false }],
    roundFields: [{ key: "knock", label: "Knocked", type: "player" }],
    options: [
      { key: "target", label: "Play to", type: "num", def: 100, max: 9999, help: "The game ends when a player reaches this score, and the bonuses are added then. 0 means no target and no bonuses." },
    ],
    score: (round) => roundResult(round).pts,
    cell: (round, p) => {
      const r = roundResult(round);
      return { t: String(r.pts[p]), s: r.win === p && r.how !== "knock" ? r.how : "" };
    },
    totals: ginTotals,
    over: (game) => gameWinner(game) >= 0,
    winners: (game, totals) => { const w = gameWinner(game); return w >= 0 ? [w] : SP.best(totals, false); },
    extra: (game, p) => "Won " + tally(game).hands[p],
    meta: (game, status) => "Hand " + (status.round + 1) + (targetOf(game) > 0 ? " · to " + targetOf(game) : ""),
    help: [
      "After each hand, tap who knocked, then type the points of unmatched cards each player was left with. Going gin is a knock with 0.",
      "The knocker scores the difference between the two counts. Gin scores the other player's count plus 20.",
      "If the other player's count is level or lower, that player scores the difference plus 10 instead.",
      "A hand nobody knocked in scores nothing: leave it out.",
      "At 100 the game ends and the sheet adds the bonuses: 100 for the game, 20 to each player for every hand won, and 100 more if the loser won no hand.",
    ],
    source: "Bicycle (The United States Playing Card Company), bicyclecards.com/how-to-play/gin-rummy. Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { handResult, tally, gameWinner, ginTotals, GIN, UNDERCUT, GAME, PER_HAND, SHUTOUT };
})(typeof self !== "undefined" ? self : globalThis);
