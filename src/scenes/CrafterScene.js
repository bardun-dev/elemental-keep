// CrafterScene.js — OWNER: ui-engineer
// The Crafter screen (docs/DESIGN.md v64, v65, v70), launched over the paused main base with { home }.
// Keys: 1-5 pick the second element (again to empty it), 6-9 and 0 the third (level 2 Crafter, as in the build bar),
// L or Enter twice to lock, C or B closes. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', RED = '#ff7a6a', GREY = '#8a90a8', GREEN = '#7dffb0', WARN = '#ffb347';

  EL.CrafterScene = class extends Phaser.Scene {
    constructor(key) { super(key || 'Crafter'); }   // v79: EL.CoreScene shares the drawing helpers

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
      else if (/^[0-9]$/.test(k)) {
        const n = k === '0' ? 10 : parseInt(k, 10), list = EL.Crafter.recipes(this.home);
        if (n >= 6 && EL.Crafter.canThird(this.home)) {
          if (!list.some(o => o.plus && o.plus.length)) return;
          const el = EL.ELEMENTS[n - 6];
          if (el && list.length) this.pickThird(el);
        } else if (list[n - 1]) this.pick(list[n - 1].with);
      }
    }

    pick(el) { this.picked(EL.Crafter.pick(this.home, el)); }
    pickThird(el) { this.picked(EL.Crafter.pickThird(this.home, el)); }
    picked(res) {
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

    // v94: 'Only an Electricity Core can make Overcharge' when the picked result is another Core type's, else ''
    barredText() {
      const r = EL.Crafter.barred(this.home);
      if (!r) return '';
      const core = this.elName(r.only);
      return 'Only ' + (/^[aeiou]/i.test(core) ? 'an ' : 'a ') + core + ' Core can make ' + r.name;
    }

    lock() {
      const C = EL.Crafter, on = C.active(this.home);
      if (this.barredText()) {
        this.confirm = false;
        this.flash = { text: this.barredText(), color: RED };
      } else if (C.isFull(this.home) || !C.choice(this.home) || (on && !C.third(this.home))) {
        this.confirm = false;
        this.flash = { text: String(C.lock(this.home)), color: RED };   // nothing to lock: crafter.js says why
      } else if (this.lockBlock()) {
        this.confirm = false;
        this.flash = { text: this.lockBlock(), color: RED };
      } else if (!this.confirm) {
        this.confirm = true;
        this.flash = { text: on ? 'Press again to lock: ' + C.choice(this.home).name + ' replaces ' + on.name + ' for good'
          : "Press again to lock: this can't be changed", color: WARN };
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

    // one term of the equation; key null = the empty slot. s = { y, w, h } of the row; none = a failed result
    term(x, key, name, on, s, none) {
      this.box(x, s.y, s.w, s.h, on ? 'btnSel' : 'btn');
      const iy = s.y - s.h * 0.12;
      if (on) this.icon(key, x, iy, s.h / 2, name.charAt(0));
      else this.fxt(x, iy, none ? 'X' : '?', 58, none ? RED : GREY, true);
      const t = this.fxt(x, s.y + s.h / 3, on ? name : none ? 'Nothing' : '?', 20, on ? '#ffffff' : none ? RED : GREY, true);
      if (t.width > s.w - 14) t.setScale((s.w - 14) / t.width);
    }

    // one element button; key = its number key
    elBox(x, y, w, h, el, key, sel, a, onClick) {
      this.clickable(this.box(x, y, w, h, sel ? 'btnSel' : 'btn', a), onClick);
      this.icon('el_' + el, x, y - h * 0.09, h * 0.45, this.elName(el).charAt(0), a);
      this.fxt(x, y + h * 0.34, this.elName(el), 16, '#ffffff', true).setAlpha(a);
      this.fxt(x - w / 2 + 16, y - h / 2 + 11, '[' + key + ']', 12, '#c9d0ee', true).setAlpha(a);
    }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const C = EL.Crafter, home = this.home, cx = EL.W / 2;
      const core = home.state.core, list = C.recipes(home), base = C.base(home);

      this.fxt(cx, 42, 'Crafter' + (core && core.element ? ' - ' + this.elName(core.element) + ' Core' : ''), 32, '#ffffff', true);
      if (!list.length || !base) this.fxt(cx, 340, 'Nothing to craft for this Core yet', 20, GREY);
      else this.drawCraft(list, base);
      this.fxt(cx, this.flashY || 652, this.flash.text, 18, this.flash.color, true);
      this.clickable(this.box(cx, 728, 260, 48, 'btnWave'), () => this.close());
      this.fxt(cx, 728, 'Close [C]', 22, '#ffffff', true);
    }

    // v70: a level 2 Crafter has a third term and a second row of elements
    drawCraft(list, base) {
      const C = EL.Crafter, home = this.home, cx = EL.W / 2;
      const thirds = list.some(o => o.plus && o.plus.length);   // v77: some Cores' recipes take none
      const two = C.canThird(home) && thirds;
      const r = C.choice(home), first = C.first(home), third = C.third(home), on = C.active(home);
      const locked = C.isLocked(home), full = C.isFull(home) || (locked && !thirds);
      const block = full ? '' : this.lockBlock(), wave = home.state.phase !== 'build';
      const none = !!first && !!third && !r, barred = none ? this.barredText() : '';
      const Y = two ? { desc: 262, state: 310, sub: 336, lock: 606, flash: 656 } : { desc: 325, state: 388, sub: 414, lock: 596, flash: 652 };
      this.flashY = Y.flash;

      const s = two ? { y: 165, w: 170, h: 130 } : { y: 190, w: 190, h: 150 };
      const xs = two ? [152, 392, 632, 872] : [212, cx, 812];
      const signs = two ? [[272, '+'], [512, '+'], [752, '=']] : [[362, '+'], [662, '=']];
      signs.forEach(g => this.fxt(g[0], s.y, g[1], 48, '#ffffff', true));
      this.term(xs[0], 'el_' + base, this.elName(base), true, s);
      this.term(xs[1], first && 'el_' + first.with, first ? this.elName(first.with) : '?', !!first, s);
      if (two) this.term(xs[2], third && 'el_' + third, third ? this.elName(third) : '?', !!third, s);
      this.term(xs[xs.length - 1], r && r.icon, r ? r.name : '?', !!r, s, none);

      const failed = none ? [base, first.with, third].map(e => this.elName(e)) : null;
      this.fxt(cx, Y.desc, r ? r.desc : barred ? barred + '.' : failed ? failed[0] + ', ' + failed[1] + ' and ' + failed[2] + ' make nothing together.'
        : 'Pick a second element below to see what it makes.', 22, r ? '#e8ecff' : failed ? RED : GREY).setWordWrapWidth(860);

      let state = 'The Crafter does nothing yet', color = WARN;
      if (full) { state = 'Locked - working in all your bases'; color = GREEN; }
      else if (on && !third) { state = 'Working: ' + on.name + '. The third slot is free'; color = GREEN; }
      else if (on && barred) state = 'Working now: ' + on.name + ', and it stays. Pick another third element';
      else if (on) state = 'Working now: ' + on.name + (r ? '. Lock again to replace it with ' + r.name : ', and it stays. These three make nothing');
      else if (r) state = 'It does nothing yet: lock it to make it work';
      else if (barred) state = 'This Core cannot make it: change an element';
      else if (failed) state = 'These elements make nothing: change one of them';
      this.fxt(cx, Y.state, state, 18, color, true);
      if (full) this.fxt(cx, Y.sub, 'Only selling the Crafter removes it', 14, GREY);
      else if (block && !barred) this.fxt(cx, Y.sub, wave ? 'A wave is running: locking waits until after it' : block, 14, WARN);

      const step = two ? 150 : Math.min(180, 900 / list.length), w = step - 10;
      const rowX = (i, n) => cx + (i - (n - 1) / 2) * step;
      if (two) {
        this.fxt(82, 412, '2nd', 18, GREY, true);
        this.fxt(82, 520, '3rd', 18, GREY, true);
      }
      list.forEach((o, i) => {
        const sel = !!first && first.with === o.with, a = locked ? (sel ? 0.75 : 0.35) : 1;
        this.elBox(rowX(i, list.length), two ? 412 : 494, w, two ? 84 : 112, o.with, i + 1, sel, a, () => this.pick(o.with));
      });
      if (two) {
        EL.ELEMENTS.forEach((el, i) => {
          const sel = third === el, a = full ? (sel ? 0.75 : 0.35) : first ? 1 : 0.45;
          this.elBox(rowX(i, EL.ELEMENTS.length), 520, w, 84, el, (i + 6) % 10, sel, a, () => this.pickThird(el));
        });
      } else this.fxt(cx, 562, thirds ? 'A level 2 Crafter (Core 5) takes a third element' : 'No third-element recipes for this Core yet', 13, GREY);

      const can = !full && !!r && !block && !(on && !third);
      const lb = this.box(cx, Y.lock, 340, two ? 48 : 52, 'btnWave', can ? 1 : 0.45);
      this.clickable(lb, () => this.lock());
      this.fxt(cx, Y.lock, full ? 'Locked' : this.confirm ? 'Confirm lock [L]' : on ? 'Lock third [L]' : 'Lock [L]', 22, '#ffffff', true).setAlpha(can ? 1 : 0.6);
    }
  };
})();
