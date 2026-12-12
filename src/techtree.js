// techtree.js — OWNER: base-builder
// EL.Tech: compound elements (recipes of two elements), Dev Mode storage. See docs/DESIGN.md "v4".
window.EL = window.EL || {};

EL.Tech = (function () {
  const STORAGE_KEY = 'elemental-keep-techtree-v1';
  const ID_RE = /^[a-z0-9_]+$/;
  const BOOLS = ['hitsAir', 'lob'];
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
    chain: { min: 0, max: 6, step: 1, default: 0 },
    chainRange: { min: 0, max: 300, step: 5, default: 0 },
    minRange: { min: 0, max: 200, step: 5, default: 0 },
    hp: { min: 50, max: 1000, step: 10, default: 220 }
  };
  const NUM_KEYS = Object.keys(FALLBACK);
  const TOWER_KEYS = NUM_KEYS.filter(k => k !== 'power' && k !== 'unlock');

  let compounds = {};        // id -> normalized def (current, valid)
  let builtIn = [];          // snapshot of EL.CUSTOM_ELEMENTS
  let registered = {};       // id -> colour string used for textures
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
    mult: { min: 0, max: 3, step: 0.05, default: 1 }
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
  function boolKeys() { return (EL.TECH_BOOL && EL.TECH_BOOL.length ? Array.from(EL.TECH_BOOL) : BOOLS); }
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
      hp: tclamp('hp', t.hp),
      resist: multMap(t.resist),
      passBy: idList(t.passBy).filter(x => ids.indexOf(x) >= 0)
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
    }
    const id = typeof d.id === 'string' ? d.id.trim() : '';
    const name = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 24) : id;
    const tile = normTile(d.tile, name);
    const rec = Array.isArray(d.recipe) ? d.recipe.map(x => String(x)) : [];
    return {
      id, name, color: colorStr(d.color), recipe: rec,
      power: clampNum('power', d.power), unlock: clampNum('unlock', d.unlock),
      desc: typeof d.desc === 'string' ? d.desc.slice(0, 80) : '',
      strongVs: idList(d.strongVs), weakVs: idList(d.weakVs),
      tower, tile
    };
  }

  function exists(map, id) { return isBase(id) || !!map[id]; }

  // Does `id` appear in the ancestry of `from` (following recipes through map)?
  function reaches(map, from, id, seen) {
    if (from === id) return true;
    seen = seen || {};
    if (seen[from]) return false;
    seen[from] = true;
    const d = map[from];
    if (!d) return false;
    return d.recipe.some(r => reaches(map, r, id, seen));
  }

  function check(def, map) {
    if (!def || typeof def !== 'object') return 'Not a definition';
    const id = def.id;
    if (typeof id !== 'string' || !id) return 'Missing id';
    if (!ID_RE.test(id)) return 'Id must be lowercase letters, digits or _';
    if (id.length > 20) return 'Id is too long';
    if (isBase(id)) return 'Id "' + id + '" is a base element';
    if (typeof def.name !== 'string' || !def.name.trim()) return 'Missing name';
    if (!Array.isArray(def.recipe) || def.recipe.length !== 2) return 'Recipe needs exactly two ingredients';
    for (const r of def.recipe) {
      if (typeof r !== 'string' || !r) return 'Bad ingredient';
      if (r === id) return 'An element cannot be its own ingredient';
      if (!exists(map, r)) return 'Unknown ingredient "' + r + '"';
    }
    for (const r of def.recipe) if (reaches(map, r, id)) return 'Recipe makes a cycle';
    const key = def.recipe.slice().sort().join('+');
    for (const oid in map) {
      if (oid === id) continue;
      if (map[oid].recipe.slice().sort().join('+') === key) return 'Recipe already makes ' + map[oid].name;
    }
    for (const v of def.strongVs || []) if (v !== id && !exists(map, v)) return 'Unknown strongVs "' + v + '"';
    for (const v of def.weakVs || []) if (v !== id && !exists(map, v)) return 'Unknown weakVs "' + v + '"';
    if (typeof def.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(def.color)) return 'Colour must be like #aabbcc';
    for (const k of ['power', 'unlock']) {
      const v = def[k], l = lim(k);
      if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return k + ' must be ' + l.min + '-' + l.max;
    }
    const t = def.tower, tl = def.tile;
    const hasT = !!(t && typeof t === 'object'), hasL = !!(tl && typeof tl === 'object');
    if (!hasT && !hasL) return 'Needs a tower or a tile';
    if (hasT) for (const k of TOWER_KEYS) {
      const v = t[k], l = lim(k);
      if (v === undefined) continue;
      if (typeof v !== 'number' || !isFinite(v) || v < l.min || v > l.max) return k + ' must be ' + l.min + '-' + l.max;
    }
    if (hasL) {
      if (tl.kind !== 'terrain' && tl.kind !== 'block') return 'Tile kind must be terrain or block';
      for (const k of ['power', 'dps', 'slow', 'hp']) {
        const v = tl[k], l = tlim(k);
        if (v === undefined) continue;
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
    }
  }
  // Remove invalid definitions until the whole set is consistent.
  function settle(map) {
    prune(map);
    for (let i = 0; i < 64; i++) {
      let bad = null;
      for (const id in map) {
        const rest = Object.assign({}, map);
        const r = check(map[id], rest);
        if (r !== true) { bad = id; break; }
      }
      if (!bad) return;
      delete map[bad];
      prune(map);
    }
  }

  function readStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) return a; }
      return null;
    } catch (e) { return memStore; }
  }
  function writeStore() {
    const arr = [];
    for (const id in compounds) arr.push(compounds[id]);
    for (const b of builtIn) if (b && b.id && !compounds[b.id]) arr.push({ id: b.id, deleted: true });
    memStore = arr;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) { /* in memory only */ }
  }
  function clearStore() {
    memStore = null;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  }

  function loadBuiltIns() {
    const map = {};
    for (const b of builtIn) { const n = normalize(b); if (n.id) map[n.id] = n; }
    return map;
  }

  function towerForm(d) {
    const f = Object.assign({}, d.tower);
    f.name = d.name + ' Mage Tower';
    f.element = d.id;
    f.texture = 'tower_' + d.id;
    f.desc = d.desc;
    return f;
  }

  const Tech = {
    STORAGE_KEY,

    init() {
      builtIn = Array.isArray(EL.CUSTOM_ELEMENTS) ? JSON.parse(JSON.stringify(EL.CUSTOM_ELEMENTS)) : [];
      const map = loadBuiltIns();
      const stored = readStore();
      if (stored) {
        for (const s of stored) {
          if (!s || typeof s.id !== 'string') continue;
          if (s.deleted) delete map[s.id];
          else map[s.id] = normalize(s);
        }
      }
      settle(map);
      compounds = map;
      this.registerAll();
    },

    registerAll(scene) {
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
        EL.ELEMENT_DEFS[id] = {
          name: d.name, category: 'element', compound: true, recipe: d.recipe.slice(),
          power: d.power, unlock: d.unlock, desc: d.desc,
          strongVs: d.strongVs.slice(), weakVs: d.weakVs.slice(),
          tile: d.tile ? JSON.parse(JSON.stringify(d.tile)) : undefined
        };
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
    },

    list() {
      const out = [];
      for (const id of baseIds()) {
        const d = EL.ELEMENT_DEFS[id] || {};
        const f = EL.MAGE_FORMS && EL.MAGE_FORMS[id];
        out.push({
          id, name: d.name || id, base: true, color: hex(EL.ELEMENT_COLORS[id] || 0xffffff), recipe: null,
          power: d.power, unlock: d.unlock || 0, desc: d.desc || '',
          strongVs: EL.BEATS && EL.BEATS[id] ? [EL.BEATS[id]] : [],
          weakVs: EL.weakTo && EL.weakTo(id) ? [EL.weakTo(id)] : [],
          tower: f ? Object.assign({}, f) : null,
          tile: d.tile ? JSON.parse(JSON.stringify(d.tile)) : null, tier: 0
        });
      }
      for (const id in compounds) {
        out.push(Object.assign(JSON.parse(JSON.stringify(compounds[id])), { base: false, tier: this.tier(id) }));
      }
      return out;
    },

    get(id) {
      if (compounds[id]) return Object.assign(JSON.parse(JSON.stringify(compounds[id])), { base: false, tier: this.tier(id) });
      return this.list().find(d => d.id === id) || null;
    },

    combine(a, b) {
      if (!a || !b) return null;
      const key = [a, b].sort().join('+');
      for (const id in compounds) if (compounds[id].recipe.slice().sort().join('+') === key) return id;
      return null;
    },

    tier(id, depth) {
      depth = depth || 0;
      const d = compounds[id];
      if (!d || depth > 32) return 0;
      return 1 + Math.max(this.tier(d.recipe[0], depth + 1), this.tier(d.recipe[1], depth + 1));
    },

    // true | reason. Numbers outside limits are rejected (save() clamps first).
    validate(def) {
      const map = Object.assign({}, compounds);
      if (def && typeof def.id === 'string') delete map[def.id];
      return check(def, map);
    },

    save(def) {
      const n = normalize(def);
      const r = this.validate(n);
      if (r !== true) return r;
      compounds[n.id] = n;
      writeStore();
      this.registerAll(lastScene);
      return true;
    },

    remove(id) {
      if (!compounds[id]) return isBase(id) ? 'Base elements cannot be removed' : 'Unknown element';
      for (const oid in compounds) {
        if (oid !== id && compounds[oid].recipe.indexOf(id) >= 0) return compounds[oid].name + ' uses it as an ingredient';
      }
      delete compounds[id];
      for (const oid in compounds) {
        compounds[oid].strongVs = compounds[oid].strongVs.filter(v => v !== id);
        compounds[oid].weakVs = compounds[oid].weakVs.filter(v => v !== id);
      }
      writeStore();
      this.registerAll(lastScene);
      return true;
    },

    exportText() {
      const arr = [];
      for (const id in compounds) arr.push(compounds[id]);
      return '// custom-elements.js — OWNER: base-builder (data exported from Dev Mode)\n' +
        '// Built-in compound elements. Dev Mode > Export produces this whole file\'s content.\n' +
        'window.EL = window.EL || {};\n' +
        'EL.CUSTOM_ELEMENTS = ' + JSON.stringify(arr, null, 2) + ';\n';
    },

    // Accepts a JSON array, or the exported file text. Replaces the whole set; all-or-nothing.
    importJSON(text) {
      let src = String(text == null ? '' : text).trim();
      const m = src.match(/EL\.CUSTOM_ELEMENTS\s*=\s*([\s\S]*?);?\s*$/);
      if (m) src = m[1].replace(/;\s*$/, '');
      let arr;
      try { arr = JSON.parse(src); } catch (e) { return 'Not valid JSON'; }
      if (!Array.isArray(arr)) return 'Expected a JSON array';
      const map = {};
      for (const raw of arr) {
        if (!raw || typeof raw.id !== 'string') return 'Every entry needs an id';
        if (raw.deleted) continue;
        const n = normalize(raw);
        if (map[n.id]) return 'Duplicate id "' + n.id + '"';
        map[n.id] = n;
      }
      prune(map);
      for (const id in map) {
        const rest = Object.assign({}, map);
        const r = check(map[id], rest);
        if (r !== true) return id + ': ' + r;
      }
      compounds = map;
      writeStore();
      this.registerAll(lastScene);
      return true;
    },

    resetToBuiltIn() {
      clearStore();
      compounds = loadBuiltIns();
      settle(compounds);
      this.registerAll(lastScene);
    }
  };
  return Tech;
})();

EL.Tech.init();
