/* Builds a ready-to-paste AI prompt from a checked deck. No network calls: the user pastes the prompt into an AI chat themselves. */
(function (root) {
const isNode = typeof module !== 'undefined' && module.exports;
const D = isNode ? require('./data.js') : root.BracketData;
const E = isNode ? require('./engine.js') : root.BracketEngine;

const GOALS = {
  overall: 'tighten the deck up overall: cut the weakest cards and fix whatever holds it back most',
  mana: 'make the mana and ramp more consistent, so I hit my land drops and cast my commander on time',
  draw: 'add more card draw and card advantage, so I don\'t run out of gas',
  interaction: 'add better removal and interaction, so I can answer threats and protect my plan',
  theme: 'lean harder into the commander\'s theme and make the deck feel more focused',
  speed: 'make the deck faster and more efficient, without going past the target bracket',
  fun: 'make games more fun for the whole table: lower the deck\'s salt, with fewer feel-bad cards and more interesting plays',
};
const BUDGETS = {
  any: 'Price doesn\'t matter.',
  b10: 'Keep every card I add under about $10 (USD).',
  b5: 'Keep every card I add under about $5 (USD).',
  b1: 'Keep every card I add under about $1 (USD).',
};

const list = a => a.length ? a.join(', ') : 'none';

function buildPrompt(L, o = {}) {
  const target = o.target || L.bracket, b = D.BR[target - 1], cur = D.BR[L.bracket - 1];
  const swaps = o.swaps || 10;
  const keep = (o.keep || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  const cmd = L.commanders.length ? L.commanders.join(' + ') : 'not given (work it out from the list, and ask me if unsure)';
  const gcLimit = [0, 0, 3, 6, Infinity][target - 1];
  const gcLine = gcLimit === Infinity ? 'any number' : gcLimit === 0 ? 'none' : `at most ${gcLimit}`;

  const lines = [
    'You are an experienced Magic: The Gathering Commander (EDH) deck builder. Help me improve the deck below.',
    '',
    '## What I want',
    `- Target: Bracket ${target} (${b.name}) under the Commander Brackets as updated on December 14, 2026. ${b.txt}${b.turns ? ` Games at this bracket usually last about ${b.turns} turns before someone loses.` : ''}`,
    `- Main goal: ${GOALS[o.goal] || GOALS.overall}.`,
    `- Budget: ${BUDGETS[o.budget] || BUDGETS.any}`,
    `- Suggest about ${swaps} swaps (one card out, one card in).`,
    keep.length ? `- Never cut these: ${keep.join(', ')}.` : null,
    (o.notes || '').trim() ? `- Also: ${o.notes.trim()}` : null,
    '',
    '## What a bracket checker found',
    `- Commander: ${cmd}`,
    `- Cards in the list: ${L.total}${L.total !== 100 ? ' (a Commander deck needs exactly 100, so fix the count)' : ''}`,
    `- Current bracket: ${L.bracket} (${cur.name})`,
    `- Game Changers (${L.gcs.length}; Bracket ${target} allows ${gcLine}): ${list(L.gcs.map(g => g.n))}`,
    `- Two-card combos: ${list(L.combos.map(c => `${c[0]} + ${c[1]} (${c[2]})`))}`,
    `- Extra-turn cards: ${list(L.extra)}`,
    `- Mass land denial: ${list(L.mld)}`,
    `- Tutors: ${list(L.tutors)}`,
    `- Fast mana: ${list(L.fast)}`,
    L.salt && L.salt.rated ? `- Salt (EDHREC survey, all cards added up): ${L.salt.total}, rated ${L.salt.name}. Saltiest cards: ${list(L.salt.high.slice(0, 8).map(c => `${c.n} (${c.s.toFixed(1)})`))}` : null,
    L.avgMV != null ? `- Average mana value of nonland cards: ${L.avgMV}` : null,
    L.banned.length ? `- Banned in Commander (must go): ${L.banned.join(', ')}` : null,
    '',
    '## Rules for your suggestions',
    '- Only suggest real, existing Magic cards that are legal in Commander. If you are not sure a card exists or what it does, leave it out.',
    '- Every card must fit the commander\'s color identity. Singleton: one copy of each card except basic lands.',
    `- Stay within Bracket ${target}'s limits after all swaps: count the Game Changers, and don't add a two-card combo, extra-turn cards or mass land denial the bracket doesn't allow.`,
    '- Keep the land count sensible for the deck\'s curve, and say so if you change it.',
    '',
    '## How to answer',
    '1. In two or three sentences, say what the deck is trying to do and its biggest weakness.',
    '2. A table of swaps with columns: Cut | Add | Why.',
    `3. Anything else I should know to stay in Bracket ${target}.`,
    '4. The full updated decklist in a code block, one card per line as "1 Card Name", commander first, exactly 100 cards. I will paste it back into the bracket checker to verify it.',
    '',
    '## Current decklist',
    '```',
    E.exportList(L),
    '```',
  ];
  return lines.filter(l => l !== null).join('\n');
}

const API = { buildPrompt, GOALS, BUDGETS };
if (isNode) module.exports = API;
else root.BracketPrompt = API;
})(this);
