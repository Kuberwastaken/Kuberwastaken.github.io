/**
 * Tiling layout: a binary split tree of panes, like tmux or editor groups.
 * Each leaf shows one tab (by id); each split divides its rectangle into two,
 * side by side ('row') or stacked ('col'), at `ratio` (share of the first child).
 */

export type Leaf = { kind: 'leaf'; id: number };
export type Split = { kind: 'split'; dir: 'row' | 'col'; ratio: number; a: TileNode; b: TileNode };
export type TileNode = Leaf | Split;
export type Side = 'left' | 'right' | 'top' | 'bottom';
export interface Rect { x: number; y: number; w: number; h: number }

export const leaf = (id: number): Leaf => ({ kind: 'leaf', id });

export function leafIds(n: TileNode): number[] {
  return n.kind === 'leaf' ? [n.id] : [...leafIds(n.a), ...leafIds(n.b)];
}

export function contains(n: TileNode, id: number): boolean {
  return n.kind === 'leaf' ? n.id === id : contains(n.a, id) || contains(n.b, id);
}

/** Remove a pane; its sibling takes the parent's space. null when the tree empties. */
export function removeLeaf(n: TileNode, id: number): TileNode | null {
  if (n.kind === 'leaf') return n.id === id ? null : n;
  const a = removeLeaf(n.a, id);
  const b = removeLeaf(n.b, id);
  if (!a) return b;
  if (!b) return a;
  return { ...n, a, b };
}

/** Show `newId` in the pane that currently shows `oldId`. */
export function replaceLeaf(n: TileNode, oldId: number, newId: number): TileNode {
  if (n.kind === 'leaf') return n.id === oldId ? leaf(newId) : n;
  return { ...n, a: replaceLeaf(n.a, oldId, newId), b: replaceLeaf(n.b, oldId, newId) };
}

/** Swap the tabs shown in two panes. */
export function swapLeaves(n: TileNode, x: number, y: number): TileNode {
  if (n.kind === 'leaf') return n.id === x ? leaf(y) : n.id === y ? leaf(x) : n;
  return { ...n, a: swapLeaves(n.a, x, y), b: swapLeaves(n.b, x, y) };
}

const splitNode = (existing: TileNode, newId: number, side: Side): Split => {
  const dir = side === 'left' || side === 'right' ? 'row' : 'col';
  const first = side === 'left' || side === 'top';
  return { kind: 'split', dir, ratio: 0.5, a: first ? leaf(newId) : existing, b: first ? existing : leaf(newId) };
};

/** Put `newId` next to pane `targetId` on `side` (targetId null: next to the whole layout). */
export function splitAt(n: TileNode, targetId: number | null, newId: number, side: Side): TileNode {
  if (targetId === null) return splitNode(n, newId, side);
  if (n.kind === 'leaf') return n.id === targetId ? splitNode(n, newId, side) : n;
  return { ...n, a: splitAt(n.a, targetId, newId, side), b: splitAt(n.b, targetId, newId, side) };
}

export interface DividerInfo {
  /** Path from the root ('' root, 'a'/'b' children…), used to update its ratio. */
  path: string;
  dir: 'row' | 'col';
  /** The split's own rectangle (for turning a pointer position into a ratio). */
  area: Rect;
  /** Where the divider line is. */
  line: Rect;
}

/** Rectangles for every pane plus the divider lines, inside `area`. */
export function computeLayout(n: TileNode, area: Rect): { panes: Map<number, Rect>; dividers: DividerInfo[] } {
  const panes = new Map<number, Rect>();
  const dividers: DividerInfo[] = [];
  const walk = (node: TileNode, r: Rect, path: string) => {
    if (node.kind === 'leaf') { panes.set(node.id, r); return; }
    if (node.dir === 'row') {
      const wa = Math.round(r.w * node.ratio);
      walk(node.a, { x: r.x, y: r.y, w: wa, h: r.h }, path + 'a');
      walk(node.b, { x: r.x + wa, y: r.y, w: r.w - wa, h: r.h }, path + 'b');
      dividers.push({ path, dir: 'row', area: r, line: { x: r.x + wa - 3, y: r.y, w: 6, h: r.h } });
    } else {
      const ha = Math.round(r.h * node.ratio);
      walk(node.a, { x: r.x, y: r.y, w: r.w, h: ha }, path + 'a');
      walk(node.b, { x: r.x, y: r.y + ha, w: r.w, h: r.h - ha }, path + 'b');
      dividers.push({ path, dir: 'col', area: r, line: { x: r.x, y: r.y + ha - 3, w: r.w, h: 6 } });
    }
  };
  walk(n, area, '');
  return { panes, dividers };
}

export function setRatio(n: TileNode, path: string, ratio: number): TileNode {
  if (n.kind === 'leaf') return n;
  if (path === '') return { ...n, ratio: Math.min(0.88, Math.max(0.12, ratio)) };
  return path[0] === 'a'
    ? { ...n, a: setRatio(n.a, path.slice(1), ratio) }
    : { ...n, b: setRatio(n.b, path.slice(1), ratio) };
}

/** Half of `r` on `side` (drop preview for a split). */
export function half(r: Rect, side: Side): Rect {
  if (side === 'left') return { x: r.x, y: r.y, w: r.w / 2, h: r.h };
  if (side === 'right') return { x: r.x + r.w / 2, y: r.y, w: r.w / 2, h: r.h };
  if (side === 'top') return { x: r.x, y: r.y, w: r.w, h: r.h / 2 };
  return { x: r.x, y: r.y + r.h / 2, w: r.w, h: r.h / 2 };
}
