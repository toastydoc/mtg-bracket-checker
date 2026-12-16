const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const P = require('../js/prompt.js');

const opts = { runs: 50, random: E.rng(3) };
const deck = lines => E.analyze(lines.join('\n'), { commander: "Atraxa, Praetors' Voice", ...opts });

test('prompt carries the target, goal, budget and full list', () => {
  const r = deck(['1 Sol Ring', '1 Demonic Tutor', '1 Thassa\'s Oracle', '1 Demonic Consultation', '30 Forest']);
  const p = P.buildPrompt(r, { target: 3, goal: 'draw', budget: 'b5', swaps: 15, keep: 'Sol Ring, Doubling Season', notes: 'No stax please.' });
  assert.match(p, /Target: Bracket 3 \(Clash\)/);
  assert.match(p, /Bracket 3 allows at most 3/);
  assert.match(p, /card draw/);
  assert.match(p, /under about \$5/);
  assert.match(p, /about 15 swaps/);
  assert.match(p, /Never cut these: Sol Ring, Doubling Season\./);
  assert.match(p, /Also: No stax please\./);
  assert.match(p, /Thassa's Oracle \+ Demonic Consultation/);
  assert.match(p, /```\n1 Atraxa, Praetors' Voice\n1 Sol Ring/);
  assert.match(p, /needs exactly 100/);
});

test('optional lines are left out when empty', () => {
  const p = P.buildPrompt(deck(['1 Sol Ring']), {});
  assert.doesNotMatch(p, /Never cut|Also:|Banned in Commander/);
  assert.match(p, /Price doesn't matter/);
});
