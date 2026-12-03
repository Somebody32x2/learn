let counter = 0;

/** A node of a general tree: any number of children, kept in order. */
export class GNode {
  constructor(key) {
    this.id = `g${++counter}`;
    this.key = key;
    this.kind = 'node';
    this.children = [];
    this.parent = null;
  }
}

/**
 * A general (ordered) tree, linked: each node keeps its element, a parent link and a list of
 * its children. Heights count edges, so a leaf has height 0.
 */
export class GeneralTree {
  constructor(root = null) {
    this.root = root;
  }

  /** Build from nested arrays: ['A', ['B', ['E']], ['C']] is A with children B (child E) and C. */
  static parse(spec) {
    const build = ([key, ...kids], parent) => {
      const n = new GNode(key);
      n.parent = parent;
      n.children = kids.map((k) => build(k, n));
      return n;
    };
    return new GeneralTree(build(spec, null));
  }

  nodes(n = this.root, out = []) {
    if (n) {
      out.push(n);
      n.children.forEach((c) => this.nodes(c, out));
    }
    return out;
  }

  find(key) {
    return this.nodes().find((n) => n.key === key) ?? null;
  }

  get size() {
    return this.nodes().length;
  }

  isLeaf(n) {
    return n.children.length === 0;
  }

  /** Number of edges from the root down to n: one step per proper ancestor. */
  depth(n) {
    let d = 0;
    for (let p = n.parent; p; p = p.parent) d++;
    return d;
  }

  /** Edges on the longest path from n down to a leaf. Visits each node once: O(n). */
  height(n = this.root) {
    return n.children.length ? 1 + Math.max(...n.children.map((c) => this.height(c))) : 0;
  }

  /** The nodes on the path from n up to the root, n first. */
  ancestors(n) {
    const out = [];
    for (let p = n; p; p = p.parent) out.push(p);
    return out;
  }

  snapshot() {
    const s = (n) => ({ id: n.id, key: n.key, kind: 'node', label: null, children: n.children.map(s) });
    return this.root && s(this.root);
  }
}
