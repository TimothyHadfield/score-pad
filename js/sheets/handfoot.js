/* handfoot.js — Hand and Foot: 4 rounds. Books, red threes, card points and going out are added up for each side. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const MELD = [50, 90, 120, 150];           // the opening meld each side needs, round by round
  const V = { clean: 500, dirty: 300, wild: 1500, red3: 100, out: 100 };

  /** The opening meld needed in round i (0-based). */
  function meldFor(i) { return MELD[SP.clamp(i, 0, MELD.length - 1)]; }
  /**
   * One side's score for a round.
   * c = { clean, dirty, wild, red3, cards }: books by kind, red threes (laid down minus still held),
   * card points (melded minus left in hand and foot). wentOut adds the going-out bonus.
   */
  function sideScore(c, wentOut) {
    c = c || {};
    return V.clean * SP.n(c.clean) + V.dirty * SP.n(c.dirty) + V.wild * SP.n(c.wild) + V.red3 * SP.n(c.red3) + SP.n(c.cards) + (wentOut ? V.out : 0);
  }
  function outOf(round) { return round.r && SP.has(round.r.out) ? +round.r.out : -1; }
  function roundScores(round) { const o = outOf(round); return round.p.map((c, p) => sideScore(c, p === o)); }
  function fieldsFor(game) {
    const f = [
      { key: "clean", label: "Clean books", type: "num", max: 20, neg: false, optional: true },
      { key: "dirty", label: "Dirty books", type: "num", max: 20, neg: false, optional: true },
    ];
    if (game && game.opts && game.opts.wild) f.push({ key: "wild", label: "Wild books", type: "num", max: 9, neg: false, optional: true });
    f.push({ key: "red3", label: "Red 3s", type: "num", max: 12, neg: true, optional: true });
    f.push({ key: "cards", label: "Card points", type: "num", max: 9995, neg: true });
    return f;
  }

  SP.add({
    id: "handfoot", name: "Hand and Foot", group: "card", order: 50,
    blurb: "Books, red 3s, 4 rounds",
    players: [2, 6],
    side: "Team",
    fixedRounds: MELD.length,
    fields: (g) => fieldsFor(g),
    roundFields: [{ key: "out", label: "Went out", type: "player" }],
    options: [
      { key: "wild", label: "Wild books", type: "switch", def: true, help: "A book of seven wild cards scores 1500. Turn it off if your table does not play them." },
    ],
    filled: (round, p) => SP.has(round.p[p] && round.p[p].cards),
    score: (round) => roundScores(round),
    meta: (game, status) => "Round " + (status.round + 1) + " of " + MELD.length + " · open with " + meldFor(status.round),
    help: [
      "After each round, type how many books each side finished, by kind. Leave a box empty for none.",
      "Red 3s: the number laid down. For red 3s still held, type a minus number.",
      "Card points: the value of the cards in your melds, minus the cards left in hand and foot. Use the minus key if you were caught with more than you melded.",
      "Tap who went out. The line under the name shows the opening meld needed this round. After 4 rounds the highest total wins.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Scores</th><th>Points</th></tr>" +
      "<tr><td>Clean book</td><td>500</td></tr><tr><td>Dirty book</td><td>300</td></tr><tr><td>Wild book</td><td>1500</td></tr>" +
      "<tr><td>Red 3 laid down</td><td>100</td></tr><tr><td>Red 3 still held</td><td>&minus;100</td></tr><tr><td>Going out</td><td>100</td></tr></table>" +
      "<table class='mini'><tr><th>Card</th><th>Points</th></tr>" +
      "<tr><td>Joker</td><td>50</td></tr><tr><td>2, Ace</td><td>20</td></tr><tr><td>8 to King</td><td>10</td></tr>" +
      "<tr><td>4 to 7, black 3</td><td>5</td></tr></table>",
    source: "pagat.com/rummy/handfoot.html (the four-round partnership game). Tables vary a lot: agree first. Checked 2026-12-15.",
  });

  if (typeof module === "object" && module.exports) module.exports = { sideScore, roundScores, meldFor, fieldsFor, MELD, V };
})(typeof self !== "undefined" ? self : globalThis);
