/* rummikub.js — Rummikub: each game the losers score minus the tiles on their rack, the winner plus the sum.
 * Publisher's rule for the overall winner: most games won, and on equal games the higher score. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  /** Who won one game from the racks entered (null = not entered yet): whoever entered 0, or the lowest rack once all are in. */
  function roundWinners(vals) {
    const entered = vals.map((v) => SP.has(v));
    const nums = vals.map((v) => Math.abs(SP.n(v)));
    const zeros = nums.some((v, p) => entered[p] && v === 0);
    const all = entered.every(Boolean);
    const base = !zeros && all && nums.length ? Math.min(...nums) : 0;
    const winners = zeros || all ? nums.map((v, p) => (entered[p] && v === base ? p : -1)).filter((p) => p >= 0) : [];
    return { entered, nums, base, winners, all };
  }

  /**
   * One game from the value of the tiles left on each rack (null = not entered yet).
   * The player who went out enters 0: losers score minus their rack, the winner plus the sum of the others'.
   * If the game is fully entered and nobody has 0 (the pool ran out), the lowest rack wins:
   * each loser scores minus (their rack - the winner's) and the winner gets the sum. Tied winners split it (rounded down).
   */
  function rummikubRound(vals) {
    const { entered, nums, base, winners } = roundWinners(vals);
    const out = vals.map(() => 0);
    let pot = 0;
    nums.forEach((v, p) => { if (!entered[p]) return; const loss = v - base; out[p] = 0 - loss; pot += loss; });
    const share = winners.length ? Math.floor(pot / winners.length) : 0;
    winners.forEach((p) => { out[p] = share; });
    return out;
  }
  function racks(round) { return round.p.map((c) => (c && SP.has(c.pts) ? c.pts : null)); }

  /** Games won by each player, counting only games with every rack entered. */
  function gamesWon(game) {
    const won = game.names.map(() => 0);
    for (const rd of game.rounds) {
      const w = roundWinners(racks(rd));
      if (w.all) w.winners.forEach((p) => { won[p]++; });
    }
    return won;
  }
  /** "games" = the publisher's rule. A game saved before the choice existed has no opts.win and keeps the old rule (top score). */
  function winMode(game) { return (game.opts || {}).win === "games" ? "games" : "score"; }
  /** Who is ahead: most games won and then the higher score, or just the highest score. */
  function rummikubLeaders(game, totals) {
    if (winMode(game) !== "games") return SP.best(totals, false);
    const won = gamesWon(game), top = Math.max(...won);
    const tied = won.map((v, p) => (v === top ? p : -1)).filter((p) => p >= 0);
    const bestScore = Math.max(...tied.map((p) => totals[p]));
    return tied.filter((p) => totals[p] === bestScore);
  }

  SP.add({
    id: "rummikub", name: "Rummikub", group: "board", order: 20,
    blurb: "Tiles left on each rack",
    players: [2, 4],
    fields: [{ key: "pts", label: "Tiles left", type: "num", max: 999, neg: false, quick: [30] }],
    options: [
      { key: "win", label: "Winner", type: "seg", choices: [["games", "Most rounds"], ["score", "Top score"]], def: "games",
        help: "The rules say the player who won the most rounds wins, and the higher score decides equal rounds. Many tables just play for the top score." },
    ],
    score: (round) => rummikubRound(racks(round)),
    leaders: rummikubLeaders,
    winners: rummikubLeaders,
    extra: (game, p) => (winMode(game) === "games" ? "Won " + gamesWon(game)[p] : ""),
    help: [
      "After each round, enter the value of the tiles left on each rack. The player who went out enters 0.",
      "Losers score minus their tiles. The winner scores plus the sum of everybody else's.",
      "A joker left on a rack costs 30 (the +30 button).",
      "If the pool runs out and nobody can go out, enter every rack: the lowest rack wins and the others lose only the difference.",
      "Most rounds won wins, and the higher score decides equal rounds. Choose Top score at setup to play for points only.",
    ],
    source: "Rummikub rules from the maker, rummikub.com/wp-content/uploads/2019/12/2600-English-1.pdf (Scoring, Winning, sample score table). Read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { rummikubRound, roundWinners, gamesWon, rummikubLeaders };
})(typeof self !== "undefined" ? self : globalThis);
