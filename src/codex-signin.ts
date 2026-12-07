/**
 * Codex sign-in, drawn in the terminal (same look as the Claude login screen).
 *
 *  1. ChatGPT plan: OAuth PKCE with Codex's own client id. The authorize page
 *     redirects to http://localhost:1455/auth/callback (what the Codex CLI
 *     listens on); in a browser tab nothing listens there, so you paste that
 *     URL back here. auth.openai.com allows browser calls, so the token
 *     exchange happens right in the page. Model requests then go to ChatGPT's
 *     Codex backend through the relay.
 *  2. API key: straight to api.openai.com.
 */
import type { TerminalLike } from './commands/index';
import { C, Cancelled, box, link, readLine, select, write } from './tui';
import { CODEX_AUTH_PATH } from './codex-version';
import { usesLocalRelay } from './utils/kuber-origin';

const CLIENT_ID = 'app_EMoamEEZ73f0CkXaXp7hrann';
const AUTHORIZE_URL = 'https://auth.openai.com/oauth/authorize';
const TOKEN_URL = 'https://auth.openai.com/oauth/token';
const REDIRECT_URI = 'http://localhost:1455/auth/callback';
const SCOPES = 'openid profile email offline_access';

export const OPENAI_KEY_STORAGE = 'kuber_openai_key';
export const CODEX_ACCOUNT_STORAGE = 'kuber_codex_account';

export interface CodexChatGPTAuth {
  mode: 'chatgpt';
  access_token: string;
  refresh_token: string;
  id_token: string;
  account_id: string;
  expires_at: number;
  email?: string;
  plan?: string;
}

interface AuthFs {
  readFile(path: string, encoding?: 'utf8'): Promise<string | Uint8Array>;
  writeFile(path: string, data: string | Uint8Array): Promise<void>;
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
}

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randomToken(n = 32): string {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return b64url(a);
}
async function challenge(verifier: string): Promise<string> {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
}
function jwtClaims(token: string): any {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(part + '='.repeat((4 - (part.length % 4)) % 4)))));
  } catch { return {}; }
}

function authFromTokens(data: any, previous?: CodexChatGPTAuth): CodexChatGPTAuth {
  const idToken = data.id_token || previous?.id_token || '';
  const claims = jwtClaims(idToken);
  const authClaims = claims['https://api.openai.com/auth'] || {};
  const access = data.access_token as string;
  const exp = jwtClaims(access).exp;
  return {
    mode: 'chatgpt',
    access_token: access,
    refresh_token: data.refresh_token || previous?.refresh_token || '',
    id_token: idToken,
    account_id: authClaims.chatgpt_account_id || previous?.account_id || '',
    expires_at: exp ? exp * 1000 : Date.now() + 3600_000,
    email: claims.email || previous?.email,
    plan: authClaims.chatgpt_plan_type || previous?.plan,
  };
}

export async function readCodexAuth(fs: AuthFs): Promise<CodexChatGPTAuth | null> {
  try {
    const a = JSON.parse((await fs.readFile(CODEX_AUTH_PATH, 'utf8')) as string);
    return a?.mode === 'chatgpt' && a.access_token ? a : null;
  } catch { return null; }
}

async function saveCodexAuth(fs: AuthFs, auth: CodexChatGPTAuth): Promise<void> {
  await fs.mkdir('/home/user/.codex', { recursive: true });
  await fs.writeFile(CODEX_AUTH_PATH, JSON.stringify(auth, null, 2));
  try { localStorage.setItem(CODEX_ACCOUNT_STORAGE, auth.account_id); } catch {}
}

/** Refresh the ChatGPT access token when it is within 5 minutes of expiring. */
export async function freshCodexAuth(fs: AuthFs): Promise<CodexChatGPTAuth | null> {
  const auth = await readCodexAuth(fs);
  if (!auth) return null;
  if (auth.expires_at - Date.now() > 5 * 60_000 || !auth.refresh_token) {
    try { localStorage.setItem(CODEX_ACCOUNT_STORAGE, auth.account_id); } catch {}
    return auth;
  }
  const resp = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: CLIENT_ID, grant_type: 'refresh_token', refresh_token: auth.refresh_token, scope: 'openid profile email' }),
  });
  if (!resp.ok) return null;
  const next = authFromTokens(await resp.json(), auth);
  await saveCodexAuth(fs, next);
  return next;
}

export type CodexSignInResult = { kind: 'chatgpt'; auth: CodexChatGPTAuth } | { kind: 'apikey'; key: string } | null;

export async function runCodexSignIn(fs: AuthFs, t: TerminalLike): Promise<CodexSignInResult> {
  write(t, '\n');
  box(t, [
    `${C.accent}●${C.reset} OpenAI ${C.bold}Codex${C.reset} ${C.dim}running on kuber.studio${C.reset}`,
    '',
    `${C.dim}Everything runs in this browser tab. Your login stays in this browser.${C.reset}`,
  ]);
  write(t, '\n');
  let choice: number;
  try {
    choice = await select(t, 'Sign in to use Codex:', [
      { label: 'Sign in with ChatGPT', hint: usesLocalRelay() ? 'uses your Plus, Pro, Team or Enterprise plan' : 'your plan; needs `relay local` first' },
      { label: 'Use an OpenAI API key', hint: 'billed per use' },
      { label: 'Skip for now' },
    ]);
  } catch (e) {
    if (e instanceof Cancelled) return null;
    throw e;
  }
  write(t, '\n');
  if (choice === 2) return null;

  if (choice === 1) {
    write(t, `Create a key at ${C.accent}${link('https://platform.openai.com/api-keys', 'platform.openai.com/api-keys')}${C.reset}\n\n`);
    for (;;) {
      let key: string;
      try { key = await readLine(t, `${C.bold}Paste your API key ›${C.reset} `, { mask: true }); } catch { return null; }
      if (!key) return null;
      if (!/^sk-/.test(key)) { write(t, `${C.red}That doesn't look like an OpenAI API key (sk-…). Try again, or press Esc.${C.reset}\n`); continue; }
      try { localStorage.setItem(OPENAI_KEY_STORAGE, key); } catch {}
      write(t, `${C.green}✓${C.reset} API key saved in this browser.\n\n`);
      return { kind: 'apikey', key };
    }
  }

  const verifier = randomToken(48);
  const state = randomToken(24);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge: await challenge(verifier),
    code_challenge_method: 'S256',
    id_token_add_organizations: 'true',
    codex_cli_simplified_flow: 'true',
    state,
  });
  const url = `${AUTHORIZE_URL}?${params}`;
  try { window.open(url, '_blank', 'noopener'); } catch {}
  write(t, 'Opening ChatGPT sign-in in a new tab…\n');
  write(t, `${C.dim}Didn't open?${C.reset} ${C.accent}${link(url, 'Click here to sign in')}${C.reset}\n\n`);
  write(t, `After you approve, that tab goes to a ${C.bold}localhost:1455${C.reset} page that won't load.\n`);
  write(t, `That's expected: copy its address from the address bar and paste it below.\n\n`);

  for (;;) {
    let pasted: string;
    try { pasted = await readLine(t, `${C.bold}Paste the localhost URL ›${C.reset} `); } catch { return null; }
    if (!pasted) return null;
    let code = '';
    let gotState = '';
    try {
      const u = new URL(pasted.trim());
      code = u.searchParams.get('code') || '';
      gotState = u.searchParams.get('state') || '';
    } catch {
      code = pasted.trim();
      gotState = state;
    }
    if (!code) { write(t, `${C.red}No code in that URL. Copy the whole address of the localhost page.${C.reset}\n`); continue; }
    if (gotState !== state) { write(t, `${C.red}That URL is from a different sign-in attempt. Run \`codex login\` again.${C.reset}\n`); continue; }
    write(t, `${C.dim}Signing in…${C.reset}`);
    try {
      const resp = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          client_id: CLIENT_ID,
          code_verifier: verifier,
        }).toString(),
      });
      if (!resp.ok) {
        const detail = await resp.text().catch(() => '');
        throw new Error(`sign-in failed (HTTP ${resp.status}) ${detail.slice(0, 160)}`);
      }
      const auth = authFromTokens(await resp.json());
      if (!auth.account_id) throw new Error('this account has no ChatGPT workspace; use an API key instead');
      await saveCodexAuth(fs, auth);
      write(t, `\r\x1b[K${C.green}✓${C.reset} Signed in${auth.email ? ` as ${auth.email}` : ''}${auth.plan ? ` (${auth.plan})` : ''}.\n\n`);
      return { kind: 'chatgpt', auth };
    } catch (e: any) {
      write(t, `\r\x1b[K${C.red}${e?.message || e}${C.reset}\n`);
    }
  }
}
