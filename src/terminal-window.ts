/**
 * The tab chrome and the stage, macOS Terminal style. Tab 1 is the page itself;
 * programs get tabs 2, 3… Tabs (the page included) can be dragged onto the
 * screen to tile them: system.ts decides the layout, this file draws the bar,
 * the drop preview (an outline) and the dividers, and hosts the panes.
 */
import type { Rect } from './tiling';

export interface TabInfo { id: number; title: string; active: boolean; focused: boolean }

/** Id of the page's own tab (never closable). */
export const PAGE_TAB = 0;

export interface DividerHandle { key: string; dir: 'row' | 'col'; line: Rect; onDrag: (x: number, y: number) => void; onEnd?: () => void }

export interface TerminalWindow {
  /** Show or hide the stage that holds program panes. */
  showStage(visible: boolean, transparent?: boolean): void;
  /** New, empty element for a tab's content. */
  addHost(): HTMLElement;
  /** Program tabs (the page tab is always first); the bar shows when there's at least one. */
  renderTabs(tabs: TabInfo[], page: { title: string; active: boolean; focused: boolean }): void;
  setTitle(title: string): void;
  /** Area panes can occupy, in viewport pixels (below the tab bar). */
  stageRect(): Rect;
  /** Dividers between tiled panes (positions relative to the stage). */
  setDividers(list: DividerHandle[]): void;
  /** Called while a tab is dragged: return the outline to preview, or null. */
  setDropPreview(fn: (id: number, x: number, y: number) => Rect | null): void;
  onDrop(cb: (id: number, x: number, y: number) => void): void;
  onSelect(cb: (id: number) => void): void;
  onCloseTab(cb: (id: number) => void): void;
  onNewTab(cb: () => void): void;
  onCloseAll(cb: () => void): void;
  onResize(cb: () => void): void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const CHROME_H = 58;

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
  stage.innerHTML = '<div id="kuber-layout"><div id="ks-hosts"></div><div id="ks-dividers"></div></div>';
  const preview = document.createElement('div');
  preview.id = 'ks-drop-preview';
  const dragGhost = document.createElement('div');
  dragGhost.id = 'ks-drag-ghost';
  document.body.appendChild(stage);
  document.body.appendChild(chrome);
  document.body.appendChild(preview);
  document.body.appendChild(dragGhost);

  const tabsEl = chrome.querySelector('#ks-tabs') as HTMLElement;
  const hostsEl = stage.querySelector('#ks-hosts') as HTMLElement;
  const dividersEl = stage.querySelector('#ks-dividers') as HTMLElement;
  const titleEl = chrome.querySelector('#ks-wtitle') as HTMLElement;

  const cbs = {
    select: [] as Array<(id: number) => void>,
    closeTab: [] as Array<(id: number) => void>,
    newTab: [] as Array<() => void>,
    closeAll: [] as Array<() => void>,
    resize: [] as Array<() => void>,
    drop: [] as Array<(id: number, x: number, y: number) => void>,
  };
  let previewFn: ((id: number, x: number, y: number) => Rect | null) | null = null;
  const dividerEls = new Map<string, HTMLElement>();
  const dividerInfo = new WeakMap<HTMLElement, DividerHandle>();
  const fireResize = () => requestAnimationFrame(() => cbs.resize.forEach((f) => f()));

  chrome.querySelector('.ks-red')!.addEventListener('click', () => cbs.closeAll.forEach((f) => f()));
  chrome.querySelector('.ks-yellow')!.addEventListener('click', () => cbs.select.forEach((f) => f(PAGE_TAB)));
  chrome.querySelector('.ks-green')!.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  chrome.querySelector('#ks-newtab')!.addEventListener('click', () => cbs.newTab.forEach((f) => f()));

  // Tabs: click to show, × to close, drag onto the screen to tile. Pointer events
  // (not HTML drag-and-drop) so mice, trackpads and pens all behave the same.
  tabsEl.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement;
    const tab = target.closest('.ks-tab') as HTMLElement | null;
    if (!tab || e.button !== 0) return;
    const id = Number(tab.dataset.id);
    if (target.closest('.ks-tab-x')) return; // handled on click
    // Phones and touch screens: tabs just switch on tap, no dragging/tiling
    if (window.innerWidth <= 768 || matchMedia('(pointer: coarse)').matches) {
      tab.addEventListener('pointerup', () => cbs.select.forEach((f) => f(id)), { once: true });
      return;
    }
    const startX = e.clientX, startY = e.clientY;
    let dragging = false;
    const move = (ev: PointerEvent) => {
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      if (!dragging) {
        dragging = true;
        document.documentElement.classList.add('ks-dragging-tab');
        dragGhost.textContent = tab.title.replace(/ \(drag.*\)$/, '');
        dragGhost.classList.add('on');
      }
      dragGhost.style.transform = `translate(${ev.clientX + 12}px, ${ev.clientY + 10}px)`;
      const r = previewFn?.(id, ev.clientX, ev.clientY) || null;
      if (r) {
        preview.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
        preview.classList.add('on');
      } else preview.classList.remove('on');
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      preview.classList.remove('on');
      dragGhost.classList.remove('on');
      document.documentElement.classList.remove('ks-dragging-tab');
      if (dragging) {
        if (ev.type === 'pointerup') cbs.drop.forEach((f) => f(id, ev.clientX, ev.clientY));
      } else {
        cbs.select.forEach((f) => f(id));
      }
    };
    // Window-level so a redrawn tab bar or a fast drag can't lose the release
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  tabsEl.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.ks-tab-x')) return;
    const tab = target.closest('.ks-tab') as HTMLElement | null;
    if (tab) cbs.closeTab.forEach((f) => f(Number(tab.dataset.id)));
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
    showStage(visible, transparent = false) {
      stage.classList.toggle('open', visible);
      stage.classList.toggle('see-through', visible && transparent);
      document.documentElement.classList.toggle('ks-stage-open', visible && !transparent);
    },
    addHost() {
      const h = document.createElement('div');
      h.className = 'ks-host';
      h.style.display = 'none';
      hostsEl.appendChild(h);
      return h;
    },
    renderTabs(tabs, page) {
      const show = tabs.length > 0;
      chrome.classList.toggle('open', show);
      document.documentElement.classList.toggle('ks-tabs', show);
      const all = [{ id: PAGE_TAB, title: page.title, active: page.active, focused: page.focused }, ...tabs];
      tabsEl.innerHTML = all.map((t) =>
        `<div class="ks-tab${t.active ? ' active' : ''}${t.focused ? ' focused' : ''}" data-id="${t.id}" title="${esc(t.title)} (drag onto the screen to tile)">` +
        (t.id === PAGE_TAB ? '' : '<button class="ks-tab-x" aria-label="Close tab">×</button>') +
        `<span>${esc(t.title)}</span></div>`).join('');
    },
    setTitle(title) { titleEl.textContent = title; },
    stageRect() {
      const top = chrome.classList.contains('open') ? CHROME_H : 0;
      // Phones: leave room for the terminal key bar so it doesn't cover the last rows
      const keys = document.getElementById('kuber-vkeys');
      const bottom = keys && getComputedStyle(keys).display !== 'none' ? keys.offsetHeight : 0;
      return { x: 0, y: top, w: window.innerWidth, h: window.innerHeight - top - bottom };
    },
    setDividers(list) {
      // Update dividers in place (keyed by their position in the layout) so the
      // one being dragged isn't replaced mid-drag by the re-layout it triggers.
      const keep = new Set(list.map((d) => d.key));
      for (const [key, el] of dividerEls) {
        if (!keep.has(key)) { el.remove(); dividerEls.delete(key); }
      }
      for (const d of list) {
        let el = dividerEls.get(d.key);
        if (!el) {
          el = document.createElement('div');
          dividerEls.set(d.key, el);
          dividersEl.appendChild(el);
          const div = el;
          div.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const info = dividerInfo.get(div)!;
            const cls = info.dir === 'row' ? 'ks-resizing-x' : 'ks-resizing-y';
            document.documentElement.classList.add(cls);
            // Follow the pointer on the whole window: the release is always
            // caught, so the resize cursor can't get stuck.
            const move = (ev: PointerEvent) => dividerInfo.get(div)?.onDrag(ev.clientX, ev.clientY);
            const up = () => {
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', up);
              window.removeEventListener('pointercancel', up);
              window.removeEventListener('blur', up);
              document.documentElement.classList.remove('ks-resizing-x', 'ks-resizing-y');
              dividerInfo.get(div)?.onEnd?.();
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
            window.addEventListener('blur', up);
          });
        }
        dividerInfo.set(el, d);
        el.className = `ks-divider ${d.dir}`;
        el.style.cssText = `left:${d.line.x}px;top:${d.line.y}px;width:${d.line.w}px;height:${d.line.h}px`;
      }
    },
    setDropPreview(fn) { previewFn = fn; },
    onDrop(cb) { cbs.drop.push(cb); },
    onSelect(cb) { cbs.select.push(cb); },
    onCloseTab(cb) { cbs.closeTab.push(cb); },
    onNewTab(cb) { cbs.newTab.push(cb); },
    onCloseAll(cb) { cbs.closeAll.push(cb); },
    onResize(cb) { cbs.resize.push(cb); },
  };
}
