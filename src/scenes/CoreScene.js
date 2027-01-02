// CoreScene.js — OWNER: ui-engineer
// The Core screen (docs/DESIGN.md v79), launched over the paused base with { home }: what the Core of that base can
// become and what that unlocks. It borrows the Crafter screen's drawing helpers.
// Keys: 1-5 pick the element (again to empty the slot), U, L or Enter twice to upgrade, C or B closes. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', RED = '#ff7a6a', GREY = '#8a90a8', GREEN = '#7dffb0', WARN = '#ffb347', SOFT = '#c9d0ee';
  const CARD_W = 482, CARD_H = 74, MAX_CARDS = 6;

  // an element's colour, lightened until it reads on the dark cards (Mud's brown would not)
  function readable(el) {
    const c = EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[el] !== undefined ? EL.ELEMENT_COLORS[el] : 0xffffff;
    let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    for (let i = 0; i < 12 && 0.299 * r + 0.587 * g + 0.114 * b < 165; i++) {
      r += (255 - r) * 0.15; g += (255 - g) * 0.15; b += (255 - b) * 0.15;
    }
    return '#' + ((Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).padStart(6, '0');
  }

  EL.CoreScene = class extends EL.CrafterScene {
    constructor() { super('Core'); }

    create() {
      const core = this.home && this.home.state && this.home.state.core;
      if (!core) { this.close(); return; }
      this.dyn = [];
      this.el = null;          // the element in the slot
      this.confirm = false;
      this.flash = { text: '', color: GREY };
      const g = this.add.graphics();
      g.fillStyle(0x0b0d1a, 0.94); g.fillRect(0, 0, EL.W, EL.H);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(20, 62, EL.W - 40, 638, 12);
      this.input.keyboard.on('keydown', ev => this.onKey(ev));
      this.redraw();
    }

    onKey(ev) {
      if (ev.repeat) return;   // a held key must not confirm the upgrade
      const k = (ev.key || '').toLowerCase();
      if (k === 'c' || k === 'b') this.close();
      else if (k === 'u' || k === 'l' || k === 'enter') this.upgrade();
      else if (/^[1-9]$/.test(k) && this.options().length) {
        const el = EL.ELEMENTS[parseInt(k, 10) - 1];
        if (el) this.pick(el);
      }
    }

    close() {
      const home = this.home;
      if (home && home.closeCore) home.closeCore();
      else { this.scene.stop(); if (home && home.scene) home.scene.resume(); }
    }

    core() { return this.home.state.core; }
    options() { return EL.Elements.coreOptions(this.home) || []; }
    preview() { return this.el ? EL.Elements.corePreview(this.home, this.el) : null; }

    pick(el) {
      this.el = this.el === el ? null : el;
      this.confirm = false;
      this.flash = { text: '', color: GREY };
      this.redraw();
    }

    // why nothing can be bought right now, '' when it can (looking always works)
    block() {
      if (this.core().wrecked) return 'Repair the Core first';
      return this.home.state.phase !== 'build' ? 'You can upgrade it after this wave' : '';
    }

    // why the Upgrade button does nothing, '' when it works
    refusal(p) {
      if (!p) return 'Pick an element first';
      if (!p.ok) return p.reason || 'That leads nowhere';
      return this.block() || (this.home.state.matter < p.matter ? 'Not enough Matter yet' : '');
    }

    upgrade() {
      if (!this.options().length) return;
      const p = this.preview(), no = this.refusal(p);
      if (no) {
        this.confirm = false;
        this.flash = { text: no, color: RED };
      } else if (!this.confirm) {
        this.confirm = true;
        this.flash = { text: "Press again: this can't be changed", color: WARN };
      } else {
        this.confirm = false;
        const res = EL.Elements.infuse(this.home, this.el, this.core());
        if (res === true) { this.close(); return; }
        this.flash = { text: String(res), color: RED };
      }
      this.redraw();
    }

    // the name of `core` with `element` (null = the plain one)
    coreName(element) {
      const core = this.core();
      if (core.def && core.def.portalOnly) {
        const n = EL.Structures.displayName(this.home, core) || 'Portal Core';
        return element ? n + ' (' + this.elName(element) + ')' : n;   // e.g. "Stone Portal Core (Fire)"
      }
      return element ? this.elName(element) + ' Core' : 'Core';
    }

    coreTex(element, level) { return EL.Structures.coreTexture(this.home, this.core(), element, level); }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const core = this.core(), portal = !!(core.def && core.def.portalOnly), cx = EL.W / 2;
      const title = portal ? this.coreName(core.element) : core.element ? this.coreName(core.element) : 'Elemental Core';
      this.fxt(cx, 32, title + (portal ? '' : ' - level ' + core.level), 30, '#ffffff', true);
      const opts = this.options();
      if (opts.length) this.drawUpgrade(core, portal, opts);
      else this.drawDone(core, portal);
      this.clickable(this.box(cx, 732, 260, 44, 'btnWave'), () => this.close());
      this.fxt(cx, 732, 'Close [C]', 22, '#ffffff', true);
    }

    drawUpgrade(core, portal, opts) {
      const cx = EL.W / 2, home = this.home, el = this.el, p = this.preview();
      const s = { y: 140, w: 180, h: 124 }, xs = [212, cx, 812];
      this.fxt(362, s.y, '+', 48, '#ffffff', true);
      this.fxt(662, s.y, '=', 48, '#ffffff', true);

      // the Core's element, which cannot be changed; a Core without one shows itself
      if (core.element && !portal) this.term(xs[0], 'el_' + core.element, this.elName(core.element), true, s);
      else this.term(xs[0], this.coreTex(core.element, core.level), this.coreName(core.element), true, s);
      this.fxt(xs[0], 214, 'fixed', 13, GREY);
      this.term(xs[1], el && 'el_' + el, el ? this.elName(el) : '?', !!el, s);
      const ok = !!p && p.ok;
      this.term(xs[2], ok ? this.coreTex(p.result, p.level) : null, ok ? this.coreName(p.result) : '?', ok, s, !!p && !p.ok);
      if (ok) this.fxt(xs[2], 214, 'Level ' + p.level, 14, GOLD, true);

      if (ok) this.cards(p.unlocks, portal ? 'Unlocks in both bases' : 'Unlocks', p.result);
      else {
        const msg = p ? p.reason || 'That leads nowhere' : 'Put an element in the empty slot to see what the Core becomes and what it unlocks.';
        this.fxt(cx, 360, msg, 20, p ? RED : GREY).setWordWrapWidth(760);
      }

      EL.ELEMENTS.forEach((e, i) => {
        const a = opts.indexOf(e) >= 0 ? 1 : 0.4;
        this.elBox(cx + (i - (EL.ELEMENTS.length - 1) / 2) * 150, 546, 140, 74, e, i + 1, el === e, a, () => this.pick(e));
      });

      const have = Math.floor(home.state.matter), short = ok && home.state.matter < p.matter;
      this.fxt(cx, 602, ok ? p.matter + ' Matter (you have ' + have + ')' : 'You have ' + have + ' Matter', 17, short ? WARN : SOFT, true);
      const block = this.block();
      const note = this.flash.text ? this.flash : block ? { text: block, color: WARN } : short ? { text: 'Not enough Matter yet', color: WARN } : null;
      if (note) this.fxt(cx, 626, note.text, 15, note.color, true);
      const can = !this.refusal(p);
      this.clickable(this.box(cx, 664, 340, 46, 'btnWave', can ? 1 : 0.45), () => this.upgrade());
      this.fxt(cx, 664, this.confirm ? 'Confirm upgrade [U]' : 'Upgrade [U]', 22, '#ffffff', true).setAlpha(can ? 1 : 0.6);
    }

    // nothing left to add: the Core as it is and what its type unlocked
    drawDone(core, portal) {
      const cx = EL.W / 2;
      this.term(cx, this.coreTex(core.element, core.level), this.coreName(core.element), true, { y: 140, w: 220, h: 124 });
      this.fxt(cx, 214, 'Level ' + core.level, 14, GOLD, true);
      let why;
      if (portal) why = core.element ? 'The Portal Core has its element' : 'The Portal Core takes an element once your main Core has a type';
      else if (core.level >= 5 || !core.element) why = 'Top level: this Core cannot be upgraded further';
      else why = 'Top level for ' + (/^[aeiou]/i.test(this.elName(core.element)) ? 'an ' : 'a ') + this.coreName(core.element);
      this.cards(EL.Elements.coreUnlocked(this.home), portal ? 'Unlocked in both bases' : 'What this type unlocked', core.element);
      this.fxt(cx, 560, why, 20, SOFT, true);
      if (this.block()) this.fxt(cx, 592, this.block(), 15, WARN, true);
    }

    // the unlocked elements, two columns of cards; `type` = the Core type that opens them
    cards(ids, head, type) {
      const cx = EL.W / 2, list = (ids || []).filter(id => EL.ELEMENT_DEFS[id]);
      if (!list.length) { this.fxt(cx, 360, 'No new elements with this Core', 18, GREY); return; }
      this.fxt(cx, 236, head, 15, SOFT, true);
      const g = this.add.graphics();
      this.dyn.push(g);
      const shown = list.slice(0, MAX_CARDS);
      shown.forEach((id, i) => {
        // an odd last card sits in the middle
        const alone = i === shown.length - 1 && i % 2 === 0;
        const x = alone ? cx - CARD_W / 2 : 26 + (i % 2) * (CARD_W + 8), y = 250 + Math.floor(i / 2) * (CARD_H + 8);
        this.card(g, x, y, id, type);
      });
      if (list.length > shown.length) this.fxt(cx, 498, '+' + (list.length - shown.length) + ' more: see Recipes [B]', 13, GREY);
    }

    card(g, x, y, id, type) {
      const d = EL.ELEMENT_DEFS[id], form = EL.MAGE_FORMS[id];
      g.fillStyle(0x252a48, 1); g.fillRoundedRect(x, y, CARD_W, CARD_H, 8);
      this.icon('el_' + id, x + 28, y + CARD_H / 2, 38, this.elName(id).charAt(0));
      const left = x + 56, right = x + CARD_W - 10;
      // the recipe with the Core's type in it, when there is more than one
      const pairs = [d.recipe].concat(d.alt || []).filter(q => Array.isArray(q));
      const pair = pairs.find(q => q.indexOf(type) >= 0) || pairs[0];
      let rw = 0;
      if (pair) {
        const r = this.line(right, y + 15, pair.map(e => this.elName(e)).join(' + '), 250, 12, GREY);
        r.setOrigin(1, 0.5);
        rw = r.width + 12;
      }
      this.line(left, y + 15, this.elName(id), right - left - rw, 16, readable(id), true);

      let tower = 'none', dim = true;
      if (form) {
        dim = false;
        tower = form.inert ? 'unfinished, combine it further' : (form.desc || d.desc || 'fires at raiders').replace(/;[^;]* on the map$/, '');
      }
      const fire = EL.Hud.fireCard(id);   // v102: these say their numbers
      if (fire && form) tower = fire.tower;
      this.line(left, y + 39, 'Tower: ' + tower, right - left, 13, dim ? GREY : '#e8ecff');
      const map = d.tile ? (fire && fire.map) || d.tile.desc || 'a map tile' : '';
      this.line(left, y + 59, 'Map: ' + (map || 'no map tile'), right - left, 13, map ? '#e8ecff' : GREY);
    }

    // one left-aligned line no wider than maxW: shrunk to 12px (names too), then cut
    line(x, y, str, maxW, size, color, bold) {
      const t = this.fxt(x, y, str, size, color, bold).setOrigin(0, 0.5);
      while (t.width > maxW && size > 12) t.setFontSize(--size);
      let cut = str;
      while (t.width > maxW && cut.length > 4) { cut = cut.slice(0, -1); t.setText(cut.replace(/[\s,;:.]+$/, '') + '...'); }
      return t;
    }
  };
})();
