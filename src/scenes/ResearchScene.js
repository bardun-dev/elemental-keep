// ResearchScene.js — OWNER: ui-engineer
// The Wizard's Library research screen, launched over the paused home scene with { home }.
// Keys: 1-9 research an option, R or the Close button closes. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', TEAL = '#4fe0d0', RED = '#ff7a6a', GREY = '#8a90a8', GREEN = '#7dffb0';

  EL.ResearchScene = class extends Phaser.Scene {
    constructor() { super('Research'); }

    init(data) { this.home = (data && data.home) || null; }

    create() {
      if (!this.home) { this.scene.stop(); return; }
      this.dyn = [];
      this.flash = { text: '', color: GREY };
      const g = this.add.graphics();
      g.fillStyle(0x0b0d1a, 0.94); g.fillRect(0, 0, EL.W, EL.H);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(40, 80, EL.W - 80, 560, 12);
      this.input.keyboard.on('keydown', ev => {
        const k = (ev.key || '').toLowerCase();
        if (k === 'r') this.close();
        else if (/^[1-9]$/.test(k)) this.doResearch(parseInt(k, 10) - 1);
      });
      this.redraw();
    }

    fxt(x, y, str, size, color, bold, origin) {
      const t = this.add.text(x, y, str, {
        fontFamily: EL.FONT, fontSize: size + 'px', color: color || '#e8ecff',
        fontStyle: bold ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: bold ? 3 : 0
      }).setOrigin(origin == null ? 0.5 : origin, 0.5);
      this.dyn.push(t);
      return t;
    }

    btn(x, y, w, h, label, size, onClick, enabled, tex) {
      const bg = this.add.image(x, y, tex || 'btnSmall').setDisplaySize(w, h).setInteractive({ useHandCursor: true });
      const t = this.add.text(x, y, label, {
        fontFamily: EL.FONT, fontSize: size + 'px', color: '#ffffff', fontStyle: 'bold', stroke: '#0b0d16', strokeThickness: 3
      }).setOrigin(0.5);
      bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); onClick(); });
      if (enabled === false) { bg.setAlpha(0.45); t.setAlpha(0.6); }
      this.dyn.push(bg, t);
    }

    coreName() {
      const core = this.home.state.core, d = core && core.element && EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[core.element];
      return (d && d.name) || (core && core.element) || 'your';
    }

    doResearch(i) {
      const list = (EL.Research && EL.Research.list && EL.Research.list(this.home)) || [];
      const o = list[i]; if (!o) return;
      const st = EL.Research.status(this.home, o.id);
      if (st === true) { this.flash = { text: o.name + ' is already researched', color: GREY }; }
      else if (st !== 'ready') { this.flash = { text: String(st), color: RED }; }
      else {
        try { EL.Research.research(this.home, o.id); this.flash = { text: 'Researched ' + o.name, color: GREEN }; }
        catch (e) { this.flash = { text: 'Could not research that', color: RED }; }
      }
      this.redraw();
    }

    close() {
      const home = this.home;
      if (home && home.closeResearch) home.closeResearch();
      else { this.scene.stop(); if (home && home.scene) home.scene.resume(); }
    }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const nm = this.coreName();
      this.fxt(EL.W / 2, 40, "Wizard's Library — " + nm + ' Core research', 30, '#ffffff', true);
      let list = [];
      try { list = (EL.Research && EL.Research.list && EL.Research.list(this.home)) || []; } catch (e) { list = []; }
      if (!list.length) this.fxt(EL.W / 2, 300, 'No research for ' + nm + ' Cores yet', 20, GREY, false);
      list.slice(0, 9).forEach((o, i) => {
        const y = 130 + i * 62;
        let st = 'ready';
        try { st = EL.Research.status(this.home, o.id); } catch (e) { st = 'Not available'; }
        const bg = this.add.image(EL.W / 2 - 100, y, 'btn').setDisplaySize(660, 54).setInteractive({ useHandCursor: true });
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.doResearch(i); });
        this.dyn.push(bg);
        const name = this.fxt(120, y - 11, (i + 1) + '. ' + o.name, 18, st === true ? GREEN : '#ffffff', true, 0);
        const desc = this.fxt(120, y + 12, o.desc || '', 13, GREY, false, 0);
        if (desc.width > 610) desc.setScale(610 / desc.width);
        this.fxt(Math.max(440, name.x + name.width + 16), y - 11, o.matter + ' Matter', 14, GOLD, true, 0);
        if (st === true) this.fxt(EL.W - 190, y, 'Researched', 16, GREEN, true);
        else if (st === 'ready') this.btn(EL.W - 190, y, 190, 40, 'Research [' + (i + 1) + ']', 15, () => this.doResearch(i), true);
        else this.fxt(EL.W - 190, y, String(st), 12, '#ffb347', true).setWordWrapWidth(180).setAlign('center');
      });
      this.fxt(EL.W / 2, 664, this.flash.text, 15, this.flash.color, true);
      this.btn(EL.W / 2, 724, 260, 48, 'Close [R]', 22, () => this.close(), true, 'btnWave');
    }
  };
})();
