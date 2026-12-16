/*
 * Share links and table summaries. A share link carries the whole deck in the
 * URL after #, compressed, so nothing is stored on a server.
 */
(function (root) {
const B = (typeof module !== 'undefined' && module.exports) ? null : root.BracketData;

const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };

async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** {d: decklist, c: commander, t: theme-first} -> short string for the URL hash. */
async function packDeck(deck) {
  const raw = new TextEncoder().encode(JSON.stringify(deck));
  if (typeof CompressionStream == 'undefined') return 'u' + b64u(raw);
  return 'z' + b64u(await pipe(raw, new CompressionStream('deflate-raw')));
}

/** Reverse of packDeck. Returns null for anything it can't read. */
async function unpackDeck(str) {
  try {
    let bytes = unb64u(String(str).slice(1));
    if (str[0] == 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (str[0] != 'u') return null;
    const v = JSON.parse(new TextDecoder().decode(bytes));
    return v && typeof v.d == 'string' ? { d: v.d.slice(0, 20000), c: String(v.c || '').slice(0, 200), t: !!v.t } : null;
  } catch (e) { return null; }
}

/** Plain-text summary to paste in a group chat before a game. */
function summaryText(L, BR, link) {
  const b = BR[L.bracket - 1], lines = [];
  lines.push(`${L.commanders.length ? L.commanders.join(' + ') : 'My deck'}: Bracket ${L.bracket} (${b.name})`);
  lines.push(`Game Changers (${L.gcs.length}): ${L.gcs.length ? L.gcs.map(g => g.n).join(', ') : 'none'}`);
  if (L.combos.length) lines.push(`Two-card combos: ${L.combos.map(c => c[0] + ' + ' + c[1]).join('; ')}`);
  if (L.extra.length) lines.push(`Extra turns: ${L.extra.join(', ')}`);
  if (L.mld.length) lines.push(`Mass land denial: ${L.mld.join(', ')}`);
  if (L.salt && L.salt.rated) lines.push(`Salt: ${L.salt.total} (${L.salt.name})` + (L.salt.high.length ? `; saltiest: ${L.salt.high.slice(0, 3).map(c => c.n).join(', ')}` : ''));
  if (link) lines.push(`Full list and check: ${link}`);
  return lines.join('\n');
}

const API = { packDeck, unpackDeck, summaryText };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.BracketShare = API;
})(this);
