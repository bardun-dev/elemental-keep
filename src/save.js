// save.js — OWNER: base-builder
// Saves records in the player's browser (localStorage). Works on GitHub Pages and in the
// artifact viewer; if storage is blocked the game still runs, it just forgets.
// Never rename KEY or remove fields: old saves must keep loading. Add fields with defaults.
window.EL = window.EL || {};

EL.Save = {
  KEY: 'elemental-siege-save-v1',   // from the game's first name; kept so existing saves still load
  DEFAULTS: { best: 0, bestWave: 0, games: 0, kills: 0, raidsWon: {} },

  load() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { data = {}; }
    return Object.assign({}, this.DEFAULTS, data);
  },

  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
  },

  // Tolerant loader for saved-game data (towers and tiles). Unknown elements never crash:
  // a tower whose element has no MAGE_FORMS entry becomes an un-infused Mage Tower,
  // a tile of an unknown element is dropped.
  sanitizeGame(data) {
    const out = Object.assign({}, data || {});
    const forms = EL.MAGE_FORMS || {}, defs = EL.ELEMENT_DEFS || {};
    out.towers = (Array.isArray(out.towers) ? out.towers : []).filter(t => t && typeof t === 'object').map(t => {
      if (t.element && !forms[t.element]) return Object.assign({}, t, { element: null });
      return t;
    });
    out.tiles = (Array.isArray(out.tiles) ? out.tiles : []).filter(t => t && typeof t === 'object' && defs[t.element] && defs[t.element].tile);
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
