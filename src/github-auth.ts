/**
 * GitHub sign-in for gh and git, using GitHub's OAuth device flow.
 *
 * `gh auth login` asks GitHub for a one-time code, prints it (and copies it),
 * opens github.com/login/device, and polls until the user
 * approves at github.com/login/device. The token goes where gh and git
 * already look (localStorage `kuber_github_token`). github.com's OAuth
 * endpoints have no CORS, so those two requests go through the relay's narrow
 * `/api/github-login/` route.
 */

import type { FileSystem } from './filesystem';
import { getKuberOrigin } from './utils/kuber-origin';
import { GLOBAL_GITCONFIG, formatGitConfig, parseGitConfig } from './commands/git';

/** Client ID of the kuber.studio GitHub OAuth app (device flow enabled; client IDs are public). */
export const GITHUB_OAUTH_CLIENT_ID = 'Ov23liNAURCMJHGCHLvP';

/** Scopes gh itself asks for, plus workflow and user:email (for git identity). */
export const DEFAULT_GITHUB_SCOPES = ['repo', 'read:org', 'gist', 'workflow', 'user:email'];

export const GITHUB_TOKEN_KEY = 'kuber_github_token';

export interface DeviceCode {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

type FetchLike = typeof fetch;

async function postForm(fetchImpl: FetchLike, path: string, body: Record<string, string>): Promise<any> {
  const resp = await fetchImpl(`${getKuberOrigin()}/api/github-login${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await resp.json().catch(() => null);
  if (!resp.ok && !data?.error) throw new Error(`GitHub returned HTTP ${resp.status}`);
  return data;
}

export async function requestDeviceCode(scopes: string[], fetchImpl: FetchLike = fetch): Promise<DeviceCode> {
  const data = await postForm(fetchImpl, '/login/device/code', {
    client_id: GITHUB_OAUTH_CLIENT_ID,
    scope: scopes.join(' '),
  });
  if (data?.error) {
    throw new Error(data.error === 'device_flow_disabled'
      ? 'device flow is not enabled for the kuber.studio GitHub OAuth app'
      : `${data.error}${data.error_description ? ': ' + data.error_description : ''}`);
  }
  return data as DeviceCode;
}

export type PollStatus = 'waiting' | 'slow_down';

/**
 * Poll until the user approves the code, it expires, or they deny it.
 * Resolves to the access token.
 */
export async function pollForToken(
  code: DeviceCode,
  opts: { signal?: AbortSignal; onStatus?: (s: PollStatus) => void; fetchImpl?: FetchLike; sleep?: (ms: number) => Promise<void> } = {},
): Promise<string> {
  const fetchImpl = opts.fetchImpl || fetch;
  const sleep = opts.sleep || ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let interval = Math.max(1, code.interval || 5);
  const deadline = Date.now() + (code.expires_in || 900) * 1000;
  while (Date.now() < deadline) {
    await sleep(interval * 1000);
    if (opts.signal?.aborted) throw new Error('cancelled');
    const data = await postForm(fetchImpl, '/login/oauth/access_token', {
      client_id: GITHUB_OAUTH_CLIENT_ID,
      device_code: code.device_code,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    if (data?.access_token) return data.access_token as string;
    switch (data?.error) {
      case 'authorization_pending': opts.onStatus?.('waiting'); break;
      case 'slow_down': interval = (data.interval || interval + 5); opts.onStatus?.('slow_down'); break;
      case 'expired_token': throw new Error('the code expired before it was approved');
      case 'access_denied': throw new Error('access was denied on GitHub');
      default: throw new Error(data?.error_description || data?.error || 'unexpected response from GitHub');
    }
  }
  throw new Error('the code expired before it was approved');
}

export function saveGitHubToken(token: string): void {
  try { localStorage.setItem(GITHUB_TOKEN_KEY, token); } catch {}
}

/**
 * Fill in ~/.gitconfig user.name / user.email from the GitHub account when they
 * aren't set yet, so commits are attributed without extra setup. Returns what was set.
 */
export async function ensureGitIdentity(
  fs: Pick<FileSystem, 'readFile' | 'writeFile'>,
  token: string,
  fetchImpl: FetchLike = fetch,
): Promise<{ name?: string; email?: string }> {
  let config: Record<string, string> = {};
  try { config = parseGitConfig(await fs.readFile(GLOBAL_GITCONFIG, 'utf8') as string); } catch {}
  if (config['user.name'] && config['user.email']) return {};
  const api = (path: string) => fetchImpl(`https://api.github.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
  }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const user = await api('/user');
  if (!user?.login) return {};
  const set: { name?: string; email?: string } = {};
  if (!config['user.name']) set.name = config['user.name'] = user.name || user.login;
  if (!config['user.email']) {
    const emails = await api('/user/emails');
    const primary = Array.isArray(emails) ? emails.find((e: any) => e.primary && e.verified) : null;
    set.email = config['user.email'] = primary?.email || user.email || `${user.id}+${user.login}@users.noreply.github.com`;
  }
  await fs.writeFile(GLOBAL_GITCONFIG, formatGitConfig(config));
  return set;
}
