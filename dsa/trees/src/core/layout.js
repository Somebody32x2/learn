/**
 * Inorder-column layout: every node gets its own column, left to right in inorder.
 * Because of this, a rotation only ever moves nodes up or down, never sideways.
 *
 * A node with a `children` array (a general tree, any number of children) is laid out
 * differently: each leaf gets a column, and a parent sits centered over its first and last
 * child. Its height counts edges, so a leaf has height 0.
 */
export const COL = { node: 50, subtree: 66, empty: 46 };
export const LEVEL = 70;
export const R = 19;
export const triHeight = (h) => 26 + 16 * h;

export function layout(root) {
  const items = new Map();
  const edges = [];
  let cursor = 0;
  let maxY = 0;

  const walk = (n, depth, parent) => {
    if (!n) return 0;
    if (n.children) return walkGeneral(n, depth, parent);
    const hl = walk(n.left, depth + 1, n);
    const x = cursor + COL[n.kind] / 2;
    cursor += COL[n.kind];
    const y = depth * LEVEL - (n.kind === 'node' ? 0 : 12);
    const item = { id: n.id, node: n, x, y, depth, parent: parent?.id ?? null };
    items.set(n.id, item);
    const hr = walk(n.right, depth + 1, n);

    item.h = n.kind === 'node' ? 1 + Math.max(hl, hr) : n.kind === 'subtree' ? n.height : 0;
    item.bal = n.kind === 'node' ? hl - hr : null;
    item.bottom = y + (n.kind === 'node' ? R : n.kind === 'subtree' ? triHeight(n.height) : 26);
    maxY = Math.max(maxY, item.bottom);
    if (parent) edges.push({ key: `${parent.id}>${n.id}`, from: parent.id, to: n.id });
    return item.h;
  };

  const walkGeneral = (n, depth, parent) => {
    const y = depth * LEVEL;
    const item = { id: n.id, node: n, x: 0, y, depth, parent: parent?.id ?? null, bal: null, bottom: y + R };
    items.set(n.id, item);
    if (parent) edges.push({ key: `${parent.id}>${n.id}`, from: parent.id, to: n.id });
    maxY = Math.max(maxY, item.bottom);
    if (!n.children.length) {
      item.x = cursor + COL.node / 2;
      cursor += COL.node;
      item.h = 0;
      return 0;
    }
    item.h = 1 + Math.max(...n.children.map((c) => walkGeneral(c, depth + 1, n)));
    item.x = (items.get(n.children[0].id).x + items.get(n.children.at(-1).id).x) / 2;
    return item.h;
  };

  walk(root, 0, null);
  return { items, edges, width: cursor, maxY };
}
