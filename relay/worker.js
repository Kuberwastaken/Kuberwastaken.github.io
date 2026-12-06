/**
 * kuber.studio relay — the few requests a browser is not allowed to make.
 *
 * The site is static. It calls npm, GitHub's API, CDNs, and Anthropic/OpenAI
 * (with API keys) directly. This relay only carries:
 *   /api/anthropic/…     Claude API with a subscription token (Anthropic refuses
 *                         subscription tokens on browser requests)
 *   /api/platform/…      Claude sign-in token exchange / refresh
 *   /api/mcp-proxy/…     Claude's hosted MCP servers
 *   /api/chatgpt/…       Codex on a ChatGPT plan (chatgpt.com/backend-api)
 *   /api/github-login/…  GitHub one-time-code login (two endpoints only)
 *   /git-proxy/<host>/…  git smart-HTTP (clone/fetch/push) for GitHub, GitLab, Codeberg, Bitbucket
 *   /oauth/callback      OAuth popup page that posts the code back to the site
 *
 * Plain fetch handler, so the same file runs as a Cloudflare Worker, on Deno
 * Deploy, or under Node (relay/node.mjs). Nothing is stored or logged beyond
 * the platform's own request logs.
 */

const TARGETS = {
  anthropic: 'https://api.anthropic.com',
  platform: 'https://platform.claude.com',
  'mcp-proxy': 'https://mcp-proxy.anthropic.com',
  chatgpt: 'https://chatgpt.com',
  'github-login': 'https://github.com',
};

// Only these paths, POST only.
const ALLOWED_PATHS = {
  'github-login': ['/login/device/code', '/login/oauth/access_token'],
  platform: ['/v1/oauth/token'],
};
const PATH_PREFIXES = {
  chatgpt: ['/backend-api/codex/', '/backend-api/wham/'],
};

const GIT_HOSTS = new Set(['github.com', 'gitlab.com', 'codeberg.org', 'bitbucket.org', 'gist.github.com']);
const GIT_PATH = /\/(info\/refs|git-upload-pack|git-receive-pack)$/;

const DEFAULT_ALLOWED_ORIGINS = [
  'https://kuber.studio',
  'https://www.kuber.studio',
  'https://kuberwastaken.github.io',
];
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const SKIP_REQUEST_HEADERS = new Set([
  'host', 'connection', 'keep-alive', 'transfer-encoding', 'accept-encoding', 'content-length',
  'origin', 'referer', 'cookie', 'sec-fetch-dest', 'sec-fetch-mode', 'sec-fetch-site', 'sec-fetch-user',
  'sec-ch-ua', 'sec-ch-ua-mobile', 'sec-ch-ua-platform', 'priority',
  'anthropic-dangerous-direct-browser-access', 'user-agent',
  'cf-connecting-ip', 'cf-ipcountry', 'cf-ray', 'cf-visitor', 'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip',
]);
const SKIP_RESPONSE_HEADERS = new Set([
  'content-encoding', 'content-length', 'transfer-encoding', 'connection', 'set-cookie',
  'www-authenticate', // a 401 with this makes the browser show a native login box
  'strict-transport-security', 'content-security-policy', 'alt-svc', 'report-to', 'nel',
]);

function allowedOrigin(origin, env) {
  if (!origin) return null;
  const extra = String(env?.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (DEFAULT_ALLOWED_ORIGINS.includes(origin) || extra.includes(origin)) return origin;
  if (LOCAL_ORIGIN.test(origin)) return origin;
  return null;
}

function cors(origin, request) {
  const h = new Headers();
  if (origin) {
    h.set('access-control-allow-origin', origin);
    h.set('vary', 'Origin, Access-Control-Request-Headers');
  }
  h.set('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  h.set('access-control-allow-headers', request.headers.get('access-control-request-headers') || '*');
  h.set('access-control-expose-headers', 'x-request-id, request-id, retry-after, mcp-session-id, anthropic-ratelimit-requests-remaining, anthropic-ratelimit-tokens-remaining, x-codex-primary-used-percent, x-codex-secondary-used-percent');
  h.set('access-control-max-age', '86400');
  // Chrome's private-network preflight (site on https → relay on localhost in dev)
  if (request.headers.get('access-control-request-private-network')) h.set('access-control-allow-private-network', 'true');
  return h;
}

function text(status, body, headers) {
  const h = new Headers(headers);
  h.set('content-type', 'text/plain; charset=utf-8');
  return new Response(body, { status, headers: h });
}

async function forward(request, url, origin, { userAgent, onlyContentType = false } = {}) {
  const headers = new Headers();
  for (const [k, v] of request.headers) {
    if (!SKIP_REQUEST_HEADERS.has(k.toLowerCase())) headers.set(k, v);
  }
  if (userAgent) headers.set('user-agent', userAgent);
  const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer();
  const upstream = await fetch(url, { method: request.method, headers, body, redirect: 'follow' });
  const out = cors(origin, request);
  for (const [k, v] of upstream.headers) {
    const key = k.toLowerCase();
    if (onlyContentType ? key === 'content-type' : !SKIP_RESPONSE_HEADERS.has(key)) out.set(k, v);
  }
  if ((upstream.headers.get('content-type') || '').includes('text/event-stream')) {
    out.set('cache-control', 'no-cache');
    out.set('x-accel-buffering', 'no');
  }
  // Body streams straight through (SSE from Claude/Codex arrives as it's produced)
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
}

function oauthCallbackPage(url) {
  const params = Object.fromEntries(url.searchParams.entries());
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Signing in…</title>
<style>body{background:#000;color:#ffebcd;font:15px "Geist Mono",ui-monospace,monospace;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}</style>
</head><body><p id="m">Signing in…</p><script>
(function(){var p=${JSON.stringify(params).replace(/</g, '\\u003c')};var m=document.getElementById('m');
if(window.opener){window.opener.postMessage({type:'kuber-oauth-callback',code:p.code||'',state:p.state||'',port:p.port||'',params:p},'*');
m.textContent='Signed in. You can close this tab.';setTimeout(function(){window.close()},800);}
else{m.textContent='Open this from kuber.studio to finish signing in.';}})();
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = allowedOrigin(request.headers.get('origin'), env);
    const path = url.pathname;

    if (path === '/health') return text(200, 'ok', cors(origin, request));
    if (path === '/oauth/callback') return oauthCallbackPage(url);

    // Browser-only relay: requests must come from the site (or localhost in dev).
    if (request.headers.get('origin') && !origin) return text(403, 'origin not allowed');
    if (!request.headers.get('origin') && env?.REQUIRE_ORIGIN !== 'false') return text(403, 'origin required');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin, request) });

    try {
      // Stateful routes (ssh / scp / remote handshakes, seed sharing, group
      // channels) go to the KuberState Durable Object.
      const statePath = path.replace(/^\/signal(?=\/)/, '');
      if (/^\/(offer|answer)(\/|$)/.test(statePath) || statePath === '/api/seed' || /^\/api\/seed\/[a-z0-9]{4,16}$/.test(statePath) || /^\/channel\/[a-f0-9]{1,64}$/.test(statePath)) {
        if (!env?.STATE) return text(501, 'state storage not configured', cors(origin, request));
        const stub = env.STATE.get(env.STATE.idFromName('global'));
        const inner = new URL(request.url);
        inner.pathname = statePath;
        const res = await stub.fetch(new Request(inner.toString(), request));
        if (res.status === 101) return res; // websocket upgrade
        const h = cors(origin, request);
        for (const [k, v] of res.headers) h.set(k, v);
        return new Response(res.body, { status: res.status, headers: h });
      }

      if (path.startsWith('/api/')) {
        const rest = path.slice(5);
        const slash = rest.indexOf('/');
        const target = slash === -1 ? rest : rest.slice(0, slash);
        const sub = slash === -1 ? '/' : rest.slice(slash);
        const base = TARGETS[target];
        if (!base) return text(404, `unknown target: ${target}`, cors(origin, request));
        const allowed = ALLOWED_PATHS[target];
        if (allowed && (!allowed.includes(sub) || request.method !== 'POST')) {
          return text(403, `not allowed: ${request.method} ${target}${sub}`, cors(origin, request));
        }
        const prefixes = PATH_PREFIXES[target];
        if (prefixes && !prefixes.some((p) => sub.startsWith(p))) {
          return text(403, `not allowed: ${target}${sub}`, cors(origin, request));
        }
        const dest = new URL(sub + url.search, base);
        const ua = target === 'chatgpt' ? 'codex_cli_rs/0.0.0 (kuber.studio)' : 'claude-cli/2.1.112 (external, cli)';
        return await forward(request, dest, origin, { userAgent: ua, onlyContentType: target === 'github-login' });
      }

      if (path.startsWith('/git-proxy/')) {
        // isomorphic-git sends /git-proxy/github.com/owner/repo.git/info/refs?service=…
        let target = request.url.slice(request.url.indexOf('/git-proxy/') + '/git-proxy/'.length);
        target = target.replace(/^https?:\/\/?/, '');
        const dest = new URL('https://' + target);
        if (!GIT_HOSTS.has(dest.hostname)) return text(403, `git host not allowed: ${dest.hostname}`, cors(origin, request));
        if (!GIT_PATH.test(dest.pathname)) return text(403, 'only git smart-HTTP paths are relayed', cors(origin, request));
        return await forward(request, dest, origin, { userAgent: 'git/2.45.0' });
      }
    } catch (err) {
      return text(502, `relay error: ${err && err.message ? err.message : err}`, cors(origin, request));
    }

    return text(404, 'kuber.studio relay', cors(origin, request));
  },
};

/**
 * KuberState: the relay's only storage, a single SQLite-backed Durable Object.
 *  - WebRTC handshake codes for ssh / scp / remote (5 minutes)
 *  - shared seeds: gzipped workspace snapshots, 512 KB max, removed after
 *    60 days without a visit, 200 uploads per IP per month
 *  - /channel/<id> websocket rooms for `group` (broadcast to the other members)
 */
const OFFER_TTL = 5 * 60 * 1000;
const SEED_MAX = 512 * 1024;
const SEED_TTL = 60 * 24 * 60 * 60 * 1000;
const SEED_RATE = 200;

export class KuberState {
  constructor(state) {
    this.state = state;
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS offers (code TEXT PRIMARY KEY, data TEXT, created INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS seeds (id TEXT PRIMARY KEY, body BLOB, created INTEGER, visited INTEGER, ip TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS seed_rate (ip TEXT PRIMARY KEY, count INTEGER, reset INTEGER)`);
  }

  json(status, obj) {
    return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
  }

  getOffer(code) {
    const row = this.sql.exec(`SELECT data, created FROM offers WHERE code = ?`, code).toArray()[0];
    if (!row) return null;
    if (Date.now() - row.created > OFFER_TTL) { this.sql.exec(`DELETE FROM offers WHERE code = ?`, code); return null; }
    return JSON.parse(row.data);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    await this.ensureAlarm();

    if (path.startsWith('/channel/')) return this.channel(request, path.slice(9));

    // POST /offer {code, offer, candidates}
    if (path === '/offer' && request.method === 'POST') {
      const data = await request.json().catch(() => null);
      if (!data?.code || !data?.offer || String(data.code).length > 64) return this.json(400, { error: 'Missing code or offer' });
      const entry = { offer: data.offer, candidates: data.candidates || [], answer: null, answerCandidates: null };
      this.sql.exec(`INSERT OR REPLACE INTO offers (code, data, created) VALUES (?, ?, ?)`, String(data.code), JSON.stringify(entry), Date.now());
      return this.json(200, { ok: true });
    }
    let m = path.match(/^\/offer\/([^/]{1,64})$/);
    if (m && request.method === 'GET') {
      const entry = this.getOffer(decodeURIComponent(m[1]));
      return entry ? this.json(200, { offer: entry.offer, candidates: entry.candidates }) : this.json(404, { error: 'Not found' });
    }
    // POST /answer/:code or POST /answer {code, answer, candidates}; GET /answer/:code polls
    m = path.match(/^\/answer(?:\/([^/]{1,64}))?$/);
    if (m) {
      if (request.method === 'POST') {
        const data = await request.json().catch(() => ({}));
        const code = m[1] ? decodeURIComponent(m[1]) : String(data.code || '');
        const entry = this.getOffer(code);
        if (!entry) return this.json(404, { error: 'Not found' });
        entry.answer = data.answer;
        entry.answerCandidates = data.candidates || [];
        this.sql.exec(`UPDATE offers SET data = ? WHERE code = ?`, JSON.stringify(entry), code);
        return this.json(200, { ok: true });
      }
      if (request.method === 'GET' && m[1]) {
        const entry = this.getOffer(decodeURIComponent(m[1]));
        if (!entry) return this.json(200, { expired: true });
        if (entry.answer) return this.json(200, { answer: entry.answer, candidates: entry.answerCandidates });
        return this.json(200, { waiting: true });
      }
    }

    // POST /api/seed (gzipped body) → {id, url}
    if (path === '/api/seed' && request.method === 'POST') {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const now = Date.now();
      const rate = this.sql.exec(`SELECT count, reset FROM seed_rate WHERE ip = ?`, ip).toArray()[0];
      const count = rate && rate.reset > now ? rate.count : 0;
      if (count >= SEED_RATE) return this.json(429, { error: `Rate limit exceeded (${SEED_RATE}/month)` });
      const body = new Uint8Array(await request.arrayBuffer());
      if (body.length > SEED_MAX) return this.json(413, { error: 'Seed too large (max 512KB)' });
      const id = [...crypto.getRandomValues(new Uint8Array(6))].map((b) => (b % 36).toString(36)).join('').padEnd(8, '0').slice(0, 8);
      this.sql.exec(`INSERT INTO seeds (id, body, created, visited, ip) VALUES (?, ?, ?, ?, ?)`, id, body, now, now, ip);
      this.sql.exec(`INSERT OR REPLACE INTO seed_rate (ip, count, reset) VALUES (?, ?, ?)`, ip, count + 1, rate && rate.reset > now ? rate.reset : now + 30 * 24 * 60 * 60 * 1000);
      return this.json(200, { id, url: `/#/seed/${id}` });
    }
    m = path.match(/^\/api\/seed\/([a-z0-9]{4,16})$/);
    if (m && request.method === 'GET') {
      const row = this.sql.exec(`SELECT body FROM seeds WHERE id = ?`, m[1]).toArray()[0];
      if (!row) return this.json(404, { error: 'Seed not found' });
      this.sql.exec(`UPDATE seeds SET visited = ? WHERE id = ?`, Date.now(), m[1]);
      return new Response(row.body, { headers: { 'content-type': 'application/octet-stream' } });
    }

    return this.json(404, { error: 'Unknown endpoint' });
  }

  // Group rooms: hibernatable websockets tagged with the channel id
  channel(request, channelId) {
    if (request.headers.get('upgrade') !== 'websocket') return this.json(426, { error: 'websocket required' });
    const pair = new WebSocketPair();
    this.state.acceptWebSocket(pair[1], [channelId]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  webSocketMessage(ws, message) {
    const msg = typeof message === 'string' ? message : new TextDecoder().decode(message);
    if (msg.length > 16384) return;
    const [channelId] = this.state.getTags(ws);
    for (const peer of this.state.getWebSockets(channelId)) {
      if (peer !== ws) { try { peer.send(msg); } catch {} }
    }
  }

  webSocketClose(ws, code) { try { ws.close(code, 'closed'); } catch {} }

  async ensureAlarm() {
    if ((await this.state.storage.getAlarm()) == null) await this.state.storage.setAlarm(Date.now() + 6 * 60 * 60 * 1000);
  }

  async alarm() {
    const now = Date.now();
    this.sql.exec(`DELETE FROM offers WHERE created < ?`, now - OFFER_TTL);
    this.sql.exec(`DELETE FROM seeds WHERE visited < ?`, now - SEED_TTL);
    this.sql.exec(`DELETE FROM seed_rate WHERE reset < ?`, now);
    await this.state.storage.setAlarm(now + 6 * 60 * 60 * 1000);
  }
}
