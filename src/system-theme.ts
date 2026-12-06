/**
 * kuber.studio look for the full-screen terminal: same black/almond palette,
 * #5abb9a accent and Geist Mono as the page terminal. The overlay copies the
 * page background (solid or gradient, from the `background` command) when it opens.
 */
export const SITE_FONT = '"Geist Mono", "JetBrains Mono", ui-monospace, monospace';

export const XTERM_THEME = {
  background: 'rgba(0,0,0,0)',
  foreground: '#ffebcd',
  cursor: '#ffebcd',
  cursorAccent: '#000000',
  selectionBackground: 'rgba(90,187,154,0.35)',
  black: '#1b1b1b',
  red: '#ff6b6b',
  green: '#5abb9a',
  yellow: '#f5d58a',
  blue: '#7fb4ff',
  magenta: '#e91e63',
  cyan: '#7fffd4',
  white: '#ffebcd',
  brightBlack: '#6b6358',
  brightRed: '#ff8787',
  brightGreen: '#7fd9b8',
  brightYellow: '#ffe6a8',
  brightBlue: '#a5cbff',
  brightMagenta: '#f06292',
  brightCyan: '#b2fff0',
  brightWhite: '#fffaf0',
};

const CSS = `
/* Tab chrome: title bar + tab row pinned to the top of the page (only with 2+ tabs) */
#ks-chrome { position: fixed; top: 0; left: 0; right: 0; z-index: 2147483001; display: none; flex-direction: column;
  font-family: ${SITE_FONT}; user-select: none; -webkit-user-select: none; }
#ks-chrome.open { display: flex; }
#ks-titlebar { position: relative; height: 30px; display: flex; align-items: center; justify-content: center; background: #1c1b19; }
.ks-lights { position: absolute; left: 12px; top: 0; bottom: 0; display: flex; align-items: center; gap: 8px; }
.ks-light { width: 12px; height: 12px; border-radius: 50%; border: none; padding: 0; cursor: pointer; position: relative; }
.ks-red { background: #ff5f57; } .ks-yellow { background: #febc2e; } .ks-green { background: #28c840; }
.ks-lights:hover .ks-light::after { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font: 700 9px/1 -apple-system, BlinkMacSystemFont, sans-serif; color: rgba(0,0,0,.55); }
.ks-lights:hover .ks-red::after { content: '×'; font-size: 11px; }
.ks-lights:hover .ks-yellow::after { content: '–'; }
.ks-lights:hover .ks-green::after { content: '+'; font-size: 10px; }
#ks-wtitle { color: rgba(255,235,205,.62); font-size: 12px; max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#ks-tabbar { display: flex; height: 28px; background: #141413; border-top: 1px solid rgba(255,235,205,.06); border-bottom: 1px solid rgba(255,235,205,.1); }
#ks-tabs { flex: 1; display: flex; min-width: 0; }
.ks-tab { flex: 1 1 0; min-width: 0; position: relative; display: flex; align-items: center; justify-content: center;
  padding: 0 26px; color: rgba(255,235,205,.5); font-size: 12px; cursor: default; border-right: 1px solid rgba(255,235,205,.08); }
.ks-tab span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ks-tab:hover { background: rgba(255,235,205,.04); }
.ks-tab.active { background: #000; color: #ffebcd; }
.ks-tab.active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: #000; }
.ks-tab-x { position: absolute; left: 6px; width: 16px; height: 16px; border-radius: 4px; border: none; background: none;
  color: rgba(255,235,205,.6); font-size: 13px; line-height: 16px; padding: 0; cursor: pointer; opacity: 0; }
.ks-tab:hover .ks-tab-x { opacity: 1; }
.ks-tab-x:hover { background: rgba(255,235,205,.12); color: #ffebcd; }
#ks-newtab { width: 30px; flex-shrink: 0; border: none; background: none; color: rgba(255,235,205,.55); font-size: 17px; cursor: pointer; }
#ks-newtab:hover { color: #5abb9a; background: rgba(255,235,205,.04); }
/* The page shifts below the bar while it shows */
html.ks-tabs .terminal-container { margin-top: 58px; height: calc(100vh - 58px); }
/* Program tabs fill the screen under the bar */
#ks-stage { position: fixed; left: 0; right: 0; bottom: 0; top: 0; z-index: 2147483000; display: none; background: #000; }
html.ks-tabs #ks-stage { top: 58px; }
#ks-stage.open { display: flex; }
html.ks-stage-open, html.ks-stage-open body { overflow: hidden; }
#kuber-layout { flex: 1; min-height: 0; display: flex; flex-direction: row; }
#ks-hosts { flex: 1; min-width: 0; position: relative; }
#ks-divider { display: none; position: absolute; top: 0; bottom: 0; width: 7px; cursor: col-resize; z-index: 2; touch-action: none; }
#ks-divider::after { content: ''; position: absolute; top: 0; bottom: 0; left: 3px; width: 1px; background: rgba(255,235,205,.18); }
#ks-divider:hover::after, html.ks-resizing #ks-divider::after { background: #5abb9a; width: 2px; }
html.ks-resizing, html.ks-resizing * { cursor: col-resize !important; user-select: none !important; }
#kuber-layout { position: relative; }
#ks-snap { position: fixed; left: 0; right: 0; bottom: 0; top: 58px; z-index: 2147483002; display: none; gap: 10px; padding: 10px; }
#ks-snap.open { display: flex; }
.ks-snap-zone { flex: 1; border: 2px dashed rgba(255,235,205,.25); border-radius: 10px; display: flex; align-items: center; justify-content: center;
  color: rgba(255,235,205,.6); font: 14px ${SITE_FONT}; background: rgba(0,0,0,.35); transition: background .1s ease, border-color .1s ease; }
.ks-snap-zone.hot { border-color: #5abb9a; background: rgba(90,187,154,.15); color: #5abb9a; }
.ks-tab[draggable="true"] { cursor: grab; }
.ks-host { position: absolute; top: 0; bottom: 0; left: 0; right: 0; padding: 8px 6px 6px 14px; }
.ks-host > .ks-xterm-host, .ks-xterm-host { width: 100%; height: 100%; }
.ks-parking { position: fixed; left: -10000px; top: 0; width: 960px; height: 600px; visibility: hidden; pointer-events: none; }
.ks-host .xterm, .ks-xterm-host .xterm { height: 100%; }
.ks-host .xterm-viewport { background: transparent !important; }
.ks-host .xterm .xterm-viewport::-webkit-scrollbar { width: 6px; background: transparent; }
.ks-host .xterm .xterm-viewport::-webkit-scrollbar-thumb { background: #ffebcd; border-radius: 10px; }
.xterm-helper-textarea { font-size: 16px !important; }
html.ks-dragging body { outline: 2px dashed #5abb9a; outline-offset: -6px; }
/* App tabs (DOOM) */
.ks-app-host { padding: 0; }
.ks-doom { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: #000; }
.ks-doom-canvas { width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; outline: none; touch-action: none; }
.ks-doom-status { position: absolute; color: #ffebcd; font: 14px ${SITE_FONT}; }
.ks-doom-pad { display: none; position: absolute; inset: auto 0 0 0; padding: 12px 14px; justify-content: space-between; align-items: flex-end;
  pointer-events: none; }
@media (pointer: coarse) { .ks-doom-pad { display: flex; } }
.ks-doom-pad button { pointer-events: auto; border: 1px solid rgba(255,235,205,.35); background: rgba(0,0,0,.45); color: #ffebcd;
  font: 700 13px ${SITE_FONT}; border-radius: 10px; touch-action: none; user-select: none; -webkit-user-select: none; }
.ks-doom-pad button.on { background: rgba(90,187,154,.55); }
.ks-doom-dpad { display: grid; grid-template-columns: repeat(3, 54px); grid-template-rows: repeat(3, 54px); gap: 4px; }
.ks-doom-dpad .up { grid-column: 2; grid-row: 1; } .ks-doom-dpad .left { grid-column: 1; grid-row: 2; }
.ks-doom-dpad .right { grid-column: 3; grid-row: 2; } .ks-doom-dpad .down { grid-column: 2; grid-row: 3; }
.ks-doom-actions { display: grid; grid-template-columns: repeat(3, auto); gap: 6px; align-items: end; justify-items: end; }
.ks-doom-actions .small { padding: 8px 10px; font-size: 11px; }
.ks-doom-actions .use { grid-column: 2; width: 64px; height: 64px; border-radius: 50%; }
.ks-doom-actions .fire { grid-column: 3; width: 78px; height: 78px; border-radius: 50%; border-color: rgba(233,30,99,.6); }
.split-bottom { flex-direction: column !important; }
.split-right #split-pane { width: 50%; border-left: 1px solid #333; }
.split-bottom #split-pane { height: 50%; border-top: 1px solid #333; }
#kuber-vkeys { display: none; position: fixed; bottom: 0; left: 0; width: 100%; background: #111; border-top: 1px solid #333; z-index: 2147483647; padding: 3px 4px; }
@media (pointer: coarse) { html.ks-stage-open #kuber-vkeys { display: block; } }
.vkey-row { display: flex; gap: 3px; align-items: center; height: 34px; }
.vkey-row + .vkey-row { margin-top: 2px; }
.kuber-vkey { flex-shrink: 0; min-width: 36px; height: 30px; background: #222; color: #ffebcd; border: none; border-radius: 5px;
  font-family: ${SITE_FONT}; font-size: 13px; padding: 0 5px; touch-action: manipulation; user-select: none; }
.kuber-vkey:active { background: #333; }
.kuber-vkey.active { background: #5abb9a; color: #000; }
.kuber-vkey.dictating { background: #e91e63; color: #fff; }
.vkey-spacer { flex: 1; }
#split-pane { display: flex; flex-direction: column; background: #000; }
#split-pane iframe { flex: 1; width: 100%; border: none; }
#become-container { position: fixed; inset: 0; z-index: 2147483646; background: #000; }
#become-container iframe { width: 100%; height: 100%; border: none; }
`;

let installed = false;
export function installSystemTheme(): void {
  if (installed) return;
  installed = true;
  const style = document.createElement('style');
  style.id = 'ks-theme';
  style.textContent = CSS;
  document.head.appendChild(style);
}
