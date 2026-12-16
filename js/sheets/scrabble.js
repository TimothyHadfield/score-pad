/* scrabble.js — Scrabble: one row per turn, running totals, and the end-of-game "Tiles left" row. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  /**
   * End-of-game adjustment from the value of each player's unplayed tiles (null = not entered yet).
   * Everybody loses their own tiles. A player who went out (0 while others still hold tiles) gains everybody else's.
   * With two or more zeros nobody can be the one who went out, so nobody gets the bonus.
   */
  function tilesLeftScores(left) {
    const delta = left.map((v) => 0 - Math.abs(SP.n(v)));
    const pool = SP.sum(left.map((v) => Math.abs(SP.n(v))));
    const outs = left.map((v, p) => (SP.has(v) && SP.n(v) === 0 ? p : -1)).filter((p) => p >= 0);
    if (outs.length === 1 && pool > 0) delta[outs[0]] += pool;
    return delta;
  }
  function leftRow(game) { const row = (game.finals && game.finals.left) || []; return game.names.map((_, p) => (SP.has(row[p]) ? SP.n(row[p]) : null)); }
  /** Totals from the turns alone, before the tiles-left row. */
  function turnTotals(game) {
    const tot = game.names.map(() => 0);
    for (const rd of game.rounds) game.names.forEach((_, p) => { tot[p] += SP.n(rd.p[p] && rd.p[p].pts); });
    return tot;
  }
  /** Highest total wins; a tie goes to whoever was ahead before the tiles-left row. */
  function scrabbleWinners(game, totals) {
    const top = SP.best(totals, false);
    if (top.length < 2) return top;
    const before = turnTotals(game), b = Math.max(...top.map((p) => before[p]));
    return top.filter((p) => before[p] === b);
  }

  SP.add({
    id: "scrabble", name: "Scrabble", group: "board", order: 10,
    blurb: "Turn by turn, tiles left at the end",
    players: [2, 4],
    rowWord: "Turn",
    turns: true,
    fields: [{ key: "pts", label: "Turn score", type: "num", max: 1999, neg: false, quick: [50] }],
    finals: [{ key: "left", label: "Tiles left", mult: -1, max: 99 }],
    finalScore: (game) => tilesLeftScores(leftRow(game)),
    over: (game) => leftRow(game).every((v) => v !== null),
    winners: scrabbleWinners,
    help: [
      "Enter each turn's score. A pass or a swap is 0.",
      "+50 is the bonus for playing all seven tiles in one turn.",
      "At the end, enter the value of the tiles each player still holds in Tiles left. The player who went out enters 0.",
      "Everybody loses their own tiles. The player who went out gains everybody else's.",
      "A tie goes to whoever was ahead before the tiles were counted.",
    ],
    source: "Hasbro's Scrabble game rules, hasbro.com/common/instruct/Scrabble_(2003).pdf (Scoring 8 and 9, How to win). Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { tilesLeftScores, turnTotals, scrabbleWinners };
})(typeof self !== "undefined" ? self : globalThis);
