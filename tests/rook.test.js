// Rook: bid made = score what you took; set = lose the bid; the other team scores what it took. Play to 300.
const { test, eq, ok, load, play } = require("./t.js");
const { SP, def, mod } = load("rook");

// Worked example (added by hand): a whole game to 300. Each hand's captured points add to 120.
// Hand  bidder  bid   Us took  Them took   Us score  Them score   running
//  1    Us       85      90       30          +90       +30        90 /  30
//  2    Them    100      45       75          +45      -100       135 / -70    Them fell 25 short: set
//  3    Us       90     100       20         +100       +20       235 / -50
//  4    Them     80      40       80          +40       +80       275 /  30    made exactly
//  5    Us       95      70       50          -95       +50       180 /  80    set
//  6    Us      110     120        0         +120        +0       300 /  80    Us reach 300 and win
const B = (bid, pts) => ({ bid, pts });
const P = (pts) => ({ pts });
const GAME = [[B(85, 90), P(30)], [P(45), B(100, 75)], [B(90, 100), P(20)], [P(40), B(80, 80)], [B(95, 70), P(50)], [B(110, 120), P(0)]];
const NAMES = ["Us", "Them"];

test("worked game: the score hand by hand", () => {
  const want = [[90, 30], [135, -70], [235, -50], [275, 30], [180, 80], [300, 80]];
  want.forEach((w, i) => eq(SP.status(play(SP, "rook", NAMES, {}, GAME.slice(0, i + 1))).totals, w));
});
test("worked game: over at 300, not before", () => {
  eq(SP.status(play(SP, "rook", NAMES, {}, GAME.slice(0, 5))).over, false);
  const s = SP.status(play(SP, "rook", NAMES, {}, GAME));
  eq(s.over, true); eq(s.winners, [0]);
});
test("made exactly scores the points; one short is set and loses the whole bid", () => {
  eq(mod.handScores([80, null], [80, 40]), [80, 40]);
  eq(mod.handScores([80, null], [75, 45]), [-80, 45]);
  eq(mod.handScores([undefined, 120], [0, 120]), [0, 120]);
});
test("the bidder is whoever has a bid typed in; with both typed, the higher bid", () => {
  eq(mod.bidderOf([null, 95]), 1);
  eq(mod.bidderOf([90, 95]), 1);
  eq(mod.bidderOf([null, undefined]), -1);
  eq(mod.bidderOf([90, 90]), -1);
  eq(mod.handScores([null, null], [70, 50]), [70, 50]);       // no bid entered: just the points taken
  eq(mod.handScores([90, 95], [40, 80]), [40, -95]);
});
test("a hand counts as entered once both teams have their points, bid or no bid", () => {
  const g = play(SP, "rook", NAMES, {}, [[B(85, 90), P(30)]]);
  eq(SP.roundComplete(def, g, 0), true);
  SP.ensureRound(g, 1).p[0] = { bid: 90 };
  eq(SP.cellFilled(def, g, 1, 0), false);
  eq(SP.status(g).round, 1);
});
test("another target: 500 keeps the game going at 300; a set team can win later", () => {
  eq(SP.status(play(SP, "rook", NAMES, { target: 500 }, GAME)).over, false);
  const s = SP.status(play(SP, "rook", NAMES, { target: 100 }, [[B(100, 95), P(25)], [P(20), B(100, 100)]]));
  eq(s.totals, [-80, 125]); eq(s.over, true); eq(s.winners, [1]);
});
// Hasbro's rules sheet (hasbro.com/common/instruct/Rook.PDF, read 2026-12-15), its own scoring example:
// the side that took the bid at 95 captured only 75: the full 95 comes off and the 75 does not count; the others score 45.
test("Hasbro's scoring example: bid 95, took 75, the others took 45", () => {
  eq(mod.handScores([95, null], [75, 45]), [-95, 45]);
  eq(SP.status(play(SP, "rook", NAMES, {}, [[B(95, 75), P(45)]])).totals, [-95, 45]);   // "-95 if it's the first hand"
});
// Same sheet: both sides past 300 in the same hand = the higher total wins; level = play another hand.
// Added by hand:  120/0, 0/120, 190/170, 230/250, then Us bid 70 and take 70 (Them 50): 300 / 300.
const LEVEL = [[B(120, 120), P(0)], [P(0), B(120, 120)], [B(70, 70), P(50)], [P(40), B(70, 80)], [B(70, 70), P(50)]];
test("level at 300: not over, another hand decides it", () => {
  const s = SP.status(play(SP, "rook", NAMES, {}, LEVEL));
  eq(s.totals, [300, 300]);
  eq(s.over, false); eq(s.winners, []);
  const s2 = SP.status(play(SP, "rook", NAMES, {}, LEVEL.concat([[B(75, 80), P(40)]])));
  eq(s2.totals, [380, 340]); eq(s2.over, true); eq(s2.winners, [0]);
});
test("both past 300 in the same hand: the higher total wins", () => {
  // 230/250 after four hands, then Them bid 70 and take 70 (Us 50): 280 / 320 is one side only; make both cross:
  const rows = LEVEL.slice(0, 4).concat([[P(70), B(50, 50)]]);          // 300 / 300 would be level, so Us take 75: 305 / 295
  rows[4] = [P(75), B(45, 45)];
  rows.push([P(20), B(100, 100)]);                                       // 325 / 395
  const s = SP.status(play(SP, "rook", NAMES, {}, rows));
  eq(s.totals, [325, 395]); eq(s.over, true); eq(s.winners, [1]);
});
test("boxes show the score and whether the bid was made", () => {
  const g = play(SP, "rook", NAMES, {}, GAME);
  eq(def.cell(g.rounds[0], 0, g, 0), { t: "90", s: "bid 85" });
  eq(def.cell(g.rounds[0], 1, g, 0), { t: "30", s: "" });
  eq(def.cell(g.rounds[1], 1, g, 1), { t: "-100", s: "set" });
  ok(def.options[0].def === 300);
});
