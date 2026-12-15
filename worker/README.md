# Commander Spellbook proxy

Commander Spellbook finds every known combo in a deck, but its API doesn't let other websites call it from a browser. This small Cloudflare Worker passes requests through and adds the headers browsers need. Cloudflare's free plan covers it: 100,000 requests a day.

## Deploy

You need a free Cloudflare account.

```powershell
cd worker
npx wrangler login
npx wrangler deploy
```

Wrangler prints the worker's address, for example `https://mtg-bracket-checker-proxy.yourname.workers.dev`.

1. Put that address in `js/config.js` as `spellbookProxy`, then commit and push.
2. In `wrangler.toml`, set `ALLOWED_ORIGINS` to your site's origin, for example `https://yourname.github.io`, and run `npx wrangler deploy` again. That stops other sites from using your proxy.

## Run it on your own computer

```powershell
npm run proxy
```

It listens on `http://localhost:8787`. To point your browser's copy of the site at it without editing `config.js`, run this in the browser console on the site:

```js
localStorage.setItem('mtgbc-proxy', 'http://localhost:8787')
```

## What it forwards

Only `POST /find-my-combos` and `POST /estimate-bracket`, with JSON bodies up to 64 KB. Everything else gets a 404.
