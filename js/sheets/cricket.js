/* cricket.js - Darts Cricket: 20 down to 15 and the bull. Tap a number once per mark; three marks close it,
 * more marks score its points while an opponent still has it open. All state is in game.x:
 *   { marks: [[7 counts, 0..3] per player], pts: [per player], cur, turn: [number indexes hit this turn], n: turns ended, win: [] } */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  const NUMS = [20, 19, 18, 17, 16, 15, 25];              // index 6 = the bull (25 a mark; the inner bull is two marks)
  const LABELS = ["20", "19", "18", "17", "16", "15", "Bull"];

  /** true when player p has three marks on every number. */
  function allClosed(marks, p) { return marks[p].every((m) => m >= 3); }

  /**
   * One mark by player p on number index k. Changes marks / pts in place and says what it was:
   * "mark" (towards closing), "score" (points), or "dead" (closed by everybody: nothing happens).
   * Standard: the thrower scores. Cut-throat: every opponent who still has it open gets the points.
   */
  function addMark(marks, pts, p, k, cut) {
    if (marks[p][k] < 3) { marks[p][k]++; return "mark"; }
    const open = [];
    for (let q = 0; q < marks.length; q++) if (q !== p && marks[q][k] < 3) open.push(q);
    if (!open.length) return "dead";
    if (cut) for (const q of open) pts[q] += NUMS[k];
    else pts[p] += NUMS[k];
    return "score";
  }

  /** The fewest darts that can make these marks: a dart is up to 3 marks on one number, up to 2 on the bull. */
  function dartsNeeded(hits) {
    const c = NUMS.map(() => 0);
    for (const k of hits) c[k]++;
    let d = 0;
    c.forEach((v, k) => { d += Math.ceil(v / (k === 6 ? 2 : 3)); });
    return d;
  }

  /** Whoever has everything closed and the most points, or equal most (the fewest in cut-throat). [] = play on. */
  function cricketWinners(marks, pts, cut) {
    const bestPts = cut ? Math.min.apply(null, pts) : Math.max.apply(null, pts);
    const out = [];
    for (let p = 0; p < marks.length; p++) if (allClosed(marks, p) && pts[p] === bestPts) out.push(p);
    return out;
  }

  /** Who is ahead: the best points, then the most marks. */
  function cricketLeaders(marks, pts, cut) {
    const bestPts = cut ? Math.min.apply(null, pts) : Math.max.apply(null, pts);
    const count = (p) => SP.sum(marks[p]);
    let top = -1;
    pts.forEach((v, p) => { if (v === bestPts) top = Math.max(top, count(p)); });
    const out = [];
    pts.forEach((v, p) => { if (v === bestPts && count(p) === top) out.push(p); });
    return out;
  }

  function isCut(game) { return (game.opts || {}).mode === "cut"; }
  /** "20 x3, 19" for the marks tapped this turn. */
  function turnText(hits) {
    const seen = [], c = {};
    for (const k of hits) { if (!(k in c)) { c[k] = 0; seen.push(k); } c[k]++; }
    return seen.map((k) => LABELS[k] + (c[k] > 1 ? " ×" + c[k] : "")).join(", ");
  }

  SP.add({
    id: "cricket", name: "Darts Cricket", group: "yard", order: 21, kind: "custom",
    blurb: "Close 20 to 15 and the bull",
    players: [2, 4], side: "Player",
    low: (g) => isCut(g),
    options: [
      { key: "mode", label: "Scoring", type: "seg", choices: [["std", "Standard"], ["cut", "Cut-throat"]], def: "std",
        help: "Cut-throat gives the points to every opponent who still has the number open, and the fewest points wins." },
    ],
    help: [
      "Tap a number once for each mark: a single is 1 tap, a double 2, a triple 3. The outer bull is 1, the inner bull 2.",
      "Three marks close a number. After that each mark scores its points (bull 25) while an opponent still has it open.",
      "Tap Next player to end the turn, also when every dart missed.",
      "You win with every number closed and the most points, or equal most.",
    ],
    source: "American Darts Organization tournament rules, Cricket rules 1 to 12, as reprinted at cyberdarts.com/ado/adorules.html (1995 edition; adodarts.com has the current one). Cut-throat is a common variant, not in those rules. Read 2026-12-15.",
    css: ".cricket-grid{width:100%;border-collapse:collapse;table-layout:fixed;text-align:center}" +
      ".cricket-grid th,.cricket-grid td{padding:1px 2px;height:32px;border-bottom:1px solid var(--line)}" +
      ".cricket-grid th{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".cricket-grid td{font-size:20px;font-weight:700}" +
      ".cricket-grid .cricket-n{width:56px;color:var(--muted);font-size:16px}" +
      ".cricket-grid .cricket-up{color:var(--accent)}" +
      ".cricket-o{display:inline-block;box-sizing:border-box;width:26px;height:26px;line-height:22px;font-size:17px;border:2px solid var(--good);border-radius:50%;color:var(--good)}" +
      ".cricket-dead td{opacity:.4}" +
      ".cricket-top{min-height:24px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".cricket-keys{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}" +
      ".btn.cricket-k{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;padding:4px 2px;font-size:20px;font-weight:700}" +
      ".btn.cricket-k.cricket-next{font-size:15px}" +
      ".cricket-k span,.cricket-k small{pointer-events:none}" +
      ".cricket-k small{font-size:12px;font-weight:400;min-height:15px}" +
      ".cricket-won{text-align:center;padding:14px 10px}",

    init(game) {
      game.x = { marks: game.names.map(() => NUMS.map(() => 0)), pts: game.names.map(() => 0), cur: 0, turn: [], n: 0, win: [] };
    },

    status(game) {
      const x = game.x, cut = isCut(game);
      const over = x.win.length > 0;
      const started = x.n > 0 || x.turn.length > 0;
      return {
        totals: x.pts.slice(), low: cut, over, winners: x.win.slice(), turn: over ? -1 : x.cur,
        leaders: over ? x.win.slice() : started ? cricketLeaders(x.marks, x.pts, cut) : [],
        sub: x.marks.map((m) => m.filter((v) => v >= 3).length + "/7 closed"),
        round: Math.floor(x.n / game.names.length), started, note: "",
      };
    },

    render(game, h) {
      const x = game.x, cut = isCut(game), over = x.win.length > 0;
      const name = (p) => h.esc(game.names[p]);
      const dead = (k) => x.marks.every((m) => m[k] >= 3);
      const sign = (m) => (m >= 3 ? "<span class='cricket-o'>X</span>" : m === 2 ? "X" : m === 1 ? "/" : "");

      let body = "<table class='cricket-grid'><thead><tr><th class='cricket-n'></th>" +
        game.names.map((_, p) => "<th" + (!over && p === x.cur ? " class='cricket-up'" : "") + ">" + name(p) + "</th>").join("") + "</tr></thead><tbody>";
      NUMS.forEach((_, k) => {
        body += "<tr" + (dead(k) ? " class='cricket-dead'" : "") + "><td class='cricket-n'>" + LABELS[k] + "</td>" +
          x.marks.map((m) => "<td>" + sign(m[k]) + "</td>").join("") + "</tr>";
      });
      body += "</tbody></table>";

      let entry;
      if (over) {
        entry = "<div class='sec cricket-won'><b>" + x.win.map(name).join(" and ") + "</b> " + (x.win.length > 1 ? "tie" : "wins") + "</div>";
      } else {
        const p = x.cur;
        entry = "<div class='cricket-top'><b>" + name(p) + "</b> <span class='muted'>this turn:</span> " + (x.turn.length ? turnText(x.turn) : "<span class='muted'>no marks</span>") + "</div><div class='cricket-keys'>";
        NUMS.forEach((_, k) => {
          const m = x.marks[p][k];
          const small = dead(k) ? "closed" : m >= 3 ? "scores" : m === 2 ? "X" : m === 1 ? "/" : "";
          entry += "<button class='btn cricket-k' data-a='hit' data-v='" + k + "'" + (dead(k) ? " disabled" : "") + "><span>" + LABELS[k] + "</span><small>" + small + "</small></button>";
        });
        entry += "<button class='btn primary cricket-k cricket-next' data-a='next' data-v='1'><span>Next player</span></button></div>";
      }
      return { body, entry, meta: (cut ? "Cut-throat" : "Standard") + " · turn " + (Math.floor(x.n / game.names.length) + 1) };
    },

    act(game, a, v) {
      const x = game.x;
      if (x.win.length) return false;
      if (a === "next") {
        x.turn = []; x.n++;
        x.cur = (x.cur + 1) % game.names.length;
        return;
      }
      if (a !== "hit") return false;
      const k = Math.round(SP.n(v));
      if (!(k >= 0 && k < NUMS.length)) return false;
      if (dartsNeeded(x.turn.concat([k])) > 3) return "That is more than three darts. Tap Next player.";
      if (x.marks.every((m) => m[k] >= 3)) return LABELS[k] + " is closed for everybody";
      const cut = isCut(game);
      addMark(x.marks, x.pts, x.cur, k, cut);
      x.turn.push(k);
      x.win = cricketWinners(x.marks, x.pts, cut);
    },
  });

  if (typeof module === "object" && module.exports) module.exports = { NUMS, addMark, dartsNeeded, cricketWinners, cricketLeaders, allClosed };
})(typeof self !== "undefined" ? self : globalThis);
