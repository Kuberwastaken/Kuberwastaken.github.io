#!/usr/bin/env node
/**
 * Run the relay (worker.js) with plain Node 18+: no dependencies.
 *   node relay/node.mjs            # http://localhost:8787
 *   PORT=9000 node relay/node.mjs
 * For a public relay put it behind HTTPS (Tailscale Funnel, Caddy, nginx…).
 */
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import worker from './worker.js';

const PORT = Number(process.env.PORT || 8787);
const env = {
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '',
  REQUIRE_ORIGIN: process.env.REQUIRE_ORIGIN || 'true',
};

createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host || 'localhost'}${req.url}`;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
      else if (v !== undefined) headers.set(k, v);
    }
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const request = new Request(url, {
      method: req.method,
      headers,
      body: hasBody ? Readable.toWeb(req) : undefined,
      duplex: hasBody ? 'half' : undefined,
    });
    const response = await worker.fetch(request, env);
    const out = {};
    response.headers.forEach((v, k) => { out[k] = v; });
    res.writeHead(response.status, response.statusText, out);
    if (!response.body) return res.end();
    const reader = response.body.getReader();
    req.on('close', () => reader.cancel().catch(() => {}));
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
    res.end();
  } catch (err) {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' });
    res.end(`relay error: ${err?.message || err}`);
  }
}).listen(PORT, () => console.log(`kuber.studio relay on http://localhost:${PORT}`));
