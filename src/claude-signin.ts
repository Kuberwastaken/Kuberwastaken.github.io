/**
 * Claude sign-in, drawn in the terminal like Claude Code's own login screen.
 *
 * Claude Code's /login redirects to a localhost:<port>/callback that can't reach
 * a CLI running inside a browser tab. This runs the same OAuth PKCE flow up
 * front: pick a login method, open the sign-in link, paste the code the page
 * shows. Tokens are saved to ~/.claude/.credentials.json (IndexedDB-backed), so
 * Claude Code starts already signed in. API keys go straight to Anthropic from
 * the browser; subscription traffic needs the relay (Anthropic refuses
 * subscription tokens on browser requests).
 */

import type { FileSystem } from './filesystem';
import type { TerminalLike } from './commands/index';
import { C, Cancelled, box, link, readLine, select, write } from './tui';
import { ensureClaudeBootstrap } from './claude-config';
import { DEFAULT_CLAUDE_THEME } from './claude-config';
import { ensureClaudeAuthState } from './claude-auth';
import { getKuberOrigin } from './utils/kuber-origin';

// Values Claude Code itself uses for "Claude account with subscription" login.
const CLIENT_ID = '9d1c250a-e61b-44d9-88ed-5944d1962f5e';
const AUTHORIZE_URL = 'https://claude.com/cai/oauth/authorize';
const MANUAL_REDIRECT = 'https://platform.claude.com/oauth/code/callback';
const OAUTH_SCOPES = [
  'org:create_api_key',
  'user:profile',
  'user:inference',
  'user:sessions:claude_code',
  'user:mcp_servers',
  'user:file_upload',
].join(' ');

export const CLAUDE_CREDENTIALS_PATH = '/home/user/.claude/.credentials.json';

type SignInFs = Parameters<typeof ensureClaudeAuthState>[0] & Pick<FileSystem, 'readFile'>;

export async function hasClaudeCredentials(fs: Pick<FileSystem, 'readFile'>): Promise<boolean> {
  try {
    const creds = JSON.parse(await fs.readFile(CLAUDE_CREDENTIALS_PATH, 'utf8') as string);
    return !!creds.claudeAiOauth?.accessToken || !!creds.claudeAiOauth?.refreshToken;
  } catch {
    return false;
  }
}

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
}

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

async function exchangeCode(pasted: string, verifier: string, expectedState: string) {
  // The callback page shows "<code>#<state>"
  const [code, state = expectedState] = pasted.split('#');
  if (state !== expectedState) {
    throw new Error('That code is from a different sign-in attempt. Start the sign-in again.');
  }
  const resp = await fetch(`${getKuberOrigin()}/api/platform/v1/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code,
      redirect_uri: MANUAL_REDIRECT,
      client_id: CLIENT_ID,
      code_verifier: verifier,
      state,
    }),
  });
  if (!resp.ok) {
    let detail = '';
    try { const body = await resp.json(); detail = body?.error_description || body?.error?.message || (typeof body?.error === 'string' ? body.error : '');
      detail = String(detail).replace(/\.+$/, ''); } catch {}
    throw new Error(`Sign-in failed (HTTP ${resp.status})${detail ? ': ' + detail : ''}. Try opening the sign-in page again.`);
  }
  const data = await resp.json();
  return {
    accessToken: data.access_token as string,
    refreshToken: (data.refresh_token as string) ?? null,
    expiresAt: Date.now() + (data.expires_in || 28800) * 1000,
    scopes: String(data.scope || OAUTH_SCOPES).split(' '),
  };
}

export const ANTHROPIC_KEY_STORAGE = 'kuber_anthropic_key';

export interface ClaudeSignInOptions {
  fs: SignInFs & Parameters<typeof ensureClaudeBootstrap>[0];
  terminal: TerminalLike;
  /** Project directory to pre-trust for Claude Code. */
  cwd?: string;
}

export type SignInResult = { kind: 'subscription' } | { kind: 'apikey'; key: string } | null;

/**
 * Run the login screen in the terminal. Resolves to what was set up, or null
 * if skipped / cancelled.
 */
export async function runClaudeSignIn(opts: ClaudeSignInOptions): Promise<SignInResult> {
  const t = opts.terminal;
  write(t, '\n');
  box(t, [
    `${C.accent}✻${C.reset} ${C.bold}Welcome to Claude Code${C.reset} ${C.dim}on kuber.studio${C.reset}`,
    '',
    `${C.dim}Everything runs in this browser tab. Your login stays in this browser.${C.reset}`,
  ]);
  write(t, '\n');

  let choice: number;
  try {
    choice = await select(t, 'Select login method:', [
      { label: 'Claude account with subscription', hint: 'Pro, Max, Team or Enterprise' },
      { label: 'Anthropic Console account', hint: 'API key, billed per use' },
      { label: 'Skip for now' },
    ]);
  } catch (e) {
    if (e instanceof Cancelled) return null;
    throw e;
  }
  write(t, '\n');

  if (choice === 2) return null;

  if (choice === 1) {
    write(t, `Create a key at ${C.accent}${link('https://console.anthropic.com/settings/keys', 'console.anthropic.com/settings/keys')}${C.reset}\n\n`);
    while (true) {
      let key: string;
      try { key = await readLine(t, `${C.bold}Paste your API key ›${C.reset} `, { mask: true }); }
      catch { return null; }
      if (!key) return null;
      if (!/^sk-ant-/.test(key)) { write(t, `${C.red}That doesn't look like an Anthropic API key (sk-ant-…). Try again, or press Esc.${C.reset}\n`); continue; }
      try { localStorage.setItem(ANTHROPIC_KEY_STORAGE, key); } catch {}
      await ensureClaudeBootstrap(opts.fs, { homeDir: '/home/user', approveApiKey: key, completeOnboarding: true, theme: DEFAULT_CLAUDE_THEME });
      write(t, `${C.green}✓${C.reset} API key saved in this browser.\n\n`);
      return { kind: 'apikey', key };
    }
  }

  // Subscription: OAuth PKCE with the manual-code redirect
  const verifier = randomToken();
  const state = randomToken();
  const params = new URLSearchParams({
    code: 'true',
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: MANUAL_REDIRECT,
    scope: OAUTH_SCOPES,
    code_challenge: await pkceChallenge(verifier),
    code_challenge_method: 'S256',
    state,
  });
  const authorizeUrl = `${AUTHORIZE_URL}?${params}`;
  try { window.open(authorizeUrl, '_blank', 'noopener'); } catch {}
  write(t, `Opening the sign-in page in a new tab…\n`);
  write(t, `${C.dim}Didn't open?${C.reset} ${C.accent}${link(authorizeUrl, 'Click here to sign in')}${C.reset}\n\n`);

  while (true) {
    let pasted: string;
    try { pasted = await readLine(t, `${C.bold}Paste code here if prompted ›${C.reset} `); }
    catch { return null; }
    if (!pasted) return null;
    write(t, `${C.dim}Signing in…${C.reset}`);
    try {
      const tokens = await exchangeCode(pasted, verifier, state);
      await ensureClaudeAuthState(opts.fs, {
        homeDir: '/home/user',
        projectPath: opts.cwd,
        tokens,
        theme: DEFAULT_CLAUDE_THEME,
        ensureBootstrap: true,
        refreshRemoteState: true,
      });
      write(t, `\r\x1b[K${C.green}✓${C.reset} Logged in with your Claude account.\n\n`);
      return { kind: 'subscription' };
    } catch (e: any) {
      write(t, `\r\x1b[K${C.red}${e?.message || e}${C.reset}\n`);
    }
  }
}
