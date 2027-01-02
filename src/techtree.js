// techtree.js — OWNER: base-builder
// EL.Tech: compound elements (recipes of two elements), Dev Mode storage. See docs/DESIGN.md "v4".
window.EL = window.EL || {};

EL.Tech = (function () {
  const STORAGE_KEY = 'elemental-keep-techtree-v1';
  const ID_RE = /^[a-z0-9_]+$/;
  // v16: ids from stored/imported data are untrusted. Maps are prototype-less and lookups are own-property
  // checks, and ids that name an Object.prototype member ("constructor", "__proto__", ...) are reserved.
  const dict = () => Object.create(null);
  const own = (m, k) => !!m && typeof k === 'string' && Object.prototype.hasOwnProperty.call(m, k);
  const reserved = (id) => typeof id === 'string' && (id === 'prototype' || id === '__proto__' || id in Object.prototype);
  const BOOLS = ['hitsAir', 'lob', 'inert', 'cloud', 'nova', 'strike'];
  // Fallback limits when EL.TECH_LIMITS is missing (config.js is the real source).
  const FALLBACK = {
    power: { min: 10, max: 300, step: 5, default: 70 },
    unlock: { min: 0, max: 20, step: 1, default: 0 },
    damage: { min: 1, max: 200, step: 1, default: 10 },
    range: { min: 60, max: 400, step: 5, default: 150 },
    rate: { min: 100, max: 4000, step: 10, default: 900 },
    projSpeed: { min: 100, max: 1000, step: 10, default: 450 },
    airBonus: { min: 1, max: 5, step: 0.1, default: 1 },
    splash: { min: 0, max: 150, step: 1, default: 0 },
    slow: { min: 0, max: 0.9, step: 0.05, default: 0 },
    slowTime: { min: 0, max: 6000, step: 100, default: 0 },
    burn: { min: 0, max: 40, step: 1, default: 0 },
    burnTime: { min: 0, max: 8000, step: 100, default: 0 },
    bleed: { min: 0, max: 20, step: 1, default: 0 },
    bleedTime: { min: 0, max: 8000, step: 250, default: 0 },
    bleedStacks: { min: 1, max: 10, step: 1, default: 1 },
    aura: { min: 0, max: 20, step: 1, default: 0 },
    auraBlind: { min: 0, max: 6000, step: 250, default: 0 },
    chain: { min: 0, max: 6, step: 1, default: 0 },
    chainRange: { min: 0, max: 300, step: 5, default: 0 },
    minRange: { min: 0, max: 200, step: 5, default: 0 },
    hp: { min: 50, max: 1000, step: 10, default: 220 },
    push: { min: 0, max: 120, step: 5, default: 0 },
    beam: { min: 0, max: 200, step: 1, default: 0 },
    confuse: { min: 0, max: 1, step: 0.05, default: 0 },
    confuseTime: { min: 0, max: 4000, step: 250, default: 0 },
    filter: { min: 0, max: 1, step: 0.05, default: 0 },
    filterTime: { min: 0, max: 8000, step: 250, default: 0 },
    poison: { min: 0, max: 20, step: 0.5, default: 0 },
    poisonTime: { min: 0, max: 10000, step: 250, default: 0 },
    poisonMiss: { min: 0, max: 0.9, step: 0.05, default: 0 },
    hypno: { min: 0, max: 8000, step: 250, default: 0 },
    devour: { min: 0, max: 200, step: 5, default: 0 },   // v71
    // v87
    ghostEvery: { min: 0, max: 10000, step: 250, default: 0 },
    ghostRange: { min: 0, max: 400, step: 5, default: 0 },
    ghostBlind: { min: 0, max: 6000, step: 250, default: 0 },
    aetherBonus: { min: 0, max: 2, step: 0.05, default: 0 },
    stun: { min: 0, max: 4000, step: 250, default: 0 },   // v90
    stunChance: { min: 0, max: 1, step: 0.05, default: 0 }   // v96: 0 = always
  };
  const RETIRED = ['magma', 'storm', 'stream'];   // built-ins that no longer exist; stale saved copies are dropped
  const BASE_STORAGE_KEY ='elemental-keep-basestats-v1';
  function pushDirs() {
    const a = Array.isArray(EL.PUSH_DIRS) && EL.PUSH_DIRS.length ? EL.PUSH_DIRS.slice() : ['away', 'toward', 'random', 'back'];
    if (a.indexOf('flow') < 0) a.push('flow');   // v21: tile pushes along its instance flowDir (River)
    return a;
  }
  function normDir(v) { return pushDirs().indexOf(v) >= 0 ? v : 'away'; }
  const NUM_KEYS = Object.keys(FALLBACK);
  const TOWER_KEYS = NUM_KEYS.filter(k => k !== 'power' && k !== 'unlock');

  // v37: memo of tier / ancestry / derived costs (doubled recipes make the plain recursion exponential).
  // Cleared whenever definitions or base values change (registerAll, init, save, remove, import, reset).
  let memo = { tier: dict(), anc: dict(), tc: dict(), lc: dict() };
  function clearMemo() { memo = { tier: dict(), anc: dict(), tc: dict(), lc: dict() }; }
  let compounds = dict();        // id -> normalized def (current, valid)
  let builtIn = [];          // snapshot of EL.CUSTOM_ELEMENTS
  let registered = dict();       // id -> colour string used for textures
  let lastScene = null;
  let memStore = null;       // in-memory fallback when localStorage is unavailable

  function lim(k) {
    const L = EL.TECH_LIMITS && EL.TECH_LIMITS[k];
    const F = FALLBACK[k] || { min: 0, max: 1e9, step: 1, default: 0 };
    return {
      min: L && isFinite(L.min) ? L.min : F.min,
      max: L && isFinite(L.max) ? L.max : F.max,
      step: L && isFinite(L.step) ? L.step : F.step,
      default: L && isFinite(L.default) ? L.default : F.default
    };
  }
  const TILE_FALLBACK = {
    power: { min: 5, max: 100, step: 1, default: 20 },
    dps: { min: 0, max: 60, step: 1, default: 0 },
    slow: { min: 0, max: 0.9, step: 0.05, default: 0 },
    hp: { min: 20, max: 400, step: 5, default: 80 },
    mult: { min: 0, max: 3, step: 0.05, default: 1 },
    push: { min: 0, max: 80, step: 5, default: 0 },
    blind: { min: 0, max: 6000, step: 250, default: 0 },
    blindChance: { min: 0, max: 1, step: 0.05, default: 0 },
    discount: { min: 0, max: 0.9, step: 0.05, default: 0 },
    discountRadius: { min: 0, max: 6, step: 1, default: 0 },
    area: { min: 0, max: 3, step: 1, default: 0 },
    thorns: { min: 0, max: 60, step: 1, default: 0 },
    energy: { min: 0, max: 10, step: 1, default: 0 },
    heal: { min: 0, max: 30, step: 1, default: 0 },
    summon: { min: 0, max: 60, step: 1, default: 0 },
    bleed: { min: 0, max: 20, step: 1, default: 0 },
    bleedTime: { min: 0, max: 8000, step: 250, default: 0 },
    bleedStacks: { min: 1, max: 10, step: 1, default: 1 },
    bleedEvery: { min: 250, max: 4000, step: 250, default: 1000 },
    confuseTime: { min: 0, max: 4000, step: 250, default: 0 },
    lure: { min: 0, max: 4, step: 1, default: 0 },
    shield: { min: 0, max: 300, step: 5, default: 0 },
    burst: { min: 0, max: 3, step: 1, default: 0 },
    burstDamage: { min: 0, max: 50, step: 1, default: 0 },
    burstBleed: { min: 0, max: 20, step: 1, default: 0 },
    burstBleedTime: { min: 0, max: 8000, step: 250, default: 0 },
    burstCooldown: { min: 250, max: 5000, step: 250, default: 1000 },
    filter: { min: 0, max: 1, step: 0.05, default: 0 },
    filterTime: { min: 0, max: 8000, step: 250, default: 0 },
    areaDps: { min: 0, max: 60, step: 1, default: 0 },
    poison: { min: 0, max: 30, step: 0.5, default: 0 },
    poisonTime: { min: 0, max: 10000, step: 250, default: 0 },
    poisonMiss: { min: 0, max: 0.9, step: 0.05, default: 0 },
    areaPoison: { min: 0, max: 30, step: 0.5, default: 0 },
    trapRange: { min: 0, max: 200, step: 4, default: 0 },
    trapDamage: { min: 0, max: 400, step: 5, default: 0 },
    trapRadius: { min: 0, max: 200, step: 4, default: 0 },
    trapBleed: { min: 0, max: 20, step: 1, default: 0 },   // v82
    // v77
    trapScatter: { min: 0, max: 3, step: 1, default: 0 },
    mend: { min: 0, max: 20, step: 1, default: 0 },
    selfShield: { min: 0, max: 500, step: 10, default: 0 },
    shotDamage: { min: 0, max: 60, step: 1, default: 0 },
    shotRate: { min: 200, max: 4000, step: 50, default: 1000 },
    shotRange: { min: 0, max: 300, step: 5, default: 0 },
    hypno: { min: 0, max: 8000, step: 250, default: 0 },
    hypnoPause: { min: 0, max: 20000, step: 500, default: 0 },
    // v70
    energyBoost: { min: 0, max: 2, step: 0.05, default: 0 },
    energyBoostRadius: { min: 0, max: 4, step: 1, default: 0 },
    stick: { min: 0, max: 5000, step: 250, default: 0 },
    stickChance: { min: 0, max: 1, step: 0.05, default: 0 },
    // v87
    ghostEvery: { min: 0, max: 10000, step: 250, default: 0 },
    ghostRange: { min: 0, max: 400, step: 5, default: 0 },
    ghostBlind: { min: 0, max: 6000, step: 250, default: 0 },
    stun: { min: 0, max: 4000, step: 250, default: 0 },
    stunChance: { min: 0, max: 1, step: 0.05, default: 0 },
    // v90
    trapStun: { min: 0, max: 4000, step: 250, default: 0 },
    // v102: lasting burn from the tile's dps / areaDps
    burn: { min: 0, max: 20, step: 1, default: 0 },
    burnTime: { min: 0, max: 6000, step: 250, default: 0 },
    // v99: Flame
    spreadDps: { min: 0, max: 40, step: 1, default: 0 },
    spreadEvery: { min: 500, max: 20000, step: 500, default: 3000 },
    pull: { min: 0, max: 100, step: 5, default: 0 }
  };
  function tlim(k) {
    const L = EL.TECH_TILE_LIMITS && EL.TECH_TILE_LIMITS[k];
    const F = TILE_FALLBACK[k];
    return {
      min: L && isFinite(L.min) ? L.min : F.min,
      max: L && isFinite(L.max) ? L.max : F.max,
      step: L && isFinite(L.step) ? L.step : F.step,
      default: L && isFinite(L.default) ? L.default : F.default
    };
  }
  function tclamp(k, v) {
    const l = tlim(k);
    let n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n)) n = l.default;
    n = Math.min(l.max, Math.max(l.min, n));
    if (l.step >= 1) n = Math.round(n); else n = Math.round(n * 1000) / 1000;
    return n;
  }
  // ---- Minion limits (v15) ----
  const MINION_FALLBACK = {
    hp: { min: 10, max: 1500, step: 10, default: 60 },
    speed: { min: 10, max: 120, step: 2, default: 40 },
    damage: { min: 1, max: 80, step: 1, default: 10 },
    rate: { min: 200, max: 3000, step: 50, default: 800 },
    size: { min: 8, max: 30, step: 1, default: 14 },
    score: { min: 0, max: 500, step: 5, default: 10 },
    steal: { min: 0, max: 60, step: 1, default: 0 },
    summonCost: { min: 1, max: 80, step: 1, default: 10 },
    evade: { min: 0, max: 0.6, step: 0.05, default: 0 },
    group: { min: 1, max: 5, step: 1, default: 1 },
    dodge: { min: 0, max: 0.9, step: 0.05, default: 0 },
    trailBurn: { min: 0, max: 20, step: 0.5, default: 0 },
    trailBurnTime: { min: 0, max: 6000, step: 250, default: 0 },
    trailRadius: { min: 0, max: 80, step: 2, default: 0 },
    trailDps: { min: 0, max: 40, step: 1, default: 0 },
    guard: { min: 0, max: 1, step: 0.05, default: 0 },
    guardRadius: { min: 0, max: 240, step: 8, default: 0 },
    // v77: small ones left behind on death
    split: { min: 0, max: 6, step: 1, default: 0 },
    splitHp: { min: 0.05, max: 1, step: 0.05, default: 0.3 },
    splitDamage: { min: 0.05, max: 1, step: 0.05, default: 0.3 },
    // v84: hits poison enemy minions
    poison: { min: 0, max: 30, step: 0.5, default: 0 },
    poisonTime: { min: 0, max: 10000, step: 250, default: 0 },
    poisonMiss: { min: 0, max: 0.9, step: 0.05, default: 0 },
    // v87: px a home ally shoots from
    shootRange: { min: 0, max: 300, step: 5, default: 0 },
    // v90: px a hit jumps to a second foe
    arcRange: { min: 0, max: 200, step: 5, default: 0 },
    // v91: share of max HP regained with every hit on a barrier
    barrierHeal: { min: 0, max: 1, step: 0.01, default: 0 },
    // v103: how many of `deathSpawn` it leaves when it dies
    deathSpawnCount: { min: 1, max: 5, step: 1, default: 1 }
  };
  const MINION_NUM = Object.keys(MINION_FALLBACK);
  const MINION_TARGETS = ['any', 'barrier', 'resource', 'summoner', 'defense', 'core'];
  // v99: Fighters hunt minions and Lodges alike; old data with 'minion' reads as 'summoner'
  const normTarget = v => v === 'minion' ? 'summoner' : v;
  let builtinMinionIds = [];   // ids in EL.MINIONS from config.js: never deleted
  function mlim(k) {
    const L = EL.TECH_MINION_LIMITS && EL.TECH_MINION_LIMITS[k];
    const F = MINION_FALLBACK[k];
    return {
      min: L && isFinite(L.min) ? L.min : F.min,
      max: L && isFinite(L.max) ? L.max : F.max,
      step: L && isFinite(L.step) ? L.step : F.step,
      default: L && isFinite(L.default) ? L.default : F.default
    };
  }
  function mclamp(k, v) {
    const l = mlim(k);
    let n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n)) n = l.default;
    n = Math.min(l.max, Math.max(l.min, n));
    if (l.step >= 1) n = Math.round(n); else n = Math.round(n * 1000) / 1000;
    return n;
  }
  // Fill and clamp a compound's minion block; null when there is none.
  function normMinion(m, elId, name) {
    if (!m || typeof m !== 'object') return null;
    const id = typeof m.id === 'string' && m.id.trim() ? m.id.trim() : elId;
    const out = {
      id,
      name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 24) : name,
      target: MINION_TARGETS.indexOf(normTarget(m.target)) >= 0 ? normTarget(m.target) : 'any',
      flying: !!m.flying, boss: !!m.boss, phases: !!m.phases
    };
    for (const k of MINION_NUM) out[k] = mclamp(k, m[k]);
    out.deathSpawn = normSpawn(m.deathSpawn);
    return out;
  }
  // v103: `deathSpawn` is the id of the minion left on death; '' (or missing) = none.
  function normSpawn(v) { return typeof v === 'string' ? v.trim() : ''; }
  // Every minion id there is to name: the built-in ones and those of the elements in `map`.
  function knownMinion(id, map) {
    if (builtinMinionIds.indexOf(id) >= 0) return true;
    for (const oid in map) if (map[oid].minion && map[oid].minion.id === id) return true;
    return false;
  }
  // A minion that was deleted or renamed must not take the elements naming it down: they leave nothing instead.
  function dropLostSpawns(map) {
    for (const id in map) {
      const m = map[id].minion;
      if (m && m.deathSpawn && !knownMinion(m.deathSpawn, map)) m.deathSpawn = '';
    }
  }
  function minionIdTaken(id, map, selfId) {
    if (builtinMinionIds.indexOf(id) >= 0) return true;
    for (const oid in map) if (oid !== selfId && map[oid].minion && map[oid].minion.id === id) return true;
    return false;
  }
  function boolKeys() { const b = EL.TECH_BOOL && EL.TECH_BOOL.length ? Array.from(EL.TECH_BOOL) : BOOLS.slice(); if (b.indexOf('inert') < 0) b.push('inert'); for (const k of ['cloud', 'nova', 'strike']) if (b.indexOf(k) < 0) b.push(k); return b; }
  function clampNum(k, v) {
    const l = lim(k);
    let n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n)) n = l.default;
    n = Math.min(l.max, Math.max(l.min, n));
    if (l.step >= 1 || (l.step > 0 && Math.abs(l.step - Math.round(l.step)) < 1e-9)) n = Math.round(n);
    else n = Math.round(n * 1000) / 1000;
    return n;
  }
  function baseIds() {
    const out = [];
    const src = EL.ELEMENT_ORDER || EL.ELEMENTS || [];
    for (const id of src) out.push(id);
    for (const id in (EL.ELEMENT_DEFS || {})) {
      const d = EL.ELEMENT_DEFS[id];
      if (d && !d.compound && out.indexOf(id) < 0) out.push(id);
    }
    return out;
  }
  function isBase(id) { return baseIds().indexOf(id) >= 0 || id === 'arcane'; }
  function hex(col) { return '#' + (col >>> 0).toString(16).padStart(6, '0').slice(-6); }
  function colorStr(c) {
    if (typeof c === 'number' && isFinite(c)) return hex(c);
    if (typeof c === 'string') {
      let s = c.trim();
      if (/^[0-9a-f]{6}$/i.test(s)) s = '#' + s;
      if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
      if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    return '#cccccc';
  }
  function colorNum(s) { return parseInt(colorStr(s).slice(1), 16); }
  function idList(a) {
    const out = [];
    if (Array.isArray(a)) for (const x of a) if (typeof x === 'string' && out.indexOf(x) < 0) out.push(x);
    return out;
  }

  function elementIds() {
    const out = baseIds();
    if (out.indexOf('aether') < 0) out.push('aether');
    for (const id in compounds) if (out.indexOf(id) < 0) out.push(id);
    return out;
  }
  // Per-element multiplier map: keeps known element ids and 'other' only.
  function multMap(m) {
    const out = {};
    if (!m || typeof m !== 'object') return out;
    const ids = elementIds();
    for (const k in m) {
      if (k !== 'other' && ids.indexOf(k) < 0) continue;
      out[k] = tclamp('mult', m[k]);
    }
    return out;
  }
  // v17: discountFor is one element id or an array of ids (any element, base or compound). Default 'water'.
  // Ids are only shape-checked here (compounds may not be registered yet while loading); check() verifies they exist.
  const idShape = (x) => typeof x === 'string' && ID_RE.test(x) && !reserved(x);
  function discountForId(v) {
    if (Array.isArray(v)) {
      const a = idList(v).filter(idShape);
      return a.length ? a : 'water';
    }
    return idShape(v) ? v : 'water';
  }
  function discountForOk(v, map) {
    const ex = (x) => idShape(x) && (map ? exists(map, x) : elementIds().indexOf(x) >= 0);
    if (typeof v === 'string') return ex(v);
    if (Array.isArray(v)) return v.length > 0 && v.every(ex);
    return false;
  }
  // Recipe pairs: a pair key is order-free.
  const pairKey = (p) => p.slice().sort().join('+');
  function altList(a) {
    const out = [];
    if (!Array.isArray(a)) return out;
    for (const p of a) {
      if (!Array.isArray(p) || p.length !== 2) continue;
      const q = [String(p[0]), String(p[1])];
      if (out.some(o => pairKey(o) === pairKey(q))) continue;
      out.push(q);
    }
    return out;
  }
  // v42: a compound may have recipe null (no recipe, e.g. Electricity): it contributes no pairs.
  function allPairs(d) { return [d.recipe].concat(d.alt || []).filter(p => Array.isArray(p)); }
  function recOf(d) { return d && Array.isArray(d.recipe) ? d.recipe : []; }
  // v25: summonOnly is a minion id string ('' = summon anything).
  function normSummonOnly(v) {
    const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
    return /^[a-z0-9_]*$/.test(s) ? s : '';
  }
  function normFakeAs(v) { return v === 'tower' || v === 'cistern' ? v : ''; }
  function normTile(t, name) {
    if (!t || typeof t !== 'object') return null;
    const kind = t.kind === 'block' ? 'block' : 'terrain';
    const ids = elementIds();
    const out = {
      name: typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 24) : name,
      kind,
      power: tclamp('power', t.power),
      desc: typeof t.desc === 'string' ? t.desc.slice(0, 80) : '',
      dps: tclamp('dps', t.dps),
      dpsMult: multMap(t.dpsMult),
      dpsFlyers: !!t.dpsFlyers,
      slow: kind === 'terrain' ? tclamp('slow', t.slow) : 0,
      slowMult: multMap(t.slowMult),
      slowFlyers: !!t.slowFlyers,
      hp: kind === 'block' && t.mimic && Number(t.hp) <= 1 ? 1 : tclamp('hp', t.hp),   // v49: a Mirror breaks on any hit
      resist: multMap(t.resist),
      passBy: idList(t.passBy).filter(x => ids.indexOf(x) >= 0),
      push: tclamp('push', t.push),
      pushDir: normDir(t.pushDir),
      pushFlyers: t.pushFlyers === undefined ? true : !!t.pushFlyers,
      trapFlyers: t.trapFlyers === undefined ? true : !!t.trapFlyers,
      blind: tclamp('blind', t.blind),
      blindFlyers: !!t.blindFlyers,
      hypnoFlyers: !!t.hypnoFlyers,   // v71
      poisonFlyers: !!t.poisonFlyers,
      blindChance: tclamp('blindChance', t.blindChance),
      blocksFlyers: kind === 'block' && !!t.blocksFlyers,
      discount: tclamp('discount', t.discount),
      discountRadius: tclamp('discountRadius', t.discountRadius),
      discountFor: discountForId(t.discountFor),
      discountTiles: !!t.discountTiles,
      discountExact: !!t.discountExact,   // v99
      area: tclamp('area', t.area),
      thorns: tclamp('thorns', t.thorns),
      energy: tclamp('energy', t.energy),
      heal: tclamp('heal', t.heal),
      summon: tclamp('summon', t.summon),
      summonOnly: normSummonOnly(t.summonOnly),
      bleed: tclamp('bleed', t.bleed),
      bleedTime: tclamp('bleedTime', t.bleedTime),
      bleedStacks: tclamp('bleedStacks', t.bleedStacks),
      bleedEvery: tclamp('bleedEvery', t.bleedEvery),
      confuseTime: tclamp('confuseTime', t.confuseTime),
      lure: tclamp('lure', t.lure),
      lureFlyers: !!t.lureFlyers,   // v96
      shield: kind === 'block' ? tclamp('shield', t.shield) : 0,
      burst: kind === 'terrain' ? tclamp('burst', t.burst) : 0,
      burstDamage: tclamp('burstDamage', t.burstDamage),
      burstBleed: tclamp('burstBleed', t.burstBleed),
      burstBleedTime: tclamp('burstBleedTime', t.burstBleedTime),
      burstCooldown: tclamp('burstCooldown', t.burstCooldown),
      filter: tclamp('filter', t.filter),
      filterTime: tclamp('filterTime', t.filterTime),
      areaDps: tclamp('areaDps', t.areaDps),
      areaDpsFlyers: !!t.areaDpsFlyers,   // v83
      poison: tclamp('poison', t.poison),
      poisonTime: tclamp('poisonTime', t.poisonTime),
      poisonMiss: tclamp('poisonMiss', t.poisonMiss),
      areaPoison: tclamp('areaPoison', t.areaPoison),
      trapRange: kind === 'terrain' ? tclamp('trapRange', t.trapRange) : 0,
      trapDamage: kind === 'terrain' ? tclamp('trapDamage', t.trapDamage) : 0,
      trapRadius: kind === 'terrain' ? tclamp('trapRadius', t.trapRadius) : 0,
      trapBleed: kind === 'terrain' ? tclamp('trapBleed', t.trapBleed) : 0,   // v82
      trapScatter: kind === 'terrain' ? tclamp('trapScatter', t.trapScatter) : 0,   // v77
      mend: kind === 'block' ? tclamp('mend', t.mend) : 0,
      selfShield: kind === 'block' ? tclamp('selfShield', t.selfShield) : 0,
      discountNeedsFlow: !!t.discountNeedsFlow,
      flow: !!t.flow,
      shotDamage: tclamp('shotDamage', t.shotDamage),
      shotRate: tclamp('shotRate', t.shotRate),
      shotRange: tclamp('shotRange', t.shotRange),
      hypno: kind === 'terrain' ? tclamp('hypno', t.hypno) : 0,
      hypnoPause: kind === 'terrain' ? tclamp('hypnoPause', t.hypnoPause) : 0,
      hypnoKeep: kind === 'terrain' && !!t.hypnoKeep,   // v83
      energyBoost: tclamp('energyBoost', t.energyBoost),   // v70
      energyBoostRadius: tclamp('energyBoostRadius', t.energyBoostRadius),
      stick: kind === 'terrain' ? tclamp('stick', t.stick) : 0,
      stickChance: kind === 'terrain' ? tclamp('stickChance', t.stickChance) : 0,
      ghostEvery: kind === 'terrain' ? tclamp('ghostEvery', t.ghostEvery) : 0,   // v87
      ghostRange: kind === 'terrain' ? tclamp('ghostRange', t.ghostRange) : 0,
      ghostBlind: kind === 'terrain' ? tclamp('ghostBlind', t.ghostBlind) : 0,
      stun: kind === 'terrain' ? tclamp('stun', t.stun) : 0,
      stunChance: kind === 'terrain' ? tclamp('stunChance', t.stunChance) : 0,
      trapStun: kind === 'terrain' ? tclamp('trapStun', t.trapStun) : 0,   // v90
      pull: kind === 'terrain' ? tclamp('pull', t.pull) : 0,
      spreadDps: kind === 'terrain' ? tclamp('spreadDps', t.spreadDps) : 0,   // v99
      spreadEvery: tclamp('spreadEvery', t.spreadEvery),
      burn: kind === 'terrain' ? tclamp('burn', t.burn) : 0,   // v102
      burnTime: kind === 'terrain' ? tclamp('burnTime', t.burnTime) : 0,
      fakeAs: kind === 'block' ? normFakeAs(t.fakeAs) : '',
      mimic: kind === 'block' && !!t.mimic
    };
    return out;
  }

  // Fill and clamp a definition. Never throws.
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    let tower = null;
    if (d.tower && typeof d.tower === 'object') {
      const t = d.tower;
      tower = {};
      for (const k of TOWER_KEYS) tower[k] = clampNum(k, t[k]);
      for (const k of boolKeys()) {
        if (TOWER_KEYS.indexOf(k) >= 0) continue;
        tower[k] = t[k] === undefined ? false : !!t[k];
      }
      if (t.hitsAir === undefined) tower.hitsAir = true;
      else tower.hitsAir = !!t.hitsAir;
      tower.lob = !!t.lob;
      tower.pushDir = normDir(t.pushDir);
      if (typeof t.name === 'string' && t.name.trim()) tower.name = t.name.trim().slice(0, 32);
    }
    const id = typeof d.id === 'string' ? d.id.trim() : '';
    const name = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 24) : id;
    const tile = normTile(d.tile, name);
    const noRec = d.recipe === null;   // v42: explicit null = recipe-less compound (kept as is, never repaired)
    const rec = noRec ? null : (Array.isArray(d.recipe) ? d.recipe.map(x => String(x)) : []);
    const out = {
      id, name, color: colorStr(d.color), recipe: rec, alt: altList(d.alt),
      power: clampNum('power', d.power), unlock: clampNum('unlock', d.unlock),   // power is ignored: derived from the recipe
      desc: typeof d.desc === 'string' ? d.desc.slice(0, 80) : '',
      strongVs: idList(d.strongVs), weakVs: idList(d.weakVs),
      tower, tile
    };
    if (noRec) { const tv = Math.round(Number(d.tier)); out.tier = tv >= 2 && tv <= 8 ? tv : 3; }
    const mn = normMinion(d.minion, id, name);
    if (mn) out.minion = mn;
    return out;
  }

  function exists(map, id) { return !reserved(id) && (isBase(id) || own(map, id)); }

  // Does `id` appear in the ancestry of `from` (following recipes through map)?
  function reaches(map, from, id, seen) {
    if (from === id) return true;
    seen = seen || dict();
    if (seen[from]) return false;
    seen[from] = true;
    const d = own(map, from) ? map[from] : null;
    if (!d) return false;
    return allPairs(d).some(p => p.some(r => reaches(map, r, id, seen)));
  }

  function check(def, map) {
    if (!def || typeof def !== 'object') return 'Not a definition';
    const id = def.id;
    if (typeof id !== 'string' || !id) return 'Missing id';
    if (!ID_RE.test(id)) return 'Id must be lowercase letters, digits or _';
    if (id.length > 20) return 'Id is too long';
    if (reserved(id)) return 'Reserved id';
    if (isBase(id)) return 'Id "' + id + '" is a base element';
    if (typeof def.name !== 'string' || !def.name.trim()) return 'Missing name';
    if (def.recipe !== null && (!Array.isArray(def.recipe) || def.recipe.length !== 2)) return 'Recipe needs exactly two ingredients';
    for (const r of recOf(def)) {
      if (typeof r !== 'string' || !r) return 'Bad ingredient';
      if (reserved(r)) return 'Reserved id';
      if (r === id) return 'An element cannot be its own ingredient';
      if (!exists(map, r)) return 'Unknown ingredient "' + r + '"';
    }
    if (def.alt !== undefined && def.alt !== null) {
      if (!Array.isArray(def.alt)) return 'Alternate recipes must be a list';
      for (const p of def.alt) {
        if (!Array.isArray(p) || p.length !== 2) return 'Alternate recipe needs exactly two ingredients';
        for (const r of p) {
          if (typeof r !== 'string' || !r) return 'Bad ingredient';
          if (reserved(r)) return 'Reserved id';
          if (r === id) return 'An element cannot be its own ingredient';
          if (!exists(map, r)) return 'Unknown ingredient "' + r + '"';
        }
      }
    }
    const mine = allPairs(def);
    for (const p of mine) for (const r of p) if (reaches(map, r, id)) return 'Recipe makes a cycle';
    const seenKeys = dict();
    for (const p of mine) {
      const k = pairKey(p);
      if (seenKeys[k]) return 'Recipe pair listed twice';
      seenKeys[k] = true;
    }
    for (const oid in map) {
      if (oid === id) continue;
      for (const p of allPairs(map[oid])) if (seenKeys[pairKey(p)]) return 'Recipe already makes ' + map[oid].name;
    }
    for (const v of def.strongVs || []) if (v !== id && !exists(map, v)) return 'Unknown strongVs "' + v + '"';
    for (const v of def.weakVs || []) if (v !== id && !exists(map, v)) return 'Unknown weakVs "' + v + '"';
    if (typeof def.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(def.color)) return 'Colour must be like #aabbcc';
    for (const k of ['power', 'unlock']) {
      const v = def[k], l = lim(k);
      if (k === 'unlock' && v === undefined) continue;
      if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return k + ' must be ' + l.min + '-' + l.max;
    }
    if (def.minion !== undefined && def.minion !== null) {
      const m = def.minion;
      if (typeof m !== 'object') return 'Bad minion';
      if (typeof m.id !== 'string' || !ID_RE.test(m.id) || m.id.length > 20) return 'Minion id must be lowercase letters, digits or _';
      if (reserved(m.id)) return 'Reserved id';
      if (minionIdTaken(m.id, map, id)) return 'Minion id "' + m.id + '" is already used';
      if (MINION_TARGETS.indexOf(normTarget(m.target)) < 0) return 'Bad minion target';
      for (const k of MINION_NUM) {
        const v = m[k], l = mlim(k);
        if (v === undefined && (k === 'dodge' || k === 'shootRange' || k === 'arcRange' || k === 'barrierHeal' || k === 'deathSpawnCount' || k.indexOf('split') === 0)) continue;
        if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return 'minion ' + k + ' must be ' + l.min + '-' + l.max;
      }
      const ds = m.deathSpawn;
      if (ds !== undefined && ds !== null && ds !== '' && (typeof ds !== 'string' || (ds !== m.id && !knownMinion(ds, map)))) return 'Unknown deathSpawn minion "' + ds + '"';
    }
    const t = def.tower, tl = def.tile;
    const hasT = !!(t && typeof t === 'object'), hasL = !!(tl && typeof tl === 'object');
    if (!hasT && !hasL) return 'Needs a tower or a tile';
    if (hasT && t.pushDir !== undefined && pushDirs().indexOf(t.pushDir) < 0) return 'Bad tower pushDir';
    if (hasT) for (const k of TOWER_KEYS) {
      const v = t[k], l = lim(k);
      if (v === undefined) continue;
      if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return k + ' must be ' + l.min + '-' + l.max;
    }
    if (hasL) {
      if (tl.kind !== 'terrain' && tl.kind !== 'block') return 'Tile kind must be terrain or block';
      if (tl.pushDir !== undefined && pushDirs().indexOf(tl.pushDir) < 0) return 'Bad tile pushDir';
      if (tl.summonOnly !== undefined && (typeof tl.summonOnly !== 'string' || !/^[a-z0-9_]*$/.test(tl.summonOnly.trim().toLowerCase()))) return 'tile summonOnly must be a minion id';
      // v102: an element may discount itself (Plasma), though `map` leaves the one being checked out
      if (tl.discountFor !== undefined && !discountForOk(tl.discountFor, Object.assign(dict(), map, { [id]: def }))) return 'tile discountFor must be an element id or a list of them';
      for (const k of ['power', 'dps', 'slow', 'hp', 'push', 'blind', 'blindChance', 'discount', 'discountRadius', 'area', 'thorns', 'energy', 'heal', 'summon', 'bleed', 'bleedTime', 'bleedStacks', 'bleedEvery', 'confuseTime', 'lure', 'shield', 'burst', 'burstDamage', 'burstBleed', 'burstBleedTime', 'burstCooldown', 'filter', 'filterTime', 'areaDps', 'poison', 'poisonTime', 'poisonMiss', 'areaPoison', 'trapRange', 'trapDamage', 'trapRadius', 'trapScatter', 'trapBleed', 'mend', 'selfShield', 'shotDamage', 'shotRate', 'shotRange', 'hypno', 'hypnoPause', 'energyBoost', 'energyBoostRadius', 'stick', 'stickChance', 'ghostEvery', 'ghostRange', 'ghostBlind', 'stun', 'stunChance', 'trapStun', 'pull', 'spreadDps', 'spreadEvery', 'burn', 'burnTime']) {
        const v = tl[k], l = tlim(k);
        if (v === undefined) continue;
        if (k === 'hp' && v === 1 && tl.mimic) continue;   // v49: Mirror breaks on any hit
        if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return 'tile ' + k + ' must be ' + l.min + '-' + l.max;
      }
    }
    return true;
  }

  // Drop unknown element references so stale data does not invalidate a definition.
  function prune(map) {
    for (const id in map) {
      const d = map[id];
      d.strongVs = d.strongVs.filter(v => v === id || exists(map, v));
      d.weakVs = d.weakVs.filter(v => v === id || exists(map, v));
      if (d.alt) d.alt = d.alt.filter(p => p.every(r => r !== id && exists(map, r)));
    }
  }
  // Remove invalid definitions until the whole set is consistent.
  function settle(map) {
    // Stale data must not kill a whole element over a clashing minion id: drop just the minion.
    const seen = dict();
    for (const id in map) {
      const m = map[id].minion;
      if (!m) continue;
      if (builtinMinionIds.indexOf(m.id) >= 0 || seen[m.id] || !ID_RE.test(m.id) || reserved(m.id)) delete map[id].minion;
      else seen[m.id] = true;
    }
    prune(map);
    for (let i = 0; i < 64; i++) {
      dropLostSpawns(map);
      let bad = null;
      for (const id in map) {
        const rest = Object.assign(dict(), map);
        const r = check(map[id], rest);
        if (r !== true) { bad = id; break; }
      }
      if (!bad) return;
      delete map[bad];
      prune(map);
    }
  }

  // Built-ins the developer deleted on purpose in Dev Mode (never filled by automatic drops).
  let userDeleted = dict();

  function readStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) return a; }
      return null;
    } catch (e) { return memStore; }
  }
  function writeStore() {
    // Only genuine user changes are stored, so built-in updates always reach every browser.
    // v20: a built-in compound is stored as a patch (only fields that differ), so later built-in changes still arrive.
    const arr = [];
    const bi = loadBuiltIns();
    for (const id in compounds) {
      if (bi[id]) {
        if (same(bi[id], compounds[id])) continue;
        const patch = diffDef(bi[id], compounds[id]);
        if (Object.keys(patch).length) arr.push({ id, patch, edited: true });
      } else arr.push(Object.assign({}, compounds[id], { edited: true }));
    }
    for (const id in userDeleted) if (bi[id] && !compounds[id]) arr.push({ id, deleted: true, by: 'user' });
    memStore = arr;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) { /* in memory only */ }
  }
  // ---- v20: change-only storage helpers ----
  const SECTIONS = ['tower', 'tile', 'minion'];
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const DEF_KEYS = ['name', 'color', 'recipe', 'tier', 'alt', 'power', 'unlock', 'desc', 'strongVs', 'weakVs', 'tower', 'tile', 'minion'];
  const nul = v => (v === undefined ? null : v);
  // Deep diff of a normalized definition: tower/tile/minion per key, everything else whole. null = removed section.
  function diffDef(base, cur) {
    const patch = {};
    for (const k of DEF_KEYS) {
      if (k === 'power') continue;   // derived from the recipe, never stored (nor tile.power)
      const b = nul(base[k]), c = nul(cur[k]);
      if (SECTIONS.indexOf(k) >= 0 && isObj(b) && isObj(c)) {
        const sub = {};
        for (const kk of Object.keys(c)) if (!(k === 'tile' && kk === 'power') && !same(nul(b[kk]), c[kk])) sub[kk] = clone(c[kk]);
        if (Object.keys(sub).length) patch[k] = sub;
      } else if (!same(b, c)) patch[k] = c === null ? null : clone(c);
    }
    return patch;
  }
  function applyPatch(base, patch) {
    const out = clone(base);
    if (!isObj(patch)) return out;
    for (const k of DEF_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(patch, k)) continue;
      const v = patch[k];
      if (SECTIONS.indexOf(k) >= 0 && isObj(v) && isObj(out[k])) {
        for (const kk of Object.keys(v)) if (!reserved(kk)) out[k][kk] = clone(v[kk]);
      } else out[k] = v === undefined ? null : clone(v);
    }
    return out;
  }
  function clearStore() {
    memStore = null;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  }

  function loadBuiltIns() {
    const map = dict();
    for (const b of builtIn) { const n = normalize(b); if (n.id && !reserved(n.id)) map[n.id] = n; }
    return map;
  }

  function towerForm(d) {
    const f = Object.assign({}, d.tower);
    f.name = (typeof d.tower.name === 'string' && d.tower.name) || d.name + ' Mage Tower';
    f.element = d.id;
    f.texture = 'tower_' + d.id;
    f.desc = d.desc;
    return f;
  }

  // ---- Base element overrides (v6) ----------------------------------------------------
  let snaps = null;          // id -> { power, unlock, desc, tower (full form copy), tile|null } untouched config
  let baseStored = null;     // id -> override, from localStorage / import (replaces built-in for that id)
  let memBase = null;
  const clone = o => JSON.parse(JSON.stringify(o));
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    return JSON.stringify(v);
  }
  const same = (a, b) => stable(a) === stable(b);
  const TILE_NUM = ['power', 'dps', 'slow', 'hp', 'push', 'blind', 'blindChance', 'discount', 'discountRadius', 'area', 'thorns', 'energy', 'heal', 'summon', 'bleed', 'bleedTime', 'bleedStacks', 'bleedEvery', 'confuseTime', 'lure', 'shield', 'burst', 'burstDamage', 'burstBleed', 'burstBleedTime', 'burstCooldown', 'filter', 'filterTime', 'areaDps', 'poison', 'poisonTime', 'poisonMiss', 'areaPoison', 'trapRange', 'trapDamage', 'trapRadius', 'trapScatter', 'trapBleed', 'mend', 'selfShield', 'shotDamage', 'shotRate', 'shotRange', 'hypno', 'hypnoPause', 'energyBoost', 'energyBoostRadius', 'stick', 'stickChance', 'ghostEvery', 'ghostRange', 'ghostBlind', 'stun', 'stunChance', 'trapStun', 'pull', 'spreadDps', 'spreadEvery', 'burn', 'burnTime'];
  const TILE_MAPS = ['dpsMult', 'slowMult', 'resist'];
  const TILE_BOOL = ['dpsFlyers', 'slowFlyers', 'blindFlyers', 'hypnoFlyers', 'hypnoKeep', 'areaDpsFlyers', 'poisonFlyers', 'blocksFlyers', 'discountTiles', 'discountNeedsFlow', 'flow', 'mimic', 'lureFlyers', 'discountExact'];

  function takeSnapshots() {
    if (snaps) return;
    snaps = dict();
    builtinMinionIds = Object.keys(EL.MINIONS || {});
    for (const id of baseIds()) {
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
      if (!d) continue;
      const f = EL.MAGE_FORMS && EL.MAGE_FORMS[id];
      let minion = null;
      for (const mid of builtinMinionIds) {
        const m = EL.MINIONS[mid];
        if (!minion && m && m.element === id) {
          minion = { id: mid, name: m.name || mid, target: normTarget(m.target) || 'any', flying: !!m.flying, boss: !!m.boss, phases: !!m.phases };
          for (const k of MINION_NUM) minion[k] = m[k] !== undefined ? m[k] : mlim(k).default;
          minion.deathSpawn = normSpawn(m.deathSpawn);
        }
      }
      snaps[id] = {
        power: d.power, unlock: d.unlock || 0, desc: d.desc || '',
        tower: f ? clone(f) : null, tile: d.tile ? clone(d.tile) : null, minion
      };
    }
  }
  // Effective snapshot value of a tower key (absent = neutral value).
  function snapTower(s, k) {
    const t = s.tower || {};
    if (t[k] !== undefined) return t[k];
    if (k === 'hitsAir') return true;
    if (k === 'lob' || k === 'inert' || k === 'cloud' || k === 'nova' || k === 'strike') return false;
    if (k === 'pushDir') return 'away';
    if (k === 'airBonus' || k === 'bleedStacks') return 1;
    return 0;
  }
  function snapTile(s, k) {
    const t = s.tile || {};
    if (t[k] !== undefined) return t[k];
    if (k === 'pushDir') return 'away';
    if (k === 'summonOnly') return '';
    if (k === 'burstCooldown' || k === 'shotRate') return 1000;
    if (k === 'spreadEvery') return 3000;   // v99
    if (k === 'fakeAs') return '';
    if (k === 'pushFlyers' || k === 'trapFlyers') return true;
    if (k === 'discountFor') return 'water';
    if (k === 'passBy') return [];
    if (TILE_MAPS.indexOf(k) >= 0) return {};
    if (TILE_BOOL.indexOf(k) >= 0) return false;
    if (k === 'name' || k === 'desc') return '';
    return 0;
  }
  // v37: a stored number that is not a valid number is ignored (the element keeps its built-in value).
  const numOk = (v) => isFinite(typeof v === 'number' ? v : parseFloat(v));
  // Turn a def (shape of get()) into a minimal override against the snapshot, or a failure string.
  function sanitizeBase(id, raw) {
    const s = snaps && snaps[id];
    if (!s) return 'Unknown base element';
    if (!raw || typeof raw !== 'object') return 'Not a definition';
    const ov = {};
    for (const k of ['power', 'unlock']) {
      if (raw[k] === undefined || !numOk(raw[k]) || same(raw[k], s[k])) continue;
      const v = clampNum(k, raw[k]);
      if (v !== s[k]) ov[k] = v;
    }
    if (typeof raw.desc === 'string') {
      const v = raw.desc.slice(0, 80);
      if (v !== s.desc) ov.desc = v;
    }
    if (raw.tower && typeof raw.tower === 'object') {
      if (!s.tower) return id + ' has no tower';
      const t = raw.tower, out = {};
      if (t.pushDir !== undefined && pushDirs().indexOf(t.pushDir) < 0) return 'Bad tower pushDir';
      for (const k of TOWER_KEYS) {
        if (t[k] === undefined || !numOk(t[k]) || same(t[k], snapTower(s, k))) continue;
        const v = clampNum(k, t[k]);
        if (v !== snapTower(s, k)) out[k] = v;
      }
      for (const k of BOOLS) {
        if (t[k] !== undefined && !!t[k] !== snapTower(s, k)) out[k] = !!t[k];
      }
      if (t.pushDir !== undefined && t.pushDir !== snapTower(s, 'pushDir')) out.pushDir = t.pushDir;
      if (Object.keys(out).length) ov.tower = out;
    }
    if (raw.tile && typeof raw.tile === 'object') {
      if (!s.tile) return id + ' has no tile';
      const t = raw.tile, out = {};
      if (t.kind !== undefined && t.kind !== s.tile.kind) return 'Tile kind cannot be changed';
      if (t.pushDir !== undefined && pushDirs().indexOf(t.pushDir) < 0) return 'Bad tile pushDir';
      if (typeof t.name === 'string' && t.name.trim()) {
        const v = t.name.trim().slice(0, 24);
        if (v !== snapTile(s, 'name')) out.name = v;
      }
      if (typeof t.desc === 'string') {
        const v = t.desc.slice(0, 80);
        if (v !== snapTile(s, 'desc')) out.desc = v;
      }
      for (const k of TILE_NUM) {
        if (t[k] === undefined || !numOk(t[k]) || same(t[k], snapTile(s, k))) continue;
        if (k === 'slow' && s.tile.kind === 'block') continue;
        const v = tclamp(k, t[k]);
        if (v !== snapTile(s, k)) out[k] = v;
      }
      for (const k of TILE_MAPS) {
        if (!t[k] || typeof t[k] !== 'object') continue;
        const v = multMap(t[k]);
        if (!same(v, snapTile(s, k))) out[k] = v;
      }
      if (t.passBy !== undefined) {
        const ids = elementIds();
        const v = idList(t.passBy).filter(x => ids.indexOf(x) >= 0);
        if (!same(v, snapTile(s, 'passBy'))) out.passBy = v;
      }
      for (const k of TILE_BOOL.concat(['pushFlyers', 'trapFlyers'])) {
        if (t[k] !== undefined && !!t[k] !== snapTile(s, k)) out[k] = !!t[k];
      }
      if (t.pushDir !== undefined && t.pushDir !== snapTile(s, 'pushDir')) out.pushDir = t.pushDir;
      if (t.summonOnly !== undefined) {
        const v = normSummonOnly(t.summonOnly);
        if (v !== snapTile(s, 'summonOnly')) out.summonOnly = v;
      }
      if (t.discountFor !== undefined && discountForOk(t.discountFor)) {
        const v = discountForId(t.discountFor);
        if (!same(v, snapTile(s, 'discountFor'))) out.discountFor = v;
      }
      if (Object.keys(out).length) ov.tile = out;
    }
    if (raw.minion && typeof raw.minion === 'object') {
      if (!s.minion) return id + ' has no minion';
      const t = raw.minion, out = {};
      if (t.target !== undefined && MINION_TARGETS.indexOf(normTarget(t.target)) < 0) return 'Bad minion target';
      if (typeof t.name === 'string' && t.name.trim()) {
        const v = t.name.trim().slice(0, 24);
        if (v !== s.minion.name) out.name = v;
      }
      for (const k of MINION_NUM) {
        if (t[k] === undefined || !numOk(t[k]) || same(t[k], s.minion[k])) continue;
        const v = mclamp(k, t[k]);
        if (v !== s.minion[k]) out[k] = v;
      }
      for (const k of ['flying', 'boss', 'phases']) {
        if (t[k] !== undefined && !!t[k] !== !!s.minion[k]) out[k] = !!t[k];
      }
      if (t.target !== undefined && normTarget(t.target) !== s.minion.target) out.target = normTarget(t.target);
      if (t.deathSpawn !== undefined && normSpawn(t.deathSpawn) !== s.minion.deathSpawn) out.deathSpawn = normSpawn(t.deathSpawn);
      if (Object.keys(out).length) ov.minion = out;
    }
    return ov;
  }
  // Sanitize a whole { id: def } map leniently (stored data / shipped data). Bad entries are dropped.
  function sanitizeMap(m) {
    const out = dict();
    if (!m || typeof m !== 'object') return out;
    for (const id in m) {
      if (!snaps || !snaps[id]) continue;
      const r = sanitizeBase(id, m[id]);
      if (typeof r === 'object') out[id] = r;
    }
    return out;
  }
  function builtInBase() { return sanitizeMap(EL.BASE_ELEMENT_OVERRIDES); }
  // v20: a stored override is laid field by field over the shipped one (tower/tile/minion per key). An EMPTY stored
  // entry still means "config.js default" and switches the shipped override off for that id (resetBase).
  function effectiveBase() {
    const out = builtInBase();
    if (baseStored) for (const id in baseStored) {
      const st = baseStored[id];
      if (!Object.keys(st).length || !out[id]) { out[id] = st; continue; }
      const m = clone(out[id]);
      for (const k of Object.keys(st)) {
        if (SECTIONS.indexOf(k) >= 0 && isObj(st[k]) && isObj(m[k])) Object.assign(m[k], clone(st[k]));
        else m[k] = clone(st[k]);
      }
      // Values pinned to the config.js default (stored so they beat a shipped value) are not overrides.
      const r = sanitizeBase(id, m);
      out[id] = typeof r === 'object' ? r : m;
    }
    return out;
  }
  // Convert a minimal-vs-config.js override (what saveBase/import sanitize to) into what is stored: only the
  // fields that differ from the shipped override, plus config.js values pinned where the shipped one set something else.
  function toStoredBase(id, ov) {
    const s = snaps[id], sh = builtInBase()[id] || {};
    const out = {};
    const val = (sec, k) => (ov[sec] && ov[sec][k] !== undefined ? ov[sec][k] : null);
    for (const k of ['power', 'unlock', 'desc']) {
      const mine = ov[k] !== undefined ? ov[k] : s[k];
      const theirs = sh[k] !== undefined ? sh[k] : s[k];
      if (!same(mine, theirs)) out[k] = mine;
    }
    const snapOf = { tower: snapTower, tile: snapTile, minion: (sn, k) => sn.minion && sn.minion[k] };
    for (const sec of SECTIONS) {
      const keys = Object.keys(Object.assign({}, ov[sec] || {}, sh[sec] || {}));
      const sub = {};
      for (const k of keys) {
        const mine = val(sec, k) !== null ? ov[sec][k] : snapOf[sec](s, k);
        const theirs = sh[sec] && sh[sec][k] !== undefined ? sh[sec][k] : snapOf[sec](s, k);
        if (mine !== undefined && !same(mine, theirs)) sub[k] = clone(mine);
      }
      if (Object.keys(sub).length) out[sec] = sub;
    }
    return out;
  }
  // sanitizeMap drops values equal to config.js; stored values that pin config.js over a shipped value must survive.
  function sanitizeStoredBase(m) {
    const out = sanitizeMap(m);
    const sh = builtInBase();
    for (const id in out) {
      const raw = m[id], s = snaps[id];
      if (!sh[id] || !Object.keys(out[id]).length) continue;
      for (const k of ['power', 'unlock', 'desc']) {
        if (sh[id][k] !== undefined && out[id][k] === undefined && typeof raw[k] === typeof s[k] && same(raw[k], s[k])) out[id][k] = s[k];
      }
      for (const sec of SECTIONS) {
        const shs = sh[id][sec];
        if (!shs || !isObj(raw[sec]) || !s[sec]) continue;
        for (const k of Object.keys(shs)) {
          if (out[id][sec] && out[id][sec][k] !== undefined) continue;
          const sv = sec === 'tower' ? snapTower(s, k) : sec === 'tile' ? snapTile(s, k) : s.minion[k];
          if (raw[sec][k] !== undefined && same(raw[sec][k], sv)) { out[id][sec] = out[id][sec] || {}; out[id][sec][k] = clone(sv); }
        }
      }
    }
    return out;
  }
  function readBase() {
    try {
      const raw = window.localStorage.getItem(BASE_STORAGE_KEY);
      if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) return sanitizeStoredBase(o); }
      return null;
    } catch (e) { return memBase ? sanitizeStoredBase(memBase) : null; }
  }
  function writeBase() {
    memBase = baseStored;
    try {
      if (baseStored) window.localStorage.setItem(BASE_STORAGE_KEY, JSON.stringify(baseStored));
      else window.localStorage.removeItem(BASE_STORAGE_KEY);
    } catch (e) { /* in memory only */ }
  }
  function wipeObj(o) { for (const k of Object.keys(o)) delete o[k]; }
  // Restore snapshots, then lay the effective overrides on top. All in place.
  function applyBase() {
    if (!snaps) return;
    const eff = effectiveBase();
    for (const id in snaps) {
      const s = snaps[id], d = EL.ELEMENT_DEFS[id];
      if (!d) continue;
      const ov = eff[id] || {};
      d.power = ov.power !== undefined ? ov.power : s.power;
      d.unlock = ov.unlock !== undefined ? ov.unlock : s.unlock;
      d.desc = ov.desc !== undefined ? ov.desc : s.desc;
      if (s.tower) {
        let f = EL.MAGE_FORMS[id];
        if (!f) f = EL.MAGE_FORMS[id] = {};
        wipeObj(f);
        Object.assign(f, clone(s.tower), ov.tower || {});
        f.desc = d.desc;
      }
      if (s.tile) {
        if (!d.tile) d.tile = {};
        wipeObj(d.tile);
        Object.assign(d.tile, clone(s.tile), clone(ov.tile || {}));
        d.tile.kind = s.tile.kind;
      }
      if (s.minion) d.minion = Object.assign(clone(s.minion), clone(ov.minion || {}));
    }
    // Derived compound costs and EL.MINIONS depend on the base values just laid down.
    if (typeof Tech !== 'undefined') Tech.registerAll(lastScene);
  }
  // get()-shaped view of a base element from a source { power, unlock, desc, tower, tile }.
  function baseShape(id, src, modified) {
    const s = snaps && snaps[id];
    let tower = null, tile = null;
    const minion = src.minion ? clone(src.minion) : null;
    if (src.tower) {
      tower = clone(src.tower);
      for (const k of TOWER_KEYS) if (tower[k] === undefined) tower[k] = s ? snapTower(s, k) : 0;
      for (const k of BOOLS) if (tower[k] === undefined) tower[k] = s ? snapTower(s, k) : false;
      tower.pushDir = normDir(tower.pushDir);
    }
    if (src.tile) {
      tile = clone(src.tile);
      if (tile.push === undefined) tile.push = 0;
      if (tile.blind === undefined) tile.blind = 0;
      tile.blindFlyers = !!tile.blindFlyers;
      tile.hypnoFlyers = !!tile.hypnoFlyers;
      tile.hypnoKeep = !!tile.hypnoKeep;
      tile.lureFlyers = !!tile.lureFlyers;
      tile.areaDpsFlyers = !!tile.areaDpsFlyers;
      tile.poisonFlyers = !!tile.poisonFlyers;
      if (tile.blindChance === undefined) tile.blindChance = 0;
      tile.blocksFlyers = !!tile.blocksFlyers;
      if (tile.discount === undefined) tile.discount = 0;
      if (tile.discountRadius === undefined) tile.discountRadius = 0;
      tile.discountFor = discountForId(tile.discountFor);
      tile.discountTiles = !!tile.discountTiles;
      tile.discountExact = !!tile.discountExact;   // v99
      for (const k of ['area', 'thorns', 'energy', 'heal', 'summon', 'bleed', 'bleedTime', 'confuseTime', 'lure', 'shield', 'burst', 'burstDamage', 'burstBleed', 'burstBleedTime', 'filter', 'filterTime', 'areaDps', 'poison', 'poisonTime', 'poisonMiss', 'areaPoison', 'trapRange', 'trapDamage', 'trapRadius', 'trapScatter', 'trapBleed', 'mend', 'selfShield', 'shotDamage', 'shotRate', 'shotRange', 'hypno', 'hypnoPause', 'energyBoost', 'energyBoostRadius', 'stick', 'stickChance', 'ghostEvery', 'ghostRange', 'ghostBlind', 'stun', 'stunChance', 'trapStun', 'pull', 'spreadDps', 'burn', 'burnTime']) if (tile[k] === undefined) tile[k] = 0;
      if (tile.burstCooldown === undefined) tile.burstCooldown = 1000;
      if (tile.shotRate === undefined) tile.shotRate = 1000;
      if (tile.spreadEvery === undefined) tile.spreadEvery = 3000;   // v99
      tile.fakeAs = normFakeAs(tile.fakeAs);
      tile.mimic = !!tile.mimic;
      if (tile.bleedStacks === undefined) tile.bleedStacks = 1;
      if (tile.bleedEvery === undefined) tile.bleedEvery = 1000;
      tile.flow = !!tile.flow;
      tile.discountNeedsFlow = !!tile.discountNeedsFlow;
      tile.pushDir = normDir(tile.pushDir);
      tile.summonOnly = normSummonOnly(tile.summonOnly);
      if (tile.pushFlyers === undefined) tile.pushFlyers = true;
      if (tile.trapFlyers === undefined) tile.trapFlyers = true;
    }
    return {
      id, name: (EL.ELEMENT_DEFS[id] && EL.ELEMENT_DEFS[id].name) || id, base: true,
      color: hex((EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[id]) || 0xffffff), recipe: null, alt: [],
      power: src.power, unlock: src.unlock || 0, desc: src.desc || '',
      strongVs: EL.BEATS && EL.BEATS[id] ? [EL.BEATS[id]] : [],
      weakVs: EL.weakTo && EL.weakTo(id) ? [EL.weakTo(id)] : [],
      tower, tile, minion, tier: 0, modified: !!modified
    };
  }
  function exportBase() {
    const eff = effectiveBase(), out = {};
    for (const id in eff) if (Object.keys(eff[id]).length) out[id] = eff[id];
    return out;
  }
  function liveBase(id) {
    const d = EL.ELEMENT_DEFS[id] || {};
    return { power: d.power, unlock: d.unlock || 0, desc: d.desc || '', tower: EL.MAGE_FORMS && EL.MAGE_FORMS[id] || null, tile: d.tile || null, minion: d.minion || null };
  }
  function isModified(id) {
    const o = effectiveBase()[id];
    return !!(o && Object.keys(o).length);
  }

  let minionSig = dict();        // minion id -> texture signature
  // ---- Derived compound costs (v15) ----
  function towerCost(id, depth) {
    const c = compounds[id];
    if (c && (depth || 0) < 32) {
      if (own(memo.tc, id)) return memo.tc[id];
      // v42: a recipe-less compound is priced by its stored power
      const v = Array.isArray(c.recipe) ? c.recipe.reduce((a, r) => a + towerCost(r, (depth || 0) + 1), 0) : (Number(c.power) || 0);
      memo.tc[id] = v;
      return v;
    }
    const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
    return (d && d.power) || 0;
  }
  function tileCost(id, depth) {
    const c = compounds[id];
    if (c && (depth || 0) < 32) {
      if (!c.tile) return towerCost(id, 0);
      if (own(memo.lc, id)) return memo.lc[id];
      const v = Array.isArray(c.recipe) ? c.recipe.reduce((a, r) => a + tileCost(r, (depth || 0) + 1), 0) : towerCost(id, 0);
      memo.lc[id] = v;
      return v;
    }
    const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
    if (!d) return 0;
    return (d.tile ? d.tile.power : d.power) || 0;
  }
  function derivedTower(id) { return towerCost(id, 0); }
  function derivedTile(id) { return compounds[id] && compounds[id].tile ? tileCost(id, 0) : 0; }
  function compoundView(id, tier) {
    const v = JSON.parse(JSON.stringify(compounds[id]));
    v.power = derivedTower(id);
    if (v.tile) v.tile.power = derivedTile(id);
    v.base = false; v.tier = tier;
    return v;
  }

  const Tech = {
    STORAGE_KEY,
    BASE_STORAGE_KEY,

    init() {
      takeSnapshots();
      builtIn = Array.isArray(EL.CUSTOM_ELEMENTS) ? JSON.parse(JSON.stringify(EL.CUSTOM_ELEMENTS)) : [];
      const map = loadBuiltIns();
      const pristine = loadBuiltIns();
      const stored = readStore();
      let dropped = false;
      userDeleted = dict();
      if (stored) {
        const biKey = dict();
        for (const id in map) biKey[id] = allPairs(map[id]).map(pairKey);
        const kept = [];
        for (const s of stored) {
          if (!s || typeof s.id !== 'string' || reserved(s.id.trim())) { dropped = true; continue; }
          const retired = RETIRED.indexOf(s.id) >= 0;
          if (s.deleted) {
            if (retired || s.by !== 'user') { dropped = true; continue; }   // legacy markers are ignored
            delete map[s.id];
            userDeleted[s.id] = true;
            continue;
          }
          if (!s.edited && (retired || (biKey[s.id] !== undefined))) { dropped = true; continue; }
          let n;
          try {
            if (isObj(s.patch)) {
              if (pristine[s.id]) n = normalize(Object.assign(applyPatch(pristine[s.id], s.patch), { id: s.id }));
              else {
                // Its built-in is gone: keep only a complete definition.
                const full = Object.assign({}, s.patch, { id: s.id });
                if (typeof full.name !== 'string' || (full.recipe !== null && (!Array.isArray(full.recipe) || full.recipe.length !== 2))) { dropped = true; continue; }
                n = normalize(full);
                dropped = true;
              }
            } else {
              n = normalize(s);
              if (pristine[s.id]) dropped = true;   // legacy whole copy: rewritten as a patch below
            }
          } catch (e) { dropped = true; continue; }
          if (!n.id || reserved(n.id)) { dropped = true; continue; }
          const keys = allPairs(n).map(pairKey);
          let clash = false;
          for (const id in biKey) if (id !== n.id && biKey[id].some(k => keys.indexOf(k) >= 0)) clash = true;
          if (clash) { dropped = true; continue; }
          map[n.id] = n;
          kept.push(n.id);
        }
        settle(map);
        for (const id of kept) if (!map[id]) dropped = true;
      } else settle(map);
      for (const id in loadBuiltIns()) {
        if (!map[id] && !userDeleted[id]) console.warn('[techtree] built-in compound "' + id + '" failed validation and is unavailable');
      }
      compounds = map;
      clearMemo();
      if (dropped) writeStore();
      baseStored = readBase();
      this.registerAll();
      applyBase();
    },

    registerAll(scene) {
      clearMemo();
      if (scene) lastScene = scene;
      const sc = scene || null;
      EL.ELEMENT_DEFS = EL.ELEMENT_DEFS || {};
      EL.MAGE_FORMS = EL.MAGE_FORMS || {};
      EL.ELEMENT_COLORS = EL.ELEMENT_COLORS || {};
      EL.ELEMENT_NAMES = EL.ELEMENT_NAMES || {};
      for (const id in registered) {
        if (!compounds[id]) {
          delete EL.ELEMENT_DEFS[id]; delete EL.MAGE_FORMS[id];
          delete EL.ELEMENT_COLORS[id]; delete EL.ELEMENT_NAMES[id];
          delete registered[id];
        }
      }
      for (const id in compounds) {
        const d = compounds[id];
        const tile = d.tile ? JSON.parse(JSON.stringify(d.tile)) : undefined;
        if (tile) tile.power = derivedTile(id);
        EL.ELEMENT_DEFS[id] = {
          name: d.name, category: 'element', compound: true, recipe: Array.isArray(d.recipe) ? d.recipe.slice() : null, alt: (d.alt || []).map(p => p.slice()),
          power: derivedTower(id), unlock: d.unlock, desc: d.desc,
          strongVs: d.strongVs.slice(), weakVs: d.weakVs.slice(),
          tile
        };
        if (d.minion) EL.ELEMENT_DEFS[id].minion = JSON.parse(JSON.stringify(d.minion));
        if (d.tower) EL.MAGE_FORMS[id] = towerForm(d); else delete EL.MAGE_FORMS[id];
        EL.ELEMENT_COLORS[id] = colorNum(d.color);
        EL.ELEMENT_NAMES[id] = d.name;
        const sig = d.color + '|' + (d.tile ? d.tile.kind : '');
        if (sc && typeof EL.makeElementTextures === 'function') {
          const have = sc.textures && sc.textures.exists && sc.textures.exists('tower_' + id);
          if (!have || registered[id] !== sig) {
            try { EL.makeElementTextures(sc, id, colorNum(d.color), d.tile ? d.tile.kind : undefined); } catch (e) { /* ignore */ }
          }
          registered[id] = sig;
        } else if (registered[id] === undefined) {
          registered[id] = null;
        }
      }
      // Minions: rebuild EL.MINIONS from every element. Built-in ids are never deleted.
      EL.MINIONS = EL.MINIONS || {};
      for (const mid of Object.keys(EL.MINIONS)) if (builtinMinionIds.indexOf(mid) < 0) delete EL.MINIONS[mid];
      for (const elId in EL.ELEMENT_DEFS) {
        const ed = EL.ELEMENT_DEFS[elId], m = ed && ed.minion;
        if (!m || !m.id) continue;
        EL.MINIONS[m.id] = Object.assign({}, m, { element: elId, category: 'minion', reward: 0 });
        const tid = 'enemy_' + m.id;
        const col = (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[elId]) || 0xcccccc;
        const sig = col + '|' + m.size + '|' + !!m.flying;
        const builtin = builtinMinionIds.indexOf(m.id) >= 0;
        if (sc && typeof EL.makeMinionTexture === 'function') {
          const have = sc.textures && sc.textures.exists && sc.textures.exists(tid);
          if (!have || (!builtin && !(EL.hasDrawnMinion && EL.hasDrawnMinion(m.id)) && minionSig[m.id] !== undefined && minionSig[m.id] !== sig)) {
            try {
              if (have && sc.textures.remove) sc.textures.remove(tid);
              EL.makeMinionTexture(sc, m.id, col, m.size, !!m.flying);
            } catch (e) { /* ignore */ }
          }
          minionSig[m.id] = sig;
        } else if (minionSig[m.id] === undefined) {
          minionSig[m.id] = builtin ? sig : undefined;
        }
      }
      // v103: at run time a minion that no longer exists is never left behind
      for (const mid in EL.MINIONS) {
        const m = EL.MINIONS[mid];
        if (m.deathSpawn && !own(EL.MINIONS, m.deathSpawn)) m.deathSpawn = '';
      }
    },

    // Price of a compound, explained: { tower: { total, parts: [{id, cost}] }, tile: { total, parts } | null }.
    // Base elements: tower = { total: power, parts: [] }, tile = their tile power (or null).
    costBreakdown(id) {
      const c = compounds[id];
      if (!c) {
        const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
        if (!d) return null;
        return { tower: { total: d.power || 0, parts: [] }, tile: d.tile ? { total: d.tile.power || 0, parts: [] } : null };
      }
      const parts = (fn) => recOf(c).map(r => ({ id: r, cost: fn(r, 0) }));
      const tp = parts(towerCost);
      const out = { tower: { total: tp.reduce((a, p) => a + p.cost, 0), parts: tp }, tile: null };
      if (c.tile) {
        const lp = parts(tileCost);
        out.tile = { total: lp.reduce((a, p) => a + p.cost, 0), parts: lp };
      }
      return out;
    },

    list() {
      const out = [];
      for (const id of baseIds()) {
        if (!EL.ELEMENT_DEFS[id]) continue;
        out.push(baseShape(id, liveBase(id), isModified(id)));
      }
      for (const id in compounds) out.push(compoundView(id, this.tier(id)));
      return out;
    },

    get(id) {
      if (compounds[id]) return compoundView(id, this.tier(id));
      return this.list().find(d => d.id === id) || null;
    },

    // ---- base elements ----
    isBaseModified(id) { return isModified(id); },

    baseDefault(id) {
      const s = snaps && snaps[id];
      return s ? baseShape(id, s, false) : null;
    },

    // def has the shape of get(id). Stores only what differs from the untouched config.
    saveBase(def) {
      if (!def || typeof def.id !== 'string' || !snaps || !snaps[def.id]) return 'Unknown base element';
      const r = sanitizeBase(def.id, def);
      if (typeof r === 'string') return r;
      const ds = r.minion && r.minion.deathSpawn;
      if (ds && !knownMinion(ds, compounds)) return 'Unknown deathSpawn minion "' + ds + '"';
      this._setBase(def.id, toStoredBase(def.id, r), true);
      return true;
    },

    resetBase(id) {
      if (!snaps || !snaps[id]) return true;
      this._setBase(id, {});
      return true;
    },

    // dropEmpty: ov is already a diff against the shipped override, so empty = "same as shipped" (store nothing).
    // Otherwise (resetBase) an empty entry stays when a shipped override exists, so "config.js default" beats it.
    _setBase(id, ov, dropEmpty) {
      const empty = !Object.keys(ov).length;
      const shipped = builtInBase()[id];
      baseStored = baseStored || {};
      if (empty && (dropEmpty || !shipped)) delete baseStored[id]; else baseStored[id] = ov;
      if (!Object.keys(baseStored).length) baseStored = null;
      writeBase();
      applyBase();
    },

    combine(a, b) {
      if (!a || !b) return null;
      const key = pairKey([a, b]);
      for (const id in compounds) if (allPairs(compounds[id]).some(p => pairKey(p) === key)) return id;
      return null;
    },

    // v17: every element id in the recipe tree of `id` (compounds and bases), including `id` itself.
    lineage(id) {
      const out = [];
      const walk = (x, depth) => {
        if (depth > 32 || typeof x !== 'string' || !x || out.indexOf(x) >= 0) return;
        out.push(x);
        const d = own(compounds, x) ? compounds[x] : null;
        if (d) for (const r of recOf(d)) walk(r, depth + 1);
      };
      walk(id, 0);
      return out;
    },

    // Base element ids found in the recipe tree of `id` (base id -> [id]).
    ancestry(id) {
      const go = (x, depth) => {
        if (!x || typeof x !== 'string') return [];
        const d = own(compounds, x) ? compounds[x] : null;
        if (!d || depth > 32) return [x];
        if (own(memo.anc, x)) return memo.anc[x];
        const out = [];
        if (!Array.isArray(d.recipe)) return [x];
        for (const r of d.recipe) for (const y of go(r, depth + 1)) if (out.indexOf(y) < 0) out.push(y);
        memo.anc[x] = out;
        return out;
      };
      return go(id, 0).slice();
    },

    tier(id, depth) {
      depth = depth || 0;
      const d = own(compounds, id) ? compounds[id] : null;
      if (!d || depth > 32) return 1;   // v28: base elements are tier 1 (also the cycle guard)
      if (own(memo.tier, id)) return memo.tier[id];
      const v = !Array.isArray(d.recipe) ? (d.tier || 3) : 1 + Math.max(this.tier(d.recipe[0], depth + 1), this.tier(d.recipe[1], depth + 1));
      memo.tier[id] = v;
      return v;
    },

    // true | reason. Numbers outside limits are rejected (save() clamps first).
    validate(def) {
      const map = Object.assign(dict(), compounds);
      if (def && typeof def.id === 'string') delete map[def.id];
      return check(def, map);
    },

    save(def) {
      const n = normalize(def);
      const r = this.validate(n);
      if (r !== true) return r;
      compounds[n.id] = n;
      dropLostSpawns(compounds);   // its minion may have been renamed or removed
      clearMemo();
      delete userDeleted[n.id];
      writeStore();
      this.registerAll(lastScene);
      return true;
    },

    remove(id) {
      if (!compounds[id]) return isBase(id) ? 'Base elements cannot be removed' : 'Unknown element';
      for (const oid in compounds) {
        if (oid !== id && allPairs(compounds[oid]).some(p => p.indexOf(id) >= 0)) return compounds[oid].name + ' uses it as an ingredient';
      }
      delete compounds[id];
      dropLostSpawns(compounds);
      clearMemo();
      if (loadBuiltIns()[id]) userDeleted[id] = true;
      for (const oid in compounds) {
        compounds[oid].strongVs = compounds[oid].strongVs.filter(v => v !== id);
        compounds[oid].weakVs = compounds[oid].weakVs.filter(v => v !== id);
      }
      writeStore();
      this.registerAll(lastScene);
      return true;
    },

    // v20: the full effective set (what "Save to game" sends and exportText prints).
    gameData() {
      const arr = [];
      for (const id in compounds) arr.push(clone(compounds[id]));
      return { elements: arr, baseOverrides: clone(exportBase()) };
    },

    // Ids with browser-only (stored) changes: compounds that differ from, or were added/deleted against, the
    // built-ins, and base elements that have a stored override.
    changedIds() {
      const out = [];
      const add = id => { if (out.indexOf(id) < 0) out.push(id); };
      const bi = loadBuiltIns();
      for (const id in compounds) if (!bi[id] || Object.keys(diffDef(bi[id], compounds[id])).length) add(id);
      for (const id in userDeleted) add(id);
      if (baseStored) for (const id in baseStored) add(id);
      return out;
    },

    // Drop every browser-only change and show the built-ins. adopt=true first makes the currently loaded data the
    // built-ins (use after "Save to game", when the files already hold the same values).
    clearLocalChanges(adopt) {
      if (adopt) {
        const g = this.gameData();
        EL.CUSTOM_ELEMENTS = g.elements;
        EL.BASE_ELEMENT_OVERRIDES = g.baseOverrides;
      }
      clearStore();
      userDeleted = dict();
      baseStored = null;
      writeBase();
      this.init();
      return true;
    },

    exportText() {
      const g = this.gameData();
      return '// custom-elements.js — OWNER: base-builder (data exported from Dev Mode)\n' +
        '// Built-in compound elements. Dev Mode > Export produces this whole file\'s content.\n' +
        'window.EL = window.EL || {};\n' +
        'EL.CUSTOM_ELEMENTS = ' + JSON.stringify(g.elements, null, 2) + ';\n' +
        '// Edited base elements (only the fields that differ from config.js).\n' +
        'EL.BASE_ELEMENT_OVERRIDES = ' + JSON.stringify(g.baseOverrides, null, 2) + ';\n';
    },

    // Accepts a JSON array, or the exported file text. Replaces the whole set; all-or-nothing.
    importJSON(text) {
      let src = String(text == null ? '' : text).trim();
      let baseText = null;
      const bm = src.match(/EL\.BASE_ELEMENT_OVERRIDES\s*=\s*/);
      if (bm) {
        baseText = src.slice(bm.index + bm[0].length).replace(/;\s*$/, '');
        src = src.slice(0, bm.index).replace(/(\n[ \t]*\/\/[^\n]*)+\s*$/, '').trim();
      }
      let baseObj = null;
      if (baseText !== null) {
        try { baseObj = JSON.parse(baseText); } catch (e) { return 'Base overrides are not valid JSON'; }
        if (!baseObj || typeof baseObj !== 'object' || Array.isArray(baseObj)) return 'Base overrides must be an object';
      }
      const m =src.match(/EL\.CUSTOM_ELEMENTS\s*=\s*([\s\S]*?);?\s*$/);
      if (m) src = m[1].replace(/;\s*$/, '');
      let arr;
      try { arr = JSON.parse(src); } catch (e) { return 'Not valid JSON'; }
      if (!Array.isArray(arr)) return 'Expected a JSON array';
      const map = dict();
      for (const raw of arr) {
        if (!raw || typeof raw.id !== 'string') return 'Every entry needs an id';
        if (reserved(raw.id.trim())) return 'Reserved id "' + raw.id.trim() + '"';
        if (raw.deleted) continue;
        const n = normalize(raw);
        if (map[n.id]) return 'Duplicate id "' + n.id + '"';
        map[n.id] = n;
      }
      prune(map);
      for (const id in map) {
        const rest = Object.assign(dict(), map);
        const r = check(map[id], rest);
        if (r !== true) return id + ': ' + r;
      }
      const oldCompounds = compounds;
      let newBase = null;
      if (baseObj) {
        compounds = map;   // base maps may mention the imported compounds
        clearMemo();
        newBase = {};
        for (const id in baseObj) {
          if (!snaps || !snaps[id]) { compounds = oldCompounds; clearMemo(); return 'Base overrides: "' + id + '" is not a base element'; }
          const r = sanitizeBase(id, baseObj[id]);
          if (typeof r === 'string') { compounds = oldCompounds; clearMemo(); return id + ': ' + r; }
          if (Object.keys(r).length) newBase[id] = r;
        }
        // Imported file is the whole truth: shipped overrides it omits are switched off.
        const shipped = builtInBase();
        for (const id in shipped) if (!newBase[id]) newBase[id] = {};
        for (const id in newBase) {
          if (!Object.keys(newBase[id]).length) continue;
          const st = toStoredBase(id, newBase[id]);
          if (Object.keys(st).length) newBase[id] = st; else delete newBase[id];
        }
        if (!Object.keys(newBase).length) newBase = null;
      }
      compounds = map;
      clearMemo();
      userDeleted = dict();
      { const bi = loadBuiltIns(); for (const id in bi) if (!map[id]) userDeleted[id] = true; }
      writeStore();
      if (baseObj) { baseStored = newBase; writeBase(); }
      this.registerAll(lastScene);
      applyBase();
      return true;
    },

    resetToBuiltIn() {
      clearStore();
      userDeleted = dict();
      baseStored = null;
      writeBase();
      compounds = loadBuiltIns();
      clearMemo();
      settle(compounds);
      clearMemo();
      this.registerAll(lastScene);
      applyBase();
    }
  };
  return Tech;
})();

EL.Tech.init();
