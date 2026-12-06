// Loads the in-browser OS (shell, filesystem, node, git, claude, codex…) on demand.
// The page terminal renders first; the OS module is fetched in the background
// right after, so the first OS command usually finds it already booted.

let bootPromise = null;

export function getSystem() {
  if (!bootPromise) {
    bootPromise = import('../system').then((m) => m.bootSystem()).catch((err) => {
      bootPromise = null;
      throw err;
    });
  }
  return bootPromise;
}

export function isSystemRequested() {
  return bootPromise !== null;
}

export function preloadSystem(delayMs = 1200) {
  const start = () => { getSystem().catch((e) => console.warn('[system] boot failed:', e)); };
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1));
  setTimeout(() => idle(start, { timeout: 3000 }), delayMs);
}
