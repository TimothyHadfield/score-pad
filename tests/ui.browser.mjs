// Undo after an empty "Next", Back with a pop-up open, and searching by a game's other name.
// node tests/ui.browser.mjs [shotDir]   (Playwright from ~/.claude/tools; not part of run.js)
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const ROOT = process.env.ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const pw = createRequire(join(homedir(), ".claude/tools/package.json"))("playwright");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  try { const d = await readFile(join(ROOT, p)); res.writeHead(200, { "Content-Type": TYPES[extname(p)] || "application/octet-stream" }); res.end(d); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`, OUT = process.argv[2];
let bad = 0;
const ok = (name, good, info = "") => { if (!good) bad++; console.log((good ? "ok   " : "FAIL ") + name + (!good && info !== "" ? "  " + JSON.stringify(info) : "")); };
setTimeout(() => { console.log("FAIL out of time"); process.exit(3); }, 180000).unref();

for (const [name, engine, width, height] of [["phone", "webkit", 393, 659], ["laptop", "chromium", 1440, 900]]) {
  const b = await pw[engine].launch(), c = await b.newContext({ viewport: { width, height }, serviceWorkers: "block" }), p = await c.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(6000);
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const part = async (title, f) => { try { await f(); } catch (e) { ok(`${name}: ${title}`, false, e.message.split("\n")[0]); } };
  const state = () => p.evaluate(() => { const g = Store.data.active.find((x) => x.id === Store.data.current); return { hash: location.hash, sheet: !document.querySelector("#sheet-back").hidden, tab: document.querySelector(".tab.active").dataset.tab, cur: g && g.cur, scores: g && g.rounds.map((r) => r.p.map((x) => (x && Object.values(x)[0]) ?? null)), hist: Store.data.history.length }; });
  const back = async () => { await p.goBack({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(250); };
  const start = async (sheet, n) => { await p.goto(BASE + "icon.svg"); await p.evaluate(() => localStorage.clear()); await p.goto(BASE + "?" + Math.random()); await p.click(`[data-sheet="${sheet}"]`); for (let i = 4; i > n; i--) await p.click('[data-s="minus"]'); await p.click('[data-s="start"]'); await p.waitForSelector(".pad"); };
  const key = (v) => p.click(`#view-game [data-a="key"][data-v="${v}"]`);
  const undo = () => p.click('#view-game [data-g="undo"]');

  await part("Undo after an empty Next", async () => {
    await start("any", 3);
    await key(5); await key("ok"); await key("ok"); let s = await state();
    ok(`${name}: Next with nothing typed moves on to the third player`, s.cur.p === 2 && s.scores[0][0] === 5, s);
    await undo(); s = await state();
    ok(`${name}: Undo goes back to the skipped player and keeps the first player's 5`, s.cur.p === 1 && s.scores[0] && s.scores[0][0] === 5, s);
    await undo(); s = await state();
    ok(`${name}: the next Undo takes back the 5`, s.cur.p === 0 && !(s.scores[0] && s.scores[0][0]), s);
    await key(7); await key("ok"); await key(8); await key("ok"); await undo(); s = await state();
    ok(`${name}: with a score typed, one Undo still takes back that score`, s.cur.p === 1 && s.scores[0][0] === 7 && s.scores[0][1] === null, s);
  });
  await part("Back with a pop-up", async () => {
    await start("any", 3); await key(5);
    for (const [what, sel] of [["help", '[data-g="help"]'], ["the menu", '[data-g="menu"]']]) {
      await p.click("#view-game " + sel); await p.waitForTimeout(150); if (OUT && what === "help") await p.screenshot({ path: `${OUT}/help-${name}.png` });
      await back(); let s = await state();
      ok(`${name}: Back closes ${what}, the game stays`, s.hash === "#game" && !s.sheet && s.tab === "game", s);
      await p.click("#view-game " + sel); await p.click("#sheet [data-close]"); await p.waitForTimeout(250); s = await state();
      ok(`${name}: Close closes ${what}, the game stays`, s.hash === "#game" && !s.sheet && s.tab === "game", s);
    }
    await back(); let s = await state();
    ok(`${name}: then one Back leaves the game as before`, s.hash !== "#game" && s.tab === "sheets", s);
    await p.goForward(); await p.waitForTimeout(250); s = await state();
    ok(`${name}: Forward comes back to the game with no pop-up`, s.tab === "game" && !s.sheet && s.scores[0][0] === 5, s);
    await p.click('#view-game [data-g="menu"]'); await p.waitForTimeout(150); await p.reload(); await p.waitForTimeout(500); s = await state();
    ok(`${name}: a reload with the menu open lands in the game`, s.tab === "game" && !s.sheet, s);
    await p.click('#view-game [data-g="menu"]'); await p.click('[data-m="names"]'); await p.fill('[data-rn="0"]', "Ann"); await back(); s = await state();
    ok(`${name}: Back closes Rename and keeps the new name`, s.tab === "game" && !s.sheet && (await p.textContent(".b-name")).includes("Ann"), s);
    await p.click('#view-game [data-g="menu"]'); await p.click('[data-m="finish"]'); await p.waitForTimeout(300); s = await state();
    ok(`${name}: Finish shows the result and saves the game once`, s.sheet && s.hist === 1, s);
    await p.click('[data-r="done"]'); await p.waitForTimeout(300); s = await state();
    ok(`${name}: Done opens History`, s.hash === "#history" && s.tab === "history" && !s.sheet && s.hist === 1, s);
    await p.click("#view-history [data-h]"); await p.waitForTimeout(150); await back(); s = await state();
    ok(`${name}: Back closes a finished game's result, History stays`, s.hash === "#history" && !s.sheet && s.hist === 1, s);
    await p.click('[data-tab="sheets"]'); await p.click('[data-sheet="phase10"]'); await p.waitForTimeout(150); await p.click('#view-sheets [data-g="help"]'); await p.waitForTimeout(150); await back(); s = await state();
    ok(`${name}: Back closes help in the setup screen, the setup stays`, s.hash === "#new/phase10" && !s.sheet && await p.isVisible('[data-s="start"]'), s);
    await p.click('[data-s="start"]'); await p.waitForTimeout(150); await p.click('#view-game [data-g="menu"]'); await p.click('[data-m="discard"]'); await p.click("[data-yes]"); await p.waitForTimeout(300); s = await state();
    ok(`${name}: Discard goes to the list of sheets`, s.hash === "#sheets" && s.tab === "sheets" && !s.sheet && !s.cur, s);
    await p.click('[data-sheet="any"]'); await p.click('[data-s="start"]'); await key(9); await p.click('#view-game [data-g="menu"]'); await p.click('[data-m="finish"]'); await p.waitForTimeout(250); await p.click('[data-r="again"]'); await p.waitForTimeout(300); s = await state();
    ok(`${name}: New game from the result opens the setup with the same names`, s.hash === "#new/any" && !s.sheet && (await p.inputValue('[data-n="0"]')) === "Player 1", { s, name: await p.inputValue('[data-n="0"]') });
    await p.click('[data-s="start"]'); await key(9); await p.click('#view-game [data-g="menu"]'); await p.click('[data-m="finish"]'); await p.waitForTimeout(250); await p.click('[data-r="back"]'); await p.waitForTimeout(300); s = await state();
    ok(`${name}: Keep playing goes back into the game`, s.hash === "#game" && s.tab === "game" && !s.sheet && s.scores[0][0] === 9, s);
  });
  await part("search", async () => {
    await p.click('[data-tab="sheets"]');
    for (const [q, want] of [["yahtzee", "Yacht"], ["poker", "Texas Hold'em"], ["cluedo", "Clue"], ["settlers", "Catan"], ["yacht", "Yacht"]]) {
      await p.fill("#q", q); const t = await p.locator("#sheet-list .lrow b").allTextContents(); ok(`${name}: "${q}" finds ${want}`, t.length === 1 && t[0] === want, t);
      if (OUT && q === "yahtzee") await p.screenshot({ path: `${OUT}/yahtzee-${name}.png` });
    }
    await p.fill("#q", "zzz"); ok(`${name}: nonsense still finds nothing`, (await p.textContent("#sheet-list")).includes("No sheet with that name"));
  });
  ok(`${name}: no page errors`, !errs.length, errs);
  await b.close();
}
server.closeAllConnections(); server.close();
console.log(bad ? `FAILED ${bad}` : "PASS"); process.exit(bad ? 1 : 0);
