/**
 * Pinned OpenAI Codex CLI.
 *
 * @openai/codex 0.1.2505172129 (2025-05-18) is the last release that is plain
 * JavaScript (dist/cli.js, ~4 MB, dependencies bundled). From 0.1.2505191453 on
 * the package ships native Rust binaries, which can't run in a browser tab.
 *
 * Two ways to use it here:
 *   - API key: OPENAI_API_KEY, requests go straight to api.openai.com (CORS-enabled).
 *   - ChatGPT plan: requests go to ChatGPT's Codex backend
 *     (chatgpt.com/backend-api/codex/responses) through the relay, with the
 *     ChatGPT access token. The old CLI only knew the public Responses API, so
 *     requests are adjusted on the way out (see rewriteCodexRequest).
 */

export const CODEX_VERSION = '0.1.2505172129';
export const CODEX_PKG_DIR = '/usr/local/lib/node_modules/@openai/codex';
export const CODEX_CLI_JS = `${CODEX_PKG_DIR}/dist/cli.js`;
export const CODEX_BIN = '/usr/local/bin/codex';
export const CODEX_TARBALL_URL = `https://registry.npmjs.org/@openai/codex/-/codex-${CODEX_VERSION}.tgz`;

/** Default models (overridable with -m / --model or ~/.codex/config.json). */
// ChatGPT refuses gpt-6-astra from a CLI this old ("requires a newer version of Codex")
export const CODEX_DEFAULT_MODEL_CHATGPT = 'gpt-5.6-sol';
export const CODEX_DEFAULT_MODEL_API = 'gpt-6-astra';

export const CODEX_AUTH_PATH = '/home/user/.codex/auth.json';
export const CODEX_CONFIG_PATH = '/home/user/.codex/config.json';

export function isCodexScript(scriptPath: string | undefined): boolean {
  return !!scriptPath && scriptPath.includes('/@openai/codex/');
}

const CODEX_PATCHES: Array<[string, string]> = [
  // The bundled OpenAI SDK refuses to start when it sees a browser; here the
  // "browser" is the Node runtime this page provides.
  ['if(!o.dangerouslyAllowBrowser&&nfe())', 'if(false)'],
  // The SDK's bundled node-fetch opens raw sockets, which a tab can't. Use the page's
  // fetch, looked up per call because the Node runtime installs its routed version.
  ['fetch:m1.default,Request:m1.Request,Response:m1.Response,Headers:m1.Headers',
    'fetch:(u,o)=>globalThis.fetch(u,o),Request:globalThis.Request,Response:globalThis.Response,Headers:globalThis.Headers'],
  // Resizing: Ink erases as many lines as it drew, but narrower text has wrapped onto
  // more, so every step left a broken input box behind. Wait for the size to settle,
  // then clear and redraw everything from Ink's own history.
  ['resized=()=>{this.calculateLayout(),this.onRender()}',
    'resized=()=>{clearTimeout(this.resizeTimer),this.resizeTimer=setTimeout(()=>{if(this.isUnmounted)return;this.log.clear(),this.options.stdout.write("\x1B[2J\x1B[3J\x1B[H"+this.fullStaticOutput),this.lastOutput="",this.calculateLayout(),this.onRender()},80)}'],
  // …and /clear has to empty that history, or a resize would bring the chat back.
  ['this.fullStaticOutput="",this.container=', 'this.fullStaticOutput="",bW.ink=this,this.container='],
  ['(jb&&jb.clear(),process.stdout.write(', '(jb&&jb.clear(),bW.ink&&(bW.ink.fullStaticOutput=""),process.stdout.write('],
  // Header box
  ['"(research preview) "', '"running on kuber.studio "'],
];

export function patchCodexSource(code: string): string {
  let out = code;
  for (const [from, to] of CODEX_PATCHES) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

interface InstallFs {
  readFile(path: string, encoding?: 'utf8'): Promise<string | Uint8Array>;
  writeFile(path: string, data: string | Uint8Array): Promise<void>;
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
  symlink(target: string, path: string): Promise<void>;
  unlink(path: string): Promise<void>;
  stat(path: string): Promise<unknown>;
}

export async function isCodexInstalled(fs: InstallFs): Promise<boolean> {
  try {
    const pkg = JSON.parse((await fs.readFile(`${CODEX_PKG_DIR}/package.json`, 'utf8')) as string);
    if (pkg.version !== CODEX_VERSION) return false;
    await fs.stat(CODEX_CLI_JS);
    return true;
  } catch {
    return false;
  }
}

let installing: Promise<void> | null = null;

/** Install from the npm tarball (only package.json and dist/cli.js are needed). */
export function installCodex(fs: InstallFs): Promise<void> {
  installing ??= (async () => {
    const { extractTarGz } = await import('./utils/tar-utils');
    const resp = await fetch(CODEX_TARBALL_URL);
    if (!resp.ok) throw new Error(`download failed: HTTP ${resp.status}`);
    const entries = await extractTarGz(new Uint8Array(await resp.arrayBuffer()));
    await fs.mkdir(`${CODEX_PKG_DIR}/dist`, { recursive: true });
    for (const entry of entries) {
      const name = entry.name.replace(/^package\//, '');
      if (entry.type === 'file' && entry.data && (name === 'package.json' || name === 'dist/cli.js' || name === 'README.md')) {
        await fs.writeFile(`${CODEX_PKG_DIR}/${name}`, entry.data);
      }
    }
    await fs.mkdir('/usr/local/bin', { recursive: true });
    try { await fs.unlink(CODEX_BIN); } catch { /* not there yet */ }
    await fs.symlink(CODEX_CLI_JS, CODEX_BIN);
  })().finally(() => { installing = null; });
  return installing;
}

export async function ensureCodexInstalled(fs: InstallFs): Promise<void> {
  if (await isCodexInstalled(fs)) return;
  await installCodex(fs);
  if (!(await isCodexInstalled(fs))) throw new Error('install did not produce a runnable codex');
}

/** Stand-in API key when the visitor skipped the login. */
export const CODEX_SIGNED_OUT_KEY = 'sk-kuber-signed-out';

function codexError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { message, type: 'kuber_studio', code: null, param: null } }), {
    status, headers: { 'content-type': 'application/json' },
  });
}

/**
 * Codex's calls to api.openai.com, with failures it can explain. OpenAI's refusal
 * of a bad key has no CORS header on /responses, so the browser reports it as a
 * network failure; /models does have one, so ask there what went wrong.
 */
export async function fetchOpenAI(send: () => Promise<Response>, authorization: string, plainFetch: typeof fetch): Promise<Response> {
  if (authorization === `Bearer ${CODEX_SIGNED_OUT_KEY}`) {
    return codexError(401, 'You are not signed in. Press Ctrl+C to leave Codex, then run: codex login');
  }
  try {
    return await send();
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    const check = await plainFetch('https://api.openai.com/v1/models', { headers: { authorization } }).catch(() => null);
    if (check?.status === 401) return codexError(401, 'OpenAI rejected this API key. Press Ctrl+C to leave Codex, then run: codex login');
    throw err;
  }
}

/**
 * Errors from ChatGPT's Codex backend, in the shape the CLI reads. The backend puts
 * its reason in `detail`, which the CLI shows as "no body". Some networks (the hosted
 * relay's included) get an HTML block page instead.
 */
export async function explainChatGPTError(resp: Response): Promise<Response> {
  if (resp.ok) return resp;
  const type = resp.headers.get('content-type') || '';
  if (resp.status === 403 && type.includes('text/html')) {
    return codexError(403, 'ChatGPT is refusing connections from the kuber.studio relay, so a ChatGPT plan needs a relay on your own computer: press Ctrl+C, then run: relay local. Or use an OpenAI API key: codex login');
  }
  const body = await resp.clone().json().catch(() => null);
  if (!body?.detail || body.error) return resp;
  return codexError(resp.status, typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail));
}

/** Marker path segment of ChatGPT-backend requests (after the relay origin). */
export const CHATGPT_CODEX_PATH = '/api/chatgpt/backend-api/codex';

/**
 * Adjust a Responses API request from the 2025 CLI for ChatGPT's Codex backend:
 * it only accepts streamed, unstored requests with top-level instructions, and
 * rejects some fields the public API takes.
 */
export function rewriteCodexRequestBody(body: string): string {
  let req: any;
  try { req = JSON.parse(body); } catch { return body; }
  if (!req || typeof req !== 'object') return body;
  req.store = false;
  req.stream = true;
  delete req.previous_response_id;
  delete req.max_output_tokens;
  delete req.user;
  delete req.metadata;
  delete req.temperature;
  delete req.top_p;
  if (typeof req.instructions !== 'string' || !req.instructions) {
    req.instructions = 'You are Codex, a coding agent running in a terminal on kuber.studio.';
  }
  if (Array.isArray(req.include)) {
    if (!req.include.includes('reasoning.encrypted_content')) req.include.push('reasoning.encrypted_content');
  } else {
    req.include = ['reasoning.encrypted_content'];
  }
  return JSON.stringify(req);
}
