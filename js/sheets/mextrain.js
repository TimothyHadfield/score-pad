/* mextrain.js — Mexican Train dominoes: one round per double, pips left in hand, low total wins. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  const SETS = [9, 12, 15];
  /** The highest double of the set in play (12 unless the game says 9 or 15). */
  function setOf(game) { const s = SP.n(game.opts && game.opts.set); return SETS.includes(s) ? s : 12; }
  /** One round per double, from the highest down to the double blank: 13 with a double-12 set. */
  function roundsFor(game) { return setOf(game) + 1; }
  /** The double that starts round i (0-based): 12, 11, ... 0. -1 past the end. */
  function startDouble(game, i) {
    const d = setOf(game) - i;
    return d >= 0 ? d : -1;
  }

  SP.add({
    id: "mextrain", name: "Mexican Train", group: "board", order: 30,
    blurb: "Pips left, low score wins",
    players: [2, 8],
    low: true,
    fixedRounds: roundsFor,
    fields: [{ key: "pts", label: "Pips left", type: "num", max: 999, neg: false }],
    options: [
      { key: "set", label: "Domino set", type: "seg", choices: [[9, "Double 9"], [12, "Double 12"], [15, "Double 15"]], def: 12, help: "One round for each double, from the highest down to the blank." },
    ],
    rowLabel: (i, game) => { const d = startDouble(game, i); return d >= 0 ? d + "-" + d : String(i + 1); },
    meta: (game, status) => {
      const d = startDouble(game, status ? SP.n(status.round) : 0);
      return d >= 0 ? "Starts on the double " + d : "";
    },
    help: [
      "Each round starts on the double shown at the left, from the highest down to the double blank.",
      "After the round, enter the pips left in each hand. The player who went out enters 0.",
      "Lowest total after the last round wins.",
      "The double blank counts 0 here. Many tables count it as 50: if yours does, add the 50 yourself.",
    ],
    source: "pagat.com/domino/train.html (double blank = 0; some house rules say 50).",
  });

  if (typeof module === "object" && module.exports) module.exports = { setOf, roundsFor, startDouble };
})(typeof self !== "undefined" ? self : globalThis);
