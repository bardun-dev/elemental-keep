// structures.js — OWNER: base-builder
// The base: the grid, placing, upgrading, selling, damaging and destroying buildings,
// the income of Elemental Conduits (EP/s during waves) and the Matter cap
// (Core level cap + Cistern storage). Cisterns and Conduits are 1x1, not towers.
window.EL = window.EL || {};

EL.Structures = {
  def(type) { return EL.STRUCTURES[type]; },

  // Grid tile under a world position.
  tileAt(x, y) {
    return { c: Math.floor((x - EL.GRID_X) / EL.TILE), r: Math.floor((y - EL.GRID_Y) / EL.TILE) };
  },

  inGrid(c, r) { return c >= 0 && r >= 0 && c < EL.COLS && r < EL.ROWS; },

  // Bounding box (inclusive cells) of every living structure and ground element tile.
  // Iterates state.structures and state.tiles only; cached until something is placed/removed.
  baseBounds(scene) {
    const s = scene.state;
    if (s._bounds && s._boundsV === (s.layoutVersion || 0)) return s._bounds;
    let c0 = Infinity, r0 = Infinity, c1 = -Infinity, r1 = -Infinity;
    const add = (b) => {
      if (!b || b.dead) return;
      const n = b.size || 1;
      if (b.c < c0) c0 = b.c;
      if (b.r < r0) r0 = b.r;
      if (b.c + n - 1 > c1) c1 = b.c + n - 1;
      if (b.r + n - 1 > r1) r1 = b.r + n - 1;
    };
    for (const b of s.structures || []) add(b);
    for (const t of s.tiles || []) add(t);
    if (c0 === Infinity) {
      const n = (EL.STRUCTURES.core && EL.STRUCTURES.core.size) || 1;
      c0 = c1 = Math.floor((EL.COLS - n) / 2); r0 = r1 = Math.floor((EL.ROWS - n) / 2);
      c1 += n - 1; r1 += n - 1;
    }
    s._boundsV = s.layoutVersion || 0;
    return (s._bounds = { c0, r0, c1, r1 });
  },

  // Number that changes whenever the walkable layout changes (for minion path caches).
  layoutVersion(scene) { return (scene.state && scene.state.layoutVersion) || 0; },
  // Call after any change to structures, tiles or hp-that-affects-break-cost.
  bumpLayout(s) { s.layoutVersion = (s.layoutVersion || 0) + 1; s._bounds = null; },

  at(scene, c, r) { return this.inGrid(c, r) ? scene.state.grid[r][c] : null; },

  isUnlocked(scene, type) {
    const d = this.def(type);
    return !!d && (d.unlock || 0) <= ((scene.state && scene.state.cleared) || 0);
  },

  canPlace(scene, type, c, r) {
    const n = this.def(type).size || 1;
    for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) {
      if (!this.inGrid(c + dc, r + dr) || scene.state.grid[r + dr][c + dc]) return false;
      const trow = scene.state.terrain && scene.state.terrain[r + dr];
      if (trow && trow[c + dc]) return false;
    }
    return true;
  },

  // ---- helpers -------------------------------------------------------------
  coreLevel(scene) { const c = scene.state.core; return c && !c.dead ? c.level : 1; },
  coreLevelDef(scene) {
    const c = EL.STRUCTURES.core, lv = this.coreLevel(scene);
    return c.levels[Math.min(lv, c.levels.length) - 1];
  },
  towerCount(scene) { return scene.state.structures.filter(b => b.kind === 'tower' && !b.dead).length; },
  towerLimit(scene) { return this.coreLevelDef(scene).towers; },
  // Core level cap plus the storage of every living Cistern (store * level).
  matterCap(scene) {
    let cap = this.coreLevelDef(scene).matterCap || 0;
    for (const b of scene.state.structures) {
      if (b.kind === 'cistern' && !b.dead) cap += (b.def.store || 0) * b.level;
    }
    return cap;
  },
  // Max living count of `type` at the current Core level (undefined = no limit).
  limit(scene, type) {
    const d = this.def(type);
    if (!d || !Array.isArray(d.limit) || !d.limit.length) return undefined;
    return d.limit[Math.min(this.coreLevel(scene), d.limit.length) - 1];
  },
  // Lowest Core level whose `limit` entry is above 0 (2 if none found).
  minCoreLevel(type) {
    const d = this.def(type);
    if (d && Array.isArray(d.limit)) for (let i = 0; i < d.limit.length; i++) if (d.limit[i] > 0) return i + 1;
    return 2;
  },
  count(scene, type) { return scene.state.structures.filter(b => b.type === type && !b.dead).length; },
  grantFor(d, level) {
    return Array.isArray(d.grant) ? (d.grant[Math.min(level, d.grant.length) - 1] || 0) : 0;
  },
  maxLevel(b) { return b.kind === 'core' ? b.def.levels.length : EL.MAX_LEVEL; },

  // Max HP of a structure at its current level / form.
  hpFor(b) {
    if (b.kind === 'core') return b.def.levels[b.level - 1].hp;
    const base = b.form ? b.form.hp : b.def.hp;
    return Math.round(base * (1 + 0.5 * (b.level - 1)));
  },

  // Returns the new structure, or a short string saying why it could not be built.
  place(scene, type, c, r, free) {
    const s = scene.state, d = this.def(type);
    if (!d) return 'Unknown structure';
    if (!free && !this.isUnlocked(scene, type)) return 'Unlocks after wave ' + d.unlock;
    if (!free && d.kind === 'tower' && this.towerCount(scene) >= this.towerLimit(scene)) return 'Tower limit reached';
    if (!free && d.kind !== 'tower') {
      const lim = this.limit(scene, type);
      if (lim === 0) return 'Needs a level ' + this.minCoreLevel(type) + ' Core';
      if (lim !== undefined && this.count(scene, type) >= lim) return (d.name || type) + ' limit reached (' + lim + ')';
    }
    if (!this.canPlace(scene, type, c, r)) return 'Tile is taken';
    const cost = d.kind === 'core' ? 0 : (d.matter || 0);
    if (!free && s.matter < cost) return 'Not enough matter';
    if (!free) s.matter -= cost;

    const n = d.size || 1, T = EL.TILE;
    const x = EL.GRID_X + (c + n / 2) * T, y = EL.GRID_Y + (r + n / 2) * T;
    const hp = d.kind === 'core' ? d.levels[0].hp : d.hp;
    const b = {
      type, def: d, category: 'structure', kind: d.kind,
      c, r, size: n, x, y, hp, maxHp: hp, level: 1, cd: 0,
      element: null, form: null,
      spentMatter: free ? 0 : cost, spentPower: 0, dead: false, flashT: 0
    };
    b.sprite = scene.add.image(x, y - (n === 1 ? 4 : 6), d.texture).setDepth(y);
    for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) s.grid[r + dr][c + dc] = b;
    s.structures.push(b);
    this.bumpLayout(s);

    b.sprite.setScale(0.5);
    scene.tweens.add({ targets: b.sprite, scale: 1, duration: 220, ease: 'Back.Out' });
    if (d.kind === 'conduit' && !free) this.grantPower(scene, b, 1);
    return b;
  },

  grantPower(scene, b, level) {
    const g = this.grantFor(b.def, level);
    if (g <= 0) return;
    scene.state.power += g;
    b.grantedPower = (b.grantedPower || 0) + g;
    EL.Combat.floatText(scene, b.x, b.y - 20, '+' + g + ' Power', '#2fe0d0');
  },

  upgradeInfo(scene, b) {
    if (!b || b.dead) return { max: true };
    if (scene && scene.isRaid) return { blocked: 'Not while raiding' };
    if (b.kind === 'block') return { blocked: 'Elements cannot be upgraded' };
    if (b.level >= this.maxLevel(b)) return { max: true };
    if (b.kind === 'core') {
      if (b.level === 1) return { element: true, matter: b.def.levels[1].matter };
      return { matter: b.def.levels[b.level].matter };
    }
    if (b.kind === 'tower' && !b.form) return { blocked: 'Infuse an element first' };
    return { matter: b.def.upgradeMatter[b.level - 1] };
  },
  canUpgrade(b) {
    const i = this.upgradeInfo(null, b);
    return i.matter !== undefined && !i.element;
  },

  upgrade(scene, b) {
    if (scene.isRaid) return 'Not while raiding';
    const s = scene.state;
    const info = this.upgradeInfo(scene, b);
    if (info.max) return 'Already at max level';
    if (info.element) return "Pick an element to choose the Core's type";
    if (info.blocked) return info.blocked;
    if (s.matter < info.matter) return 'Not enough matter';
    s.matter -= info.matter;
    b.spentMatter += info.matter;
    b.level += 1;
    b.maxHp = this.hpFor(b);
    b.hp = b.maxHp;
    this.bumpLayout(s);
    scene.tweens.add({ targets: b.sprite, scale: 1 + 0.08 * (b.level - 1), duration: 200, ease: 'Back.Out' });
    EL.Combat.burst(scene, b.x, b.y, 0xffd34d, 10);
    if (b.kind === 'conduit') this.grantPower(scene, b, b.level);
    return true;
  },

  sellValue(b) {
    if (b.kind === 'block' || b.kind === 'terrain') return { matter: 0, power: Math.floor(b.spentPower || 0) };   // v14: 100% EP refund
    return {
      matter: Math.floor((b.spentMatter || 0) * EL.SELL_REFUND),
      power: Math.floor((b.spentPower || 0) * EL.SELL_REFUND)
    };
  },

  sell(scene, b) {
    if (scene.isRaid) return 'Not while raiding';
    if (!b || b.kind === 'core') return 'The Core cannot be sold';
    if (b.kind === 'terrain' || b.kind === 'block') return EL.Elements.removeTile(scene, b);
    const v = this.sellValue(b);
    scene.state.matter += v.matter;
    scene.state.power += v.power;
    if (b.grantedPower) scene.state.power = Math.max(0, scene.state.power - b.grantedPower);
    const txt = (v.matter ? '+' + v.matter + ' EM ' : '') + (v.power ? '+' + v.power + ' EP' : '');
    if (txt) EL.Combat.floatText(scene, b.x, b.y - 20, txt.trim(), '#7dffb0');
    this.remove(scene, b);
    return true;
  },
  damage(scene, b, amount) {
    if (b.dead) return;
    b.hp -= amount;
    b.flashT = 90;
    if (b.hp <= 0) this.destroy(scene, b);
  },

  destroy(scene, b) {
    EL.Combat.burst(scene, b.x, b.y, b.element && EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[b.element] !== undefined ? EL.ELEMENT_COLORS[b.element] : 0x9a948a, b.kind === 'core' ? 40 : 12);
    scene.cameras.main.shake(b.kind === 'core' ? 500 : 120, b.kind === 'core' ? 0.012 : 0.004);
    this.remove(scene, b);
    if (b.kind === 'core') {
      if (scene.isRaid) { if (scene.onEnemyCoreDestroyed) scene.onEnemyCoreDestroyed(); return; }
      scene.endGame();
    }
  },

  remove(scene, b) {
    const s = scene.state;
    b.dead = true;
    for (let dr = 0; dr < b.size; dr++) for (let dc = 0; dc < b.size; dc++) {
      if (s.grid[b.r + dr][b.c + dc] === b) s.grid[b.r + dr][b.c + dc] = null;
    }
    const i = s.structures.indexOf(b);
    if (i >= 0) s.structures.splice(i, 1);
    this.bumpLayout(s);
    b.sprite.destroy();
    if (s.selected === b) s.selected = null;
    // Losing a Cistern shrinks the cap: clamp stored matter.
    if (b.kind === 'cistern') s.matter = Math.min(s.matter, this.matterCap(scene));
  },

  update(scene, dt) {
    const s = scene.state;
    for (const b of s.structures) {
      if (b.flashT > 0) {
        b.flashT -= dt;
        if (b.flashT > 0) b.sprite.setTint(0xff9a9a); else b.sprite.clearTint();
      }
    }
    if (scene.isRaid) return;   // raids: no regen, trickle or home economy
    // Elemental Generators: Matter trickle in both phases, capped like the Core trickle.
    {
      let gen = 0;
      for (const b of s.structures) {
        if (b.dead || b.kind !== 'generator') continue;
        const mr = b.def.matterRate;
        gen += Array.isArray(mr) ? (mr[Math.min(b.level, mr.length) - 1] || 0) : (mr || 0);
      }
      if (gen > 0) {
        const cap = this.matterCap(scene);
        if (s.matter < cap) s.matter = Math.min(cap, s.matter + gen * dt / 1000);
      }
    }
    if (s.phase === 'build') {
      // Matter trickles in between waves, up to the Core's cap (fractional is fine).
      const cap = this.matterCap(scene);
      if (s.matter < cap) s.matter = Math.min(cap, s.matter + EL.MATTER_RATE * dt / 1000);
      // Every living structure (not element tiles) repairs itself between waves.
      const frac = typeof EL.STRUCTURE_REGEN === 'number' ? EL.STRUCTURE_REGEN : 0.05;
      for (const b of s.structures) {
        if (b.dead || b.kind === 'block' || b.kind === 'terrain' || b.hp >= b.maxHp) continue;
        let rate = frac * b.maxHp;
        if (b.kind === 'core') rate = Math.max(rate, typeof EL.CORE_REGEN === 'number' ? EL.CORE_REGEN : 40);
        b.hp = Math.min(b.maxHp, b.hp + rate * dt / 1000);
      }
    }
  }
};
