// Render shell output (ANSI SGR colours, \r progress lines, OSC 8 links) as HTML
// for the page terminal. Colours follow the site palette.

const PALETTE = [
  '#1b1b1b', '#ff6b6b', '#5abb9a', '#f5d58a', '#7fb4ff', '#e91e63', '#7fffd4', '#ffebcd',
  '#6b6358', '#ff8787', '#7fd9b8', '#ffe6a8', '#a5cbff', '#f06292', '#b2fff0', '#fffaf0',
];

function xterm256(n) {
  if (n < 16) return PALETTE[n];
  if (n >= 232) { const v = 8 + (n - 232) * 10; return `rgb(${v},${v},${v})`; }
  n -= 16;
  const c = (x) => (x ? 55 + x * 40 : 0);
  return `rgb(${c(Math.floor(n / 36))},${c(Math.floor(n / 6) % 6)},${c(n % 6)})`;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Apply carriage returns and backspaces the way a terminal would, line by line. */
export function normalizeTerminalText(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return lines.map((line) => {
    if (line.includes('\r')) {
      const parts = line.split('\r');
      // Later segments overwrite earlier ones from column 0.
      let cur = '';
      for (const p of parts) cur = p.length >= cur.length ? p : p + cur.slice(p.length);
      line = cur;
    }
    while (/[^\x08]\x08/.test(line)) line = line.replace(/[^\x08]\x08/, '');
    return line;
  }).join('\n');
}

export function ansiToHtml(input) {
  const text = normalizeTerminalText(input);
  let html = '';
  let st = { fg: null, bg: null, bold: false, dim: false, italic: false, underline: false, inverse: false };
  let open = false;
  let link = null;

  const openSpan = () => {
    const css = [];
    let fg = st.fg, bg = st.bg;
    if (st.inverse) { [fg, bg] = [bg || '#000', fg || '#ffebcd']; }
    if (fg) css.push(`color:${fg}`);
    if (bg) css.push(`background:${bg}`);
    if (st.bold) css.push('font-weight:700');
    if (st.dim) css.push('opacity:.65');
    if (st.italic) css.push('font-style:italic');
    if (st.underline) css.push('text-decoration:underline');
    if (css.length) { html += `<span style="${css.join(';')}">`; open = true; }
  };
  const closeSpan = () => { if (open) { html += '</span>'; open = false; } };

  // CSI (ESC [ ... final), OSC (ESC ] ... BEL/ST), other 2-byte escapes
  const re = /\x1b\[([0-9;?]*)([A-Za-z])|\x1b\]([^\x07\x1b]*)(?:\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>78DEHMc]/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    html += esc(text.slice(last, m.index));
    last = re.lastIndex;
    if (m[2] === 'm') {
      const codes = (m[1] || '0').split(';').map((x) => parseInt(x || '0', 10));
      for (let i = 0; i < codes.length; i++) {
        const c = codes[i];
        if (c === 0) st = { fg: null, bg: null, bold: false, dim: false, italic: false, underline: false, inverse: false };
        else if (c === 1) st.bold = true;
        else if (c === 2) st.dim = true;
        else if (c === 3) st.italic = true;
        else if (c === 4) st.underline = true;
        else if (c === 7) st.inverse = true;
        else if (c === 22) { st.bold = false; st.dim = false; }
        else if (c === 23) st.italic = false;
        else if (c === 24) st.underline = false;
        else if (c === 27) st.inverse = false;
        else if (c >= 30 && c <= 37) st.fg = PALETTE[c - 30];
        else if (c === 39) st.fg = null;
        else if (c >= 40 && c <= 47) st.bg = PALETTE[c - 40];
        else if (c === 49) st.bg = null;
        else if (c >= 90 && c <= 97) st.fg = PALETTE[c - 90 + 8];
        else if (c >= 100 && c <= 107) st.bg = PALETTE[c - 100 + 8];
        else if ((c === 38 || c === 48) && codes[i + 1] === 5) {
          const col = xterm256(codes[i + 2] || 0);
          if (c === 38) st.fg = col; else st.bg = col;
          i += 2;
        } else if ((c === 38 || c === 48) && codes[i + 1] === 2) {
          const col = `rgb(${codes[i + 2] || 0},${codes[i + 3] || 0},${codes[i + 4] || 0})`;
          if (c === 38) st.fg = col; else st.bg = col;
          i += 4;
        }
      }
      closeSpan();
      openSpan();
    } else if (m[3] !== undefined) {
      // OSC 8 hyperlink: ESC ] 8 ; params ; URI ST
      const osc = m[3];
      if (osc.startsWith('8;')) {
        const uri = osc.slice(osc.indexOf(';', 2) + 1);
        if (uri && /^(https?:|mailto:)/.test(uri)) { closeSpan(); html += `<a href="${esc(uri)}" target="_blank" rel="noopener">`; link = uri; openSpan(); }
        else if (!uri && link) { closeSpan(); html += '</a>'; link = null; openSpan(); }
      }
    }
    // Cursor movement / erase sequences have no meaning in a scrolling page: dropped.
  }
  html += esc(text.slice(last));
  closeSpan();
  if (link) html += '</a>';
  // Bare URLs become links too.
  return html.replace(/(^|[\s(])(https?:\/\/[^\s<>"')]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
}
