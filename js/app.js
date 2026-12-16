/* Page wiring for MTG Bracket Checker. Analysis lives in engine.js, network calls in services.js. */
(function () {
const { BR, GCC, GC } = window.BracketData;
const E = window.BracketEngine, S = window.BracketServices, P = window.BracketPrompt, Sh = window.BracketShare;
const $ = id => document.getElementById(id);
window.addEventListener('error', () => { const st = $('status'); if (st) st.textContent = 'Something went wrong. Reload the page to try again.'; });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
// A card name the hover preview can show: <span data-card="…">.
const cardSpan = n => `<span data-card="${esc(n)}">${esc(n)}</span>`;
const cardList = (a, sep) => a.map(cardSpan).join(sep);
const STORE = 'mtgbc';
let proxy = (window.BracketConfig || {}).spellbookProxy || '';
// A developer override for testing a local proxy; only https or localhost addresses are used.
try { const o = localStorage.getItem('mtgbc-proxy') || ''; if (/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/.test(o)) proxy = o; } catch (e) {}

const SAMPLE = `Commander
1 Atraxa, Praetors' Voice

Deck
1 Sol Ring
1 Arcane Signet
1 Birds of Paradise
1 Llanowar Elves
1 Nature's Lore
1 Three Visits
1 Cultivate
1 Talisman of Dominance
1 Rhystic Study
1 Smothering Tithe
1 Demonic Tutor
1 Thassa's Oracle
1 Demonic Consultation
1 Vampiric Tutor
1 Swords to Plowshares
1 Counterspell
1 Beast Within
1 Doubling Season
1 Deepglow Skate
1 Evolution Sage
1 Tekuthal, Inquiry Dominus
1 Vorinclex, Monstrous Raider
1 Time Warp
1 Command Tower
8 Forest
7 Island
6 Plains
6 Swamp`;

const cardInfo = new Map();   // Scryfall data, kept across checks
let last = null, sb = null, sfOk = false, sbNote = '', run_id = 0, target = null, picked = false;
const recCache = new Map();

function analyze(quick) {
  last = E.analyze($('deck').value, {
    commander: $('cmd').value, themeFirst: $('theme1').checked,
    cardInfo: sfOk ? cardInfo : undefined, extraCombos: sb ? sb.included : undefined,
    runs: quick === true ? 0 : 2000,   // skip combo odds on the instant first pass
  });
  if (target == null) target = last.bracket;
  render(last);
}

async function run() {
  const id = ++run_id;
  sb = null; sfOk = false; sbNote = ''; target = null; picked = false;
  showResults(true);
  analyze(true);
  const status = [];
  $('status').textContent = 'Checking cards on Scryfall' + (proxy ? ' and combos on Commander Spellbook' : '') + '…';

  const names = last.all.map(c => c.name).filter(n => !cardInfo.has(E.norm(n)));
  const jobs = [
    (names.length ? S.scryfallLookup(names) : Promise.resolve({ info: new Map(), notFound: [] }))
      .then(r => { r.info.forEach((v, k) => cardInfo.set(k, v)); return true; }),
    proxy ? S.spellbookCombos(last, proxy) : Promise.resolve(null),
  ];
  // Show Scryfall's results as soon as they arrive; the combo service can be slower.
  const [sf] = await Promise.allSettled([jobs[0]]);
  if (id != run_id) return;
  sfOk = sf.status == 'fulfilled';
  if (!sfOk) status.push('Scryfall could not be reached, so card names and mana values were not checked.');
  if (proxy) { analyze(true); $('status').textContent = [...status, 'Checking combos on Commander Spellbook…'].join(' '); }
  const [sbr] = await Promise.allSettled([jobs[1]]);
  if (id != run_id) return;
  if (sbr.status == 'fulfilled' && sbr.value) { sb = sbr.value; sbNote = 'Checked against Commander Spellbook and the built-in list.'; }
  else if (proxy) { status.push('Commander Spellbook could not be reached; using the built-in combo list.'); sbNote = ''; }
  analyze();
  if (!picked) { target = last.bracket; renderTune(); }
  $('status').textContent = status.join(' ');
  $('announce').textContent = 'Result: Bracket ' + last.bracket + ', ' + BR[last.bracket - 1].name + '.';
  // On phones the result is below the list, so bring it into view after a check the user asked for.
  if (id > 1 && matchMedia('(max-width: 900px)').matches) { $('deck').blur(); $('verdict').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('verdict').focus({ preventScroll: true }); }
  loadRecs();
}

function render(L) {
  const b = BR[L.bracket - 1];
  $('bNum').textContent = L.bracket; $('bNum').style.color = b.c;
  $('bName').textContent = 'Bracket ' + L.bracket + ': ' + b.name;
  $('bSub').textContent = b.txt;
  // Deciding reasons first; estimates and notes that don't change the bracket go under "Worth mentioning".
  const tagLi = r => `<li><span class="tag" style="background:${BR[r.b - 1].c}">B${r.b}</span><span>${esc(r.t)}</span></li>`;
  const main = L.reasons.filter(r => !r.adv), adv = L.reasons.filter(r => r.adv);
  $('reasons').innerHTML = (main.length ? main : [{ b: L.bracket, t: 'No Game Changers, two-card combos or other limited cards found.' }]).map(tagLi).join('');
  $('advWrap').classList.toggle('hide', !adv.length);
  $('adv').innerHTML = adv.map(tagLi).join('');

  const w = [];
  if (L.total && L.total != 100) w.push(`The list has ${L.total} cards including commanders; a Commander deck has 100.`);
  if (!L.commanders.length) w.push('No commander found. Add it above for EDHREC links, suggestions and combo checks.');
  if (L.banned.length) w.push('Banned in Commander: ' + L.banned.join(', ') + (L.bracket == 1 || $('theme1').checked ? '. At Bracket 1 these are fine if your table agrees.' : '.'));
  if (L.unknown.length) w.push('Not found on Scryfall (check the spelling): ' + L.unknown.join(', ') + '.');
  $('countWarn').innerHTML = w.map(x => `<p class="warn">${esc(x)}</p>`).join('');

  const thumb = n => { const ci = cardInfo.get(E.norm(n)); return ci && safeUrl(ci.img) ? `<img src="${esc(ci.img)}" alt="" loading="lazy">` : ''; };
  const cardLink = n => { const ci = cardInfo.get(E.norm(n)); const u = ci && safeUrl(ci.uri); return u ? `<a href="${esc(u)}" data-card="${esc(n)}" target="_blank" rel="noopener">${esc(n)}</a>` : cardSpan(n); };
  $('gcN').textContent = L.gcs.length + ' of ' + Object.keys(GC).length;
  $('gc').innerHTML = L.gcs.length ? L.gcs.map(g => `<li><span class="nm">${thumb(g.n)}${cardLink(g.n)}</span><em>${g.cat == '?' ? 'Game Changer (per Scryfall)' : g.cat.split('').map(c => GCC[c]).join(', ')}</em></li>`).join('') : '<li class="empty">None</li>';

  $('coN').textContent = L.combos.length || '';
  const comboLink = (text, id) => id ? `<a href="https://commanderspellbook.com/combo/${encodeURIComponent(id)}/" target="_blank" rel="noopener">${text}</a>` : text;
  $('combos').innerHTML = L.combos.length ? L.combos.map(c => `<li><span>${comboLink(cardList([c[0], c[1]], ' + '), c[3])}</span><em>${esc(c[2])}</em></li>`).join('') : '<li class="empty">No two-card combos found</li>';
  $('comboSrc').textContent = sbNote || (proxy ? 'Checked against a built-in list of well-known combos.' : 'Checked against a built-in list of well-known combos. Set up the Commander Spellbook proxy for a complete check.');
  const big = L.bigCombos.slice(0, 12), almostN = sb ? Math.min(8, sb.almost.length) : 0;
  $('moreCombos').classList.toggle('hide', !big.length && !almostN);
  $('bigWrap').classList.toggle('hide', !big.length);
  $('bigCombos').innerHTML = big.map(c => `<li><span>${comboLink([cardList(c.cards, ' + '), ...c.requires.map(esc)].join(' + '), c.id)}</span><em>${esc(c.produces.slice(0, 2).join(', '))}</em></li>`).join('');
  const inDeck = new Set(L.all.map(c => E.norm(c.name)));
  const almost = sb ? sb.almost.slice(0, 8) : [];
  $('almostWrap').classList.toggle('hide', !almost.length);
  $('almost').innerHTML = almost.map(c => {
    const miss = c.cards.filter(n => !inDeck.has(E.norm(n)));
    return `<li><span>${comboLink('Add <strong>' + cardList(miss, ', ') + '</strong> to ' + cardList(c.cards.filter(n => inDeck.has(E.norm(n))), ' + '), c.id)}</span><em>${esc(c.produces.slice(0, 2).join(', '))}</em></li>`;
  }).join('');

  const pct = t => ((10 - t) / 7) * 100;
  $('speed').innerHTML = '<div class="track"></div>' + [[9, 'B1'], [8, 'B2'], [7, 'B3'], [5, 'B4']].map(([t, l]) => `<div class="mk" style="left:${pct(t)}%">${l}\nturn ${t}</div>`).join('') + `<div class="you" style="left:${pct(L.winTurn)}%" title="This deck"></div>`;
  $('speedTxt').innerHTML = `This checker's guess: the deck can threaten a win around <strong>turn ${L.winTurn}</strong>.` + (L.avgMV != null ? ` Average mana value (not counting lands): ${L.avgMV}.` : '');
  $('odds').innerHTML = L.odds ? L.odds.map(o => `<div class="r"><span>By turn ${o.t}</span><div class="t"><i style="width:${(o.p * 100).toFixed(1)}%"></i></div><strong>${Math.round(o.p * 100)}%</strong></div>`).join('') : '<p class="empty">No two-card combo, so no combo odds to show.</p>';

  const grp = (t, a) => `<li><span>${t}</span><em>${a.length ? esc(a.join(', ')) : 'none'}</em></li>`;
  $('other').innerHTML = grp(`Fast mana (${L.fast.length})`, L.fast) + grp(`Ramp (${L.ramp.length})`, L.ramp) + grp(`Tutors (${L.tutors.length})`, L.tutors)
    + (L.extra.length ? grp(`Extra turns (${L.extra.length})`, L.extra) : '') + (L.mld.length ? grp(`Mass land denial (${L.mld.length})`, L.mld) : '');

  const sa = L.salt, lv = ['#5a7a4d', '#8a6d10', '#b5531c', '#d2304a', '#8e1b3a'];
  $('saltCard').classList.toggle('hide', !(sa && sa.rated));
  if (sa && sa.rated) {
  $('saltNum').textContent = sa.total;
  $('saltName').textContent = sa.name;
  $('saltTxt').textContent = sa.txt + (L.total && L.total < 90 ? ` This list has only ${L.total} cards, so a full deck would likely score higher.` : '');
  $('saltBar').innerHTML = E.SALT_LEVELS.map((l, i) => `<div style="background:${lv[i]}" class="${i + 1 == sa.level ? 'on' : ''}"><span>${esc(l.name)}</span></div>`).join('');
  $('saltN').textContent = sa.high.length ? `(${sa.high.length})` : '';
  $('saltCards').innerHTML = sa.high.length
    ? sa.high.map(c => `<li><span class="nm">${thumb(c.n)}${cardLink(c.n)}</span><em class="salt" style="background:${lv[Math.min(4, Math.floor(c.s / 0.75))]}">${c.s.toFixed(2)}</em></li>`).join('')
    : '<li class="empty">No cards scoring 1 or more</li>';
  }

  renderTune();

  // EDHREC pages for this commander, shown under the suggestions.
  const slug = L.commanders.length ? E.edhrecSlug(L.commanders) : '';
  $('links').innerHTML = slug ? `<a href="https://edhrec.com/commanders/${esc(slug)}" target="_blank" rel="noopener">EDHREC commander page</a><a href="https://edhrec.com/combos/${esc(slug)}" target="_blank" rel="noopener">EDHREC combos</a>` : '';
}

function renderTune() {
  const L = last;
  // Update the buttons in place so keyboard focus stays on the one just pressed.
  if (!$('targets').children.length) $('targets').innerHTML = BR.map(x => `<button data-b="${x.n}">${x.n} · ${x.name}</button>`).join('');
  [...$('targets').children].forEach(btn => {
    const on = +btn.dataset.b == target;
    btn.classList.toggle('on', on); btn.style.background = on ? BR[target - 1].c : ''; btn.setAttribute('aria-pressed', on);
  });
  const cuts = E.cutsFor(L, target);
  $('cuts').innerHTML = target > L.bracket ? `<p class="empty">The deck already fits Bracket ${target}. Nothing needs to go.</p>`
    : cuts.length ? cuts.map(c => `<div class="cut"><b>${c.n == c.cards.length ? 'Cut' : 'Cut ' + c.n + ' of'}: ${cardList(c.cards, ', ')}</b>${esc(c.why)}</div>`).join('')
    : `<p class="empty">Nothing to cut: the deck fits Bracket ${target}.</p>`;
  $('aiTarget').textContent = 'Bracket ' + target + ' · ' + BR[target - 1].name;
  renderPrompt();
}

// "Refine with AI": builds a prompt for the user to paste into an AI chat. Nothing is sent from here.
function renderPrompt() {
  if (!last) return;
  $('aiPrompt').value = P.buildPrompt(last, {
    target: target || last.bracket, goal: $('aiGoal').value, budget: $('aiBudget').value,
    swaps: +$('aiSwaps').value, keep: $('aiKeep').value, notes: $('aiNotes').value,
  });
}
['aiGoal', 'aiBudget', 'aiSwaps'].forEach(id => $(id).addEventListener('change', renderPrompt));
['aiKeep', 'aiNotes'].forEach(id => $(id).addEventListener('input', renderPrompt));
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    // Older copy route, for browsers or frames that block the Clipboard API.
    const t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {}
    t.remove();
    return ok;
  }
}
async function copyPrompt() {
  if (await copyText($('aiPrompt').value)) return true;
  $('aiPrompt').closest('details').open = true;
  $('aiPrompt').focus(); $('aiPrompt').select();
  return false;
}

// Share: the deck rides in the link after #, so it never touches a server.
async function shareLink() {
  const packed = await Sh.packDeck({ d: $('deck').value, c: $('cmd').value, t: $('theme1').checked });
  return location.href.split('#')[0] + '#d=' + packed;
}
$('copyLink').onclick = async () => {
  const link = await shareLink();
  $('shareMsg').textContent = await copyText(link) ? 'Link copied. Anyone who opens it sees this list and its check.' : 'Copying was blocked. Copy this link: ' + link;
};
$('copySum').onclick = async () => {
  const text = Sh.summaryText(last, BR, await shareLink());
  $('shareMsg').textContent = await copyText(text) ? 'Summary copied. Paste it in your group chat.' : 'Copying was blocked in this browser.';
};
$('aiCopy').onclick = async () => {
  $('aiMsg').textContent = await copyPrompt() ? 'Copied. Paste it into any AI chat.' : 'Copying was blocked. The prompt is selected below: copy it yourself.';
};
$('aiGemini').onclick = async () => {
  const ok = await copyPrompt();
  window.open('https://gemini.google.com/app', '_blank', 'noopener');
  $('aiMsg').textContent = ok ? 'Copied. In Gemini, click the message box and paste (Ctrl+V, or long-press and Paste on a phone).'
    : 'Copying was blocked. The prompt is selected below: copy it, then paste it into Gemini.';
};

async function loadRecs() {
  const L = last;
  if (!L.commanders.length) { $('recs').innerHTML = '<p class="empty">Add a commander to get suggestions from EDHREC.</p>'; $('recSrc').textContent = ''; return; }
  const key = E.edhrecSlug(L.commanders) + '/' + target, want = run_id + ':' + target;
  loadRecs.want = want;
  $('recs').innerHTML = '<p class="empty">Loading suggestions from EDHREC…</p>';
  try {
    if (!recCache.has(key)) recCache.set(key, await S.edhrecCards(L.commanders, target));
    if (loadRecs.want != want) return;
    const { cards, bracketPage } = recCache.get(key);
    const recs = E.filterRecs(last, cards, target, sfOk ? cardInfo : null, sb ? sb.almost : []);
    const isLand = r => /lands?$/i.test(r.group);
    const spells = recs.filter(r => !isLand(r)).slice(0, 24), lands = recs.filter(isLand).slice(0, 8);
    const li = r => `<li><a href="https://edhrec.com/cards/${encodeURIComponent(r.slug)}" data-card="${esc(r.name)}" target="_blank" rel="noopener">${esc(r.name)}</a><em>${Math.round(r.inclusion * 100)}% of decks${r.note ? ' · ' + esc(r.note) : ''}</em></li>`;
    $('recSrc').textContent = bracketPage ? `EDHREC, ${S.EDHREC_THEME[target]} decks` : 'EDHREC, all decks';
    $('recs').innerHTML = recs.length
      ? (spells.length ? '<ul class="recs">' + spells.map(li).join('') + '</ul>' : '')
        + (lands.length ? '<h4>Lands</h4><ul class="recs">' + lands.map(li).join('') + '</ul>' : '')
        + '<p class="note">Popular cards for this commander that you don\'t run yet that keep you in this bracket.</p>'
      : '<p class="empty">No suggestions fit this bracket.</p>';
  } catch (e) {
    if (loadRecs.want != want) return;
    $('recSrc').textContent = '';
    $('recs').innerHTML = '<p class="empty">EDHREC suggestions could not be loaded for this commander.</p>';
  }
}

$('targets').addEventListener('click', e => {
  const btn = e.target.closest('button[data-b]'); if (!btn) return;
  target = +btn.dataset.b; picked = true; renderTune(); loadRecs();
});

$('rules').innerHTML = '<ul class="reasons">' + BR.map(x => `<li><span class="tag" style="background:${x.c}">B${x.n}</span><span><strong>${x.name}.</strong> ${x.txt}${x.turns ? ` About ${x.turns} turns of setup before someone loses.` : ''}</span></li>`).join('') + '</ul>';

const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ d: $('deck').value, c: $('cmd').value })); } catch (e) {} };
let timer;
$('deck').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, 400); });
$('cmd').addEventListener('change', save);
$('go').onclick = run;
$('theme1').onchange = analyze;
function showResults(on) {
  ['.grid', '#tune', '#ai', '.row.share'].forEach(q => document.querySelector(q).classList.toggle('hide', !on));
}
$('clear').onclick = () => {
  run_id++;   // drop any check still running
  $('deck').value = ''; $('cmd').value = ''; $('theme1').checked = false;
  $('bNum').textContent = '–'; $('bNum').style.color = ''; $('bName').textContent = 'Paste a list to begin'; $('bSub').textContent = '';
  ['reasons', 'adv', 'countWarn', 'status', 'announce'].forEach(id => { $(id).innerHTML = ''; });
  $('advWrap').classList.add('hide'); showResults(false);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  $('deck').focus();
  $('sampleNote').textContent = 'Paste your list, one card per line.';
  try { localStorage.removeItem(STORE); } catch (e) {}
};

async function start() {
  // A shared link wins over the saved list, but isn't saved until you edit it.
  const m = location.hash.match(/^#d=([A-Za-z0-9_-]+)$/);
  const shared = m ? await Sh.unpackDeck(m[1]) : null;
  if (shared) {
    $('deck').value = shared.d; $('cmd').value = shared.c; $('theme1').checked = shared.t;
    $('sampleNote').textContent = 'A shared list. Your own saved list is untouched until you edit this one.';
  } else {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s && s.d) { $('deck').value = s.d; $('cmd').value = s.c || ''; $('sampleNote').textContent = 'Your last list, saved in this browser.'; }
    } catch (e) {}
  }
  if (!$('deck').value) $('deck').value = SAMPLE;
  run();
}
// Hover preview: show the card's picture next to the pointer. Mouse only; phones already see thumbnails.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const peek = document.createElement('img');
  peek.id = 'peek'; peek.alt = ''; peek.setAttribute('aria-hidden', 'true'); peek.hidden = true;
  document.body.appendChild(peek);
  let shown = null;
  const src = n => {
    const ci = cardInfo.get(E.norm(n));
    return safeUrl(ci && ci.big) || 'https://api.scryfall.com/cards/named?format=image&version=normal&exact=' + encodeURIComponent(n);
  };
  const place = e => {
    const w = 244, h = 340, pad = 16;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > innerWidth) x = e.clientX - w - pad;
    if (y + h > innerHeight) y = Math.max(4, innerHeight - h - 4);
    peek.style.left = x + 'px'; peek.style.top = y + 'px';
  };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-card]');
    if (!el) { if (shown) { peek.hidden = true; shown = null; } return; }
    if (el.dataset.card !== shown) { shown = el.dataset.card; peek.src = src(shown); }
    peek.hidden = false; place(e);
  });
  document.addEventListener('mousemove', e => { if (shown) place(e); });
  peek.addEventListener('error', () => { peek.hidden = true; });
})();

start();
})();

