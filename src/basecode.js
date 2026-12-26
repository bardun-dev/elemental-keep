// basecode.js - OWNER: base-builder
// Base codes: share a base as text ("EK2:" + base64 of JSON) and build other bases for raids.
// Layout v2: { v:2, name, core:{level, element}, structures:[{t,dc,dr,lv,el}], tiles:[{el,dc,dr}] }
// with dc/dr relative to the Core's top-left cell. Old v1 / "EK1:" layouts (absolute cells on the old
// 20x13 grid, Core at c 8, r 4) are converted on decode. See docs/DESIGN.md "v12".
window.EL = window.EL || {};

EL.BaseCode = (function () {
  const PREFIX = 'EK2:';
  const OLD_PREFIX = 'EK1:';
  const OLD_CORE = { c: 8, r: 4 };
  // v60: the most a code holds. encode writes no more than this and decode reads no more.
  const MAX_STRUCTURES = 400;
  const MAX_TILES = 4000;

  function b64enc(str) {
    const utf8 = unescape(encodeURIComponent(str));
    if (typeof btoa === 'function') return btoa(utf8);
    return Buffer.from(utf8, 'binary').toString('base64');
  }
  function b64dec(b64) {
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    return decodeURIComponent(escape(bin));
  }

  // v60: longest code a full base of that size can make. Measured from the current ids, because Dev Mode
  // elements have no id length limit. 45 / 32 = the other characters of one structure / tile entry
  // (dc and dr up to 4 characters each); 1000 covers the header (name, Core line).
  function maxLen() {
    const longest = (map) => Object.keys(map || {}).reduce((n, id) => Math.max(n, id.length), 0);
    const el = longest(EL.ELEMENT_DEFS), st = longest(EL.STRUCTURES);
    const json = 1000 + 5 * el + MAX_STRUCTURES * (45 + st + el) + MAX_TILES * (32 + el);
    return PREFIX.length + Math.ceil(json * 1.1 / 3) * 4;   // base64, 10% margin
  }

  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function coreSize() { return (EL.STRUCTURES.core && EL.STRUCTURES.core.size) || 1; }
  function coreCell() {
    const hs = coreSize();
    return { c: Math.floor((EL.COLS - hs) / 2), r: Math.floor((EL.ROWS - hs) / 2) };
  }
  // v16: ids come from untrusted text, so every lookup is an own-property check ("constructor" etc. are unknown).
  function own(map, id) { return typeof id === 'string' && !!map && Object.prototype.hasOwnProperty.call(map, id); }
  function baseElement(id) {
    return own(EL.ELEMENT_DEFS, id) && !EL.ELEMENT_DEFS[id].compound && own(EL.MAGE_FORMS, id);
  }
  // v48: level 4 types are the current list plus the legacy one (old base codes keep loading).
  function l4ok(id) {
    return (Array.isArray(EL.CORE_TYPES_L4) && EL.CORE_TYPES_L4.indexOf(id) >= 0) ||
      (Array.isArray(EL.CORE_TYPES_L4_OLD) && EL.CORE_TYPES_L4_OLD.indexOf(id) >= 0);
  }
  // v56: level 5 types (v61: Farm).
  function l5ok(id) { return Array.isArray(EL.CORE_TYPES_L5) && EL.CORE_TYPES_L5.indexOf(id) >= 0; }
  // Validate and clean a layout (v1 or v2). Returns a new v2 layout (never throws). Invalid entries are dropped.
  function sanitize(src) {
    const L = src && typeof src === 'object' ? src : {};
    const old = L.v === 1;
    const out = {
      v: 2,
      name: typeof L.name === 'string' && L.name.trim() ? L.name.trim().slice(0, 24) : 'Base',
      core: { level: 1, element: null }, structures: [], tiles: []
    };
    const cd = L.core && typeof L.core === 'object' ? L.core : {};
    const maxCore = EL.STRUCTURES.core.levels.length;
    let lv = isInt(cd.level) ? Math.min(maxCore, Math.max(1, cd.level)) : 1;
    // v17: a level 3 Core's type is a compound from CORE_TYPES_L3 (old codes still carry a base type).
    const l3 = Array.isArray(EL.CORE_TYPES_L3) ? EL.CORE_TYPES_L3 : ['grass', 'spring', 'sand', 'steam', 'mirage'];
    let cel = null;
    if (typeof cd.element === 'string') {
      if (baseElement(cd.element)) cel = cd.element;
      else if (lv >= 3 && (l3.indexOf(cd.element) >= 0 || cd.element === 'dust') && own(EL.ELEMENT_DEFS, cd.element) && EL.ELEMENT_DEFS[cd.element].compound) cel = cd.element;
      else if (lv >= 4 && l4ok(cd.element) && own(EL.ELEMENT_DEFS, cd.element) && EL.ELEMENT_DEFS[cd.element].compound) cel = cd.element;
      else if (lv >= 5 && l5ok(cd.element) && own(EL.ELEMENT_DEFS, cd.element) && EL.ELEMENT_DEFS[cd.element].compound) cel = cd.element;
    }
    // v56: level 5 needs a level 5 type.
    if (lv >= 5 && !(cel && l5ok(cel))) lv = 4;
    // v34: a level 4 Core with a level 3 type (or none) drops to the level that type fits.
    if (lv === 4 && cel && !l4ok(cel)) lv = 3;
    if (lv >= 2 && !cel) lv = 1;
    if (lv < 2) cel = null;
    out.core.level = lv; out.core.element = cel;
    // v34: the Core line [L2, L3, L4, L5] (old codes have none: inferred from the recipes).
    if (lv >= 2) {
      const ok = (id) => typeof id === 'string' && own(EL.ELEMENT_DEFS, id);
      // v37: each step must be a real recipe: line[0] a base element, line[i] = line[i-1] + some base element.
      const bases = Object.keys(EL.ELEMENT_DEFS).filter(k => !EL.ELEMENT_DEFS[k].compound);
      // v42: a recipe-less compound (Electricity) can't be combined to any more, but an existing Core of that type still loads.
      const noRecipe = (x) => !!(EL.ELEMENT_DEFS[x] && EL.ELEMENT_DEFS[x].compound && !Array.isArray(EL.ELEMENT_DEFS[x].recipe) && !(EL.ELEMENT_DEFS[x].alt || []).length);
      const steps = (a) => baseElement(a[0]) && a.every((x, i) => i === 0 || noRecipe(x) || (EL.Tech && EL.Tech.combine && bases.some(b => EL.Tech.combine(a[i - 1], b) === x)));
      let line = Array.isArray(cd.line) && cd.line.length >= lv - 1 && cd.line.slice(0, lv - 1).every(ok) && cd.line[lv - 2] === cel && steps(cd.line.slice(0, lv - 1)) ? cd.line.slice(0, lv - 1) : null;
      if (!line && EL.Elements && EL.Elements.coreLine) line = EL.Elements.coreLine({ level: lv, element: cel });
      if (line && line.length) out.core.line = line;
    }
    const cdef = EL.STRUCTURES.core.levels[lv - 1];
    const coreLike = { level: lv, element: cel, line: out.core.line, dead: false };

    // Positions are relative to the Core's top-left; the Core is validated at the map centre.
    const hs = coreSize(), cc = coreCell();
    const pos = (e) => {
      if (old) return isInt(e.c) && isInt(e.r) ? { dc: e.c - OLD_CORE.c, dr: e.r - OLD_CORE.r } : null;
      return isInt(e.dc) && isInt(e.dr) ? { dc: e.dc, dr: e.dr } : null;
    };
    const used = new Set();
    const key = (c, r) => c * 100000 + r;
    const free = (dc, dr, n) => {
      const c = cc.c + dc, r = cc.r + dr;
      if (c < 0 || r < 0 || c + n > EL.COLS || r + n > EL.ROWS) return false;
      if (dc < hs && dc + n > 0 && dr < hs && dr + n > 0) return false;   // overlaps the Core
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (used.has(key(c + x, r + y))) return false;
      return true;
    };
    const take = (dc, dr, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) used.add(key(cc.c + dc + x, cc.r + dr + y)); };

    // Element rules against this Core, judged once per element (a full base has thousands of tiles).
    const verdict = Object.create(null);
    const allowed = (el) => {
      if (!(el in verdict)) verdict[el] = !(EL.Elements && EL.Elements.allowedFor) || EL.Elements.allowedFor(coreLike, el, true) === true;   // v72: older bases keep their elements
      return verdict[el];
    };

    const counts = Object.create(null);
    let towers = 0;
    const list = Array.isArray(L.structures) ? L.structures.slice(0, MAX_STRUCTURES) : [];
    for (const s of list) {
      if (!s || typeof s !== 'object') continue;
      const p = pos(s);
      if (!p) continue;
      const d = own(EL.STRUCTURES, s.t) ? EL.STRUCTURES[s.t] : null;
      if (!d || d.portalOnly || d.kind === 'core' || d.kind === 'block' || d.kind === 'terrain') continue;   // v63: portalOnly = secondary base
      const n = d.size || 1;
      if (!free(p.dc, p.dr, n)) continue;
      if (d.kind === 'tower') {
        if (towers >= cdef.towers) continue;
      } else {
        const lim = Array.isArray(d.limit) && d.limit.length ? d.limit[Math.min(lv, d.limit.length) - 1] : undefined;
        if (lim !== undefined && (counts[s.t] || 0) >= lim) continue;
      }
      let el = null;
      if (d.kind === 'tower' && own(EL.ELEMENT_DEFS, s.el) && own(EL.MAGE_FORMS, s.el) && allowed(s.el)) el = s.el;   // v60
      const maxLv = EL.MAX_LEVEL || 3;
      let slv = isInt(s.lv) ? Math.min(maxLv, Math.max(1, s.lv)) : 1;
      if (d.kind === 'tower') slv = 1;   // v28: towers have one level
      if (Array.isArray(d.maxLevelByCore) && d.maxLevelByCore.length) slv = Math.min(slv, Math.max(...d.maxLevelByCore.slice(0, lv)));   // v29; v56: a level reached at a lower Core is kept
      take(p.dc, p.dr, n);
      if (d.kind === 'tower') towers++; else counts[s.t] = (counts[s.t] || 0) + 1;
      out.structures.push({ t: s.t, dc: p.dc, dr: p.dr, lv: slv, el });
    }
    const tl = Array.isArray(L.tiles) ? L.tiles.slice(0, MAX_TILES) : [];
    for (const t of tl) {
      if (!t || typeof t !== 'object') continue;
      const p = pos(t);
      if (!p) continue;
      const d = own(EL.ELEMENT_DEFS, t.el) ? EL.ELEMENT_DEFS[t.el] : null;
      if (!d || !d.tile || !free(p.dc, p.dr, 1)) continue;
      if (!allowed(t.el)) continue;
      take(p.dc, p.dr, 1);
      out.tiles.push({ el: t.el, dc: p.dc, dr: p.dr });
    }
    return out;
  }

  return {
    PREFIX,
    sanitize,

    // Home base -> layout object (no encoding).
    layoutOf(state) {
      const core = state && state.core;
      const k = core && typeof core.c === 'number' ? { c: core.c, r: core.r } : coreCell();
      const lay = { v: 2, name: 'My Base', core: { level: core ? core.level : 1, element: core ? core.element || null : null, line: core && core.level >= 2 && EL.Elements && EL.Elements.coreLine ? EL.Elements.coreLine(core) : undefined }, structures: [], tiles: [] };
      for (const b of (state && state.structures) || []) {
        if (b.dead || b.kind === 'core') continue;
        if (b.category === 'element') { lay.tiles.push({ el: b.type, dc: b.c - k.c, dr: b.r - k.r }); continue; }
        lay.structures.push({ t: b.type, dc: b.c - k.c, dr: b.r - k.r, lv: b.level, el: b.kind === 'tower' && b.form ? b.element : null });
      }
      for (const t of (state && state.tiles) || []) if (t && !t.dead) lay.tiles.push({ el: t.type, dc: t.c - k.c, dr: t.r - k.r });
      return lay;
    },

    // "EK2:" + base64(JSON) of the home base.
    encode(state) {
      try {
        const lay = this.layoutOf(state);
        lay.structures = lay.structures.slice(0, MAX_STRUCTURES);
        lay.tiles = lay.tiles.slice(0, MAX_TILES);
        return PREFIX + b64enc(JSON.stringify(lay));
      } catch (e) { return ''; }
    },

    // Code string -> clean layout, or a short reason string.
    decode(str) {
      if (typeof str !== 'string') return 'Not a base code';
      let s = str.replace(/\s+/g, '');
      if (!s) return 'Empty code';
      if (s.length > maxLen()) return 'Code is too long';
      let ver = 0;
      if (s.indexOf(PREFIX) === 0) ver = 2; else if (s.indexOf(OLD_PREFIX) === 0) ver = 1;
      if (!ver) return 'Not a base code (should start with EK2:)';
      s = s.slice(PREFIX.length);
      let obj;
      try { obj = JSON.parse(b64dec(s)); } catch (e) { return 'Code is damaged'; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 'Code is damaged';
      if (obj.v !== ver) return 'Unsupported code version';
      return sanitize(obj);
    },

    // Build `layout` into a scene (free). Places the Core at its home position first. Returns the Core.
    build(scene, layout) {
      const L = sanitize(layout), s = scene.state, S = EL.Structures;
      const cc = coreCell();
      let core = s.core && !s.core.dead ? s.core : null;
      if (!core) core = s.core = S.place(scene, 'core', cc.c, cc.r, true);
      const oc = core.c, or = core.r;
      const settle = (b) => {
        if (b.sprite) {
          scene.tweens.killTweensOf(b.sprite);
          b.sprite.setScale(b.kind === 'core' ? 1 + 0.04 * (b.level - 1) : 1 + 0.08 * (b.level - 1));
        }
      };
      core.level = L.core.level;
      core.element = L.core.element;
      core.line = L.core.line ? L.core.line.slice() : undefined;
      core.maxHp = core.hp = core.def.levels[core.level - 1].hp;
      S.refreshCore(scene, core);
      const sm = (EL.SUMMON && EL.SUMMON.raidHpMult !== undefined) ? EL.SUMMON.raidHpMult : 1;
      const cm = (EL.SUMMON && EL.SUMMON.raidCoreHpMult !== undefined) ? EL.SUMMON.raidCoreHpMult : 1;
      if (scene.isRaid) core.maxHp = core.hp = Math.round(core.maxHp * cm);
      settle(core);

      for (const e of L.structures) {
        const b = S.place(scene, e.t, oc + e.dc, or + e.dr, true);
        if (typeof b === 'string') continue;
        b.level = e.lv;
        if (b.kind === 'tower' && e.el && EL.MAGE_FORMS[e.el]) {
          b.element = e.el;
          b.form = EL.MAGE_FORMS[e.el];
          b.sprite.setTexture(b.form.texture || 'tower_mage');
        }
        b.maxHp = b.hp = S.hpFor(b);
        if (scene.isRaid) b.maxHp = b.hp = Math.round(b.maxHp * sm);
        settle(b);
      }
      for (const t of L.tiles) {
        const c = oc + t.dc, r = or + t.dr;
        if (!S.inGrid(c, r) || EL.Elements.terrainAt(scene, c, r) || s.grid[r][c]) continue;
        EL.Elements.makeTile(scene, t.el, c, r, 0);
      }
      S.bumpLayout(s);
      return core;
    }
  };
})();
