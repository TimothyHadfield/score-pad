// Darts 501: the countdown, the bust rule, the winner, the three-dart average and the checkout helper.
const { test, eq, ok, load } = require("./t.js");
const { SP, def, mod } = load("darts");
const { checkout, dartValue, applyTurn, average, canScore } = mod;

const H = { esc: SP.esc, pad: () => "<pad>" };
function game(names, opts) { return SP.newGame("darts", names, opts || {}, 1765800000000); }
/** Type a three-dart total on the pad and tap Enter. */
function turn(g, total) {
  for (const ch of String(total)) def.act(g, "key", ch, H);
  return def.act(g, "key", "ok", H);
}

// Worked example, added by hand: one leg of 501, double out, Ann throws first.
//   Ann: 100 140  60  85  76  40      left: 401 261 201 116  40   0   (6 turns, 501 / 6 = 83.5)
//   Ben:  60  45 100  81  26          left: 441 396 296 215 189       (5 turns, 312 / 5 = 62.4)
const ANN = [100, 140, 60, 85, 76, 40], BEN = [60, 45, 100, 81, 26];
function leg() {
  const g = game(["Ann", "Ben"]);
  for (let i = 0; i < 6; i++) { turn(g, ANN[i]); if (i < 5) turn(g, BEN[i]); }
  return g;
}
test("worked leg: what is left after every turn", () => {
  const g = leg();
  eq(g.x.turns[0].map((t) => t.left), [401, 261, 201, 116, 40, 0]);
  eq(g.x.turns[1].map((t) => t.left), [441, 396, 296, 215, 189]);
  eq(SP.status(g).totals, [0, 189]);
});
test("worked leg: the first to exactly 0 wins and the game is over", () => {
  const s = SP.status(leg());
  eq(s.over, true); eq(s.winners, [0]); eq(s.low, true); eq(s.turn, -1);
  const g = leg();
  eq(turn(g, 60), false);                       // nothing more is accepted
  eq(SP.status(g).totals, [0, 189]);
});
test("worked leg: three-dart averages", () => {
  eq(SP.status(leg()).sub, ["avg 83.5", "avg 62.4"]);
});
test("mid-leg: not over, the low score leads, the turn moves round", () => {
  const g = game(["Ann", "Ben", "Cal"]);
  eq(SP.status(g).leaders, []);                 // nobody leads before the first dart
  eq(SP.status(g).totals, [501, 501, 501]);
  turn(g, 60); turn(g, 100);
  const s = SP.status(g);
  eq(s.totals, [441, 401, 501]); eq(s.leaders, [1]); eq(s.turn, 2); eq(s.over, false); eq(s.winners, []);
  turn(g, 26);
  eq(SP.status(g).turn, 0);
});
test("a nine-dart leg: 180, 180, 141", () => {
  const g = game(["Ann"]);
  turn(g, 180); turn(g, 180); turn(g, 141);
  const s = SP.status(g);
  eq(s.totals, [0]); eq(s.over, true); eq(s.winners, [0]); eq(s.sub, ["avg 167.0"]);
});

test("bust: below zero scores nothing and the turn passes", () => {
  eq(applyTurn(32, 40, true), { left: 32, bust: true, win: false });
  const g = game(["Ann", "Ben"]);
  g.x.rem = [32, 100];
  ok(/bust/i.test(turn(g, 40)));
  eq(SP.status(g).totals, [32, 100]); eq(SP.status(g).turn, 1);
  eq(g.x.turns[0], [{ t: 40, bust: true, left: 32 }]);
  eq(average(g.x.turns[0]), 0);                 // the bust counts as a turn of 0
});
test("bust: left on 1 with double out, fine with straight out", () => {
  eq(applyTurn(32, 31, true), { left: 32, bust: true, win: false });
  eq(applyTurn(32, 31, false), { left: 1, bust: false, win: false });
  eq(applyTurn(1, 1, false), { left: 0, bust: false, win: true });
});
test("bust: a finish no three darts ending on a double can make", () => {
  eq(applyTurn(168, 168, true).bust, true);     // T20 T20 T16 adds up but does not end on a double
  eq(applyTurn(159, 159, true).bust, true);
  eq(applyTurn(180, 180, true).bust, true);
  eq(applyTurn(170, 170, true), { left: 0, bust: false, win: true });
  eq(applyTurn(168, 168, false).win, true);     // straight out: any three darts
  eq(applyTurn(180, 180, false).win, true);
});
test("a plain turn just subtracts", () => {
  eq(applyTurn(501, 60, true), { left: 441, bust: false, win: false });
  eq(applyTurn(40, 38, true), { left: 2, bust: false, win: false });
  eq(applyTurn(40, 40, true), { left: 0, bust: false, win: true });
});
test("options: 301 start, straight out finish", () => {
  const g = game(["Ann", "Ben"], { start: 301, out: "straight" });
  eq(SP.status(g).totals, [301, 301]);
  turn(g, 180); turn(g, 0); turn(g, 120);
  eq(SP.status(g).totals, [1, 301]);            // left on 1 is allowed with straight out
  turn(g, 0); turn(g, 1);
  eq(SP.status(g).winners, [0]);
  eq(SP.status(game(["A"], { start: 701 })).totals, [701]);
});
test("the pad: nothing typed, impossible totals, the 180 cap, backspace", () => {
  const g = game(["Ann", "Ben"]);
  ok(typeof def.act(g, "key", "ok", H) === "string");        // nothing typed
  eq(g.x.turns[0].length, 0); eq(g.x.cur, 0);
  ok(/cannot/.test(turn(g, 179)));                           // three darts cannot make 179
  eq(g.x.turns[0].length, 0); eq(g.x.typed, "179");
  def.act(g, "key", "back", H); def.act(g, "key", "back", H); def.act(g, "key", "back", H);
  eq(g.x.typed, "");
  for (const k of "999") def.act(g, "key", k, H);
  eq(g.x.typed, "99");                                       // 999 is over 180
  eq(def.act(g, "key", "9", H), false);
  eq(canScore(180), true); eq(canScore(0), true); eq(canScore(171), true);
  eq([163, 166, 169, 172, 173, 175, 176, 178, 179].map(canScore), Array(9).fill(false));
});

// ------------------------------------------------------------ checkout helper
const NONE = [169, 168, 166, 165, 163, 162, 159];
test("checkout: the known finishes", () => {
  eq(checkout(170), ["T20", "T20", "Bull"]);
  eq(checkout(167), ["T20", "T19", "Bull"]);
  eq(checkout(160), ["T20", "T20", "D20"]);
  eq(checkout(100), ["T20", "D20"]);
  eq(checkout(60), ["20", "D20"]);
  eq(checkout(50), ["Bull"]);
  eq(checkout(40), ["D20"]);
  eq(checkout(32), ["D16"]);
  eq(checkout(3), ["1", "D1"]);
  eq(checkout(2), ["D1"]);
});
test("checkout: no finish for the seven bogey numbers, 1, or anything over 170", () => {
  for (const n of NONE) eq(checkout(n), null);
  eq(checkout(1), null); eq(checkout(0), null); eq(checkout(171), null); eq(checkout(180), null); eq(checkout(501), null);
});
test("checkout: every suggestion from 2 to 170 adds up and ends on a double", () => {
  let count = 0;
  for (let n = 2; n <= 170; n++) {
    if (NONE.includes(n)) continue;
    const way = checkout(n);
    ok(way, "no finish for " + n);
    ok(way.length >= 1 && way.length <= 3, n + " uses " + way.length + " darts");
    eq(way.reduce((s, d) => s + dartValue(d), 0), n);
    ok(/^D\d+$|^Bull$/.test(way[way.length - 1]), n + " ends on " + way[way.length - 1]);
    count++;
  }
  eq(count, 162);
});
test("checkout: the fewest darts", () => {
  // one dart: even numbers to 40, and 50. two darts: everything else to 98 except 99, plus 100, 101, 104, 107, 110.
  for (let n = 2; n <= 170; n++) {
    if (NONE.includes(n)) continue;
    const one = (n <= 40 && n % 2 === 0) || n === 50;
    let two = false;
    for (let d = 1; d <= 25 && !two; d++) {
      if (d > 20 && d !== 25) continue;
      const rest = n - 2 * d;
      two = rest === 25 || rest === 50 || [1, 2, 3].some((m) => rest % m === 0 && rest / m >= 1 && rest / m <= 20);
    }
    eq(checkout(n).length, one ? 1 : two ? 2 : 3, "darts for " + n);
  }
  eq(checkout(99).length, 3); eq(checkout(101), ["T17", "Bull"]);
});
// A published checkout table to compare against (not our own arithmetic): William Hill's "Darts checkout table",
// news.williamhill.com/sport/darts/darts-checkout-table/, every finish from 170 down to 41, read 2026-12-15.
// "S" = a single, "OB" = the outer bull (25). The table's seven numbers with no finish are left out, as it leaves them out.
const PUBLISHED = "170:T20 T20 Bull|167:T20 T19 Bull|164:T20 T18 Bull|161:T20 T17 Bull|160:T20 T20 D20|158:T20 T20 D19|157:T20 T19 D20|" +
  "156:T20 T20 D18|155:T20 T19 D19|154:T20 T18 D20|153:T20 T19 D18|152:T20 T20 D16|151:T20 T17 D20|150:T20 T18 D18|149:T20 T19 D16|" +
  "148:T20 T20 D14|147:T20 T17 D18|146:T20 T18 D16|145:T20 T15 D20|144:T20 T20 D12|143:T20 T17 D16|142:T20 T14 D20|141:T20 T19 D12|" +
  "140:T20 T20 D10|139:T19 T14 D20|138:T20 T18 D12|137:T20 T19 D10|136:T20 T20 D8|135:Bull T15 D20|134:T20 T14 D16|133:T20 T19 D8|" +
  "132:Bull Bull D16|131:T20 T13 D16|130:T20 T20 D5|129:T19 T16 D12|128:T18 T14 D16|127:T20 T17 D8|126:T19 T19 D6|125:Bull T17 D12|" +
  "124:T20 S14 Bull|123:T19 S16 Bull|122:T18 T18 D7|121:T20 S11 Bull|120:T20 S20 D20|119:T19 S12 Bull|118:T20 S18 D20|117:T20 S17 D20|" +
  "116:T19 S19 D20|115:T19 S18 D20|114:T20 S14 D20|113:T19 S16 D20|112:T20 S12 D20|111:T20 S11 D20|110:T20 S10 D20|109:T19 S12 D20|" +
  "108:T19 S19 D16|107:T20 S15 D16|106:T20 S6 D20|105:T20 S5 D20|104:T18 S10 D20|103:T20 S11 D16|102:T20 S10 D16|101:T20 S9 D16|" +
  "100:T20 D20|99:T19 S10 D16|98:T20 D19|97:T19 D20|96:T20 D18|95:T19 D19|94:T18 D20|93:T19 D18|92:T20 D16|91:T17 D20|90:T20 D15|" +
  "89:T19 D16|88:T20 D14|87:T17 D18|86:T18 D16|85:T15 D20|84:T20 D12|83:T17 D16|82:Bull D16|81:T19 D12|80:T20 D10|79:T19 D11|78:T18 D12|" +
  "77:T19 D10|76:T20 D8|75:T17 D12|74:T14 D16|73:T19 D8|72:T16 D12|71:T13 D16|70:T10 D20|69:T19 D6|68:T20 D4|67:T17 D8|66:T10 D18|" +
  "65:OB D20|64:T16 D8|63:T9 D18|62:T10 D16|61:OB D18|60:S20 D20|59:S19 D20|58:S18 D20|57:S17 D20|56:S16 D20|55:S15 D20|54:S14 D20|" +
  "53:S13 D20|52:S12 D20|51:S11 D20|50:S10 D20|49:S9 D20|48:S8 D20|47:S7 D20|46:S6 D20|45:S5 D20|44:S4 D20|43:S3 D20|42:S2 D20|41:S1 D20";
const pubValue = (d) => (d === "OB" ? 25 : dartValue(d.replace(/^S/, "")));
const TABLE = PUBLISHED.split("|").map((row) => { const [n, way] = row.split(":"); return { n: +n, way: way.split(" ") }; });
test("published table: it is itself sound (every row adds up and ends on a double or the bull)", () => {
  eq(TABLE.length, 170 - 41 + 1 - NONE.length);
  for (const { n, way } of TABLE) {
    eq(way.reduce((s, d) => s + pubValue(d), 0), n, "row " + n);
    ok(/^D\d+$/.test(way[way.length - 1]) || way[way.length - 1] === "Bull", "row " + n + " ends on " + way[way.length - 1]);
  }
});
test("published table: the sheet finishes every number the table finishes, and no number the table cannot", () => {
  const inTable = new Set(TABLE.map((r) => r.n));
  for (let n = 41; n <= 170; n++) eq(!!checkout(n), inTable.has(n), "finish for " + n);
});
test("published table: the sheet never needs more darts than the table", () => {
  const shorter = [];
  for (const { n, way } of TABLE) {
    const ours = checkout(n);
    ok(ours.length <= way.length, n + ": sheet " + ours.join(" ") + " against table " + way.join(" "));
    if (ours.length < way.length) shorter.push(n);
  }
  // The table plays a single and a double below 51 and keeps off the bull as a last dart; the sheet shows the one-dart bull at 50
  // and the two-dart bull finishes (treble then bull) at 101, 104, 107 and 110. Nothing else may differ in length.
  eq(shorter.sort((a, b) => a - b), [50, 101, 104, 107, 110]);
});
test("published table: the big finishes are the same darts", () => {
  for (const n of [170, 167, 164, 161, 160, 158, 157, 156, 155, 154, 153, 152, 151, 150]) {
    eq(checkout(n), TABLE.find((r) => r.n === n).way, "finish " + n);
  }
});
test("checkout: straight out may end on anything", () => {
  eq(checkout(1, false), ["1"]);
  eq(checkout(180, false), ["T20", "T20", "T20"]);
  eq(checkout(179, false), null);
  eq(checkout(57, false), ["T19"]);
  for (let n = 1; n <= 180; n++) {
    const way = checkout(n, false);
    eq(!!way, canScore(n), "straight out " + n);
    if (way) eq(way.reduce((s, d) => s + dartValue(d), 0), n);
  }
});
test("dartValue", () => {
  eq([dartValue("20"), dartValue("D16"), dartValue("T19"), dartValue("25"), dartValue("Bull")], [20, 32, 57, 25, 50]);
});

test("the screen: way out for the player up, typed total, the log newest first", () => {
  const g = game(["Ann", "<Ben>"]);
  let r = def.render(g, H);
  eq(r.meta, "501 · double out");
  ok(!r.entry.includes("Out:"));                // 501 left: no finish yet
  ok(r.entry.includes("<pad>"));
  g.x.rem = [170, 40];
  def.act(g, "key", "6", H); def.act(g, "key", "0", H);
  r = def.render(g, H);
  ok(r.entry.includes("Out: T20 T20 Bull")); ok(r.entry.includes("leaves 110"));
  def.act(g, "key", "ok", H);
  r = def.render(g, H);
  ok(r.entry.includes("Out: D20")); ok(r.entry.includes("&lt;Ben&gt;")); ok(!r.entry.includes("<Ben>"));
  ok(!r.body.includes("<Ben>"));
  turn(g, 20); turn(g, 50);
  r = def.render(g, H);
  ok(r.body.indexOf(">2</td>") < r.body.indexOf(">1</td>"));   // round 2 is above round 1
  turn(g, 20);
  r = def.render(g, H);
  ok(r.entry.includes("wins")); ok(!r.entry.includes("<pad>"));
});
