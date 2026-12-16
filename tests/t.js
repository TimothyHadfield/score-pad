// Tiny test helper: no framework. Each file calls test(name, fn); the summary prints at exit.
// load("phase10") loads js/core.js once, then js/sheets/phase10.js, and returns { SP, def }.
const assert = require("assert");
const path = require("path");
let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; }
  catch (e) { fail++; console.log("FAIL " + name + "\n  " + (e && e.message)); }
}
process.on("exit", () => {
  console.log(`${path.basename(process.argv[1])}: ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
});
function load(id) {
  const SP = require("../js/core.js");
  const mod = require("../js/sheets/" + id + ".js");
  return { SP, def: SP.get(id), mod };
}
/** A game of a rounds-kind sheet filled from rows: play(SP, "any", ["Ann","Ben"], opts, [[{pts:5},{pts:7}], ...], roundExtras) */
function play(SP, id, names, opts, rows, extras) {
  const g = SP.newGame(id, names, opts, 1765800000000);
  rows.forEach((row, i) => {
    const rd = SP.ensureRound(g, i);
    row.forEach((cell, p) => { rd.p[p] = typeof cell === "number" ? { pts: cell } : Object.assign({}, cell); });
    if (extras && extras[i]) rd.r = Object.assign({}, extras[i]);
  });
  return g;
}
module.exports = { test, assert, eq: assert.deepStrictEqual, ok: assert.ok, throws: assert.throws, load, play };
