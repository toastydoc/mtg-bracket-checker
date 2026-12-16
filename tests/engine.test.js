const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const D = require('../js/data.js');

const opts = { runs: 500, random: E.rng(42) };
const deck = (lines, commander = "Atraxa, Praetors' Voice") => E.analyze(lines.join('\n'), { commander, ...opts });

test('Game Changers list has 59 cards with valid categories', () => {
  const names = Object.keys(D.GC);
  assert.equal(names.length, 59);
  for (const n of names) assert.match(D.GC[n], /^[DTRFC]+$/, n);
  for (const added of ['Griselbrand', 'Sylvan Primordial', 'Entomb', 'Mana Drain', 'Mox Opal']) assert.ok(names.includes(added), added);
  for (const removed of ['Biorhythm', 'Coalition Victory', 'Consecrated Sphinx', 'Panoptic Mirror']) assert.ok(!names.includes(removed), removed);
});

test('parse handles Moxfield set codes, foil tags, x counts and sections', () => {
  const p = E.parse('Commander\n1 Atraxa, Praetors\' Voice (ONE) 1\n\nDeck\n1 Sol Ring (CMM) 410 *F*\n2x Island\n\nSideboard\n1 Mana Drain');
  assert.deepEqual(p.cmds, [{ q: 1, name: "Atraxa, Praetors' Voice" }]);
  assert.deepEqual(p.cards, [{ q: 1, name: 'Sol Ring' }, { q: 2, name: 'Island' }]);
});

test('parse reads Archidekt commander tags and ManaBox CSV', () => {
  assert.equal(E.parse('1x Kinnan, Bonder Prodigy (IKO) 192 [Commander{top}]').cmds[0].name, 'Kinnan, Bonder Prodigy');
  const csv = E.parse('Name,Set code,Quantity\n"Thassa\'s Oracle",THB,1\nForest,M21,9');
  assert.deepEqual(csv.cards, [{ q: 1, name: "Thassa's Oracle" }, { q: 9, name: 'Forest' }]);
});

test('names match despite curly quotes, accents and double faces', () => {
  assert.equal(E.norm('Lim-Dûl’s Vault'), "lim-dul's vault");
  assert.equal(E.norm('Boom // Bust'), 'boom');
});

test('no Game Changers and nothing else lands in Bracket 2', () => {
  assert.equal(deck(['1 Sol Ring', '1 Llanowar Elves', '1 Counterspell']).bracket, 2);
});

test('theme-first tick gives Bracket 1 for a slow deck', () => {
  const r = E.analyze('1 Grizzly Bears\n1 Forest', { commander: 'Gaddock Teeg', themeFirst: true, ...opts });
  assert.equal(r.bracket, 1);
});

test('up to 3 non-fast-mana Game Changers is Bracket 3', () => {
  assert.equal(deck(['1 Rhystic Study', '1 Smothering Tithe', '1 Cyclonic Rift']).bracket, 3);
});

test('any Permanent Fast Mana Game Changer is Bracket 4', () => {
  const r = deck(['1 Ancient Tomb', '1 Rhystic Study']);
  assert.equal(r.bracket, 4);
});

test('4 to 6 Game Changers is Bracket 4, 7 is Bracket 5', () => {
  const six = ['Rhystic Study', 'Smothering Tithe', 'Cyclonic Rift', 'Demonic Tutor', 'Force of Will', 'Necropotence'].map(n => '1 ' + n);
  assert.equal(deck(six).bracket, 4);
  assert.equal(deck([...six, '1 Mystical Tutor']).bracket, 5);
});

test('more than 3 fast mana Game Changers is Bracket 5', () => {
  assert.equal(deck(['1 Ancient Tomb', '1 Mox Diamond', '1 Chrome Mox', '1 Mana Vault']).bracket, 5);
});

test('a two-card combo is Bracket 4 and gets odds', () => {
  const r = deck(['1 Heliod, Sun-Crowned', '1 Walking Ballista']);
  assert.equal(r.combos.length, 1);
  assert.equal(r.bracket, 4);
  assert.equal(r.odds.length, 5);
  assert.ok(r.odds.every((o, i, a) => i == 0 || o.p >= a[i - 1].p), 'odds rise by turn');
});

test('a combo piece as commander counts as always in hand', () => {
  const r = E.analyze('1 Walking Ballista', { commander: 'Heliod, Sun-Crowned', ...opts });
  assert.equal(r.combos.length, 1);
  assert.ok(r.odds[4].p > 0.05);
});

test('one extra turn is fine, two push to Bracket 4', () => {
  assert.equal(deck(['1 Time Warp']).bracket, 2);
  assert.equal(deck(['1 Time Warp', '1 Temporal Manipulation']).bracket, 4);
});

test('mass land denial is Bracket 5', () => {
  assert.equal(deck(['1 Armageddon']).bracket, 5);
});

test('Sol Ring is not a Game Changer', () => {
  assert.equal(deck(['1 Sol Ring']).gcs.length, 0);
});

test('EDHREC slug sorts partners and drops punctuation', () => {
  assert.equal(E.edhrecSlug(["Atraxa, Praetors' Voice"]), 'atraxa-praetors-voice');
  assert.equal(E.edhrecSlug(['Tymna the Weaver', 'Kraum, Ludevic\'s Opus']), 'kraum-ludevics-opus-tymna-the-weaver');
});

test('export puts the commander first', () => {
  const r = deck(['2 Island']);
  assert.equal(E.exportList(r), "1 Atraxa, Praetors' Voice\n2 Island");
});

test('board wipes that spare lands are not mass land denial', () => {
  const r = deck(['1 Ruinous Ultimatum', '1 Armageddon Clock', '1 Embargo', '1 Boom // Bust']);
  assert.deepEqual(r.mld, ['Boom // Bust']);
});

test('card lists have no repeats and skip known non-matches', () => {
  for (const k of ['EXTRA', 'MLD', 'TUTORS', 'FAST', 'RAMP', 'BANNED']) {
    assert.equal(new Set(D[k]).size, D[k].length, `${k} has a repeat`);
  }
  assert.ok(!D.TUTORS.includes('Scrapheap Scrounger'));
  assert.ok(!D.RAMP.includes('Lightning Greaves'));
  assert.ok(!D.COMBOS.some(c => c.includes('Squee, Dubious Monarch')));
});

test('salt adds up unique cards and lists the high-salt ones', () => {
  const r = deck(['1 Stasis', '1 Armageddon', '1 Sol Ring', '1 Llanowar Elves', '30 Forest']);
  const S = require('../js/salt.js');
  const want = Math.round((S['Stasis'] + S['Armageddon'] + S["Atraxa, Praetors' Voice"] + S['Sol Ring'] + S['Llanowar Elves']) * 10) / 10;
  assert.equal(r.salt.total, want);
  assert.deepEqual(r.salt.high.slice(0, 2).map(c => c.n), ['Stasis', 'Armageddon']);
  assert.ok(!r.salt.cards.some(c => c.n === 'Forest'));
});

test('salt levels follow the total', () => {
  assert.equal(E.saltOf([]).name, 'Mild');
  const L = E.SALT_LEVELS;
  assert.deepEqual(L.map(l => l.name), ['Mild', 'Seasoned', 'Salty', 'Very salty', 'Extra salty']);
});

test('lists grouped by card type keep only the real commander', () => {
  const r = E.parse('Commander (1)\n1 Kinnan, Bonder Prodigy\nCreatures (2)\n1 Basalt Monolith\n1 Rings of Brighthearth\nArtifacts (1)\n1 Sol Ring\nLands\n1 Island');
  assert.deepEqual(r.cmds.map(c => c.name), ['Kinnan, Bonder Prodigy']);
  assert.deepEqual(r.cards.map(c => c.name), ['Basalt Monolith', 'Rings of Brighthearth', 'Sol Ring', 'Island']);
});

test('Archidekt maybeboard, sideboard and commander categories', () => {
  const r = E.parse('1x Demonic Tutor (cmm) 1 [Tutor,Maybeboard{noDeck}{noPrice}]\n1x Swords to Plowshares [Sideboard{noDeck}]\n1x Kraum, Ludevic\'s Opus [Ramp,Commander{top}]\n1x Sol Ring (cmm) 395 [Ramp]');
  assert.deepEqual(r.cmds.map(c => c.name), ["Kraum, Ludevic's Opus"]);
  assert.deepEqual(r.cards.map(c => c.name), ['Sol Ring']);
});

test('odd inputs: BOM CSV, Aether spelling, SB: lines, x1 quantities, commander typed twice', () => {
  assert.deepEqual(E.parse('\uFEFFName,Quantity\nSol Ring,1').cards, [{ q: 1, name: 'Sol Ring' }]);
  assert.equal(E.norm('Æther Vial'), E.norm('Aether Vial'));
  assert.deepEqual(E.parse('1 Sol Ring\nSB: 1 Mana Crypt\nx2 Island').cards, [{ q: 1, name: 'Sol Ring' }, { q: 2, name: 'Island' }]);
  const r = E.analyze("Commander\n1 Atraxa, Praetors’ Voice\nDeck\n1 Sol Ring", { commander: "Atraxa, Praetors' Voice", runs: 10 });
  assert.equal(r.commanders.length, 1);
  assert.equal(r.total, 2);
});

test('speed estimates never raise the bracket', () => {
  const fastCombo = ['1 Mana Vault', '1 Demonic Tutor', '1 Vampiric Tutor', '1 Rhystic Study', "1 Thassa's Oracle", '1 Demonic Consultation',
    '1 Dark Ritual', '1 Lotus Petal', '1 Cabal Ritual', '1 Rite of Flame', '1 Simian Spirit Guide', '1 Elvish Spirit Guide', '1 Grim Tutor',
    '1 Diabolic Intent', '1 Personal Tutor', '1 Wishclaw Talisman', '1 Diabolic Tutor', '1 Lim-Dûl\'s Vault', '1 Pyretic Ritual', '1 Desperate Ritual'];
  const r = deck(fastCombo);
  assert.equal(r.bracket, 4);
  assert.ok(r.reasons.some(x => x.adv && x.b == 5), 'speed shows as a note');
});

test('cuts never ask you to cut your commander', () => {
  const r = deck(['1 Zealous Conscripts'], 'Kiki-Jiki, Mirror Breaker');
  const c = E.cutsFor(r, 3).find(x => /combo/i.test(x.why));
  assert.deepEqual(c.cards, ['Zealous Conscripts']);
});

test('suggestions never pair up into a combo', () => {
  const r = deck(['1 Sol Ring'], 'Edgar Markov');
  const kept = E.filterRecs(r, [{ name: 'Exquisite Blood' }, { name: 'Sanguine Bond' }, { name: 'Arcane Signet' }], 2, null);
  assert.deepEqual(kept.map(k => k.name), ['Exquisite Blood', 'Arcane Signet']);
});

test('cards removed from the Game Changer list stay off it', () => {
  const info = new Map([[E.norm('Consecrated Sphinx'), { name: 'Consecrated Sphinx', gc: true, cmc: 6, type: 'Creature' }]]);
  const r = E.analyze('1 Consecrated Sphinx', { runs: 10, cardInfo: info });
  assert.equal(r.gcs.length, 0);
});
