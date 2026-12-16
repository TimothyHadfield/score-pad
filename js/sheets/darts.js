/* darts.js - Darts 501 (also 301 / 701): type each turn's three-dart total, the sheet subtracts,
 * applies the bust rule and suggests a way out. All state is in game.x:
 *   { rem: [left per player], turns: [[{ t, bust, left }] per player], cur, typed, win } */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  // ------------------------------------------------------------- the board
  const DBL_PREF = [20, 16, 8, 18, 12, 10, 4, 14, 6, 2];   // favourite doubles to finish on, best first
  const SETUP = [];                                        // darts thrown before the last one: { v, l, c } (c = how awkward)
  for (let n = 20; n >= 1; n--) {
    SETUP.push({ v: n, l: String(n), c: 0 });
    SETUP.push({ v: 3 * n, l: "T" + n, c: 1 });
    SETUP.push({ v: 2 * n, l: "D" + n, c: 4 });
  }
  SETUP.push({ v: 25, l: "25", c: 3 });
  SETUP.push({ v: 50, l: "Bull", c: 6 });
  SETUP.sort((a, b) => b.v - a.v || a.c - b.c);

  /** The best last dart for each value: on a double (double out) or on anything (straight out). */
  function lastDarts(doubleOut) {
    const by = {};
    const put = (v, l, c) => { if (!by[v] || c < by[v].c) by[v] = { v, l, c }; };
    for (let n = 1; n <= 20; n++) {
      const i = DBL_PREF.indexOf(n);
      put(2 * n, "D" + n, doubleOut ? (i >= 0 ? i : 10 + (20 - n) / 100) : 2);
      if (!doubleOut) { put(n, String(n), 0); put(3 * n, "T" + n, 1); }
    }
    put(50, "Bull", doubleOut ? 14 : 4);
    if (!doubleOut) put(25, "25", 3);
    return by;
  }
  const LAST = { d: lastDarts(true), s: lastDarts(false) };
  const outCache = {};

  /** Points of one dart written as "20", "D16", "T19", "25" or "Bull". */
  function dartValue(label) {
    if (label === "Bull") return 50;
    const m = /^([DT]?)(\d+)$/.exec(String(label));
    if (!m) return 0;
    return +m[2] * (m[1] === "T" ? 3 : m[1] === "D" ? 2 : 1);
  }

  /**
   * One way to finish exactly n: the fewest darts first, then the friendliest doubles (D20, D16, D8 ...),
   * then the bigger first dart. Returns dart labels, or null when three darts cannot finish n.
   * doubleOut (default true): the last dart is a double or the bull.
   */
  function checkout(n, doubleOut) {
    const dbl = doubleOut !== false;
    n = Math.round(SP.n(n));
    if (n < 1 || n > 180) return null;
    const key = (dbl ? "d" : "s") + n;
    if (key in outCache) return outCache[key] ? outCache[key].slice() : null;
    const last = LAST[dbl ? "d" : "s"];
    let best = null;
    if (last[n]) best = [last[n].l];
    if (!best) {
      let cost = Infinity;
      for (const a of SETUP) {
        const f = last[n - a.v];
        if (f && a.c + f.c < cost) { cost = a.c + f.c; best = [a.l, f.l]; }
      }
    }
    if (!best) {
      let cost = Infinity;
      for (const a of SETUP) {
        if (a.v >= n) continue;
        for (const b of SETUP) {
          if (b.v > a.v) continue;
          const f = last[n - a.v - b.v];
          if (f && a.c + b.c + f.c < cost) { cost = a.c + b.c + f.c; best = [a.l, b.l, f.l]; }
        }
      }
    }
    outCache[key] = best;
    return best ? best.slice() : null;
  }

  /** Every total three darts can make (0 to 180; 179, 178, 176 ... are impossible). */
  const TOTALS = (function () {
    const vals = [0];
    for (const d of SETUP) if (!vals.includes(d.v)) vals.push(d.v);
    const ok = {};
    for (const a of vals) for (const b of vals) for (const c of vals) ok[a + b + c] = true;
    return ok;
  })();
  function canScore(t) { return !!TOTALS[t]; }

  // ------------------------------------------------------------ the rules
  /**
   * One turn: rem = points left before it, t = the three-dart total typed.
   * Bust (the turn scores nothing): below zero, left on 1 with double out, or a finish three darts cannot make.
   * Returns { left, bust, win }.
   */
  function applyTurn(rem, t, doubleOut) {
    const dbl = doubleOut !== false;
    const left = rem - t;
    let bust = left < 0 || (dbl && left === 1);
    if (left === 0 && !checkout(rem, dbl)) bust = true;
    return { left: bust ? rem : left, bust, win: !bust && left === 0 };
  }

  /** Three-dart average: points scored per turn (a bust is a turn that scored 0). */
  function average(turns) {
    if (!turns || !turns.length) return 0;
    let s = 0;
    for (const t of turns) if (!t.bust) s += SP.n(t.t);
    return s / turns.length;
  }

  function isDouble(game) { return (game.opts || {}).out !== "straight"; }
  function startOf(game) { return SP.n((game.opts || {}).start) || 501; }

  SP.add({
    id: "darts", name: "Darts 501", group: "yard", order: 20, kind: "custom",
    blurb: "Counts down, shows a way out",
    players: [1, 8], side: "Player", low: true,
    options: [
      { key: "start", label: "Start", type: "seg", choices: [[301, "301"], [501, "501"], [701, "701"]], def: 501 },
      { key: "out", label: "Finish", type: "seg", choices: [["double", "Double out"], ["straight", "Straight out"]], def: "double" },
    ],
    help: [
      "Type the total of your three darts and tap Enter. Type 0 for a turn that scored nothing.",
      "The number by each name is what is left. The first to reach exactly 0 wins.",
      "Bust, so the turn scores nothing: going below 0, and with double out being left on 1 or finishing without a double.",
      "From 170 down the sheet shows one way to finish. The average counts every turn as three darts.",
    ],
    source: "World Darts Federation Playing Rules 2.01 to 2.09 and 3.01 (straight start, double finish, the bull is 50 and a double, bust rule), site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf. Ways out compared with the checkout table at news.williamhill.com/sport/darts/darts-checkout-table. Read 2026-12-15.",
    css: ".darts-top{display:flex;align-items:center;gap:10px;min-height:52px;margin-bottom:6px}" +
      ".darts-who{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".darts-out{font-size:15px;font-weight:600;color:var(--good);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".darts-typed{min-width:96px;text-align:right;padding:2px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg-soft)}" +
      ".darts-typed .big-num{display:block;min-height:1.1em;line-height:1.1}" +
      ".darts-pre{font-size:12px;min-height:15px}" +
      ".darts-log{width:100%;border-collapse:collapse;table-layout:fixed;text-align:center}" +
      ".darts-log th,.darts-log td{padding:5px 2px;border-bottom:1px solid var(--line);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".darts-log th{font-weight:600;font-size:13px}" +
      ".darts-log .darts-r{width:30px;color:var(--muted);font-size:12px;font-weight:400}" +
      ".darts-log b{display:block;font-size:16px}" +
      ".darts-log small{display:block;font-size:11px;color:var(--muted)}" +
      ".darts-won{text-align:center;padding:14px 10px}",

    init(game) {
      const s = startOf(game);
      game.x = { rem: game.names.map(() => s), turns: game.names.map(() => []), cur: 0, typed: "", win: -1 };
    },

    status(game) {
      const x = game.x;
      const over = x.win >= 0;
      return {
        totals: x.rem.slice(), low: true, over, winners: over ? [x.win] : [], turn: over ? -1 : x.cur,
        sub: x.turns.map((t) => (t.length ? "avg " + average(t).toFixed(1) : "")),
        round: Math.min.apply(null, x.turns.map((t) => t.length)),
        started: x.turns.some((t) => t.length > 0), note: "",
      };
    },

    render(game, h) {
      const x = game.x, dbl = isDouble(game);
      const meta = startOf(game) + " · " + (dbl ? "double out" : "straight out");
      const name = (p) => h.esc(game.names[p]);

      // The log: one row per round, newest first; each box is the turn's score over what was left after it.
      const rows = Math.max.apply(null, x.turns.map((t) => t.length));
      let body;
      if (!rows) body = "<p class='muted'>No turns yet.</p>";
      else {
        body = "<table class='darts-log'><thead><tr><th class='darts-r'></th>" + game.names.map((_, p) => "<th>" + name(p) + "</th>").join("") + "</tr></thead><tbody>";
        for (let i = rows - 1; i >= 0; i--) {
          body += "<tr><td class='darts-r'>" + (i + 1) + "</td>" + x.turns.map((t) => {
            const c = t[i];
            if (!c) return "<td></td>";
            return "<td>" + (c.bust ? "<b class='bad'>bust</b>" : "<b>" + c.t + "</b>") + "<small>" + c.left + "</small></td>";
          }).join("") + "</tr>";
        }
        body += "</tbody></table>";
      }

      let entry;
      if (x.win >= 0) {
        const t = x.turns[x.win];
        entry = "<div class='sec darts-won'><b>" + name(x.win) + "</b> wins in " + t.length + " turns <span class='muted'>· avg " + average(t).toFixed(1) + "</span></div>";
      } else {
        const rem = x.rem[x.cur];
        const way = checkout(rem, dbl);
        const typed = SP.parseTyped(x.typed);
        let pre = "";
        if (typed !== null) {
          if (!canScore(typed)) pre = "<span class='bad'>not possible</span>";
          else {
            const r = applyTurn(rem, typed, dbl);
            pre = r.bust ? "<span class='bad'>bust</span>" : r.win ? "<span class='good'>wins</span>" : "leaves " + r.left;
          }
        }
        entry = "<div class='darts-top'><div class='darts-who'><b>" + name(x.cur) + "</b> <span class='muted'>" + rem + " left</span>" +
          "<div class='darts-out'>" + (way && rem <= 170 ? "Out: " + way.join(" ") : "&nbsp;") + "</div></div>" +
          "<div class='darts-typed'><span class='big-num'>" + h.esc(x.typed) + "</span><div class='muted darts-pre'>" + pre + "</div></div></div>" +
          h.pad({ ok: "Enter", neg: false });
      }
      return { body, entry, meta };
    },

    act(game, a, v) {
      const x = game.x;
      if (a !== "key" || x.win >= 0) return false;
      if (v === "ok") {
        const t = SP.parseTyped(x.typed);
        if (t === null) return "Type the three-dart total first (0 for no score)";
        if (!canScore(t)) return "Three darts cannot score " + t;
        const p = x.cur;
        const r = applyTurn(x.rem[p], t, isDouble(game));
        x.turns[p].push({ t, bust: r.bust, left: r.left });
        x.rem[p] = r.left;
        x.typed = "";
        if (r.win) { x.win = p; return; }
        x.cur = (p + 1) % game.names.length;
        if (r.bust) return "Bust: still " + r.left + " left";
        return;
      }
      const next = SP.typeKey(x.typed, v, { max: 180, neg: false, len: 3 });
      if (next === x.typed) return false;
      x.typed = next;
    },
  });

  if (typeof module === "object" && module.exports) module.exports = { checkout, dartValue, applyTurn, average, canScore };
})(typeof self !== "undefined" ? self : globalThis);
