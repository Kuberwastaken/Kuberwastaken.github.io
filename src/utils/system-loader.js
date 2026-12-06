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

/** What to tell the visitor when getSystem() fails. */
export function systemStartError(e) {
  const message = e && e.message ? e.message : String(e);
  // Chrome, Firefox and Safari wordings for a module file that didn't load
  if (/dynamically imported module|importing a module script failed/i.test(message)) {
    return "Couldn't load the system. The site may have been updated since you opened this page: refresh and try again, or check your connection.";
  }
  return `system failed to start: ${message}`;
}

export function isSystemRequested() {
  return bootPromise !== null;
}

/** Data saver on, or a 2G-class connection: don't spend the visitor's data up front. */
function onConstrainedConnection() {
  const c = navigator.connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType || ''));
}

export function preloadSystem(delayMs = 1200) {
  // The OS is a few hundred KB; on constrained connections it loads only when
  // an OS command actually needs it (getSystem() is still called on demand).
  if (onConstrainedConnection()) return;
  const start = () => { getSystem().catch((e) => console.warn('[system] boot failed:', e)); };
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1));
  setTimeout(() => idle(start, { timeout: 3000 }), delayMs);
}
