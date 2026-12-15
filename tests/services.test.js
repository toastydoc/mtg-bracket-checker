const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const S = require('../js/services.js');

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const opts = { runs: 200, random: E.rng(7) };

test('Scryfall lookup batches 75 names, sends front faces, and maps results', async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    const ids = JSON.parse(init.body).identifiers;
    calls.push(ids.length);
    return json({
      data: ids.filter(i => i.name != 'Notacard').map(i => i.name == 'Boom'
        ? { name: 'Boom // Bust', cmc: 8, type_line: 'Sorcery // Sorcery', legalities: { commander: 'legal' }, card_faces: [{ image_uris: { small: 'https://img/boom' } }] }
        : { name: i.name, cmc: 2, type_line: 'Instant', game_changer: i.name == 'Card 1', legalities: { commander: i.name == 'Card 2' ? 'banned' : 'legal' }, image_uris: { small: 'https://img/x' } }),
      not_found: ids.filter(i => i.name == 'Notacard'),
    });
  };
  const names = [...Array.from({ length: 80 }, (_, i) => 'Card ' + i), 'Boom // Bust', 'Notacard'];
  const { info, notFound } = await S.scryfallLookup(names, { fetchFn, wait: async () => {} });
  assert.deepEqual(calls, [75, 7]);
  assert.equal(info.get('boom').img, 'https://img/boom');
  assert.equal(info.get('card 1').gc, true);
  assert.equal(info.get('card 2').banned, true);
  assert.deepEqual(notFound, ['Notacard']);
});

test('Scryfall data feeds mana value, unknown names, bans and new Game Changers', () => {
  const info = new Map([
    ['sol ring', { name: 'Sol Ring', cmc: 1, type: 'Artifact', gc: false, banned: false }],
    ['brand new bomb', { name: 'Brand New Bomb', cmc: 5, type: 'Creature', gc: true, banned: false }],
    ['mana crypt', { name: 'Mana Crypt', cmc: 0, type: 'Artifact', gc: false, banned: true }],
    ['forest', { name: 'Forest', cmc: 0, type: 'Basic Land — Forest', gc: false, banned: false }],
  ]);
  const r = E.analyze('1 Sol Ring\n1 Brand New Bomb\n1 Mana Crypt\n10 Forest\n1 Typo Card', { cardInfo: info, ...opts });
  assert.equal(r.avgMV, 2);
  assert.deepEqual(r.unknown, ['Typo Card']);
  assert.deepEqual(r.banned, ['Mana Crypt']);
  assert.deepEqual(r.gcs, [{ n: 'Brand New Bomb', cat: '?' }]);
  assert.equal(r.bracket, 3);
});

const spellbookReply = {
  results: {
    included: [
      { id: '1-2', uses: [{ card: { name: 'Exquisite Blood' } }, { card: { name: 'Sanguine Bond' } }], requires: [], produces: [{ feature: { name: 'Infinite lifeloss' } }], popularity: 10 },
      { id: '5-6', uses: [{ card: { name: 'Peregrine Drake' } }, { card: { name: 'Ghostly Flicker' } }], requires: [{ template: { name: 'A card that returns instants' } }], produces: [{ feature: { name: 'Infinite mana' } }] },
      { id: '7-8', uses: [{ card: { name: 'Odd Card A' } }, { card: { name: 'Odd Card B' } }], requires: [], produces: [{ feature: { name: 'Infinite damage' } }] },
    ],
    almostIncluded: [
      { id: '9', uses: [{ card: { name: 'Sol Ring' } }, { card: { name: 'Missing Piece' } }], requires: [], produces: [], popularity: 1 },
      { id: '10', uses: [{ card: { name: 'Sol Ring' } }, { card: { name: 'Popular Piece' } }], requires: [], produces: [], popularity: 99 },
    ],
  },
};

test('Spellbook reply is parsed and sorted by popularity', () => {
  const p = S.parseSpellbook(spellbookReply);
  assert.equal(p.included.length, 3);
  assert.deepEqual(p.included[1].requires, ['A card that returns instants']);
  assert.deepEqual(p.almost.map(c => c.id), ['10', '9']);
});

test('Spellbook request goes to the proxy with commanders split out', async () => {
  let sent;
  const r = E.analyze('1 Sol Ring\n2 Island', { commander: 'Kinnan, Bonder Prodigy', ...opts });
  await S.spellbookCombos(r, 'https://proxy.example/', { fetchFn: async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return json(spellbookReply); } });
  assert.equal(sent.url, 'https://proxy.example/find-my-combos');
  assert.deepEqual(sent.body.commanders, [{ card: 'Kinnan, Bonder Prodigy' }]);
  assert.deepEqual(sent.body.main, [{ card: 'Sol Ring', quantity: 1 }, { card: 'Island', quantity: 2 }]);
});

test('Spellbook two-card combos count toward the bracket; others are listed only', () => {
  const p = S.parseSpellbook(spellbookReply);
  const r = E.analyze('1 Odd Card A\n1 Odd Card B\n1 Peregrine Drake\n1 Ghostly Flicker', { commander: 'Someone', extraCombos: p.included, ...opts });
  assert.equal(r.bracket, 4);
  assert.deepEqual(r.combos.map(c => c[3]), ['7-8'], 'combos with a piece missing from the deck are ignored');
  assert.equal(r.bigCombos.length, 1);
});

test('a combo found by both sources is listed once', () => {
  const p = S.parseSpellbook(spellbookReply);
  const r = E.analyze('1 Exquisite Blood\n1 Sanguine Bond', { extraCombos: p.included, ...opts });
  assert.equal(r.combos.length, 1);
});

test('EDHREC page parses to cards ranked by inclusion, skipping new cards', () => {
  const page = { container: { json_dict: { cardlists: [
    { tag: 'newcards', header: 'New Cards', cardviews: [{ name: 'Fresh Card', num_decks: 99, potential_decks: 100 }] },
    { tag: 'creatures', header: 'Creatures', cardviews: [{ name: 'B', sanitized: 'b', num_decks: 10, potential_decks: 100 }, { name: 'A', sanitized: 'a', num_decks: 50, potential_decks: 100 }] },
  ] } } };
  const cards = S.parseEdhrec(page);
  assert.deepEqual(cards.map(c => c.name), ['A', 'B']);
  assert.equal(cards[0].inclusion, 0.5);
});

test('EDHREC falls back to the all-brackets page', async () => {
  const urls = [];
  const page = { container: { json_dict: { cardlists: [{ tag: 'x', cardviews: [{ name: 'A', num_decks: 1, potential_decks: 2 }] }] } } };
  const res = await S.edhrecCards(["Atraxa, Praetors' Voice"], 2, { fetchFn: async url => { urls.push(url); return url.endsWith('/core.json') ? json({}, 403) : json(page); } });
  assert.deepEqual(urls, ['https://json.edhrec.com/pages/commanders/atraxa-praetors-voice/core.json', 'https://json.edhrec.com/pages/commanders/atraxa-praetors-voice.json']);
  assert.equal(res.bracketPage, false);
});

test('cutsFor lists what must go to reach a lower bracket', () => {
  const r = E.analyze(['Rhystic Study', 'Smothering Tithe', 'Cyclonic Rift', 'Demonic Tutor', 'Ancient Tomb', 'Heliod, Sun-Crowned', 'Walking Ballista', 'Armageddon', 'Time Warp', 'Temporal Manipulation'].map(n => '1 ' + n).join('\n'), opts);
  assert.equal(r.bracket, 5);
  const to3 = E.cutsFor(r, 3);
  assert.deepEqual(to3.map(c => [c.n, c.cards.length]), [[1, 1], [1, 4], [1, 2], [1, 2], [1, 1]]);
  assert.match(to3[0].why, /Fast Mana/);
  const to2 = E.cutsFor(r, 2);
  assert.equal(to2[0].n, 5);
  assert.deepEqual(E.cutsFor(r, 5), []);
});

test('filterRecs respects Game Changer slots, combos, land denial and the deck', () => {
  const r = E.analyze('1 Rhystic Study\n1 Smothering Tithe\n1 Walking Ballista', { commander: 'Heliod, Sun-Crowned', ...opts });
  const recs = ['Rhystic Study', 'Cyclonic Rift', 'Demonic Tutor', 'Ancient Tomb', 'Armageddon', 'Spike Feeder', 'Swords to Plowshares', 'Forest'].map(name => ({ name }));
  assert.deepEqual(E.filterRecs(r, recs, 3).map(x => x.name), ['Cyclonic Rift', 'Swords to Plowshares']);
  assert.deepEqual(E.filterRecs(r, recs, 2).map(x => x.name), ['Swords to Plowshares']);
  assert.deepEqual(E.filterRecs(r, recs, 4).map(x => x.name), ['Cyclonic Rift', 'Demonic Tutor', 'Ancient Tomb', 'Spike Feeder', 'Swords to Plowshares']);
  assert.ok(E.filterRecs(r, recs, 5).some(x => x.name == 'Armageddon'));
});

test('filterRecs leaves out cards that finish a Spellbook combo below Bracket 4', () => {
  const r = E.analyze('1 Vorinclex, Monstrous Raider', { commander: 'Someone', ...opts });
  const almost = [{ cards: ["Vraska, Betrayal's Sting", 'Vorinclex, Monstrous Raider'], requires: [] }];
  const recs = [{ name: "Vraska, Betrayal's Sting" }, { name: 'Counterspell' }];
  assert.deepEqual(E.filterRecs(r, recs, 3, null, almost).map(x => x.name), ['Counterspell']);
  assert.equal(E.filterRecs(r, recs, 4, null, almost).length, 2);
});
