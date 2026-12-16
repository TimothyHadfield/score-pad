/* canasta.js — Classic Canasta: canastas, red threes, going out and card points for each side, to 5000.
 * The line under each total is the opening meld that side needs now. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const V = { nat: 500, mix: 300, red3: 100, allRed: 800, out: 100, concealed: 200 };

  /** Red threes: 100 each, 800 for all four; counted against a side that never melded. */
  function redThrees(count, noMeld) {
    const c = SP.clamp(SP.n(count), 0, 4);
    const v = c >= 4 ? V.allRed : V.red3 * c;
    return noMeld && v ? -v : v;
  }
  /** The opening meld a side needs with this total: 15 below zero, 50 under 1500, 90 under 3000, then 120. */
  function minMeld(total) { return total < 0 ? 15 : total < 1500 ? 50 : total < 3000 ? 90 : 120; }
  /**
   * One side's score for a hand. c = { nat, mix, red3, nomeld, cards }: natural and mixed canastas, red threes,
   * a tick when the side never melded, card points (melded minus left in hand). out: "" | "out" | "concealed".
   */
  function sideScore(c, out) {
    c = c || {};
    const bonus = out === "concealed" ? V.concealed : out === "out" ? V.out : 0;
    return V.nat * SP.n(c.nat) + V.mix * SP.n(c.mix) + redThrees(c.red3, !!c.nomeld) + SP.n(c.cards) + bonus;
  }
  function outOf(round, p) {
    const r = round.r || {};
    if (!SP.has(r.out) || +r.out !== p) return "";
    return r.conc ? "concealed" : "out";
  }
  function roundScores(round) { return round.p.map((c, p) => sideScore(c, outOf(round, p))); }

  SP.add({
    id: "canasta", name: "Canasta", group: "card", order: 60,
    blurb: "Classic, to 5000",
    players: [2, 3],
    side: "Team",
    rowWord: "Hand",
    dealer: false,
    fields: [
      { key: "nat", label: "Natural canastas", type: "num", max: 12, neg: false, optional: true },
      { key: "mix", label: "Mixed canastas", type: "num", max: 12, neg: false, optional: true },
      { key: "red3", label: "Red 3s", type: "num", max: 4, neg: false, optional: true },
      { key: "nomeld", label: "No melds", type: "check" },
      { key: "cards", label: "Card points", type: "num", max: 9995, neg: true },
    ],
    roundFields: [
      { key: "out", label: "Went out", type: "player" },
      { key: "conc", label: "Concealed", type: "seg", choices: [["", "No"], ["yes", "Yes"]] },
    ],
    options: [
      { key: "target", label: "Play to", type: "num", def: 5000, max: 99995, help: "The game ends after the hand in which a side reaches this score. The higher total wins. 0 means no target." },
    ],
    filled: (round, p) => SP.has(round.p[p] && round.p[p].cards),
    score: (round) => roundScores(round),
    extra: (game, p, totals) => "Open " + minMeld(SP.n(totals[p])),
    meta: (game, status) => "Hand " + (status.round + 1) + (SP.n(game.opts.target) > 0 ? " · to " + SP.n(game.opts.target) : ""),
    help: [
      "After each hand, type each side's natural and mixed canastas and its red 3s. Leave a box empty for none.",
      "Tick No melds for a side that never melded: its red 3s then count against it.",
      "Card points: the value of the cards melded, minus the cards left in hand. Use the minus key if the hand was worth more.",
      "Tap who went out, and Concealed if they went out in one turn without melding before.",
      "The line under each total is the opening meld that side needs now.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Scores</th><th>Points</th></tr>" +
      "<tr><td>Natural canasta</td><td>500</td></tr><tr><td>Mixed canasta</td><td>300</td></tr>" +
      "<tr><td>Red 3</td><td>100</td></tr><tr><td>All four red 3s</td><td>800</td></tr>" +
      "<tr><td>Going out</td><td>100</td></tr><tr><td>Going out concealed</td><td>200</td></tr></table>" +
      "<table class='mini'><tr><th>Card</th><th>Points</th></tr>" +
      "<tr><td>Joker</td><td>50</td></tr><tr><td>2, Ace</td><td>20</td></tr><tr><td>8 to King</td><td>10</td></tr>" +
      "<tr><td>4 to 7, black 3</td><td>5</td></tr></table>" +
      "<table class='mini'><tr><th>Your total</th><th>Opening meld</th></tr>" +
      "<tr><td>Below 0</td><td>15</td></tr><tr><td>0 to 1495</td><td>50</td></tr><tr><td>1500 to 2995</td><td>90</td></tr><tr><td>3000 or more</td><td>120</td></tr></table>",
    source: "pagat.com/rummy/canasta.html (Classic Canasta). Checked 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { redThrees, minMeld, sideScore, roundScores, V };
})(typeof self !== "undefined" ? self : globalThis);
