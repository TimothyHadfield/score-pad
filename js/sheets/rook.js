/* rook.js — Rook (partnership): each hand the bidding team's bid and the points each team captured.
 * Made the bid = the bidder scores what it took. Set = the bidder loses its bid and its captured points do not count.
 * The other team always scores what it took. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  /** Which column bid: the one with the highest bid typed in (only the bidding team needs to fill it). -1 = nobody. */
  function bidderOf(bids) {
    let b = -1, top = 0, tie = false;
    bids.forEach((v, p) => {
      if (!SP.has(v) || SP.n(v) <= 0) return;
      if (SP.n(v) > top) { top = SP.n(v); b = p; tie = false; }
      else if (SP.n(v) === top) tie = true;
    });
    return tie ? -1 : b;
  }
  /** One hand: bids[p] (empty for the side that did not bid) and pts[p] captured -> the score for each column. */
  function handScores(bids, pts) {
    const b = bidderOf(bids);
    return pts.map((v, p) => {
      if (p !== b) return SP.n(v);
      return SP.n(v) >= SP.n(bids[p]) ? SP.n(v) : -SP.n(bids[p]);
    });
  }
  function roundScores(round) { return handScores(round.p.map((c) => c && c.bid), round.p.map((c) => c && c.pts)); }

  SP.add({
    id: "rook", name: "Rook", group: "card", order: 40,
    blurb: "Bids, made or set",
    players: [2, 2],
    side: "Team",
    rowWord: "Hand",
    fields: [
      { key: "bid", label: "Bid", type: "num", max: 200, neg: false, optional: true, quick: [-5, 5] },
      { key: "pts", label: "Points taken", type: "num", max: 200, neg: false, quick: [-5, 5] },
    ],
    options: [
      { key: "target", label: "Play to", type: "num", def: 300, max: 9999, help: "The game ends after the hand in which a team reaches this score. 300 is the usual game; some play to 500. 0 means no target." },
    ],
    filled: (round, p) => SP.has(round.p[p] && round.p[p].pts),
    // Over once a team is at the target after a full hand, unless the teams are level: then another hand is played.
    over: (game, totals, done) => {
      const target = SP.n(game.opts && game.opts.target);
      if (!(target > 0) || !done || done !== game.rounds.length) return false;
      const top = Math.max(...totals);
      return top >= target && totals.filter((t) => t === top).length === 1;
    },
    score: (round) => roundScores(round),
    cell: (round, p) => {
      const sc = roundScores(round)[p];
      const b = bidderOf(round.p.map((c) => c && c.bid));
      return { t: String(sc), s: p === b ? (sc < 0 ? "set" : "bid " + SP.n(round.p[p].bid)) : "" };
    },
    meta: (game, status) => "Hand " + (status.round + 1) + (SP.n(game.opts.target) > 0 ? " · to " + SP.n(game.opts.target) : ""),
    help: [
      "Type the bid for the team that won the bidding and leave the other team's bid empty.",
      "Then type the points each team took in tricks.",
      "A team that makes its bid scores what it took. A team that falls short loses its bid and scores nothing for that hand. The other team always scores what it took.",
      "The rules play to 300. If both teams pass the target in the same hand the higher total wins, and level teams play another hand.",
    ],
    helpHTML: () => "<table class='mini'><tr><th>Counter</th><th>Points</th></tr>" +
      "<tr><td>Each 5</td><td>5</td></tr><tr><td>Each 10</td><td>10</td></tr><tr><td>Each 14</td><td>10</td></tr>" +
      "<tr><td>The Rook card</td><td>20</td></tr><tr><td>Whole hand</td><td>120</td></tr></table>",
    source: "Hasbro's Rook rules sheet, hasbro.com/common/instruct/Rook.PDF (the partnership game for 4: counters, failed bid, 300, ties). Read 2026-12-15. Also pagat.com/kt5/rook.html.",
  });

  if (typeof module === "object" && module.exports) module.exports = { bidderOf, handScores, roundScores };
})(typeof self !== "undefined" ? self : globalThis);
