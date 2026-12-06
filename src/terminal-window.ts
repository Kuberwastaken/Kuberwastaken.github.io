/**
 * Full-screen tabs, macOS Terminal style. Tab 1 is always the page itself (the
 * portfolio terminal); programs (claude, codex, vi…) and `shell` / ＋ get tabs
 * 2, 3… that fill the screen under the tab bar. With only the page open the
 * bar is hidden and the page looks exactly as it always did.
 * This file owns only the chrome; system.ts decides what each tab runs.
 */

export interface TabInfo { id: number; title: string; active: boolean }

/** Id of the page's own tab (never closable). */
export const PAGE_TAB = 0;

export interface TerminalWindow {
  /** Show or hide the area that holds xterm tabs (hidden while the page tab is active). */
  showStage(visible: boolean): void;
  /** New, empty element for a tab's xterm. */
  addHost(): HTMLElement;
  /** Tabs other than the page; the bar shows only when there is at least one. */
  renderTabs(tabs: TabInfo[], pageTitle: string, pageActive: boolean): void;
  setTitle(title: string): void;
  onSelect(cb: (id: number) => void): void;
  onCloseTab(cb: (id: number) => void): void;
  onNewTab(cb: () => void): void;
  onCloseAll(cb: () => void): void;
  onResize(cb: () => void): void;
  /** A tab was dropped on the left or right half of the screen. */
  onSnap(cb: (id: number, side: 'left' | 'right') => void): void;
  /** The split divider was dragged to `ratio` (0..1 of the width). */
  onDividerMove(cb: (ratio: number) => void): void;
  /** Show the split divider at `ratio`, or hide it (null). */
  setDivider(ratio: number | null): void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export function createTerminalWindow(): TerminalWindow {
  const chrome = document.createElement('div');
  chrome.id = 'ks-chrome';
  chrome.innerHTML = `
    <div id="ks-titlebar">
      <div class="ks-lights">
        <button class="ks-light ks-red" title="Close all tabs" aria-label="Close all tabs"></button>
        <button class="ks-light ks-yellow" title="Back to the page" aria-label="Back to the page"></button>
        <button class="ks-light ks-green" title="Full screen" aria-label="Full screen"></button>
      </div>
      <div id="ks-wtitle"></div>
    </div>
    <div id="ks-tabbar"><div id="ks-tabs"></div><button id="ks-newtab" title="New tab (Ctrl+Shift+T)" aria-label="New tab">+</button></div>`;
  const stage = document.createElement('div');
  stage.id = 'ks-stage';
  stage.innerHTML = '<div id="kuber-layout"><div id="ks-hosts"></div><div id="ks-divider" title="Drag to resize"></div></div>';
  // Drop zones shown while a tab is being dragged
  const snapLayer = document.createElement('div');
  snapLayer.id = 'ks-snap';
  snapLayer.innerHTML = '<div class="ks-snap-zone" data-side="left"><span>◧ Snap left</span></div><div class="ks-snap-zone" data-side="right"><span>Snap right ◨</span></div>';
  document.body.appendChild(snapLayer);
  document.body.appendChild(stage);
  document.body.appendChild(chrome);

  const tabsEl = chrome.querySelector('#ks-tabs') as HTMLElement;
  const hostsEl = stage.querySelector('#ks-hosts') as HTMLElement;
  const titleEl = chrome.querySelector('#ks-wtitle') as HTMLElement;

  const cbs = {
    select: [] as Array<(id: number) => void>,
    closeTab: [] as Array<(id: number) => void>,
    newTab: [] as Array<() => void>,
    closeAll: [] as Array<() => void>,
    resize: [] as Array<() => void>,
    snap: [] as Array<(id: number, side: 'left' | 'right') => void>,
    divider: [] as Array<(ratio: number) => void>,
  };
  const divider = stage.querySelector('#ks-divider') as HTMLElement;

  // Tab drag → snap zones
  let dragId: number | null = null;
  tabsEl.addEventListener('dragstart', (e) => {
    const tab = (e.target as HTMLElement).closest('.ks-tab') as HTMLElement | null;
    if (!tab || tab.dataset.id === String(PAGE_TAB)) { e.preventDefault(); return; }
    dragId = Number(tab.dataset.id);
    e.dataTransfer?.setData('text/plain', `ks-tab:${dragId}`);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => snapLayer.classList.add('open'));
  });
  tabsEl.addEventListener('dragend', () => { dragId = null; snapLayer.classList.remove('open'); snapLayer.querySelectorAll('.hot').forEach((z) => z.classList.remove('hot')); });
  snapLayer.querySelectorAll<HTMLElement>('.ks-snap-zone').forEach((zone) => {
    zone.addEventListener('dragover', (e) => { if (dragId === null) return; e.preventDefault(); e.stopPropagation(); zone.classList.add('hot'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('hot'));
    zone.addEventListener('drop', (e) => {
      if (dragId === null) return;
      e.preventDefault(); e.stopPropagation();
      const id = dragId;
      snapLayer.classList.remove('open');
      zone.classList.remove('hot');
      cbs.snap.forEach((f) => f(id, zone.dataset.side as 'left' | 'right'));
    });
  });

  // Divider drag
  divider.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
    document.documentElement.classList.add('ks-resizing');
    const move = (ev: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      cbs.divider.forEach((f) => f((ev.clientX - r.left) / r.width));
    };
    const up = () => {
      divider.removeEventListener('pointermove', move);
      divider.removeEventListener('pointerup', up);
      document.documentElement.classList.remove('ks-resizing');
    };
    divider.addEventListener('pointermove', move);
    divider.addEventListener('pointerup', up);
  });
  const fireResize = () => requestAnimationFrame(() => cbs.resize.forEach((f) => f()));

  chrome.querySelector('.ks-red')!.addEventListener('click', () => cbs.closeAll.forEach((f) => f()));
  chrome.querySelector('.ks-yellow')!.addEventListener('click', () => cbs.select.forEach((f) => f(PAGE_TAB)));
  chrome.querySelector('.ks-green')!.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  chrome.querySelector('#ks-newtab')!.addEventListener('click', () => cbs.newTab.forEach((f) => f()));
  tabsEl.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const tab = target.closest('.ks-tab') as HTMLElement | null;
    if (!tab) return;
    const id = Number(tab.dataset.id);
    if (target.closest('.ks-tab-x')) cbs.closeTab.forEach((f) => f(id));
    else cbs.select.forEach((f) => f(id));
  });
  window.addEventListener('resize', fireResize);
  document.addEventListener('fullscreenchange', fireResize);
  document.addEventListener('keydown', (e) => {
    // Ctrl/⌘+Shift+T: new tab, like Terminal.app's ⌘T (plain Ctrl+T belongs to the browser)
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      cbs.newTab.forEach((f) => f());
    }
  });

  return {
    showStage(visible) {
      stage.classList.toggle('open', visible);
      document.documentElement.classList.toggle('ks-stage-open', visible);
      if (visible) fireResize();
    },
    addHost() {
      const h = document.createElement('div');
      h.className = 'ks-host';
      hostsEl.appendChild(h);
      return h;
    },
    renderTabs(tabs, pageTitle, pageActive) {
      const show = tabs.length > 0;
      chrome.classList.toggle('open', show);
      document.documentElement.classList.toggle('ks-tabs', show);
      const all = [{ id: PAGE_TAB, title: pageTitle, active: pageActive }, ...tabs];
      tabsEl.innerHTML = all.map((t) =>
        `<div class="ks-tab${t.active ? ' active' : ''}" data-id="${t.id}" title="${esc(t.title)}${t.id === PAGE_TAB ? '' : ' (drag to a side to snap)'}" draggable="${t.id === PAGE_TAB ? 'false' : 'true'}">` +
        (t.id === PAGE_TAB ? '' : '<button class="ks-tab-x" aria-label="Close tab">×</button>') +
        `<span>${esc(t.title)}</span></div>`).join('');
      fireResize();
    },
    setTitle(title) { titleEl.textContent = title; },
    onSelect(cb) { cbs.select.push(cb); },
    onCloseTab(cb) { cbs.closeTab.push(cb); },
    onNewTab(cb) { cbs.newTab.push(cb); },
    onCloseAll(cb) { cbs.closeAll.push(cb); },
    onResize(cb) { cbs.resize.push(cb); },
    onSnap(cb) { cbs.snap.push(cb); },
    onDividerMove(cb) { cbs.divider.push(cb); },
    setDivider(ratio) {
      if (ratio === null) { divider.style.display = 'none'; return; }
      divider.style.display = 'block';
      divider.style.left = `calc(${(ratio * 100).toFixed(3)}% - 3px)`;
    },
  };
}
