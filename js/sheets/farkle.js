/* farkle.js — Farkle: one row per turn, running total to 10,000, then everybody else gets one last turn. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  // Which dice score what (Patch Products rules, 2007). Dice must come from one roll.
  const TABLE = [
    ["Each 1", 100], ["Each 5", 50],
    ["Three 1s", 300], ["Three 2s", 200], ["Three 3s", 300], ["Three 4s", 400], ["Three 5s", 500], ["Three 6s", 600],
    ["Four of a kind", 1000], ["Five of a kind", 2000], ["Six of a kind", 3000],
    ["Straight 1 to 6", 1500], ["Three pairs", 1500], ["Four of a kind + a pair", 1500], ["Two triples", 2500],
  ];

  /**
   * Walks the turns in play order (row by row, left to right).
   * counted[i][p] = the points that turn really adds (0 while the player is not on the board yet),
   * totals, onBoard[p], and trigger = the first turn that reached the target ({ i, p }) or null.
   */
  function farkleWalk(game) {
    const open = SP.n(game.opts && game.opts.open), target = SP.n(game.opts && game.opts.target);
    const totals = game.names.map(() => 0), onBoard = game.names.map(() => open <= 0), counted = [];
    let trigger = null;
    game.rounds.forEach((rd, i) => {
      counted.push(game.names.map(() => 0));
      game.names.forEach((_, p) => {
        const c = rd.p[p];
        if (!c || !SP.has(c.pts)) return;
        const v = Math.max(0, SP.n(c.pts));
        if (!onBoard[p] && v >= open) onBoard[p] = true;
        const got = onBoard[p] ? v : 0;
        counted[i][p] = got;
        totals[p] += got;
        if (!trigger && target > 0 && totals[p] >= target) trigger = { i, p };
      });
    });
    return { counted, totals, onBoard, trigger };
  }
  function turnFilled(game, i, p) { const rd = game.rounds[i]; return !!(rd && rd.p[p] && SP.has(rd.p[p].pts)); }
  /** After the trigger, has player p had the one last turn? (The player who triggered it does not get another.) */
  function hadLastTurn(game, trigger, p) {
    if (p === trigger.p) return true;
    return turnFilled(game, p > trigger.p ? trigger.i : trigger.i + 1, p);
  }
  /** Over once somebody reached the target and every other player has had one more turn. */
  function farkleOver(game) {
    const t = farkleWalk(game).trigger;
    return !!t && game.names.every((_, p) => hadLastTurn(game, t, p));
  }

  SP.add({
    id: "farkle", name: "Farkle", group: "dice", order: 20,
    blurb: "Turn by turn to 10,000",
    players: [2, 8],
    rowWord: "Turn",
    turns: true,
    fields: [{ key: "pts", label: "Turn points", type: "num", max: 20000, neg: false, quick: [50, 100, 500, 1000] }],
    options: [
      { key: "target", label: "Play to", type: "num", def: 10000, max: 99999, help: "When somebody reaches this, everybody else gets one last turn. Highest total wins." },
      { key: "open", label: "Opening score", type: "seg", choices: [[0, "Off"], [500, "500"]], def: 500, help: "Your first banked turn must be at least this much. Smaller turns count 0 until then." },
    ],
    score: (round, game, i) => farkleWalk(game).counted[i] || game.names.map(() => 0),
    cell: (round, p, game, i) => {
      const w = farkleWalk(game), got = (w.counted[i] || [])[p] || 0, typed = SP.n(round.p[p] && round.p[p].pts);
      return { t: String(got), s: typed > got ? "<" + SP.n(game.opts.open) : "" };
    },
    over: (game) => farkleOver(game),
    extra: (game, p) => {
      const w = farkleWalk(game);
      if (w.trigger) return hadLastTurn(game, w.trigger, p) ? "" : "Last turn";
      return w.onBoard[p] ? "" : "Needs " + SP.n(game.opts.open);
    },
    help: [
      "Enter what each player banks on their turn. A farkle is 0.",
      "The sheet keeps the running totals. When somebody reaches the target, every other player gets one last turn, then the highest total wins.",
      "Opening score: until a player banks a turn of 500 or more, their turns count 0.",
      "Only dice from the same roll make a set. Using all six dice lets you roll all six again.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Dice</th><th>Points</th></tr>" +
      TABLE.map((r) => "<tr><td>" + SP.esc(r[0]) + "</td><td>" + r[1].toLocaleString("en-US") + "</td></tr>").join("") + "</table>",
    source: "Farkle rules, Patch Products (2007). House scoring varies.",
  });

  if (typeof module === "object" && module.exports) module.exports = { farkleWalk, farkleOver, TABLE };
})(typeof self !== "undefined" ? self : globalThis);
