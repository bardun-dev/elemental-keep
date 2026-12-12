// save.js — OWNER: base-builder
// Saves records in the player's browser (localStorage). Works on GitHub Pages and in the
// artifact viewer; if storage is blocked the game still runs, it just forgets.
// Never rename KEY or remove fields: old saves must keep loading. Add fields with defaults.
window.EL = window.EL || {};

EL.Save = {
  KEY: 'elemental-siege-save-v1',   // from the game's first name; kept so existing saves still load
  DEFAULTS: { best: 0, bestWave: 0, games: 0, kills: 0 },

  load() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { data = {}; }
    return Object.assign({}, this.DEFAULTS, data);
  },

  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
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
