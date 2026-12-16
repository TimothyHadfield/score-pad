/* azul.js — Azul: per round the points from placing tiles and the tiles on the floor line; end-of-game bonuses. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  // Floor line spaces cost 1, 1, 2, 2, 2, 3, 3: the penalty for k tiles is the running sum.
  const FLOOR = [0, 1, 2, 4, 6, 8, 11, 14];
  function floorPenalty(k) { return FLOOR[SP.clamp(Math.round(SP.n(k)), 0, 7)]; }

  /**
   * Walks the rounds in order. A score can never go below 0, so what a round really adds depends on the score before it.
   * Returns { deltas[i][p], totals[p] } (totals before the end-of-game bonuses).
   */
  function azulRounds(game) {
    const tot = game.names.map(() => 0), deltas = [];
    game.rounds.forEach((rd) => {
      deltas.push(game.names.map((_, p) => {
        const c = rd.p[p] || {};
        if (!SP.has(c.pts) && !SP.has(c.floor)) return 0;
        const placed = Math.max(0, SP.n(c.pts));
        const next = Math.max(0, tot[p] + placed - floorPenalty(c.floor));
        const d = next - tot[p];
        tot[p] = next;
        return d;
      }));
    });
    return { deltas, totals: tot };
  }
  /** Highest total wins; a tie goes to the player with more complete rows. */
  function azulWinners(game, totals) {
    const top = SP.best(totals, false);
    if (top.length < 2) return top;
    const rows = (game.finals && game.finals.rows) || [], b = Math.max(...top.map((p) => SP.n(rows[p])));
    return top.filter((p) => SP.n(rows[p]) === b);
  }

  SP.add({
    id: "azul", name: "Azul", group: "board", order: 50,
    blurb: "Placing points, floor line, end bonuses",
    players: [2, 4],
    fields: [
      { key: "pts", label: "Placing points", type: "num", max: 99, neg: false },
      { key: "floor", label: "Floor tiles", type: "num", max: 7, neg: false, optional: true },
    ],
    finals: [
      { key: "rows", label: "Rows", mult: 2, max: 5 },
      { key: "cols", label: "Columns", mult: 7, max: 5 },
      { key: "colors", label: "Colors", mult: 10, max: 5 },
    ],
    score: (round, game, i) => azulRounds(game).deltas[i] || game.names.map(() => 0),
    cell: (round, p, game, i) => {
      const d = (azulRounds(game).deltas[i] || [])[p] || 0, pen = floorPenalty(round.p[p] && round.p[p].floor);
      return { t: String(d), s: pen ? "−" + pen : "" };
    },
    winners: azulWinners,
    help: [
      "Each round, enter the points a player got from placing tiles on the wall, then how many tiles sit on their floor line.",
      "The sheet turns the floor tiles into the penalty. A score never drops below 0.",
      "The starting player marker counts as a floor tile.",
      "At the end, count each player's complete rows, columns and colors (all five of one color).",
      "A tie goes to the player with more complete rows.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Floor tiles</th>" + [1, 2, 3, 4, 5, 6, 7].map((k) => "<td>" + k + "</td>").join("") + "</tr>" +
      "<tr><th>Penalty</th>" + [1, 2, 3, 4, 5, 6, 7].map((k) => "<td>−" + FLOOR[k] + "</td>").join("") + "</tr></table>" +
      "<table class='mini'><tr><th>At the end</th><th>Each</th></tr><tr><td>Complete row</td><td>2</td></tr><tr><td>Complete column</td><td>7</td></tr><tr><td>Complete color</td><td>10</td></tr></table>",
    source: "Azul rulebook, Plan B Games / Next Move (Scoring, End of the game), read as the copy at dover.nh.gov/Assets/government/city-operations/library/borrow/library-of-things/azul-rulebook.pdf. Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { floorPenalty, azulRounds, azulWinners };
})(typeof self !== "undefined" ? self : globalThis);
