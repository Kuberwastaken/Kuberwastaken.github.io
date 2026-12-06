/**
 * doom - DOOM (1993, shareware episode) in its own tab.
 *
 * Engine: Kuber's doomgeneric WebAssembly build (github.com/Kuberwastaken,
 * Nothing Essential DOOM), GPL-2.0, with the freely distributable shareware
 * DOOM1.WAD embedded. Served from /doom/doom.wasm (1.7 MB, loaded on first run).
 *
 * Controls: click the game to lock the mouse, then move to turn and click to
 * fire (right-click opens doors). Keys: WASD or arrows, F / Ctrl fire, E / Space
 * use, Shift run, Esc menu, Enter select. Touch screens get an on-screen pad,
 * and tapping the picture fires.
 */
import type { Command } from './index';

const WASM_URL = `${import.meta.env.BASE_URL}doom/doom.wasm`;

function mountDoom(host: HTMLElement): { cleanup: () => void; focus: () => void } {
  host.innerHTML = `
    <div class="ks-doom">
      <canvas class="ks-doom-canvas" tabindex="0" aria-label="DOOM"></canvas>
      <div class="ks-doom-status">Loading DOOM…</div>
      <button class="ks-doom-rotate" type="button"><span class="ks-doom-rotate-icon">⟳</span><span>Tap to play in landscape</span></button>
      <div class="ks-doom-pad" aria-hidden="true">
        <div class="ks-doom-dpad">
          <button data-k="ArrowUp" class="up">▲</button>
          <button data-k="ArrowLeft" class="left">◀</button>
          <button data-k="ArrowRight" class="right">▶</button>
          <button data-k="ArrowDown" class="down">▼</button>
        </div>
        <div class="ks-doom-actions">
          <button data-k="Escape" class="small">MENU</button>
          <button data-k="Enter" class="small">ENTER</button>
          <button data-k="y" class="small">Y</button>
          <button data-k=" " class="use">USE</button>
          <button data-k="Control" class="fire">FIRE</button>
        </div>
      </div>
    </div>`;
  const canvas = host.querySelector('canvas') as HTMLCanvasElement;
  const status = host.querySelector('.ks-doom-status') as HTMLElement;
  const rotate = host.querySelector('.ks-doom-rotate') as HTMLButtonElement;

  // Phones held upright: DOOM wants landscape. Tapping goes fullscreen and locks
  // the orientation where the browser allows it (Android Chrome); elsewhere
  // (iOS Safari) it asks you to turn the phone.
  const touch = matchMedia('(pointer: coarse)').matches;
  const portrait = () => window.innerHeight > window.innerWidth;
  const updateRotate = () => {
    const show = touch && portrait() && !document.fullscreenElement;
    rotate.style.display = show ? 'flex' : 'none';
  };
  rotate.addEventListener('click', async () => {
    const el = host.querySelector('.ks-doom') as HTMLElement;
    try { await el.requestFullscreen?.({ navigationUI: 'hide' } as any); } catch {}
    try { await (screen.orientation as any)?.lock?.('landscape'); } catch {
      (rotate.querySelector('span:last-child') as HTMLElement).textContent = 'Turn your phone sideways to play';
      return;
    }
    updateRotate();
    canvas.focus();
  });
  const onOrient = () => updateRotate();
  window.addEventListener('resize', onOrient);
  document.addEventListener('fullscreenchange', onOrient);
  updateRotate();
  const ctx = canvas.getContext('2d')!;
  let memory: WebAssembly.Memory | null = null;
  let image: ImageData | null = null;
  let timer: number | null = null;
  let exportsRef: any = null;
  let disposed = false;

  const readString = (ptr: number, len: number) =>
    new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(memory!.buffer).slice(ptr, ptr + len));

  const imports = {
    loading: {
      onGameInit: (w: number, h: number) => { canvas.width = w; canvas.height = h; image = ctx.createImageData(w, h); },
      wadSizes: () => {},
      readWads: () => {},
    },
    ui: {
      drawFrame: (ptr: number) => {
        if (!image || !memory) return;
        const src = new Uint8Array(memory.buffer, ptr, canvas.width * canvas.height * 4);
        const dst = image.data;
        for (let i = 0; i < dst.length; i += 4) {
          dst[i] = src[i + 2]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i]; dst[i + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
      },
    },
    runtimeControl: { timeInMilliseconds: () => BigInt(Math.trunc(performance.now())) },
    console: {
      onInfoMessage: (p: number, l: number) => console.debug('[doom]', readString(p, l)),
      onErrorMessage: (p: number, l: number) => console.warn('[doom]', readString(p, l)),
    },
    gameSaving: { sizeOfSaveGame: () => 0, readSaveGame: () => 0, writeSaveGame: () => 0 },
  };

  const g = (v: any): number | null => (typeof v === 'number' ? v : v && typeof v.value === 'number' ? v.value : null);
  /** Engine key for a browser key name, or null. */
  const keyCode = (key: string): number | null => {
    const e = exportsRef;
    if (!e) return null;
    const map: Record<string, any> = {
      ArrowLeft: e.KEY_LEFTARROW, ArrowRight: e.KEY_RIGHTARROW, ArrowUp: e.KEY_UPARROW, ArrowDown: e.KEY_DOWNARROW,
      ',': e.KEY_STRAFE_L, '.': e.KEY_STRAFE_R, Control: e.KEY_FIRE, ' ': e.KEY_USE, Shift: e.KEY_SHIFT,
      Tab: e.KEY_TAB, Escape: e.KEY_ESCAPE, Enter: e.KEY_ENTER, Backspace: e.KEY_BACKSPACE, Alt: e.KEY_ALT,
      // Modern layout on top of the classic one
      w: e.KEY_UPARROW, s: e.KEY_DOWNARROW, a: e.KEY_STRAFE_L, d: e.KEY_STRAFE_R, e: e.KEY_USE, f: e.KEY_FIRE,
    };
    if (key in map) return g(map[key]);
    return key.length === 1 ? key.toLowerCase().charCodeAt(0) : null;
  };
  /** Letters are sent as themselves too, so menus (Y/N) and cheats (IDDQD) still work. */
  const keyCodes = (key: string): number[] => {
    const k = keyCode(key.length === 1 ? key.toLowerCase() : key);
    if (k === null) return [];
    const ch = key.length === 1 ? key.toLowerCase().charCodeAt(0) : null;
    return ch !== null && ch !== k ? [k, ch] : [k];
  };

  // The engine samples key state once per tic (35/s). A tap shorter than a tic
  // (quick Enter/Esc, touch taps, clicks) would be missed, so a release waits
  // until the key has been down for at least two tics.
  const MIN_HOLD_MS = 60;
  const pressedAt = new Map<number, number>();
  const pressCode = (k: number) => { pressedAt.set(k, performance.now()); exportsRef?.reportKeyDown(k); };
  const releaseCode = (k: number) => {
    const held = performance.now() - (pressedAt.get(k) ?? 0);
    const release = () => { pressedAt.delete(k); exportsRef?.reportKeyUp(k); };
    if (held >= MIN_HOLD_MS) release(); else setTimeout(release, MIN_HOLD_MS - held);
  };
  const down = (key: string) => { if (exportsRef) keyCodes(key).forEach(pressCode); };
  const up = (key: string) => { if (exportsRef) keyCodes(key).forEach(releaseCode); };

  const onKeyDown = (e: KeyboardEvent) => {
    // Keep browser shortcuts (Cmd/Ctrl + letter) working; Ctrl alone or with arrows is game input
    if ((e.metaKey || (e.ctrlKey && e.key.length === 1)) && e.key !== 'Control') return;
    if (!keyCodes(e.key).length) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape' && document.pointerLockElement === canvas) document.exitPointerLock?.();
    if (!e.repeat) down(e.key);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (!keyCodes(e.key).length) return;
    e.preventDefault(); e.stopPropagation();
    up(e.key);
  };
  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('blur', () => { for (const k of [...pressedAt.keys()]) releaseCode(k); });

  // Mouse / trackpad: click to lock the pointer, then click fires and moving turns.
  // The engine only takes keys, so turning is fed as short left/right key presses
  // in proportion to how far the pointer moved.
  const fineMouse = matchMedia('(pointer: fine)').matches;
  let turnAcc = 0;
  let turning: number | null = null;
  const TURN_PX = 6; // pointer movement per tic of turning
  const turnTick = () => {
    const e = exportsRef;
    if (!e) return;
    const left = g(e.KEY_LEFTARROW)!, right = g(e.KEY_RIGHTARROW)!;
    const want = turnAcc <= -TURN_PX ? left : turnAcc >= TURN_PX ? right : null;
    if (want !== turning) {
      if (turning !== null) e.reportKeyUp(turning);
      if (want !== null) e.reportKeyDown(want);
      turning = want;
    }
    if (want === left) turnAcc += TURN_PX; else if (want === right) turnAcc -= TURN_PX;
    turnAcc *= 0.85; // small movements fade instead of drifting
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus();
    if (e.pointerType === 'touch') { const k = g(exportsRef?.KEY_FIRE); if (k !== null) { pressCode(k); releaseCode(k); } return; }
    if (e.pointerType !== 'mouse' || !fineMouse) return;
    // Aim with the mouse once the pointer is captured (first click asks for it);
    // every click fires either way, so it works where pointer lock isn't allowed.
    if (document.pointerLockElement !== canvas) { try { (canvas.requestPointerLock as any)?.()?.catch?.(() => {}); } catch {} }
    if (e.button === 0) { const k = g(exportsRef?.KEY_FIRE); if (k !== null) pressCode(k); }
    if (e.button === 2) { const k = g(exportsRef?.KEY_USE); if (k !== null) pressCode(k); }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.button === 0) { const k = g(exportsRef?.KEY_FIRE); if (k !== null) releaseCode(k); }
    if (e.button === 2) { const k = g(exportsRef?.KEY_USE); if (k !== null) releaseCode(k); }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const onMouseMove = (e: MouseEvent) => {
    // Locked: any movement turns. Not locked: dragging with the button held turns.
    if (document.pointerLockElement !== canvas && !(e.buttons & 1)) return;
    turnAcc = Math.max(-120, Math.min(120, turnAcc + e.movementX));
  };
  document.addEventListener('mousemove', onMouseMove);

  // Touch pad: hold to press
  host.querySelectorAll<HTMLButtonElement>('.ks-doom-pad button').forEach((b) => {
    const key = b.dataset.k!;
    const press = (e: Event) => { e.preventDefault(); b.classList.add('on'); down(key); };
    const release = (e: Event) => { e.preventDefault(); if (b.classList.contains('on')) { b.classList.remove('on'); up(key); } };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointerleave', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  (async () => {
    try {
      const resp = await fetch(WASM_URL);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const { instance } = await WebAssembly.instantiate(await resp.arrayBuffer(), imports as any);
      if (disposed) return;
      exportsRef = instance.exports;
      memory = exportsRef.memory;
      exportsRef.initGame();
      timer = window.setInterval(() => { try { turnTick(); exportsRef.tickGame(); } catch (e) { console.warn('[doom]', e); } }, 1000 / 35);
      status.remove();
      canvas.focus();
    } catch (e: any) {
      status.textContent = `DOOM failed to load: ${e?.message || e}`;
    }
  })();

  return {
    cleanup: () => {
      window.removeEventListener('resize', onOrient);
      document.removeEventListener('fullscreenchange', onOrient);
      try { (screen.orientation as any)?.unlock?.(); } catch {}
      if (document.fullscreenElement && host.contains(document.fullscreenElement)) document.exitFullscreen?.().catch(() => {});
      disposed = true;
      if (timer !== null) clearInterval(timer);
      document.removeEventListener('mousemove', onMouseMove);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      host.innerHTML = '';
    },
    focus: () => canvas.focus(),
  };
}

export const doomCmd: Command = {
  name: 'doom',
  description: 'Play DOOM (1993) in a tab',
  async exec(ctx) {
    const open = (window as any).__kuber?.openAppTab;
    if (typeof open !== 'function') { ctx.stderr = 'doom: needs the terminal window\n'; return 1; }
    let game: { cleanup: () => void; focus: () => void } | null = null;
    open('DOOM', (el: HTMLElement) => { game = mountDoom(el); return () => game?.cleanup(); }, () => game?.focus());
    ctx.stdout = 'DOOM is running in its own tab. Click it to aim with the mouse and click to fire; WASD to move, E to open doors, Esc for the menu.\n';
    return 0;
  },
};
