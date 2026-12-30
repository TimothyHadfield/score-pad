# Score Pad: progress

## START HERE
Read order: this file → CLAUDE.md → direction.md → docs/adding-a-sheet.md → chat.md.
Last updated: 2026-12-15 (rules check of 12 sheets shipped; Gin Rummy and Euchre added).

- Live: https://timothyhadfield.github.io/score-pad/ · Repo: https://github.com/TimothyHadfield/score-pad
- 2026-12-30b (new-user test): (1) **Next on an empty box is its own Undo step** (`move(…, before)` in `js/ui.js`); before, Undo deleted the previous player's score. (2) **Each open pop-up has one history entry** (`addEntry` / `stepBack` / `onPop`), so the phone's Back closes it and the game stays; `go()` waits while an entry is stepped back. (3) Search knows other names: yahtzee, poker, cluedo, settlers (4th item in `OWN_PAGES`). Test: `node tests/ui.browser.mjs` (WebKit + Chrome).
- Version stamp (Settings, bottom): **2026-12-30b**. Before it: 2026-12-30 (the "Score Pad" name at the top left opens the games menu). Before it: `efd5434` = 2026-12-15d (rules check = `09f1b02`).
- **Rules check table: `docs/rules-check.md`** (one row per sheet: source link, what was compared, what changed, what is still unconfirmed). Read it before touching any sheet's scoring.
- Not on the Hub yet (the Hub repo was off limits for this build). Suggested card is at the bottom of this file.

## What it is
Score sheets for games played in person. The phone keeps and adds the score; it never plays the game. One site, a list of sheets, each knowing its game's scoring. Everything stays on the device (`localStorage` key `scorePad:v1`). No accounts, no online play, no computers.

## Built (all live)
- **Shell** (`js/ui.js`, `css/style.css`, `index.html`): searchable list of sheets in groups (Any game, Card games, Board games, Dice, Yard and sports), "In progress" rows to resume, setup (1 to 10 players or teams, names remembered and offered as chips, reorder, each sheet's rule choices), game screen (scoreboard always on top with the leader in green, dealer / whose-turn marker, our own number pad so the iPhone keyboard never opens, quick +/− buttons, undo up to 30 steps, "?" with the rules source, ⋯ menu: finish, rename, move dealer, discard), finish → result → History.
- **History** tab: finished games, filter by game, per player games / wins, and with one game picked also average and best. Plain local history (see Decisions made).
- **Settings**: forget remembered names, export / import the history as a file, version stamp.
- **22 sheets**, one file each in `js/sheets/`, one test file each in `tests/`. Sources and what was compared are in `docs/rules-check.md`; this table is the short status:

| Sheet | Rules read at the source? (2026-12-15) |
|---|---|
| Any game | n/a (you decide) |
| Phase 10, Five Crowns, Scrabble, Rummikub, Rook, Azul, Wingspan | yes: the maker's rulebook (PDF read; Azul and Wingspan as hosted copies of the maker's file) |
| Darts 501, Darts Cricket, Bowling | yes: WDF rules, ADO rules (1995 reprint), USBC rules + bowl.com; bowling and the checkout helper also tested against published worked examples |
| Rally score | volleyball (FIVB) and ping pong (ITTF laws, 2015/16 printing) yes; **pickleball no** (USA Pickleball's site would not load, 5 addresses tried) |
| Mini golf / disc golf | yes: PDGA 808, BMGA 3.3.1 |
| Gin Rummy, Euchre (new) | Bicycle's rules pages, read as the fetch tool's summary with quoted lines |
| Golf (cards), Hand and Foot, Canasta, Nertz, Mexican Train, Farkle, Cornhole | read in the first build (pagat pages, Patch Products PDF, ACL rules); **not re-checked in the rules pass** (not on its list) |

### What the rules check changed (2026-12-15)
- **Rummikub: the overall winner was wrong.** The maker's rule is most rounds won, then the higher score. That is now the default ("Winner": Most rounds / Top score at setup; a "Won N" line under each total). Games saved before keep Top score.
- **Rook: a game level at or past the target was called over with two winners.** It now goes on until one team is ahead.
- **Mini golf: new option "Most strokes"** (No limit / 7). Competition rules stop a hole after six strokes and score 7. Default No limit.
- Help lines added: Phase 10 (level totals replay phase 10), Wingspan (nectar ties), Azul (start marker counts as a floor tile), Rook (to 300, ties).
- Every checked sheet's "?" now names the exact source link and the date read. Long links wrap (`.src { overflow-wrap: anywhere }`).
- `js/core.js`: a rounds sheet may give `leaders(game, totals)` (who is ahead when that is not the best total). One line; documented in `docs/adding-a-sheet.md`.
- No bug found in: Five Crowns, Phase 10, Scrabble, Wingspan, Azul, Darts 501, Cricket, Bowling, Rally.

### New sheets (2026-12-15d)
- **Gin Rummy** (`gin.js`): tap who knocked, type both unmatched counts. Knock, gin (+20), undercut (+10, also when level) worked out; at 100 the bonuses are added (100 game, 20 a hand won, 100 shutout). Nobody tapped = the lower count is taken as the knocker.
- **Euchre** (`euchre.js`): tap who called trump and Alone, type tricks. 1 / 2 / 4, euchred = 2 to the other team, to 5 / 7 / 10 (default 10). A hand scores nothing until the calling team is tapped.
- "Has its own page" gained **Yacht** (yacht-dice). No sheet duplicates it.

## How it was verified (2026-12-15)
- `node tests/run.js`: all 20 test files pass, 193 tests (core 14 + one worked real example per sheet). Every sheet's test was seen failing against a mutated rule first; core.js had 6 mutations, 9 of 14 tests failed, then restored.
- `node tools/ui-sweep.mjs` (headless WebKit, iPhone size 393 x 659, local files): every one of the 20 sheets set up, played, "?" opened, undone, finished into History. No console errors, no sideways overflow, Start button on screen, totals and the whole thumb area on screen in a 4-player game. Extras: 10 players, a name `<b>&'"x` shown as text, reload keeps the game, resume from the list, search "dart" finds both darts sheets.
- Same sweep at laptop width 1440 x 900 for 9 sheets + extras (side rail, entry panel on the right).
- **Live site** (after the push, version 2026-12-15b served): the same sweep against https://timothyhadfield.github.io/score-pad/ for Any game, Phase 10, Canasta, Darts Cricket, Bowling + extras at phone width and Any game, Darts 501 at laptop width: no failures, no console errors. Icons, manifest and sw.js answer 200.
- Screenshots were looked at for every kind of sheet (phone) and the shell (both widths).
- **Rules pass and new sheets (same day):** `node tests/run.js`: all 22 test files pass. New tests seen failing first (rook 1, minigolf 2, rummikub 3 on the old code; gin 3 and euchre 2 on a broken scoring line). Bowling and darts had no bug, so their new published-example tests were proven by mutation (7 and 8 tests failed, then restored). `ui-sweep` on local files at 393 px for rummikub, rook, minigolf, wingspan, darts, rally, gin, euchre and at 1440 px for rummikub, rook, minigolf, gin, euchre: no console errors, no overflow, totals and thumb area on screen, "?" fits. Screenshots looked at: Rummikub setup / game / "?", Mini golf setup (both widths), Gin Rummy and Euchre game screens. Live: `js/store.js` served `2026-12-15c` after the first push and `2026-12-15d` after the second (curl), and the sweep was run against the live site at 393 px for gin, euchre, rummikub, rook, minigolf: no failures, no console errors.

## NOT verified
- **2026-12-30: game-pwa kit 1.5.0** (build 20261230a): the "New version" check no longer fires on a deploy that didn't happen. A newer server date is only a hint now; the live files must really differ (`js/pwa.js`, `sw.js`, `tools/pwa-check.mjs` copied unchanged).
- A real iPhone (only the headless Safari engine). Home-screen install and offline start were not tested (`_pwa`'s pwa-check was not run).
- **Pickleball scoring was not read at the source.** The seven first-build sheets not on the rules-pass list were not re-read.
- Gin Rummy and Euchre sources were read through the fetch tool's summary (quoted lines), not as raw page text. Laptop width was swept on local files only.
- The William Hill checkout table was read the same way; a test checks each of its rows adds up.
- Job 2 sheets not built (out of time): Rummy 500 (Bicycle's page gave 404), Pinochle, Uno, Dutch Blitz, Qwirkle, Sushi Go, Cascadia, Horseshoes, Bocce, Spikeball, Kubb / Mölkky, H-O-R-S-E.
- 5 to 10 players was only looked at for Any game; other sheets with many players may be tight on a phone.
- Import of a history file was not run in a browser (the validation code is untested by node tests too).
- The laptop keyboard shortcuts (digits, Enter, Backspace, arrows, Ctrl+Z) were not exercised by the sweep.

## Decisions made without Tim (each is a default he can change)
- **History = plain local history, not the `_profile` game-log kit.** The kit is one person's profile against computers (levels, Elo, challenge mode); it has no place for several named players at a table, so it does not fit unchanged.
- "Any game" is listed first, then Card games, Board games, Dice, Yard and sports, then "Has its own page".
- "Has its own page" links (links only): 7 Wonders, Carcassonne, Hearts & Spades, Cover Your Assets, Monopoly, Pandemic, Texas Hold'em, Clue, Secret Hitler, Yacht ("dice score sheet", added 12-15), plus Skull King and Catan as bare names with no description (the Hub cards them; nothing about work in progress is said). Ticket to Ride is not listed.
- Uninvited but visible: export / import of the history file (the brief called it a nice extra), quick +/− buttons, keyboard entry on a laptop, toasts at the top of the screen.
- The `_table` kit is not used (no card table on a score sheet); `_pwa` is copied unchanged.
- Sheet defaults: Hand and Foot wild books on (1500); Farkle opening score 500; Mexican Train double blank = 0; Mini golf 18 holes, par 3; Cornhole to 21 with "going over" and "win by 2" as options (official rules have neither); Rally score starts on Pickleball doubles; Darts Cricket has a cut-throat option; Darts 501 keeps that name when 301 / 701 is chosen; Azul uses the spelling "Colors".

## Waiting for Tim
1. Add the Hub card (below)? Default: yes, in a new or existing section of his choice.
2. Any sheet wording he wants changed ("Finished", "Open 50", "To middle", "Pile left", "Throws first", "Score frame", "Next player", "Needs 500").
3. Which missing games to add next. The manager's list, in order, still to build: Rummy 500, Pinochle, Uno, Dutch Blitz, Qwirkle, Sushi Go, Cascadia, Horseshoes, Bocce, Spikeball, Kubb / Mölkky, H-O-R-S-E. **Never: Catan, Ticket to Ride, Skull King sheets (Tim, 2026-12-15), or a Yacht sheet (it has its own site).**
4. Rummikub now names the winner by most rounds won (the maker's rule), with Top score as a setup choice. Keep that default, or make Top score the default?
5. Mini golf "Most strokes": default is No limit. Make 7 the default?
6. Gin Rummy uses Bicycle's numbers (gin 20, undercut 10, 20 a hand). Add a 25 / 25 choice?
7. Darts 501 helper shows a bull finish at 101, 104, 107 and 110 where the printed table uses three darts. Both are legal. Keep?
8. New wording he can change: "Winner", "Most rounds", "Top score", "Won 2", "Most strokes", "No limit", "Knocked", "Unmatched", "Called trump", "Alone".

## Traps
- Never edit a file the page loads while `ui-sweep` is running: a half-written script makes every later sheet fail with "Can't find variable: Store".
- `phone-view.mjs --do fill:SEL=TEXT` splits at the first `=`, so use selectors without `=` (`.nrow:nth-child(1) input`).
- After a reload, wait for a drawn screen (`.view.active .page`), not for `#tabs` (static HTML).
- `sw.js` and `js/pwa.js` are kit copies: re-copy, never edit. Bump the three version places on every JS / CSS change (CLAUDE.md).
- A sheet with more than about four fields per player gets a sideways-scrolling chip row on a phone (Hand and Foot, Canasta). It works (Next walks through them, the active chip is kept in view) but it is the tightest screen.

- The fetch tool cannot read PDFs. Download with `curl.exe` into its own empty scratch folder and run `pdftotext -layout` (in Git's `mingw64\bin`), then search the text. setgame.com has an expired certificate (`curl.exe -k`).
- PowerShell 5.1 breaks a `git commit -m` here-string that contains double quotes: write the message to a scratch file and use `git commit -F`.
- A sheet that is never "over" (Rummikub) must give `leaders`, or History records the best total as the winner.

## Rejected
- Sheets for Catan, Ticket to Ride and Skull King (Tim, 2026-12-15). A sheet that duplicates the Yacht site.

## Suggested Hub card
- Title: **Score Pad** (icon idea: 📝)
- Text, in the existing card style: "Score sheets for the real table: Phase 10, Five Crowns, Rook, Canasta, Farkle, Scrabble, darts, bowling, cornhole and more, or a blank sheet for any game. Your phone keeps and adds the score."
- Section: none fits exactly (it spans cards, board, dice and yard games). Plainest choice: first card under **Card games**, since 7 of the 19 game sheets are card games; or a new section "Score keeping".
