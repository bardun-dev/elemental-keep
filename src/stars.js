// stars.js — OWNER: lead (v50)
// Stars and Trophies for raids (attacking) and waves (defending). See docs/DESIGN.md "## v50".
// The counted base = the side's buildings (structures whose kind is not 'block', the Core included);
// barriers (block tiles) and terrain tiles never count.
window.EL = window.EL || {};

EL.Stars = {
  counted(scene) {
    return (scene.state.structures || []).filter(b => b && b.kind !== 'block');
  },

  // Buildings still standing (not dead, not wrecked).
  count(scene) {
    return this.counted(scene).filter(b => !b.dead && !b.wrecked).length;
  },

  // Matter a raid base holds for the player's thieves: Cistern stock by level + the Core's stock.
  raidStock(scene) {
    const sm = EL.SUMMON || {}, cs = sm.raidCisternStock || [80, 160];
    let n = 0;
    for (const b of this.counted(scene)) {
      if (b.kind === 'cistern') n += cs[Math.min(Math.max(1, b.level || 1), cs.length) - 1] || 0;
      else if (b.kind === 'core') n += sm.raidCoreStock == null ? 60 : sm.raidCoreStock;
    }
    return n;
  },

  // Called once when a raid starts (after the base is built).
  raidStart(scene) {
    const r = scene.state.raid;
    r.baseCount = this.counted(scene).length;
    r.stockTotal = this.raidStock(scene);
    r.loot = r.loot || 0;
  },

  raidStars(scene) {
    const s = scene.state, r = s.raid || {};
    const total = r.baseCount || this.counted(scene).length || 1;
    // destroyed buildings leave the structure list, so count what still stands against the size at the start
    const standing = this.counted(scene).filter(b => !b.dead).length;
    const pct = Math.max(0, Math.min(1, 1 - standing / total));
    const core = !!(s.core && (s.core.dead || s.structures.indexOf(s.core) < 0));
    const loot = Math.floor(r.loot || 0), stock = r.stockTotal || 0;
    const need = (EL.STARS && EL.STARS.raidDestroyPct) || 0.75;
    return { core, pct, loot, stock, stars: [core, pct >= need - 1e-9, stock > 0 && loot >= stock] };
  },

  // The raid can end on its own once every counted building is gone and no thief still carries loot.
  raidCleared(scene) {
    const s = scene.state;
    if (this.counted(scene).some(b => !b.dead)) return false;
    return !s.minions.some(m => !m.dead && m.carry > 0);
  },

  waveStars(scene) {
    const s = scene.state, list = this.counted(scene);
    const up = b => b && !b.dead && !b.wrecked;
    const core = up(s.core);
    const total = s.waveBase || list.length || 1;
    const kept = list.filter(up).length;
    const stands = list.some(b => up(b) && !b.floating);
    const stolen = Math.floor(s.waveStolen || 0);
    // v91: the third star is lost only when thieves took everything: some Matter was stolen and none is left. A base with
    // nothing standing has lost it too (else a wave without thieves could never be lost).
    const emptied = stolen > 0 && Math.floor(s.matter || 0) <= 0;
    return { core, kept, total, pct: Math.min(1, kept / total), stolen, stars: [core, stands, stands && !emptied] };
  },

  n(stars) {
    if (typeof stars === 'number') return Math.max(0, Math.min(3, Math.floor(stars)));
    const a = Array.isArray(stars) ? stars : (stars && stars.stars) || [];
    return a.filter(Boolean).length;
  },

  text(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); },

  // Records the result for a wave or a built-in raid base and pays the thirds of its reward for new stars.
  // Returns { stars, best, newStars, matter, score, trophy, text }.
  award(scene, kind, id, stars, reward) {
    const s = scene.state, n = this.n(stars);
    const key = kind === 'raid' ? 'raidStars' : 'waveStars';
    if (!s[key]) s[key] = {};
    const best = id != null ? (s[key][id] || 0) : 0;
    const out = { stars: n, best: Math.max(best, n), newStars: 0, matter: 0, score: 0, trophy: false, text: '' };
    if (id != null && n > best) {
      s[key][id] = n;
      out.newStars = n - best;
      const r = reward || {};
      const part = (v, k) => Math.round((v || 0) * k / 3);
      const m = part(r.matter, n) - part(r.matter, best), sc = part(r.score, n) - part(r.score, best);
      if (m > 0) {
        if (EL.Structures.gainMatter) out.matter = EL.Structures.gainMatter(scene, m) || 0;
        else { const m0 = s.matter; s.matter += m; if (EL.Structures.matterCap) s.matter = Math.min(s.matter, EL.Structures.matterCap(scene)); out.matter = Math.round(s.matter - m0); }
      }
      if (sc > 0) { s.score = (s.score || 0) + sc; out.score = sc; }
      if (n === 3) {
        out.trophy = true;
        s.trophies = (s.trophies || 0) + 1;
        try {
          const rec = EL.Save.load();
          if (s.trophies > (rec.trophiesBest || 0)) { rec.trophiesBest = s.trophies; EL.Save.write(rec); }
        } catch (e) { /* storage blocked */ }
      }
    }
    // rewardText: just the payout (for panels that draw the stars and the trophy themselves); text: stars + payout.
    let rt = out.matter > 0 ? '+' + out.matter + ' Matter' : '';
    if (!out.trophy && id != null && n > 0 && n <= best) rt += (rt ? '\n' : '') + '(no new stars: no reward)';
    out.rewardText = rt;
    out.text = this.text(n) + (out.matter > 0 ? '  +' + out.matter + ' Matter' : '') + (out.trophy ? '\nTrophy!' : '') + (rt && out.matter <= 0 ? '\n' + rt : '');
    return out;
  }
};
