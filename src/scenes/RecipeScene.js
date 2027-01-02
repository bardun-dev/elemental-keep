// RecipeScene.js — OWNER: ui-engineer
// The Recipe Book, launched over the paused home scene with { home } (GameScene.openRecipes).
// Lists every compound recipe (built-in and Dev Mode): available ones first, the rest greyed with the reason.
// Keys: W/S/Up/Down scroll, mouse wheel scrolls, B or the Back button closes. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', TEAL = '#4fe0d0', GREY = '#8a90a8', VIOLET = '#bfa8ff';
  const ROWS = 8, RH = 68, TOP = 112;

  EL.RecipeScene = class extends Phaser.Scene {
    constructor() { super('Recipes'); }

    init(data) { this.home = (data && data.home) || null; }

    create() {
      const home = this.home;
      if (!home) { this.scene.stop(); return; }
      this.dyn = [];
      this.top = 0;
      this.rows = this.buildRows();

      const g = this.add.graphics();
      g.fillStyle(0x0b0d1a, 0.94); g.fillRect(0, 0, EL.W, EL.H);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(16, 98, EL.W - 32, 560, 12);
      this.fxt(EL.W / 2, 34, 'Recipe Book', 34, '#ffffff', true);

      this.input.keyboard.on('keydown', ev => this.onKey(ev));
      this.input.on('wheel', (p, objs, dx, dy) => { if (dy) this.scroll(dy > 0 ? 1 : -1); });
      this.redraw();
    }

    fxt(x, y, str, size, color, bold) {
      return this.add.text(x, y, str, {
        fontFamily: EL.FONT, fontSize: size + 'px', color: color || '#e8ecff',
        fontStyle: bold ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: bold ? 3 : 0
      }).setOrigin(0.5);
    }

    dynText(x, y, str, size, color, bold, origin) {
      const t = this.fxt(x, y, str, size, color, bold);
      if (origin != null) t.setOrigin(origin, 0.5);
      this.dyn.push(t);
      return t;
    }

    dynBtn(x, y, w, h, label, size, onClick, enabled, tex) {
      const bg = this.add.image(x, y, tex || 'btnSmall').setDisplaySize(w, h).setInteractive({ useHandCursor: true });
      const t = this.fxt(x, y, label, size, '#ffffff', true);
      bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); onClick(); });
      if (enabled === false) { bg.setAlpha(0.45); t.setAlpha(0.6); }
      this.dyn.push(bg, t);
      return bg;
    }

    name(id) { const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id]; return (d && d.name) || (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id]) || id; }
    color(id) {
      const c = EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[id];
      let n = (typeof c === 'number' ? c : 0xe8ecff) & 0xffffff;
      // v99: dark colours (Scorched Earth) are lightened until they read on the dark rows
      for (let i = 0; i < 12; i++) {
        const p = [n >> 16, (n >> 8) & 255, n & 255];
        if (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2] >= 140) break;
        n = p.reduce((a, v) => (a << 8) | Math.round(v + (255 - v) * 0.15), 0);
      }
      return '#' + n.toString(16).padStart(6, '0');
    }

    // available recipes first, then the rest with their reason
    buildRows() {
      const list = (EL.Tech && EL.Tech.list ? EL.Tech.list() : []).filter(d => d && d.id && d.recipe && d.recipe.length === 2 &&
        EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[d.id] && EL.ELEMENT_DEFS[d.id].compound);
      const byTier = {};
      list.forEach(d => {
        const placed = this.home.isPortal && this.home.elementOrder && this.home.elementOrder().indexOf(d.id) >= 0;   // v64: Wheat
        // v73: in the secondary base the reason depends on the Portal Core's element
        const r = placed ? 'Not made here: place it from the build bar' : EL.Elements.allowed(this.home, d.id);
        const t = this.tierOf(d.id, 0);
        (byTier[t] = byTier[t] || []).push({ id: d.id, recipe: d.recipe, alt: d.alt, reason: r === true ? '' : String(r), tier: t });
      });
      const out = [];
      Object.keys(byTier).map(Number).sort((a, b) => a - b).forEach(t => {
        const g = byTier[t];   // available first inside each section
        out.push({ head: t === 2 ? 'Tier 2 — two base elements' : this.home.isPortal ? 'Tier ' + t + ' — not made in this base' : t === 3 ? 'Tier 3 — needs a level 3 Core' : t >= 4 ? 'Tier ' + t + ' — needs a level ' + t + ' Core' : 'Tier ' + t });
        g.filter(r => !r.reason).concat(g.filter(r => r.reason)).forEach(r => out.push(r));
      });
      return out;
    }

    tierOf(id, depth) {
      if (EL.Tech && EL.Tech.tier) { const v = EL.Tech.tier(id); if (v > 0) return v; }
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
      if (d && d.compound && !d.recipe) return d.tier || 3;
      if (!d || !d.compound || depth > 8) return 1;
      return 1 + Math.max(this.tierOf(d.recipe[0], depth + 1), this.tierOf(d.recipe[1], depth + 1));
    }

    // every base element that goes into `id`, repeats included: Wheat -> Earth, Aether, Aether
    // (EL.Tech.ancestry lists each base element once, so it can't be used here)
    baseParts(id, depth) {
      const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[id];
      if (!d || !d.compound || !d.recipe || d.recipe.length !== 2 || depth > 8) return [id];
      return this.baseParts(d.recipe[0], depth + 1).concat(this.baseParts(d.recipe[1], depth + 1));
    }

    // v73: the header's first part in the secondary base
    portalLine() {
      const E = EL.Elements;
      const el = typeof E.portalElement === 'function' ? E.portalElement(this.home) : null;
      if (el) return 'Portal Core: ' + this.name(el);
      const opts = (typeof E.portalChoices === 'function' && E.portalChoices(this.home)) || [];
      return opts.length ? 'Add ' + opts.map(x => this.name(x)).join(' or ') + ' to the Portal Core' : 'The Portal Core has no element';
    }

    coreLine() {
      const c = this.home.state.core;
      if (!c) return 'No Core';
      const lv = c.level || 1;
      return c.element ? this.name(c.element) + ' Core, level ' + lv : 'Core, level ' + lv + ' (no type yet)';
    }

    scroll(d) {
      const max = Math.max(0, this.rows.length - ROWS);
      const t = Math.max(0, Math.min(max, this.top + d));
      if (t !== this.top) { this.top = t; this.redraw(); }
    }

    back() {
      const home = this.home;
      if (home && home.closeRecipes) home.closeRecipes();
      if (this.scene.isActive('Recipes')) this.scene.stop();
    }

    onKey(ev) {
      const k = (ev.key || '').toLowerCase();
      if (k === 'b') { this.back(); return; }
      if (k === 'arrowup' || k === 'w') this.scroll(-1);
      else if (k === 'arrowdown' || k === 's') this.scroll(1);
      else if (k === 'pageup') this.scroll(-ROWS);
      else if (k === 'pagedown') this.scroll(ROWS);
    }

    icon(id, x, y, alpha) {
      const key = 'el_' + id;
      if (!this.textures.exists(key)) return;
      const ic = this.add.image(x, y, key);
      ic.setScale(Math.min(1, 36 / Math.max(ic.width, ic.height, 1))).setAlpha(alpha);
      this.dyn.push(ic);
    }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const n = this.rows.length;
      const recs = this.rows.filter(r => !r.head);
      const avail = recs.filter(r => !r.reason).length;
      const power = 'Power ' + Math.floor(this.home.state.power) + ' EP';
      this.dynText(EL.W / 2, 76, (this.home.isPortal ? this.portalLine() : this.coreLine()) +
        '   |   ' + avail + ' of ' + recs.length + ' recipes available   |   ' + power + '  |  you pay for the element you add',
        14, GOLD, true);

      for (let k = 0; k < ROWS; k++) {
        const r = this.rows[this.top + k];
        if (!r) break;
        const y = TOP + 30 + k * RH, on = !r.reason, a = on ? 1 : 0.5;
        if (r.head) {
          this.dynText(40, y, r.head, 22, GOLD, true, 0);
          const ln = this.add.graphics(); ln.fillStyle(0xffd34d, 0.5); ln.fillRect(36, y + 20, 890, 2); this.dyn.push(ln);
          continue;
        }
        const bg = this.add.image(468, y, on ? 'btnSel' : 'btn').setDisplaySize(900, RH - 6).setAlpha(on ? 0.9 : 0.6);
        this.dyn.push(bg);
        const A = r.recipe[0], B = r.recipe[1], C = r.id;
        this.icon(A, 50, y, a); this.dynText(88, y, '+', 20, '#ffffff', true).setAlpha(a);
        this.icon(B, 126, y, a); this.dynText(164, y, '=', 20, '#ffffff', true).setAlpha(a);
        this.icon(C, 202, y, a);
        const pairs = [r.recipe].concat(r.alt || []);
        let rt = this.name(C) + ' = ' + pairs.map(p => this.name(p[0]) + ' + ' + this.name(p[1])).join(', or ');
        const compound = pairs.some(p => p.some(x => EL.ELEMENT_DEFS[x] && EL.ELEMENT_DEFS[x].compound));
        if (compound) rt += ' (' + this.baseParts(C, 0).map(x => this.name(x)).join(' + ') + ')';
        const nt = this.dynText(236, y - 14, rt, 17, on ? this.color(C) : GREY, true, 0);
        if (nt.width > 440) nt.setFontSize(Math.max(10, Math.floor(17 * 440 / nt.width)));
        if (nt.width > 530) nt.setFontSize(11).setWordWrapWidth(530);   // many alternatives: two lines, clear of the right column

        const d = EL.ELEMENT_DEFS[C], tile = d.tile, tower = !!(EL.MAGE_FORMS && EL.MAGE_FORMS[C]);
        const kind = tower && tile ? 'Tower and map' : tower ? 'Tower' : tile ? 'Map' : '-';
        const mn = (EL.MINIONS || {})[(d.minion && d.minion.id) || C];
        const fire = EL.Hud.fireCard(C);   // v102: numbers instead of the description
        const about = fire ? [fire.tower && 'Tower: ' + fire.tower, fire.map && 'Map: ' + fire.map].filter(Boolean).join('  |  ') : d.desc || '';
        const desc = on ? about + (mn && mn.element === C ? '  |  Minion: ' + (mn.name || C) : '') : r.reason;
        const dt = this.dynText(236, y + 13, desc, 12, on ? '#c9d0ee' : '#ffb347', false, 0);
        dt.setWordWrapWidth(on ? 470 : 460); dt.setFontSize(dt.height > (on ? 32 : 18) ? 11 : 12);   // reasons: one line

        const costs = [];
        const pw = (el, t) => Math.round((t ? ((EL.ELEMENT_DEFS[el] || {}).tile || {}).power : (EL.ELEMENT_DEFS[el] || {}).power) || 0);
        // compound cost is derived: the sum of its recipe (the same total EL.Tech.costBreakdown shows in Dev Mode)
        const both = t => { const s = pw(A, t) + pw(B, t), own = Math.round(t ? (d.tile || {}).power : d.power) || 0; return own || s; };
        const tp = n => EL.Elements && EL.Elements.tilePrice ? EL.Elements.tilePrice(n) : Math.max(1, Math.round(n * (EL.TILE_COST_MULT || 1)));
        if (tower) costs.push('Tower ' + both(false) + ' EP');
        if (tile) costs.push('Map ' + tp(both(true)) + ' EP');
        this.dynText(902, y - 14, kind, 15, on ? TEAL : GREY, true, 1);
        this.dynText(902, y + 12, costs.join('  |  '), 13, on ? GOLD : GREY, true, 1);
      }
      if (!recs.length) this.dynText(EL.W / 2, 300, 'No compound recipes yet. Make some in Dev Mode.', 16, GREY, false);

      // scroll controls
      const more = n > ROWS;
      this.dynBtn(960, 130, 44, 34, 'Up', 12, () => this.scroll(-1), more && this.top > 0);
      this.dynBtn(960, 628, 44, 34, 'Down', 12, () => this.scroll(1), more && this.top + ROWS < n);
      if (more) this.dynText(EL.W / 2, 642, 'W/S, arrows or the mouse wheel scroll   (' + (this.top + 1) + '-' + Math.min(n, this.top + ROWS) + ' of ' + n + ')', 11, GREY, false);

      this.dynBtn(EL.W / 2, 716, 260, 48, 'Back [B]', 22, () => this.back(), true, 'btnWave');
    }
  };
})();
