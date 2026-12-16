/* minigolf.js — Mini golf and disc golf: strokes per hole, par per hole, low total wins. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  function defaultPar(game) { return SP.n(game.opts && game.opts.par) || 3; }
  /** Par for hole i (0-based): the hole's own par if one was tapped, else the game's usual par. */
  function parFor(game, i) {
    const rd = game.rounds[i];
    return rd && SP.has(rd.r && rd.r.par) ? SP.n(rd.r.par) : defaultPar(game);
  }
  /** The most a hole can score (0 = no limit). Minigolf competition: stop after six strokes and score 7. */
  function capOf(game) { const c = SP.n(game.opts && game.opts.cap); return c > 0 ? c : 0; }
  /** What a hole counts for: the strokes typed, or the limit when over it. */
  function holeScore(game, strokes) { const c = capOf(game), v = SP.n(strokes); return c && v > c ? c : v; }
  /** A player's strokes against par over the holes they have a score on: { holes, strokes, par, diff }. */
  function vsPar(game, p) {
    let holes = 0, strokes = 0, par = 0;
    game.rounds.forEach((rd, i) => {
      const c = rd.p[p];
      if (!c || !SP.has(c.pts)) return;
      holes++; strokes += holeScore(game, c.pts); par += parFor(game, i);
    });
    return { holes, strokes, par, diff: strokes - par };
  }
  /** 0 → "E", 3 → "+3", -2 → "−2". */
  function parText(diff) { return diff === 0 ? "E" : diff > 0 ? "+" + diff : "−" + -diff; }
  function holesOf(game) { return SP.n(game.opts && game.opts.holes) === 9 ? 9 : 18; }

  SP.add({
    id: "minigolf", name: "Mini golf", group: "yard", order: 30,
    blurb: "Strokes per hole, disc golf too",
    players: [1, 8],
    rowWord: "Hole",
    low: true,
    fixedRounds: holesOf,
    fields: [{ key: "pts", label: "Strokes", type: "num", max: 20, neg: false }],
    roundFields: [{ key: "par", label: "Par", type: "seg", choices: [[2, "2"], [3, "3"], [4, "4"], [5, "5"]] }],
    options: [
      { key: "holes", label: "Holes", type: "seg", choices: [[9, "9"], [18, "18"]], def: 18 },
      { key: "par", label: "Usual par", type: "seg", choices: [[2, "2"], [3, "3"], [4, "4"]], def: 3, help: "Every hole starts at this par. Change one hole's par on the sheet." },
      { key: "cap", label: "Most strokes", type: "seg", choices: [[0, "No limit"], [7, "7"]], def: 0,
        help: "Minigolf competition rules stop a hole after six strokes and score it 7. Disc golf has no limit." },
    ],
    score: (round, game) => round.p.map((c) => holeScore(game, c && c.pts)),
    cell: (round, p, game) => {
      const v = SP.n(round.p[p] && round.p[p].pts), c = capOf(game);
      return { t: String(holeScore(game, v)), s: c && v > c ? "max" : "" };
    },
    extra: (game, p) => { const v = vsPar(game, p); return v.holes ? parText(v.diff) : ""; },
    meta: (game, status) => {
      const i = status ? SP.n(status.round) : 0;
      return "Hole " + (i + 1) + " of " + holesOf(game) + " · par " + parFor(game, i);
    },
    help: [
      "Enter each player's strokes on the hole. Lowest total wins.",
      "Tap Par to change that hole's par. Holes start at the usual par chosen at setup.",
      "Under each total is the score against par for the holes played: E is even, +3 is three over, −2 is two under.",
      "Disc golf: count every throw and every penalty throw. Minigolf competitions stop a hole after six strokes and score 7: choose Most strokes 7 at setup.",
    ],
    source: "Disc golf: PDGA Official Rules 808 Scoring, pdga.com/rules/official-rules-disc-golf/808. Minigolf: British Minigolf Association Competition Rules (January 2026) 3.3.1, bmga.online. Both read 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { parFor, vsPar, parText, holesOf, capOf, holeScore };
})(typeof self !== "undefined" ? self : globalThis);
