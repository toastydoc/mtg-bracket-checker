/*
 * Deck parsing and bracket analysis. No DOM access, so it runs in the
 * browser and under Node (see tests/).
 */
(function (root) {
const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.BracketData;

/** Normalize a card name for matching: no accents, straight quotes, front face only, lower case. */
function norm(n) {
  return String(n).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’`‘]/g, "'").split(/\s*\/{1,2}\s*/)[0]
    .toLowerCase().replace(/æ/g, 'ae').replace(/\s+/g, ' ').trim();
}

function mapOf(list) { const m = new Map(); list.forEach(n => m.set(norm(n), n)); return m; }
// Salt scores from EDHREC (js/salt.js). Missing file means no salt rating, not an error.
const SALT = ((typeof module !== 'undefined' && module.exports) ? require('./salt.js') : root.BracketSalt) || {};
const saltMap = new Map(Object.entries(SALT).map(([n, s]) => [norm(n), s]));
// Levels set from EDHREC average decks: casual brackets mostly score 20-40, cEDH 55-95.
const SALT_LEVELS = [
  { max: 30, name: 'Mild', txt: 'Few cards that annoy a table.' },
  { max: 45, name: 'Seasoned', txt: 'About what a typical casual or upgraded deck carries.' },
  { max: 60, name: 'Salty', txt: 'More feel-bad cards than most casual tables expect. Worth mentioning before the game.' },
  { max: 80, name: 'Very salty', txt: 'Plenty of cards people dislike playing against, as in many optimized decks.' },
  { max: Infinity, name: 'Extra salty', txt: 'cEDH territory. Expect groans at a casual table.' },
];
const HIGH_SALT = 1;   // a score of 1 or more puts a card in EDHREC's ~750 saltiest

/** Total salt of the unique cards in a deck, its level, and its saltiest cards. */
function saltOf(names) {
  const cards = [], seen = new Set();
  for (const n of names) {
    const k = norm(n); if (seen.has(k)) continue; seen.add(k);
    if (/^(snow-covered )?(plains|island|swamp|mountain|forest|wastes)$/.test(k)) continue;   // basics carry no salt
    const s = saltMap.get(k); if (s) cards.push({ n, s });
  }
  cards.sort((a, b) => b.s - a.s || a.n.localeCompare(b.n));
  const total = Math.round(cards.reduce((t, c) => t + c.s, 0) * 10) / 10;
  const li = SALT_LEVELS.findIndex(l => total < l.max);
  return { total, level: li + 1, name: SALT_LEVELS[li].name, txt: SALT_LEVELS[li].txt, high: cards.filter(c => c.s >= HIGH_SALT), cards, rated: saltMap.size > 0 };
}

const gcMap = mapOf(Object.keys(D.GC)), exMap = mapOf(D.EXTRA), mldMap = mapOf(D.MLD),
  tutMap = mapOf(D.TUTORS), anyTutMap = mapOf(D.ANY_TUTORS), gcGone = new Set(D.GC_REMOVED.map(norm)), fastMap = mapOf(D.FAST), rampMap = mapOf(D.RAMP), banSet = new Set(D.BANNED.map(norm));

function parseCSV(t) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c == '"' && t[i + 1] == '"') { f += '"'; i++; } else if (c == '"') q = false; else f += c; }
    else if (c == '"') q = true; else if (c == ',') { r.push(f); f = ''; }
    else if (c == '\n') { r.push(f); rows.push(r); r = []; f = ''; } else if (c != '\r') f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows;
}

/**
 * Parse a decklist. Accepts "1 Name", "1x Name", Moxfield/Archidekt set codes and
 * tags, section headers (Commander, Deck, Sideboard...) and ManaBox CSV.
 * Returns { cards: [{q, name}], cmds: [{q, name}] }.
 */
function parse(text) {
  const out = [], cmds = []; text = String(text).replace(/^\uFEFF/, '').replace(/\r/g, '');
  const first = text.split('\n')[0] || '';
  if (/(^|,)"?name"?(,|$)/i.test(first) && first.includes(',')) {
    const rows = parseCSV(text), h = rows[0].map(x => x.trim().toLowerCase());
    const ni = h.indexOf('name'), qi = h.findIndex(x => x == 'quantity' || x == 'qty' || x == 'count');
    rows.slice(1).forEach(r => { if (r[ni] && r[ni].trim()) out.push({ q: +(r[qi]) || 1, name: r[ni].trim() }); });
    return { cards: out, cmds };
  }
  let sec = 'main';
  for (let line of text.split('\n')) {
    line = line.trim(); if (!line) continue;
    if (/^(\/\/|#)/.test(line)) {
      const h = line.replace(/^[\/#\s]+/, '').toLowerCase();
      sec = /commander/.test(h) ? 'cmd' : /side|maybe|consider|token/.test(h) ? 'skip' : 'main';
      continue;
    }
    const hm = line.match(/^(commanders?|deck|mainboard|main|sideboard|maybeboard|considering|tokens|companion|about|name .*)\s*:?\s*(\(\d+\))?$/i);
    if (hm) {
      const h = hm[1].toLowerCase();
      sec = /^commander/.test(h) ? 'cmd' : /side|maybe|consider|token|about|name/.test(h) ? 'skip' : 'main';
      continue;
    }
    // Card-type group headings from deck views ("Creatures (24)", "Lands") start a main-deck group.
    const gm = line.match(/^([A-Za-z][A-Za-z &\/-]*?)\s*:?\s*(\(\d+\))?$/);
    if (gm && (gm[2] || /^(creatures?|instants?|sorcer(y|ies)|artifacts?|enchantments?|lands?|planeswalkers?|battles?|spells|other)$/i.test(gm[1]))) {
      sec = /side|maybe|consider|token/i.test(gm[1]) ? 'skip' : 'main';
      continue;
    }
    if (sec == 'skip' || /^SB:/i.test(line)) continue;
    // Archidekt marks cards outside the deck with {noDeck} or a Maybeboard/Sideboard category.
    if (/\{noDeck\}|\[[^\]]*\b(maybeboard|sideboard|considering)\b/i.test(line)) continue;
    let isCmd = sec == 'cmd';
    if (/\*cmdr\*|\[[^\]]*\bcommander\b|\{commander\}|#commander/i.test(line)) isCmd = true;
    const m = line.match(/^x?(\d+)\s*x?\s+(.+)$/i); let q = 1, name = line;
    if (m) { q = +m[1]; name = m[2]; }
    name = name.replace(/\s+\*[A-Z]+\*.*$/i, '').replace(/\s+\^.*$/, '').replace(/\s+\[.*$/, '').replace(/\s+#.*$/, '')
      .replace(/\s+\([A-Za-z0-9]{2,6}\)(\s+[\w-]+)?.*$/, '').replace(/\s+<.*>$/, '').trim();
    if (!name) continue;
    (isCmd ? cmds : out).push({ q, name });
  }
  return { cards: out, cmds };
}

/** Small seeded RNG (mulberry32) so tests are repeatable. */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Chance that a known combo is in hand by each turn (7-card hand plus one draw a
 * turn), counting each tutor as one missing piece. Mana is not modeled.
 */
function simulate(all, combos, tutors, commanders, { runs = 5000, random = Math.random } = {}) {
  if (!combos.length) return null;
  const cm = new Set(commanders.map(norm));
  const lib = [];
  all.forEach(c => { if (!cm.has(norm(c.name))) for (let i = 0; i < Math.min(c.q, 30); i++) lib.push(norm(c.name)); });
  while (lib.length < 99) lib.push('');
  const tut = new Set(tutors.map(norm));
  const pieces = combos.map(c => [norm(c[0]), norm(c[1])]);
  const turns = [3, 4, 5, 6, 8], hit = turns.map(() => 0);
  const maxDraw = 7 + turns[turns.length - 1] - 1;
  for (let s = 0; s < runs; s++) {
    for (let i = 0; i < maxDraw; i++) { const j = i + Math.floor(random() * (lib.length - i)); [lib[i], lib[j]] = [lib[j], lib[i]]; }
    turns.forEach((t, ti) => {
      const hand = new Set(lib.slice(0, 7 + t - 1));
      let tuts = 0; hand.forEach(c => { if (tut.has(c)) tuts++; });
      const ok = pieces.some(([a, b]) => {
        const ha = hand.has(a) || cm.has(a), hb = hand.has(b) || cm.has(b);
        const miss = (ha ? 0 : 1) + (hb ? 0 : 1);
        const used = (tut.has(a) && ha ? 1 : 0) + (tut.has(b) && hb ? 1 : 0);
        return miss <= Math.max(0, tuts - used);
      });
      if (ok) hit[ti]++;
    });
  }
  return turns.map((t, i) => ({ t, p: hit[i] / runs }));
}

const comboKey = cards => cards.map(norm).sort().join('|');

/**
 * Rate a deck.
 * @param {string} text decklist
 * @param {object} opts
 * @param {string} [opts.commander] commander name(s), partners joined with +
 * @param {boolean} [opts.themeFirst] the player says the deck is built theme-first (Bracket 1 intent)
 * @param {Map<string, {name:string, cmc:number, type:string, gc:boolean, banned:boolean}>} [opts.cardInfo]
 *   Scryfall data keyed by norm(name). Adds mana values, Scryfall's Game Changer flag, legality and unknown names.
 * @param {{cards:string[], requires?:string[], produces?:string[], id?:string}[]} [opts.extraCombos]
 *   Combos found by Commander Spellbook. Exactly two cards and no other requirements count as two-card combos.
 */
function analyze(text, opts = {}) {
  const p = parse(text);
  const cmdField = String(opts.commander || '').split('+').map(s => s.trim()).filter(Boolean);
  const commanders = [...new Map([...p.cmds.map(c => c.name), ...cmdField].map(n => [norm(n), n])).values()];
  const all = [...p.cards, ...commanders.filter(c => !p.cards.some(x => norm(x.name) == norm(c))).map(name => ({ q: 1, name }))];
  const set = new Map();
  all.forEach(c => { const k = norm(c.name); set.set(k, { name: c.name, q: (set.get(k)?.q || 0) + c.q }); });
  const has = n => set.has(norm(n));
  const pick = m => [...set.keys()].filter(k => m.has(k)).map(k => m.get(k));
  const info = opts.cardInfo || null;

  const gcs = pick(gcMap).map(n => ({ n, cat: D.GC[n] }));
  if (info) for (const [k, v] of set) { const ci = info.get(k); if (ci && ci.gc && !gcMap.has(k) && !gcGone.has(k)) gcs.push({ n: ci.name || v.name, cat: '?' }); }
  const fastGC = gcs.filter(g => g.cat.includes('F'));

  const ext = (opts.extraCombos || []).filter(c => c.cards.length && c.cards.every(has));
  const isTwo = c => c.cards.length == 2 && !(c.requires && c.requires.length);
  const combos = [], seen = new Set();
  const addCombo = (a, b, desc, id) => { const k = comboKey([a, b]); if (!seen.has(k)) { seen.add(k); combos.push([a, b, desc, id]); } };
  D.COMBOS.filter(c => has(c[0]) && has(c[1])).forEach(c => addCombo(c[0], c[1], c[2]));
  ext.filter(isTwo).forEach(c => addCombo(c.cards[0], c.cards[1], (c.produces || []).join(', ') || 'Combo', c.id));
  const bigCombos = ext.filter(c => !isTwo(c));

  const extra = pick(exMap), mld = pick(mldMap);
  const tutors = [...gcs.filter(g => g.cat.includes('T')).map(g => g.n), ...pick(tutMap)];
  const fast = pick(fastMap);
  const ramp = [...new Set([...pick(rampMap), ...[...set.keys()].filter(k => D.RAMPRE.test(k) && !rampMap.has(k)).map(k => set.get(k).name)])].filter(n => !fast.includes(n));
  const banned = info
    ? [...set.keys()].filter(k => info.get(k)?.banned).map(k => set.get(k).name)
    : [...set.keys()].filter(k => banSet.has(k)).map(k => set.get(k).name);
  const unknown = info ? [...set.keys()].filter(k => !info.has(k)).map(k => set.get(k).name) : [];
  let avgMV = null;
  if (info) {
    let n = 0, sum = 0;
    for (const [k, v] of set) { const ci = info.get(k); if (ci && !/\bLand\b/.test(ci.type.split('//')[0])) { n += v.q; sum += ci.cmc * v.q; } }
    if (n) avgMV = Math.round(sum / n * 100) / 100;
  }
  const total = all.reduce((s, c) => s + c.q, 0);

  const reasons = []; let floor = 1;
  const need = (b, t) => { reasons.push({ b, t }); floor = Math.max(floor, b); };
  const s = n => n > 1 ? 's' : '';
  if (gcs.length == 0) reasons.push({ b: 2, t: 'No Game Changers: fits Brackets 1 and 2.' });
  else if (gcs.length <= 3 && !fastGC.length) need(3, `${gcs.length} Game Changer${s(gcs.length)}, none of them fast mana: Bracket 3 or higher.`);
  if (fastGC.length && fastGC.length <= 3 && gcs.length <= 6) need(4, `${fastGC.length} fast-mana Game Changer${s(fastGC.length)} (${fastGC.map(g => g.n).join(', ')}): Bracket 4 or higher.`);
  if (gcs.length > 3 && gcs.length <= 6 && fastGC.length <= 3) need(4, `${gcs.length} Game Changers is more than Bracket 3's limit of 3.`);
  if (gcs.length > 6) need(5, `${gcs.length} Game Changers is more than Bracket 4's limit of 6.`);
  if (fastGC.length > 3) need(5, `${fastGC.length} fast-mana Game Changers is more than Bracket 4's limit of 3.`);
  if (combos.length) need(4, `${combos.length} two-card combo${s(combos.length)} (${combos.map(c => c[0] + ' + ' + c[1]).join('; ')}): not allowed below Bracket 4 if the deck is built to use ${combos.length > 1 ? 'them' : 'it'}.`);
  if (extra.length > 1) need(4, `${extra.length} extra-turn cards (${extra.join(', ')}): Brackets 1–3 allow one at most, and no chaining extra turns.`);
  else if (extra.length == 1) reasons.push({ b: 1, t: `One extra-turn card (${extra[0]}) is fine at any bracket, as long as the deck doesn't keep replaying it.` });
  if (mld.length) need(5, `Mass land denial (${mld.join(', ')}): only Bracket 5 allows it. This list is the checker's reading of the rule.`);

  // Rough speed heuristic: fast mana, ramp, resource Game Changers, combos backed by tutors.
  const nT = tutors.length, nF = fast.length, nR = ramp.length;
  let turn = 10 - 0.45 * nF - 0.18 * nR - 0.08 * gcs.filter(g => g.cat.includes('R')).length;
  if (combos.length) turn -= Math.min(3, 1.2 + 0.22 * nT);
  if (avgMV != null) turn += (avgMV - 3) * 0.9; // a lower curve plays faster
  const winTurn = Math.round(Math.max(3, Math.min(10, turn)));

  // Only tutors that can find most cards count toward combo odds.
  const anyTutors = tutors.filter(n => anyTutMap.has(norm(n)));
  const odds = opts.runs === 0 ? null : simulate(all, combos, anyTutors, commanders, { runs: opts.runs, random: opts.random });
  // Speed notes are the checker's estimate, not official rules, so they never change the bracket.
  if (floor < 5 && winTurn <= 4 && (combos.length || nT >= 8)) reasons.push({ b: 5, adv: true, t: `Checker's estimate: it could win around turn ${winTurn}, which is cEDH speed. Tell your table.` });
  else if (floor == 3 && winTurn <= 5) reasons.push({ b: 4, adv: true, t: `Checker's estimate: fast for Bracket 3 (a possible win around turn ${winTurn}). Your table may treat it as Bracket 4.` });

  let bracket = floor;
  if (floor == 1) bracket = opts.themeFirst && nT <= 1 && nF <= 1 ? 1 : 2;
  if (bracket == 2 && !opts.themeFirst && (nT >= 6 || winTurn <= 6)) {
    const why = [nT ? `${nT} tutor${s(nT)}` : '', nF ? `${nF} fast mana card${s(nF)}` : ''].filter(Boolean).join(' and ') || 'its speed';
    reasons.push({ b: 3, adv: true, t: `No Game Changers, but ${why} make it play like Bracket 3. Tell your table before you play.` });
  }
  if (floor == 1 && opts.themeFirst && bracket == 2) reasons.push({ b: 2, adv: true, t: "Theme-first was ticked, but this checker keeps Bracket 1 for decks with at most one tutor and one fast mana card." });

  const salt = saltOf(all.map(c => c.name));
  return { bracket, reasons, gcs, combos, bigCombos, extra, mld, tutors, fast, ramp, banned, unknown, avgMV, total, winTurn, odds, commanders, all, salt };
}

/**
 * What to cut to bring a deck down to a target bracket.
 * Returns [{why, cards, n}] where at least n of cards must go.
 */
function cutsFor(r, target) {
  const out = [];
  const nonFast = r.gcs.filter(g => !g.cat.includes('F')).map(g => g.n), fastGC = r.gcs.filter(g => g.cat.includes('F')).map(g => g.n);
  if (target <= 2 && r.gcs.length) out.push({ why: 'Brackets 1 and 2 allow no Game Changers', cards: r.gcs.map(g => g.n), n: r.gcs.length });
  if (target == 3) {
    if (fastGC.length) out.push({ why: 'Bracket 3 allows no fast-mana Game Changers', cards: fastGC, n: fastGC.length });
    if (nonFast.length > 3) out.push({ why: 'Bracket 3 allows 3 Game Changers', cards: nonFast, n: nonFast.length - 3 });
  }
  if (target == 4) {
    if (fastGC.length > 3) out.push({ why: 'Bracket 4 allows 3 fast-mana Game Changers', cards: fastGC, n: fastGC.length - 3 });
    const over = r.gcs.length - 6 - Math.max(0, fastGC.length - 3);
    if (over > 0) out.push({ why: 'Bracket 4 allows 6 Game Changers', cards: r.gcs.map(g => g.n), n: over });
  }
  if (target <= 3) {
    const cmd = new Set(r.commanders.map(norm));
    r.combos.forEach(c => {
      const cards = [c[0], c[1]].filter(n => !cmd.has(norm(n)));
      out.push(cards.length ? { why: `Two-card combo (${c[2]}): cut ${cards.length > 1 ? 'either card' : 'this card, since the other is your commander'}`, cards, n: 1 }
        : { why: `Two-card combo (${c[2]}) made of your commanders: change commander`, cards: [c[0], c[1]], n: 1 });
    });
    if (r.extra.length > 1) out.push({ why: 'Brackets 1–3 allow one extra-turn card', cards: r.extra, n: r.extra.length - 1 });
  }
  if (target <= 4 && r.mld.length) out.push({ why: 'Mass land denial is Bracket 5 only', cards: r.mld, n: r.mld.length });
  return out;
}

/**
 * Keep suggested cards (e.g. from EDHREC) that fit the target bracket alongside the
 * current deck. recs: [{name, ...}]. almost: Commander Spellbook combos one card away
 * ({cards, requires}), so a card that would finish a two-card combo is left out below
 * Bracket 4. Returns the kept recs, in order, each with a note.
 */
function filterRecs(r, recs, target, cardInfo, almost = []) {
  const inDeck = new Set(r.all.map(c => norm(c.name)));
  const finishes = new Set();
  for (const c of almost) {
    if (c.cards.length != 2 || (c.requires && c.requires.length)) continue;
    const miss = c.cards.map(norm).filter(k => !inDeck.has(k));
    if (miss.length == 1) finishes.add(miss[0]);
  }
  let gcLeft = target <= 2 ? 0 : target == 3 ? 3 - r.gcs.length : target == 4 ? 6 - r.gcs.length : Infinity;
  let fastLeft = target <= 3 ? 0 : target == 4 ? 3 - r.gcs.filter(g => g.cat.includes('F')).length : Infinity;
  let extraLeft = target <= 3 ? 1 - r.extra.length : Infinity;
  const out = [], have = new Set(inDeck);
  for (const rec of recs) {
    const k = norm(rec.name);
    if (inDeck.has(k) || /^(snow-covered )?(plains|island|swamp|mountain|forest|wastes)$/.test(k)) continue;
    const gc = gcMap.has(k) || !!cardInfo?.get(k)?.gc;
    const fastGC = gcMap.has(k) && D.GC[gcMap.get(k)].includes('F');
    if (target < 5 && mldMap.has(k)) continue;
    if (exMap.has(k)) { if (extraLeft <= 0) continue; extraLeft--; }
    if (target <= 3 && finishes.has(k)) continue;
    if (target <= 3 && D.COMBOS.some(c => (norm(c[0]) == k && have.has(norm(c[1]))) || (norm(c[1]) == k && have.has(norm(c[0]))))) continue;
    if (gc) { if (gcLeft <= 0 || (fastGC && fastLeft <= 0)) continue; gcLeft--; if (fastGC) fastLeft--; }
    have.add(k);   // so two suggestions can't complete a combo together
    out.push({ ...rec, note: gc ? 'Game Changer' : '' });
  }
  return out;
}

/** EDHREC uses sorted, hyphenated names for partner pairs. */
function edhrecSlug(commanders) {
  return commanders.map(c => norm(c).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).sort().join('-');
}

/** Plain "1 Card Name" list, commanders first, for ManaBox / Commander Spellbook import. */
function exportList(result) {
  const cm = new Set(result.commanders.map(norm));
  return [...result.commanders.map(c => '1 ' + c), ...result.all.filter(c => !cm.has(norm(c.name))).map(c => c.q + ' ' + c.name)].join('\n');
}

const API = { norm, parse, analyze, simulate, rng, edhrecSlug, exportList, cutsFor, filterRecs, saltOf, SALT_LEVELS };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.BracketEngine = API;
})(this);
