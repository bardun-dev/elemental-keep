// CrafterScene.js — OWNER: ui-engineer
// The Crafter screen (docs/DESIGN.md v64, v65), launched over the paused main base with { home }.
// Keys: 1-5 pick the second element (again to empty it), L or Enter twice to lock, C or B closes. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', RED = '#ff7a6a', GREY = '#8a90a8', GREEN = '#7dffb0', WARN = '#ffb347';

  EL.CrafterScene = class extends Phaser.Scene {
    constructor() { super('Crafter'); }

    init(data) { this.home = (data && data.home) || null; }

    create() {
      if (!this.home) { this.scene.stop(); return; }
      this.dyn = [];
      this.confirm = false;
      this.flash = { text: '', color: GREY };
      const g = this.add.graphics();
      g.fillStyle(0x0b0d1a, 0.94); g.fillRect(0, 0, EL.W, EL.H);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(40, 80, EL.W - 80, 610, 12);
      this.input.keyboard.on('keydown', ev => this.onKey(ev));
      this.redraw();
    }

    onKey(ev) {
      if (ev.repeat) return;   // a held key must not confirm the lock
      const k = (ev.key || '').toLowerCase();
      if (k === 'c' || k === 'b') this.close();
      else if (k === 'l' || k === 'enter') this.lock();
      else if (/^[1-9]$/.test(k)) {
        const r = EL.Crafter.recipes(this.home)[parseInt(k, 10) - 1];
        if (r) this.pick(r.with);
      }
    }

    pick(el) {
      const res = EL.Crafter.pick(this.home, el);
      if (res === true) { this.confirm = false; this.flash = { text: '', color: GREY }; }
      else this.flash = { text: String(res), color: RED };
      this.redraw();
    }

    // v65: why the picked result cannot be locked right now, '' when it can
    lockBlock() {
      const b = EL.Crafter.get(this.home);
      if (b && b.wrecked) return 'Repair the Crafter first';
      return this.home.state.phase !== 'build' ? 'You can lock it after this wave' : '';
    }

    lock() {
      const C = EL.Crafter;
      if (C.isLocked(this.home) || !C.choice(this.home)) {
        this.confirm = false;
        this.flash = { text: C.isLocked(this.home) ? 'Already locked' : 'Pick an element first', color: RED };
      } else if (this.lockBlock()) {
        this.confirm = false;
        this.flash = { text: this.lockBlock(), color: RED };
      } else if (!this.confirm) {
        this.confirm = true;
        this.flash = { text: "Press again to lock: this can't be changed", color: WARN };
      } else {
        this.confirm = false;
        const res = C.lock(this.home);
        this.flash = res === true ? { text: '', color: GREY } : { text: String(res), color: RED };
      }
      this.redraw();
    }

    close() {
      const home = this.home;
      if (home && home.closeCrafter) home.closeCrafter();
      else { this.scene.stop(); if (home && home.scene) home.scene.resume(); }
    }

    fxt(x, y, str, size, color, bold) {
      const t = this.add.text(x, y, str, {
        fontFamily: EL.FONT, fontSize: size + 'px', color: color || '#e8ecff', align: 'center',
        fontStyle: bold ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: bold ? 3 : 0
      }).setOrigin(0.5);
      this.dyn.push(t);
      return t;
    }

    box(x, y, w, h, tex, alpha) {
      const bg = this.add.image(x, y, tex).setDisplaySize(w, h).setAlpha(alpha == null ? 1 : alpha);
      this.dyn.push(bg);
      return bg;
    }

    clickable(o, onClick) {
      o.setInteractive({ useHandCursor: true });
      o.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); onClick(); });
    }

    // picture `key` fitted into size x size; the fallback letters when the texture is missing
    icon(key, x, y, size, fallback, alpha) {
      let o;
      if (key && this.textures.exists(key)) {
        o = this.add.image(x, y, key);
        o.setScale(size / Math.max(o.width, o.height, 1));
        this.dyn.push(o);
      } else o = this.fxt(x, y, fallback, Math.round(size * 0.6), GOLD, true);
      return o.setAlpha(alpha == null ? 1 : alpha);
    }

    elName(el) { const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[el]; return (d && d.name) || (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[el]) || String(el); }

    // one term of the equation; key null = the empty slot
    term(x, key, name, on) {
      this.box(x, 190, 190, 150, on ? 'btnSel' : 'btn');
      if (on) this.icon(key, x, 172, 76, name.charAt(0));
      else this.fxt(x, 172, '?', 58, GREY, true);
      const t = this.fxt(x, 240, on ? name : '?', 20, on ? '#ffffff' : GREY, true);
      if (t.width > 176) t.setScale(176 / t.width);
    }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const C = EL.Crafter, home = this.home, cx = EL.W / 2;
      const core = home.state.core, list = C.recipes(home), base = C.base(home);
      const r = C.choice(home), locked = C.isLocked(home);
      const block = locked ? '' : this.lockBlock(), wave = home.state.phase !== 'build';

      this.fxt(cx, 42, 'Crafter' + (core && core.element ? ' - ' + this.elName(core.element) + ' Core' : ''), 32, '#ffffff', true);
      if (!list.length || !base) {
        this.fxt(cx, 340, 'Nothing to craft for this Core yet', 20, GREY);
      } else {
        this.term(212, 'el_' + base, this.elName(base), true);
        this.fxt(362, 190, '+', 48, '#ffffff', true);
        this.term(cx, r && 'el_' + r.with, r ? this.elName(r.with) : '?', !!r);
        this.fxt(662, 190, '=', 48, '#ffffff', true);
        this.term(812, r && r.icon, r ? r.name : '?', !!r);

        this.fxt(cx, 325, r ? r.desc : 'Pick a second element below to see what it makes.', 22, r ? '#e8ecff' : GREY)
          .setWordWrapWidth(820);
        this.fxt(cx, 388, locked ? 'Locked - working in all your bases' : r ? 'It does nothing yet: lock it to make it work' : 'The Crafter does nothing yet',
          18, locked ? GREEN : WARN, true);
        if (locked) this.fxt(cx, 414, 'Only selling the Crafter removes it', 14, GREY);
        else if (block) this.fxt(cx, 414, wave ? 'A wave is running: locking waits until after it' : block, 14, WARN);

        const step = Math.min(180, 900 / list.length), w = step - 10;
        list.forEach((o, i) => {
          const x = cx + (i - (list.length - 1) / 2) * step, sel = !!r && r.with === o.with;
          const a = locked ? (sel ? 0.75 : 0.35) : 1;
          this.clickable(this.box(x, 494, w, 112, sel ? 'btnSel' : 'btn', a), () => this.pick(o.with));
          this.icon('el_' + o.with, x, 484, 50, this.elName(o.with).charAt(0), a);
          this.fxt(x, 532, this.elName(o.with), 16, '#ffffff', true).setAlpha(a);
          this.fxt(x - w / 2 + 16, 452, '[' + (i + 1) + ']', 12, '#c9d0ee', true).setAlpha(a);
        });

        const can = !locked && !!r && !block;
        const lb = this.box(cx, 596, 340, 52, 'btnWave', can ? 1 : 0.45);
        this.clickable(lb, () => this.lock());
        this.fxt(cx, 596, locked ? 'Locked' : this.confirm ? 'Confirm lock [L]' : 'Lock [L]', 22, '#ffffff', true).setAlpha(can ? 1 : 0.6);
      }
      this.fxt(cx, 652, this.flash.text, 18, this.flash.color, true);
      this.clickable(this.box(cx, 728, 260, 48, 'btnWave'), () => this.close());
      this.fxt(cx, 728, 'Close [C]', 22, '#ffffff', true);
    }
  };
})();
