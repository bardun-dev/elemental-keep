// pathing.js — OWNER: enemy-engineer
// Weighted grid pathfinding (A*, binary heap) for ground minions. Load before minions.js.
// Cell cost: free 1; non-target structure / block = 1 + break time in cells walked;
// harmful ground tile (dps > 0) + hazardCost; the Core is never walked through.
window.EL = window.EL || {};

EL.Pathing = {
  cfg() { return EL.PATHING || { window: 4, hazardCost: 3, maxSearchesPerFrame: 4, repathMs: 1500 }; },

  // Counter that changes whenever the base layout changes.
  version(scene) {
    const s = scene.state;
    if (EL.Structures && EL.Structures.layoutVersion) return EL.Structures.layoutVersion(scene);
    if (s.layoutVersion != null) return s.layoutVersion;
    return (s.structures ? s.structures.length : 0) * 1000 + (s.tiles ? s.tiles.length : 0);
  },

  // Cost of entering cell (c,r) for minion e heading for target t, or Infinity if impassable.
  cellCost(scene, e, t, c, r, dpsSelf) {
    const cfg = this.cfg();
    let cost = 1;
    const b = scene.state.grid[r] && scene.state.grid[r][c];
    if (EL.Minions.up(b) && b !== t && !EL.Minions.ignores(scene, e, b)) {
      if (b.kind === 'core') return Infinity;
      const M = EL.Minions;
      const bd = b.kind === 'block' ? M.tileDef(b) : null;
      if (!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element))) {
        let dps = dpsSelf;
        if (bd) dps *= M.mult(bd.resist, e.element);
        const secs = Math.max(0, b.hp || 0) / Math.max(1, dps);
        cost += secs * e.speed / EL.TILE;
      }
    }
    const ter = scene.state.terrain && scene.state.terrain[r] && scene.state.terrain[r][c];
    if (ter) {
      const td = EL.Minions.tileDef(ter);
      if (td && (td.dps || 0) * EL.Minions.mult(td.dpsMult, e.element) > 0) cost += cfg.hazardCost;
    }
    return cost;
  },

  // Returns an array of {c,r} from the minion's cell to a cell adjacent to the target, or null.
  find(scene, e, t) {
    const cfg = this.cfg(), T = EL.TILE;
    const st = EL.Structures.tileAt(e.x, e.y);
    const n = t.size || 1;
    const tc0 = t.c, tr0 = t.r, tc1 = t.c + n - 1, tr1 = t.r + n - 1;
    const R = EL.Minions.ring(scene);
    let c0 = R.c0 - cfg.window, r0 = R.r0 - cfg.window, c1 = R.c1 + cfg.window, r1 = R.r1 + cfg.window;
    c0 = Math.min(c0, st.c, tc0); r0 = Math.min(r0, st.r, tr0);
    c1 = Math.max(c1, st.c, tc1); r1 = Math.max(r1, st.r, tr1);
    c0 = Math.max(0, c0); r0 = Math.max(0, r0); c1 = Math.min(EL.COLS - 1, c1); r1 = Math.min(EL.ROWS - 1, r1);
    const sc = Math.min(c1, Math.max(c0, st.c)), sr = Math.min(r1, Math.max(r0, st.r));
    const W = c1 - c0 + 1, H = r1 - r0 + 1;
    const dpsSelf = (e.def.damage / Math.max(1, e.def.rate)) * 1000;
    const inT = (c, r) => c >= tc0 && c <= tc1 && r >= tr0 && r <= tr1;
    // distance (in cells) from a cell to the target footprint
    const hh = (c, r) => {
      const dx = Math.max(tc0 - c, 0, c - tc1), dy = Math.max(tr0 - r, 0, r - tr1);
      return Math.max(0, Math.max(dx, dy) - 1);   // goal is any cell touching the footprint
    };
    const occupied = (c, r) => { const o = scene.state.grid[r] && scene.state.grid[r][c]; return !!EL.Minions.up(o) && !EL.Minions.ignores(scene, e, o); };
    const N = W * H;
    const g = new Float32Array(N).fill(Infinity);
    const from = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const costCache = new Float32Array(N).fill(-1);
    const costAt = (c, r) => {
      const i = (r - r0) * W + (c - c0);
      let v = costCache[i];
      if (v < 0) { v = this.cellCost(scene, e, t, c, r, dpsSelf); costCache[i] = v; }
      return v;
    };
    // binary heap of [f, idx]
    const hf = [], hi = [];
    const push = (f, i) => {
      let k = hf.length; hf.push(f); hi.push(i);
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hf[p] <= f) break;
        hf[k] = hf[p]; hi[k] = hi[p]; k = p;
      }
      hf[k] = f; hi[k] = i;
    };
    const pop = () => {
      const top = hi[0], lf = hf.pop(), li = hi.pop(), len = hf.length;
      if (len > 0) {
        let k = 0;
        for (;;) {
          let ch = 2 * k + 1;
          if (ch >= len) break;
          if (ch + 1 < len && hf[ch + 1] < hf[ch]) ch++;
          if (hf[ch] >= lf) break;
          hf[k] = hf[ch]; hi[k] = hi[ch]; k = ch;
        }
        hf[k] = lf; hi[k] = li;
      }
      return top;
    };
    const s0 = (sr - r0) * W + (sc - c0);
    g[s0] = 0; push(hh(sc, sr), s0);
    let goal = -1;
    while (hf.length) {
      const i = pop();
      if (closed[i]) continue;
      closed[i] = 1;
      const c = c0 + (i % W), r = r0 + ((i / W) | 0);
      // goal: this cell touches the target footprint (8-neighbourhood)
      if (!inT(c, r) && hh(c, r) === 0){ goal = i; break; }
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = c + dc, nr = r + dr;
        if (nc < c0 || nc > c1 || nr < r0 || nr > r1) continue;
        const ni = (nr - r0) * W + (nc - c0);
        if (closed[ni]) continue;
        let cost;
        if (inT(nc, nr)) continue;   // never enter the target; the adjacent cell is the goal
        cost = costAt(nc, nr);
        if (cost === Infinity) continue;
        if (dc && dr) {   // no corner cutting past a structure or the Core
          if (occupied(c + dc, r) || occupied(c, r + dr)) continue;
          cost *= 1.414;
        }
        const ng = g[i] + cost;
        if (ng < g[ni]) { g[ni] = ng; from[ni] = i; push(ng + hh(nc, nr), ni); }
      }
    }
    if (goal < 0) return null;
    const out = [];
    for (let i = goal; i >= 0; i = from[i]) out.push({ c: c0 + (i % W), r: r0 + ((i / W) | 0) });
    out.reverse();
    return out;
  }
};
