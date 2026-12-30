/* ui.js — the shell: tabs, the list of sheets, player setup, the game screen (scoreboard, rounds grid,
 * number pad), undo, finish, History and Settings. It never names a sheet: everything a sheet needs is in
 * its own file (js/sheets/) behind ScorePad.add(). See docs/adding-a-sheet.md. */
(function (root) {
  "use strict";
  const SP = root.ScorePad, Store = root.Store, esc = SP.esc;
  const D = () => Store.data;
  const $ = (s, el) => (el || document).querySelector(s);
  const TABS = ["sheets", "game", "history", "settings"];
  // Tim's other sites that already keep score or track a real table (from the Hub's cards). Links only.
  const OWN_PAGES = [
    ["7 Wonders", "score calculator", "seven-wonders"], ["Carcassonne", "tiles and scores", "carcassonne"],
    ["Hearts & Spades", "scorekeeper", "hearts-spades"], ["Yacht", "dice score sheet", "yacht-dice", "yahtzee"], ["Cover Your Assets", "score tracker", "cover-your-assets"],
    ["Monopoly", "money companion", "monopoly"], ["Pandemic", "table tracker", "pandemic"],
    ["Texas Hold'em", "timer and settle-up", "texas-holdem", "poker"], ["Clue", "note keeper", "clue", "cluedo"],
    ["Secret Hitler", "table companion", "secret-hitler-companion"], ["Skull King", "", "skull-king"], ["Catan", "", "catan-statistics", "settlers"],
  ];   // 4th = another name people search for
  let tab = "sheets";
  const ui = { q: "", setup: null, buf: "", fresh: true, typing: "", hist: "" };

  // ------------------------------------------------------------ small things
  function fmt(v) { const x = SP.n(v); const s = Number.isInteger(x) ? String(Math.abs(x)) : Math.abs(x).toFixed(1); return (x < 0 ? "−" : "") + s; }
  let toastT = null;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2400); }
  function sheetOpen() { return !$("#sheet-back").hidden; }
  // One history entry per open pop-up, so the phone's Back closes it and the page behind stays. Closing it any
  // other way steps that entry back; what comes next (go, a new pop-up's entry) waits for that step.
  let stepping = false, after = [];
  const onSheetEntry = () => !!(history.state && history.state.sheet);
  function stepBack() { if (!stepping) { stepping = true; history.back(); } }
  function addEntry() {
    if (stepping) { after.push(addEntry); return; }
    if (sheetOpen() && !onSheetEntry()) { try { history.pushState({ sheet: 1 }, "", location.href); } catch (e) { /* ignore */ } }
  }
  function onPop() {
    if (stepping) { stepping = false; const todo = after; after = []; if (todo.length) { todo.forEach((f) => f()); return; } }
    if (onSheetEntry()) { if (!sheetOpen()) stepBack(); return; }   // Forward to a pop-up that is gone
    if (sheetOpen()) { hideSheet(); if (tab === "game") renderGame(); if (location.hash.slice(1) === shownHash) return; }
    route();
  }
  function openSheet(html, wire) {
    const old = $("#sheet"), s = old.cloneNode(false);   // a fresh node, so the last sheet's listeners are gone
    old.replaceWith(s);
    s.innerHTML = html; $("#sheet-back").hidden = false; s.scrollTop = 0; addEntry();
    if (wire) wire(s);
  }
  function hideSheet() { $("#sheet-back").hidden = true; $("#sheet").innerHTML = ""; }
  function closeSheet() { hideSheet(); if (onSheetEntry()) stepBack(); }
  function helpDot(key) { return `<button class="help" data-help="${esc(key)}" aria-label="Why">?</button>`; }
  function curGame() { return D().active.find((g) => g.id === D().current) || null; }
  function sideWord(d, many) { const w = (d && d.side) || "Player"; return many ? w + "s" : w; }
  function winText(names, winners) {
    if (!winners || !winners.length) return "No winner";
    const w = winners.map((i) => names[i]);
    return w.length === 1 ? w[0] + " wins" : w.join(" & ") + " tie";
  }
  function dateText(t) { try { return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); } catch (e) { return ""; } }

  // --------------------------------------------------------------- undo/save
  function pushUndo(id, json) { const u = D().undo; const a = u[id] || (u[id] = []); a.push(json); if (a.length > 30) a.shift(); }
  function snap(g) { pushUndo(g.id, JSON.stringify(g)); }
  function touch(g) { g.updated = Date.now(); Store.save(); }
  function resetTyping() { ui.buf = ""; ui.fresh = true; ui.typing = ""; }
  function undo() {
    const g = curGame();
    if (!g) return;
    const a = D().undo[g.id] || [];
    if (!a.length) return toast("Nothing to undo");
    let prev;
    try { prev = JSON.parse(a.pop()); } catch (e) { return; }
    const i = D().active.findIndex((x) => x.id === g.id);
    D().active[i] = prev;
    resetTyping(); Store.save(); renderGame();
  }

  // -------------------------------------------------------------- sheets tab
  function listHTML() {
    const q = ui.q.trim().toLowerCase();
    const hit = (a, b) => !q || (a + " " + (b || "")).toLowerCase().includes(q);
    let out = "";
    if (!q && D().active.length) {
      out += `<div class="sec"><h3>In progress</h3>` + D().active.map((g) => {
        const d = SP.get(g.sheet);
        return `<button class="lrow" data-resume="${esc(g.id)}"><b>${esc(d ? d.name : g.sheet)}</b><span class="muted">${esc(g.names.join(", "))}</span><span class="pill">Resume</span></button>`;
      }).join("") + `</div>`;
    }
    for (const [gid, gname] of SP.GROUPS) {
      const items = SP.list().filter((d) => d.group === gid && hit(d.name, d.blurb));
      if (!items.length) continue;
      out += `<div class="sec"><h3>${gname}</h3>` + items.map((d) => `<button class="lrow" data-sheet="${esc(d.id)}"><b>${esc(d.name)}</b><span class="muted">${esc(d.blurb || "")}</span></button>`).join("") + `</div>`;
    }
    const own = OWN_PAGES.filter((o) => hit(o[0], o[1] + " " + (o[3] || "")));
    if (own.length) {
      out += `<div class="sec"><h3>Has its own page</h3>` + own.map((o) => `<a class="lrow" href="https://timothyhadfield.github.io/${o[2]}/"><b>${esc(o[0])}</b><span class="muted">${esc(o[1])}</span></a>`).join("") + `</div>`;
    }
    if (!out) out = `<p class="muted" style="padding:6px 2px">No sheet with that name. Any game works for everything.</p>`;
    return out;
  }
  function renderSheets() {
    const view = $("#view-sheets");
    if (ui.setup) return renderSetup(view);
    view.innerHTML = `<div class="page"><div class="page-in"><div class="row head"><a class="hub" href="../" aria-label="All games"><img src="icon.svg" alt=""></a><h2 class="grow"><a class="brand" href="../" aria-label="All games" style="color:inherit;text-decoration:none">Score Pad</a></h2>` +
      `<input class="txt search" type="search" id="q" placeholder="Find a sheet" aria-label="Find a sheet" value="${esc(ui.q)}" autocomplete="off"></div>` +
      `<div class="groups" id="sheet-list">${listHTML()}</div></div></div>`;
  }

  // ------------------------------------------------------------------ setup
  function initSetup(id, names) {
    const d = SP.get(id);
    const side = sideWord(d);
    const [mn, mx] = d.players;
    const last = names || D().lastNames[side] || [];
    const cnt = SP.clamp(last.length || (side === "Team" ? 2 : 4), mn, mx);
    const list = [];
    for (let i = 0; i < cnt; i++) list.push(last[i] || "");
    ui.setup = { id, names: list, opts: Object.assign(SP.defaultOpts(d), D().lastOpts[id] || {}) };
  }
  function setupHelpKey(d, op) { return "opt:" + d.id + ":" + op.key; }
  function renderSetup(view) {
    const s = ui.setup, d = SP.get(s.id), side = sideWord(d), [mn, mx] = d.players;
    const used = s.names.map((x) => x.trim().toLowerCase());
    const offer = side === "Player" ? D().players.filter((p) => !used.includes(p.toLowerCase())).slice(0, 12) : [];
    let out = `<div class="page"><div class="page-in narrow"><div class="row head"><button class="icon-btn" data-s="back" aria-label="Back to the sheets">${ICON.back}</button>` +
      `<h2 class="grow">${esc(d.name)}</h2><button class="help" data-g="help" aria-label="How it scores">?</button></div>`;
    out += `<div class="sec"><h3><span class="grow">${side}s</span>` + (mn === mx ? "" :
      `<span class="stepper"><button class="btn sm" data-s="minus" ${s.names.length <= mn ? "disabled" : ""} aria-label="One fewer">−</button><b>${s.names.length}</b>` +
      `<button class="btn sm" data-s="plus" ${s.names.length >= mx ? "disabled" : ""} aria-label="One more">+</button></span>`) + `</h3>`;
    out += `<div class="names">` + s.names.map((nm, i) => `<div class="nrow"><input class="txt" data-n="${i}" value="${esc(nm)}" placeholder="${side} ${i + 1}" maxlength="14" aria-label="${side} ${i + 1} name" autocomplete="off" autocapitalize="words">` +
      `<button class="icon-btn sm" data-s="up" data-i="${i}" ${i ? "" : "disabled"} aria-label="Move up">${ICON.up}</button>` +
      `<button class="icon-btn sm" data-s="down" data-i="${i}" ${i < s.names.length - 1 ? "" : "disabled"} aria-label="Move down">${ICON.down}</button></div>`).join("") + `</div>`;
    if (offer.length) out += `<div class="chips">` + offer.map((p) => `<button class="chip" data-pick="${esc(p)}">${esc(p)}</button>`).join("") + `</div>`;
    out += `</div>`;
    if (d.options && d.options.length) {
      out += `<div class="sec"><h3>Rules</h3>`;
      for (const op of d.options) {
        const v = s.opts[op.key];
        out += `<div class="set-row"><span class="lab">${esc(op.label)}${op.help ? helpDot(setupHelpKey(d, op)) : ""}</span>`;
        if (op.type === "switch") out += `<label class="switch"><input type="checkbox" data-o="${esc(op.key)}" ${v ? "checked" : ""} aria-label="${esc(op.label)}"><span></span></label>`;
        else if (op.type === "seg") out += `<div class="seg" data-oseg="${esc(op.key)}">${op.choices.map((c, ci) => `<button data-ci="${ci}" aria-pressed="${String(v) === String(c[0])}">${esc(c[1])}</button>`).join("")}</div>`;
        else out += `<input class="num" inputmode="numeric" data-o="${esc(op.key)}" value="${esc(v)}" aria-label="${esc(op.label)}" style="width:96px">`;
        out += `</div>`;
      }
      out += `</div>`;
    }
    out += `<div class="foot"><button class="btn primary wide big" data-s="start">Start</button></div></div></div>`;
    view.innerHTML = out;
  }
  function startGame() {
    const s = ui.setup, d = SP.get(s.id), side = sideWord(d);
    const names = s.names.map((x, i) => x.trim().slice(0, 14) || side + " " + (i + 1));
    const opts = {};
    for (const op of d.options || []) {
      let v = s.opts[op.key];
      if (op.type === "num" || op.type === undefined) v = SP.clamp(Math.round(SP.n(v)), op.min || 0, op.max === undefined ? 99999 : op.max);
      opts[op.key] = v;
    }
    const g = SP.newGame(s.id, names, opts);
    D().active.unshift(g); D().current = g.id;
    D().lastNames[side] = s.names.map((x) => x.trim().slice(0, 14));
    D().lastOpts[s.id] = opts;
    if (side === "Player") {
      for (const nm of s.names.map((x) => x.trim()).filter(Boolean).reverse()) {
        D().players = D().players.filter((p) => p.toLowerCase() !== nm.toLowerCase());
        D().players.unshift(nm.slice(0, 14));
      }
      D().players = D().players.slice(0, 40);
    }
    ui.setup = null; resetTyping(); Store.saveNow();
    go("game", true);
  }

  // ------------------------------------------------------------ game: shared
  const ICON = {
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
    undo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L3 10l5 5"/><path d="M3 10h11a6 6 0 010 12h-3"/></svg>`,
    more: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`,
    up: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg>`,
    down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10l6 6 6-6"/></svg>`,
    del: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-5 6M12 9l5 6"/></svg>`,
  };
  function padHTML(o) {
    o = o || {};
    const key = (v, lab, cls, aria, dis) => `<button class="key${cls ? " " + cls : ""}" data-a="key" data-v="${v}"${dis ? " disabled" : ""}${aria ? ` aria-label="${aria}"` : ""}>${lab}</button>`;
    return `<div class="pad">` + key(1, 1) + key(2, 2) + key(3, 3) + key("back", ICON.del, "fn", "Delete") +
      key(4, 4) + key(5, 5) + key(6, 6) + key("ok", esc(o.ok || "Next"), "ok") + key(7, 7) + key(8, 8) + key(9, 9) +
      key("neg", "±", "fn", "Plus or minus", o.neg === false) + key(0, 0) + key("prev", ICON.back, "fn", "Back one", o.prev === false) + `</div>`;
  }
  function boardCells(g, st, turnP) {
    return g.names.map((nm, p) => {
      const cls = (st.leaders.includes(p) ? " lead" : "") + (st.over && st.winners.includes(p) ? " win" : "") + (turnP === p ? " turn" : "");
      return `<div class="b-col${cls}"><span class="b-name">${st.dealer === p ? `<i class="dl" title="Dealer">D</i>` : ""}${esc(nm)}</span>` +
        `<span class="b-tot">${fmt(st.totals[p])}</span>${st.sub.length ? `<span class="b-sub">${esc(st.sub[p] || "")}</span>` : ""}</div>`;
    }).join("");
  }
  function sizeClass(g) { const k = g.names.length; return k > 7 ? " many" : k > 4 ? " some" : ""; }

  // ------------------------------------------------------- game: rounds kind
  function numIdx(fields) { return fields.map((f, i) => (f.type === "num" ? i : -1)).filter((i) => i >= 0); }
  function rowsInfo(d, g) {
    const fixed = SP.fixedRounds(d, g), fields = SP.fieldsOf(d, g), finals = SP.val(d.finals, g) || [], nums = numIdx(fields);
    const c = g.cur && typeof g.cur === "object" ? g.cur : (g.cur = { k: "r", i: 0, p: 0, f: 0 });
    if (c.k === "f" && !finals.length) { c.k = "r"; c.i = 0; }
    c.p = SP.clamp(SP.n(c.p) | 0, 0, g.names.length - 1);
    if (c.k === "r") {
      c.i = SP.clamp(SP.n(c.i) | 0, 0, fixed ? fixed - 1 : g.rounds.length);
      if (!nums.includes(c.f)) c.f = nums.length ? nums[0] : 0;
    } else c.i = SP.clamp(SP.n(c.i) | 0, 0, finals.length - 1);
    const done = SP.completeRounds(d, g);
    const nRows = fixed || Math.max(g.rounds.length + (done === g.rounds.length ? 1 : 0), c.k === "r" ? c.i + 1 : 0);
    return { fixed, fields, finals, nums, nRows, c };
  }
  function rowLabel(d, g, i) { return d.rowLabel ? String(d.rowLabel(i, g)) : String(i + 1); }
  function curField(info) { return info.c.k === "r" ? info.fields[info.c.f] : info.finals[info.c.i]; }
  function getStored(g, info) {
    const c = info.c, f = curField(info);
    if (!f) return null;
    if (c.k === "r") { const rd = g.rounds[c.i]; return rd && rd.p[c.p] ? rd.p[c.p][f.key] : null; }
    return ((g.finals || {})[f.key] || [])[c.p];
  }
  function trimRounds(g) {
    while (g.rounds.length) {
      const rd = g.rounds[g.rounds.length - 1];
      if (rd.p.some((c) => c && Object.keys(c).length) || Object.keys(rd.r || {}).length) break;
      g.rounds.pop();
    }
  }
  function setStored(g, info, v) {
    const c = info.c, f = curField(info);
    if (!f) return;
    if (c.k === "r") {
      const rd = SP.ensureRound(g, c.i);
      if (!rd.p[c.p]) rd.p[c.p] = {};
      if (v === null) delete rd.p[c.p][f.key]; else rd.p[c.p][f.key] = v;
      trimRounds(g);
    } else {
      if (!g.finals) g.finals = {};
      const row = g.finals[f.key] || (g.finals[f.key] = g.names.map(() => null));
      row[c.p] = v;
      if (row.every((x) => x === null || x === undefined)) delete g.finals[f.key];
    }
  }
  function snapOnce(g, c) {
    const k = [g.id, c.k, c.i, c.p, c.f].join(":");
    if (ui.typing !== k) { snap(g); ui.typing = k; }
  }
  function roundsKey(d, g, k) {
    const info = rowsInfo(d, g), f = curField(info);
    if (k === "ok") {
      // passing an empty box is a step of its own: Undo comes back to it instead of deleting the score before it
      const blank = f && (!f.type || f.type === "num") ? !SP.has(getStored(g, info)) : info.c.k === "r" && !SP.cellFilled(d, g, info.c.i, info.c.p);
      return move(d, g, 1, blank ? JSON.stringify(g) : "");
    }
    if (k === "prev") return move(d, g, -1);
    if (!f || (f.type && f.type !== "num")) return;
    const stored = getStored(g, info);
    let buf = ui.fresh ? "" : ui.buf;
    if (k === "back") buf = ui.fresh ? "" : SP.typeKey(buf, "back");
    else if (k === "neg") { if (!f.neg) return; buf = SP.typeKey(ui.fresh ? (SP.has(stored) ? String(stored) : "") : buf, "neg"); }
    else buf = SP.typeKey(buf, k, { max: f.max === undefined ? 99999 : f.max, neg: !!f.neg, len: 6 });
    snapOnce(g, info.c);
    ui.buf = buf; ui.fresh = false;
    setStored(g, info, SP.parseTyped(buf));
    touch(g); renderGame();
  }
  function quick(d, g, step) {
    const info = rowsInfo(d, g), f = curField(info);
    if (!f) return;
    const max = f.max === undefined ? 99999 : f.max;
    const v = SP.clamp(SP.n(getStored(g, info)) + step, f.neg ? -max : (f.min || 0), max);
    snapOnce(g, info.c);
    ui.buf = String(v); ui.fresh = false;
    setStored(g, info, v);
    touch(g); renderGame();
  }
  function move(d, g, dir, before) {
    const info = rowsInfo(d, g), c = info.c, N = g.names.length, nums = info.nums;
    const first = nums.length ? nums[0] : 0, lastF = nums.length ? nums[nums.length - 1] : 0;
    if (c.k === "r") {
      const at = nums.indexOf(c.f), maxI = info.fixed ? info.fixed - 1 : g.rounds.length;
      if (dir > 0) {
        if (at >= 0 && at < nums.length - 1) c.f = nums[at + 1];
        else if (c.p < N - 1) { c.p++; c.f = first; }
        else if (c.i < maxI) { c.i++; c.p = 0; c.f = first; }
        else if (info.fixed && info.finals.length) { c.k = "f"; c.i = 0; c.p = 0; }
      } else {
        if (at > 0) c.f = nums[at - 1];
        else if (c.p > 0) { c.p--; c.f = lastF; }
        else if (c.i > 0) { c.i--; c.p = N - 1; c.f = lastF; }
      }
    } else if (dir > 0) {
      if (c.p < N - 1) c.p++; else if (c.i < info.finals.length - 1) { c.i++; c.p = 0; }
    } else if (c.p > 0) c.p--; else if (c.i > 0) { c.i--; c.p = N - 1; }
    else { c.k = "r"; c.i = info.fixed ? info.fixed - 1 : Math.max(0, g.rounds.length - 1); c.p = N - 1; c.f = lastF; }
    if (before && JSON.stringify(g) !== before) pushUndo(g.id, before);
    resetTyping(); Store.save(); renderGame();
  }
  function roundsHTML(d, g, st) {
    const info = rowsInfo(d, g), c = info.c, N = g.names.length;
    let grid = `<div class="grid${sizeClass(g)}" style="--n:${N}"><div class="g-corner">${esc(d.rowWord || "Round")}</div>${boardCells(g, st, d.turns && c.k === "r" ? c.p : -1)}`;
    for (let i = 0; i < info.nRows; i++) {
      const rd = g.rounds[i], scores = rd ? SP.roundScores(d, g, i) : null;
      grid += `<div class="g-lab${c.k === "r" && c.i === i ? " on" : ""}">${esc(rowLabel(d, g, i))}</div>`;
      for (let p = 0; p < N; p++) {
        let t = "", s = "";
        if (rd && SP.cellFilled(d, g, i, p)) {
          if (d.cell) { const v = d.cell(rd, p, g, i); if (v && typeof v === "object") { t = v.t === undefined ? "" : String(v.t); s = v.s || ""; } else t = v === undefined || v === null ? "" : String(v); }
          else t = fmt(scores[p]);
        }
        grid += `<button class="g-cell${c.k === "r" && c.i === i && c.p === p ? " cur" : ""}" data-r="${i}" data-p="${p}" aria-label="${esc(g.names[p])}, ${esc(d.rowWord || "Round")} ${esc(rowLabel(d, g, i))}">${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</button>`;
      }
    }
    info.finals.forEach((f, k) => {
      grid += `<div class="g-lab fin${c.k === "f" && c.i === k ? " on" : ""}">${esc(f.label)}</div>`;
      for (let p = 0; p < N; p++) {
        const v = ((g.finals || {})[f.key] || [])[p];
        const s = SP.has(v) && f.mult !== undefined && f.mult !== 1 ? "=" + fmt(v * f.mult) : "";
        grid += `<button class="g-cell fin${c.k === "f" && c.i === k && c.p === p ? " cur" : ""}" data-fr="${k}" data-p="${p}" aria-label="${esc(g.names[p])}, ${esc(f.label)}">${SP.has(v) ? fmt(v) : ""}${s ? `<small>${esc(s)}</small>` : ""}</button>`;
      }
    });
    grid += `</div>`;

    // the thumb area
    const f = curField(info), stored = getStored(g, info);
    const shown = ui.fresh ? (SP.has(stored) ? String(stored) : "") : ui.buf;
    const where = c.k === "r" ? `${d.rowWord || "Round"} ${rowLabel(d, g, c.i)}` : "End of game";
    const isNum = f && (!f.type || f.type === "num");
    let entry = `<div class="e-head"><div class="e-who"><b>${esc(g.names[c.p])}</b><span class="muted">${esc(where)}${f ? " · " + esc(f.label) : ""}</span></div>` +
      (isNum ? `<div class="e-val${shown === "" ? " empty" : ""}">${shown === "" ? "0" : esc(shown.replace("-", "−"))}</div>` : "") + `</div>`;
    if (c.k === "r") {
      const rd = g.rounds[c.i] || { p: [], r: {} }, cell = rd.p[c.p] || {};
      for (const rf of d.roundFields || []) {
        const v = (rd.r || {})[rf.key];
        const ch = rf.type === "player" ? g.names.map((nm, i) => [i, nm]) : rf.choices || [];
        entry += `<div class="rf"><span class="rf-lab">${esc(rf.label)}</span><div class="seg wrap" data-rf="${esc(rf.key)}">` +
          ch.map((x, ci) => `<button data-ci="${ci}" aria-pressed="${v !== undefined && v !== null && String(v) === String(x[0])}">${esc(x[1])}</button>`).join("") + `</div></div>`;
      }
      if (info.fields.length > 1 || !isNum) {
        entry += `<div class="chips fields">` + info.fields.map((fd, i) => {
          const v = cell[fd.key];
          if (fd.type === "check") return `<button class="chip chk" data-fc="${esc(fd.key)}" aria-pressed="${!!v}">${esc(fd.label)}</button>`;
          if (fd.type === "seg") return `<div class="seg sm" data-fs="${esc(fd.key)}">` + fd.choices.map((x, ci) => `<button data-ci="${ci}" aria-pressed="${String(v === undefined || v === null ? "" : v) === String(x[0])}">${esc(x[1])}</button>`).join("") + `</div>`;
          return `<button class="chip" data-f="${i}" aria-pressed="${i === c.f}">${esc(fd.label)}${SP.has(v) ? ` <b>${fmt(v)}</b>` : ""}</button>`;
        }).join("") + `</div>`;
      }
    }
    if (isNum && f.quick && f.quick.length) entry += `<div class="quick">` + f.quick.map((q) => `<button class="btn sm" data-q="${q}">${q > 0 ? "+" : "−"}${Math.abs(q)}</button>`).join("") + `</div>`;
    if (isNum) entry += padHTML({ neg: !!f.neg });
    const fixed = info.fixed, target = SP.n(g.opts && g.opts.target);
    const meta = d.meta ? d.meta(g, st) : `${d.rowWord || "Round"} ${st.round + 1}${fixed ? " of " + fixed : ""}${target ? " · to " + target : ""}${st.dealer >= 0 ? " · " + g.names[st.dealer] + " deals" : ""}`;
    return { body: grid, entry, meta };
  }

  // ------------------------------------------------------------ game: render
  function helper(g, st) { return { esc, pad: padHTML, status: st || SP.status(g), names: g.names.slice(), n: SP.n, fmt }; }
  function renderGame() {
    const view = $("#view-game"), g = curGame();
    if (!g) {
      view.innerHTML = `<div class="page"><div class="page-in narrow empty-state"><h2>No game open</h2><button class="btn primary big" data-g="back">Pick a sheet</button></div></div>`;
      return;
    }
    const d = SP.get(g.sheet);
    if (!d) {
      view.innerHTML = `<div class="page"><div class="page-in narrow empty-state"><h2>This sheet is missing</h2><button class="btn" data-g="back">All sheets</button></div></div>`;
      return;
    }
    const sc = $(".g-scroll", view), keep = sc ? sc.scrollTop : -1, same = sc && sc.dataset.id === g.id;
    let st, r;
    try {
      st = SP.status(g);
      r = d.kind === "custom" ? d.render(g, helper(g, st)) || {} : roundsHTML(d, g, st);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="page"><div class="page-in narrow empty-state"><h2>This sheet hit a problem</h2><p class="muted">Undo the last entry, or go back.</p><div class="row" style="justify-content:center"><button class="btn" data-g="undo">Undo</button><button class="btn" data-g="back">All sheets</button></div></div></div>`;
      return;
    }
    const custom = d.kind === "custom";
    const canUndo = (D().undo[g.id] || []).length > 0;
    const bar = `<div class="bar"><a class="hub" href="../" aria-label="All games"><img src="icon.svg" alt=""></a><button class="icon-btn" data-g="back" aria-label="All sheets">${ICON.back}</button>` +
      `<div class="grow"><span class="title">${esc(d.name)}</span><span class="meta">${esc(r.meta || "")}</span></div>` +
      `<button class="help" data-g="help" aria-label="How it scores">?</button>` +
      `<button class="icon-btn" data-g="undo" aria-label="Undo" ${canUndo ? "" : "disabled"}>${ICON.undo}</button>` +
      `<button class="icon-btn" data-g="menu" aria-label="More">${ICON.more}</button></div>`;
    const over = st.over ? `<div class="over"><b>${esc(winText(g.names, st.winners))}</b><button class="btn sm warm" data-g="finish">Finish</button></div>` : (st.note ? `<div class="over note">${esc(st.note)}</div>` : "");
    view.innerHTML = `<div class="game${custom ? " is-custom" : ""}"><div class="game-main">${bar}${over}` +
      (custom ? `<div class="board${sizeClass(g)}" style="--n:${g.names.length}">${boardCells(g, st, st.turn)}</div>` : "") +
      `<div class="g-scroll" data-id="${esc(g.id)}">${custom ? `<div class="g-custom">${r.body || ""}</div>` : r.body}</div></div>` +
      `<div class="entry">${r.entry || ""}</div></div>`;
    const sc2 = $(".g-scroll", view);
    if (same && keep >= 0) sc2.scrollTop = keep;
    const cur = $(".g-cell.cur", view);
    if (cur && sc2) {
      const top = cur.offsetTop, head = ($(".b-col", sc2) || { offsetHeight: 0 }).offsetHeight;
      if (top - head < sc2.scrollTop) sc2.scrollTop = Math.max(0, top - head - 4);
      else if (top + cur.offsetHeight > sc2.scrollTop + sc2.clientHeight) sc2.scrollTop = top + cur.offsetHeight - sc2.clientHeight + 4;
    }
    // a long row of field chips scrolls sideways: keep the one being typed in view
    const fc = $(".chips.fields [data-f][aria-pressed='true']", view);
    if (fc) { const row = fc.parentNode; row.scrollLeft = Math.max(0, fc.offsetLeft - row.offsetLeft - (row.clientWidth - fc.offsetWidth) / 2); }
  }
  function customAct(d, g, a, v) {
    const before = JSON.stringify(g);
    const typing = a === "key" && v !== "ok";
    let res;
    try { res = d.act(g, a, v, helper(g)); }
    catch (e) {
      console.error(e);
      const i = D().active.findIndex((x) => x.id === g.id);
      D().active[i] = JSON.parse(before);
      toast("That did not work"); renderGame(); return;
    }
    if (res !== false && JSON.stringify(g) !== before) {
      const k = g.id + ":key";
      if (!(typing && ui.typing === k)) pushUndo(g.id, before);
      ui.typing = typing ? k : "";
      touch(g);
    }
    if (typeof res === "string" && res) toast(res);
    renderGame();
  }

  // ------------------------------------------------------ game: help and menu
  function helpSheet(d, g) {
    let extra = "";
    try { if (d.helpHTML) extra = d.helpHTML(g || { opts: SP.defaultOpts(d), names: [] }) || ""; } catch (e) { extra = ""; }
    openSheet(`<h3>${esc(d.name)}</h3><ul class="help-list">${(d.help || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${extra}` +
      `<p class="muted src">Rules source: ${esc(d.source || "none named")}</p><div class="acts"><span></span><button class="btn" data-close>Close</button></div>`);
  }
  function menuSheet(g, d) {
    openSheet(`<h3>${esc(d.name)}</h3><div class="menu"><button class="btn primary wide" data-m="finish">Finish game</button>` +
      `<button class="btn wide" data-m="names">Rename ${sideWord(d, true).toLowerCase()}</button>` +
      (SP.val(d.dealer, g) ? `<button class="btn wide" data-m="dealer">Move dealer</button>` : "") +
      `<button class="btn wide ghost" data-m="discard">Discard game</button></div><div class="acts"><span></span><button class="btn" data-close>Close</button></div>`,
    (sh) => sh.addEventListener("click", (e) => {
      const b = e.target.closest("[data-m]");
      if (!b) return;
      const m = b.dataset.m;
      if (m === "finish") { closeSheet(); finishGame(); }
      if (m === "dealer") { snap(g); g.firstDealer = (SP.n(g.firstDealer) + 1) % g.names.length; touch(g); closeSheet(); renderGame(); }
      if (m === "names") renameSheet(g, d);
      if (m === "discard") openSheet(`<h3>Discard this game?</h3><p>It will not be saved to History.</p><div class="acts"><button class="btn" data-close>Keep</button><button class="btn warm" data-yes>Discard</button></div>`,
        (s2) => $("[data-yes]", s2).addEventListener("click", () => {
          D().active = D().active.filter((x) => x.id !== g.id); delete D().undo[g.id]; D().current = ""; Store.saveNow(); closeSheet(); go("sheets", true);
        }));
    }, { once: false }));
  }
  function renameSheet(g, d) {
    const side = sideWord(d);
    openSheet(`<h3>Rename ${sideWord(d, true).toLowerCase()}</h3>` + g.names.map((nm, i) => `<div class="nrow"><input class="txt" data-rn="${i}" value="${esc(nm)}" maxlength="14" aria-label="${side} ${i + 1} name" autocomplete="off"></div>`).join("") +
      `<div class="acts"><span></span><button class="btn primary" data-close>Done</button></div>`,
    (sh) => sh.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.rn === undefined) return;
      g.names[+t.dataset.rn] = t.value.trim().slice(0, 14) || side + " " + (+t.dataset.rn + 1);
      touch(g);
    }));
  }
  function finishGame() {
    const g = curGame();
    if (!g) return;
    const rec = SP.summarize(g);
    rec.game.finished = rec.at;
    D().history.unshift(rec);
    if (D().history.length > 400) D().history.length = 400;
    D().active = D().active.filter((x) => x.id !== g.id);
    delete D().undo[g.id];
    D().current = "";
    resetTyping(); Store.saveNow();
    renderGame();
    resultSheet(rec, true);
  }
  function resultSheet(rec, fresh) {
    const order = rec.names.map((_, i) => i).sort((a, b) => (rec.low ? rec.totals[a] - rec.totals[b] : rec.totals[b] - rec.totals[a]));
    openSheet(`<h3>${esc(winText(rec.names, rec.winners))}</h3><p class="muted">${esc(rec.name)} · ${esc(dateText(rec.at))}${rec.low ? " · low score wins" : ""}</p>` +
      `<table class="mini result">${order.map((i) => `<tr class="${rec.winners.includes(i) ? "me" : ""}"><td>${esc(rec.names[i])}</td><td>${fmt(rec.totals[i])}</td></tr>`).join("")}</table>` +
      (fresh ? `<div class="acts"><button class="btn ghost" data-r="back">Keep playing</button><span class="row"><button class="btn" data-r="again">New game</button><button class="btn primary" data-r="done">Done</button></span></div>`
        : `<div class="acts"><button class="btn ghost" data-r="del">Delete</button><button class="btn" data-close>Close</button></div>`),
    (sh) => sh.addEventListener("click", (e) => {
      const b = e.target.closest("[data-r]");
      if (!b) return;
      const a = b.dataset.r;
      if (a === "back") {
        D().history = D().history.filter((h) => h.id !== rec.id);
        const g = SP.clone(rec.game); g.finished = 0;
        D().active.unshift(g); D().current = g.id; Store.saveNow(); closeSheet(); go("game", true);
      }
      if (a === "again") { closeSheet(); initSetup(rec.sheet, rec.names); go("new/" + rec.sheet); }
      if (a === "done") { closeSheet(); ui.hist = ""; go("history", true); }
      if (a === "del") openSheet(`<h3>Delete this game?</h3><p>It leaves History and the player stats.</p><div class="acts"><button class="btn" data-close>Keep</button><button class="btn warm" data-yes>Delete</button></div>`,
        (s2) => $("[data-yes]", s2).addEventListener("click", () => { D().history = D().history.filter((h) => h.id !== rec.id); Store.saveNow(); closeSheet(); renderHistory(); }));
    }));
  }

  // ---------------------------------------------------------------- history
  function renderHistory() {
    const view = $("#view-history"), H = D().history;
    const ids = [...new Set(H.map((h) => h.sheet))];
    if (ui.hist && !ids.includes(ui.hist)) ui.hist = "";
    const nameOf = (id) => { const d = SP.get(id); const h = H.find((x) => x.sheet === id); return d ? d.name : (h && h.name) || id; };
    const rows = H.filter((h) => !ui.hist || h.sheet === ui.hist);
    const st = SP.stats(H, ui.hist);
    let out = `<div class="page"><div class="page-in"><div class="row head"><h2 class="grow">History</h2>` +
      (ids.length ? `<select class="num sel" id="h-filter" aria-label="Which game"><option value="">All games</option>${ids.map((id) => `<option value="${esc(id)}" ${ui.hist === id ? "selected" : ""}>${esc(nameOf(id))}</option>`).join("")}</select>` : "") + `</div>`;
    if (!H.length) out += `<p class="muted">No finished games yet. Finish a game and it is saved here, on this device.</p>`;
    else {
      out += `<div class="cols two"><div class="sec"><h3>Players</h3><div class="scroll-in"><table class="mini"><tr><th>Player</th><th>Games</th><th>Wins</th>${ui.hist ? "<th>Average</th><th>Best</th>" : ""}</tr>` +
        st.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.games}</td><td>${s.wins}</td>${ui.hist ? `<td>${fmt(Math.round(s.avg * 10) / 10)}</td><td>${fmt(s.best)}</td>` : ""}</tr>`).join("") + `</table></div></div>`;
      out += `<div class="sec"><h3>Games</h3><div class="scroll-in">` + rows.map((h) => `<button class="lrow" data-h="${esc(h.id)}"><b>${esc(winText(h.names, h.winners))}</b>` +
        `<span class="muted">${esc(nameOf(h.sheet))} · ${esc(dateText(h.at))}</span></button>`).join("") + `</div></div></div>`;
    }
    view.innerHTML = out + `</div></div>`;
  }

  // --------------------------------------------------------------- settings
  const HELP = {
    export: "Saves every finished game as one file, so you can keep a copy or move to another phone. Nothing is sent anywhere.",
    import: "Adds the games from a Score Pad file to this device. Games already here are kept and never replaced.",
    players: "Names you have used. They are offered when you set up a game. Removing one does not change old games.",
  };
  function renderSettings() {
    const view = $("#view-settings");
    view.innerHTML = `<div class="page"><div class="page-in narrow"><div class="row head"><h2 class="grow">Settings</h2></div>` +
      `<div class="sec"><h3>Players${helpDot("players")}</h3>` + (D().players.length ? `<div class="chips">${D().players.map((p) => `<button class="chip x" data-forget="${esc(p)}" aria-label="Forget ${esc(p)}">${esc(p)} <span aria-hidden="true">×</span></button>`).join("")}</div>` : `<p class="muted" style="margin:0">No names yet.</p>`) + `</div>` +
      `<div class="sec"><h3>History file</h3><div class="set-row"><span class="lab">Save a copy${helpDot("export")}</span><button class="btn" data-set="export">Export</button></div>` +
      `<div class="set-row"><span class="lab">Bring games in${helpDot("import")}</span><label class="btn">Import<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>` +
      (Store.blocked ? `<p class="bad" style="font-size:13px">This browser is blocking storage, so scores last only until the page closes.</p>` : "") +
      `<p class="ver">Version ${Store.VERSION} · <a href="../">More board &amp; card games</a></p></div></div>`;
  }
  function exportHistory() {
    const text = JSON.stringify({ app: "score-pad", v: 1, exported: new Date().toISOString(), history: D().history }, null, 1);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const dt = new Date();
      a.download = `score-pad-history-${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(D().history.length + " games exported");
    } catch (e) { toast("Export did not work here"); }
  }
  /** Validates a Score Pad file and adds the games not already here. Returns how many were added, or -1 for a bad file. */
  function importText(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { return -1; }
    if (!o || o.app !== "score-pad" || !Array.isArray(o.history)) return -1;
    const have = new Set(D().history.map((h) => h.id));
    let added = 0;
    for (const h of o.history) {
      if (!h || typeof h.id !== "string" || typeof h.sheet !== "string" || !Array.isArray(h.names) || !Array.isArray(h.totals) || h.names.length !== h.totals.length || have.has(h.id)) continue;
      D().history.push({ id: h.id.slice(0, 40), sheet: h.sheet.slice(0, 40), name: String(h.name || h.sheet).slice(0, 60), at: SP.n(h.at), started: SP.n(h.started),
        names: h.names.map((x) => String(x).slice(0, 14)), totals: h.totals.map(SP.n), winners: (Array.isArray(h.winners) ? h.winners : []).map((x) => SP.n(x) | 0).filter((x) => x >= 0 && x < h.names.length),
        low: !!h.low, rows: SP.n(h.rows), game: h.game && typeof h.game === "object" ? h.game : null });
      have.add(h.id); added++;
    }
    D().history.sort((a, b) => b.at - a.at);
    Store.saveNow();
    return added;
  }

  // ------------------------------------------------------------------- tabs
  function render() {
    if (tab === "sheets") renderSheets();
    else if (tab === "game") renderGame();
    else if (tab === "history") renderHistory();
    else renderSettings();
  }
  function show(t) {
    tab = t;
    D().tab = t; Store.save();
    document.querySelectorAll(".tab").forEach((b) => { b.classList.toggle("active", b.dataset.tab === t); b.setAttribute("aria-current", b.dataset.tab === t ? "page" : "false"); });
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + t));
    render();
    const pg = $("#view-" + t + " .page");
    if (pg) pg.scrollTop = 0;
  }
  let shownHash = "";
  function route() {
    const h = shownHash = location.hash.slice(1);
    if (h.startsWith("new/") && SP.get(h.slice(4))) {
      if (!ui.setup || ui.setup.id !== h.slice(4)) initSetup(h.slice(4));
      return show("sheets");
    }
    ui.setup = null;
    show(TABS.includes(h) ? h : "sheets");
  }
  function go(h, replace) {
    if (stepping) { after.push(() => go(h, replace)); return; }
    if (location.hash.slice(1) !== h) { try { history[replace ? "replaceState" : "pushState"](null, "", "#" + h); } catch (e) { /* ignore */ } }
    route();
  }

  function wire() {
    $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { if (b.dataset.tab === "sheets") ui.setup = null; go(b.dataset.tab); } });
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", () => { if (location.hash.slice(1) !== shownHash) route(); });
    $("#sheet-back").addEventListener("click", (e) => { if (e.target.id === "sheet-back" || e.target.closest("[data-close]")) { closeSheet(); if (tab === "game") renderGame(); } });
    document.addEventListener("click", (e) => {
      const hd = e.target.closest("[data-help]");
      if (!hd) return;
      const k = hd.dataset.help;
      let text = HELP[k] || "";
      if (k.startsWith("opt:")) { const [, id, key] = k.split(":"); const op = ((SP.get(id) || {}).options || []).find((o) => o.key === key); text = (op && op.help) || ""; }
      if (text) openSheet(`<p>${esc(text)}</p><div class="acts"><span></span><button class="btn" data-close>Close</button></div>`);
    });

    // sheets + setup
    const vs = $("#view-sheets");
    vs.addEventListener("input", (e) => {
      const t = e.target;
      if (t.id === "q") { ui.q = t.value; $("#sheet-list").innerHTML = listHTML(); }
      if (t.dataset.n !== undefined && ui.setup) ui.setup.names[+t.dataset.n] = t.value;
      if (t.dataset.o !== undefined && ui.setup && t.type !== "checkbox") ui.setup.opts[t.dataset.o] = t.value.replace(/[^0-9]/g, "").slice(0, 5);
    });
    vs.addEventListener("change", (e) => { const t = e.target; if (t.type === "checkbox" && t.dataset.o !== undefined && ui.setup) ui.setup.opts[t.dataset.o] = t.checked; });
    vs.addEventListener("click", (e) => {
      const el = (sel) => e.target.closest(sel);
      let b;
      if ((b = el("[data-sheet]"))) return go("new/" + b.dataset.sheet);
      if ((b = el("[data-resume]"))) { D().current = b.dataset.resume; resetTyping(); Store.save(); return go("game"); }
      const s = ui.setup;
      if (!s) return;
      const d = SP.get(s.id);
      if ((b = el("[data-g='help']"))) return helpSheet(d, null);
      if ((b = el("[data-pick]"))) { const i = s.names.findIndex((x) => !x.trim()); if (i >= 0) s.names[i] = b.dataset.pick; else toast("Every seat has a name"); return renderSheets(); }
      if ((b = el("[data-oseg] [data-ci]"))) { const op = d.options.find((o) => o.key === b.parentElement.dataset.oseg); s.opts[op.key] = op.choices[+b.dataset.ci][0]; return renderSheets(); }
      if (!(b = el("[data-s]"))) return;
      const a = b.dataset.s, i = +b.dataset.i;
      if (a === "back") { ui.setup = null; return go("sheets"); }
      if (a === "plus" && s.names.length < d.players[1]) s.names.push("");
      if (a === "minus" && s.names.length > d.players[0]) s.names.pop();
      if (a === "up" && i > 0) [s.names[i - 1], s.names[i]] = [s.names[i], s.names[i - 1]];
      if (a === "down" && i < s.names.length - 1) [s.names[i + 1], s.names[i]] = [s.names[i], s.names[i + 1]];
      if (a === "start") return startGame();
      renderSheets();
    });

    // game
    $("#view-game").addEventListener("click", (e) => {
      const el = (sel) => e.target.closest(sel);
      const g = curGame(), d = g ? SP.get(g.sheet) : null;
      let b;
      if ((b = el("[data-g]"))) {
        const a = b.dataset.g;
        if (a === "back") return go("sheets");
        if (!g || !d) { if (a === "undo") undo(); return; }
        if (a === "help") return helpSheet(d, g);
        if (a === "undo") return undo();
        if (a === "menu") return menuSheet(g, d);
        if (a === "finish") return finishGame();
        return;
      }
      if (!g || !d) return;
      if (d.kind === "custom") { if ((b = el("[data-a]")) && !b.disabled) customAct(d, g, b.dataset.a, b.dataset.v); return; }
      if ((b = el("[data-a='key']"))) return roundsKey(d, g, b.dataset.v);
      if ((b = el("[data-q]"))) return quick(d, g, +b.dataset.q);
      const info = rowsInfo(d, g), c = info.c;
      if ((b = el(".g-cell"))) {
        if (b.dataset.fr !== undefined) { c.k = "f"; c.i = +b.dataset.fr; } else { c.k = "r"; c.i = +b.dataset.r; c.f = info.nums.length ? info.nums[0] : 0; }
        c.p = +b.dataset.p; resetTyping(); Store.save(); return renderGame();
      }
      if ((b = el("[data-f]"))) { c.f = +b.dataset.f; resetTyping(); Store.save(); return renderGame(); }
      if (c.k !== "r") return;
      if ((b = el("[data-fc]"))) {
        snap(g); const cell = SP.ensureRound(g, c.i).p[c.p] || (g.rounds[c.i].p[c.p] = {});
        if (cell[b.dataset.fc]) delete cell[b.dataset.fc]; else cell[b.dataset.fc] = true;
        trimRounds(g); ui.typing = ""; touch(g); return renderGame();
      }
      if ((b = el("[data-fs] [data-ci]"))) {
        const fd = info.fields.find((x) => x.key === b.parentElement.dataset.fs), v = fd.choices[+b.dataset.ci][0];
        snap(g); const cell = SP.ensureRound(g, c.i).p[c.p] || (g.rounds[c.i].p[c.p] = {});
        if (v === "" || v === null) delete cell[fd.key]; else cell[fd.key] = v;
        trimRounds(g); ui.typing = ""; touch(g); return renderGame();
      }
      if ((b = el("[data-rf] [data-ci]"))) {
        const rf = d.roundFields.find((x) => x.key === b.parentElement.dataset.rf);
        const v = rf.type === "player" ? +b.dataset.ci : rf.choices[+b.dataset.ci][0];
        snap(g); const rd = SP.ensureRound(g, c.i);
        if (!rd.r) rd.r = {};
        if (b.getAttribute("aria-pressed") === "true" || v === "" || v === null) delete rd.r[rf.key]; else rd.r[rf.key] = v;
        trimRounds(g); ui.typing = ""; touch(g); return renderGame();
      }
    });

    // history + settings
    $("#view-history").addEventListener("click", (e) => { const b = e.target.closest("[data-h]"); const rec = b && D().history.find((h) => h.id === b.dataset.h); if (rec) resultSheet(rec, false); });
    $("#view-history").addEventListener("change", (e) => { if (e.target.id === "h-filter") { ui.hist = e.target.value; renderHistory(); } });
    $("#view-settings").addEventListener("click", (e) => {
      let b;
      if ((b = e.target.closest("[data-forget]"))) { D().players = D().players.filter((p) => p !== b.dataset.forget); Store.save(); return renderSettings(); }
      if ((b = e.target.closest("[data-set='export']"))) exportHistory();
    });
    $("#view-settings").addEventListener("change", (e) => {
      const f = e.target.id === "imp" && e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { const k = importText(String(rd.result || "")); toast(k < 0 ? "That is not a Score Pad file" : k + " games added"); renderSettings(); };
      rd.onerror = () => toast("Could not read that file");
      rd.readAsText(f);
    });

    // a real keyboard (laptop): digits, Enter or Tab = Next, Backspace, minus, arrows, Ctrl+Z
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && sheetOpen()) return closeSheet();
      const ae = document.activeElement;
      if (tab !== "game" || sheetOpen() || (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) return;
      const g = curGame(), d = g ? SP.get(g.sheet) : null;
      if (!g || !d) return;
      if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); } return; }
      let k = null;
      if (/^[0-9]$/.test(e.key)) k = e.key;
      else if (e.key === "Backspace") k = "back";
      else if (e.key === "Enter" || e.key === "Tab") k = e.shiftKey ? "prev" : "ok";
      else if (e.key === "-") k = "neg";
      if (d.kind === "custom") { if (k && $("#view-game .pad")) { e.preventDefault(); customAct(d, g, "key", k); } return; }
      if (!k && /^Arrow/.test(e.key)) {
        const info = rowsInfo(d, g), c = info.c;
        if (c.k !== "r") return;
        e.preventDefault();
        if (e.key === "ArrowLeft") c.p = Math.max(0, c.p - 1);
        if (e.key === "ArrowRight") c.p = Math.min(g.names.length - 1, c.p + 1);
        if (e.key === "ArrowUp") c.i = Math.max(0, c.i - 1);
        if (e.key === "ArrowDown") c.i = Math.min(info.fixed ? info.fixed - 1 : g.rounds.length, c.i + 1);
        resetTyping(); Store.save(); return renderGame();
      }
      if (!k) return;
      e.preventDefault(); roundsKey(d, g, k);
    });
    window.addEventListener("pagehide", () => Store.saveNow());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") Store.saveNow(); });
  }

  function init() {
    // each sheet's own CSS, once
    const css = SP.list().map((d) => d.css || "").join("\n");
    if (css.trim()) { const st = document.createElement("style"); st.id = "sheet-css"; st.textContent = css; document.head.appendChild(st); }
    wire();
    const h = location.hash.slice(1);
    const start = h.startsWith("new/") || TABS.includes(h) ? h : (D().tab === "game" && curGame() ? "game" : TABS.includes(D().tab) && D().tab !== "game" ? D().tab : "sheets");
    go(start, true);
    if (onSheetEntry()) stepBack();   // reloaded with a pop-up open
    if (root.PWA) root.PWA.safeToReload = () => !sheetOpen() && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) && (tab !== "game" || ui.fresh);
  }

  root.ScorePadUI = { go, toast, importText, render };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(typeof self !== "undefined" ? self : globalThis);
