/* store.js — one versioned localStorage key, every read/write wrapped so the site still works when
 * storage is blocked (private mode, previews). Saved on every change; nothing leaves the device. */
(function (root) {
  "use strict";
  const KEY = "scorePad:v1";
  const VERSION = "2026-12-15a";

  const DEFAULTS = {
    tab: "sheets",
    players: [],        // every name used, newest first (the setup screen offers them)
    lastNames: {},      // { Player: [...], Team: [...] } the line-up used last
    lastOpts: {},       // { sheetId: opts } the options used last
    active: [],         // games in progress (whole game objects)
    current: "",        // id of the game shown on the Game tab
    undo: {},           // { gameId: [json, ...] } newest last
    history: [],        // finished games, newest first
    settings: { keepAwake: true },
  };

  function merge(base, over) {
    if (over === undefined) return base;
    if (!over || typeof over !== "object" || !base || typeof base !== "object" || Array.isArray(base)) return over;
    const out = {};
    for (const k of Object.keys(base)) out[k] = k in over ? merge(base[k], over[k]) : base[k];
    for (const k of Object.keys(over)) if (!(k in base)) out[k] = over[k];
    return out;
  }

  let data = JSON.parse(JSON.stringify(DEFAULTS));
  let blocked = false;
  try {
    const raw = root.localStorage && root.localStorage.getItem(KEY);
    if (raw) data = merge(data, JSON.parse(raw));
  } catch (e) { blocked = true; }
  if (!Array.isArray(data.active)) data.active = [];
  if (!Array.isArray(data.history)) data.history = [];
  if (!Array.isArray(data.players)) data.players = [];

  function write() {
    try { root.localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) {
      // Storage full: drop the undo steps (the scores themselves stay) and try once more.
      try { data.undo = {}; root.localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e2) { blocked = true; return false; }
    }
  }
  let timer = null;
  function save() { clearTimeout(timer); timer = setTimeout(write, 40); }
  function saveNow() { clearTimeout(timer); return write(); }
  function replace(next) { data = merge(JSON.parse(JSON.stringify(DEFAULTS)), next); saveNow(); }

  root.Store = { get data() { return data; }, get blocked() { return blocked; }, save, saveNow, replace, KEY, VERSION, DEFAULTS };
})(typeof self !== "undefined" ? self : globalThis);
