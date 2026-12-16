# MTG Bracket Checker

Paste a Commander (EDH) decklist and see which [Commander Bracket](https://magic.wizards.com/en/formats/commander#brackets) it belongs in. The rules follow the [December 14, 2026 brackets update](https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026).

It's a static site: plain HTML, CSS and JavaScript, with no build step. It uses three free services:

- **[Scryfall](https://scryfall.com/docs/api)** checks every card name and supplies mana values, card images (hover any card name to see it), bans and Scryfall's own Game Changer flag.
- **[Commander Spellbook](https://commanderspellbook.com)** finds every known combo in the deck, plus combos one card away. This needs a small proxy (see below).
- **[EDHREC](https://edhrec.com)** suggests popular cards for your commander at the bracket you're aiming for, and supplies the salt scores (saved in the repo, so checking a deck doesn't call EDHREC for them).

The decklist is sent to Scryfall and, if the proxy is set up, to Commander Spellbook. Only the commander's name goes to EDHREC. If a service can't be reached, the checker falls back to its built-in lists.

## What it checks

| Signal | Rule it applies |
|---|---|
| Game Changers (all 59, with categories) | 0 → Bracket 1–2 · up to 3, no fast mana → 3 · up to 6, at most 3 fast mana → 4 · more → 5 |
| Two-card combos (Commander Spellbook, plus about 70 built in) | Not allowed below Bracket 4 |
| Extra-turn cards | More than one → Bracket 4 |
| Mass land denial | Bracket 5 only |
| Tutors, fast mana, ramp | Used only for the speed estimate and notes under "Worth mentioning". They never change the bracket. |

It also shows:

- **Tune for a bracket.** Pick a target bracket to see what you'd have to cut to reach it, and EDHREC's popular cards for your commander that still fit its limits alongside your list.
- **Salt.** Adds up EDHREC's salt score (0 to 4, from its community survey) for every card in the deck, rates the total from Mild to Extra salty, and lists the High Salt Cards (scores of 1 or more). The levels come from EDHREC's average decks for 18 popular commanders: casual and upgraded decks mostly score 20 to 45, cEDH decks 55 to 95.
- **Warnings.** Misspelled names, banned cards and the card count. Game Changers that Scryfall flags but the built-in list doesn't have yet are listed too, labeled "per Scryfall" (the four cards removed on December 14, 2026 are never counted).
- **A rough speed estimate.** The checker's guess at the turn the deck can threaten a win, shown against each bracket's expected game length (about 9, 8, 7 and 5 turns). It's a heuristic, so it never changes the bracket.
- **Combo odds.** From 2,000 simulated shuffles, the chance that both pieces of a known combo are in hand by turns 3, 4, 5, 6 and 8, counting only tutors that can find any card. Mana is not modeled.
- **Share.** "Copy share link" puts the whole list in the link after `#`, compressed, so nothing is stored on a server. "Copy summary for your table" copies a short text for a group chat.
- **Refine with AI.** Fill in the blanks (target bracket, main goal, budget, how many swaps, cards to keep) and the checker writes a detailed prompt with your list and its findings. One button copies it and opens Gemini; the other just copies it for any AI chat. The site itself sends nothing to an AI.
- **Links.** Your commander's EDHREC page and EDHREC combo page, under the suggestions.

Accepted list formats: text exports from Moxfield, Archidekt, EDHREC and ManaBox (`1 Sol Ring`, `1x Sol Ring (CMM) 410 *F*`, `Commander` / `Deck` headers, card-type headings like `Creatures (24)`, `[Commander]` tags, Archidekt Maybeboard and Sideboard categories), and ManaBox or Moxfield CSV.

## Run it locally

Open `index.html` in a browser. Or serve the folder:

```powershell
npm start
```

## Commander Spellbook proxy

Commander Spellbook's API doesn't allow calls from other websites, so the full combo check goes through a tiny Cloudflare Worker in [`worker/`](worker/). It runs on Cloudflare's free plan. This repo's proxy is deployed at `https://mtg-bracket-checker-proxy.mtg-bracket-checker-proxy.workers.dev` and only answers requests from `https://toastydoc.github.io` and `http://localhost:8765`. If you fork the project, follow [worker/README.md](worker/README.md) to deploy your own and put its address in `js/config.js`. Without a proxy, the checker uses its built-in combo list.

To try it on your own computer, run `npm run proxy` (see the worker README).

## Tests

```powershell
npm test
```

The tests cover parsing, every bracket limit, the combo simulation, the service parsers (with fake responses, so no network) and the proxy. They need Node 18 or later and nothing else.

## Project layout

```
index.html          page
css/style.css       styles
js/data.js          bracket rules, Game Changers, combos, card lists
js/config.js        site settings (Spellbook proxy address)
js/engine.js        parsing, bracket rules, speed estimate, combo simulation, cuts and suggestion filter (no DOM)
js/services.js      Scryfall, Commander Spellbook and EDHREC calls
js/prompt.js        Builds the "Refine with AI" prompt
js/share.js         Share links (list packed into the URL) and the table summary
js/salt.js          EDHREC salt scores (generated)
scripts/update-salt.js  Rebuilds js/salt.js from EDHREC
js/app.js           page wiring
tests/              node:test tests
worker/             Commander Spellbook proxy (Cloudflare Worker)
.github/workflows/  CI: run the tests, then deploy to GitHub Pages
```

## Updating for a new bracket announcement

Edit the `GC` list (Game Changers and their categories), `BR` (bracket text) and the other card lists in `js/data.js`. Then update the counts in `tests/engine.test.js` and run `npm test`.

## Updating salt scores

EDHREC's salt survey changes about once a year. To refresh the saved scores, run `node scripts/update-salt.js` (it reads EDHREC's salt pages slowly, about 2 minutes) and commit `js/salt.js`.

## Deploying to GitHub Pages

GitHub Pages is free for public repositories. While the repository is private, CI only runs the tests. To publish the site, make the repository public, then in **Settings → Pages** set **Source** to **GitHub Actions**. After that, every push to `main` runs the tests and publishes the site. The deploy step swaps `?v=dev` on the script and style links for the commit id, so browsers load matching files after each update.

## Limits

- Without the Spellbook proxy, the checker only finds combos on its built-in list.
- Tutors, fast mana, ramp, extra turns and mass land denial come from built-in lists, so a card missing from them isn't counted.
- EDHREC's data is not an official API and may change. EDHREC still names its bracket pages after the old brackets (exhibition, core, upgraded, optimized, cEDH), so suggestions use the closest match.
- The AI prompt asks for real, legal cards within the bracket, but AI chats still get cards and rules wrong. Paste the list it returns back into the checker to verify it.
- Salt scores are a snapshot of EDHREC's survey; cards scoring under 0.2 and basic lands are left out. A list shorter than 100 cards scores lower than the full deck would.
- The speed estimate is a heuristic based on known fast mana, ramp, tutors and combos. It does not play out games.
- Share links hold the whole list, so a very long list makes a long link.
- When Scryfall can't be reached, the banned-card warning uses a built-in list that may lag behind the official one.

## License

MIT. See [LICENSE](LICENSE).

MTG Bracket Checker is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
