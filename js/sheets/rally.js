/* rally.js — Rally score for pickleball, ping pong and volleyball: tap who won the rally, the sheet gives the point and tracks the serve.
 * Rules:
 *   Ping pong (ITTF Laws of Table Tennis): game to 11, win by 2; the serve changes every 2 points, and every point from 10-10.
 *   Volleyball (FIVB Official Volleyball Rules): rally scoring, set to 25 (deciding set 15), win by 2; the rally winner serves.
 *   Pickleball (USA Pickleball rulebook): game to 11, win by 2; only the serving side scores. Doubles: each side has a first and
 *     a second server before a side out, except the very first service turn of the game, which starts on the second server (0-0-2).
 * The current game is game.x.log, a list of rally winners (0 or 1); everything else is worked out from it. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  const SPORTS = {
    pb: { name: "Pickleball", target: 11, serve: "sideout" },
    pp: { name: "Ping pong", target: 11, serve: "two" },
    vb: { name: "Volleyball", target: 25, serve: "winner" },
    own: { name: "Rally", target: 21, serve: "winner" },
  };

  // ------------------------------------------------------------ pure rules
  /** The rules a game is played by, from its options. */
  function rules(opts) {
    const o = opts || {};
    const key = SPORTS[o.sport] ? o.sport : "pb";
    const sp = SPORTS[key];
    const t = Math.floor(SP.n(o.target));
    return { sport: key, name: sp.name, serve: sp.serve, target: t > 0 ? t : sp.target, doubles: key === "pb" && o.doubles !== "s" };
  }

  /** The side that has won: at the target or past it and two clear. -1 while the game is on. */
  function won(pts, target) {
    for (let s = 0; s < 2; s++) if (pts[s] >= target && pts[s] - pts[1 - s] >= 2) return s;
    return -1;
  }

  /** Ping pong: who serves at a-b. Two serves each in turn; from (target-1)-all one serve each. */
  function twoServeServer(a, b, first, target) {
    const t = a + b, deuce = 2 * (target - 1);
    const turns = a >= target - 1 && b >= target - 1 ? (target - 1) + (t - deuce) : Math.floor(t / 2);
    return (first + turns) % 2;
  }

  /**
   * One game from its rally winners. first = the side serving first.
   * -> { pts, server, num (pickleball doubles: 1 or 2, else 0), over, winner,
   *      lines: [{ w, what: "point" | "sideout" | "second", scorer, pts, server, num }] }
   */
  function playGame(log, r, first) {
    const pts = [0, 0];
    let server = first ? 1 : 0;
    let num = r.doubles ? 2 : 0;                         // doubles: the game starts on the second server
    const lines = [];
    let winner = -1;
    for (const raw of log || []) {
      if (winner >= 0) break;
      const w = raw ? 1 : 0;
      let what = "point", scorer = w;
      if (r.serve === "sideout") {
        if (w === server) pts[w]++;
        else if (r.doubles && num === 1) { num = 2; what = "second"; scorer = -1; }
        else { server = w; num = r.doubles ? 1 : 0; what = "sideout"; scorer = -1; }
      } else {
        pts[w]++;
        server = r.serve === "two" ? twoServeServer(pts[0], pts[1], first ? 1 : 0, r.target) : w;
      }
      winner = won(pts, r.target);
      lines.push({ w, what, scorer, pts: pts.slice(), server, num });
    }
    return { pts, server, num, over: winner >= 0, winner, lines };
  }

  // ------------------------------------------------------------ the sheet
  function state(game) {
    const x = game.x || (game.x = {});
    if (!Array.isArray(x.log)) x.log = [];
    if (!Array.isArray(x.games) || x.games.length !== 2) x.games = [0, 0];
    if (!Array.isArray(x.done)) x.done = [];
    if (x.first !== 1) x.first = 0;
    return x;
  }
  function now(game) { const x = state(game); return playGame(x.log, rules(game.opts), x.first); }
  function serveText(r, g) { return "Serving" + (r.doubles ? ", server " + g.num : ""); }

  const css = [
    ".rally-entry{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}",
    ".rally-hint{grid-column:1/-1;font-size:.8rem;color:var(--muted);text-align:center;line-height:1.1}",
    ".rally-entry .rally-side{min-height:132px;min-width:0;padding:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;white-space:normal}",
    ".rally-nm{font-size:1.3rem;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".rally-sv{font-size:.85rem;min-height:1.1rem}",
    ".rally-serving{border-color:var(--accent)}",
    ".rally-done{padding:12px;text-align:center;font-weight:600;margin-bottom:8px}",
    ".rally-next{display:flex}",
    ".rally-next .btn{flex:1;min-height:48px}",
    ".rally-games{padding:8px 10px;margin-bottom:8px;font-size:.9rem}",
    ".rally-log{display:grid;grid-template-columns:2.4rem minmax(0,1fr) auto;font-variant-numeric:tabular-nums}",
    ".rally-log>div{padding:5px 8px;border-bottom:1px solid var(--line);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rally-no{color:var(--muted)}",
    ".rally-sc{font-weight:700;text-align:right}",
    ".rally-empty{padding:14px 8px;color:var(--muted)}",
  ].join("");

  SP.add({
    id: "rally", name: "Rally score", group: "yard", order: 40, kind: "custom",
    players: [2, 2], side: "Team", blurb: "Pickleball, ping pong, volleyball",
    options: [
      { key: "sport", label: "Sport", type: "seg", choices: [["pb", "Pickleball"], ["pp", "Ping pong"], ["vb", "Volleyball"], ["own", "Other"]], def: "pb" },
      { key: "doubles", label: "Pickleball", type: "seg", choices: [["d", "Doubles"], ["s", "Singles"]], def: "d",
        help: "Only pickleball uses this. In doubles each side has a first and a second server." },
      { key: "target", label: "Play to", type: "num", def: 0, max: 99,
        help: "0 uses the sport's usual score: 11 for pickleball and ping pong, 25 for volleyball, 21 for Other. Set 15 for a volleyball deciding set. Every game is won by 2." },
    ],
    help: [
      "Tap the side that won the rally. The sheet gives the point and moves the serve.",
      "Every game is won by 2.",
      "Pickleball: to 11, and only the serving side scores. In doubles a side out comes after both partners have served, except at the very start, which begins on the second server.",
      "Ping pong: to 11. The serve changes every 2 points, and every point from 10 all.",
      "Volleyball: to 25, or 15 for a deciding set. The rally winner gets the point and the serve.",
      "Other: every rally is a point and the winner serves, to 21 unless you set Play to.",
      "After a game, Next game keeps the games won and swaps who serves first.",
    ],
    source: "Volleyball: FIVB Official Volleyball Rules 2025-2028, rules 6.2 and 6.3.2, fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf. Ping pong: ITTF Laws of Table Tennis 2.11 and 2.13.3, read in Table Tennis England's printing (newsarchive.tabletennisengland.co.uk/content/uploads/2010/05/Laws-2015-16.pdf). Both read 2026-12-15. Pickleball: USA Pickleball rulebook, section 4 (their site would not load for this check, so that part is from summaries).",
    css,

    init(game) { game.x = { log: [], first: 0, games: [0, 0], done: [] }; },

    status(game) {
      const x = state(game), r = rules(game.opts), g = now(game);
      const sub = ["", ""];
      if (!g.over) sub[g.server] = serveText(r, g);
      return { totals: g.pts, over: g.over, winners: g.over ? [g.winner] : [], turn: g.over ? -1 : g.server, sub,
        low: false, round: x.done.length, started: x.log.length > 0, note: "" };
    },

    render(game, h) {
      const esc = (h && h.esc) || SP.esc;
      const x = state(game), r = rules(game.opts), g = now(game);
      const nm = game.names.map((s) => esc(s));
      const games = x.games.slice();
      if (g.over) games[g.winner]++;
      const played = x.done.length + (g.over ? 1 : 0);

      // ---- body: games so far, then the rallies of this game, newest at the top
      let body = "";
      if (played) {
        const scores = x.done.map((d) => d[0] + "–" + d[1]);
        if (g.over) scores.push(g.pts[0] + "–" + g.pts[1]);
        body += '<div class="sec rally-games"><b>Games ' + games[0] + "–" + games[1] + '</b> <span class="muted">' + scores.join(", ") + "</span></div>";
      }
      if (!g.lines.length) {
        body += '<div class="rally-empty">No rallies yet. ' + nm[x.first] + " serves first.</div>" +
          '<div class="row"><button class="btn ghost sm" style="min-height:44px" data-a="first" data-v="' + (1 - x.first) + '">' + nm[1 - x.first] + " serves first</button></div>";
      } else {
        body += '<div class="rally-log">';
        for (let i = g.lines.length - 1; i >= 0; i--) {
          const l = g.lines[i];
          const text = l.what === "point" ? nm[l.scorer] + " point" : l.what === "second" ? nm[l.server] + " second server" : "Side out, " + nm[l.server] + " serves";
          body += '<div class="rally-no">' + (i + 1) + '</div><div' + (l.what === "point" ? "" : ' class="muted"') + ">" + text + '</div><div class="rally-sc">' + l.pts[0] + "–" + l.pts[1] + "</div>";
        }
        body += "</div>";
      }

      // ---- entry: one big button a side
      let entry;
      if (g.over) {
        entry = '<div class="sec rally-done">' + nm[g.winner] + " wins " + g.pts[g.winner] + " to " + g.pts[1 - g.winner] + "</div>" +
          '<div class="rally-next"><button class="btn primary" data-a="next">Next game</button></div>';
      } else {
        entry = '<div class="rally-entry"><div class="rally-hint">Tap who won the rally</div>';
        for (let s = 0; s < 2; s++) {
          entry += '<button class="btn rally-side' + (g.server === s ? " rally-serving" : "") + '" data-a="pt" data-v="' + s + '">' +
            '<span class="rally-nm">' + nm[s] + '</span><span class="rally-sv muted">' + (g.server === s ? serveText(r, g) : "&nbsp;") + "</span></button>";
        }
        entry += "</div>";
      }
      return { body, entry, meta: r.name + " · to " + r.target + (played ? " · games " + games[0] + "–" + games[1] : "") };
    },

    act(game, a, v) {
      const x = state(game), g = now(game);
      if (a === "pt") {
        if (g.over || (v !== "0" && v !== "1" && v !== 0 && v !== 1)) return false;
        x.log.push(+v);
        return;
      }
      if (a === "first") {
        const s = +v === 1 ? 1 : 0;
        if (x.log.length || s === x.first) return false;
        x.first = s;
        return;
      }
      if (a === "next") {
        if (!g.over) return false;
        x.games[g.winner]++;
        x.done.push(g.pts.slice());
        x.log = [];
        x.first = 1 - x.first;                             // the other side serves first in the next game
        return;
      }
      return false;
    },
  });

  if (typeof module === "object" && module.exports) module.exports = { SPORTS, rules, won, twoServeServer, playGame };
})(typeof self !== "undefined" ? self : globalThis);
