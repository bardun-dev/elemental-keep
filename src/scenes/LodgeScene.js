// LodgeScene.js — OWNER: ui-engineer
// The Summoner's Lodge screen, launched over the paused home scene with { home }.
// Army editor, raid target list, base export/import (DOM textareas), Raid! and Back.
// Keys: W/S/Up/Down move, A/D/Left/Right switch pane, 1-9 add a type, Q/E move slot, X remove,
// Y copy my base code, I focus the import box, Enter raid, B back. Never Escape.
window.EL = window.EL || {};

(function () {
  const GOLD = '#ffd34d', TEAL = '#4fe0d0', RED = '#ff7a6a', GREY = '#8a90a8', GREEN = '#7dffb0', VIOLET = '#bfa8ff';
  const ROWS = 7;

  EL.LodgeScene = class extends Phaser.Scene {
    constructor() { super('Lodge'); }

    init(data) { this.home = (data && data.home) || null; }

    create() {
      const home = this.home;
      if (!home) { this.scene.stop(); return; }
      this.cleaned = false;
      if (EL.Summoner && EL.Summoner.cleanArmy) { try { EL.Summoner.cleanArmy(home); } catch (e) {} }
      this.st = home.state;
      this.army = (this.st.army || (EL.SUMMON && EL.SUMMON.defaultArmy) || []).slice();
      this.pane = 'target';
      this.armySel = 0;
      this.tSel = 0; this.tTop = 0;
      this.dyn = [];
      home.importedBases = home.importedBases || [];
      this.targets = this.buildTargets();
      this.flash = { text: '', color: GREY };

      const g = this.add.graphics();
      g.fillStyle(0x0b0d1a, 0.94); g.fillRect(0, 0, EL.W, EL.H);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(16, 70, 512, 580, 12); g.fillRoundedRect(536, 70, 472, 580, 12);
      this.header();
      this.fxt(272, 90, 'Army', 18, TEAL, true);
      this.fxt(772, 90, 'Targets', 18, VIOLET, true);

      this.buildDom();
      this.onResize = () => this.placeDom();
      window.addEventListener('resize', this.onResize);
      this.scale.on('resize', this.onResize);
      this.events.once('shutdown', () => this.cleanup());
      this.events.once('destroy', () => this.cleanup());

      this.input.keyboard.on('keydown', ev => this.onKey(ev));
      this.redraw();
      this.time.delayedCall(50, () => this.placeDom());
    }

    // ------------------------------------------------------------ helpers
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

    // all summonable minion types (not bosses)
    allTypes() {
      const c = (EL.SUMMON && EL.SUMMON.cost) || {}, M = EL.MINIONS || {};
      const only = {};   // minions that only a summonOnly tile (Illusion Pool) summons never show here
      for (const id in (EL.ELEMENT_DEFS || {})) { const t = EL.ELEMENT_DEFS[id].tile; if (t && t.summonOnly) only[t.summonOnly] = true; }
      return Object.keys(M).filter(k => !M[k].boss && !only[k] && (this.cost(k) > 0 || c[k] > 0));
    }
    // refusal text from EL.Summoner.canUse, or '' when usable
    refusal(k) {
      if (!(EL.Summoner && EL.Summoner.canUse)) return '';
      const r = EL.Summoner.canUse(this.home, k);
      return r === true ? '' : String(r || 'Not available');
    }
    types() { return this.allTypes().filter(k => !this.refusal(k)).slice(0, 9); }   // keys 1-9
    lockedTypes() { return this.allTypes().filter(k => this.refusal(k)); }
    mname(t) {
      const m = (EL.MINIONS || {})[t];
      return ((m && m.name) || t) + (m && m.group > 1 ? ' ×' + m.group : '');
    }
    role(t) { return EL.minionRole((EL.MINIONS || {})[t]); }
    cost(t) {
      if (EL.Summoner && EL.Summoner.armyCost) { const v = EL.Summoner.armyCost(t); if (v != null) return v; }
      const m = (EL.MINIONS || {})[t];
      if (m && m.summonCost > 0) return m.summonCost;
      return ((EL.SUMMON && EL.SUMMON.cost) || {})[t] || 0;
    }
    // v70: the best Lodge's name ("Homestead" with that Crafter result), picture and health
    header() {
      const S = EL.Structures, ls = (this.st.structures || []).filter(b => b.kind === 'lodge' && !b.dead);
      const b = ls.slice().sort((a, c) => (c.level || 1) - (a.level || 1))[0];
      const name = (S && S.displayName && S.displayName(this.home, b || 'lodge')) || "Summoner's Lodge";
      const t = this.fxt(EL.W / 2, 34, name, 34, '#ffffff', true);
      if (!b) return;
      const tex = S && S.textureFor ? S.textureFor(this.home, 'lodge') : 'lodge';
      if (tex && this.textures.exists(tex)) {
        const ic = this.add.image(EL.W / 2 - t.width / 2 - 36, 34, tex);
        ic.setScale(52 / Math.max(ic.width, ic.height, 1));
      }
      const hp = ls.map(l => Math.ceil(l.hp) + ' / ' + l.maxHp).join(',  ');
      this.fxt(EL.W / 2, 60, (ls.length > 1 ? ls.length + ' of them, HP ' : 'HP ') + hp, 12, GREY, false);
    }

    // raid energy of one Lodge, before tiles and Crafter bonuses
    attackOf(lodge) {
      if (EL.Summoner && EL.Summoner.lodgeEnergy) return EL.Summoner.lodgeEnergy(this.st, lodge, 'attack') || 0;
      const a = EL.SUMMON && EL.SUMMON.attackEnergy;
      return (a && a[((lodge && lodge.level) || 1) - 1]) || 0;
    }
    baseEnergy() {
      const ls = (this.st.structures || []).filter(b => b.kind === 'lodge' && !b.dead);
      return ls.reduce((m, l) => Math.max(m, this.attackOf(l)), 0);
    }
    tileBonus() {
      try { return (EL.Summoner && EL.Summoner.tileEnergy && Math.round(EL.Summoner.tileEnergy(this.st))) || 0; } catch (e) { return 0; }
    }
    tileSources() {
      const names = [];
      (this.st.structures || []).forEach(b => {
        if (!b || b.dead || b.category !== 'element') return;
        const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[b.type], td = d && d.tile;
        if (td && td.energy > 0) { const n = d.name || td.name || b.type; if (names.indexOf(n) < 0) names.push(n); }
      });
      return names.join('/');
    }
    raidEnergy() {
      try { if (EL.Summoner && EL.Summoner.raidEnergy) return EL.Summoner.raidEnergy(this.st); } catch (e) { /* fall back */ }
      return this.baseEnergy() + this.tileBonus();
    }
    lodgeCount() { return (this.st.structures || []).filter(b => b.kind === 'lodge' && !b.dead).length; }

    buildTargets() {
      const out = [];
      (EL.RAID_BASES || []).forEach(b => out.push({ id: b.id, name: b.name, reward: b.reward || null, layout: b.layout, imported: false }));
      this.home.importedBases.forEach(b => out.push(b));
      return out;
    }

    saveArmy() {
      if (EL.Summoner && EL.Summoner.setArmy) {
        EL.Summoner.setArmy(this.home, this.army.slice());
        if (this.st.army) this.army = this.st.army.slice();
      } else this.st.army = this.army.slice();
      this.armySel = Math.min(this.armySel, Math.max(0, this.army.length - 1));
    }

    say(text, color) { this.flash = { text: text || '', color: color || GREY }; if (this.flashTxt) this.flashTxt.setText(this.flash.text).setColor(this.flash.color); }

    // ------------------------------------------------------------ army actions
    addType(t) {
      const max = (EL.SUMMON && EL.SUMMON.armySlots) || 6;
      if (this.army.length >= max) { this.say('Army is full (' + max + ' slots)', RED); this.redraw(); return; }
      this.army.push(t); this.armySel = this.army.length - 1; this.saveArmy(); this.say('', GREY); this.redraw();
    }
    removeSel() {
      if (!this.army.length) return;
      this.army.splice(this.armySel, 1); this.saveArmy(); this.redraw();
    }
    moveSel(d) {
      const i = this.armySel, j = i + d;
      if (j < 0 || j >= this.army.length) return;
      const t = this.army[i]; this.army[i] = this.army[j]; this.army[j] = t;
      this.armySel = j; this.saveArmy(); this.redraw();
    }

    // ------------------------------------------------------------ actions
    lockOf(t) {
      if (!t || t.imported || !t.id) return '';
      try { return (EL.Summoner && EL.Summoner.raidLockReason ? EL.Summoner.raidLockReason(this.st, t.id) : '') || ''; } catch (e) { return ''; }
    }

    raid() {
      const t = this.targets[this.tSel];
      if (!t) { this.say('Pick a target first', RED); return; }
      const why = this.lockOf(t);
      if (why) { this.say(t.name + ': ' + why, RED); return; }
      if (!this.army.length) { this.say('Add at least one minion to your army', RED); this.pane = 'army'; this.redraw(); return; }
      const home = this.home;
      this.saveArmy();
      this.scene.stop();
      home.startRaid({ id: t.id || null, name: t.name, reward: t.imported ? null : (t.reward || null), layout: t.layout });
    }

    back() {
      const home = this.home;
      if (home && home.closeLodge) home.closeLodge();
      if (this.scene.isActive('Lodge')) this.scene.stop();
    }

    onKey(ev) {
      const k = (ev.key || '').toLowerCase();
      if (k === 'enter') { this.raid(); return; }
      if (k === 'b') { this.back(); return; }
      if (k === 'y') { this.copyExport(); return; }
      if (k === 'i') { if (this.importArea) { this.importArea.focus(); ev.preventDefault && ev.preventDefault(); } return; }
      if (k === 'arrowleft' || k === 'a') { this.pane = 'army'; this.redraw(); return; }
      if (k === 'arrowright' || k === 'd') { this.pane = 'target'; this.redraw(); return; }
      if (k === 'arrowup' || k === 'w') { this.step(-1); return; }
      if (k === 'arrowdown' || k === 's') { this.step(1); return; }
      if (k === 'q') { this.moveSel(-1); return; }
      if (k === 'e') { this.moveSel(1); return; }
      if (k === 'x' || k === 'delete' || k === 'backspace') { this.removeSel(); return; }
      if (/^[1-9]$/.test(k)) { const t = this.types()[parseInt(k, 10) - 1]; if (t) this.addType(t); }
    }

    step(d) {
      if (this.pane === 'army') {
        if (!this.army.length) return;
        this.armySel = (this.armySel + d + this.army.length) % this.army.length;
      } else {
        if (!this.targets.length) return;
        this.tSel = (this.tSel + d + this.targets.length) % this.targets.length;
      }
      this.redraw();
    }

    // ------------------------------------------------------------ drawing
    // trait note of an army row, kept between the minion's name (left) and its energy label (right)
    armyNote(t, y, left, right) {
      const H = EL.Hud;
      if (!H) return;
      const d = H.minionDef ? H.minionDef(t) : (EL.MINIONS || {})[t];
      let own = (H.evadeText && H.evadeText(d)) || (H.dodgeText && H.dodgeText(d)) || (H.splitText && H.splitText(d)) || (H.rangeText && H.rangeText(d)) || (H.arcText && H.arcText(d)) || (H.barrierText && H.barrierText(d)) || '';
      if (!own && H.trailText) own = H.trailText(d).split(', ')[0].replace('Burns enemies it passes: ', 'Burns foes: ');
      const leaves = H.deathSpawnText ? H.deathSpawnText(d) : '';   // v103: Cinder Demon
      if (leaves) own = [own, leaves].filter(Boolean).join('; ');
      const guard = H.guardText ? H.guardText(d) : '';
      const join = g => [own, g].filter(Boolean).join('; ');
      const venom = H.venomText ? H.venomText(d) : '';
      const phase = H.phaseText ? H.phaseText(d) : '';
      const two = !!(venom || phase);   // v84: poison (v87: phasing) goes on two smaller lines
      const lines = (g, v) => [join(g), v, phase].filter(Boolean).join('\n');
      let str = lines(guard, venom);
      if (!str) return;
      const room = right - left, n = this.dynText(0, y, str, two ? 10 : 12, GREY, true, 0);
      if (two) n.setAlign('center');
      if (n.width > room) {
        str = lines(guard.replace(/^Takes .* for friends/, 'Guards friends'),
          venom.replace(/^Its hits poison minions: (.*) for /, 'Poisons: $1, '));
        n.setText(str);
      }
      if (n.width > room) n.setScale(room / n.width);
      n.x = Math.max(left, Math.min(310, right - n.displayWidth));
    }

    redraw() {
      this.dyn.forEach(o => o.destroy()); this.dyn = [];
      const SM = EL.SUMMON || {}, max = SM.armySlots || 6;
      const armyActive = this.pane === 'army';

      // army rows
      this.dynText(272, 114, 'Slot order = summon order  (' + this.army.length + '/' + max + ')', 12, GREY, false);
      for (let i = 0; i < max; i++) {
        const y = 140 + i * 34, t = this.army[i], sel = armyActive && i === this.armySel;
        const bg = this.add.image(272, y, sel ? 'btnSel' : 'btn').setDisplaySize(480, 30).setInteractive({ useHandCursor: true });
        bg.setAlpha(t ? 1 : 0.35);
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.pane = 'army'; if (t) this.armySel = i; this.redraw(); });
        this.dyn.push(bg);
        if (t) {
          const tex = 'enemy_' + t;
          if (this.textures.exists(tex)) {
            const ic = this.add.image(50, y, tex); ic.setScale(Math.min(1, 24 / Math.max(ic.width, ic.height, 1))); this.dyn.push(ic);
          }
          const nameT = this.dynText(74, y, (i + 1) + '. ' + this.mname(t), 16, '#ffffff', true, 0);
          const costT = this.dynText(500, y, this.cost(t) + ' energy', 14, VIOLET, true, 1);
          const role = this.role(t), roleT = this.dynText(74 + nameT.width + 8, y, role.name, 13, role.color, true, 0);   // v89
          this.armyNote(t, y, roleT.x + roleT.width + 10, 500 - costT.width - 10);
        } else this.dynText(74, y, (i + 1) + '. (empty)', 14, GREY, false, 0);
      }
      const rowsEnd = 140 + max * 34;
      const hasSel = this.army.length > 0;
      this.dynBtn(110, rowsEnd + 6, 160, 30, 'Move up [Q]', 13, () => { this.pane = 'army'; this.moveSel(-1); }, hasSel && this.armySel > 0);
      this.dynBtn(272, rowsEnd + 6, 160, 30, 'Move down [E]', 13, () => { this.pane = 'army'; this.moveSel(1); }, hasSel && this.armySel < this.army.length - 1);
      this.dynBtn(434, rowsEnd + 6, 160, 30, 'Remove [X]', 13, () => { this.pane = 'army'; this.removeSel(); }, hasSel);

      // add buttons: every type has its place; three columns once two would not hold them (v77)
      const types = this.types(), locked = this.lockedTypes();
      const count = types.length + locked.length, cols = count > 12 ? 3 : 2;
      const top = rowsEnd + 35, rows = Math.ceil(count / cols);
      const step = Math.min(34, Math.floor((578 - top) / Math.max(1, rows))), bh = step - 3;
      const bw = cols === 3 ? 164 : 232;
      const bx = i => cols === 3 ? 102 + (i % 3) * 170 : 150 + (i % 2) * 244;
      const by = i => top + Math.floor(i / cols) * step + step / 2;
      const fit = t => { if (t.width > bw - 8) t.setScale((bw - 8) / t.width); return t; };
      types.forEach((t, i) => {
        this.dynBtn(bx(i), by(i), bw, bh, '', 13, () => this.addType(t), this.army.length < max);
        const label = fit(this.dynText(bx(i), by(i) - 5, this.mname(t) + '  ' + this.cost(t) + ' [' + (i + 1) + ']', bh < 30 ? 12 : 13, '#ffffff', true));
        const leaves = EL.Hud && EL.Hud.deathSpawnText ? EL.Hud.deathSpawnText(EL.Hud.minionDef(t)) : '';   // v103
        const kind = fit(this.dynText(bx(i), by(i) + (bh < 30 ? 6 : 8), this.role(t).name + (leaves ? ' - ' + leaves.replace(/^L/, 'l').replace(/ when it dies$/, ' on death') : ''),
          bh < 30 ? 10 : 11, this.role(t).color, true));   // v89
        if (this.army.length >= max) { label.setAlpha(0.6); kind.setAlpha(0.6); }
      });
      locked.forEach((t, j) => {
        const i = types.length + j, x = bx(i), y = by(i);
        const nm = this.mname(t), why = this.refusal(t);
        this.dynBtn(x, y, bw, bh, '', 13, () => this.say(nm + ': ' + why, RED), false);
        if (cols === 3) {   // name above, reason below
          fit(this.dynText(x, y - 6, nm + ' (' + this.role(t).name + ')', 11, '#ffb347', true));
          fit(this.dynText(x, y + 7, why.replace(/^Needs a Core that started as (.+), or \1 in your Portal Base$/, 'Needs a $1 start, or a $1 Portal Core'), 9, '#ffb347', false));
        } else fit(this.dynText(x, y, nm + ' (' + this.role(t).name + ') - ' + why, 11, '#ffb347', false));
      });
      {
        const core = (this.st.structures || []).find(b => b.kind === 'core' && !b.dead);
        const byEl = e => { const M = EL.MINIONS || {}; for (const k of Object.keys(M)) if (M[k].element === e) return k; return M[e] ? e : null; };
        const cmId = core && core.level >= 3 && core.element ? byEl(core.element) : null;
        const cm = cmId ? EL.MINIONS[cmId] : null;
        const cd = core && core.element ? (EL.ELEMENT_DEFS || {})[core.element] : null;
        let line4 = '';
        if (core && core.level >= 4) {
          const names = types.map(k => this.mname(k));   // v74: every allowed minion, the Portal Core's too
          if (names.length) line4 = ((cd && cd.name) || core.element) + ' Core: ' + names.join(' + ') + ' unlocked';
        }
        const line = line4 ? line4 : cm ? (((cd && cd.name) || core.element) + ' Core: ' + this.mname(cmId) + ' (' + EL.minionRole(cm).name + ') unlocked' + (cm.evade > 0 ? ' (' + EL.Hud.evadeText(cm) + ')' : '') + (cm.guard > 0 && EL.Hud.guardText(cm) ? ' (' + EL.Hud.guardText(cm) + ')' : '') + (cm.split > 0 ? ' (' + EL.Hud.splitText(cm) + ')' : '') + [EL.Hud.dodgeText(cm), EL.Hud.rangeText(cm), EL.Hud.phaseText(cm), EL.Hud.venomText(cm), EL.Hud.arcText(cm), EL.Hud.deathSpawnText(cm)].filter(Boolean).map(x => ' (' + x + ')').join('')) : 'Level 3 Cores unlock a minion';
        const lineT = this.dynText(272, 600, line, 12, GREY, true);
        if (lineT.width > 496) lineT.setScale(496 / lineT.width);
      }
      // v89: what the types go for
      const roles = [];
      for (const k in EL.MINION_ROLES) if (!roles.some(r => r.name === EL.MINION_ROLES[k].name)) roles.push(EL.MINION_ROLES[k]);
      const parts2 = roles.map(r => [this.dynText(0, 672, r.name, 13, r.color, true, 0), this.dynText(0, 672, r.goes, 13, GREY, false, 0)]);
      let lx = EL.W / 2 - (parts2.reduce((w, p) => w + p[0].width + 4 + p[1].width, 0) + 14 * (parts2.length - 1)) / 2;
      parts2.forEach(([a, b]) => { a.x = lx; b.x = lx + a.width + 4; lx = b.x + b.width + 14; });
      const total = this.army.reduce((n, t) => n + this.cost(t), 0), en = this.raidEnergy();
      this.dynText(272, 620, 'Army cost ' + total + '   |   Raid energy ' + en + (this.tileBonus() > 0 ? ' (incl. ' + this.tileBonus() + ' from tiles)' : '') + (total > en ? '  (too many)' : ''),
        13, total > en ? RED : GOLD, true);
      if (this.lodgeCount() > 1) {
        let add = 0, mult = 1;
        try {
          const S = EL.Summoner, ls = S.lodges(this.st), c = S.cfg();
          for (const l of ls.slice(1)) add += (c.secondLodgeRaidShare || 0) * this.attackOf(l);
          add = Math.round(add);
          mult = S.energyMult({ state: this.st, isRaid: false }) || 1;
        } catch (e) { add = 0; }
        const mt = Math.abs(mult - 1) > 0.001 ? ', bonus x' + Math.round(mult * 100) / 100 : '';
        const t = this.dynText(272, 587, this.lodgeCount() + ' Lodges: ' + (this.lodgeCount() > 2 ? 'the others add +' : 'second Lodge +') + add + ' energy (full)' + mt + '; raid energy ' + en, 12, GREY, true);
        if (t.width > 496) t.setScale(496 / t.width);
      }
      let gw = 0, il = 0;
      const ilBy = {};   // v87: summonOnly tiles, per minion (Illusions, Skeletons)
      const addOnly = td => { il += td.summon || 0; ilBy[td.summonOnly] = (ilBy[td.summonOnly] || 0) + (td.summon || 0); };
      (this.st.structures || []).forEach(b => {
        if (!b || b.dead || b.category !== 'element') return;
        const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[b.type], td = d && d.tile;
        if (td && td.summon > 0) { if (td.summonOnly) addOnly(td); else gw += td.summon; }
      });
      const gmx = EL.SUMMON && EL.SUMMON.gatewayMax;
      if (gmx > 0) gw = Math.min(gw, gmx);
      if (gw > 0) this.dynText(272, 640, 'Gateways: +' + Math.round(gw) + ' energy per home wave', 12, GREY, true);
      if (EL.Summoner && EL.Summoner.illusionTiles) {
        il = 0; Object.keys(ilBy).forEach(k => delete ilBy[k]);
        EL.Summoner.illusionTiles(this.st).forEach(t => { const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[t.type]; if (d && d.tile) addOnly(d.tile); });
      }
      if (il > 0) {
        const parts = Object.keys(ilBy).map(k => (k === 'illusion' ? 'Illusion' : this.mname(k)) + 's +' + Math.round(ilBy[k]));
        this.dynText(272, 658, parts.join(', ') + ' energy per home wave', 12, GREY, true);
      }

      // targets
      const n = this.targets.length;
      if (this.tSel < this.tTop) this.tTop = this.tSel;
      if (this.tSel >= this.tTop + ROWS) this.tTop = this.tSel - ROWS + 1;
      for (let k = 0; k < ROWS; k++) {
        const i = this.tTop + k, t = this.targets[i];
        if (!t) break;
        const y = 126 + k * 40, sel = i === this.tSel;
        const bg = this.add.image(772, y, sel ? 'btnSel' : 'btn').setDisplaySize(448, 36).setInteractive({ useHandCursor: true });
        bg.setAlpha(armyActive && sel ? 0.7 : 1);
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.pane = 'target'; this.tSel = i; this.redraw(); });
        this.dyn.push(bg);
        const lv = (t.layout && t.layout.core && t.layout.core.level) || 1;
        const won = !t.imported && this.st.raidsWon && this.st.raidsWon[t.id];
        const lock = won ? '' : this.lockOf(t);
        this.dynText(556, y - 7, t.name, 15, lock ? '#8a8a8a' : '#ffffff', true, 0);
        const bs = (this.st.raidStars && this.st.raidStars[t.id]) | 0;
        this.dynText(556, y + 9, 'Core Lv ' + lv + (t.imported ? '  (imported)' : ''), 11, GREY, false, 0);
        if (!t.imported && t.id) this.dynText(700, y + 9, '\u2605'.repeat(bs) + '\u2606'.repeat(3 - bs) + (bs >= 3 ? ' Trophy' : ''), 12, bs > 0 ? GOLD : GREY, true, 0);
        let rw, rc = GOLD;
        if (lock) { rw = lock; rc = '#8a8a8a'; }
        else if (t.imported) { rw = 'no reward'; rc = GREY; }
        else if (won) { rw = 'won'; rc = GREEN; }
        else if (t.reward) rw = '+' + (t.reward.matter || 0) + ' Matter';
        else { rw = 'no reward'; rc = GREY; }
        this.dynText(988, y, rw, 13, rc, true, 1);
      }
      if (this.tTop > 0) this.dynText(772, 108, 'more above (W)', 10, GREY, false);
      if (this.tTop + ROWS < n) this.dynText(772, 126 + ROWS * 40 - 8, 'more below (S)', 10, GREY, false);
      if (!n) this.dynText(772, 200, 'No targets yet. Import a base code below.', 14, GREY, false);

      // footer
      this.flashTxt = this.dynText(EL.W / 2, 666, this.flash.text, 15, this.flash.color, true);
      this.dynBtn(200, 724, 260, 48, 'Back [B]', 22, () => this.back(), true, 'btnWave');
      this.dynBtn(740, 724, 340, 48, 'Raid! [Enter]', 24, () => this.raid(), this.army.length > 0 && n > 0 && !this.lockOf(this.targets[this.tSel]), 'btnWave');
      this.dynText(EL.W / 2, 696, 'W/S pick   A/D switch Army and Targets   1-' + Math.max(1, types.length) + ' add a minion   Y copy my base   I import', 11, GREY, false);
    }

    // ------------------------------------------------------------ DOM (export / import)
    buildDom() {
      const css = document.createElement('style');
      css.textContent =
        '.ekl{position:fixed;box-sizing:border-box;overflow:hidden;color:#e8ecff;font-family:system-ui,Segoe UI,Arial,sans-serif;z-index:50}' +
        '.ekl *{box-sizing:border-box;font-family:inherit}' +
        '.ekl label{display:block;color:#9aa3c7;margin:2px 0}' +
        '.ekl textarea{width:100%;height:46px;resize:none;background:#12152a;color:#e8ecff;border:1px solid #3a4272;border-radius:4px;padding:3px 5px;font:11px monospace}' +
        '.ekl button{background:#2b3354;color:#fff;border:1px solid #5a648f;border-radius:5px;padding:3px 9px;margin:2px 4px 2px 0;cursor:pointer;font-weight:600;font-size:inherit}' +
        '.ekl button:hover{background:#3b4574}.ekl .m{min-height:16px;font-weight:600}';
      const mk = (tag, props) => {
        const e = document.createElement(tag);
        if (props) Object.keys(props).forEach(k => { if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; });
        return e;
      };
      const root = mk('div', { className: 'ekl' });
      root.appendChild(css);
      this.root = root;
      const btn = (label, fn) => { const b = mk('button', { text: label, type: 'button' }); b.addEventListener('click', () => { fn(); b.blur(); }); return b; };

      root.appendChild(mk('label', { text: 'Export my base (code to share)' }));
      this.exportArea = mk('textarea', { readOnly: true });
      let code = '';
      try { code = EL.BaseCode && EL.BaseCode.encode ? EL.BaseCode.encode(this.st) : ''; } catch (e) { code = ''; }
      this.exportArea.value = code || '(base code not available)';
      root.appendChild(this.exportArea);
      root.appendChild(btn('Copy [Y]', () => this.copyExport()));

      root.appendChild(mk('label', { text: 'Import base code (paste, then Load)' }));
      this.importArea = mk('textarea', { placeholder: 'EK2:...' });
      root.appendChild(this.importArea);
      root.appendChild(btn('Load [Enter in box]', () => this.doImport()));
      root.appendChild(btn('Focus box [I]', () => this.importArea.focus()));
      this.domMsg = mk('div', { className: 'm' });
      root.appendChild(this.domMsg);

      root.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Tab') { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return; }
        if (e.key === 'Enter' && e.target === this.importArea) { e.preventDefault(); this.doImport(); }
      });
      document.body.appendChild(root);
      this.placeDom();
    }

    placeDom() {
      if (!this.root || !this.game || !this.game.canvas) return;
      const r = this.game.canvas.getBoundingClientRect(), s = r.width / EL.W;
      const st = this.root.style;
      st.left = (r.left + 548 * s) + 'px'; st.top = (r.top + 424 * s) + 'px';
      st.width = (448 * s) + 'px'; st.height = (222 * s) + 'px';
      st.fontSize = Math.max(9, 12 * s) + 'px';
    }

    domSay(text, color) { if (this.domMsg) { this.domMsg.textContent = text || ''; this.domMsg.style.color = color || '#9aa3c7'; } }

    copyExport() {
      const a = this.exportArea; if (!a) return;
      const ok = () => this.domSay('Copied.', '#7dffb0');
      const fallback = () => { a.focus(); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { this.domSay('Press Ctrl+C to copy.', '#ffd34d'); } a.blur(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(a.value).then(ok, fallback);
      else fallback();
    }

    doImport() {
      const str = (this.importArea.value || '').trim();
      if (!str) { this.domSay('Paste a base code first.', '#ff7a6a'); return; }
      if (!EL.BaseCode || !EL.BaseCode.decode) { this.domSay('Importing is not available.', '#ff7a6a'); return; }
      let res;
      try { res = EL.BaseCode.decode(str); } catch (e) { res = 'Could not read that code.'; }
      if (typeof res === 'string' || !res) { this.domSay(typeof res === 'string' ? res : 'Could not read that code.', '#ff7a6a'); return; }
      const key = JSON.stringify(res);
      const dup = this.home.importedBases.find(b => { try { return JSON.stringify(b.layout) === key; } catch (e) { return false; } });
      if (dup) {
        this.targets = this.buildTargets();
        const di = this.targets.indexOf(dup);
        if (di >= 0) this.tSel = di;
        this.pane = 'target'; this.importArea.value = '';
        this.domSay('Already loaded: ' + dup.name, '#ffd36a');
        this.importArea.blur(); this.redraw();
        return;
      }
      const t = { id: null, name: res.name || 'Imported base', reward: null, layout: res, imported: true };
      let dropped = null;
      while (this.home.importedBases.length >= 10) dropped = this.home.importedBases.shift();
      this.home.importedBases.push(t);
      this.targets = this.buildTargets();
      this.tSel = this.targets.length - 1; this.pane = 'target';
      this.importArea.value = '';
      this.domSay('Loaded: ' + t.name + ' (no reward)' + (dropped ? '. Oldest import dropped (max 10).' : ''), '#7dffb0');
      this.importArea.blur();
      this.redraw();
    }

    cleanup() {
      if (this.cleaned) return; this.cleaned = true;
      window.removeEventListener('resize', this.onResize);
      if (this.scale) this.scale.off('resize', this.onResize);
      if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
      this.root = null;
    }
  };
})();
