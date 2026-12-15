# MTG Bracket Checker

Paste a Commander (EDH) decklist and see which [Commander Bracket](https://magic.wizards.com/en/formats/commander#brackets) it belongs in. The rules follow the [December 14, 2026 brackets update](https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026).

It's a static site: plain HTML, CSS and JavaScript. There's no build step and no server, and decklists stay in your browser.

## What it checks

| Signal | Rule it applies |
|---|---|
| Game Changers (all 59, with categories) | 0 → Bracket 1–2 · up to 3, no fast mana → 3 · up to 6, at most 3 fast mana → 4 · more → 5 |
| Two-card combos (about 70 well-known ones) | Not allowed below Bracket 4 |
| Extra-turn cards | More than one → Bracket 4 |
| Mass land denial | Bracket 5 only |
| Tutors, fast mana, ramp | Used for the speed estimate and warnings that a deck plays above its bracket |

It also shows:

- **A rough speed estimate.** The turn the deck can threaten a win, shown against each bracket's expected game length (about 9, 8, 7 and 5 turns).
- **Combo odds.** From 5,000 simulated shuffles, the chance that a known combo is in hand by turns 3, 4, 5, 6 and 8. Each tutor counts as one missing piece. Mana is not modeled.
- **Links.** Your commander's EDHREC page and EDHREC combo page, Commander Spellbook's "Find my combos", and Scryfall's Game Changers search.
- **Copy for ManaBox.** ManaBox has no web link that opens a deck, so this button copies a plain list. In ManaBox, open Decks, create a deck and choose Import to paste it.

Accepted list formats: text exports from Moxfield, Archidekt, EDHREC and ManaBox (`1 Sol Ring`, `1x Sol Ring (CMM) 410 *F*`, `Commander` / `Deck` headers, `[Commander]` tags), and ManaBox CSV.

## Run it locally

Open `index.html` in a browser. Or serve the folder:

```powershell
npm start
```

## Tests

```powershell
npm test
```

The tests cover parsing, every bracket limit, and the combo simulation. They need Node 18 or later and nothing else.

## Project layout

```
index.html          page
css/style.css       styles
js/data.js          bracket rules, Game Changers, combos, card lists
js/engine.js        parsing, bracket rules, speed estimate, combo simulation (no DOM)
js/app.js           page wiring
tests/              node:test tests for engine.js
.github/workflows/  CI: run the tests, then deploy to GitHub Pages
```

## Updating for a new bracket announcement

Edit the `GC` list (Game Changers and their categories), `BR` (bracket text) and the other card lists in `js/data.js`. Then update the counts in `tests/engine.test.js` and run `npm test`.

## Deploying to GitHub Pages

In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. Every push to `main` runs the tests and then publishes the site.

## Limits

- The checker only knows cards on its built-in lists. A combo not on the list won't be found, so use the Commander Spellbook link for a complete check.
- The speed estimate is a heuristic based on known fast mana, ramp, tutors and combos. It does not play out games.
- The banned-card warning uses a built-in list and may lag behind the official one.

## License

MIT. See [LICENSE](LICENSE).

MTG Bracket Checker is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
