// save.js — OWNER: base-builder
// Saves records in the player's browser (localStorage). Works on GitHub Pages and in the
// artifact viewer; if storage is blocked the game still runs, it just forgets.
// Never rename KEY or remove fields: old saves must keep loading. Add fields with defaults.
window.EL = window.EL || {};

EL.Save = {
  KEY: 'elemental-siege-save-v1',   // from the game's first name; kept so existing saves still load
  DEFAULTS: { best: 0, bestWave: 0, games: 0, kills: 0, raidsWon: {}, trophiesBest: 0 },

  load() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { data = {}; }
    const out = Object.assign({}, this.DEFAULTS, data && typeof data === 'object' ? data : {});
    // v16: a corrupted save must not put NaN or strings into the numbers.
    for (const k of ['best', 'bestWave', 'games', 'kills', 'trophiesBest']) {
      if (typeof out[k] !== 'number' || !isFinite(out[k]) || out[k] < 0) out[k] = this.DEFAULTS[k];
    }
    if (!out.raidsWon || typeof out.raidsWon !== 'object' || Array.isArray(out.raidsWon)) out.raidsWon = {};
    return out;
  },

  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
  },

  // Tolerant loader for saved-game data (towers and tiles). Unknown elements never crash:
  // a tower whose element has no MAGE_FORMS entry becomes an un-infused Mage Tower,
  // a tile of an unknown element is dropped.
  sanitizeGame(data) {
    const out = Object.assign({}, data || {});
    const has = (m, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(m, k);
    const forms = EL.MAGE_FORMS || {}, defs = EL.ELEMENT_DEFS || {};
    out.towers = (Array.isArray(out.towers) ? out.towers : []).filter(t => t && typeof t === 'object').map(t => {
      if (t.element && !has(forms, t.element)) return Object.assign({}, t, { element: null });
      return t;
    });
    // v28 migration: towers have one level. A tower above level 1 drops to level 1 (HP rescaled, same
    // fraction) and the Matter spent on its upgrades is refunded once (added to out.matter, noted in
    // out.migrationRefund). Upgrade Matter = spentMatter - base build cost, else the old upgradeMatter table.
    let refund = 0;
    out.towers = out.towers.map(t => {
      const lv = Math.floor(Number(t.level)) || 1;
      if (lv <= 1) return t;
      const sd = (EL.STRUCTURES && EL.STRUCTURES[t.type || 'mage']) || (EL.STRUCTURES && EL.STRUCTURES.mage) || {};
      const f = t.element && has(forms, t.element) ? forms[t.element] : null;
      const base = (f && f.hp) || sd.hp || t.maxHp || 1;
      const oldMax = t.maxHp > 0 ? t.maxHp : Math.round(base * (1 + 0.5 * (lv - 1)));
      const frac = Math.max(0, Math.min(1, (typeof t.hp === 'number' ? t.hp : oldMax) / oldMax));
      let spent = typeof t.spentMatter === 'number' ? t.spentMatter - (sd.matter || 0) : NaN;
      if (!(spent >= 0)) {
        const tbl = Array.isArray(sd.upgradeMatter) && sd.upgradeMatter.length ? sd.upgradeMatter : [50, 80];
        spent = 0;
        for (let i = 0; i < lv - 1; i++) spent += tbl[Math.min(i, tbl.length - 1)] || 0;
      }
      spent = Math.max(0, Math.floor(spent));
      refund += spent;
      return Object.assign({}, t, {
        level: 1, maxHp: base, hp: Math.max(1, Math.round(base * frac)),
        spentMatter: typeof t.spentMatter === 'number' ? Math.max(0, t.spentMatter - spent) : t.spentMatter
      });
    });
    if (refund > 0) {
      if (typeof out.matter === 'number') out.matter += refund;
      out.migrationRefund = (out.migrationRefund || 0) + refund;
    }
    out.tiles = (Array.isArray(out.tiles) ? out.tiles : []).filter(t => t && typeof t === 'object' && has(defs, t.element) && defs[t.element].tile);
    return out;
  },

  // Record a finished game. Returns { data, newBest }.
  recordGame(score, wave, kills) {
    const data = this.load();
    const newBest = score > data.best;
    data.best = Math.max(data.best, score);
    data.bestWave = Math.max(data.bestWave, wave);
    data.games += 1;
    data.kills += kills;
    this.write(data);
    return { data, newBest };
  }
};
