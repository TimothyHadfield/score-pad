/* phase10.js — Phase 10: points left in hand each hand, plus a tick when the phase was finished.
 * Low total wins among the players who have finished phase 10. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const LAST = 10;

  /** How many phases a player has finished in the first `rounds` hands (all hands when left out). Never more than 10. */
  function phasesDone(game, p, rounds) {
    const lim = rounds === undefined ? game.rounds.length : Math.min(rounds, game.rounds.length);
    let c = 0;
    for (let i = 0; i < lim; i++) { const cell = game.rounds[i].p[p]; if (cell && cell.done) c++; }
    return Math.min(c, LAST);
  }
  /** Columns that have finished phase 10 within the first `rounds` hands. */
  function finishers(game, rounds) {
    return game.names.map((_, p) => p).filter((p) => phasesDone(game, p, rounds) >= LAST);
  }
  /** Points for one hand: just what was left in hand. */
  function handScores(round) { return round.p.map((c) => SP.n(c && c.pts)); }
  /** Lowest total among the players who finished phase 10 (every one of them on a tie). */
  function pickWinners(game, totals, rounds) {
    const fin = finishers(game, rounds);
    if (!fin.length) return [];
    const low = Math.min(...fin.map((p) => totals[p]));
    return fin.filter((p) => totals[p] === low);
  }

  SP.add({
    id: "phase10", name: "Phase 10", group: "card", order: 10,
    blurb: "Hand points and phases",
    players: [2, 6],
    rowWord: "Hand",
    low: true,
    dealer: true,
    fields: [
      { key: "pts", label: "Points left", type: "num", max: 995, neg: false, quick: [5, 10, 15, 25] },
      { key: "done", label: "Phase done", type: "check" },
    ],
    score: (round) => handScores(round),
    cell: (round, p) => ({ t: String(SP.n(round.p[p] && round.p[p].pts)), s: round.p[p] && round.p[p].done ? "✓" : "" }),
    over: (game, totals, done) => done > 0 && done === game.rounds.length && finishers(game, done).length > 0,
    winners: (game, totals) => pickWinners(game, totals, SP.completeRounds(SP.get("phase10"), game)),
    extra: (game, p) => { const d = phasesDone(game, p); return d >= LAST ? "Finished" : "Phase " + (d + 1); },
    meta: (game, status) => "Hand " + (status.round + 1),
    help: [
      "After each hand, type the points left in each player's hand. Whoever went out gets 0.",
      "Tick Phase done for everyone who laid down their phase that hand. The sheet keeps each player's phase.",
      "The game ends after a hand in which somebody finishes phase 10. If more than one does, the lowest total wins.",
      "If those totals are level too, the tied players play phase 10 again and the first to go out wins.",
      "The quick buttons add one card at a time.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Card left in hand</th><th>Points</th></tr>" +
      "<tr><td>1 to 9</td><td>5</td></tr><tr><td>10 to 12</td><td>10</td></tr>" +
      "<tr><td>Skip</td><td>15</td></tr><tr><td>Wild</td><td>25</td></tr></table>",
    source: "Mattel's Phase 10 instruction sheet, service.mattel.com/instruction_sheets/GKD74-Eng.pdf (Scoring, Winning the game). Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { phasesDone, finishers, handScores, pickWinners, LAST };
})(typeof self !== "undefined" ? self : globalThis);
