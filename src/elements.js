// elements.js - OWNER: base-builder
// Infusing elements (paid with Elemental Power) into structures. See docs/DESIGN.md.
window.EL = window.EL || {};

EL.Elements = {
  def(el) { return typeof el === 'string' && Object.prototype.hasOwnProperty.call(EL.ELEMENT_DEFS, el) ? EL.ELEMENT_DEFS[el] : undefined; },

  isUnlocked(scene, el) {
    const d = this.def(el);
    return !!d; // v10: no element is locked by waves cleared
  },

  // true, or a reason: base elements always; compounds need a level 2+ Core whose type is in the recipe ancestry.
  // v73: in the secondary base the Portal Core's element decides; in the main base it unlocks the same tier 2 elements.
  allowed(scene, el) {
    if (this.portalExtra(scene, el)) return true;   // v64: as a map tile only (see plan, planTower, planTile)
    if (scene && scene.isPortal) return this.portalRefusal(scene, el) || (this.def(el) ? true : 'Unknown element');
    const core = scene && scene.state && scene.state.core;
    const why = this.allowedFor(core, el);
    if (why === true || !scene || scene.isRaid || !this.isTier2(el)) return why;
    if (!core || core.dead || core.level < 2 || !core.element) return why;
    const anc = EL.Tech.ancestry(el), have = this.portalElement(scene);
    if (have) return anc.indexOf(have) >= 0 ? true : why;
    if (!EL.Crafter || !EL.Crafter.kind(scene)) return why;
    const help = this.portalChoices(scene).filter(x => anc.indexOf(x) >= 0);
    return help.length ? why + ', or ' + this.nameList(help) + ' in your Portal Base' : why;
  },

  // v91: the main Core's own compound element (level 3+), which the player may place and infuse directly, or null.
  coreDirect(scene) {
    if (!scene || scene.isPortal || scene.isRaid) return null;
    const c = scene.state && scene.state.core, d = c && !c.dead && c.level >= 3 ? this.def(c.element) : null;
    return d && d.compound ? c.element : null;
  },

  isTier2(el) {
    const d = this.def(el);
    return !!(d && d.compound && EL.Tech && EL.Tech.tier && EL.Tech.ancestry && EL.Tech.tier(el) === 2);
  },

  // "Earth or Aether"
  nameList(ids) {
    const a = ids.map(id => (this.def(id) || {}).name || id);
    return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
  },

  // v73: base elements the Portal Core may take: those in the full recipe of the main Core's type. Either scene.
  portalChoices(scene) {
    const home = scene && (scene.isPortal || scene.isRaid) ? scene.home : scene;
    const core = home && home.state && home.state.core;
    if (!core || !core.element || !EL.Tech || !EL.Tech.ancestry) return [];
    return EL.Tech.ancestry(core.element).filter(id => EL.PORTAL_BASE.elements.indexOf(id) >= 0);
  },

  // v73: the Portal Core's element or null. Either scene; it stays while the Portal is wrecked or sold. Never in a raid.
  portalElement(scene) {
    if (!scene || scene.isRaid) return null;
    const base = scene.isPortal ? scene : scene.portalBase;
    const core = base && base.state && base.state.core;
    return (core && core.element) || null;
  },

  // v64: an element the Portal kind adds to its secondary base (Farm: Wheat). It is only a map tile there: no
  // combining, towers or Core.
  portalExtra(scene, el) {
    return !!(scene && scene.isPortal && scene.elementOrder && this.def(el) &&
      EL.PORTAL_BASE.elements.indexOf(el) < 0 && scene.elementOrder().indexOf(el) >= 0);
  },

  // v63: why a secondary base cannot use `el` ('' when it can, and always '' elsewhere).
  // v73: compounds are the tier 2 elements with the Portal Core's element. `made`: `el` is the result of a combination,
  // where the Portal kind's map tiles (Wheat) get no pass.
  portalRefusal(scene, el, made) {
    const d = scene && scene.isPortal ? this.def(el) : null;
    if (!d) return '';
    const extra = this.portalExtra(scene, el);
    if (extra && !made) return '';
    if (!d.compound) return EL.PORTAL_BASE.elements.indexOf(el) < 0 ? d.name + ' cannot be used in this base yet' : '';
    const have = this.portalElement(scene);
    if (!have) return 'Give the Portal Core an element first';
    if (!extra && this.isTier2(el) && EL.Tech.ancestry(el).indexOf(have) >= 0) return '';
    return 'Only two-element recipes with ' + this.nameList([have]) + ' can be made here';
  },

  // v73: giving the Portal Core its base element (Matter of that base, final, no level up).
  planPortalCore(scene, el, b) {
    if (b.element) return 'This Core already has ' + this.nameList([b.element]);
    const list = this.portalChoices(scene);
    if (!list.length) return 'The ' + EL.Structures.displayName(scene, b) + ' cannot be infused';
    if (list.indexOf(el) < 0) return 'Choose ' + this.nameList(list) + ' for this Core';
    return { target: el, d: this.def(el), matter: EL.PORTAL_BASE.elementMatter };
  },

  // v37: the same rules judged against any Core-like { level, element, line, dead } (base code import uses it).
  // v72: `loading` = keep what older versions allowed (saves, base codes, raid bases): there a tier 2 element may also
  // come from any other base element of the Core's type.
  allowedFor(core, el, loading) {
    const d = this.def(el);
    if (!d) return 'Unknown element';
    if (!d.compound) return true;
    if (!core || core.dead || core.level < 2 || !core.element) return 'Needs a level 2 Core';
    const anc = EL.Tech && EL.Tech.ancestry ? EL.Tech.ancestry(el) : [];
    // v72: tier 2 depends only on the base element the Core started with; higher Core levels add no tier 2 elements.
    const from = loading ? core.element : (this.coreLine(core)[0] || core.element);
    const coreAnc = EL.Tech && EL.Tech.ancestry ? EL.Tech.ancestry(from) : [from];
    // v28: tier 3+ needs a level 3 Core whose type is a direct ingredient of one of its recipes.
    const tier = EL.Tech && EL.Tech.tier ? EL.Tech.tier(el) : 2;
    if (tier >= 3) {
      const pairs = [d.recipe].concat(d.alt || []).filter(p => Array.isArray(p));
      // v34: the Core must be level T+ and one ingredient must be its type at level T-1 (line[T-2]).
      const tl = tier === 3 ? this.coreTypesL3() : tier === 4 ? this.coreTypesL4() : tier === 5 ? this.coreTypesL5() : [], opts = [];
      for (const p of pairs) for (const x of p) if (tl.indexOf(x) >= 0 && opts.indexOf(x) < 0) opts.push(x);
      const nm = (id) => (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id]) || (this.def(id) || {}).name || id;
      if (core.level >= tier) {
        const have = this.coreLine(core)[tier - 2];
        if (have && pairs.some(p => p.indexOf(have) >= 0)) return true;
      }
      if (!opts.length) return 'No level ' + tier + ' Core unlocks this recipe';
      const names = opts.map(nm);
      const list = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1];
      return 'Needs a level ' + tier + ' ' + list + ' Core';
    }
    if (anc.some(x => coreAnc.indexOf(x) >= 0)) return true;
    const names = anc.map(id => (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id]) || (this.def(id) || {}).name || id);
    const list = names.join(' or ') || 'matching';
    return 'Needs a Core that started as ' + list;
  },

  // v23: recipe pairs that only work for map tiles, never for towers.
  tileOnlyPair(a, b) {
    const k = [a, b].sort().join('+');
    return (EL.TILE_ONLY_PAIRS || [['sand', 'water']]).some(p => p.slice().sort().join('+') === k);
  },

  // What infusing `el` into `b` would produce: { target, d } or a reason string.
  plan(scene, el, b) {
    const d = this.def(el);
    if (!d) return 'Unknown element';
    if (!b || b.dead) return 'Pick a Mage Tower';
    if (b.kind === 'core' && b.def && b.def.portalOnly) return this.planPortalCore(scene, el, b);   // v73
    if (this.portalExtra(scene, el)) return d.name + ' cannot be infused here';   // v64
    const no = this.portalRefusal(scene, el);
    if (no) return no;
    if (b.kind === 'tower') {
      if (b.form && b.element) {
        // Already infused: combine with the new element via the tech tree.
        const have = b.element;
        const c = EL.Tech && EL.Tech.combine ? EL.Tech.combine(have, el) : null;
        const hn = (this.def(have) || {}).name || have;
        if (!c || !this.def(c)) return 'No recipe for ' + hn + ' + ' + d.name;
        const noC = this.portalRefusal(scene, c, true);
        if (noC) return noC;
        // v23: Clay's Sand + Water recipe works on the map only; a Sand tower + Water makes nothing.
        if (this.tileOnlyPair(have, el)) return hn + ' + ' + d.name + ' makes ' + this.def(c).name + ' on the map only';
        const cd = this.def(c);
        const al = this.allowed(scene, c);
        if (al !== true) return al;
        if (!EL.MAGE_FORMS[c]) return cd.tile ? hn + ' + ' + d.name + ' makes ' + cd.name + ' on the map only' : cd.name + ' cannot go in a tower';
        return { target: c, d: cd };
      }
      if (d.compound && el !== this.coreDirect(scene)) return 'Combine two elements to make ' + d.name;
      if (d.compound && !EL.MAGE_FORMS[el]) return d.name + ' cannot go in a tower';   // v91
      return { target: el, d };
    }
    if (b.kind === 'core') {
      if (b.level === 2) {
        const lv2 = EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.levels;
        const m3 = (lv2 && lv2[2] && lv2[2].matter) || 0;
        // v18.1: a base element that combines with the Core's type into a level 3 type also works.
        if (!d.compound) {
          const c = EL.Tech && EL.Tech.combine && b.element ? EL.Tech.combine(b.element, el) : null;
          if (c && this.coreChoices(b).indexOf(c) >= 0) return { target: c, d: this.def(c), matter: m3, level: 3 };
          return this.coreUpgradeHint(b);
        }
        // v17: level 3 = a compound that contains the Core's current type, paid in Matter only.
        const list = this.coreTypesL3();
        const names = list.map(id => (this.def(id) || {}).name || id).join(', ');
        if (!d.compound || list.indexOf(el) < 0) return 'Level 3 Core types: ' + names;
        if (this.coreChoices(b).indexOf(el) < 0) {
          const nm = (id) => (this.def(id) || {}).name || id;
          const join = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
          const cn = nm(b.element);
          const ok = join(this.coreChoices(b).map(nm));
          return d.name + ' needs ' + join((d.recipe || []).map(nm)) + ' in the Core (this is ' +
            (/^[aeiou]/i.test(cn) ? 'an ' : 'a ') + cn + ' Core' + (ok ? '; try ' + ok : '') + ')';
        }
        const lv = EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.levels;
        return { target: el, d, matter: (lv && lv[2] && lv[2].matter) || 0, level: 3 };
      }
      if (b.level === 3) {
        const m4 = (EL.STRUCTURES.core.levels[3] && EL.STRUCTURES.core.levels[3].matter) || 0;
        // v34: a base element that combines with the Core's type into a level 4 type (never a map-only pair).
        if (!d.compound) {
          const c = EL.Tech && EL.Tech.combine && b.element ? EL.Tech.combine(b.element, el) : null;
          if (c && !this.tileOnlyPair(b.element, el) && this.coreChoices(b).indexOf(c) >= 0) return { target: c, d: this.def(c), matter: m4, level: 4 };
          return this.coreUpgradeHint(b);
        }
        const list = this.coreTypesL4();
        const nm = (id) => (this.def(id) || {}).name || id;
        if (list.indexOf(el) < 0) return 'Level 4 Core types: ' + list.map(nm).join(', ');
        if (this.coreChoices(b).indexOf(el) < 0) return this.coreUpgradeHint(b);
        return { target: el, d, matter: m4, level: 4 };
      }
      // v56: level 4 -> 5 works like 3 -> 4, only while a level 5 type exists.
      if (b.level === 4 && this.coreL5Open()) {
        const m5 = EL.STRUCTURES.core.levels[4].matter || 0;
        if (!d.compound) {
          const c = EL.Tech && EL.Tech.combine && b.element ? EL.Tech.combine(b.element, el) : null;
          if (c && !this.tileOnlyPair(b.element, el) && this.coreChoices(b).indexOf(c) >= 0) return { target: c, d: this.def(c), matter: m5, level: 5 };
          return this.coreUpgradeHint(b);
        }
        const list = this.coreTypesL5();
        const nm = (id) => (this.def(id) || {}).name || id;
        if (list.indexOf(el) < 0) return 'Level 5 Core types: ' + list.map(nm).join(', ');
        if (this.coreChoices(b).indexOf(el) < 0) return this.coreUpgradeHint(b);
        return { target: el, d, matter: m5, level: 5 };
      }
      if (b.level > 3) return 'Core type is already chosen';
      if (d.compound) return 'The Core takes base elements only';
      return { target: el, d, matter: this.coreMatter(), level: 2 };
    }
    return 'Only Mage Towers and the Core can be infused';
  },

  // v27: a raw tile Power price after the global tile multiplier.
  tilePrice(n) { return Math.max(1, Math.round(n * (EL.TILE_COST_MULT || 1))); },

  // Best discount aura in range of `target` for element `el`.
  // target: { c, r } cell, a structure/tower (size footprint) or a tile. Returns { power, base, discount, source, sourceName }.
  // `skip` (v59): a tile to leave out of the discount scan (the one being dragged into the tower).
  // Tower/Core targets pay the element's `power`; cells and tiles pay its tile power.
  cost(scene, el, target, resultId, skip) {
    const d = this.def(el);
    const tileCost = !target || (target.kind !== 'tower' && target.kind !== 'core');
    let base = d ? ((tileCost && d.tile) ? d.tile.power : d.power) : 0;
    base = base || 0;
    // v27: tile prices are scaled by EL.TILE_COST_MULT. `base` is the scaled (pre-discount) price.
    if (tileCost && d) base = base * (EL.TILE_COST_MULT || 1);
    const out = { power: Math.max(1, Math.round(base)), base, discount: 0, source: null, sourceName: null };
    const st = scene && scene.state;
    if (!d || !target || typeof target.c !== 'number' || !st) return out;
    // v21.1: a combine also counts the lineage of the result it makes.
    let lin = EL.Tech && EL.Tech.lineage ? EL.Tech.lineage(el) : [el];
    if (resultId && resultId !== el && EL.Tech && EL.Tech.lineage) lin = lin.concat(EL.Tech.lineage(resultId));
    const n = target.size || 1;
    const scan = (a) => {
      if (!a || a.dead || a.wrecked || a === target || a === skip || a.category !== 'element') return;
      const ad = this.def(a.type), td = ad && ad.tile;
      if (!td || !(td.discount > 0)) return;
      if (td.discountTiles && !tileCost) return;   // v17: tile-only aura (Moss)
      if (td.discountNeedsFlow && !(a.flowDir && (a.flowDir.dx || a.flowDir.dy))) return;   // v43: only a flowing River
      const df = td.discountFor === undefined || td.discountFor === null || td.discountFor === '' ? ['water']
        : (Array.isArray(td.discountFor) ? td.discountFor : [td.discountFor]);
      // v99 discountExact: only the element being added counts, not its lineage or the result
      if (td.discountExact ? df.indexOf(el) < 0 : !df.some(x => lin.indexOf(x) >= 0)) return;
      const dx = Math.max(0, a.c - (target.c + n - 1), target.c - a.c);
      const dy = Math.max(0, a.r - (target.r + n - 1), target.r - a.r);
      if (Math.max(dx, dy) > (td.discountRadius || 0)) return;
      if (td.discount > out.discount) { out.discount = td.discount; out.source = a.type; out.sourceName = td.name || ad.name; }
    };
    // Only the tile list (terrain) and the structure list (blocks): never the whole grid.
    if (st.tiles) for (const a of st.tiles) scan(a);
    if (st.structures) for (const a of st.structures) if (a.kind === 'block') scan(a);
    if (out.discount > 0) out.power = Math.max(1, Math.round(base * (1 - out.discount)));
    return out;
  },

  // ---- v74: moving a tile changes its price ------------------------------------
  // tile.steps = [[element, result]...]: every purchase that went into the tile. Asking their prices again at another cell
  // gives what the tile would have cost there, discounts included.
  // Returns { price, pay }: pay > 0 = still to pay, < 0 = given back. `onto` = the tile it is being merged into.
  movePrice(scene, tile, c, r, onto) {
    const paid = (tile && tile.spentPower) || 0, st = tile && tile.steps;
    if (!st || !st.length || (tile.kind !== 'terrain' && tile.kind !== 'block')) return { price: paid, pay: 0 };
    let price = 0;
    for (const [el, res] of st) price += this.cost(scene, el, onto || { c, r }, res, tile).power;
    return { price, pay: price - paid };
  },

  // v75: tiles whose own type changes the price of others (Water Spring, Moss, a flowing River, what makes one flow...).
  isDiscounter(t) { const d = t && this.def(t.type); return !!(d && d.tile && (d.tile.discount > 0 || d.tile.flow || this.startsFlow(t.type))); },
  stepsPrice(scene, t) { let n = 0; for (const [el, res] of t.steps) n += this.cost(scene, el, t, res).power; return n; },

  // v75: what every tile would cost if the tiles in `gone` left the map and `add` (a real or made-up tile, or null)
  // stood on it. Nothing is changed: the lists, and the Rivers' flow, are put back.
  // Returns { list: [{ tile, price, pay }], around, add }: `around` = the total pay of the tiles around, `add` = that of `add`.
  // Tiles whose price stays the same are left alone.
  repricePlan(scene, gone, add) {
    const s = scene.state, out = { list: [], around: 0, add: 0, addPrice: 0 };
    const key = [s.layoutVersion, (s.structures || []).filter(b => b.wrecked).length, gone.map(t => t.c + ',' + t.r + t.type).join(';'), add ? [add.type, add.c, add.r, add.spentPower].join() : ''].join('|');
    if (this._rp && this._rp.s === s && this._rp.key === key) return this._rp.out;   // the cursor and panel ask every frame
    const all = (s.tiles || []).concat((s.structures || []).filter(b => b.kind === 'block'));
    const rest = all.filter(t => !t.dead && t.steps && t.steps.length && gone.indexOf(t) < 0 && t !== add);
    const before = rest.map(t => this.stepsPrice(scene, t));
    const tiles = s.tiles, structures = s.structures, cells = [];
    const flows = (tiles || []).map(t => [t, t.flowDir, t.flowOut]);
    const set = (c, r, v) => { if (s.terrain && s.terrain[r]) { cells.push([c, r, s.terrain[r][c]]); s.terrain[r][c] = v; } };
    this._sim = true;
    try {
      s.tiles = (tiles || []).filter(t => gone.indexOf(t) < 0);
      s.structures = (structures || []).filter(t => gone.indexOf(t) < 0);
      for (const t of gone) if (t.kind === 'terrain' && this.terrainAt(scene, t.c, t.r) === t) set(t.c, t.r, null);
      if (gone.some(t => t.kind === 'terrain')) this._reflowAll(scene);
      if (add) {
        (add.kind === 'terrain' ? s.tiles : s.structures).push(add);
        if (add.kind === 'terrain') { set(add.c, add.r, add); this._reflowAll(scene); this._flowChanged(scene, add); }
      }
      rest.forEach((t, i) => {
        const price = this.stepsPrice(scene, t), pay = price - (t.spentPower || 0);
        if (price === before[i] || !pay) return;
        out.list.push({ tile: t, price, pay }); out.around += pay;
      });
      if (add && add.steps) { out.addPrice = this.stepsPrice(scene, add); out.add = out.addPrice - (add.spentPower || 0); }
    } finally {
      s.tiles = tiles; s.structures = structures;
      while (cells.length) { const [c, r, v] = cells.pop(); s.terrain[r][c] = v; }
      for (const [t, d, o] of flows) { t.flowDir = d; t.flowOut = o; }
      this._sim = false;
    }
    this._rp = { s, key, out };
    return out;
  },
  // A made-up tile for repricePlan.
  ghostTile(el, c, r, steps, spentPower) {
    const d = this.def(el);
    return { type: el, category: 'element', kind: d.tile.kind === 'block' ? 'block' : 'terrain', c, r, size: 1, steps, spentPower, dead: false };
  },

  // v75: the whole price of moving `tile` to c, r (`target`: the tile there it merges with, `made`: their result).
  // { pay, own, ownPrice, list }: pay > 0 = to pay, < 0 = given back; own = the moved (or merged) tile's part.
  movePlan(scene, tile, c, r, target, made) {
    if (!this.isDiscounter(tile) && !this.isDiscounter(target) && !(made && this.isDiscounter({ type: made }))) {
      const m = this.movePrice(scene, tile, c, r, target);
      return { pay: m.pay, own: m.pay, ownPrice: m.price, list: [] };
    }
    const steps = target ? (tile.steps && target.steps ? target.steps.concat(tile.steps) : null) : tile.steps;
    const spent = (tile.spentPower || 0) + (target ? target.spentPower || 0 : 0);
    const p = this.repricePlan(scene, target ? [tile, target] : [tile], this.ghostTile(made || tile.type, c, r, steps, spent));
    return { pay: p.around + p.add, own: p.add, ownPrice: steps ? p.addPrice : spent, list: p.list };
  },
  // v75: { around, list } for the tiles around when a tile is removed or used up.
  gonePlan(scene, tile) { return this.isDiscounter(tile) ? this.repricePlan(scene, [tile], null) : { around: 0, list: [] }; },

  // v76: what a new `el` tile placed at c, r for `cost` changes around it (and in its own price).
  placeAround(scene, el, c, r, cost) {
    if (!this.isDiscounter({ type: el })) return { pay: 0, own: 0, list: [] };
    const p = this.repricePlan(scene, [], this.ghostTile(el, c, r, [[el]], cost));
    return { pay: p.around + p.add, own: p.add, list: p.list };
  },

  // Takes (n > 0) or gives back (n < 0) Power.
  settle(scene, n) { if (n > 0) scene.state.power -= n; else if (n < 0) EL.Structures.gainPower(scene, -n); },
  payText(scene, x, y, n, el) {
    if (n) EL.Combat.floatText(scene, x, y - 8, (n > 0 ? '-' + n : '+' + (-n)) + ' EP', this.colorHex(el).hex);
  },
  // Writes the new prices on the tiles around; the Power itself goes through settle().
  repriced(scene, list) {
    for (const q of list) { q.tile.spentPower = q.price; this.payText(scene, q.tile.x, q.tile.y, q.pay, q.tile.type); }
    if (list.length) EL.Structures.bumpLayout(scene.state);
  },

  coreTypesL3() {
    const l = Array.isArray(EL.CORE_TYPES_L3) && EL.CORE_TYPES_L3.length ? EL.CORE_TYPES_L3 : ['grass', 'spring', 'sand', 'steam', 'mirage'];
    return l.filter(id => !!this.def(id));
  },

  // v34: level 4 Core types (compounds that exist).
  coreTypesL4() {
    const l = Array.isArray(EL.CORE_TYPES_L4) && EL.CORE_TYPES_L4.length ? EL.CORE_TYPES_L4
      : ['wheat', 'gravel', 'hotspring'];
    return l.filter(id => !!this.def(id));
  },

  // v56: level 5 Core types (compounds that exist). No fallback: empty means level 5 cannot be reached.
  coreTypesL5() {
    const l = Array.isArray(EL.CORE_TYPES_L5) ? EL.CORE_TYPES_L5 : [];
    return l.filter(id => !!this.def(id));
  },

  // True when a Core can reach level 5: a type exists and config has the level.
  coreL5Open() {
    const lv = EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.levels;
    return !!(lv && lv[4]) && this.coreTypesL5().length > 0;
  },

  // v34: the Core's types by level: [L2 base, L3 type, L4 type, L5 type] (as far as its level goes). Uses the stored
  // `core.line`, else infers it from the recipes (old saves and base codes).
  coreLine(core) {
    if (!core || !core.element || !(core.level >= 2)) return [];
    const n = core.level - 1;
    if (Array.isArray(core.line) && core.line.length >= n) return core.line.slice(0, n);
    const pairsOf = (id) => { const d = this.def(id); return d ? [d.recipe].concat(d.alt || []).filter(p => Array.isArray(p)) : []; };
    const pick = (id, list) => { for (const p of pairsOf(id)) for (const x of p) if (list.indexOf(x) >= 0) return x; return null; };
    const baseOf = (id) => { const d = this.def(id); if (d && !d.compound) return id; return pick(id, Object.keys(EL.ELEMENT_DEFS).filter(k => !EL.ELEMENT_DEFS[k].compound)); };
    const line = [core.element];
    // v42: a recipe-less Core type (Electricity) can't be traced back: keep the type at every step it has.
    if (core.level >= 3 && !pairsOf(core.element).length) { const l = []; for (let i = 0; i < n; i++) l.push(core.element); return l; }
    if (core.level >= 5) line.unshift(pick(core.element, this.coreTypesL4()) || core.element);
    if (core.level >= 4) line.unshift(pick(line[0], this.coreTypesL3()) || line[0]);
    if (core.level >= 3) line.unshift(baseOf(line[0]) || line[0]);
    return line.slice(0, n);
  },

  // Compound ids a Core (b) of level 2, 3 or 4 may become at the next level: in the list and with the Core's type in
  // the recipe (from level 3 -> 4 on, alt recipes count too).
  coreChoices(b) {
    if (!b || !b.element) return [];
    const later = b.level >= 3;
    const list = b.level === 4 ? (this.coreL5Open() ? this.coreTypesL5() : []) : b.level === 3 ? this.coreTypesL4() : this.coreTypesL3();
    return list.filter(id => {
      const d = this.def(id);
      if (!d || !d.compound) return false;
      const pairs = later ? [d.recipe].concat(d.alt || []) : [d.recipe];
      return pairs.some(p => Array.isArray(p) && p.indexOf(b.element) >= 0);
    });
  },

  // v18.1: base elements that turn a level 2 (or v34: 3) Core into the next level's type: [{ el, result }]. (v56: level 4 too)
  coreUpgrades(b) {
    if (!b || b.kind !== 'core' || [2, 3, 4].indexOf(b.level) < 0 || !b.element || !(EL.Tech && EL.Tech.combine)) return [];
    const choices = this.coreChoices(b), out = [];
    for (const id of Object.keys(EL.ELEMENT_DEFS)) {
      const d = EL.ELEMENT_DEFS[id];
      if (!d || d.compound) continue;
      if (b.level >= 3 && this.tileOnlyPair(b.element, id)) continue;
      const c = EL.Tech.combine(b.element, id);
      if (c && choices.indexOf(c) >= 0) out.push({ el: id, result: c });
    }
    return out;
  },

  // "Aether (Grass), Fire (Sand) or Aether (Mirage)"
  coreUpgradeList(b) {
    const nm = (id) => (this.def(id) || {}).name || id;
    const a = this.coreUpgrades(b).map(u => nm(u.el) + ' (' + nm(u.result) + ')');
    return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
  },

  coreUpgradeHint(b) {
    const cn = (this.def(b.element) || {}).name || b.element || 'This';
    const l = this.coreUpgradeList(b);
    return l ? cn + ' Core: add ' + l : cn + ' Core cannot go to level ' + ((b.level || 2) + 1) + ' yet';
  },

  coreMatter() {
    const lv = EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.levels;
    return (lv && lv[1] && lv[1].matter) || 0;
  },

  // ---- v79: the Core screen (all pure) -----------------------------------------
  // What adding base element `el` to this base's Core would give: { ok, el, result, level, matter, reason, unlocks }.
  // The rules are plan()'s. A wreck, too little Matter or a wave are not judged here.
  corePreview(scene, el) {
    const core = scene && scene.state && scene.state.core;
    const no = (reason) => ({ ok: false, el, result: null, level: null, matter: null, reason, unlocks: [] });
    if (!core || core.dead) return no('There is no Core');
    const d = this.def(el);
    if (!d) return no('Unknown element');
    if (d.compound) return no('The Core takes base elements only');
    const p = this.plan(scene, el, core), portal = !!(core.def && core.def.portalOnly);
    if (typeof p === 'string') {
      if (portal && core.element) return no(p);
      const cn = portal ? EL.Structures.displayName(scene, core) : core.element ? (this.def(core.element) || {}).name + ' Core' : 'Core';
      return no(d.name + ' adds nothing to ' + (/^[aeiou]/i.test(cn) ? 'an ' : 'a ') + cn);
    }
    const level = p.level || core.level;
    let unlocks;
    if (portal) unlocks = this.tier2With(p.target);
    else {
      const next = { level, element: p.target, line: this.coreLine(core).concat([p.target]).slice(0, level - 1) };
      // (allowed() is also true for what the Portal Core already opens in this base)
      unlocks = this.compoundIds().filter(id => this.allowedFor(next, id) === true &&
        this.allowedFor(core, id) !== true && this.allowed(scene, id) !== true);
    }
    return { ok: true, el, result: p.target, level, matter: p.matter, reason: '', unlocks };
  },

  // The base elements that lead somewhere, in EL.ELEMENTS order.
  coreOptions(scene) {
    return EL.ELEMENTS.filter(el => this.corePreview(scene, el).ok);
  },

  // The compound ids the Core's present type added compared with the level before.
  coreUnlocked(scene) {
    const core = scene && scene.state && scene.state.core;
    if (!core || core.dead || !core.element) return [];
    if (core.def && core.def.portalOnly) return this.tier2With(core.element);
    if (!(core.level >= 2)) return [];
    const line = this.coreLine(core), n = core.level - 2;
    const prev = n > 0 ? { level: core.level - 1, element: line[n - 1], line: line.slice(0, n) } : { level: 1 };
    return this.compoundIds().filter(id => this.allowedFor(core, id) === true && this.allowedFor(prev, id) !== true);
  },

  compoundIds() { return EL.Tech.list().map(d => d.id).filter(id => (this.def(id) || {}).compound); },
  // The tier 2 ids with base element `el` in them (what a Portal Core with that element opens).
  tier2With(el) { return this.compoundIds().filter(id => this.isTier2(id) && EL.Tech.ancestry(id).indexOf(el) >= 0); },

  canInfuse(scene, el, b) {
    if (b && b.wrecked) return 'Repair it first';
    const p = this.plan(scene, el, b);
    if (typeof p === 'string') return p;
    if (b.kind === 'core') return scene.state.matter < p.matter ? 'Not enough matter' : true;
    const res = b.form && p.target !== el ? p.target : undefined;
    if (scene.state.power < this.cost(scene, el, b, res).power) return 'Not enough power';
    return true;
  },

  infuse(scene, el, b) {
    const ok = this.canInfuse(scene, el, b);
    if (ok !== true) return ok;
    const p = this.plan(scene, el, b);
    const added = el;
    el = p.target;
    const d = p.d, s = scene.state;
    if (b.kind === 'core') {
      s.matter -= p.matter;
      b.spentMatter = (b.spentMatter || 0) + p.matter;
    } else {
      const pay = this.cost(scene, added, b, b.form && el !== added ? el : undefined);
      s.power -= pay.power;
      b.spentPower = (b.spentPower || 0) + pay.power;
      this.discountText(scene, b, pay);
    }
    if (b.kind === 'tower') {
      this.intoTower(scene, b, el, d);
    } else if (b.def && b.def.portalOnly) {
      b.element = el;   // v73: level, HP and limits stay
      EL.Structures.refreshCore(scene, b);
      this.infusedFx(scene, b, el, d.name);
    } else {
      b.line = this.coreLine(b).concat([el]).slice(0, (p.level || 2) - 1);   // v34: before the type changes
      b.element = el;
      b.level = p.level || 2;
      b.maxHp = b.hp = EL.Structures.hpFor(b, scene);
      EL.Structures.refreshCore(scene, b);
      scene.tweens.add({ targets: b.sprite, scale: 1.04, duration: 200, ease: 'Back.Out' });
      this.infusedFx(scene, b, el, d.name + ' Core');
    }
    return true;
  },

  discountText(scene, b, pay) {
    if (pay.discount > 0) EL.Combat.floatText(scene, b.x, b.y - 40, '-' + Math.round(pay.discount * 100) + '% (' + pay.sourceName + ')', '#7fe3ff');
  },

  // The tower takes element `el` (no payment): form, texture, HP (kept as a ratio when combining) and effects.
  intoTower(scene, b, el, d) {
    const form = EL.MAGE_FORMS[el];
    const combining = !!b.form;
    const ratio = b.maxHp > 0 ? Math.min(1, b.hp / b.maxHp) : 1;
    b.element = el;
    b.form = form;
    b.sprite.setTexture(form.texture);
    const fhp = EL.Structures.hpFor(b, scene);
    b.maxHp = fhp;
    b.hp = combining ? Math.max(1, Math.round(fhp * ratio)) : fhp;
    this.infusedFx(scene, b, el, form.name || d.name);
  },

  infusedFx(scene, b, el, label) {
    EL.Structures.bumpLayout(scene.state);   // hp changed
    const ch = this.colorHex(el);
    EL.Combat.burst(scene, b.x, b.y, ch.col, 24);
    EL.Combat.floatText(scene, b.x, b.y - 24, label, ch.hex);
  },

  // ---- v59: drag an element tile onto a Mage Tower ------------------------------
  // What dropping tile `moved` on `tower` would do: { target, d, price, credit, pay, discount, sourceName } or a reason.
  // `price` is the tower price, `credit` what the tile cost, `pay` their difference (negative: given back).
  // The player's Power is not checked here.
  planTower(scene, moved, tower) {
    if (!moved || (moved.kind !== 'terrain' && moved.kind !== 'block') || moved.category !== 'element') return 'Pick an element tile';
    if (!tower || tower.kind !== 'tower') return 'Pick a Mage Tower';
    if (moved.dead || moved.wrecked || tower.dead || tower.wrecked) return 'Repair it first';
    const el = moved.type;
    if (this.portalExtra(scene, el)) return this.def(el).name + ' cannot go in a tower here';   // v64
    const infused = !!(tower.form && tower.element);
    let p;
    if (infused) {
      p = this.plan(scene, el, tower);
    } else {
      const d = this.def(el);
      if (!d) return 'Unknown element';
      if (!EL.MAGE_FORMS[el]) return this.portalRefusal(scene, el) || d.name + ' cannot go in a tower';
      const al = this.allowed(scene, el);
      p = al !== true ? al : { target: el, d };
    }
    if (typeof p === 'string') return p;
    const c = this.cost(scene, el, tower, infused && p.target !== el ? p.target : undefined, moved);
    const price = c.power, credit = moved.spentPower || 0;
    // A fractional credit rounds in the player's favour.
    const pay = Number.isInteger(credit) ? price - credit : Math.floor(price - credit);
    const g = this.gonePlan(scene, moved);   // v75: the tiles that lose the moved tile's discount
    return { target: p.target, d: p.d, price, credit, pay, around: g.around, list: g.list, total: pay + g.around, discount: c.discount, sourceName: c.sourceName };
  },

  // Uses up the tile and infuses the tower. Returns true or a reason (then nothing has changed).
  tileToTower(scene, moved, tower) {
    const s = scene.state;
    if (scene.isRaid) return 'Not while raiding';
    if (s.phase !== 'build') return 'Auto-battle: wait for the wave to end';
    const p = this.planTower(scene, moved, tower);
    if (typeof p === 'string') return p;
    if (p.total > 0 && s.power < p.total) return 'Not enough power';
    const wasSelected = s.selected === moved;
    // Remove the tile without a refund (its cost is the credit).
    if (moved.kind === 'block') {
      EL.Structures.remove(scene, moved);
    } else {
      moved.dead = true;
      if (s.terrain && s.terrain[moved.r] && s.terrain[moved.r][moved.c] === moved) s.terrain[moved.r][moved.c] = null;
      this.dropTile(s, moved);
      if (moved.sprite) moved.sprite.destroy();
      this.reflowAll(scene);
    }
    this.settle(scene, p.total);
    this.repriced(scene, p.list);
    tower.spentPower = (tower.spentPower || 0) + p.price;
    if (wasSelected) s.selected = tower;
    this.discountText(scene, tower, p);
    if (p.pay) EL.Combat.floatText(scene, tower.x, tower.y - 8, (p.pay > 0 ? '-' + p.pay : '+' + (-p.pay)) + ' EP', this.colorHex(p.target).hex);
    this.intoTower(scene, tower, p.target, p.d);
    return true;
  },

  // ---- element tiles (v3) --------------------------------------------------
  colorHex(el) {
    const col = EL.ELEMENT_COLORS[el] !== undefined ? EL.ELEMENT_COLORS[el] : 0xffffff;
    return { col, hex: '#' + col.toString(16).padStart(6, '0') };
  },

  // Removes a terrain tile from the state.tiles list and invalidates the base-bounds cache.
  dropTile(s, tile) {
    if (s.tiles) { const i = s.tiles.indexOf(tile); if (i >= 0) s.tiles.splice(i, 1); }
    EL.Structures.bumpLayout(s);
  },

  terrainAt(scene, c, r) {
    const t = scene.state && scene.state.terrain;
    return (t && t[r] && t[r][c]) || null;
  },

  // true, or a short reason string.
  canPlaceTile(scene, el, c, r) {
    const d = this.def(el);
    if (!d) return 'Unknown element';
    if (!d.tile) return d.name + ' cannot be placed on the map';
    const al = this.allowed(scene, el);
    if (al !== true) return al;
    if (!EL.Structures.inGrid(c, r)) return 'Outside the grid';
    if (scene.state.grid[r][c] || this.terrainAt(scene, c, r)) return 'Tile is taken';
    const cost = this.cost(scene, el, { c, r }).power;
    if (scene.state.power < cost + this.placeAround(scene, el, c, r, cost).pay) return 'Not enough power';
    return true;
  },

  placeTile(scene, el, c, r) {
    const ok = this.canPlaceTile(scene, el, c, r);
    if (ok !== true) return ok;
    const d = this.def(el), s = scene.state, T = EL.TILE, price = this.cost(scene, el, { c, r }).power;
    const a = this.placeAround(scene, el, c, r, price), cost = price + a.own;   // v76
    this.settle(scene, price + a.pay);
    this.repriced(scene, a.list);
    const x = EL.GRID_X + (c + 0.5) * T, y = EL.GRID_Y + (r + 0.5) * T;
    const tex = 'tile_' + el;
    const tile = this.makeTile(scene, el, c, r, cost);
    tile.steps = [[el]];
    const ch = this.colorHex(el);
    EL.Combat.burst(scene, x, y, ch.col, 12);
    EL.Combat.floatText(scene, x, y - 20, d.name, ch.hex);
    return tile;
  },

  // v49: texture key of a random living, infused Mage Tower on this scene's side; plain tower art, else tile_mirror.
  mimicTexture(scene) {
    const has = k => k && scene.textures && scene.textures.exists(k);
    const st = (scene.state && scene.state.structures) || [], keys = [];
    for (const b of st) {
      if (b.dead || b.kind !== 'tower' || !b.form || !b.sprite) continue;
      const k = b.sprite.texture && b.sprite.texture.key;
      if (has(k)) keys.push(k);
    }
    if (keys.length) return keys[Math.floor(Math.random() * keys.length)];
    const md = EL.Structures.def && EL.Structures.def('mage');
    if (md && has(md.texture)) return md.texture;
    const t = st.find(b => b.kind === 'tower' && !b.dead && b.sprite && b.sprite.texture && has(b.sprite.texture.key));
    if (t) return t.sprite.texture.key;
    return 'tile_mirror';
  },

  // Creates the tile object (block or terrain) for element `el` at c,r and registers it.
  makeTile(scene, el, c, r, spentPower) {
    const d = this.def(el), s = scene.state, T = EL.TILE;
    const x = EL.GRID_X + (c + 0.5) * T, y = EL.GRID_Y + (r + 0.5) * T;
    const tex = 'tile_' + el;
    let tile;
    if (d.tile.kind === 'block') {
      const hp = d.tile.hp <= 1 ? 1 : Math.round((d.tile.hp || 80) * EL.Structures.hpMult(scene, true));   // v49: hp 1 stays 1
      tile = {
        type: el, category: 'element', kind: 'block', def: d, c, r, size: 1, x, y,
        hp, maxHp: hp, level: 1, element: el, form: null, shield: 0, maxShield: 0,
        spentMatter: 0, spentPower, dead: false, flashT: 0, cd: 0
      };
      Object.defineProperty(tile, 'scene', { value: scene, enumerable: false, writable: true, configurable: true });
      let fin = 1;
      if (d.tile.mimic) {   // v49 Mirror: looks like one of this side's infused Mage Towers (fixed for its life)
        const mt = this.mimicTexture(scene);
        tile.mimicTex = mt;
        tile.sprite = scene.add.image(x, y, mt).setDepth(y);
        const w = tile.sprite.width || T, h = tile.sprite.height || T;
        fin = Math.min(1, T / Math.max(w, h));
      } else tile.sprite = scene.add.image(x, y, tex).setDepth(y);
      s.grid[r][c] = tile;
      s.structures.push(tile);
      tile.sprite.setScale(fin * 0.5);
      scene.tweens.add({ targets: tile.sprite, scale: fin, duration: 220, ease: 'Back.Out' });
      EL.Structures.refreshShields(scene);   // v40: a Stone shields its neighbours (full in the build phase)
    } else {
      if (!s.terrain) s.terrain = Array.from({ length: EL.ROWS }, () => new Array(EL.COLS).fill(null));
      tile = { type: el, category: 'element', kind: 'terrain', c, r, x, y, size: 1, spentPower, dead: false };
      tile.sprite = scene.add.image(x, y, tex).setDepth(-5);
      s.terrain[r][c] = tile;
      if (!s.tiles) s.tiles = [];
      s.tiles.push(tile);
      tile.sprite.setAlpha(0);
      scene.tweens.add({ targets: tile.sprite, alpha: 1, duration: 220 });
      this.flowChanged(scene, tile);   // v21: River flowDir
    }
    EL.Structures.bumpLayout(s);
    return tile;
  },

  // ---- v21: River flow (DESIGN.md "River flow") -----------------------------------
  isRiver(t) { const d = t && !t.dead && t.kind === 'terrain' ? this.def(t.type) : null; return !!(d && d.tile && d.tile.flow); },
  // v86: the tile types that start the flow of river type `el` (EL.FLOW_SOURCES).
  flowSources(el) { const S = EL.FLOW_SOURCES || {}; return (Object.prototype.hasOwnProperty.call(S, el) && S[el]) || S.default || ['spring']; },
  // Whether tiles of type `el` start any river, and whether tile `t` starts the River tile `river`.
  startsFlow(el) { return Object.values(EL.FLOW_SOURCES || { default: ['spring'] }).some(l => l.indexOf(el) >= 0); },
  isSourceTile(t) { return !!t && !t.dead && t.kind === 'terrain' && this.startsFlow(t.type); },
  feeds(t, river) { return !!t && !t.dead && t.kind === 'terrain' && this.flowSources(river.type).indexOf(t.type) >= 0; },
  flowAt(scene, c, r) { return this.terrainAt(scene, c, r); },

  // Direction {dx, dy} for the River `tile` from its 4 neighbours, or null (still water).
  decideFlow(scene, tile) {
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], c = tile.c, r = tile.r;
    const nbs = D.map(([dx, dy]) => ({ dx, dy, t: this.terrainAt(scene, c + dx, r + dy) }));
    const ok = (dx, dy) => {   // never flow into its own source or a Water Spring
      const t = this.terrainAt(scene, c + dx, r + dy);
      return !this.feeds(t, tile) && !(t && !t.dead && t.type === 'spring');
    };
    for (const n of nbs) if (this.feeds(n.t, tile) && ok(-n.dx, -n.dy)) return { dx: -n.dx, dy: -n.dy };
    for (const n of nbs) {
      const f = this.isRiver(n.t) && n.t !== tile ? n.t.flowDir : null;
      if (f && n.t.c + f.dx === c && n.t.r + f.dy === r && ok(f.dx, f.dy)) return { dx: f.dx, dy: f.dy };
    }
    for (const n of nbs) if (this.isRiver(n.t) && n.t !== tile && n.t.flowDir && ok(-n.dx, -n.dy)) return { dx: -n.dx, dy: -n.dy };
    return null;
  },

  // Stores flowDir and turns the sprite (tile_river points right; tile_river_still when null).
  setFlow(scene, tile, dir) {
    tile.flowDir = dir ? { dx: dir.dx, dy: dir.dy } : null;
    if (!dir) tile.flowOut = null;
    this.applyFlowSprite(scene, tile);
  },

  // v48: sprite from flowDir / flowOut (bend art turns clockwise; counter-clockwise uses flipY).
  applyFlowSprite(scene, tile) {
    if (this._sim) return;   // v75: repricePlan only tries a layout
    const sp = tile.sprite, dir = tile.flowDir;
    if (!sp || !sp.scene) return;
    const has = (k) => !scene.textures || scene.textures.exists(k);
    // v43: other flowing tiles (Boiling River) use their own tile_<id> art, else the River art.
    const own = tile.type && tile.type !== 'river' && has('tile_' + tile.type) ? 'tile_' + tile.type : 'tile_river';
    const ownStill = tile.type && tile.type !== 'river' && has('tile_' + tile.type + '_still') ? 'tile_' + tile.type + '_still' : 'tile_river_still';
    let flip = false;
    if (dir) {
      const o = tile.flowOut;
      const bent = o && (o.dx !== dir.dx || o.dy !== dir.dy);
      let tex = own;
      if (bent) {
        const bk = 'tile_' + tile.type + '_bend';
        if (has(bk) && tile.type !== 'river') { tex = bk; flip = dir.dx * o.dy - dir.dy * o.dx < 0; }
        else if (has('tile_river_bend')) { tex = 'tile_river_bend'; flip = dir.dx * o.dy - dir.dy * o.dx < 0; }
      }
      if (has(tex)) sp.setTexture(tex);
      sp.setRotation(Math.atan2(dir.dy, dir.dx));
    } else { if (has(ownStill)) sp.setTexture(ownStill); sp.setRotation(0); }
    if (sp.setFlipY) sp.setFlipY(flip);
  },

  // v48: flowOut for every River (the direction the water leaves it), then refresh sprites.
  refreshBends(scene) {
    const s = scene && scene.state, tiles = (s && s.tiles) || [];
    for (const t of tiles) {
      if (!this.isRiver(t)) continue;
      const f = t.flowDir;
      let out = null;
      if (f && (f.dx || f.dy)) {
        out = { dx: f.dx, dy: f.dy };
        const fedBy = (dx, dy) => {
          const n = this.terrainAt(scene, t.c + dx, t.r + dy);
          return this.isRiver(n) && n.flowDir && n.flowDir.dx === dx && n.flowDir.dy === dy;
        };
        if (!fedBy(f.dx, f.dy)) {
          const sides = [[f.dy, f.dx], [-f.dy, -f.dx]].filter(([dx, dy]) => (dx || dy) && fedBy(dx, dy));
          if (sides.length === 1) out = { dx: sides[0][0], dy: sides[0][1] };
        }
      }
      t.flowOut = out;
      this.applyFlowSprite(scene, t);
    }
  },

  // Call when a tile was made or moved to its cell. Decides a new River, then re-decides still Rivers
  // beside a new Spring/River and the chain downstream of each one that started to flow (once).
  flowChanged(scene, tile) {
    this._flowChanged(scene, tile);
    this.refreshBends(scene);
  },
  _flowChanged(scene, tile) {
    if (this.isRiver(tile)) this.setFlow(scene, tile, this.decideFlow(scene, tile));
    else if (!this.isSourceTile(tile)) return;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const q = [tile];   // a still River never makes another flow; a source or a flowing River can
    while (q.length) {
      const t = q.shift();
      if (this.isRiver(t) && !t.flowDir) continue;
      for (const [dx, dy] of D) {
        const n = this.terrainAt(scene, t.c + dx, t.r + dy);
        if (!this.isRiver(n) || n === tile || n.flowDir) continue;
        this.setFlow(scene, n, this.decideFlow(scene, n));
        if (n.flowDir) q.push(n);
      }
    }
  },


  // v37: after a terrain tile was removed or moved away, drop the flow of Rivers that no longer have a source behind
  // them (following the chain), then let still Rivers beside a source or flowing River pick a direction again.
  reflowAll(scene) {
    this._reflowAll(scene);
    this.refreshBends(scene);
  },
  _reflowAll(scene) {
    const s = scene.state, tiles = (s && s.tiles) || [];
    const rivers = tiles.filter(t => this.isRiver(t));
    if (!rivers.length) return;
    const reached = new Set(), q = tiles.filter(t => this.isSourceTile(t));
    q.forEach(t => reached.add(t));
    while (q.length) {
      const t = q.shift();
      for (const n of rivers) {
        if (reached.has(n) || !n.flowDir || (!this.isRiver(t) && !this.feeds(t, n))) continue;
        if (n.c - n.flowDir.dx === t.c && n.r - n.flowDir.dy === t.r) { reached.add(n); q.push(n); }
      }
    }
    for (const n of rivers) if (n.flowDir && !reached.has(n)) this.setFlow(scene, n, null);
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const q2 = Array.from(reached);
    while (q2.length) {
      const t = q2.shift();
      for (const [dx, dy] of D) {
        const n = this.terrainAt(scene, t.c + dx, t.r + dy);
        if (!this.isRiver(n) || n.flowDir) continue;
        this.setFlow(scene, n, this.decideFlow(scene, n));
        if (n.flowDir) q2.push(n);
      }
    }
  },

  // What combining element `el` into tile `tile` would make: { target, d } or a reason string.
  planTile(scene, el, tile) {
    const d = this.def(el);
    if (!d) return 'Unknown element';
    if (!tile || tile.dead || (tile.kind !== 'terrain' && tile.kind !== 'block') || tile.category !== 'element') {
      return 'Pick an element tile';
    }
    const have = tile.type;
    const hd = this.def(have);
    const hn = (hd && hd.name) || have;
    if (this.portalExtra(scene, have)) return hn + ' cannot be combined here';   // v64
    if (this.portalExtra(scene, el)) return d.name + ' cannot be combined here';
    const c = EL.Tech && EL.Tech.combine ? EL.Tech.combine(have, el) : null;
    const cd = c ? this.def(c) : null;
    const no = this.portalRefusal(scene, el) || (cd ? this.portalRefusal(scene, c, true) : '');   // v63
    if (no) return no;
    if (!cd) return 'No recipe for ' + hn + ' + ' + d.name;
    if (!cd.tile) return cd.name + ' cannot be placed on the map';
    const al = this.allowed(scene, c);
    if (al !== true) return al;
    return { target: c, d: cd };
  },

  // true, or a short reason string.
  canCombineTile(scene, el, tile) {
    if (tile && tile.wrecked) return 'Repair it first';
    const p = this.planTile(scene, el, tile);
    if (typeof p === 'string') return p;
    const cost = this.cost(scene, el, tile, p.target).power;
    if (scene.state.power < cost + this.combineAround(scene, el, tile, p.target, cost).pay) return 'Not enough power';
    return true;
  },
  // v75: combining onto a discount tile replaces it, and (v76) can make one: both change the prices around it.
  combineAround(scene, el, tile, made, cost) {
    if (!this.isDiscounter(tile) && !this.isDiscounter({ type: made })) return { pay: 0, own: 0, list: [] };
    const g = this.ghostTile(made, tile.c, tile.r, tile.steps ? tile.steps.concat([[el, made]]) : null, (tile.spentPower || 0) + cost);
    const p = this.repricePlan(scene, [tile], g);
    return { pay: p.around + p.add, own: p.add, list: p.list };
  },

  // Replaces `tile` in place with the compound tile. Returns the new tile or a reason string.
  combineTile(scene, el, tile) {
    const ok = this.canCombineTile(scene, el, tile);
    if (ok !== true) return ok;
    const p = this.planTile(scene, el, tile);
    const s = scene.state, cost = this.cost(scene, el, tile, p.target).power;
    const c = tile.c, r = tile.r;
    const a = this.combineAround(scene, el, tile, p.target, cost);
    const spent = (tile.spentPower || 0) + cost + a.own;
    const wasSelected = s.selected === tile;
    this.settle(scene, cost + a.pay);
    this.repriced(scene, a.list);
    // Remove the old tile without a refund.
    if (tile.kind === 'block') {
      EL.Structures.remove(scene, tile);
    } else {
      tile.dead = true;
      if (s.terrain && s.terrain[r] && s.terrain[r][c] === tile) s.terrain[r][c] = null;
      this.dropTile(s, tile);
      if (tile.sprite) tile.sprite.destroy();
      this.reflowAll(scene);
    }
    const nt = this.makeTile(scene, p.target, c, r, spent);
    if (tile.steps) nt.steps = tile.steps.concat([[el, p.target]]);
    if (wasSelected) s.selected = nt;
    const ch = this.colorHex(p.target);
    EL.Combat.burst(scene, nt.x, nt.y, ch.col, 20);
    EL.Combat.floatText(scene, nt.x, nt.y - 20, p.d.name, ch.hex);
    return nt;
  },

  // v51: what dropping tile `moved` on tile `target` would make: { target, d } or a reason string.
  planMerge(scene, moved, target) {
    const isEl = t => t && !t.dead && (t.kind === 'terrain' || t.kind === 'block') && t.category === 'element';
    if (!isEl(moved) || !isEl(target)) return 'Pick an element tile';
    if (moved === target) return 'Already there';
    if (moved.wrecked || target.wrecked) return 'Repair it first';
    const p = this.planTile(scene, moved.type, target);
    return p;
  },

  // v51: free, except (v74) for the difference in the moved tile's own price at the target cell. Both tiles become one tile of the recipe result on the target's cell. Returns the new tile or a reason.
  mergeTiles(scene, moved, target) {
    const p = this.planMerge(scene, moved, target);
    if (typeof p === 'string') return p;
    const s = scene.state, c = target.c, r = target.r;
    const m = this.movePlan(scene, moved, c, r, target, p.target);
    if (m.pay > 0 && m.pay > s.power) return 'Not enough power';
    this.settle(scene, m.pay);
    this.payText(scene, target.x, target.y, m.own, p.target);
    this.repriced(scene, m.list);
    const spent = (moved.spentPower || 0) + (target.spentPower || 0) + m.own;
    const wasSelected = s.selected === moved || s.selected === target;
    let terr = false;
    for (const t of [moved, target]) {
      if (t.kind === 'block') {
        EL.Structures.remove(scene, t);
      } else {
        terr = true;
        t.dead = true;
        if (s.terrain && s.terrain[t.r] && s.terrain[t.r][t.c] === t) s.terrain[t.r][t.c] = null;
        this.dropTile(s, t);
        if (t.sprite) t.sprite.destroy();
      }
    }
    if (terr) this.reflowAll(scene);
    const nt = this.makeTile(scene, p.target, c, r, spent);
    if (moved.steps && target.steps) nt.steps = target.steps.concat(moved.steps);
    if (wasSelected) s.selected = nt;
    const ch = this.colorHex(p.target);
    EL.Combat.burst(scene, nt.x, nt.y, ch.col, 20);
    EL.Combat.floatText(scene, nt.x, nt.y - 20, p.d.name, ch.hex);
    return nt;
  },

  // Removes a placed tile and refunds Power. Earth blocks go through the structure path.
  removeTile(scene, tile) {
    if (!tile) return true;
    const s = scene.state;
    const refund = Math.floor(tile.spentPower || 0);   // v14: 100% refund
    const g = this.gonePlan(scene, tile);   // v75: the tiles around may cost more without it
    if (g.around > refund && g.around - refund > s.power) return 'Not enough power: nearby tiles would cost ' + g.around + ' EP more';
    this.settle(scene, g.around - refund);
    this.repriced(scene, g.list);
    if (tile.kind === 'block') {
      EL.Structures.remove(scene, tile);
    } else {
      tile.dead = true;
      if (s.terrain && s.terrain[tile.r] && s.terrain[tile.r][tile.c] === tile) s.terrain[tile.r][tile.c] = null;
      this.dropTile(s, tile);
      if (tile.sprite) tile.sprite.destroy();
      if (s.selected === tile) s.selected = null;
      this.reflowAll(scene);
    }
    if (refund) EL.Combat.floatText(scene, tile.x, tile.y - 20, '+' + refund + ' EP', this.colorHex(tile.type).hex);
    return true;
  }
};
