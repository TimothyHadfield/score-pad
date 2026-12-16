/* bowling.js — ten-pin bowling: pins per roll, strikes and spares, the tenth frame's extra rolls.
 * Rules (standard ten-pin scoring as the USBC keeps it, bowl.com "Keeping score"):
 *   a strike is 10 plus the next two rolls, a spare is 10 plus the next roll, an open frame is its pins;
 *   only the tenth frame gets extra rolls (two after a strike, one after a spare) and they count once, as pins.
 * A bowler's rolls are one flat list in game.x.rolls[p]; everything else is worked out from it. */
(function (root) {
  "use strict";
  const SP = root.ScorePad;

  // ------------------------------------------------------------ pure rules
  /** The flat roll list cut into frames: [{ r: [pins...], start: index of its first roll, done }]. */
  function frames(rolls) {
    const out = [];
    let i = 0;
    for (let f = 0; f < 10 && i < rolls.length; f++) {
      if (f < 9) {
        if (rolls[i] === 10) { out.push({ r: [10], start: i, done: true }); i += 1; }
        else { const r = rolls.slice(i, i + 2); out.push({ r, start: i, done: r.length === 2 }); i += 2; }
      } else {
        let r = rolls.slice(i, i + 3);
        const open = r.length >= 2 && r[0] + r[1] < 10;       // no strike or spare: no third roll
        if (open) r = r.slice(0, 2);
        out.push({ r, start: i, done: open || r.length === 3 });
        i += r.length;
      }
    }
    return out;
  }
  function framesDone(rolls) { return frames(rolls).filter((f) => f.done).length; }
  function finished(rolls) { return framesDone(rolls) === 10; }

  /** The running score after each of the ten frames; null where it cannot be known yet. */
  function frameScores(rolls) {
    const fr = frames(rolls), out = [null, null, null, null, null, null, null, null, null, null];
    let run = 0;
    for (let f = 0; f < 10; f++) {
      const x = fr[f];
      if (!x || !x.done) break;
      let s;
      if (f === 9) s = SP.sum(x.r);
      else if (x.r[0] === 10) { if (rolls.length < x.start + 3) break; s = 10 + rolls[x.start + 1] + rolls[x.start + 2]; }
      else if (x.r[0] + x.r[1] === 10) { if (rolls.length < x.start + 3) break; s = 10 + rolls[x.start + 2]; }
      else s = x.r[0] + x.r[1];
      run += s;
      out[f] = run;
    }
    return out;
  }
  /** The last running score that is known (what the frame boxes show). */
  function total(rolls) { let t = 0; for (const v of frameScores(rolls)) if (v !== null) t = v; return t; }

  /** Every pin and every bonus rolled so far, counting unfinished strikes and spares for what they have. Used only to say who is ahead. */
  function soFar(rolls) {
    let t = 0;
    frames(rolls).forEach((x, f) => {
      t += SP.sum(x.r);
      if (f === 9) return;
      if (x.r[0] === 10) t += SP.n(rolls[x.start + 1]) + SP.n(rolls[x.start + 2]);
      else if (x.r.length === 2 && x.r[0] + x.r[1] === 10) t += SP.n(rolls[x.start + 2]);
    });
    return t;
  }

  /** Pins standing for the next roll (0 when the game is finished). */
  function standing(rolls) {
    const fr = frames(rolls), last = fr[fr.length - 1];
    if (fr.length === 10 && last.done) return 0;
    if (!last || last.done) return 10;                         // a fresh frame
    const r = last.r;
    if (fr.length < 10) return 10 - r[0];
    if (r.length === 1) return r[0] === 10 ? 10 : 10 - r[0];   // tenth, second roll
    if (r[0] === 10) return r[1] === 10 ? 10 : 10 - r[1];      // tenth, third roll after a strike
    return 10;                                                 // tenth, third roll after a spare
  }

  /** What each frame box shows: X strike, / spare, - miss. Ten arrays of 2 marks (3 for the tenth). */
  function marks(rolls) {
    const fr = frames(rolls), out = [];
    const d = (v) => (v === undefined ? "" : v === 0 ? "-" : String(v));
    for (let f = 0; f < 10; f++) {
      const r = fr[f] ? fr[f].r : [];
      if (f < 9) {
        if (r[0] === 10) out.push(["", "X"]);
        else out.push([d(r[0]), r[1] !== undefined && r[0] + r[1] === 10 ? "/" : d(r[1])]);
      } else {
        const m = ["", "", ""];
        if (r[0] !== undefined) m[0] = r[0] === 10 ? "X" : d(r[0]);
        if (r[1] !== undefined) m[1] = r[0] === 10 ? (r[1] === 10 ? "X" : d(r[1])) : (r[0] + r[1] === 10 ? "/" : d(r[1]));
        if (r[2] !== undefined) {
          if (r[0] === 10 && r[1] !== 10) m[2] = r[1] + r[2] === 10 ? "/" : d(r[2]);
          else m[2] = r[2] === 10 ? "X" : d(r[2]);
        }
        out.push(m);
      }
    }
    return out;
  }

  /** Who bowls next: { p, f (frame 0-9), ball (1-3) }, frame by frame down the list of bowlers; null when all are done. */
  function upNext(all) {
    for (let f = 0; f < 10; f++) {
      for (let p = 0; p < all.length; p++) {
        if (framesDone(all[p]) <= f) {
          const fr = frames(all[p]);
          return { p, f, ball: fr[f] ? fr[f].r.length + 1 : 1 };
        }
      }
    }
    return null;
  }

  // ------------------------------------------------------------ the sheet
  function state(game) {
    const x = game.x || (game.x = {});
    if (!Array.isArray(x.rolls)) x.rolls = [];
    while (x.rolls.length < game.names.length) x.rolls.push([]);
    return x;
  }

  const css = [
    ".bowling-head,.bowling-frames{display:grid;grid-template-columns:repeat(9,minmax(0,1fr)) minmax(0,1.5fr)}",
    ".bowling-head{font-size:.7rem;color:var(--muted);text-align:center;margin-bottom:2px}",
    ".bowling-player{margin-bottom:10px}",
    ".bowling-name{font-size:.85rem;font-weight:600;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bowling-up .bowling-name{color:var(--accent)}",
    ".bowling-frames{border:1px solid var(--line);border-radius:6px;overflow:hidden;background:var(--card)}",
    ".bowling-up .bowling-frames{border-color:var(--accent)}",
    ".bowling-f{min-width:0;border-left:1px solid var(--line);text-align:center;font-variant-numeric:tabular-nums}",
    ".bowling-f:first-child{border-left:0}",
    ".bowling-cur{background:var(--card-hover)}",
    ".bowling-m{display:flex;height:1.25rem;line-height:1.25rem;font-size:.78rem;border-bottom:1px solid var(--line)}",
    ".bowling-m span{flex:1;min-width:0}",
    ".bowling-m span+span{border-left:1px solid var(--line)}",
    ".bowling-s{height:1.6rem;line-height:1.6rem;font-size:.82rem;font-weight:700}",
    ".bowling-who{margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bowling-pad{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}",
    ".bowling-pad .btn{min-height:48px;padding:0;font-size:1.15rem;font-weight:600}",
    ".bowling-done{padding:12px;text-align:center;font-weight:600}",
  ].join("");

  SP.add({
    id: "bowling", name: "Bowling", group: "yard", order: 30, kind: "custom",
    players: [1, 6], side: "Player", blurb: "Ten frames, strikes and spares",
    options: [],
    help: [
      "Tap the pins knocked down on each roll. Only the numbers still possible can be tapped.",
      "X is a strike: 10 plus the next two rolls. / is a spare: 10 plus the next roll. - is a miss.",
      "A frame's running score shows once the rolls it needs have been bowled.",
      "The tenth frame gives two more rolls after a strike and one more after a spare.",
      "Green is whoever is ahead counting every roll so far, so a string of strikes still leads before its score shows.",
    ],
    source: "United States Bowling Congress Playing Rules, rules 2a and 3a to 3f (with the rule book's sample scoresheet, 180), read as the copy at bookofthrees.com/media/Rules_USBC.pdf; and bowl.com/keeping-score (its example game, 150). Read 2026-12-15.",
    css,

    init(game) { game.x = { rolls: game.names.map(() => []) }; },

    status(game) {
      const x = state(game);
      const totals = x.rolls.map(total);
      const up = upNext(x.rolls);
      const started = x.rolls.some((r) => r.length > 0);
      const over = !up;
      const leaders = !started ? [] : over ? SP.best(totals, false) : SP.best(x.rolls.map(soFar), false);
      const sub = game.names.map((_, p) => (up && up.p === p ? "Frame " + (up.f + 1) + ", ball " + up.ball : ""));
      return { totals, over, leaders, winners: over ? SP.best(totals, false) : [], turn: up ? up.p : -1, sub,
        low: false, round: up ? up.f : 9, started, note: "" };
    },

    render(game, h) {
      const esc = (h && h.esc) || SP.esc;
      const x = state(game), up = upNext(x.rolls);
      const nm = game.names.map((s) => esc(s));

      // ---- body: one row of ten frame boxes per bowler
      let body = '<div class="bowling-head">';
      for (let f = 1; f <= 10; f++) body += "<span>" + f + "</span>";
      body += "</div>";
      x.rolls.forEach((rolls, p) => {
        const mk = marks(rolls), sc = frameScores(rolls);
        body += '<div class="bowling-player' + (up && up.p === p ? " bowling-up" : "") + '"><div class="bowling-name">' + nm[p] + '</div><div class="bowling-frames">';
        for (let f = 0; f < 10; f++) {
          body += '<div class="bowling-f' + (up && up.p === p && up.f === f ? " bowling-cur" : "") + '"><div class="bowling-m">' +
            mk[f].map((m) => "<span>" + (m || "&nbsp;") + "</span>").join("") + '</div><div class="bowling-s">' + (sc[f] === null ? "&nbsp;" : sc[f]) + "</div></div>";
        }
        body += "</div></div>";
      });

      // ---- entry: pins on this roll, 0 to whatever is still standing
      let entry;
      if (!up) {
        const totals = x.rolls.map(total), win = SP.best(totals, false);
        entry = '<div class="sec bowling-done">' + (game.names.length === 1 ? "Final score " + totals[0]
          : win.length > 1 ? win.map((p) => nm[p]).join(" and ") + " tie on " + totals[win[0]]
          : nm[win[0]] + " wins with " + totals[win[0]]) + "</div>";
      } else {
        const left = standing(x.rolls[up.p]);
        entry = '<div class="bowling-who"><b>' + nm[up.p] + '</b> <span class="muted">Frame ' + (up.f + 1) + " · ball " + up.ball + " · " + left + ' standing</span></div><div class="bowling-pad">';
        for (let v = 0; v <= 10; v++) entry += '<button class="btn" data-a="roll" data-v="' + v + '"' + (v > left ? " disabled" : "") + ">" + v + "</button>";
        entry += "</div>";
      }
      return { body, entry, meta: up ? "Frame " + (up.f + 1) + " of 10" : "Game over" };
    },

    act(game, a, v) {
      if (a !== "roll") return false;
      const x = state(game), up = upNext(x.rolls);
      if (!up) return false;
      const pins = Number(v);
      if (!Number.isInteger(pins) || pins < 0 || pins > standing(x.rolls[up.p])) return false;
      x.rolls[up.p].push(pins);
    },
  });

  if (typeof module === "object" && module.exports) module.exports = { frames, framesDone, finished, frameScores, total, soFar, standing, marks, upNext };
})(typeof self !== "undefined" ? self : globalThis);
