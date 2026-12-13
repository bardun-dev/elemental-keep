// basecode.js - OWNER: base-builder
// Base codes: share a base as text ("EK1:" + base64 of JSON) and build other bases for raids.
// Layout: { v:1, name, core:{level, element}, structures:[{t,c,r,lv,el}], tiles:[{el,c,r}] }.
// The Core always sits at its home position (centre of the grid). See docs/DESIGN.md "v11".
window.EL = window.EL || {};

EL.BaseCode = (function () {
  const PREFIX = 'EK1:';
  const MAX_LEN = 30000;

  function b64enc(str) {
    const utf8 = unescape(encodeURIComponent(str));
    if (typeof btoa === 'function') return btoa(utf8);
    return Buffer.from(utf8, 'binary').toString('base64');
  }
  function b64dec(b64) {
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    return decodeURIComponent(escape(bin));
  }

  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function coreSize() { return (EL.STRUCTURES.core && EL.STRUCTURES.core.size) || 1; }
  function coreCell() {
    const hs = coreSize();
    return { c: Math.floor((EL.COLS - hs) / 2), r: Math.floor((EL.ROWS - hs) / 2) };
  }
  function baseElement(id) {
    return typeof id === 'string' && !!EL.ELEMENT_DEFS[id] && !EL.ELEMENT_DEFS[id].compound && !!EL.MAGE_FORMS[id];
  }
  function inCore(c, r, n) {
    const k = coreCell(), hs = coreSize();
    return c < k.c + hs && c + n > k.c && r < k.r + hs && r + n > k.r;
  }

  // Validate and clean a layout. Returns a new layout (never throws). Invalid entries are dropped.
  function sanitize(src) {
    const L = src && typeof src === 'object' ? src : {};
    const out = {
      v: 1,
      name: typeof L.name === 'string' && L.name.trim() ? L.name.trim().slice(0, 24) : 'Base',
      core: { level: 1, element: null }, structures: [], tiles: []
    };
    const cd = L.core && typeof L.core === 'object' ? L.core : {};
    const maxCore = EL.STRUCTURES.core.levels.length;
    let lv = isInt(cd.level) ? Math.min(maxCore, Math.max(1, cd.level)) : 1;
    let cel = baseElement(cd.element) ? cd.element : null;
    if (lv >= 2 && !cel) lv = 1;
    if (lv < 2) cel = null;
    out.core.level = lv; out.core.element = cel;
    const cdef = EL.STRUCTURES.core.levels[lv - 1];

    const used = [];
    for (let r = 0; r < EL.ROWS; r++) used.push(new Array(EL.COLS).fill(false));
    const free = (c, r, n) => {
      if (c < 0 || r < 0 || c + n > EL.COLS || r + n > EL.ROWS) return false;
      if (inCore(c, r, n)) return false;
      for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) if (used[r + dr][c + dc]) return false;
      return true;
    };
    const take = (c, r, n) => { for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) used[r + dr][c + dc] = true; };

    const counts = {};
    let towers = 0;
    const list = Array.isArray(L.structures) ? L.structures.slice(0, 200) : [];
    for (const s of list) {
      if (!s || typeof s !== 'object' || !isInt(s.c) || !isInt(s.r)) continue;
      const d = EL.STRUCTURES[s.t];
      if (!d || d.kind === 'core' || d.kind === 'block' || d.kind === 'terrain') continue;
      const n = d.size || 1;
      if (!free(s.c, s.r, n)) continue;
      if (d.kind === 'tower') {
        if (towers >= cdef.towers) continue;
      } else {
        const lim = Array.isArray(d.limit) && d.limit.length ? d.limit[Math.min(lv, d.limit.length) - 1] : undefined;
        if (lim !== undefined && (counts[s.t] || 0) >= lim) continue;
      }
      let el = null;
      if (d.kind === 'tower' && typeof s.el === 'string' && EL.ELEMENT_DEFS[s.el] && EL.MAGE_FORMS[s.el]) el = s.el;
      const maxLv = EL.MAX_LEVEL || 3;
      let slv = isInt(s.lv) ? Math.min(maxLv, Math.max(1, s.lv)) : 1;
      if (d.kind === 'tower' && !el) slv = 1;
      take(s.c, s.r, n);
      if (d.kind === 'tower') towers++; else counts[s.t] = (counts[s.t] || 0) + 1;
      out.structures.push({ t: s.t, c: s.c, r: s.r, lv: slv, el });
    }
    const tl = Array.isArray(L.tiles) ? L.tiles.slice(0, EL.COLS * EL.ROWS) : [];
    for (const t of tl) {
      if (!t || typeof t !== 'object' || !isInt(t.c) || !isInt(t.r)) continue;
      const d = typeof t.el === 'string' ? EL.ELEMENT_DEFS[t.el] : null;
      if (!d || !d.tile || !free(t.c, t.r, 1)) continue;
      take(t.c, t.r, 1);
      out.tiles.push({ el: t.el, c: t.c, r: t.r });
    }
    return out;
  }

  return {
    PREFIX,
    sanitize,

    // Home base -> layout object (no encoding).
    layoutOf(state) {
      const core = state && state.core;
      const lay = { v: 1, name: 'My Base', core: { level: core ? core.level : 1, element: core ? core.element || null : null }, structures: [], tiles: [] };
      for (const b of (state && state.structures) || []) {
        if (b.dead || b.kind === 'core') continue;
        if (b.category === 'element') { lay.tiles.push({ el: b.type, c: b.c, r: b.r }); continue; }
        lay.structures.push({ t: b.type, c: b.c, r: b.r, lv: b.level, el: b.kind === 'tower' && b.form ? b.element : null });
      }
      const ter = (state && state.terrain) || [];
      for (const row of ter) if (row) for (const t of row) if (t && !t.dead) lay.tiles.push({ el: t.type, c: t.c, r: t.r });
      return lay;
    },

    // "EK1:" + base64(JSON) of the home base.
    encode(state) {
      try { return PREFIX + b64enc(JSON.stringify(this.layoutOf(state))); } catch (e) { return ''; }
    },

    // Code string -> clean layout, or a short reason string.
    decode(str) {
      if (typeof str !== 'string') return 'Not a base code';
      let s = str.replace(/\s+/g, '');
      if (!s) return 'Empty code';
      if (s.length > MAX_LEN) return 'Code is too long';
      if (s.indexOf(PREFIX) !== 0) return 'Not a base code (should start with EK1:)';
      s = s.slice(PREFIX.length);
      let obj;
      try { obj = JSON.parse(b64dec(s)); } catch (e) { return 'Code is damaged'; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 'Code is damaged';
      if (obj.v !== 1) return 'Unsupported code version';
      return sanitize(obj);
    },

    // Build `layout` into a scene (free). Places the Core at its home position first. Returns the Core.
    build(scene, layout) {
      const L = sanitize(layout), s = scene.state, S = EL.Structures;
      const cc = coreCell();
      let core = s.core && !s.core.dead ? s.core : null;
      if (!core) core = s.core = S.place(scene, 'core', cc.c, cc.r, true);
      const settle = (b) => {
        if (b.sprite) {
          scene.tweens.killTweensOf(b.sprite);
          b.sprite.setScale(b.kind === 'core' ? 1 + 0.04 * (b.level - 1) : 1 + 0.08 * (b.level - 1));
        }
      };
      core.level = L.core.level;
      core.element = L.core.element;
      core.maxHp = core.hp = core.def.levels[core.level - 1].hp;
      const sm = (EL.SUMMON && EL.SUMMON.raidHpMult !== undefined) ? EL.SUMMON.raidHpMult : 1;
      const cm = (EL.SUMMON && EL.SUMMON.raidCoreHpMult !== undefined) ? EL.SUMMON.raidCoreHpMult : 1;
      if (scene.isRaid) core.maxHp = core.hp = Math.round(core.maxHp * cm);
      settle(core);

      for (const e of L.structures) {
        const b = S.place(scene, e.t, e.c, e.r, true);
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
        if (EL.Elements.terrainAt(scene, t.c, t.r) || s.grid[t.r][t.c]) continue;
        EL.Elements.makeTile(scene, t.el, t.c, t.r, 0);
      }
      return core;
    }
  };
})();
