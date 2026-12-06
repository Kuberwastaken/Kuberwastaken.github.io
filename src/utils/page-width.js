// Width of the page terminal itself. Usually the window's width, but smaller
// when the page is one of several tiled panes, so layout decisions (mobile
// view, grid columns) should use this instead of window.innerWidth.

export function pageWidth() {
  const el = document.querySelector('.terminal-container');
  return el && el.clientWidth ? el.clientWidth : window.innerWidth;
}

/** Call `cb` whenever the page's width changes (window resize or tiling). Returns an unsubscribe. */
export function onPageResize(cb) {
  let last = pageWidth();
  const check = () => {
    const w = pageWidth();
    if (w !== last) { last = w; cb(w); }
  };
  window.addEventListener('resize', check);
  let ro = null;
  const el = document.querySelector('.terminal-container');
  if (el && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(check);
    ro.observe(el);
  }
  return () => {
    window.removeEventListener('resize', check);
    if (ro) ro.disconnect();
  };
}
