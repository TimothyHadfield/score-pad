// ui-sweep: opens every sheet in one headless WebKit page, plays a little, finishes the game, and reports
// console errors, sideways overflow, and whether the totals and the thumb area are on screen.
//   node tools/ui-sweep.mjs <url> <shots folder> [--desktop] [--only id,id] [--extras]
// --extras adds: ten players with an awkward name, resume after a reload, finish, History, Settings, search.
// Phone = 393 x 659 (an iPhone 15's visible Safari area). One browser, closed at the end. Take a browser slot first.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { mkdirSync } from "node:fs";

const pw = createRequire(join(homedir(), ".claude", "tools", "package.json"))("playwright");
const argv = process.argv.slice(2);
const url = argv[0], out = resolve(argv[1] || "shots"), desktop = argv.includes("--desktop");
const onlyAt = argv.indexOf("--only"), only = onlyAt >= 0 ? argv[onlyAt + 1].split(",") : null;
if (!url) { console.error("usage: node tools/ui-sweep.mjs <url> <shots folder> [--desktop] [--only id,id]"); process.exit(2); }
mkdirSync(out, { recursive: true });
const tag = desktop ? "d" : "p";
const NAMES = ["Ann", "Ben", "Cal", "Dee", "Eve", "Fay", "Gus", "Hal", "Ivy", "Jo"];

const browser = await pw.webkit.launch();
const report = [];
try {
  const ctx = await browser.newContext(desktop ? { viewport: { width: 1440, height: 900 } } : { ...pw.devices["iPhone 15"], viewport: { width: 393, height: 659 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Access-Control-Allow-Origin/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("EXC " + e.message));
  await page.goto(url);
  await page.waitForSelector("[data-sheet]");
  const sheets = await page.evaluate(() => ScorePad.list().map((d) => ({ id: d.id, kind: d.kind, nums: d.kind === "custom" ? 0 : ScorePad.fieldsOf(d, { opts: ScorePad.defaultOpts(d), names: [] }).filter((f) => f.type === "num").length })));
  await page.screenshot({ path: join(out, `${tag}-00-list.png`) });
  // the page's scripts have run and drawn a screen (the tab bar alone is static HTML and proves nothing)
  const ready = () => page.waitForFunction(() => window.ScorePadUI && window.Store && document.querySelector(".view.active .page, .view.active .game"));
  const key = (v) => page.click(`#view-game .key[data-v='${v}']`);
  for (const s of sheets) {
    if (only && !only.includes(s.id)) continue;
    errors.length = 0;
    const r = { id: s.id };
    try {
      await page.evaluate(() => { Store.replace({}); });
      await page.reload();
      await ready();
      await page.evaluate((id) => { location.hash = "#new/" + id; }, s.id);
      await page.waitForSelector("[data-s='start']");
      const inputs = await page.$$(".nrow input");
      for (let i = 0; i < inputs.length; i++) await inputs[i].fill(NAMES[i]);
      await page.screenshot({ path: join(out, `${tag}-${s.id}-0setup.png`) });
      r.startVisible = await page.evaluate(() => { const b = document.querySelector("[data-s='start']").getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0; });
      await page.click("[data-s='start']");
      await page.waitForSelector(".game");
      if (s.kind === "custom") {
        if (await page.$("#view-game .pad")) {
          for (const turn of [["6", "0"], ["1", "0", "0"], ["4", "5"], ["8", "1"]]) { for (const k of turn) await key(k); await key("ok"); }
        } else {
          for (let k = 0; k < 9; k++) {
            const btns = await page.$$("#view-game .entry [data-a]:not([disabled]), #view-game .g-custom [data-a]:not([disabled])");
            if (!btns.length) break;
            await btns[(k * 3 + 1) % btns.length].click();
          }
        }
      } else {
        const chk = await page.$("#view-game [data-fc]");
        if (chk) await chk.click();
        const rf = await page.$("#view-game [data-rf] [data-ci]");
        if (rf) await rf.click();
        const cells = Math.max(1, s.nums) * inputs.length * 2 + 1;
        for (let c = 0; c < cells; c++) {
          const v = String(5 + ((c * 7) % 38));
          for (const ch of v) await key(ch);
          if (c < cells - 1) await key("ok");
        }
      }
      r.m = await page.evaluate(() => {
        const e = document.querySelector(".entry"), b = document.querySelector(".b-tot"), er = e.getBoundingClientRect(), br = b ? b.getBoundingClientRect() : null;
        const tabs = document.querySelector("#tabs").getBoundingClientRect();
        const phone = innerWidth < 900;
        return {
          overflowX: document.documentElement.scrollWidth > innerWidth,
          entryTop: Math.round(er.top), entryBottom: Math.round(er.bottom), entryH: Math.round(er.height), entryCut: phone ? er.bottom > tabs.top + 1 : er.bottom > innerHeight + 1,
          entryInnerScroll: e.scrollHeight > e.clientHeight + 1,
          totalsVisible: !!br && br.top >= 0 && br.bottom <= innerHeight,
          bodyH: document.querySelector(".g-scroll").clientHeight,
          tooWide: [...document.querySelectorAll("#view-game .entry *, #view-game .g-custom *")].filter((x) => { const q = x.getBoundingClientRect(); return q.width > 0 && (q.right > innerWidth + 1 || q.left < -1); }).length,
          totals: [...document.querySelectorAll(".b-tot")].map((x) => x.textContent),
        };
      });
      await page.screenshot({ path: join(out, `${tag}-${s.id}-1game.png`) });
      await page.click("#view-game [data-g='help']");
      await page.waitForSelector("#sheet .help-list");
      await page.waitForTimeout(350);
      r.helpFits = await page.evaluate(() => { const s = document.querySelector("#sheet").getBoundingClientRect(); return s.top >= 0 && s.right <= innerWidth + 1 && document.querySelector("#sheet").scrollWidth <= document.querySelector("#sheet").clientWidth + 1; });
      await page.screenshot({ path: join(out, `${tag}-${s.id}-2help.png`) });
      await page.click("#sheet [data-close]");
      await page.click("#view-game [data-g='undo']");
      await page.click("#view-game [data-g='menu']");
      await page.click("#sheet [data-m='finish']");
      await page.waitForSelector("#sheet .result");
      r.result = await page.evaluate(() => document.querySelector("#sheet h3").textContent);
      await page.click("#sheet [data-r='done']");
      r.history = await page.evaluate(() => Store.data.history.length);
    } catch (e) { r.fail = String(e.message || e).split("\n")[0]; try { await page.screenshot({ path: join(out, `${tag}-${s.id}-FAIL.png`) }); } catch (e2) { /* ignore */ } }
    r.errors = errors.slice();
    report.push(r);
  }
  if (argv.includes("--extras")) {
    // ten players with an awkward name, resume from the list, finish, History, Settings, search
    errors.length = 0;
    const x = { id: "extras" };
    try {
      await page.evaluate(() => { Store.replace({}); });
      await page.reload();
      await ready();
      await page.evaluate(() => { location.hash = "#new/any"; });
      await page.waitForSelector("[data-s='start']");
      for (let i = 0; i < 6; i++) await page.click("[data-s='plus']");
      const inputs = await page.$$(".nrow input");
      x.players = inputs.length;
      for (let i = 0; i < inputs.length; i++) await inputs[i].fill(i ? NAMES[i] : `<b>&'"x`);
      await page.click("[data-s='start']");
      await page.waitForSelector(".game");
      for (let c = 0; c < 23; c++) { for (const ch of String(100 + c * 37)) await key(ch); await key("ok"); }
      x.ten = await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth > innerWidth, totals: [...document.querySelectorAll(".b-tot")].map((t) => t.textContent),
        totalsVisible: [...document.querySelectorAll(".b-tot")].every((t) => { const q = t.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth + 1; }),
        firstName: document.querySelector(".b-col .b-name, .b-name") ? document.querySelector(".b-col .b-name, .b-name").textContent : "?",
        boldTags: document.querySelectorAll("#view-game .b-col b b, #view-game .e-who b b").length,
      }));
      await page.screenshot({ path: join(out, `${tag}-x-10players.png`) });
      await page.click("#view-game [data-g='back']");
      await page.waitForSelector("[data-resume]");
      await page.screenshot({ path: join(out, `${tag}-x-resume.png`) });
      await page.reload();
      await ready();
      x.afterReload = await page.evaluate(() => ({ active: Store.data.active.length, rounds: Store.data.active[0] ? Store.data.active[0].rounds.length : 0 }));
      await page.evaluate(() => { location.hash = "#sheets"; });
      await page.click("[data-resume]");
      await page.waitForSelector(".game");
      await page.click("#view-game [data-g='menu']");
      await page.waitForTimeout(350);
      await page.screenshot({ path: join(out, `${tag}-x-menu.png`) });
      await page.click("#sheet [data-m='finish']");
      await page.waitForSelector("#sheet .result");
      await page.waitForTimeout(350);
      await page.screenshot({ path: join(out, `${tag}-x-result.png`) });
      await page.click("#sheet [data-r='done']");
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, `${tag}-x-history.png`) });
      x.history = await page.evaluate(() => ({ n: Store.data.history.length, overflowX: document.documentElement.scrollWidth > innerWidth }));
      await page.evaluate(() => { location.hash = "#settings"; });
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, `${tag}-x-settings.png`) });
      await page.evaluate(() => { location.hash = "#sheets"; });
      await page.waitForSelector("#q");
      await page.fill("#q", "dart");
      await page.waitForTimeout(150);
      x.search = await page.evaluate(() => [...document.querySelectorAll("[data-sheet]")].map((b) => b.dataset.sheet));
      await page.screenshot({ path: join(out, `${tag}-x-search.png`) });
    } catch (e) { x.fail = String(e.message || e).split("\n")[0]; try { await page.screenshot({ path: join(out, `${tag}-x-FAIL.png`) }); } catch (e2) { /* ignore */ } }
    x.errors = errors.slice();
    report.push(x);
  }
} finally { await browser.close(); }
const bad = report.filter((r) => r.fail || r.errors.length || (r.m && (r.m.overflowX || r.m.entryCut || !r.m.totalsVisible)) || (r.id !== "extras" && r.history !== 1));
console.log(JSON.stringify({ sheets: report.length, bad: bad.map((r) => r.id), report }, null, 1));
process.exitCode = bad.length ? 1 : 0;
