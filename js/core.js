/* core.js — Score Pad's pure logic: the sheet registry, totals, who is winning, history stats.
 * No DOM in here. The browser gets window.ScorePad; node tests get the same object from require().
 * How to add a sheet: docs/adding-a-sheet.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ScorePad = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  const GROUPS = [["any", "Any game"], ["card", "Card games"], ["board", "Board games"], ["dice", "Dice"], ["yard", "Yard and sports"]];
  const sheets = {};

  // ------------------------------------------------------------- helpers
  /** A finite number, or 0 for anything else (empty cell, text, NaN). */
  function n(v) { const x = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(x) ? x : 0; }
  /** true when a cell holds a real entry (0 counts, empty does not). */
  function has(v) { return v !== null && v !== undefined && v !== "" && Number.isFinite(+v); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sum(a) { let s = 0; for (const v of a) s += n(v); return s; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function val(x, game) { return typeof x === "function" ? x(game) : x; }

  // ------------------------------------------------------------ registry
  function add(def) {
    if (!def || !def.id || !def.name) throw new Error("A sheet needs an id and a name");
    const d = Object.assign({ kind: "rounds", group: "any", order: 50, players: [1, 10], side: "Player", rowWord: "Round", low: false, options: [], finals: [], roundFields: [], fields: [{ key: "pts", label: "Points", type: "num" }] }, def);
    sheets[d.id] = d;
    return d;
  }
  function get(id) { return sheets[id] || null; }
  function list() {
    const gi = (g) => { const i = GROUPS.findIndex((x) => x[0] === g); return i < 0 ? 99 : i; };
    return Object.values(sheets).sort((a, b) => gi(a.group) - gi(b.group) || a.order - b.order || a.name.localeCompare(b.name));
  }

  /** Default option values for a sheet: { key: def }. */
  function defaultOpts(def) { const o = {}; for (const op of def.options || []) o[op.key] = op.def; return o; }

  function newGame(id, names, opts, now) {
    const def = get(id);
    if (!def) throw new Error("No sheet called " + id);
    const t = now || Date.now();
    const game = { id: "g" + t.toString(36) + Math.floor(Math.random() * 1296).toString(36), sheet: id, started: t, updated: t, finished: 0,
      names: names.slice(), opts: Object.assign(defaultOpts(def), opts || {}), rounds: [], finals: {}, cur: { k: "r", i: 0, p: 0, f: 0 }, x: {} };
    if (def.init) def.init(game);
    return game;
  }

  // -------------------------------------------------------- rounds kind
  function fieldsOf(def, game) { return val(def.fields, game) || []; }
  function fixedRounds(def, game) { return Math.max(0, n(val(def.fixedRounds, game))) | 0; }
  function isLow(def, game) { return !!val(def.low, game); }
  function emptyRound(game) { return { p: game.names.map(() => ({})), r: {} }; }
  function ensureRound(game, i) { while (game.rounds.length <= i) game.rounds.push(emptyRound(game)); return game.rounds[i]; }

  /** A player's cell in a round counts as filled once its first number field has an entry. */
  function cellFilled(def, game, i, p) {
    const rd = game.rounds[i];
    if (!rd || !rd.p[p]) return false;
    if (def.filled) return !!def.filled(rd, p, game, i);
    const f = fieldsOf(def, game).find((x) => x.type === "num" && !x.optional);
    return f ? has(rd.p[p][f.key]) : Object.keys(rd.p[p]).length > 0;
  }
  function roundComplete(def, game, i) {
    const rd = game.rounds[i];
    if (!rd) return false;
    if (def.complete) return !!def.complete(rd, game, i);
    return game.names.every((_, p) => cellFilled(def, game, i, p));
  }
  /** How many rounds are fully entered, counted from the first. */
  function completeRounds(def, game) { let c = 0; while (c < game.rounds.length && roundComplete(def, game, c)) c++; return c; }

  /** Points for one round, one number per column. A sheet's score(round, game, i) replaces the default (the pts field). */
  function roundScores(def, game, i) {
    const rd = game.rounds[i];
    if (!rd) return game.names.map(() => 0);
    if (def.score) return def.score(rd, game, i).map(n);
    return rd.p.map((c) => n(c && c.pts));
  }
  /** End-of-game rows: count x mult, per column. finalScore(game) replaces it for cross-player rules. */
  function finalsScores(def, game) {
    if (def.finalScore) return def.finalScore(game).map(n);
    const out = game.names.map(() => 0);
    for (const f of def.finals || []) {
      const row = (game.finals && game.finals[f.key]) || [];
      game.names.forEach((_, p) => { out[p] += n(row[p]) * (f.mult === undefined ? 1 : f.mult); });
    }
    return out;
  }
  function roundsTotals(def, game) {
    if (def.totals) return def.totals(game).map(n);
    const tot = game.names.map(() => 0);
    for (let i = 0; i < game.rounds.length; i++) roundScores(def, game, i).forEach((v, p) => { tot[p] += v; });
    finalsScores(def, game).forEach((v, p) => { tot[p] += v; });
    return tot;
  }

  /** Indexes of the best totals (lowest when low). */
  function best(totals, low) {
    if (!totals.length) return [];
    const b = low ? Math.min(...totals) : Math.max(...totals);
    return totals.map((t, i) => (t === b ? i : -1)).filter((i) => i >= 0);
  }

  /**
   * Everything the scoreboard needs:
   * { totals, low, leaders, over, winners, round (0-based row being played), dealer, turn, sub[], note }
   */
  function status(game) {
    const def = get(game.sheet);
    if (!def) return { totals: game.names.map(() => 0), low: false, leaders: [], over: false, winners: [], round: 0, dealer: -1, turn: -1, sub: [], note: "" };
    if (def.kind === "custom") {
      const s = def.status(game) || {};
      const totals = (s.totals || game.names.map(() => 0)).map(n);
      const low = s.low === undefined ? isLow(def, game) : !!s.low;
      const started = s.started === undefined ? true : !!s.started;
      const leaders = s.leaders || (started ? best(totals, low) : []);
      return { totals, low, leaders, over: !!s.over, winners: s.winners || (s.over ? leaders : []), round: n(s.round), dealer: s.dealer === undefined ? -1 : s.dealer, turn: s.turn === undefined ? -1 : s.turn, sub: s.sub || [], note: s.note || "" };
    }
    const totals = roundsTotals(def, game);
    const low = isLow(def, game);
    const done = completeRounds(def, game);
    const fixed = fixedRounds(def, game);
    const target = n(game.opts && game.opts.target);
    const anyEntry = game.rounds.some((_, i) => game.names.some((__, p) => cellFilled(def, game, i, p))) || Object.keys(game.finals || {}).length > 0;
    let over;
    if (def.over) over = !!def.over(game, totals, done);
    else {
      const allIn = done === game.rounds.length && done > 0;
      over = (fixed > 0 && done >= fixed) || (target > 0 && allIn && totals.some((t) => t >= target));
    }
    const leaders = anyEntry ? (def.leaders ? def.leaders(game, totals) : best(totals, low)) : [];   // a sheet's leaders(game, totals) replaces "best total"
    const winners = def.winners ? def.winners(game, totals) : leaders;
    const round = Math.min(done, fixed > 0 ? fixed - 1 : done);
    const dealer = val(def.dealer, game) ? (n(game.firstDealer) + done) % game.names.length : -1;
    const sub = def.extra ? game.names.map((_, p) => def.extra(game, p, totals)) : [];
    const note = def.note ? def.note(game, totals, done) : "";
    return { totals, low, leaders, over, winners: over ? winners : [], round, dealer, turn: -1, sub, note };
  }

  // ------------------------------------------------------------- keypad
  /** What a number-pad key does to the text being typed. key: "0".."9", "back", "neg". */
  function typeKey(str, key, o) {
    o = o || {};
    const len = o.len || 5;
    let s = String(str == null ? "" : str);
    if (key === "back") return s.slice(0, -1) === "-" ? "" : s.slice(0, -1);
    if (key === "neg") { if (o.neg === false) return s; return s.startsWith("-") ? s.slice(1) : "-" + s; }
    if (!/^[0-9]$/.test(key)) return s;
    const negv = s.startsWith("-");
    let digits = negv ? s.slice(1) : s;
    if (digits === "0") digits = "";
    if (digits.length >= len) return s;
    digits += key;
    if (o.max !== undefined && +digits > o.max) return s;
    return (negv ? "-" : "") + digits;
  }
  /** Typed text -> the stored value (null for nothing typed). */
  function parseTyped(s) { if (s === "" || s === "-" || s == null) return null; const v = parseInt(s, 10); return Number.isFinite(v) ? v : null; }

  // ------------------------------------------------------------ history
  /** The record kept in History when a game is finished. */
  function summarize(game, now) {
    const def = get(game.sheet);
    const st = status(game);
    const winners = st.over ? st.winners : st.leaders;
    return { id: game.id, sheet: game.sheet, name: def ? def.name : game.sheet, at: now || Date.now(), started: game.started, names: game.names.slice(), totals: st.totals.slice(), winners: winners.slice(), low: st.low, rows: game.rounds.length, game: clone(game) };
  }
  /** Per player, from finished games of one sheet (or all when sheetId is ""): games, wins, average, best. */
  function stats(history, sheetId) {
    const by = {};
    for (const h of history || []) {
      if (sheetId && h.sheet !== sheetId) continue;
      h.names.forEach((nm, i) => {
        const key = String(nm).trim().toLowerCase();
        if (!key) return;
        const s = by[key] || (by[key] = { name: String(nm).trim(), games: 0, wins: 0, sum: 0, best: null });
        const t = n(h.totals[i]);
        s.games++; s.sum += t;
        if ((h.winners || []).includes(i)) s.wins++;
        if (s.best === null || (h.low ? t < s.best : t > s.best)) s.best = t;
      });
    }
    return Object.values(by).map((s) => ({ name: s.name, games: s.games, wins: s.wins, avg: s.games ? s.sum / s.games : 0, best: s.best }))
      .sort((a, b) => b.wins - a.wins || b.games - a.games || a.name.localeCompare(b.name));
  }

  return { GROUPS, add, get, list, defaultOpts, newGame, n, has, clamp, sum, esc, clone, val,
    fieldsOf, fixedRounds, isLow, emptyRound, ensureRound, cellFilled, roundComplete, completeRounds, roundScores, finalsScores, roundsTotals,
    best, status, typeKey, parseTyped, summarize, stats };
});
