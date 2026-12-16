// Rally score: ping pong, volleyball, pickleball (side-out scoring, first and second server), win by 2, the serve.
const { test, eq, ok, load } = require("./t.js");
const { SP, def, mod } = load("rally");
const { rules, won, twoServeServer, playGame } = mod;

const NAMES = ["Ann", "Ben"];
const H = { esc: SP.esc };
const A = 0, B = 1;
function start(opts) { return SP.newGame("rally", NAMES, opts || {}, 1765800000000); }
function tap(g, a, v) { return def.act(g, a, v === undefined ? undefined : String(v), H); }
function rallies(g, list) { list.forEach((w) => tap(g, "pt", w)); }

test("the rules each sport is played by", () => {
  eq(rules({ sport: "pp" }), { sport: "pp", name: "Ping pong", serve: "two", target: 11, doubles: false });
  eq(rules({ sport: "vb" }), { sport: "vb", name: "Volleyball", serve: "winner", target: 25, doubles: false });
  eq(rules({ sport: "pb" }), { sport: "pb", name: "Pickleball", serve: "sideout", target: 11, doubles: true });
  eq(rules({ sport: "pb", doubles: "s" }).doubles, false);
  eq(rules({ sport: "vb", target: 15 }).target, 15);       // a deciding set
  eq(rules({ sport: "own" }).target, 21); eq(rules({ sport: "own", target: 7 }).target, 7);
  eq(rules(SP.defaultOpts(def)).sport, "pb");              // the setup screen's defaults
});
test("win by 2: at the target and two clear", () => {
  eq(won([11, 9], 11), 0); eq(won([11, 10], 11), -1); eq(won([10, 12], 11), 1); eq(won([12, 11], 11), -1);
  eq(won([10, 0], 11), -1); eq(won([25, 23], 25), 0); eq(won([24, 26], 25), 1); eq(won([15, 13], 15), 0);
});

// ---- Ping pong, a whole game added by hand. Ann serves first.
// Rally winners:  A A B A B B A A B B | A B A B B A A B A B  -> 10-10, then B A A A -> 13-11 Ann.
// Server before each rally: two each (Ann, Ann, Ben, Ben, ...) for the first 20 rallies; from 10-10 one each, Ann first.
const PP = [A, A, B, A, B, B, A, A, B, B, A, B, A, B, B, A, A, B, A, B, B, A, A, A];
const PP_SERVER = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1];
const PP_SCORE = [[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [3, 3], [4, 3], [5, 3], [5, 4], [5, 5], [6, 5], [6, 6], [7, 6], [7, 7], [7, 8], [8, 8], [9, 8], [9, 9], [10, 9], [10, 10],
  [10, 11], [11, 11], [12, 11], [13, 11]];

test("ping pong worked game: every score, every server, 13-11", () => {
  const g = start({ sport: "pp" });
  PP.forEach((w, i) => {
    eq(SP.status(g).turn, PP_SERVER[i], "server before rally " + (i + 1));
    eq(SP.status(g).over, false, "still on before rally " + (i + 1));
    tap(g, "pt", w);
    eq(SP.status(g).totals, PP_SCORE[i], "score after rally " + (i + 1));
  });
  const s = SP.status(g);
  eq(s.totals, [13, 11]); eq(s.over, true); eq(s.winners, [0]); eq(s.turn, -1);
  eq(tap(g, "pt", 1), false);                              // no more points after the game
});
test("ping pong: the serve formula at the edges", () => {
  eq(twoServeServer(0, 0, 0, 11), 0); eq(twoServeServer(1, 0, 0, 11), 0); eq(twoServeServer(1, 1, 0, 11), 1); eq(twoServeServer(2, 2, 0, 11), 0);
  eq(twoServeServer(10, 9, 0, 11), 1);                     // 19 points: still two each
  eq(twoServeServer(10, 10, 0, 11), 0); eq(twoServeServer(11, 10, 0, 11), 1); eq(twoServeServer(11, 11, 0, 11), 0);
  eq(twoServeServer(0, 0, 1, 11), 1); eq(twoServeServer(10, 10, 1, 11), 1);   // Ben served first
});
test("ping pong: 11-9 ends it, 11-10 does not", () => {
  const g = start({ sport: "pp" });
  rallies(g, [A, A, A, A, A, A, A, A, A, A, B, B, B, B, B, B, B, B, B]);       // 10-9
  eq(SP.status(g).totals, [10, 9]); eq(SP.status(g).over, false);
  tap(g, "pt", A);
  eq(SP.status(g).totals, [11, 9]); eq(SP.status(g).over, true);
  const g2 = start({ sport: "pp" });
  rallies(g2, [A, A, A, A, A, A, A, A, A, A, B, B, B, B, B, B, B, B, B, B, A]); // 11-10
  eq(SP.status(g2).totals, [11, 10]); eq(SP.status(g2).over, false);
});

// ---- Pickleball doubles, a whole game added by hand. Ann's side serves first, on the second server (0-0-2).
// After each rally: [Ann, Ben, serving side, server number].
const PB = [A, A, B, B, A, A, A, B, A, B, B, B, B, A, B, A, A, A, A, B, A, B, A, B, A, A, A, A];
const PB_AFTER = [
  [1, 0, 0, 2], [2, 0, 0, 2],          // Ann's side scores twice
  [2, 0, 1, 1],                        // lost on the second server: side out, Ben's first server
  [2, 1, 1, 1], [2, 1, 1, 2],          // Ben scores, then loses a rally: second server
  [2, 1, 0, 1],                        // side out
  [3, 1, 0, 1], [3, 1, 0, 2], [4, 1, 0, 2],
  [4, 1, 1, 1],                        // side out
  [4, 2, 1, 1], [4, 3, 1, 1], [4, 4, 1, 1], [4, 4, 1, 2], [4, 5, 1, 2],
  [4, 5, 0, 1],                        // side out
  [5, 5, 0, 1], [6, 5, 0, 1], [7, 5, 0, 1], [7, 5, 0, 2], [8, 5, 0, 2],
  [8, 5, 1, 1], [8, 5, 1, 2], [8, 6, 1, 2],
  [8, 6, 0, 1],                        // side out
  [9, 6, 0, 1], [10, 6, 0, 1], [11, 6, 0, 1],
];
test("pickleball doubles worked game: side-out scoring, server 1 and 2, 11-6", () => {
  const g = start({ sport: "pb" });
  eq(SP.status(g).turn, 0); eq(SP.status(g).sub, ["Serving, server 2", ""]);    // the game starts 0-0-2
  PB.forEach((w, i) => {
    tap(g, "pt", w);
    const s = SP.status(g), e = PB_AFTER[i];
    eq(s.totals, [e[0], e[1]], "score after rally " + (i + 1));
    if (i < PB.length - 1) {
      eq(s.over, false, "still on after rally " + (i + 1));
      eq(s.turn, e[2], "serving side after rally " + (i + 1));
      eq(s.sub[e[2]], "Serving, server " + e[3], "server number after rally " + (i + 1));
      eq(s.sub[1 - e[2]], "");
    }
  });
  const s = SP.status(g);
  eq(s.totals, [11, 6]); eq(s.over, true); eq(s.winners, [0]);
});
test("pickleball doubles: the pure game gives the same rows and names what each rally did", () => {
  const r = playGame(PB, rules({ sport: "pb" }), 0);
  eq(r.lines.map((l) => [l.pts[0], l.pts[1], l.server, l.num]), PB_AFTER);
  eq(r.lines.slice(0, 6).map((l) => l.what), ["point", "point", "sideout", "point", "second", "sideout"]);
  eq([r.over, r.winner], [true, 0]);
});
test("pickleball singles: the receiver never scores, every lost serve is a side out", () => {
  const g = start({ sport: "pb", doubles: "s" });
  eq(SP.status(g).sub, ["Serving", ""]);
  rallies(g, [B]);                                         // Ann loses her serve
  eq(SP.status(g).totals, [0, 0]); eq(SP.status(g).turn, 1); eq(SP.status(g).sub, ["", "Serving"]);
  rallies(g, [B, B, A]);                                   // Ben 2, then side out
  eq(SP.status(g).totals, [0, 2]); eq(SP.status(g).turn, 0);
  rallies(g, [A, A, A]);
  eq(SP.status(g).totals, [3, 2]);
});
test("pickleball: win by 2 past 11", () => {
  const g = start({ sport: "pb", doubles: "s" });
  rallies(g, [A, A, A, A, A, A, A, A, A, A]);              // 10-0, Ann serving
  rallies(g, [B]);                                         // side out
  rallies(g, [B, B, B, B, B, B, B, B, B, B]);              // 10-10, Ben serving
  eq(SP.status(g).totals, [10, 10]);
  rallies(g, [B]);
  eq(SP.status(g).totals, [10, 11]); eq(SP.status(g).over, false);
  rallies(g, [B]);
  eq(SP.status(g).totals, [10, 12]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [1]);
});

test("volleyball: every rally is a point, the winner serves, 25 with two clear", () => {
  const g = start({ sport: "vb" });
  eq(SP.status(g).turn, 0);
  rallies(g, [B]); eq(SP.status(g).totals, [0, 1]); eq(SP.status(g).turn, 1);   // Ben's side won the rally: point and serve
  rallies(g, [B]); eq(SP.status(g).turn, 1);
  rallies(g, [A]); eq(SP.status(g).totals, [1, 2]); eq(SP.status(g).turn, 0);
  // on to 24-24: Ann needs 23 more, Ben 22 more
  rallies(g, Array(23).fill(A).concat(Array(22).fill(B)));
  eq(SP.status(g).totals, [24, 24]); eq(SP.status(g).over, false);
  rallies(g, [A]); eq(SP.status(g).totals, [25, 24]); eq(SP.status(g).over, false);  // 25 but not two clear
  rallies(g, [A]); eq(SP.status(g).totals, [26, 24]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [0]);
});
test("volleyball: 24-0 is not over, 25-23 is", () => {
  const g = start({ sport: "vb" });
  rallies(g, Array(24).fill(A)); eq(SP.status(g).over, false);
  rallies(g, Array(23).fill(B)); eq(SP.status(g).totals, [24, 23]); eq(SP.status(g).over, false);
  rallies(g, [A]); eq(SP.status(g).totals, [25, 23]); eq(SP.status(g).over, true);
});
test("volleyball deciding set: Play to 15", () => {
  const g = start({ sport: "vb", target: 15 });
  rallies(g, Array(13).fill(B).concat(Array(15).fill(A)));
  eq(SP.status(g).totals, [15, 13]); eq(SP.status(g).over, true); eq(SP.status(g).winners, [0]);
});
test("other: your own target, rally scoring", () => {
  const g = start({ sport: "own", target: 5 });
  rallies(g, [A, B, A, A, B, A]);
  eq(SP.status(g).totals, [4, 2]); eq(SP.status(g).over, false);
  rallies(g, [A]);
  eq(SP.status(g).totals, [5, 2]); eq(SP.status(g).over, true);
});

test("first serve can be switched before the first rally only", () => {
  const g = start({ sport: "pp" });
  eq(SP.status(g).leaders, []);                            // nobody leads at 0-0
  tap(g, "first", 1);
  eq(SP.status(g).turn, 1);
  eq(tap(g, "first", 1), false);
  rallies(g, [A]);
  eq(tap(g, "first", 0), false);
  eq(SP.status(g).turn, 1);                                // Ben's second serve
});
test("next game: games won are kept, the other side serves first, only after a win", () => {
  const g = start({ sport: "pp" });
  eq(tap(g, "next"), false);
  rallies(g, PP);                                          // Ann 13-11
  tap(g, "next");
  eq(g.x.games, [1, 0]); eq(g.x.done, [[13, 11]]);
  eq(SP.status(g).totals, [0, 0]); eq(SP.status(g).over, false); eq(SP.status(g).turn, 1); eq(SP.status(g).round, 1);
  rallies(g, Array(11).fill(B));                           // Ben 11-0
  eq(SP.status(g).winners, [1]);
  const r = def.render(g, H);
  ok(r.body.includes("Games 1–1") && r.body.includes("13–11, 0–11"));
  eq(r.meta, "Ping pong · to 11 · games 1–1");
});
test("taps that mean nothing are refused", () => {
  const g = start();
  eq(tap(g, "pt", 2), false); eq(tap(g, "pt", "x"), false); eq(tap(g, "other", 0), false);
  eq(g.x.log, []);
});
test("render: two big buttons, the serve line, the log newest first, names escaped", () => {
  const g = SP.newGame("rally", ["<Ann>", "Ben"], { sport: "pb" }, 1765800000000);
  let r = def.render(g, H);
  ok(typeof r.body === "string" && typeof r.entry === "string");
  ok(r.entry.includes('data-a="pt" data-v="0"') && r.entry.includes('data-a="pt" data-v="1"'));
  ok(r.entry.includes("Serving, server 2"));
  ok(r.entry.includes("&lt;Ann&gt;") && !r.entry.includes("<Ann>") && !r.body.includes("<Ann>"));
  eq(r.meta, "Pickleball · to 11");
  rallies(g, [A, B, B]);
  r = def.render(g, H);
  ok(r.body.indexOf('<div class="rally-no">3</div>') < r.body.indexOf('<div class="rally-no">1</div>'));
  ok(r.body.includes("Side out, Ben serves") && r.body.includes("Ben point") && r.body.includes("&lt;Ann&gt; point"));
  const done = start({ sport: "own", target: 2 }); rallies(done, [B, B]);
  r = def.render(done, H);
  ok(r.entry.includes("Ben wins 2 to 0") && r.entry.includes('data-a="next"') && !r.entry.includes('data-a="pt"'));
});
test("summary for History: the game's score and winner", () => {
  const g = start({ sport: "pb" });
  rallies(g, PB);
  const s = SP.summarize(g, 1);
  eq(s.totals, [11, 6]); eq(s.winners, [0]);
});
