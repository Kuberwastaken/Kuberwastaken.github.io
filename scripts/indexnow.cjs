// Tells Bing and the other IndexNow engines which kuber.studio pages changed.
// Run by .github/workflows/indexnow.yml; nothing to install.
//
//   node scripts/indexnow.cjs <state.json> [--dry-run]
//
// Covers every page in the sitemaps robots.txt lists, which includes sites from
// other repos under kuber.studio (the blog, picogpt, math-gambling…). IndexNow
// wants real changes only, so each page's text is hashed and compared with the
// last run; asset names and build dates don't count. Subdomains are separate
// hosts with their own key file (gta.kuber.studio has its own setup).

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const HOST = 'kuber.studio';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const [stateFile, ...flags] = process.argv.slice(2);
const dryRun = flags.includes('--dry-run');
if (!stateFile) { console.error('usage: node scripts/indexnow.cjs <state.json> [--dry-run]'); process.exit(2); }

// The key is public by design: the engines read it from kuber.studio/<key>.txt
const KEY = fs.readdirSync(path.join(__dirname, '../public')).map(f => /^([0-9a-f]{32})\.txt$/.exec(f)?.[1]).find(Boolean);

async function get(url) {
  const fresh = new URL(url);
  fresh.searchParams.set('indexnow', Date.now()); // skip the CDN cache right after a deploy
  for (let attempt = 1; ; attempt++) {
    try {
      const resp = await fetch(fresh, { signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'kuber.studio-indexnow' } });
      if (resp.status < 500 && resp.status !== 429) return { status: resp.status, body: await resp.text() };
      throw new Error(`HTTP ${resp.status}`);
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise(r => setTimeout(r, attempt * 2000));
    }
  }
}

/** What a reader or search engine sees: title, description and text. */
function contentHash(html) {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '';
  const description = /<meta[^>]+name="description"[^>]*>/i.exec(html)?.[0] || '';
  const body = html.replace(/<head[\s\S]*?<\/head>/i, '')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
  return crypto.createHash('sha256').update([title, description, body].join('\n').replace(/\s+/g, ' ')).digest('hex').slice(0, 16);
}

async function listPages() {
  const robots = await get(`https://${HOST}/robots.txt`);
  const sitemaps = [...robots.body.matchAll(/^Sitemap:\s*(\S+)/gim)].map(m => m[1]);
  if (!sitemaps.length) throw new Error('robots.txt lists no sitemaps');
  const pages = new Set();
  for (const sitemap of sitemaps) {
    const { status, body } = await get(sitemap);
    // Stop rather than mistake a broken sitemap for a lot of deleted pages
    if (status !== 200 || !body.includes('<urlset')) throw new Error(`${sitemap}: HTTP ${status}, not a sitemap`);
    for (const m of body.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const url = m[1].trim().replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      if (new URL(url).host === HOST) pages.add(url);
    }
  }
  return [...pages];
}

async function main() {
  if (!KEY) throw new Error('no IndexNow key file in public/');
  const keyFile = await get(`https://${HOST}/${KEY}.txt`);
  if (keyFile.status !== 200 || keyFile.body.trim() !== KEY) throw new Error(`key file not live yet (HTTP ${keyFile.status})`);

  const before = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
  const pages = await listPages();
  const after = {};
  const changed = [];

  const queue = [...new Set([...pages, ...Object.keys(before)])];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let url; (url = queue.shift());) {
      try {
        const { status, body } = await get(url);
        if (status === 200 && pages.includes(url)) {
          after[url] = contentHash(body);
          if (after[url] !== before[url]) changed.push(url);
        } else if (status === 404 || status === 410) {
          if (before[url]) changed.push(url); // removed since last time: have it dropped
          else console.warn(`⚠️ in a sitemap but HTTP ${status}: ${url}`);
        }
      } catch (e) {
        console.warn(`⚠️ skipped ${url}: ${e.message}`);
        if (before[url]) after[url] = before[url];
      }
    }
  }));

  console.log(`${pages.length} pages, ${changed.length} changed`);
  changed.sort().forEach(u => console.log(`  ${u}`));
  if (dryRun) return;

  if (changed.length) {
    const resp = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: changed.map(u => new URL(u).href) }),
    });
    // 200: accepted, 202: accepted while they check the key. Otherwise keep the old
    // state so the next run tries these pages again.
    if (resp.status !== 200 && resp.status !== 202) throw new Error(`IndexNow answered HTTP ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
    console.log(`✅ Submitted ${changed.length} pages (HTTP ${resp.status})`);
  }
  fs.mkdirSync(path.dirname(path.resolve(stateFile)), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(after, null, 1));
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });
