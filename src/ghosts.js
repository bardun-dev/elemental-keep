// ghosts.js — OWNER: combat-engineer (docs/DESIGN.md v87)
// Ghost Field: tiles, blocks and Mage Towers with `ghostEvery` > 0 make ghosts that fly at a foe and blind it.
// Ghosts are not minions: no HP, no damage, nothing can attack them.
window.EL = window.EL || {};

EL.Ghosts = {
  LEASH: 60,    // px past ghostRange (from the source) before a chased foe is let go
  TOUCH: 10,    // px at which a ghost has reached its foe
  FADE: 300,    // ms to fade in
  ALPHA: 0.7,
  COLOR: 0xb9c8ff,

  // Timers and ghosts live in scene.state: list `ghosts`, sources in `ghostSources` (object -> record).
  update(scene, dt) {
    const s = scene.state;
    const on = !s.over && (scene.isRaid ? !!(s.raid && !s.raid.over) : s.phase === 'wave');
    if (!on) { this.clear(scene); return; }
    if (!s.ghosts) s.ghosts = [];
    const map = s.ghostSources || (s.ghostSources = new Map());
    const frame = s.ghostFrame = (s.ghostFrame || 0) + 1;
    const tiles = s.tiles, list = s.structures;
    if (tiles) for (let i = 0; i < tiles.length; i++) this.tile(scene, tiles[i], dt, frame);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.kind === 'block') { this.tile(scene, b, dt, frame); continue; }
      const f = b.kind === 'tower' && b.form;
      if (f && !f.inert && f.ghostEvery > 0 && EL.Towers.isUp(b)) this.source(scene, b, f, f, dt, frame);
    }
    // Sources not seen this frame are gone, wrecked or changed.
    if (map.size) for (const rec of map.values()) if (rec.frame !== frame) { rec.gone = true; map.delete(rec.obj); }

    const all = s.ghosts;
    let n = 0;
    for (let i = 0; i < all.length; i++) {
      const g = all[i];
      if (!g.src.gone && this.move(scene, g, dt)) all[n++] = g;
      else this.remove(g);
    }
    all.length = n;
  },

  tile(scene, t, dt, frame) {
    const d = t && EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[t.type];
    const td = d && d.tile;
    if (td && td.ghostEvery > 0 && EL.Towers.isUp(t)) this.source(scene, t, t.type, td, dt, frame);
  },

  // obj = the tile, block or tower; key tells when it changed; def holds the ghost numbers.
  source(scene, obj, key, def, dt, frame) {
    const s = scene.state;
    let rec = s.ghostSources.get(obj);
    if (rec && (rec.key !== key || rec.x !== obj.x || rec.y !== obj.y)) { rec.gone = true; rec = null; }
    if (!rec) {
      rec = { obj, key, x: obj.x, y: obj.y, cd: def.ghostEvery, n: 0, frame, gone: false, range: 0, blind: 0, every: def.ghostEvery, mult: null, rate: null };
      s.ghostSources.set(obj, rec);
    }
    rec.frame = frame;
    // A tower's range takes its rangeMult (Stardust) and its pace its rateMult (v90 Overcharge), applied by Towers.stats.
    const mult = obj.rangeMult || 1, rate = obj.rateMult || 1;
    if (rec.mult !== mult || rec.rate !== rate) {
      rec.mult = mult; rec.rate = rate;
      const st = obj.kind === 'tower' ? EL.Towers.stats(obj) : def;
      rec.range = st.ghostRange || 0;
      rec.every = st.ghostEvery;
      rec.blind = def.ghostBlind || 0;
    }
    rec.cd -= dt;
    if (rec.cd > 0) return;
    rec.cd += rec.every;
    if (rec.n < ((EL.GHOST && EL.GHOST.max) || 3)) this.spawn(scene, rec);
  },

  spawn(scene, rec) {
    const g = {
      src: rec, x: rec.x, y: rec.y - 20, target: null, scan: 0, age: 0,
      phase: Math.random() * Math.PI * 2, sprite: null
    };
    const has = k => scene.textures.exists(k);
    const tex = has('fx_ghost') ? 'fx_ghost' : (has('spark') ? 'spark' : null);
    if (tex) {
      g.sprite = scene.add.image(g.x, g.y, tex).setDepth(4400).setAlpha(0);
      if (tex === 'spark') g.sprite.setTint(this.COLOR).setScale(1.6);
    }
    rec.n++;
    scene.state.ghosts.push(g);
  },

  // Can this foe be blinded now? (Steady is asked apart: it costs more and doesn't change mid-chase.)
  open(e) {
    return !e.dead && !e.thrall && !e.grabbedBy && !(e.blindT > 0) && !(e.immuneT > 0) && !(e.stunT > 0) &&
      !EL.Towers.undying(e);   // v94
  },

  inReach(rec, e, range) {
    const dx = e.x - rec.x, dy = e.y - rec.y;
    return dx * dx + dy * dy <= range * range;
  },

  // Nearest open foe in range of the source that no other ghost is after.
  seek(scene, g) {
    const list = scene.state.minions, rec = g.src;
    let best = null, bd = Infinity;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!this.open(e) || !this.inReach(rec, e, rec.range)) continue;
      const o = e.ghostBy;
      if (o && o !== g && o.target === e) continue;
      const dx = e.x - g.x, dy = e.y - g.y, d = dx * dx + dy * dy;
      if (d >= bd || (EL.Minions.steady && EL.Minions.steady(scene, e))) continue;
      best = e; bd = d;
    }
    if (best) best.ghostBy = g;
    g.target = best;
  },

  // One frame of a ghost. False = it is used up.
  move(scene, g, dt) {
    const rec = g.src;
    g.age += dt;
    g.phase += dt / 600;
    let e = g.target;
    if (e && (!this.open(e) || !this.inReach(rec, e, rec.range + this.LEASH))) { this.release(g); e = null; }
    if (!e) {
      g.scan -= dt;
      if (g.scan <= 0) {
        g.scan = (EL.GHOST && EL.GHOST.scan) || 200;
        this.seek(scene, g);
        e = g.target;
      }
    }
    // Chasing: straight at the foe. Waiting: circling above the source.
    const tx = e ? e.x : rec.x + Math.cos(g.phase) * 22;
    const ty = e ? e.y - (e.flying ? 16 : 0) : rec.y - 20 + Math.sin(g.phase) * 10;
    const dx = tx - g.x, dy = ty - g.y, dist = Math.sqrt(dx * dx + dy * dy);
    const step = ((EL.GHOST && EL.GHOST.speed) || 130) * dt / 1000;
    if (e && dist <= step + this.TOUCH) { this.touch(scene, g, e); return false; }
    if (dist <= step) { g.x = tx; g.y = ty; }
    else { g.x += dx / dist * step; g.y += dy / dist * step; }
    const sp = g.sprite;
    if (sp) {
      sp.setPosition(g.x, g.y + Math.sin(g.phase * 4) * 3);
      sp.setAlpha(this.ALPHA * Math.min(1, g.age / this.FADE));
      if (dx > 1 || dx < -1) sp.setFlipX(dx < 0);
    }
    return true;
  },

  // Reached: blind it (unless dodged) and vanish.
  touch(scene, g, e) {
    this.release(g);
    if (!EL.Combat.dodges(scene, e)) {
      EL.Minions.blind(scene, e, g.src.blind);
      const o = g.src.obj;   // v94 Ethereal Flame: Mage Towers only, not tiles
      if (o.kind === 'tower' && o.craftSlow) EL.Towers.craftSlow(scene, e, o.craftSlow);
    }
    EL.Combat.burst(scene, e.x, e.y - (e.flying ? 16 : 0), this.COLOR, 4);
  },

  release(g) {
    const e = g.target;
    g.target = null;
    if (e && e.ghostBy === g) e.ghostBy = null;
  },

  remove(g) {
    this.release(g);
    g.src.n--;
    if (g.sprite) { g.sprite.destroy(); g.sprite = null; }
  },

  // Removes every ghost and restarts the spawn timers.
  clear(scene) {
    const s = scene && scene.state;
    if (!s) return;
    if (s.ghosts && s.ghosts.length) {
      for (const g of s.ghosts) this.remove(g);
      s.ghosts.length = 0;
    }
    if (s.ghostSources && s.ghostSources.size) s.ghostSources.clear();
  }
};
