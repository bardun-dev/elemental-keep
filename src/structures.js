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

  // v51: the other element tile at cell (c, r) when `obj` is an element tile (else null).
  mergeTarget(scene, obj, c, r) {
    const isEl = t => t && !t.dead && (t.kind === 'terrain' || t.kind === 'block') && t.category === 'element';
    if (!isEl(obj) || (obj.size || 1) !== 1 || !EL.Elements || !EL.Elements.planMerge || !this.inGrid(c, r)) return null;
    const s = scene.state;
    const g = s.grid[r][c], t = s.terrain && s.terrain[r] && s.terrain[r][c];
    if (isEl(g) && g !== obj) return g;
    if (isEl(t) && t !== obj) return t;
    return null;
  },

  // v59: the Mage Tower at cell (c, r) when `obj` is an element tile (else null).
  towerTarget(scene, obj, c, r) {
    if (!obj || (obj.kind !== 'terrain' && obj.kind !== 'block') || obj.category !== 'element') return null;
    const g = this.at(scene, c, r);
    return g && !g.dead && g.kind === 'tower' && EL.Elements && EL.Elements.planTower ? g : null;
  },

  // v18: moving. true, or a short reason. `c, r` = new top-left cell. Build phase only, free
  // (v59: an element tile dropped on a Mage Tower pays or returns the price difference).
  canMove(scene, obj, c, r) {
    const s = scene.state;
    if (!obj || obj.dead) return 'Nothing to move';
    if (scene.isRaid) return 'Not while raiding';
    if (s.phase !== 'build') return 'Auto-battle: wait for the wave to end';
    if (obj.c === c && obj.r === r) return 'Already there';
    const n = obj.size || 1, terr = obj.kind === 'terrain';
    const mt = this.mergeTarget(scene, obj, c, r);
    if (mt) {
      const p = EL.Elements.planMerge(scene, obj, mt);
      if (typeof p === 'string') return p;
      const pay = EL.Elements.movePlan(scene, obj, c, r, mt, p.target).pay;
      return pay > 0 && pay > s.power ? 'Not enough power' : true;
    }
    const tw = this.towerTarget(scene, obj, c, r);
    if (tw) {
      const p = EL.Elements.planTower(scene, obj, tw);
      if (typeof p === 'string') return p;
      return p.total > 0 && s.power < p.total ? 'Not enough power' : true;
    }
    for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) {
      const cc = c + dc, rr = r + dr;
      if (!this.inGrid(cc, rr)) return 'Outside the grid';
      const g = s.grid[rr][cc];
      if (g && g !== obj) return 'Tile is taken';
      const t = s.terrain && s.terrain[rr] && s.terrain[rr][cc];
      if (t && t !== obj) return 'Tile is taken';
    }
    // v74: a tile costs what it would have cost to make there.
    if (obj.category === 'element') {
      const pay = EL.Elements.movePlan(scene, obj, c, r).pay;
      if (pay > 0 && pay > s.power) return 'Not enough power';
    }
    return true;
  },

  // Moves a structure, element block or terrain tile. Returns true or a reason.
  move(scene, obj, c, r) {
    const ok = this.canMove(scene, obj, c, r);
    if (ok !== true) return ok;
    const mt = this.mergeTarget(scene, obj, c, r);
    if (mt) {
      const res = EL.Elements.mergeTiles(scene, obj, mt);
      return typeof res === 'string' ? res : true;
    }
    const tw = this.towerTarget(scene, obj, c, r);
    if (tw) {
      const res = EL.Elements.tileToTower(scene, obj, tw);
      if (res === true) scene.state.selected = tw;
      return res;
    }
    const s = scene.state, n = obj.size || 1, T = EL.TILE;
    const due = obj.category === 'element' ? EL.Elements.movePlan(scene, obj, c, r) : null;   // v74/v75
    if (obj.kind === 'terrain') {
      if (s.terrain && s.terrain[obj.r] && s.terrain[obj.r][obj.c] === obj) s.terrain[obj.r][obj.c] = null;
      if (!s.terrain) s.terrain = Array.from({ length: EL.ROWS }, () => new Array(EL.COLS).fill(null));
      s.terrain[r][c] = obj;
    } else {
      for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) {
        if (s.grid[obj.r + dr][obj.c + dc] === obj) s.grid[obj.r + dr][obj.c + dc] = null;
      }
      for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) s.grid[r + dr][c + dc] = obj;
    }
    obj.c = c; obj.r = r;
    obj.x = EL.GRID_X + (c + n / 2) * T;
    obj.y = EL.GRID_Y + (r + n / 2) * T;
    if (obj.sprite) {
      const yoff = obj.kind === 'terrain' || obj.kind === 'block' ? 0 : (n === 1 ? 4 : 6);
      obj.sprite.setPosition(obj.x, obj.y - yoff);
      if (obj.kind !== 'terrain') obj.sprite.setDepth(obj.y);
    }
    if (due) {
      EL.Elements.settle(scene, due.pay);
      if (due.own) obj.spentPower = due.ownPrice;
      EL.Elements.payText(scene, obj.x, obj.y, due.own, obj.type);
      EL.Elements.repriced(scene, due.list);
    }
    if (obj.kind !== 'terrain') this.refreshShields(scene);
    if (obj.kind === 'terrain' && EL.Elements) {   // v21/v37: River flowDir, also where the tile left
      if (EL.Elements.reflowAll) EL.Elements.reflowAll(scene);
      if (EL.Elements.flowChanged) EL.Elements.flowChanged(scene, obj);
    }
    // hp bars, orbs, badges, auras are drawn each frame from obj.x/obj.y, so nothing else is stored.
    this.bumpLayout(s);   // pathing caches + base bounds; aura/discount lookups scan live positions
    if (EL.Combat && EL.Combat.burst) EL.Combat.burst(scene, obj.x, obj.y, 0xffffff, 6);
    return true;
  },

  // ---- helpers -------------------------------------------------------------
  coreLevel(scene) { const c = scene.state.core; return c && !c.dead ? c.level : 1; },
  // v63: the living Core's own def (the Portal Core has its own levels).
  coreLevelDef(scene) {
    const core = scene.state.core, lv = this.coreLevel(scene);
    const d = core && !core.dead && core.def && core.def.levels ? core.def
      : EL.STRUCTURES[scene.isPortal ? EL.PORTAL_BASE.core : 'core'];
    return d.levels[Math.min(lv, d.levels.length) - 1];
  },
  // v63: the secondary base's EL.PORTAL_BASE entry for its Portal Core level (limits, maxLevel); null elsewhere.
  portalLevel(scene) {
    if (!scene || !scene.isPortal || !scene.state || !EL.PORTAL_BASE) return null;
    const l = EL.PORTAL_BASE.levels;
    return l[Math.min(this.coreLevel(scene), l.length) - 1] || null;
  },
  towerCount(scene) { return scene.state.structures.filter(b => b.kind === 'tower' && !b.dead).length; },
  // v22: EL.MATTER_RATE is an array by Core level (a plain number still works).
  matterRate(scene) {
    const r = scene.isPortal ? EL.PORTAL_BASE.matterRate : EL.MATTER_RATE;
    if (Array.isArray(r)) return r[Math.min(this.coreLevel(scene), r.length) - 1] || 0;
    return typeof r === 'number' ? r : 0;
  },
  towerLimit(scene) {
    const p = this.portalLevel(scene);
    return p ? p.limits.mage || 0 : this.coreLevelDef(scene).towers;
  },
  // v69: the share of its storage a Sky Cistern keeps (the Crafter's "skyCistern"), 0 while the player's Cisterns are
  // normal ones. Never in a raid.
  skyShare(scene) {
    if (!scene || scene.isRaid || !EL.Crafter) return 0;
    const m = EL.Crafter.value(scene, 'skyCistern', 0);
    return typeof m === 'number' && isFinite(m) && m > 0 ? m : 0;
  },
  // Is this Cistern (a placed one, or a type id for a new one) a Sky Cistern?
  isSky(scene, typeOrStructure) {
    const one = typeof typeOrStructure === 'string', d = one ? this.def(typeOrStructure) : typeOrStructure && typeOrStructure.def;
    if (!d || d.kind !== 'cistern') return false;
    if (!one && typeof typeOrStructure.floating === 'boolean') return typeOrStructure.floating;
    return this.skyShare(scene) > 0;
  },
  // Matter storage per level of a placed Cistern (or of a new one, given the type id).
  storeOf(scene, b) {
    const one = typeof b === 'string', d = one ? this.def(b) : b.def;
    const st = (d && d.store) || 0;
    return this.isSky(scene, b) ? st * (this.skyShare(scene) || 1) : st;
  },
  // v70 Homestead: the Crafter's { energy, hp } while it turns the player's Lodges into Homesteads, else null. Never in a raid.
  homestead(scene) {
    if (!scene || scene.isRaid || !EL.Crafter) return null;
    const h = EL.Crafter.value(scene, 'homestead', null);
    return h && typeof h === 'object' ? h : null;
  },
  // Is this Lodge (a placed one, or a type id for a new one) a Homestead?
  isHomesteadLodge(scene, typeOrStructure) {
    const one = typeof typeOrStructure === 'string', d = one ? this.def(typeOrStructure) : typeOrStructure && typeOrStructure.def;
    if (!d || d.kind !== 'lodge') return false;
    if (!one && typeof typeOrStructure.homestead === 'boolean') return typeOrStructure.homestead;
    return !!this.homestead(scene);
  },
  // v90: is this Conduit (a placed one, or a type id for a new one) a Wind Turbine (the Crafter's "windTurbines")? Never in a raid.
  isTurbine(scene, typeOrStructure) {
    const one = typeof typeOrStructure === 'string', d = one ? this.def(typeOrStructure) : typeOrStructure && typeOrStructure.def;
    if (!d || d.kind !== 'conduit') return false;
    if (!one && typeof typeOrStructure.turbine === 'boolean') return typeOrStructure.turbine;
    return !!scene && !scene.isRaid && !!EL.Crafter && EL.Crafter.value(scene, 'windTurbines', 0) > 0;
  },
  // v103: is this Generator (a placed one, or a type id for a new one) a Thermal Generator (the Crafter's "thermalGenerators")? Never in a raid.
  isThermal(scene, typeOrStructure) {
    const one = typeof typeOrStructure === 'string', d = one ? this.def(typeOrStructure) : typeOrStructure && typeOrStructure.def;
    if (!d || d.kind !== 'generator') return false;
    if (!one && typeof typeOrStructure.thermal === 'boolean') return typeOrStructure.thermal;
    return !!scene && !scene.isRaid && !!EL.Crafter && EL.Crafter.value(scene, 'thermalGenerators', 0) > 0;
  },
  // v103: Matter/s of one Generator at its level, the Crafter's "generatorMult" included (player bases only).
  // The one place for this number. Wreck state is not looked at: the trickle skips wrecks itself.
  generatorRate(scene, b) {
    if (!b && scene && scene.def) { b = scene; scene = b.scene; }   // also callable as generatorRate(b)
    if (!b || !b.def || b.kind !== 'generator') return 0;
    const mr = b.def.matterRate;
    const base = Array.isArray(mr) ? (mr[Math.min(b.level || 1, mr.length) - 1] || 0) : (mr || 0);
    const m = scene && !scene.isRaid && EL.Crafter ? EL.Crafter.value(scene, 'generatorMult', 1) : 1;
    return base * (typeof m === 'number' && isFinite(m) && m > 0 ? m : 1);
  },
  // v69: the flags the Crafter's result puts on the player's structures (everybody else only reads them): `floating` on
  // Cisterns (Aerosol), `homestead` on Lodges (v70), v90: `turbine` on Conduits (Turbines), v103: `thermal` on Generators (Oven), `dmgMult`, `rangeMult` and `rateMult` (v90) on Mage Towers (Blowtorch, Stardust, Overcharge). A raid base never gets a result.
  applyCraftFlags(scene, b) {
    if (b.kind === 'cistern') {
      const was = b.floating;
      b.floating = this.skyShare(scene) > 0;
      // the same building in its other look: level, HP, wreck tint and position stay
      if (b.sprite && b.floating !== was) b.sprite.setTexture(this.textureFor(scene, b.type));
    } else if (b.kind === 'lodge') {
      const was = b.homestead;
      b.homestead = !!this.homestead(scene);
      if (b.sprite && b.homestead !== was) b.sprite.setTexture(this.textureFor(scene, b.type));
    } else if (b.kind === 'conduit') {
      const was = b.turbine;
      // ask by type id: the structure's own flag is what is being set
      b.turbine = this.isTurbine(scene, b.type);
      if (b.sprite && b.turbine !== !!was) b.sprite.setTexture(this.textureFor(scene, b.type));
    } else if (b.kind === 'generator') {
      const was = b.thermal;
      b.thermal = this.isThermal(scene, b.type);
      if (b.sprite && b.thermal !== !!was) b.sprite.setTexture(this.textureFor(scene, b.type));
    } else if (b.kind === 'tower') {
      const mult = (key) => {
        const m = !scene.isRaid && EL.Crafter ? EL.Crafter.value(scene, key, 1) : 1;
        return typeof m === 'number' && isFinite(m) && m > 0 ? m : 1;
      };
      b.dmgMult = mult('towerDamageMult');
      b.rangeMult = mult('towerRangeMult');
      b.rateMult = mult('towerRateMult');   // v90: applied in Towers.stats only
      b.craftSlow = (!scene.isRaid && EL.Crafter && EL.Crafter.value(scene, 'towerSlow', null)) || null;   // v94 Ethereal Flame
    }
  },
  // v69 Firedamp (the old Volatile Materials): a home building that is destroyed or wrecked blasts nearby enemy minions away (once).
  volatilePush(scene, b) {
    if (!scene || scene.isRaid || !b || b._pushed || b.kind === 'block' || b.kind === 'terrain') return;
    if (!EL.Crafter || !(EL.Crafter.value(scene, 'deathPush', 0) > 0)) return;
    b._pushed = true;
    const V = EL.VOLATILE || { radius: 96, push: 110 };
    try { if (EL.Minions && EL.Minions.pushAway) EL.Minions.pushAway(scene, b.x, b.y, V.radius, V.push); } catch (e) { /* cosmetic */ }
  },
  // Core level cap plus the storage of every living Cistern (store * level).
  matterCap(scene, except) {
    let cap = this.coreLevelDef(scene).matterCap || 0;
    // v69: without its locked Crafter (being sold) every Cistern is a normal one again.
    const grounded = !!(except && except.kind === 'crafter' && except.craft && except.craft.locked);
    for (const b of scene.state.structures) {
      if (b.kind === 'cistern' && !b.dead && b !== except) cap += (grounded ? b.def.store || 0 : this.storeOf(scene, b)) * b.level;
    }
    return cap;
  },
  // v16: the cap only limits NEW Matter; existing Matter above the cap is never removed.
  // Returns the Matter actually added.
  gainMatter(scene, n, capOverride) {
    const s = scene.state;
    if (!(n > 0)) return 0;
    const cap = capOverride !== undefined ? capOverride : this.matterCap(scene);
    const before = s.matter;
    s.matter = Math.max(before, Math.min(cap, before + n));
    return s.matter - before;
  },
  // v16: every Power gain goes through here; it pays state.powerDebt first. Returns the Power added.
  gainPower(scene, n) {
    const s = scene.state;
    if (!(n > 0)) return 0;
    const debt = s.powerDebt || 0, pay = Math.min(debt, n);
    s.powerDebt = debt - pay;
    s.power += n - pay;
    return n - pay;
  },
  // Takes granted Power back: as far as Power allows, the rest becomes debt. gainPower undoes it exactly.
  takePower(scene, n) {
    const s = scene.state, take = Math.min(Math.max(0, s.power), n);
    s.power -= take;
    s.powerDebt = (s.powerDebt || 0) + (n - take);
  },
  // A sold/destroyed Conduit gives its granted Power back.
  takeBackGrant(scene, b) {
    const g = b && b.grantedPower || 0;
    if (g <= 0 || scene.isRaid) return;
    this.takePower(scene, g);
    b.grantedPower = 0;
    b.baseGrant = 0;
  },
  // Max living count of `type` at the current Core level (undefined = no limit).
  limit(scene, type) {
    const d = this.def(type);
    const p = this.portalLevel(scene);
    if (p) return d && d.kind === 'core' ? undefined : p.limits[type] || 0;   // v63: what is not listed cannot be built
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
  maxLevel(b) {
    if (b.kind === 'core') return this.coreMaxLevel(b.def);
    const p = this.portalLevel(b.scene);   // v63
    return p ? Math.min(EL.MAX_LEVEL, p.maxLevel) : EL.MAX_LEVEL;
  },
  // v56: level 5 exists for the Core only while there is a level 5 type to pick.
  coreMaxLevel(def) {
    const d = def || EL.STRUCTURES.core;
    const open = EL.Elements && EL.Elements.coreL5Open && EL.Elements.coreL5Open();
    return open ? d.levels.length : Math.min(4, d.levels.length);
  },

  // v64: { name, texture } of the Portal (main base) or the Portal Core (secondary base) for the run's Portal kind, else null.
  portalLook(scene, d) {
    if (!d || !scene || scene.isRaid || !EL.Crafter) return null;
    const core = d.kind === 'core' && d.portalOnly;
    if (core ? !scene.isPortal : d.kind !== 'portal') return null;
    const k = EL.Crafter.kind(scene);
    if (!k) return null;
    return core ? { name: k.coreName, texture: k.coreTexture } : { name: k.name, texture: k.texture };
  },
  // Name of a structure type id or placed structure as the player should read it.
  displayName(scene, typeOrStructure) {
    const d = typeof typeOrStructure === 'string' ? this.def(typeOrStructure) : typeOrStructure && typeOrStructure.def;
    if (!d) return '';
    if (this.isSky(scene, typeOrStructure)) return 'Sky Cistern';
    if (this.isHomesteadLodge(scene, typeOrStructure)) return 'Homestead';
    if (this.isTurbine(scene, typeOrStructure)) return 'Wind Turbine';
    if (this.isThermal(scene, typeOrStructure)) return 'Thermal Generator';
    const look = this.portalLook(scene, d);
    return (look && look.name) || d.name;
  },
  textureFor(scene, type) {
    const d = this.def(type);
    if (!d) return undefined;
    const has = (k) => !!k && !!scene && !!scene.textures && scene.textures.exists(k);
    if (this.isSky(scene, type) && has('skycistern')) return 'skycistern';
    if (this.isHomesteadLodge(scene, type) && has('homestead')) return 'homestead';
    if (this.isTurbine(scene, type) && has('windturbine')) return 'windturbine';
    if (this.isThermal(scene, type) && has('thermalgenerator')) return 'thermalgenerator';
    const look = this.portalLook(scene, d);
    return look && has(look.texture) ? look.texture : d.texture;
  },
  // Conduit grants: v68: the Crafter's "conduitPowerMult" (Moonwater). The player's bases only.
  // noCraft: without the Crafter's part (what a Conduit keeps if the Crafter goes).
  conduitMult(scene, noCraft) {
    if (!scene || scene.isRaid) return 1;
    const ok = (m) => typeof m === 'number' && isFinite(m) && m > 0 ? m : 1;
    return !noCraft && EL.Crafter ? ok(EL.Crafter.value(scene, 'conduitPowerMult', 1)) : 1;
  },
  // A Conduit's grant without any multiplier. Its grantedPower is always round(this x multiplier), so switching the
  // multiplier on and off any number of times cannot drift.
  baseGrantOf(b) {
    if (b.baseGrant > 0) return b.baseGrant;
    return (b.grantedPower || 0) / (b.grantMult || 1);
  },
  // Power the next grant will give: of a placed Conduit's next level, or (no b) of a new one. For the HUD.
  grantPreview(scene, b) {
    const d = (b && b.def) || this.def('conduit');
    const add = this.grantFor(d, b ? b.level + 1 : 1);
    if (!b) return Math.round(add * this.conduitMult(scene));
    if (!(add > 0)) return 0;
    return Math.max(0, Math.round((this.baseGrantOf(b) + add) * this.conduitMult(scene)) - (b.grantedPower || 0));
  },
  // When the multiplier changes, living Conduits give the extra share, or have it taken back like a sold one's Power.
  applyConduitResearch(scene) {
    const s = scene && scene.state;
    if (!s || scene.isRaid) return;
    const m = this.conduitMult(scene);
    for (const b of s.structures) {
      if (b.dead || b.kind !== 'conduit' || !(b.grantedPower > 0)) continue;
      b.baseGrant = this.baseGrantOf(b);
      const delta = Math.round(b.baseGrant * m) - b.grantedPower;
      b.grantMult = m;
      if (!delta) continue;
      if (delta > 0) this.gainPower(scene, delta); else this.takePower(scene, -delta);
      b.grantedPower += delta;
      try { EL.Combat.floatText(scene, b.x, b.y - 20, (delta > 0 ? '+' : '') + delta + ' Power', '#2fe0d0'); } catch (e) { /* cosmetic */ }
    }
  },
  // v64: the Crafter's "blockHpMult" (element blocks) or "buildingHpMult" (everything
  // else), v66: "coreHpMult" (the Core and the Portal Core only) and v70: "homestead".hp (Lodges only). The player's bases
  // only, never an enemy base in a raid.
  hpMult(scene, block, core, lodge) {
    if (!scene || scene.isRaid) return 1;
    const ok = (m) => typeof m === 'number' && isFinite(m) && m > 0 ? m : 1;
    const craft = EL.Crafter ? ok(EL.Crafter.value(scene, block ? 'blockHpMult' : 'buildingHpMult', 1)) : 1;
    const craftCore = core && EL.Crafter ? ok(EL.Crafter.value(scene, 'coreHpMult', 1)) : 1;
    const hs = lodge ? this.homestead(scene) : null;
    return craft * craftCore * (hs ? ok(hs.hp) : 1);
  },
  // Max HP before the Crafter.
  baseMaxHp(b) {
    if (b.kind === 'core') return b.def.levels[Math.min(b.level, b.def.levels.length) - 1].hp;
    if (b.kind === 'block') return (b.def && b.def.tile && b.def.tile.hp) || 80;
    const base = b.form ? b.form.hp : b.def.hp;
    return Math.round(base * (1 + 0.5 * (b.level - 1)));
  },
  // Max HP of a structure at its current level / form (with the Crafter's result).
  hpFor(b, scene) {
    const bm = this.baseMaxHp(b);
    if (b.kind === 'block' && bm <= 1) return 1;   // v49: Mirror stays at 1 HP
    return Math.round(bm * this.hpMult(scene || b.scene, b.kind === 'block', b.kind === 'core', b.kind === 'lodge'));
  },
  // v40: when the HP multiplier changes (v64: the Crafter's result starts or stops), standing structures and
  // blocks gain or lose the difference in max HP and HP. A loss never takes the last HP; a wreck keeps its repair share.
  applyHpResearch(scene) {
    const s = scene && scene.state;
    if (!s || scene.isRaid) return;
    for (const b of s.structures) {
      if (b.dead) continue;
      this.applyCraftFlags(scene, b);   // v69
      const nm = this.hpFor(b, scene), delta = nm - b.maxHp;
      if (!delta) continue;
      if (b.wrecked) b.hp = b.maxHp > 0 ? b.hp * nm / b.maxHp : 0;
      else if (b.hp > 0) b.hp = Math.max(1, Math.min(nm, b.hp + delta));
      b.maxHp = nm;
    }
    this.bumpLayout(s);
    // v68: this is also where the Crafter's result starts or stops for Conduits (Moonwater) and shields (Opal).
    this.applyConduitResearch(scene);
    this.refreshShields(scene);
  },

  // ---- v40: shields from Stone blocks (v68: and the Crafter's Opal) -------------------
  // Every living Stone gives its `tile.shield` to each structure (not blocks/terrain) touching it edge to edge.
  // v77 "selfShield" (Metal Ore): the block itself has that much shield.
  // v68 "shieldShare": each of the player's standing structures also gets that share of its max HP.
  // Increases fill in the build phase at home; elsewhere only the gained amount is added; drops clip.
  refreshShields(scene, fill) {
    const s = scene && scene.state;
    if (!s || !s.grid) return;
    const sum = new Map();
    for (const st of s.structures) {
      if (st.dead || st.wrecked || st.kind !== 'block') continue;
      const own = st.def && st.def.tile && st.def.tile.selfShield;
      if (own > 0) sum.set(st, (sum.get(st) || 0) + own);
      const sh = st.def && st.def.tile && st.def.tile.shield;
      if (!(sh > 0)) continue;
      const seen = new Set();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = this.at(scene, st.c + dx, st.r + dy);
        if (!o || o.dead || o.kind === 'block' || o.kind === 'terrain' || seen.has(o)) continue;
        seen.add(o);
        sum.set(o, (sum.get(o) || 0) + sh);
      }
    }
    const share = !scene.isRaid && EL.Crafter ? EL.Crafter.value(scene, 'shieldShare', 0) : 0;
    const homeBuild = !scene.isRaid && s.phase === 'build';
    for (const b of s.structures) {
      if (b.dead) continue;
      const own = share > 0 && !b.wrecked && b.kind !== 'block' && b.kind !== 'terrain' ? Math.round(share * b.maxHp) : 0;
      const prev = b.maxShield || 0, now = (sum.get(b) || 0) + own;
      b.maxShield = now;
      if (fill || homeBuild) b.shield = now;
      else {
        b.shield = (b.shield || 0) + Math.max(0, now - prev);
        if (b.shield > now) b.shield = now;
      }
    }
  },
  refillShields(scene) { this.refreshShields(scene, true); },

  // Takes shield first, returns what is left for HP.
  absorbShield(scene, b, amount) {
    if (!(b.shield > 0)) return amount;
    if (b.shield >= amount) { b.shield -= amount; return 0; }
    const left = amount - b.shield;
    b.shield = 0;
    return left;
  },

  // ---- v77: "mend" blocks (Limestone) --------------------------------------------
  // Each living, not wrecked block with `tile.mend` gives that HP/s to the living, not wrecked structures and blocks
  // touching it edge to edge (home and raid, both phases). Only the best one counts.
  // Who touches whom only changes with the layout, so it is cached by layoutVersion.
  mendLinks(scene) {
    const s = scene.state, v = s.layoutVersion || 0;
    if (s._mend && s._mendV === v) return s._mend;
    const links = new Map();   // target -> [mending blocks touching it]
    for (const m of s.structures) {
      if (m.dead || m.kind !== 'block' || !(m.def && m.def.tile && m.def.tile.mend > 0)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = this.at(scene, m.c + dx, m.r + dy);
        if (!o || o.dead || o.kind === 'terrain') continue;
        const list = links.get(o);
        if (!list) links.set(o, [m]);
        else if (list.indexOf(m) < 0) list.push(m);
      }
    }
    s._mend = links;
    s._mendV = v;
    return links;
  },
  mendTick(scene, dt) {
    for (const [b, from] of this.mendLinks(scene)) {
      if (b.dead || b.wrecked || !(b.hp > 0) || b.hp >= b.maxHp) continue;
      let rate = 0;
      for (const m of from) if (!m.dead && !m.wrecked && m.hp > 0) rate = Math.max(rate, m.def.tile.mend);
      if (rate > 0) b.hp = Math.min(b.maxHp, b.hp + rate * dt / 1000);
    }
  },

  // Returns the new structure, or a short string saying why it could not be built.
  place(scene, type, c, r, free) {
    const s = scene.state, d = this.def(type);
    if (!d) return 'Unknown structure';
    // v63: each kind of base has its own structures.
    if (d.portalOnly && !scene.isPortal) return 'Only in a secondary base';
    if (!free && scene.isPortal && EL.PORTAL_BASE.structures.indexOf(type) < 0) return 'Only in your main base';
    if (!free && !this.isUnlocked(scene, type)) return 'Unlocks after wave ' + d.unlock;
    if (!free && d.kind === 'tower' && this.towerCount(scene) >= this.towerLimit(scene)) return 'Tower limit reached';
    if (!free && d.kind !== 'tower') {
      const lim = this.limit(scene, type);
      if (lim === 0) return 'Needs a level ' + this.minCoreLevel(type) + ' Core';
      if (lim !== undefined && this.count(scene, type) >= lim) return (this.displayName(scene, type) || type) + ' limit reached (' + lim + ')';
    }
    // v65: the Crafter needs a Core type with recipes (EL.CRAFTS).
    if (!free && d.kind === 'crafter' && !(EL.Crafter && EL.Crafter.craft(scene))) return 'Your Core has nothing to craft';
    if (!this.canPlace(scene, type, c, r)) return 'Tile is taken';
    const cost = d.kind === 'core' ? 0 : (d.matter || 0);
    if (!free && s.matter < cost) return 'Not enough matter';
    if (!free) s.matter -= cost;

    const n = d.size || 1, T = EL.TILE;
    const x = EL.GRID_X + (c + n / 2) * T, y = EL.GRID_Y + (r + n / 2) * T;
    const hp = Math.round((d.kind === 'core' ? d.levels[0].hp : d.hp) * this.hpMult(scene, false, d.kind === 'core', d.kind === 'lodge'));
    const b = {
      type, def: d, category: 'structure', kind: d.kind,
      c, r, size: n, x, y, hp, maxHp: hp, level: 1, cd: 0,
      element: null, form: null, shield: 0, maxShield: 0,
      spentMatter: free ? 0 : cost, spentPower: 0, dead: false, flashT: 0
    };
    Object.defineProperty(b, 'scene', { value: scene, enumerable: false, writable: true, configurable: true });
    this.applyCraftFlags(scene, b);   // v69
    b.sprite = scene.add.image(x, y - (n === 1 ? 4 : 6), this.textureFor(scene, type)).setDepth(y);
    for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) s.grid[r + dr][c + dc] = b;
    s.structures.push(b);
    this.bumpLayout(s);
    if (d.kind === 'core') this.refreshCore(scene, b);
    this.refreshShields(scene);

    b.sprite.setScale(0.5);
    scene.tweens.add({ targets: b.sprite, scale: 1, duration: 220, ease: 'Back.Out' });
    if (d.kind === 'conduit' && !free) this.grantPower(scene, b, 1);
    return b;
  },

  grantPower(scene, b, level) {
    const m = this.conduitMult(scene), add = this.grantFor(b.def, level);
    if (!(add > 0)) return;
    b.baseGrant = this.baseGrantOf(b) + add;
    const g = Math.round(b.baseGrant * m) - (b.grantedPower || 0);
    b.grantMult = m;
    if (g <= 0) return;
    this.gainPower(scene, g);
    b.grantedPower = (b.grantedPower || 0) + g;
    EL.Combat.floatText(scene, b.x, b.y - 20, '+' + g + ' Power', '#2fe0d0');
  },

  // v17: the Core sprite shows its type and level (art-director's EL.makeCoreTexture).
  // v73: the Portal Core keeps its own art; with an element it shows that too (EL.makePortalCoreTexture).
  refreshCore(scene, b) {
    if (!b || b.kind !== 'core' || !b.sprite) return;
    if (b.def && b.def.portalOnly && !b.element) return;   // its plain art is set at placing
    const key = this.coreTexture(scene, b, b.element, b.level);
    if (key) b.sprite.setTexture(key);
  },

  // v79: texture key of `core` as it looks with `element` at `level` (the Core screen asks for the next one too).
  // Null when it cannot be drawn.
  coreTexture(scene, core, element, level) {
    if (!core) return null;
    try {
      if (core.def && core.def.portalOnly) {
        const base = this.textureFor(core.scene || scene, core.type);   // the Portal kind's art is the secondary base's
        if (!element || typeof EL.makePortalCoreTexture !== 'function') return base || null;
        return EL.makePortalCoreTexture(scene, base, element) || null;
      }
      if (!EL.makeCoreTexture) return null;
      return EL.makeCoreTexture(scene, element || null, level) || null;
    } catch (e) { return null; }   // the caller keeps its old texture
  },

  // v61: true for a level 4 Core whose type has no level 5 compound.
  coreAtTop(b) {
    return !!b && !b.dead && b.level === 4 && !!EL.Elements && !!EL.Elements.coreChoices && !EL.Elements.coreChoices(b).length;
  },

  upgradeInfo(scene, b) {
    if (!b || b.dead) return { max: true };
    if (scene && scene.isRaid) return { blocked: 'Not while raiding' };
    if (b.wrecked) return { blocked: 'Repair it first' };
    if (b.kind === 'block') return { blocked: 'Elements cannot be upgraded' };
    const sc = scene || b.scene || null;
    // v63: in a secondary base nothing goes above its maxLevel, and no main-base Core would change that.
    const pl = this.portalLevel(sc);
    if (pl && b.kind !== 'tower' && b.level >= pl.maxLevel) return { max: true };
    if (!pl && b.kind !== 'core' && b.kind !== 'tower' && b.def.maxLevelByCore) {
      const by = b.def.maxLevelByCore;
      const cl = sc && sc.state ? this.coreLevel(sc) : 1;
      const cap = Math.min(EL.MAX_LEVEL, by[Math.min(cl, by.length) - 1] || EL.MAX_LEVEL);
      if (b.level >= cap) {
        // v61: a level 4 Core with no level 5 choice never gets further, so don't ask for level 5.
        const top = sc && sc.state && this.coreAtTop(sc.state.core) ? 4 : this.coreMaxLevel();
        for (let i = cl; i < Math.min(by.length, top); i++) if (by[i] > b.level) return { blocked: 'Needs a level ' + (i + 1) + ' Core' };
        return { max: true };
      }
    }
    // v83: a level 2 Crafter only takes a third element; a Core without such recipes (Gas's) gains nothing from it. v87: nor does a locked result without one (Opal).
    if (b.kind === 'crafter' && EL.Crafter && !EL.Crafter.recipes(sc).some(r => r.plus)) return { blocked: 'No level 2 recipes for this Core yet' };
    if (b.kind === 'crafter' && EL.Crafter && EL.Crafter.isLocked(sc)) {
      const f = EL.Crafter.first(sc);
      if (f && !(f.plus && f.plus.length)) return { blocked: 'No level 2 recipe for ' + f.name + ' yet' };
    }
    if (b.level >= this.maxLevel(b) || (b.kind === 'core' && this.coreAtTop(b))) return { max: true };
    if (b.kind === 'core') {
      if (b.level === 1) return { element: true, matter: b.def.levels[1].matter };
      // v17: level 2 -> 3 is a type choice too (a compound dropped on the Core), paid in Matter only.
      // v34: level 3 -> 4 is the same kind of choice (a third element), paid in Matter only (v56: 4 -> 5 too).
      if (b.level === 2 || b.level === 3 || b.level === 4) {
        const choices = EL.Elements && EL.Elements.coreChoices ? EL.Elements.coreChoices(b) : [];
        const upgrades = EL.Elements && EL.Elements.coreUpgrades ? EL.Elements.coreUpgrades(b) : [];
        return { element: true, matter: b.def.levels[b.level].matter, choices, upgrades };
      }
      return { matter: b.def.levels[b.level].matter };
    }
    if (b.kind === 'tower') return { blocked: 'Towers grow through elements, not levels' };
    return { matter: b.def.upgradeMatter[b.level - 1] };
  },
  canUpgrade(b, scene) {
    const i = this.upgradeInfo(scene || null, b);
    return i.matter !== undefined && !i.element;
  },

  upgrade(scene, b) {
    if (scene.isRaid) return 'Not while raiding';
    const s = scene.state;
    const info = this.upgradeInfo(scene, b);
    if (info.max) return scene.isPortal ? 'Top level for now' : 'Already at max level';
    if (info.element) return 'Select the Core and press Upgrade [U]';
    if (info.blocked) return info.blocked;
    if (s.matter < info.matter) return 'Not enough matter';
    s.matter -= info.matter;
    b.spentMatter += info.matter;
    b.level += 1;
    b.maxHp = this.hpFor(b);
    b.hp = b.maxHp;
    this.bumpLayout(s);
    this.refreshCore(scene, b);
    scene.tweens.add({ targets: b.sprite, scale: 1 + 0.08 * (b.level - 1), duration: 200, ease: 'Back.Out' });
    EL.Combat.burst(scene, b.x, b.y, 0xffd34d, 10);
    if (b.kind === 'conduit') this.grantPower(scene, b, b.level);
    this.refreshShields(scene);   // v68: Opal follows max HP
    return true;
  },

  sellValue(b) {
    if (b.kind === 'block' || b.kind === 'terrain') return { matter: 0, power: Math.floor(b.spentPower || 0) };   // v14: 100% EP refund
    return {
      matter: Math.floor((b.spentMatter || 0) * EL.SELL_REFUND),
      // v28: towers refund 100% of their Power; other structures keep SELL_REFUND
      power: Math.floor((b.spentPower || 0) * (b.kind === 'tower' ? 1 : EL.SELL_REFUND))
    };
  },

  // What selling `b` really does, for the HUD: { matter (after the cap), power (net change incl. the Conduit
  // grant take-back (v68: also Moonwater's, when selling the Crafter) and debt), capped (the Matter refund was cut by the cap), takeBack, debt (new debt) }.
  sellPreview(scene, b) {
    const v = this.sellValue(b), s = scene.state;
    const cap = this.matterCap(scene, b);
    const matter = Math.max(0, Math.min(cap, s.matter + v.matter) - s.matter);
    let g = b.grantedPower || 0;
    if (b.kind === 'crafter' && b.craft && b.craft.locked && !scene.isRaid) {
      const m = this.conduitMult(scene, true);
      for (const o of s.structures) {
        if (!o.dead && o.kind === 'conduit' && o.grantedPower > 0) g += Math.max(0, o.grantedPower - Math.round(this.baseGrantOf(o) * m));
      }
    }
    const take = g > 0 && !scene.isRaid ? Math.min(Math.max(0, s.power), g) : 0;
    const debt = (s.powerDebt || 0) + (g > 0 && !scene.isRaid ? g - take : 0);
    const power = -take + v.power - Math.min(debt, v.power);
    return { matter, power, capped: matter < v.matter, takeBack: take, debt: debt - (s.powerDebt || 0) };
  },

  sell(scene, b) {
    if (scene.isRaid) return 'Not while raiding';
    if (!b || b.kind === 'core') return 'The Core cannot be sold';
    if (b.kind === 'terrain' || b.kind === 'block') return EL.Elements.removeTile(scene, b);
    const v = this.sellValue(b);
    const pv = this.sellPreview(scene, b);
    const cap = this.matterCap(scene, b);   // the cap once b is gone
    this.remove(scene, b);   // takes back a Conduit's grant (rest becomes debt)
    this.gainMatter(scene, v.matter, cap);
    this.gainPower(scene, v.power);
    const txt = (pv.matter ? '+' + pv.matter + ' EM ' : '') + (v.power ? '+' + v.power + ' EP ' : '') + (pv.takeBack ? '-' + pv.takeBack + ' EP' : '');
    if (txt) EL.Combat.floatText(scene, b.x, b.y - 20, txt.trim(), '#7dffb0');
    return true;
  },
  // v31: a structure that stands and works (not removed, not wrecked).
  isUp(b) { return !!b && !b.dead && !b.wrecked; },

  damage(scene, b, amount) {
    if (b.dead || b.wrecked) return;
    b.flashT = 90;
    b.calmT = 0;   // v88: ms since the last hit (Nacre)
    amount = this.absorbShield(scene, b, amount);
    if (!(amount > 0)) return;
    b.hp -= amount;
    if (b.hp <= 0) {
      if (!scene.isRaid) this.wreck(scene, b); else this.destroy(scene, b);
      this.fallBurst(scene, b);   // after the wreck, so the push can cross it; a wreck takes no more damage
    }
  },

  // v66 Slag: a block of the player's brought to 0 HP burns the raiders around it.
  // v78 Burning Ash ("ash"): the same for every structure too, and the raiders are then pushed away. Never in a raid.
  fallBurst(scene, b) {
    if (scene.isRaid || !EL.Crafter) return;
    const ash = EL.Crafter.value(scene, 'ash', null);
    const fall = ash || (b.kind === 'block' ? EL.Crafter.value(scene, 'slag', null) : null);
    if (!fall) return;
    const M = EL.Minions;
    if (M && M.burnArea) M.burnArea(scene, b.x, b.y, fall.radius, fall.dps, fall.time);
    if (ash && M && M.pushAway) M.pushAway(scene, b.x, b.y, ash.radius, ash.push);   // burn first: the push moves them
    if (!scene.textures) return;
    const key = ash && scene.textures.exists('fx_ash') ? 'fx_ash' : 'fx_slag';
    if (!scene.textures.exists(key)) return;
    const fx = scene.add.image(b.x, b.y, key).setDepth(b.y + 1900).setAlpha(0.9);
    if (fx.width > 0) fx.setScale(fall.radius * 2 / fx.width);
    // A scene that shuts down takes the image and the tween with it.
    scene.tweens.add({ targets: fx, alpha: 0, duration: 600, onComplete: () => fx.destroy() });
  },

  // v31: at home a building drops to 0 HP and stays as a grey wreck that repairs between waves.
  wreck(scene, b) {
    this.volatilePush(scene, b);
    b.hp = 0;
    b.wrecked = true;
    b.flashT = 0;
    EL.Combat.burst(scene, b.x, b.y, b.element && EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[b.element] !== undefined ? EL.ELEMENT_COLORS[b.element] : 0x9a948a, 12);
    scene.cameras.main.shake(120, 0.004);
    if (b.sprite) { b.sprite.setTint(0x555555); b.sprite.setAlpha(0.6); }
    this.refreshShields(scene);   // a wrecked Stone stops shielding
  },

  destroy(scene, b) {
    this.volatilePush(scene, b);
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
    const crafting = b.kind === 'crafter' && !!(b.craft && b.craft.locked);   // v64: its result stops with it
    b.dead = true;
    for (let dr = 0; dr < b.size; dr++) for (let dc = 0; dc < b.size; dc++) {
      if (s.grid[b.r + dr][b.c + dc] === b) s.grid[b.r + dr][b.c + dc] = null;
    }
    const i = s.structures.indexOf(b);
    if (i >= 0) s.structures.splice(i, 1);
    this.bumpLayout(s);
    b.sprite.destroy();
    if (s.selected === b) s.selected = null;
    this.refreshShields(scene);
    // Losing a Cistern shrinks the cap, but Matter you already have is never deleted (v16).
    if (b.kind === 'conduit') this.takeBackGrant(scene, b);
    if (crafting && EL.Crafter) EL.Crafter.changed(scene);
  },

  update(scene, dt) {
    const s = scene.state;
    for (const b of s.structures) {
      if (b.flashT > 0) {
        b.flashT -= dt;
        if (b.wrecked) b.sprite.setTint(0x555555);
        else if (b.flashT > 0) b.sprite.setTint(0xff9a9a); else b.sprite.clearTint();
      }
    }
    this.mendTick(scene, dt);   // v77: raid bases too
    if (scene.isRaid) return;   // raids: no regen, trickle or home economy
    // v40: shields refill when the build phase starts (the phase flips in waves.js; detected here).
    if (s._shieldPhase !== s.phase) {
      const wasWave = s._shieldPhase !== undefined;
      s._shieldPhase = s.phase;
      if (s.phase === 'build' && wasWave) this.refillShields(scene);
    }
    // v68: infusing changes max HP (elements.js), which Opal's shield follows; every such change bumps the layout.
    if (s._shieldV !== s.layoutVersion) {
      s._shieldV = s.layoutVersion;
      this.refreshShields(scene);
    }
    s._wreckN = s._wreckN || 0;
    let wn = 0;
    for (const b of s.structures) if (b.wrecked) wn++;
    if (wn < s._wreckN) this.refreshShields(scene);   // something was repaired (a Stone may shield again)
    s._wreckN = wn;
    // v67: the Crafter's "buildingRegen" (Travertine): living, non-wrecked structures (not the Core, not blocks) regain
    // that share of their max HP per second, also during waves.
    const br = EL.Crafter ? EL.Crafter.value(scene, 'buildingRegen', 0) : 0;
    if (br > 0) {
      for (const b of s.structures) {
        if (b.dead || b.wrecked || b.kind === 'core' || b.kind === 'terrain' || b.kind === 'block' || !(b.hp > 0) || b.hp >= b.maxHp) continue;
        b.hp = Math.min(b.maxHp, b.hp + br * b.maxHp * dt / 1000);
      }
    }
    // v88: Nacre: a shield grows back on structures (Core included, not blocks) that were not hit for a while.
    const sr = EL.Crafter ? EL.Crafter.value(scene, 'shieldRegen', null) : null;
    if (sr) {
      for (const b of s.structures) {
        if (b.dead || b.wrecked || b.kind === 'terrain' || b.kind === 'block') continue;
        b.calmT = (b.calmT || 0) + dt;
        if (b.calmT < sr.delay || !((b.shield || 0) < b.maxShield)) continue;
        b.shield = Math.min(b.maxShield, (b.shield || 0) + sr.rate * b.maxHp * dt / 1000);
      }
    }
    // v85: Marble also mends the Core.
    const cr = EL.Crafter ? EL.Crafter.value(scene, 'coreRegen', 0) : 0, co = s.core;
    if (cr > 0 && co && !co.dead && !co.wrecked && co.hp > 0 && co.hp < co.maxHp) co.hp = Math.min(co.maxHp, co.hp + cr * co.maxHp * dt / 1000);
    // Elemental Generators: Matter trickle in the build phase only (v28), capped like the Core trickle.
    if (s.phase === 'build') {
      let gen = 0;
      for (const b of s.structures) {
        if (!this.isUp(b) || b.kind !== 'generator') continue;
        gen += this.generatorRate(scene, b);
      }
      if (gen > 0) {
        this.gainMatter(scene, gen * dt / 1000);
      }
    }
    if (s.phase === 'build') {
      // Matter trickles in between waves, up to the Core's cap (fractional is fine).
      this.gainMatter(scene, this.matterRate(scene) * dt / 1000);
      // Every living structure (not element tiles) repairs itself between waves.
      const frac = typeof EL.STRUCTURE_REGEN === 'number' ? EL.STRUCTURE_REGEN : 0.05;
      for (const b of s.structures) {
        if (b.dead || b.kind === 'terrain' || (!b.wrecked && b.hp >= b.maxHp)) continue;
        if (b.wrecked) {
          const wf = typeof EL.WRECK_REGEN === 'number' ? EL.WRECK_REGEN : 0.1;
          b.hp = Math.min(b.maxHp, b.hp + wf * b.maxHp * dt / 1000);
          if (b.hp >= b.maxHp) { b.wrecked = false; b._pushed = false; b.sprite.clearTint(); b.sprite.setAlpha(1); }
          continue;
        }
        let rate = frac * b.maxHp;
        if (b.kind === 'core') rate = Math.max(rate, typeof EL.CORE_REGEN === 'number' ? EL.CORE_REGEN : 40);
        b.hp = Math.min(b.maxHp, b.hp + rate * dt / 1000);
      }
    }
  }
};
