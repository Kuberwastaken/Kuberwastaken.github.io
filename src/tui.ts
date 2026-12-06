/**
 * Small terminal UI helpers (menus and line prompts) drawn straight into a
 * terminal, for flows like Claude / Codex sign-in that used to open panels.
 * Keys arrive through the terminal's raw mode, already parsed into names
 * ('ArrowUp', 'Enter', 'Backspace', 'Ctrl+C', or a printable character).
 */
import type { TerminalLike } from './commands/index';

const ESC = '\x1b[';
export const C = {
  reset: `${ESC}0m`,
  bold: `${ESC}1m`,
  dim: `${ESC}2m`,
  accent: `${ESC}38;2;90;187;154m`, // #5abb9a
  almond: `${ESC}38;2;255;235;205m`, // #ffebcd
  pink: `${ESC}38;2;233;30;99m`,
  red: `${ESC}31m`,
  green: `${ESC}32m`,
};

export class Cancelled extends Error {
  constructor() { super('cancelled'); }
}

const w = (t: TerminalLike, s: string) => t.writeOutput(s.replace(/\r?\n/g, '\r\n'));

/** OSC 8 hyperlink so the URL is clickable in xterm. */
export function link(url: string, text = url): string {
  return `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`;
}

/** Printable width of a string (colour codes and link wrappers removed). */
export function visibleLength(s: string): number {
  return s.replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b\]8;;[^\x07]*\x07/g, '').length;
}

/** Box-drawn header like Claude Code's own welcome box (fits narrow terminals). */
export function box(t: TerminalLike, lines: string[], width = 58): void {
  const visible = visibleLength;
  const maxInner = Math.max(20, t.getSize().cols - 2);
  const inner = Math.min(maxInner, Math.max(width, ...lines.map((l) => visible(l) + 2)));
  w(t, `${C.accent}╭${'─'.repeat(inner)}╮${C.reset}\n`);
  for (const l of lines) {
    w(t, `${C.accent}│${C.reset} ${l}${' '.repeat(Math.max(0, inner - visible(l) - 1))}${C.accent}│${C.reset}\n`);
  }
  w(t, `${C.accent}╰${'─'.repeat(inner)}╯${C.reset}\n`);
}

export interface MenuOption { label: string; hint?: string }

/** Arrow-key / number menu. Resolves to the chosen index; rejects with Cancelled on Esc/Ctrl+C. */
export function select(t: TerminalLike, title: string, options: MenuOption[], initial = 0): Promise<number> {
  return new Promise((resolve, reject) => {
    let idx = initial;
    let drawn = 0;
    const draw = () => {
      if (drawn) w(t, `${ESC}${drawn}A\r${ESC}J`);
      let out = `${C.bold}${title}${C.reset}\n\n`;
      options.forEach((o, i) => {
        const on = i === idx;
        out += `${on ? `${C.accent}❯` : ' '} ${i + 1}. ${o.label}${on ? C.reset : ''}${o.hint ? ` ${C.dim}· ${o.hint}${C.reset}` : ''}\n`;
      });
      out += `\n${C.dim}↑/↓ to move · Enter to select · Esc to cancel${C.reset}\n`;
      w(t, out);
      // Count screen rows, not text lines: a line wider than the terminal wraps,
      // and moving up too few rows would stack a fresh copy of the menu each redraw.
      const cols = Math.max(1, t.getSize().cols);
      drawn = out.split('\n').slice(0, -1)
        .reduce((rows, line) => rows + Math.max(1, Math.ceil(visibleLength(line) / cols)), 0);
    };
    w(t, `${ESC}?25l`);
    draw();
    const done = (fn: () => void) => { t.exitRawMode(); w(t, `${ESC}?25h`); fn(); };
    t.enterRawMode((key) => {
      if (key === 'ArrowUp' || key === 'k') { idx = (idx + options.length - 1) % options.length; draw(); }
      else if (key === 'ArrowDown' || key === 'j' || key === 'Tab') { idx = (idx + 1) % options.length; draw(); }
      else if (/^[1-9]$/.test(key) && Number(key) <= options.length) { idx = Number(key) - 1; draw(); done(() => resolve(idx)); }
      else if (key === 'Enter') done(() => resolve(idx));
      else if (key === 'Escape' || key === 'Ctrl+C' || key === 'q') done(() => reject(new Cancelled()));
    });
  });
}

/** Single-line prompt with editing and paste. `mask` shows • instead of the text (API keys). */
export function readLine(t: TerminalLike, prompt: string, opts: { mask?: boolean } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    let buf = '';
    const show = (s: string) => (opts.mask ? '•'.repeat(Math.min(s.length, 48)) : s);
    // Long input (a pasted sign-in code) wraps: go back up the rows it took before redrawing.
    let rows = 1;
    const redraw = () => {
      const up = rows > 1 ? `${ESC}${rows - 1}A` : '';
      const text = `${prompt}${show(buf)}`;
      w(t, `\r${up}${ESC}J${text}`);
      const cols = Math.max(1, t.getSize().cols);
      rows = Math.max(1, Math.ceil(visibleLength(text) / cols));
    };
    redraw();
    t.enterRawMode((key) => {
      if (key === 'Enter') { t.exitRawMode(); w(t, '\n'); resolve(buf.trim()); return; }
      if (key === 'Ctrl+C' || key === 'Escape') { t.exitRawMode(); w(t, '\n'); reject(new Cancelled()); return; }
      if (key === 'Backspace') { buf = buf.slice(0, -1); redraw(); return; }
      if (key === 'Ctrl+U') { buf = ''; redraw(); return; }
      if (key.length === 1 && key >= ' ') { buf += key; redraw(); }
    });
  });
}

/** Wait for Enter (true) or Esc/Ctrl+C (false). */
export function waitEnter(t: TerminalLike): Promise<boolean> {
  return new Promise((resolve) => {
    t.enterRawMode((key) => {
      if (key === 'Enter') { t.exitRawMode(); resolve(true); }
      else if (key === 'Escape' || key === 'Ctrl+C') { t.exitRawMode(); resolve(false); }
    });
  });
}

export const write = w;
