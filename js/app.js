/* Page wiring for MTG Bracket Checker. Analysis lives in engine.js. */
(function () {
const { BR, GCC } = window.BracketData;
const E = window.BracketEngine;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORE = 'mtgbc';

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

let last = null;

function run() {
  last = E.analyze($('deck').value, { commander: $('cmd').value, themeFirst: $('theme1').checked });
  render(last);
}

function render(L) {
  const b = BR[L.bracket - 1];
  $('bNum').textContent = L.bracket; $('bNum').style.color = b.c;
  $('bName').textContent = 'Bracket ' + L.bracket + ': ' + b.name;
  $('bSub').textContent = b.txt;
  $('ladder').innerHTML = BR.map(x => `<div class="${x.n == L.bracket ? 'hit' : ''}" style="${x.n == L.bracket ? 'background:' + x.c : ''}"><b>${x.n}</b><span>${x.name}</span></div>`).join('');
  const rs = L.reasons.length ? L.reasons : [{ b: L.bracket, t: 'No restricted cards found.' }];
  $('reasons').innerHTML = rs.map(r => `<li><span class="tag" style="background:${BR[r.b - 1].c}">B${r.b}</span><span>${esc(r.t)}</span></li>`).join('');

  const w = [];
  if (L.total && L.total != 100) w.push(`The list has ${L.total} cards including commanders; a Commander deck has 100.`);
  if (!L.commanders.length) w.push('No commander found. Add it above for EDHREC links and combo checks.');
  if (L.banned.length) w.push('Probably banned in Commander (check the current banned list): ' + L.banned.join(', ') + '.');
  $('countWarn').innerHTML = w.map(x => `<p class="warn">${esc(x)}</p>`).join('');

  $('gcN').textContent = L.gcs.length + ' of ' + Object.keys(window.BracketData.GC).length;
  $('gc').innerHTML = L.gcs.length ? L.gcs.map(g => `<li><span>${esc(g.n)}</span><em>${g.cat.split('').map(c => GCC[c]).join(', ')}</em></li>`).join('') : '<li class="empty">None</li>';
  $('coN').textContent = L.combos.length || '';
  $('combos').innerHTML = L.combos.length ? L.combos.map(c => `<li><span>${esc(c[0])} + ${esc(c[1])}</span><em>${esc(c[2])}</em></li>`).join('') : '<li class="empty">None of the known combos found</li>';

  const pct = t => ((10 - t) / 7) * 100;
  $('speed').innerHTML = '<div class="track"></div>' + [[9, 'B1'], [8, 'B2'], [7, 'B3'], [5, 'B4']].map(([t, l]) => `<div class="mk" style="left:${pct(t)}%">${l} · T${t}</div>`).join('') + `<div class="you" style="left:${pct(L.winTurn)}%" title="This deck"></div>`;
  $('speedTxt').innerHTML = `Rough estimate: this deck can threaten a win around <strong>turn ${L.winTurn}</strong>, based on ${L.fast.length} fast mana, ${L.ramp.length} known ramp pieces, ${L.tutors.length} tutors and ${L.combos.length} combos.`;
  $('odds').innerHTML = L.odds ? L.odds.map(o => `<div class="r"><span>By turn ${o.t}</span><div class="t"><i style="width:${(o.p * 100).toFixed(1)}%"></i></div><strong>${Math.round(o.p * 100)}%</strong></div>`).join('') : '<p class="empty">No known combo, so no combo odds to show.</p>';

  const grp = (t, a) => `<li><span>${t}</span><em>${a.length ? esc(a.join(', ')) : 'none'}</em></li>`;
  $('other').innerHTML = grp(`Extra turns (${L.extra.length})`, L.extra) + grp(`Mass land denial (${L.mld.length})`, L.mld) + grp(`Tutors (${L.tutors.length})`, L.tutors) + grp(`Fast mana (${L.fast.length})`, L.fast) + grp(`Known ramp (${L.ramp.length})`, L.ramp);

  const links = [];
  if (L.commanders.length) {
    const slug = E.edhrecSlug(L.commanders);
    links.push([`https://edhrec.com/commanders/${slug}`, 'EDHREC commander page']);
    links.push([`https://edhrec.com/combos/${slug}`, 'EDHREC combos for this commander']);
  }
  links.push(['https://commanderspellbook.com/find-my-combos/', 'Commander Spellbook: find my combos']);
  links.push(['https://scryfall.com/search?q=is%3Agamechanger', 'All Game Changers on Scryfall']);
  links.push(['https://manabox.app/', 'ManaBox']);
  $('links').innerHTML = links.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('') + '<button id="copyMB">Copy list for ManaBox / Spellbook</button><span id="copyMsg" class="note"></span>';
  $('copyMB').onclick = async () => {
    try { await navigator.clipboard.writeText(E.exportList(L)); $('copyMsg').textContent = 'Copied.'; }
    catch (e) { $('copyMsg').textContent = 'Copy was blocked; select the list above and copy it.'; }
  };
}

$('rules').innerHTML = '<ul class="reasons">' + BR.map(x => `<li><span class="tag" style="background:${x.c}">B${x.n}</span><span><strong>${x.name}.</strong> ${x.txt}${x.turns ? ` About ${x.turns} turns of setup before someone loses.` : ''}</span></li>`).join('') + '</ul>';

const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ d: $('deck').value, c: $('cmd').value })); } catch (e) {} };
let timer;
$('deck').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, 400); });
$('cmd').addEventListener('change', save);
$('go').onclick = run;
$('theme1').onchange = run;
$('clear').onclick = () => {
  $('deck').value = ''; $('cmd').value = '';
  $('sampleNote').textContent = 'Paste your list, one card per line.';
  try { localStorage.removeItem(STORE); } catch (e) {}
};

try {
  const s = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (s && s.d) { $('deck').value = s.d; $('cmd').value = s.c || ''; $('sampleNote').textContent = 'Your last list, saved in this browser.'; }
} catch (e) {}
if (!$('deck').value) $('deck').value = SAMPLE;
run();
})();
