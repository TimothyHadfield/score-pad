/* cornhole.js — Cornhole: bags in the hole and on the board each frame, cancellation scoring, first to 21.
 * Rules: American Cornhole League (ACL) rules and regulations, section 4 (iplaycornhole.com), read 2026-12-15:
 *   hole 3, board 1, only the difference between the two sides counts; the game ends when a side has at least 21
 *   at the end of a frame (no win by two, no penalty for going over); the side that scored last throws first,
 *   and after a frame with no points the same side throws first again. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;
  const BAGS = 4, HOLE = 3, BOARD = 1;

  // ------------------------------------------------------------ pure rules
  /** Points one side put up in a frame before cancellation. */
  function sidePoints(hole, board) { return SP.n(hole) * HOLE + SP.n(board) * BOARD; }

  /** One frame { h: [a, b], b: [a, b] } -> { raw: [a, b], pts: [a, b], scorer } (scorer = -1 when nobody scores). */
  function frameNet(f) {
    const raw = [sidePoints(f.h[0], f.b[0]), sidePoints(f.h[1], f.b[1])];
    const d = raw[0] - raw[1];
    return { raw, pts: [d > 0 ? d : 0, d < 0 ? -d : 0], scorer: d > 0 ? 0 : d < 0 ? 1 : -1 };
  }

  /** The number a side drops back to when it goes over the target under the bust house rule (15 in a game to 21). */
  function bustTo(target) { return Math.max(0, target - 6); }

  /**
   * The whole game from its frames.
   * opts: { target, over: "win" | "bust", by2 }. first0 = the side that throws first in frame 1.
   * -> { totals, over, winner, first (who throws first next), rows: [{ raw, pts, scorer, bust, after: [a, b] }] }
   */
  function tally(frames, opts, first0) {
    const target = Math.max(1, SP.n(opts && opts.target) || 21);
    const bust = !!opts && opts.over === "bust";
    const by2 = !!(opts && opts.by2);
    const totals = [0, 0];
    const rows = [];
    let first = first0 ? 1 : 0, over = false, winner = -1;
    for (const f of frames || []) {
      if (over) break;                                   // nothing counts after the game is won
      const fr = frameNet(f);
      let busted = false;
      if (fr.scorer >= 0) {
        totals[fr.scorer] += fr.pts[fr.scorer];
        if (bust && totals[fr.scorer] > target) { totals[fr.scorer] = bustTo(target); busted = true; }
        first = fr.scorer;                               // the side that scored last throws first
      }
      rows.push({ raw: fr.raw, pts: fr.pts, scorer: fr.scorer, bust: busted, after: totals.slice() });
      for (let s = 0; s < 2; s++) {
        const reached = bust ? totals[s] === target : totals[s] >= target;
        if (reached && totals[s] > totals[1 - s] && (!by2 || totals[s] - totals[1 - s] >= 2)) { over = true; winner = s; }
      }
    }
    return { totals, over, winner, first, rows };
  }

  // ------------------------------------------------------------ the sheet
  function blank() { return { h: [0, 0], b: [0, 0] }; }
  function state(game) {
    const x = game.x || (game.x = {});
    if (!Array.isArray(x.frames)) x.frames = [];
    if (!x.cur || !x.cur.h || !x.cur.b) x.cur = blank();
    if (x.first !== 1) x.first = 0;
    return x;
  }
  function result(game) { const x = state(game); return tally(x.frames, game.opts, x.first); }

  const css = [
    ".cornhole-log{display:grid;grid-template-columns:2.2rem minmax(0,1fr) minmax(0,1fr);gap:0;font-variant-numeric:tabular-nums}",
    ".cornhole-log>div{padding:6px 8px;border-bottom:1px solid var(--line);min-width:0}",
    ".cornhole-hd{font-size:.8rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cornhole-no{color:var(--muted)}",
    ".cornhole-run{font-weight:700;font-size:1.1rem}",
    ".cornhole-gain{font-size:.85rem;font-weight:600;margin-left:6px}",
    ".cornhole-det{display:block;font-size:.78rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cornhole-empty{padding:14px 8px;color:var(--muted)}",
    ".cornhole-entry{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 12px;align-items:center}",
    ".cornhole-cap{font-size:.75rem;color:var(--muted);text-align:center;line-height:1}",
    ".cornhole-who{min-width:0;line-height:1.15}",
    ".cornhole-nm{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cornhole-raw{display:block;font-size:.78rem;color:var(--muted)}",
    ".cornhole-step{display:flex;align-items:center;gap:2px}",
    ".cornhole-step .btn{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;font-size:1.35rem;line-height:1}",
    ".cornhole-n{width:1.7rem;text-align:center;font-weight:700;font-size:1.25rem;font-variant-numeric:tabular-nums}",
    ".cornhole-go{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin-top:2px}",
    ".cornhole-go .btn{min-height:44px}",
    ".cornhole-pre{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cornhole-done{padding:12px;text-align:center;font-weight:600}",
  ].join("");

  SP.add({
    id: "cornhole", name: "Cornhole", group: "yard", order: 10, kind: "custom",
    players: [2, 2], side: "Team", blurb: "Hole 3, board 1, first to 21",
    options: [
      { key: "target", label: "Play to", type: "num", def: 21, max: 99 },
      { key: "over", label: "Going over", type: "seg", choices: [["win", "Wins"], ["bust", "Bust"]], def: "win",
        help: "Bust is a backyard rule: you must land exactly on the target, and going over drops you back to 6 under it (15 in a game to 21). League rules have no bust." },
      { key: "by2", label: "Win by 2", type: "switch", def: false, help: "A house rule. League rules do not need a two-point lead." },
    ],
    help: [
      "After all 8 bags are thrown, count each side's bags in the hole and bags left on the board, then tap Score frame.",
      "A bag in the hole is 3, a bag on the board is 1. Only the difference counts, and it goes to the side that threw more.",
      "The game ends when a side has 21 or more at the end of a frame.",
      "The marked side throws first next frame: whoever scored last. After a frame with no points it stays the same.",
    ],
    source: "American Cornhole League rules and regulations, section 4 (iplaycornhole.com), read 2026-12-15",
    css,

    init(game) { game.x = { frames: [], cur: blank(), first: 0 }; },

    status(game) {
      const x = state(game), r = result(game);
      const sub = ["", ""];
      if (!r.over) sub[r.first] = "Throws first";
      return { totals: r.totals, over: r.over, winners: r.over ? [r.winner] : [], turn: r.over ? -1 : r.first, sub,
        low: false, round: r.rows.length, started: x.frames.length > 0, note: "" };
    },

    render(game, h) {
      const esc = (h && h.esc) || SP.esc;
      const x = state(game), r = result(game);
      const nm = game.names.map((s) => esc(s));
      const target = Math.max(1, SP.n(game.opts && game.opts.target) || 21);

      // ---- body: the frame log, newest at the top
      let body;
      if (!r.rows.length) {
        body = '<div class="cornhole-empty">No frames yet. ' + nm[x.first] + ' throws first.</div>' +
          '<div class="row"><button class="btn ghost sm" style="min-height:44px" data-a="first" data-v="' + (1 - x.first) + '">' + nm[1 - x.first] + ' throws first</button></div>';
      } else {
        body = '<div class="cornhole-log"><div class="cornhole-hd">#</div><div class="cornhole-hd">' + nm[0] + '</div><div class="cornhole-hd">' + nm[1] + '</div>';
        for (let i = r.rows.length - 1; i >= 0; i--) {
          const row = r.rows[i], f = x.frames[i];
          body += '<div class="cornhole-no">' + (i + 1) + '</div>';
          for (let s = 0; s < 2; s++) {
            const gain = row.bust && row.scorer === s ? '<span class="cornhole-gain bad">bust</span>'
              : row.pts[s] > 0 ? '<span class="cornhole-gain good">+' + row.pts[s] + '</span>' : '';
            body += '<div><span class="cornhole-run">' + row.after[s] + '</span>' + gain +
              '<span class="cornhole-det">' + SP.n(f.h[s]) + ' in · ' + SP.n(f.b[s]) + ' on = ' + row.raw[s] + '</span></div>';
          }
        }
        body += '</div>';
      }

      // ---- entry: two steppers a side, then Score frame
      let entry;
      if (r.over) {
        entry = '<div class="sec cornhole-done">' + nm[r.winner] + ' wins ' + r.totals[r.winner] + ' to ' + r.totals[1 - r.winner] + '</div>';
      } else {
        const cur = x.cur, now = frameNet(cur);
        const step = (s, k) => {
          const v = SP.n(cur[k][s]), used = SP.n(cur.h[s]) + SP.n(cur.b[s]);
          return '<div class="cornhole-step">' +
            '<button class="btn" data-a="dec" data-v="' + s + ':' + k + '"' + (v <= 0 ? ' disabled' : '') + ' aria-label="One fewer">−</button>' +
            '<span class="cornhole-n">' + v + '</span>' +
            '<button class="btn" data-a="inc" data-v="' + s + ':' + k + '"' + (used >= BAGS ? ' disabled' : '') + ' aria-label="One more">+</button></div>';
        };
        entry = '<div class="cornhole-entry"><div></div><div class="cornhole-cap">In the hole</div><div class="cornhole-cap">On the board</div>';
        for (let s = 0; s < 2; s++) {
          entry += '<div class="cornhole-who"><span class="cornhole-nm">' + nm[s] + '</span><span class="cornhole-raw">' + now.raw[s] + ' this frame</span></div>' + step(s, "h") + step(s, "b");
        }
        const pre = now.scorer < 0 ? "No points" : nm[now.scorer] + " +" + now.pts[now.scorer];
        entry += '<div class="cornhole-go"><span class="cornhole-pre muted">' + pre + '</span><button class="btn primary" data-a="score">Score frame</button></div></div>';
      }
      return { body, entry, meta: r.over ? "Game over · " + r.rows.length + " frames" : "Frame " + (r.rows.length + 1) + " · to " + target };
    },

    act(game, a, v) {
      const x = state(game), r = result(game);
      if (a === "first") {
        if (x.frames.length) return false;
        const s = +v === 1 ? 1 : 0;
        if (s === x.first) return false;
        x.first = s; return;
      }
      if (r.over) return false;
      if (a === "inc" || a === "dec") {
        const parts = String(v).split(":"), s = +parts[0], k = parts[1];
        if ((s !== 0 && s !== 1) || (k !== "h" && k !== "b")) return false;
        const cur = x.cur, used = SP.n(cur.h[s]) + SP.n(cur.b[s]);
        if (a === "inc") { if (used >= BAGS) return false; cur[k][s] = SP.n(cur[k][s]) + 1; }
        else { if (SP.n(cur[k][s]) <= 0) return false; cur[k][s] = SP.n(cur[k][s]) - 1; }
        return;
      }
      if (a === "score") {
        x.frames.push({ h: x.cur.h.map(SP.n), b: x.cur.b.map(SP.n) });
        x.cur = blank();
        return;
      }
      return false;
    },
  });

  if (typeof module === "object" && module.exports) module.exports = { sidePoints, frameNet, tally, bustTo, BAGS };
})(typeof self !== "undefined" ? self : globalThis);
