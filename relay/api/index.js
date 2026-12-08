// Movement Screen sync relay (Vercel Edge Function; same logic as msapp/sync-worker.js).
// Phones send screens here with no key; the relay keeps the GitHub key and writes to the private repo.
// Secrets (Vercel → Project → Settings → Environment Variables, never in this file): GH_TOKEN (GitHub key, Contents read/write on the data repo), CLUB_PIN (Dashboard PIN).
const REPO = 'Kalombo1/movement-screen-data';
const ORIGINS = ['https://www.crunchpembrokepines.club', 'https://crunchpembrokepines.club'];
const MAX = 4 * 1024 * 1024; // Vercel request limit is 4.5 MB
const PATH_RE = /^(screens|practice)\/[A-Za-z0-9-]{6,80}\.json$/;
let treeCache = { t: 0, map: null };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-Club-Pin',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
function json(req, body, status) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });
}
async function gh(env, path, opt) {
  const o = opt || {};
  const r = await fetch('https://api.github.com/repos/' + REPO + path, {
    method: o.method || 'GET',
    headers: {
      Authorization: 'Bearer ' + env.GH_TOKEN,
      Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'movement-screen-sync',
      ...(o.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: o.body ? JSON.stringify(o.body) : undefined,
  });
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return o.raw ? r.text() : r.json();
}
async function tree(env, fresh) {
  if (!fresh && treeCache.map && Date.now() - treeCache.t < 20000) return treeCache.map;
  const t = await gh(env, '/git/trees/HEAD?recursive=1');
  const map = {};
  for (const f of t.tree || []) if (f.type === 'blob' && PATH_RE.test(f.path)) map[f.path] = f.sha;
  treeCache = { t: Date.now(), map };
  return map;
}
function b64(str) {
  const u = new TextEncoder().encode(str); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
function pinOk(req, env) {
  const p = req.headers.get('X-Club-Pin') || '';
  return !!env.CLUB_PIN && p.length > 0 && p === env.CLUB_PIN;
}

export const config = { runtime: 'edge' };
const worker = {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    if (origin && !ORIGINS.includes(origin)) return json(req, { error: 'origin' }, 403);
    try {
      // Save one screen (any club device, no key).
      if (url.pathname === '/put' && req.method === 'POST') {
        const len = +(req.headers.get('Content-Length') || 0);
        if (len > MAX) return json(req, { error: 'too big' }, 413);
        const txt = await req.text();
        if (txt.length > MAX) return json(req, { error: 'too big' }, 413);
        const pk = JSON.parse(txt);
        if (!pk || pk.type !== 'cpp-movement-screen' || !['screens', 'practice'].includes(pk.col) || !pk.rec || typeof pk.rec !== 'object') return json(req, { error: 'bad' }, 400);
        const path = pk.col + '/' + pk.id + '.json';
        if (!PATH_RE.test(path)) return json(req, { error: 'bad id' }, 400);
        const map = await tree(env);
        const put = sha => gh(env, '/contents/' + path, { method: 'PUT', body: { message: (pk.col === 'practice' ? 'Practice ' : 'Screen ') + pk.id, content: b64(txt), ...(sha ? { sha } : {}) } });
        let res;
        try { res = await put(map[path]); }
        catch (e) {
          if (e.status !== 409 && e.status !== 422) throw e;
          let sha; try { sha = (await gh(env, '/contents/' + path)).sha; } catch (x) {}
          res = await put(sha);
        }
        const sha = res && res.content && res.content.sha;
        if (treeCache.map && sha) treeCache.map[path] = sha;
        return json(req, { ok: true, sha });
      }
      // Current versions of screens this device already knows (no key: only for ids the device sends).
      if (url.pathname === '/shas' && req.method === 'POST') {
        const body = JSON.parse(await req.text() || '{}');
        const paths = (body.paths || []).filter(p => PATH_RE.test(p)).slice(0, 2000);
        const map = await tree(env), out = {};
        for (const p of paths) if (map[p]) out[p] = map[p];
        return json(req, { shas: out });
      }
      // One screen this device knows by its id.
      if (url.pathname === '/one' && req.method === 'GET') {
        const p = url.searchParams.get('path') || '';
        if (!PATH_RE.test(p)) return json(req, { error: 'bad' }, 400);
        const txt = await gh(env, '/contents/' + p, { raw: true });
        return new Response(txt, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });
      }
      // Dashboard computer: everything, with the club PIN.
      if (url.pathname === '/all' && req.method === 'GET') {
        if (!pinOk(req, env)) return json(req, { error: 'pin' }, 401);
        return json(req, { shas: await tree(env, url.searchParams.get('fresh') === '1') });
      }
      if (url.pathname === '/check' && req.method === 'GET') {
        return json(req, { ok: true, pin: pinOk(req, env) });
      }
      return json(req, { error: 'not found' }, 404);
    } catch (e) {
      return json(req, { error: 'storage', status: e.status || 0 }, 502);
    }
  },
};
export default function handler(req) {
  const u = new URL(req.url);
  const p = u.searchParams.get('__p');
  if (p !== null) { u.pathname = '/' + p; u.searchParams.delete('__p'); req = new Request(u, req); }
  return worker.fetch(req, { GH_TOKEN: process.env.GH_TOKEN, CLUB_PIN: process.env.CLUB_PIN });
}
