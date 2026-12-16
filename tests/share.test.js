const test = require('node:test');
const assert = require('node:assert');
const Sh = require('../js/share.js');
const E = require('../js/engine.js');
const { BR } = require('../js/data.js');

test('share links round-trip a deck, including odd characters', async () => {
  const deck = { d: "Commander\n1 Atraxa, Praetors’ Voice\n1 Lim-Dûl's Vault\n" + '1 Island\n'.repeat(60), c: 'Atraxa', t: true };
  const packed = await Sh.packDeck(deck);
  assert.match(packed, /^[zu][A-Za-z0-9_-]+$/);
  assert.ok(packed.length < 400, 'compressed');
  assert.deepEqual(await Sh.unpackDeck(packed), deck);
});

test('bad share links are ignored', async () => {
  assert.equal(await Sh.unpackDeck('zzzz'), null);
  assert.equal(await Sh.unpackDeck('x123'), null);
  assert.equal(await Sh.unpackDeck(''), null);
});

test('summary names the bracket and the cards that decide it', () => {
  const L = E.analyze("1 Rhystic Study\n1 Thassa's Oracle\n1 Demonic Consultation\n1 Time Warp", { commander: 'Atraxa, Praetors\' Voice', runs: 10 });
  const t = Sh.summaryText(L, BR, 'https://example.test/#d=z1');
  assert.match(t, /^Atraxa, Praetors' Voice: Bracket 4 \(High-Power\)/);
  assert.match(t, /Two-card combos: .*Thassa's Oracle/);
  assert.match(t, /Extra turns: Time Warp/);
  assert.match(t, /example\.test/);
});
