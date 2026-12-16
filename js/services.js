/*
 * Calls to free card-data services. Each takes an optional fetch function so the
 * tests can stand in for the network.
 *  - Scryfall: card data, Game Changer flag, legality, images. https://scryfall.com/docs/api
 *  - Commander Spellbook: combos in a deck (through the proxy in worker/). https://commanderspellbook.com
 *  - EDHREC: popular cards for a commander, per bracket. Unofficial JSON, may change.
 */
(function (root) {
const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.BracketEngine;
const front = n => String(n).split(/\s*\/{1,2}\s*/)[0].trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Give up on a slow service instead of leaving the page waiting forever.
const timeout = ms => (typeof AbortSignal != 'undefined' && AbortSignal.timeout) ? { signal: AbortSignal.timeout(ms) } : {};

/** Look up names on Scryfall (75 per request, 100 ms apart as Scryfall asks). */
async function scryfallLookup(names, { fetchFn = fetch, wait = sleep } = {}) {
  const uniq = [...new Map(names.map(n => [E.norm(n), front(n)])).values()];
  const info = new Map(), notFound = [];
  for (let i = 0; i < uniq.length; i += 75) {
    if (i) await wait(100);
    const res = await fetchFn('https://api.scryfall.com/cards/collection', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, ...timeout(10000),
      body: JSON.stringify({ identifiers: uniq.slice(i, i + 75).map(name => ({ name })) }),
    });
    if (!res.ok) throw new Error('Scryfall answered ' + res.status);
    const j = await res.json();
    for (const c of j.data || []) {
      const face = (c.card_faces || [])[0] || {};
      info.set(E.norm(c.name), {
        name: c.name, cmc: c.cmc ?? face.cmc ?? 0, type: c.type_line || face.type_line || '',
        gc: !!c.game_changer, banned: c.legalities?.commander === 'banned',
        img: (c.image_uris || face.image_uris || {}).small || '', big: (c.image_uris || face.image_uris || {}).normal || '', uri: c.scryfall_uri || '',
      });
    }
    for (const nf of j.not_found || []) notFound.push(nf.name);
  }
  return { info, notFound };
}

/** Turn a Commander Spellbook find-my-combos response into plain combos. */
function parseSpellbook(json) {
  const r = (json && json.results) || {};
  const conv = c => ({
    id: c.id,
    cards: (c.uses || []).map(u => u.card && u.card.name).filter(Boolean),
    requires: (c.requires || []).map(x => x.template && x.template.name).filter(Boolean),
    produces: (c.produces || []).map(x => x.feature && x.feature.name).filter(Boolean),
    popularity: c.popularity || 0,
  });
  return {
    included: (r.included || []).map(conv),
    almost: (r.almostIncluded || []).map(conv).sort((a, b) => b.popularity - a.popularity),
  };
}

/** Ask Commander Spellbook (through the proxy) for every combo in the deck. */
async function spellbookCombos(result, proxyUrl, { fetchFn = fetch } = {}) {
  const cm = new Set(result.commanders.map(E.norm));
  const body = {
    commanders: result.commanders.map(card => ({ card })),
    main: result.all.filter(c => !cm.has(E.norm(c.name))).map(c => ({ card: front(c.name), quantity: c.q })),
  };
  const res = await fetchFn(proxyUrl.replace(/\/+$/, '') + '/find-my-combos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...timeout(12000),
  });
  if (!res.ok) throw new Error('Commander Spellbook answered ' + res.status);
  return parseSpellbook(await res.json());
}

/** EDHREC still names its bracket pages after the old brackets. */
const EDHREC_THEME = { 1: 'exhibition', 2: 'core', 3: 'upgraded', 4: 'optimized', 5: 'cedh' };

/** Turn an EDHREC commander page into [{name, slug, inclusion, synergy, group, decks}]. */
function parseEdhrec(json) {
  const lists = (json && json.container && json.container.json_dict && json.container.json_dict.cardlists) || [];
  const out = new Map();
  for (const l of lists) {
    if (l.tag == 'newcards') continue;
    for (const cv of l.cardviews || []) {
      if (out.has(cv.name)) continue;
      out.set(cv.name, {
        name: cv.name, slug: cv.sanitized || '', group: l.header || '',
        inclusion: cv.potential_decks ? cv.num_decks / cv.potential_decks : 0,
        synergy: cv.synergy || 0, decks: cv.num_decks || 0,
      });
    }
  }
  return [...out.values()].sort((a, b) => b.inclusion - a.inclusion);
}

/** Popular cards for the commander at a bracket; falls back to the all-brackets page. */
async function edhrecCards(commanders, bracket, { fetchFn = fetch } = {}) {
  const slug = E.edhrecSlug(commanders);
  const base = 'https://json.edhrec.com/pages/commanders/' + slug;
  for (const url of [`${base}/${EDHREC_THEME[bracket]}.json`, base + '.json']) {
    try {
      const res = await fetchFn(url, timeout(10000));
      if (res.ok) { const cards = parseEdhrec(await res.json()); if (cards.length) return { cards, url, bracketPage: url != base + '.json' }; }
    } catch (e) { /* try the next page */ }
  }
  throw new Error('EDHREC has no page for ' + commanders.join(' + '));
}

const API = { scryfallLookup, parseSpellbook, spellbookCombos, parseEdhrec, edhrecCards, EDHREC_THEME };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.BracketServices = API;
})(this);
