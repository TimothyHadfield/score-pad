# Score Pad: progress

## START HERE
Read order: this file → CLAUDE.md → direction.md → docs/adding-a-sheet.md → chat.md.
Last updated: 2026-12-15 (first build shipped).

- Live: https://timothyhadfield.github.io/score-pad/ · Repo: https://github.com/TimothyHadfield/score-pad
- Version stamp (Settings, bottom): **2026-12-15b**. Site code = commit `e8bf16e`; later commits are handoff files only.
- Not on the Hub yet (the Hub repo was off limits for this build). Suggested card is at the bottom of this file.

## What it is
Score sheets for games played in person. The phone keeps and adds the score; it never plays the game. One site, a list of sheets, each knowing its game's scoring. Everything stays on the device (`localStorage` key `scorePad:v1`). No accounts, no online play, no computers.

## Built (all live)
- **Shell** (`js/ui.js`, `css/style.css`, `index.html`): searchable list of sheets in groups (Any game, Card games, Board games, Dice, Yard and sports), "In progress" rows to resume, setup (1 to 10 players or teams, names remembered and offered as chips, reorder, each sheet's rule choices), game screen (scoreboard always on top with the leader in green, dealer / whose-turn marker, our own number pad so the iPhone keyboard never opens, quick +/− buttons, undo up to 30 steps, "?" with the rules source, ⋯ menu: finish, rename, move dealer, discard), finish → result → History.
- **History** tab: finished games, filter by game, per player games / wins, and with one game picked also average and best. Plain local history (see Decisions made).
- **Settings**: forget remembered names, export / import the history as a file, version stamp.
- **20 sheets**, one file each in `js/sheets/`, one test file each in `tests/`:

| Sheet | Rules source (also in the sheet's "?") | Checked online this build? |
|---|---|---|
| Any game | none (you decide) | n/a |
| Phase 10 | Mattel instruction sheet (card values), Wikipedia (ending, ties) | yes, by search |
| Five Crowns | PlayMonster / Set Enterprises rules, Wikipedia | search summaries only |
| Golf (cards) | pagat.com/draw/golf.html | yes, page read |
| Rook | pagat.com/kt5/rook.html + Hasbro (failed bid) | pagat read, Hasbro by search |
| Hand and Foot | pagat.com/rummy/handfoot.html | yes, page read |
| Canasta | pagat.com/rummy/canasta.html | yes, page read |
| Nertz | pagat.com/patience/nerts.html | yes, page read |
| Farkle | Patch Products rules PDF (2007) | yes, PDF read in full |
| Scrabble | Hasbro rules (end-of-game scoring) | tile deduction by search; going-out bonus and tie rule from secondary pages |
| Rummikub | rummikub.com / Pressman | joker 30 and winner's sum by search; "pool runs out" from memory |
| Mexican Train | pagat.com/domino/train.html | yes, page read (10 / 16 rounds for double-9 / 15 sets not on that page) |
| Wingspan | Stonemaier rulebook (2019), Oceania (2020) | six categories and food tiebreak by search; nectar 5/2 from memory |
| Azul | Plan B Games rulebook (2017) | secondary pages by search |
| Cornhole | American Cornhole League rules, section 4 | yes, page read |
| Darts 501 | standard x01 rules (dartcounter.net manual) | one search summary; no governing-body text |
| Darts Cricket | American Darts Organization wording (darting.com), Wikipedia | search only |
| Bowling | USBC ten-pin scoring | search summary only |
| Rally score | USA Pickleball, ITTF, FIVB | pickleball and ping pong by search; **volleyball not checked** |
| Mini golf / disc golf | stroke play (PDGA rules; the usual mini golf card) | **not checked online** |

## How it was verified (2026-12-15)
- `node tests/run.js`: all 20 test files pass, 193 tests (core 14 + one worked real example per sheet). Every sheet's test was seen failing against a mutated rule first; core.js had 6 mutations, 9 of 14 tests failed, then restored.
- `node tools/ui-sweep.mjs` (headless WebKit, iPhone size 393 x 659, local files): every one of the 20 sheets set up, played, "?" opened, undone, finished into History. No console errors, no sideways overflow, Start button on screen, totals and the whole thumb area on screen in a 4-player game. Extras: 10 players, a name `<b>&'"x` shown as text, reload keeps the game, resume from the list, search "dart" finds both darts sheets.
- Same sweep at laptop width 1440 x 900 for 9 sheets + extras (side rail, entry panel on the right).
- **Live site** (after the push, version 2026-12-15b served): the same sweep against https://timothyhadfield.github.io/score-pad/ for Any game, Phase 10, Canasta, Darts Cricket, Bowling + extras at phone width and Any game, Darts 501 at laptop width: no failures, no console errors. Icons, manifest and sw.js answer 200.
- Screenshots were looked at for every kind of sheet (phone) and the shell (both widths).

## NOT verified
- A real iPhone (only the headless Safari engine). Home-screen install and offline start were not tested (`_pwa`'s pwa-check was not run).
- Rules sources marked above as search-only or from memory; mini golf and volleyball not checked online at all.
- 5 to 10 players was only looked at for Any game; other sheets with many players may be tight on a phone.
- Import of a history file was not run in a browser (the validation code is untested by node tests too).
- The laptop keyboard shortcuts (digits, Enter, Backspace, arrows, Ctrl+Z) were not exercised by the sweep.

## Decisions made without Tim (each is a default he can change)
- **History = plain local history, not the `_profile` game-log kit.** The kit is one person's profile against computers (levels, Elo, challenge mode); it has no place for several named players at a table, so it does not fit unchanged.
- "Any game" is listed first, then Card games, Board games, Dice, Yard and sports, then "Has its own page".
- "Has its own page" links (links only): 7 Wonders, Carcassonne, Hearts & Spades, Cover Your Assets, Monopoly, Pandemic, Texas Hold'em, Clue, Secret Hitler, plus Skull King and Catan as bare names with no description (the Hub cards them; nothing about work in progress is said). Ticket to Ride is not listed.
- Uninvited but visible: export / import of the history file (the brief called it a nice extra), quick +/− buttons, keyboard entry on a laptop, toasts at the top of the screen.
- The `_table` kit is not used (no card table on a score sheet); `_pwa` is copied unchanged.
- Sheet defaults: Hand and Foot wild books on (1500); Farkle opening score 500; Mexican Train double blank = 0; Mini golf 18 holes, par 3; Cornhole to 21 with "going over" and "win by 2" as options (official rules have neither); Rally score starts on Pickleball doubles; Darts Cricket has a cut-throat option; Darts 501 keeps that name when 301 / 701 is chosen; Azul uses the spelling "Colors".

## Waiting for Tim
1. Add the Hub card (below)? Default: yes, in a new or existing section of his choice.
2. Any sheet wording he wants changed ("Finished", "Open 50", "To middle", "Pile left", "Throws first", "Score frame", "Next player", "Needs 500").
3. Which missing games to add next (not built: Skip-Bo, Uno, Yahtzee, Qwirkle, Sequence, Spades / Hearts live on their own site).

## Traps
- Never edit a file the page loads while `ui-sweep` is running: a half-written script makes every later sheet fail with "Can't find variable: Store".
- `phone-view.mjs --do fill:SEL=TEXT` splits at the first `=`, so use selectors without `=` (`.nrow:nth-child(1) input`).
- After a reload, wait for a drawn screen (`.view.active .page`), not for `#tabs` (static HTML).
- `sw.js` and `js/pwa.js` are kit copies: re-copy, never edit. Bump the three version places on every JS / CSS change (CLAUDE.md).
- A sheet with more than about four fields per player gets a sideways-scrolling chip row on a phone (Hand and Foot, Canasta). It works (Next walks through them, the active chip is kept in view) but it is the tightest screen.

## Rejected
Nothing yet.

## Suggested Hub card
- Title: **Score Pad** (icon idea: 📝)
- Text, in the existing card style: "Score sheets for the real table: Phase 10, Five Crowns, Rook, Canasta, Farkle, Scrabble, darts, bowling, cornhole and more, or a blank sheet for any game. Your phone keeps and adds the score."
- Section: none fits exactly (it spans cards, board, dice and yard games). Plainest choice: first card under **Card games**, since 7 of the 19 game sheets are card games; or a new section "Score keeping".
