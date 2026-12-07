/**
 * Where relay-only requests go.
 *
 * kuber.studio is a static site. Almost everything talks to its service directly
 * from the browser (npm, GitHub's API, CDNs, Anthropic/OpenAI with an API key).
 * A few things browsers are not allowed to do: Claude / ChatGPT subscription
 * calls and sign-in, GitHub's one-time-code login, git's smart-HTTP protocol.
 * Those go to the relay (relay/worker.js), under /api/<target>/… and /git-proxy/….
 *
 * Order: localStorage `kuber_relay` (set with `relay local`), then the
 * build-time VITE_RELAY_URL, then this page's own origin (works when the page is
 * served by something that also relays, e.g. `npm run relay` in development).
 */

export const RELAY_STORAGE_KEY = 'kuber_relay';

function configuredRelay(): string {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(RELAY_STORAGE_KEY) : null;
    if (stored) return stored.replace(/\/+$/, '');
  } catch {}
  const built = (import.meta as any).env?.VITE_RELAY_URL as string | undefined;
  return built ? built.replace(/\/+$/, '') : '';
}

/** True when a relay other than this page's origin is configured. */
export function hasRelay(): boolean {
  return !!configuredRelay();
}

export function getKuberOrigin(): string {
  const relay = configuredRelay();
  if (relay) return relay;
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin && origin !== 'null') return origin;
  }
  return 'https://kuber.studio';
}

/** True when requests go through a relay on this computer. */
export function usesLocalRelay(): boolean {
  return /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(getKuberOrigin());
}
