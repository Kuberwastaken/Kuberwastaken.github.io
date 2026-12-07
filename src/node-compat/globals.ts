/**
 * Node's global names on the page, for programs run by the Node shim.
 *
 * Scripts look these up through the global scope (`global.process`, `global.Buffer`).
 * Vite's dev server happens to define them; production builds don't, so programs
 * that worked in development (Codex) crashed on the live site. `process` and
 * `Buffer` here are the browser polyfills; each script still gets its own
 * `process` as a local variable.
 */
// Injected by vite-plugin-node-polyfills
declare const process: unknown, Buffer: unknown;

export function installNodeGlobals(): void {
  const g = globalThis as any;
  g.global ??= globalThis;
  g.process ??= process;
  g.Buffer ??= Buffer;
}
