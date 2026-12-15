/*
 * Commander Spellbook proxy for MTG Bracket Checker.
 * Commander Spellbook's API doesn't send CORS headers, so a web page on another
 * site can't call it directly. This Cloudflare Worker forwards two endpoints and
 * adds those headers. Set ALLOWED_ORIGINS (comma-separated) to your site's origin.
 */
const UPSTREAM = 'https://backend.commanderspellbook.com';
const PATHS = new Set(['/find-my-combos', '/estimate-bracket']);
const MAX_BODY = 64 * 1024;

export default {
  async fetch(request, env = {}, ctx, fetchFn = fetch) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
    const allowOrigin = allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : '';
    const cors = {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    if (allowOrigin) cors['Access-Control-Allow-Origin'] = allowOrigin;
    const path = new URL(request.url).pathname.replace(/\/+$/, '');

    if (!PATHS.has(path)) return new Response('Not found', { status: 404, headers: cors });
    if (!allowOrigin) return new Response('Origin not allowed', { status: 403, headers: cors });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

    const body = await request.text();
    if (body.length > MAX_BODY) return new Response('Deck too large', { status: 413, headers: cors });
    try { JSON.parse(body); } catch { return new Response('Body must be JSON', { status: 400, headers: cors }); }

    const up = await fetchFn(UPSTREAM + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'MTGBracketChecker-proxy/1.0' },
      body,
    });
    return new Response(up.body, {
      status: up.status,
      headers: { ...cors, 'Content-Type': up.headers.get('Content-Type') || 'application/json' },
    });
  },
};
