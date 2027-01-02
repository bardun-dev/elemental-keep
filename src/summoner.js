// summoner.js — OWNER: enemy-engineer
// The Summoner's Lodge army: home defence allies (auto-summoned during waves) and raid deploys.
window.EL = window.EL || {};

EL.Summoner = {
  cfg() { return EL.SUMMON || { armySlots: 4, defaultArmy: ['slime', 'slime', 'imp'], cost: {}, attackEnergy: [100], defenceEnergy: [20], interval: 2500, deployInterval: 600, allyHpMult: 1, allyDamageMult: 1 }; },

  init(scene) {
    const s = scene.state, c = this.cfg();
    this.cleanArmy(scene);
    if (!Array.isArray(s.allies)) s.allies = [];
    if (!s.summoner) s.summoner = { energy: 0, timer: 0, idx: 0 };
    return s;
  },

  // Living element tiles of a state (terrain tiles and blocks) with their defs' tile numbers.
  _livingTiles(state) {
    const out = [];
    const add = o => {
      if (!EL.Minions.up(o)) return;
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[o.type];
      if (d && d.tile) out.push({ o, td: d.tile });
    };
    for (const t of (state && state.tiles) || []) add(t);
    for (const b of (state && state.structures) || []) if (b.kind === 'block') add(b);
    return out;
  },

  // v70 Latifund: strongest energyBoost of another living tile within its energyBoostRadius (Chebyshev cells) of o.
  _boost(list, o) {
    let best = 0;
    for (const { o: l, td } of list) {
      if (l === o || !(td.energyBoost > best)) continue;
      if (Math.max(Math.abs(l.c - o.c), Math.abs(l.r - o.r)) <= (td.energyBoostRadius || 0)) best = td.energyBoost;
    }
    return best;
  },

  // Energy one tile (or block) really gives, Latifund boost included, before the base-wide caps. 0 if wrecked.
  tileEnergyOf(state, tile) {
    if (!EL.Minions.up(tile)) return 0;
    const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[tile.type], e = (d && d.tile && d.tile.energy) || 0;
    return e > 0 ? e * (1 + this._boost(this._livingTiles(state), tile)) : 0;
  },

  // Summoner energy from the player's tiles: their own energy capped by tileEnergyCap, plus the Latifunds'
  // extra, capped by energyBoostCap.
  tileEnergy(state) {
    const list = this._livingTiles(state), sm = EL.SUMMON || {};
    let sum = 0, extra = 0;
    for (const { o, td } of list) {
      if (!(td.energy > 0)) continue;
      sum += td.energy;
      extra += td.energy * this._boost(list, o);
    }
    return Math.min(sum, sm.tileEnergyCap || 30) + Math.min(extra, sm.energyBoostCap || 0);
  },

  // '' when the raid base is unlocked, else the reason. Ids not in EL.RAID_BASES (imported bases) are never locked.
  raidLockReason(state, id) {
    const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
    const bases = EL.RAID_BASES || [];
    const base = bases.find(b => b && b.id === id);
    if (!base || id == null) return '';
    const c = state && state.core;
    const lv = c && !c.dead ? (c.level || 1) : 1;
    if (has(base, 'core') && lv < (base.core || 0)) return 'Needs Core level ' + base.core;
    const needs = has(base, 'needs') ? base.needs : null;
    const list = Array.isArray(needs) ? needs : (needs ? [needs] : []);
    const won = (state && state.raidsWon) || {};
    for (const n of list) {
      if (!has(won, n) || !won[n]) {
        const nb = bases.find(b => b && b.id === n);
        return 'Win ' + (nb && nb.name ? nb.name : n) + ' first';
      }
    }
    return '';
  },
  raidUnlocked(state, id) { return this.raidLockReason(state, id) === ''; },

  armyCost(type) {
    const d = EL.MINIONS && EL.MINIONS[type];
    if (!d || d.boss) return Infinity;
    let v = d.summonCost;
    if (v == null) v = (this.cfg().cost || {})[type];
    return typeof v === 'number' && isFinite(v) ? v : Infinity;
  },

  // true | reason. Base minions always; a compound's minion only with a level 3 Core of that compound.
  elName(el) {
    const def = (EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[el]) || (EL.ELEMENTS && EL.ELEMENTS[el]);
    return (def && def.name) || String(el).charAt(0).toUpperCase() + String(el).slice(1);
  },

  // Elements a Core of this level/element lets the Lodge use.
  // Level 3: the type and its ingredients. Level 4+: the whole line plus every ingredient in it.
  // v100: with a `core`, only the elements in its own line count (a Flame > Gas Core has Flicker, not Steam Phantom;
  // a Will-o'-the-wisp Core has the Fire Ghost only if it was Shimmerpool).
  // v74: of the base elements only the one the Core started with (`core` supplies its line; without it every base stays).
  lineage(level, el, core) {
    const all = this.lineageAll(level, el, core);
    const line = core && EL.Elements && EL.Elements.coreLine ? EL.Elements.coreLine(core) : null;
    if (!line || !line.length) return all;
    return all.filter(t => line.indexOf(t) >= 0);
  },
  lineageAll(level, el, core) {
    if (!el) return [];
    level = level || 1;
    if (level < 3) return level >= 2 ? [el] : [];
    const defs = EL.ELEMENT_DEFS || {};
    if (level === 3) {
      const def = defs[el];
      return [el].concat((def && Array.isArray(def.recipe)) ? def.recipe : []);
    }
    const out = [];
    const walk = t => {
      if (!t || out.indexOf(t) >= 0) return;
      out.push(t);
      const d = defs[t];
      if (d && Array.isArray(d.recipe)) d.recipe.forEach(walk);
    };
    walk(el);
    if (core && EL.Elements && EL.Elements.coreLine) {
      try { (EL.Elements.coreLine(core) || []).forEach(walk); } catch (e) { /* fall back to recipes */ }
    }
    return out;
  },

  // true | reason. Usable only if the minion's element is in the home Core's lineage.
  canUse(scene, type) {
    const d = EL.MINIONS && EL.MINIONS[type];
    if (!d) return 'Unknown minion';
    const el = d.element;
    if (!el) return true;
    const home = scene && scene.isRaid && scene.home && scene.home.state ? scene.home : scene;
    // v74: the Portal Core's element adds its base minion in both bases (so pass a scene, not a bare state).
    const E = EL.Elements, pe = home && E && E.portalElement ? E.portalElement(home) : null;
    if (pe && pe === el) return true;
    const st = (home && home.state) || {};
    const core = st.core;
    const c = (core && !core.dead && core) || (st.structures || []).find(b => b.kind === 'core' && !b.dead);
    if (!c) return 'Needs a Core with an element';
    if (!c.element) return 'Needs a Core with an element';
    if (this.lineage(c.level || 1, c.element, c).indexOf(el) >= 0) return true;
    const l3 = Array.isArray(EL.CORE_TYPES_L3) ? EL.CORE_TYPES_L3 : [];
    const l4 = Array.isArray(EL.CORE_TYPES_L4) ? EL.CORE_TYPES_L4 : [];
    const l5 = Array.isArray(EL.CORE_TYPES_L5) ? EL.CORE_TYPES_L5 : [];
    const isBase = ['water', 'air', 'earth', 'fire', 'aether'].indexOf(el) >= 0;
    if (isBase) {   // v74
      const open = !pe && home && !home.isPortal && EL.Crafter && EL.Crafter.kind(home) && E.portalChoices(home).indexOf(el) >= 0;
      return 'Needs a Core that started as ' + this.elName(el) + (open ? ', or ' + this.elName(el) + ' in your Portal Base' : '');
    }
    const names = [];
    for (const t of l3) if (this.lineage(3, t).indexOf(el) >= 0 && t !== el) names.push(this.elName(t));
    if (l3.indexOf(el) >= 0) names.push(this.elName(el));
    const join = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1] : a[0];
    if (!names.length) {
      // only a level 4 (or else level 5) Core opens it
      for (const [lv, types] of [[4, l4], [5, l5]]) {
        const n = types.filter(t => this.lineage(lv, t).indexOf(el) >= 0).map(t => this.elName(t));
        if (n.length && c.level > lv) return 'Needs a Core that was ' + join(n.slice(0, 4)) + ' at level ' + lv;   // v100
        if (n.length) return 'Needs a level ' + lv + ' ' + join(n.slice(0, 4)) + ' Core';
      }
      return 'Needs a Core with an element';
    }
    const list = join(names);
    if (c.level > 3) return 'Needs a Core that was ' + list + ' at level 3';   // v100
    return 'Needs a level 3 ' + list + ' Core';
  },

  // Drop army types with no minion def or that canUse refuses; fall back to the default army if empty.
  // Accepts a scene or a state. Returns the cleaned army (state.army).
  cleanArmy(sceneOrState) {
    const scene = sceneOrState && sceneOrState.state ? sceneOrState : { state: sceneOrState || {} };
    const s = scene.state, c = this.cfg(), max = c.armySlots || 4;
    const ok = t => EL.MINIONS && EL.MINIONS[t] && this.armyCost(t) < Infinity && this.canUse(scene, t) === true;
    let a = Array.isArray(s.army) ? s.army.filter(ok) : [];
    if (!a.length) a = (c.defaultArmy || []).filter(ok);
    if (!a.length && EL.MINIONS) {
      let best = null, bc = Infinity;
      for (const t of Object.keys(EL.MINIONS)) { const v = this.armyCost(t); if (v < bc && ok(t)) { bc = v; best = t; } }
      if (best) a = [best, best, best];
    }
    s.army = a.slice(0, max);
    return s.army;
  },

  setArmy(scene, list) {
    const s = this.init(scene), c = this.cfg();
    s.army = (list || []).filter(t => EL.MINIONS[t] && this.armyCost(t) < Infinity && this.canUse(scene, t) === true).slice(0, c.armySlots || 4);
    s.summoner.idx = 0;
  },

  lodge(scene) {
    return scene.state.structures.find(b => b.kind === 'lodge' && EL.Minions.up(b)) || null;
  },

  // Living Lodges, best level first.
  lodges(state) {
    return ((state && state.structures) || []).filter(b => b.kind === 'lodge' && EL.Minions.up(b))
      .sort((a, b) => (b.level || 1) - (a.level || 1));
  },

  // v46: ms from the start of a defence wave to each Lodge's first summon (Gateways keep 600).
  firstDelay() { const v = EL.SUMMON && EL.SUMMON.firstDelay; return v == null ? 2500 : v; },

  lvl(arr, l) { return (arr && arr[Math.min(l.level || 1, arr.length) - 1]) || 0; },

  // v61: energy of one Lodge at its level, before tiles and research multipliers; kind 'attack' | 'defence'.
  lodgeEnergy(state, lodge, kind) {
    if (!lodge) return 0;
    const c = this.cfg(), def = kind === 'defence';
    // v70 Homestead. Not rounded here (only float noise is trimmed): callers round the total once.
    const h = EL.Crafter ? EL.Crafter.value({ state }, 'homestead', null) : null;
    const e = this.lvl(def ? c.defenceEnergy : c.attackEnergy, lodge);
    return h && h.energy > 0 ? Math.round(e * h.energy * 1000) / 1000 : e;
  },

  // Energy for a raid: best Lodge + secondLodgeRaidShare (1 = full) of every further Lodge at its own level + tile energy.
  raidEnergy(state) {
    const c = this.cfg(), ls = this.lodges(state);
    if (!ls.length) return 0;
    let e = this.lodgeEnergy(state, ls[0], 'attack');
    for (let i = 1; i < ls.length; i++) e += (c.secondLodgeRaidShare || 0) * this.lodgeEnergy(state, ls[i], 'attack');
    return Math.round((e + this.tileEnergy(state)) * this.energyMult({ state, isRaid: false }));
  },

  // Multiplier on summoner energy, from the Crafter (Manna). Raids pass the home state wrapped in a scene-like object.
  energyMult(homeScene) {
    return EL.Crafter ? EL.Crafter.value(homeScene, 'energyMult', 1) : 1;
  },
  // v66: multipliers on the player's minions' health and speed, from the Crafter (Pumice, Runestone, Sauna, Tailwind).
  allyHpMult(homeScene) {
    return EL.Crafter ? EL.Crafter.value(homeScene, 'allyHpMult', 1) : 1;
  },
  allySpeedMult(homeScene) {
    return EL.Crafter ? EL.Crafter.value(homeScene, 'allySpeedMult', 1) : 1;
  },
  // Share of max HP per second: from the Crafter (Flour).
  allyRegen(homeScene) {
    return EL.Crafter ? EL.Crafter.value(homeScene, 'allyRegen', 0) : 0;
  },

  // v64 Malt. state.malt = the clock of this wave / raid, started by the first summon; it keeps the effect numbers
  // and runs on game time (maltTick). Called for every minion the player summons, after its Crafter multipliers.
  maltSummon(scene, m) {
    const s = scene.state;
    if (!s.malt) {
      const fx = EL.Crafter && EL.Crafter.value(scene, 'malt', null);
      if (!fx) return;
      s.malt = { fx, t: 0, over: false };
    }
    if (s.malt.over) return;
    m.maltBase = m.speed;                        // restored as is when the boost ends
    m.speed = m.speed * (s.malt.fx.speed || 1);
    m.dmgMul = s.malt.fx.damage || 1;
    if (scene.textures.exists('fx_malt')) {
      const p = m.maltFx = scene.add.image(m.x, m.y - m.size - 6, 'fx_malt').setDepth(m.y + 3200);
      scene.tweens.add({ targets: p, alpha: 0, duration: 900, onComplete: () => { p.destroy(); if (m.maltFx === p) m.maltFx = null; } });
    }
  },

  // `list` = the player's minions here: home allies or raid minions. At the end of the boost each one that had it
  // loses it and gets blindness (EL.Minions.blind rules) and a normal poison.
  maltTick(scene, list, dt) {
    const k = scene.state.malt;
    if (!k || k.over) return;
    k.t += dt;
    if (k.t < (k.fx.time || 0)) return;
    k.over = true;
    for (const m of list) {
      if (m.dead || m.maltBase == null) continue;
      m.speed = m.maltBase;
      m.maltBase = null; m.dmgMul = 0;
      if (m.lazT > 0) {   // v94: Lazarus keeps its own boost on top of the plain numbers
        m.lazSpeed = m.speed; m.lazDmg = 0;
        m.speed *= m.lazFx.speed; m.dmgMul = m.lazFx.damage;
      }
      EL.Minions.blind(scene, m, k.fx.after);
      EL.Minions.poison(scene, m, (k.fx.poison || 0) * m.maxHp, k.fx.after, 0);
    }
  },

  startDefence(scene) {
    if (scene.isRaid) return;
    const s = this.init(scene);
    this.cleanArmy(scene);
    this.clearAllies(scene);
    this.startGateways(scene);
    const ls = this.lodges(s), te = this.tileEnergy(s), em = this.energyMult(scene), fd = this.firstDelay();
    ls.forEach((l, i) => { l.sumEnergy = Math.round((this.lodgeEnergy(s, l, 'defence') + (i === 0 ? te : 0)) * em); l.sumTimer = fd; l.sumIdx = 0; });
    for (const b of s.structures) if (b.kind === 'lodge' && !EL.Minions.up(b)) b.sumEnergy = 0;
    s.summoner.energy = ls.reduce((a, l) => a + l.sumEnergy, 0);
    s.summoner.timer = fd;
    s.summoner.idx = 0;
  },

  clearAllies(scene) {
    const s = scene.state;
    for (const a of (s.allies || [])) this.cleanup(a);
    s.allies = [];
    s.malt = null;
  },

  cleanup(a) {
    a.dead = true;
    if (a.sprite) a.sprite.destroy();
    if (a.shadow) a.shadow.destroy();
    if (a.marker) a.marker.destroy();
    if (a.blindFx) a.blindFx.destroy();
    if (a.maltFx) a.maltFx.destroy();
    a.sprite = a.shadow = a.marker = a.blindFx = a.maltFx = null;
  },

  // Summon the next affordable army type next to the Lodge.
  summonOne(scene, l) {
    const s = scene.state;
    if (!l || !s.army.length) { if (l) l.sumEnergy = 0; return; }
    const idx = l.sumIdx || 0;
    let type = null;
    for (let k = 0; k < s.army.length; k++) {
      const t = s.army[(idx + k) % s.army.length];
      if (this.armyCost(t) <= l.sumEnergy && this.canUse(scene, t) === true) { type = t; l.sumIdx = (idx + k + 1) % s.army.length; break; }
    }
    if (!type) { l.sumEnergy = 0; return; }
    l.sumEnergy -= this.armyCost(type);
    const ang = Math.random() * Math.PI * 2, r = l.size * EL.TILE / 2 + 18;
    const x = Phaser.Math.Clamp(l.x + Math.cos(ang) * r, EL.GRID_X + 8, EL.GRID_X + EL.COLS * EL.TILE - 8);
    const y = Phaser.Math.Clamp(l.y + Math.sin(ang) * r, EL.GRID_Y + 8, EL.GRID_Y + EL.ROWS * EL.TILE - 8);
    this.spawnAllies(scene, type, x, y);
  },

  // Minions created by one summon (def.group, 1-5, default 1).
  groupOf(type) {
    const d = EL.MINIONS && EL.MINIONS[type];
    return Math.max(1, Math.min(5, Math.round((d && d.group) || 1)));
  },

  // Position of minion i of n in a cluster (~10 px spread) around x,y, kept inside the grid.
  clusterOffset(i, n, x, y) {
    let px = x, py = y;
    if (n > 1) {
      const a = Math.random() * Math.PI * 2 + i * (Math.PI * 2 / n), r = 4 + Math.random() * 6;
      px += Math.cos(a) * r; py += Math.sin(a) * r;
    }
    return {
      x: Math.max(EL.GRID_X + 4, Math.min(EL.GRID_X + EL.COLS * EL.TILE - 4, px)),
      y: Math.max(EL.GRID_Y + 4, Math.min(EL.GRID_Y + EL.ROWS * EL.TILE - 4, py))
    };
  },

  // Home-defence summon: `group` allies clustered around x,y. Returns the first.
  spawnAllies(scene, type, x, y) {
    const n = this.groupOf(type);
    let first = null;
    for (let i = 0; i < n; i++) {
      const o = this.clusterOffset(i, n, x, y);
      const a = this.spawnAlly(scene, type, o.x, o.y);
      if (!first) first = a;
    }
    return first;
  },

  // `small` (v77): a split's small one or a deathSpawn newcomer: no summon ring, and Malt comes from the parent instead.
  spawnAlly(scene, type, x, y, small) {
    const s = scene.state, raw = EL.MINIONS[type], c = this.cfg();
    if (!raw) return null;
    const d = Object.assign({ flying: false, steal: 0, target: 'any', size: 14, speed: 40, hp: 10, damage: 1, rate: 1000, element: 'water' }, raw);
    const hs = scene.isRaid && scene.home && scene.home.state ? { state: scene.home.state } : scene;
    const hpMult = (c.allyHpMult || 1) * this.allyHpMult(hs);
    const a = {
      type, def: d, element: d.element, ally: true, x, y,
      hp: d.hp * hpMult, maxHp: d.hp * hpMult,
      damage: d.damage * (c.allyDamageMult || 1),
      speed: d.speed * this.allySpeedMult(hs), size: d.size, flying: !!d.flying, evade: d.evade || 0, cd: 0, bob: Math.random() * 6, dead: false, flashT: 0
    };
    a.shadow = scene.add.image(x, y + d.size * 0.6, 'shadow').setScale(d.size / 14, 1).setDepth(y - 1);
    a.sprite = scene.add.image(x, y, scene.textures.exists('enemy_' + type) ? 'enemy_' + type : 'enemy_slime').setDepth(y).setTint(0xa8ffb0);
    if (d.ghost || type === 'illusion') a.sprite.setAlpha(0.6);
    if (scene.textures.exists('fx_ally')) a.marker = scene.add.image(x, y, 'fx_ally');
    if (!small && scene.textures.exists('fx_summon')) {
      const ring = scene.add.image(x, y, 'fx_summon').setDepth(y + 3000).setAlpha(0.9);
      scene.tweens.add({ targets: ring, alpha: 0, scale: 1.8, duration: 450, onComplete: () => ring.destroy() });
    }
    s.allies.push(a);
    if (!small) this.maltSummon(scene, a);
    return a;
  },

  // v43: true when the ally dodges an attack (def.dodge).
  dodged(scene, a) { return EL.Minions.dodgeRoll(scene, a); },

  damageAlly(scene, a, amount, quiet) {
    if (a.dead || a.safeT > 0 || EL.Minions.undying(a) || EL.Minions.newborn(a)) return;   // safeT: saved by the Elixir a moment ago
    const left = EL.Minions.guarded(scene, scene.state.allies, a, amount, quiet);   // v62: an ally guard may take it
    if (left !== amount && !(left > 0)) return;
    a.hp -= left;
    if (!quiet) a.flashT = 70;
    if (a.hp <= 0 && !EL.Minions.lastStand(scene, a)) this.killAlly(scene, a);
  },

  // An ally dies (its own hp ran out, directly or while guarding).
  killAlly(scene, a) {
    if (a.dead) return;
    if (EL.Combat && EL.Combat.burst) EL.Combat.burst(scene, a.x, a.y, 0x8dffa0, 6);
    this.cleanup(a);
    this.splitAlly(scene, a);
    this.deathSpawnAlly(scene, a);
  },

  // v103: the deathSpawn of a home ally (EL.Minions.deathSpawn does raiders and raid minions).
  deathSpawnAlly(scene, a) {
    const M = EL.Minions, n = M.deathSpawnCount(a);
    if (!n) return;
    for (const p of M.deathSpawnSpots(scene, a, n)) {
      const b = this.spawnAlly(scene, a.def.deathSpawn, p.x, p.y, true);
      if (!b) return;
      b.spawned = true;
      b.born = M._frame || 0;
      if (a.maltBase != null) this.maltSummon(scene, b);
    }
  },

  // v77: the small ones of a home ally (EL.Minions.split does raiders and raid minions).
  splitAlly(scene, a) {
    const M = EL.Minions, n = M.splitCount(a);
    if (!n) return;
    const st = M.splitStats(a);
    for (const p of M.splitSpots(scene, a, n)) {
      const b = this.spawnAlly(scene, a.type, p.x, p.y, true);
      if (!b) return;
      M.makeSmall(b, a, st);
      b.damage = a.damage * st.dmg;
    }
  },

  updateAllies(scene, dt) {
    const s = scene.state;
    for (const a of s.allies) {
      if (a.dead) continue;
      if (a.safeT > 0) a.safeT -= dt;   // v67: Elixir
      if (a.lazT > 0 && EL.Minions.lazTick(scene, a, dt)) continue;   // v94: Lazarus Pit
      // v64: poison and blindness after Malt (a blind ally wanders and attacks nothing)
      if (a.poisonT > 0 && EL.Minions.proof(scene, a)) { a.poisonT = 0; a.poisonDps = 0; a.poisonMiss = 0; }   // v85: Mud Bath
      if (a.poisonT > 0) {
        a.poisonT -= dt;
        this.damageAlly(scene, a, (a.poisonDps || 0) * dt / 1000, true);
        if (a.dead) continue;
        if (a.poisonT <= 0) { a.poisonT = 0; a.poisonDps = 0; a.poisonMiss = 0; }
      }
      if (a.missTxtT > 0) a.missTxtT -= dt;
      let blind = false;
      if (a.blindT > 0) {
        a.blindT -= dt;
        if (a.blindT <= 0) a.blindT = 0;
        else { blind = true; EL.Minions.blindWalk(scene, a, dt, 1, EL.BLIND || { turn: 500 }, true); }
        EL.Minions.blindIcon(scene, a);
      }
      let t = null, bd = Infinity;
      if (!blind) for (const m of s.minions) {
        if (m.dead || EL.Minions.isThrall(m)) continue;   // v83: thralls fight for the player
        const d = Math.hypot(m.x - a.x, m.y - a.y);
        if (d < bd) { bd = d; t = m; }
      }
      // v49: Fire Ghost trail: burns raiders near it (burn refreshed every 250 ms)
      if (a.def.trailBurn > 0 && !blind) {
        a.trailT = (a.trailT || 0) - dt;
        if (a.trailT <= 0) {
          a.trailT = 250;
          const rad = a.def.trailRadius || 26, bt = a.def.trailBurnTime || 2000, burn = a.def.trailBurn * (a.dmgMul || 1);
          for (const m of s.minions) {
            if (m.dead || Math.hypot(m.x - a.x, m.y - a.y) > rad + m.size * 0.5) continue;
            m.burnDps = m.burnT > 0 ? Math.max(m.burnDps || 0, burn) : burn;
            m.burnT = Math.max(m.burnT || 0, bt);
          }
          EL.Minions.trailPuff(scene, a);
        }
      }
      if (t) {
        const reach = (a.size + t.size) * 0.7 + 4;
        const range = a.def.shootRange || 0;   // v87: Skeleton
        if (range > 0 && bd <= range) {
          a.cd -= dt;
          if (a.cd <= 0) {
            a.cd = EL.Minions.attackGap(scene, a);
            if (!EL.Minions.attackMissed(scene, a)) this.shootAlly(scene, a, t);   // the projectile handles dodging
            EL.Minions.attackHeal(scene, a);   // v103
            EL.Minions.punch(scene, a);
          }
          if (Math.abs(t.x - a.x) > 2) a.sprite.setFlipX(t.x < a.x);
        } else if (!(range > 0) && bd <= reach) {
          a.cd -= dt;
          if (a.cd <= 0) {
            a.cd = EL.Minions.attackGap(scene, a);
            if (!EL.Minions.attackMissed(scene, a) && !EL.Minions.dodgeRoll(scene, t)) {   // v84: a poisoned ally can miss
              EL.Minions.damage(scene, t, EL.Minions.arcShare(scene, a, t, a.damage * (a.dmgMul || 1)));   // v90: Spark
              EL.Minions.venom(scene, a, t);
            }
            EL.Minions.attackHeal(scene, a);   // v103
            EL.Minions.punch(scene, a);
          }
        } else {
          const step = a.speed * dt / 1000;
          let nx = a.x + (t.x - a.x) / bd * step, ny = a.y + (t.y - a.y) / bd * step;
          // allies ignore structures and blocks completely: straight line to the raider
          if (Math.abs(t.x - a.x) > 2) a.sprite.setFlipX(t.x < a.x);
          a.x = nx; a.y = ny;
        }
      }
      a.bob += dt / 160;
      const lift = a.flying ? 18 + Math.sin(a.bob) * 3 : Math.abs(Math.sin(a.bob)) * 2;
      a.sprite.setPosition(a.x, a.y - lift).setDepth(a.y + (a.flying ? 2000 : 0));
      a.shadow.setPosition(a.x, a.y + a.size * 0.6).setDepth(a.y - 1);
      if (a.marker) a.marker.setPosition(a.x, a.y - lift - a.size - 8).setDepth(a.y + 3000);
      if (a.blindFx) a.blindFx.setPosition(a.x, a.y - lift - a.size - 20).setDepth(a.y + 3000);
      if (a.maltFx) a.maltFx.setPosition(a.x, a.y - lift - a.size - 6).setDepth(a.y + 3200);
      if (a.flashT > 0) { a.flashT -= dt; a.sprite.setTint(0xffffff); }
      else a.sprite.setTint(a.lazT > 0 ? 0xb28cff : a.safeT > 0 ? 0xffe04a : a.blindGrey ? 0x999999 : a.poisonT > 0 ? 0x86d444 : a.dmgMul ? 0xffd070 : 0xa8ffb0);
    }
    s.allies = s.allies.filter(a => !a.dead);
  },

  // v87 `shootRange`: an ordinary projectile from a home ally at raider t (flyers too).
  shootAlly(scene, a, t) {
    const d = a.def;
    EL.Combat.shoot(scene, {
      x: a.x, y: a.y - 16, target: t, tx: t.x, ty: t.y,
      element: a.element, damage: a.damage * (a.dmgMul || 1),
      texture: scene.textures.exists('proj_bone') ? 'proj_bone' : 'proj_arcane',
      speed: d.projSpeed || 400, lob: false, splash: 0, groundOnly: false, airBonus: 1,
      slow: 0, slowTime: 0, burn: 0, burnTime: 0, bleed: 0, bleedTime: 0, bleedStacks: 1, chain: 0, chainRange: 0,
      poison: d.poison || 0, poisonTime: d.poisonTime || 0, poisonMiss: d.poisonMiss || 0,
      push: 0, pushDir: 'away', sx: a.x, sy: a.y
    });
  },

  // Living Spiritual Gateways (tiles with summon > 0), in placement order, limited by SUMMON.gatewayMax.
  // summonOnly tiles are limited per tile type instead (onlyMax).
  _summonTiles(state, only) {
    const out = [], count = {};
    for (const t of (state && state.tiles) || []) {
      if (!EL.Minions.up(t)) continue;
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[t.type];
      if (!(d && d.tile && d.tile.summon > 0 && !!d.tile.summonOnly === only)) continue;
      if (only) {
        const lim = this.onlyMax(t.type);
        count[t.type] = (count[t.type] || 0) + 1;
        if (lim > 0 && count[t.type] > lim) continue;
      }
      out.push(t);
    }
    const max = !only && EL.SUMMON && EL.SUMMON.gatewayMax;
    return max > 0 ? out.slice(0, max) : out;
  },
  // v87: how many tiles of one summonOnly type work per base (0 = no limit).
  onlyMax(type) {
    const sm = EL.SUMMON || {}, own = sm.onlyMax && sm.onlyMax[type];
    return (own != null ? own : sm.illusionMax) || 0;
  },
  // Gateways: summoning tiles WITHOUT summonOnly (use the Lodge army).
  gateways(state) { return this._summonTiles(state, false); },
  // Illusion-style tiles: summonOnly set, capped per type (onlyMax).
  illusionTiles(state) { return this._summonTiles(state, true); },

  // Total Gateway energy left (for the info panel). Excludes illusion tiles.
  gatewayEnergy(state) {
    let sum = 0;
    for (const g of this.gateways(state)) sum += Math.max(0, g.summonEnergy || 0);
    return sum;
  },
  illusionEnergy(state) {
    let sum = 0;
    for (const g of this.illusionTiles(state)) sum += Math.max(0, g.summonEnergy || 0);
    return sum;
  },

  startGateways(scene) {
    const s = scene.state;
    for (const t of (s.tiles || [])) { t.summonEnergy = 0; t.summonTimer = 0; t.summonIdx = 0; }
    for (const g of this.gateways(s).concat(this.illusionTiles(s))) {
      g.summonEnergy = EL.ELEMENT_DEFS[g.type].tile.summon;
      g.summonTimer = 600;
      g.summonIdx = 0;
    }
  },

  updateGateways(scene, dt) {
    const s = scene.state, iv = this.cfg().interval || 2500;
    for (const g of this.gateways(s).concat(this.illusionTiles(s))) {
      const only = EL.ELEMENT_DEFS[g.type].tile.summonOnly;
      if (!(g.summonEnergy > 0) || (!only && !s.army.length)) continue;
      g.summonTimer -= dt;
      if (g.summonTimer > 0) continue;
      g.summonTimer = iv;
      let type = null;
      if (only) {
        if (EL.MINIONS[only] && this.armyCost(only) <= g.summonEnergy) type = only;
      } else for (let k = 0; k < s.army.length; k++) {
        const t = s.army[((g.summonIdx || 0) + k) % s.army.length];
        if (this.armyCost(t) <= g.summonEnergy && this.canUse(scene, t) === true) { type = t; g.summonIdx = ((g.summonIdx || 0) + k + 1) % s.army.length; break; }
      }
      if (!type) { g.summonEnergy = 0; continue; }
      g.summonEnergy -= this.armyCost(type);
      const px = g.x != null ? g.x : EL.GRID_X + ((g.c || 0) + 0.5) * EL.TILE;
      const py = g.y != null ? g.y : EL.GRID_Y + ((g.r || 0) + 0.5) * EL.TILE;
      const ang = Math.random() * Math.PI * 2, r = EL.TILE * 0.6;
      const x = Phaser.Math.Clamp(px + Math.cos(ang) * r, EL.GRID_X + 8, EL.GRID_X + EL.COLS * EL.TILE - 8);
      const y = Phaser.Math.Clamp(py + Math.sin(ang) * r, EL.GRID_Y + 8, EL.GRID_Y + EL.ROWS * EL.TILE - 8);
      this.spawnAllies(scene, type, x, y);
    }
  },

  // Highest heal of any living healing tile (terrain or block) in reach of cell c,r.
  healAt(state, c, r) {
    let best = 0;
    const chk = o => {
      if (!EL.Minions.up(o)) return;
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[o.type];
      const td = d && d.tile;
      if (!td || !(td.heal > 0)) return;
      let oc = o.c, orr = o.r;
      if (oc == null || orr == null) { const tl = EL.Structures.tileAt(o.x, o.y); if (!tl) return; oc = tl.c; orr = tl.r; }
      if (Math.max(Math.abs(oc - c), Math.abs(orr - r)) <= (td.area || 0) && td.heal > best) best = td.heal;
    };
    for (const t of state.tiles || []) chk(t);
    for (const b of state.structures || []) if (b.kind === 'block') chk(b);
    return best;
  },

  healAllies(scene, dt) {
    const s = scene.state;
    for (const a of s.allies) {
      if (a.dead || a.hp >= a.maxHp) continue;
      const tl = EL.Structures.tileAt(a.x, a.y);
      if (!tl) continue;
      const h = this.healAt(s, tl.c, tl.r);
      if (!(h > 0)) continue;
      a.hp = Math.min(a.maxHp, a.hp + h * dt / 1000);
      a.healFxT = (a.healFxT || 0) - dt;
      if (a.healFxT <= 0 && a.sprite) {
        a.healFxT = 900;
        const t = scene.add.text(a.x, a.y - a.size - 6, '+', { fontFamily: 'monospace', fontSize: '14px', color: '#6dff8a', stroke: '#063', strokeThickness: 3 }).setOrigin(0.5).setDepth(a.y + 3500);
        scene.tweens.add({ targets: t, y: t.y - 16, alpha: 0, duration: 700, onComplete: () => t.destroy() });
      }
    }
  },

  update(scene, dt) {
    const s = this.init(scene);
    if (scene.isRaid) {
      if (s.raid && s.raid.deployCd > 0) s.raid.deployCd -= dt;
      this.maltTick(scene, s.minions || [], dt);
      const rg = scene.home && scene.home.state ? this.allyRegen({ state: scene.home.state }) : 0;
      if (rg > 0) for (const m of s.minions || []) if (!m.dead && !m.grabbedBy && m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + rg * m.maxHp * dt / 1000);
      return;
    }
    const rg = this.allyRegen(scene);
    if (rg > 0) for (const a of s.allies) if (!a.dead && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + rg * a.maxHp * dt / 1000);
    if (s.phase !== 'wave') { if (s.allies.length) this.clearAllies(scene); return; }
    this.maltTick(scene, s.allies, dt);
    this.updateGateways(scene, dt);
    this.healAllies(scene, dt);
    const sm = s.summoner, iv = this.cfg().interval || 2500;
    let total = 0;
    for (const l of this.lodges(s)) {
      if (l.sumEnergy > 0) {
        l.sumTimer = (l.sumTimer == null ? this.firstDelay() : l.sumTimer) - dt;
        if (l.sumTimer <= 0) { l.sumTimer = iv; this.summonOne(scene, l); }
      }
      total += Math.max(0, l.sumEnergy || 0);
    }
    sm.energy = total;
    this.updateAllies(scene, dt);
  },

  // Raid deploy zone: cells inside `outer` and outside `inner` (inclusive cell boxes, clamped to the map).
  deployZone(scene) {
    const sm = EL.SUMMON || {}, di = sm.deployInner == null ? 3 : sm.deployInner, dO = sm.deployOuter == null ? 7 : sm.deployOuter;
    let bb = EL.Structures.baseBounds && EL.Structures.baseBounds(scene);
    if (!bb) {
      const core = scene.state.structures.find(b => b.kind === 'core' && !b.dead);
      bb = core ? { c0: core.c, r0: core.r, c1: core.c + (core.size || 1) - 1, r1: core.r + (core.size || 1) - 1 }
        : { c0: EL.COLS >> 1, r0: EL.ROWS >> 1, c1: EL.COLS >> 1, r1: EL.ROWS >> 1 };
    }
    const ex = (d) => ({
      c0: Math.max(0, bb.c0 - d), r0: Math.max(0, bb.r0 - d),
      c1: Math.min(EL.COLS - 1, bb.c1 + d), r1: Math.min(EL.ROWS - 1, bb.r1 + d)
    });
    return { inner: ex(di), outer: ex(dO) };
  },

  // true | reason
  canDeploy(scene, type, c, r) {
    if (!scene.isRaid) return 'Not in a raid';
    const raid = scene.state.raid;
    if (!raid) return 'Not in a raid';
    const cost = this.armyCost(type);
    if (!EL.MINIONS[type] || cost === Infinity) return 'Cannot summon that';
    const use = this.canUse(scene, type);
    if (use !== true) return use;
    if (!EL.Structures.inGrid(c, r)) return 'Not in the deploy zone';
    const z = this.deployZone(scene);
    const inBox = (b) => c >= b.c0 && c <= b.c1 && r >= b.r0 && r <= b.r1;
    if (inBox(z.inner) || !inBox(z.outer)) return 'Not in the deploy zone';
    const b = EL.Structures.at(scene, c, r);
    if (b && !b.dead) return 'Cell is occupied';
    if (raid.energy < cost) return 'Not enough energy';
    if (raid.deployCd > 0) return 'Wait a moment';
    return true;
  },

  // The Crafter's health and speed multipliers on a freshly spawned raid minion.
  raidScale(scene, m) {
    const hs = scene.home && scene.home.state ? { state: scene.home.state } : scene;
    const k = this.allyHpMult(hs);
    if (k !== 1) { m.maxHp *= k; m.hp = m.maxHp; }
    const ks = this.allySpeedMult(hs);
    if (ks !== 1) m.speed *= ks;
  },

  // Raid: summon a player minion at pixel x,y. Returns the minion or a reason string.
  deploy(scene, type, x, y) {
    const tl = EL.Structures.tileAt(x, y);
    if (!tl) return 'Outside the grid';
    const ok = this.canDeploy(scene, type, tl.c, tl.r);
    if (ok !== true) return ok;
    const raid = scene.state.raid;
    raid.energy -= this.armyCost(type);
    raid.deployCd = this.cfg().deployInterval || 0;
    const cx = EL.GRID_X + (tl.c + 0.5) * EL.TILE, cy = EL.GRID_Y + (tl.r + 0.5) * EL.TILE;
    const n = this.groupOf(type);
    let m = null;
    for (let i = 0; i < n; i++) {
      const o = this.clusterOffset(i, n, cx, cy);
      const mi = EL.Minions.spawnAt(scene, type, o.x, o.y, 1);
      if (mi) {
        this.raidScale(scene, mi);
        this.maltSummon(scene, mi);
      }
      if (!m) m = mi;
    }
    if (m &&scene.textures.exists('fx_summon')) {
      const ring = scene.add.image(cx, cy, 'fx_summon').setDepth(cy + 3000).setAlpha(0.9);
      scene.tweens.add({ targets: ring, alpha: 0, scale: 1.8, duration: 450, onComplete: () => ring.destroy() });
    }
    return m;
  }
};
