// towers.js â€” OWNER: combat-engineer
// Tower targeting and firing. Damage itself is applied in combat.js.
window.EL = window.EL || {};

EL.Towers = {
  // Stats after upgrades. b.dmgMult / b.rangeMult (v69 Blowtorch / Stardust; missing = 1) are applied
  // here and nowhere else: hits, beams, auras and range. Never burn, bleed, poison or minRange.
  // b.rateMult (v90 Overcharge; missing = 1), here only too: rate and ghostEvery divided by it;
  // beam, aura and devour (they have no pauses) multiplied by it.
  stats(b) {
    const d = b && b.form;
    const dm = (b && b.dmgMult) || 1, rm = (b && b.rangeMult) || 1, am = (b && b.rateMult) || 1;
    if (!d) {
      if (!b || b.kind !== 'tower') return null;
      const a = this.plainAttack();
      return {
        inert: false, damage: (a.damage || 0) * dm, range: (a.range || 0) * rm, rate: Math.max(50, (a.rate || 1000) / am),
        burn: 0, bleed: 0, filter: 0, filterTime: 0, poison: 0, poisonTime: 0, poisonMiss: 0,
        hypno: 0, confuse: 0, confuseTime: 0, beam: 0, aura: 0, auraBlind: 0, cloud: false, devour: 0,
        stun: 0, stunChance: 0, nova: false, strike: false
      };
    }
    return {
      inert: !!d.inert,
      damage: (d.damage || 0) * dm,
      range: d.inert ? 0 : (d.range || 0) * rm,
      rate: Math.max(50, (d.rate || 1000) / am),
      burn: d.burn || 0,
      burnTime: d.burnTime || 0,
      bleed: d.bleed || 0,
      filter: d.filter || 0,
      filterTime: d.filterTime || 0,
      poison: d.poison || 0,
      poisonTime: d.poisonTime || 0,
      poisonMiss: Math.max(0, Math.min(0.9, d.poisonMiss || 0)),
      confuse: d.confuse || 0,
      confuseTime: d.confuseTime || 0,
      hypno: d.hypno || 0,
      beam: d.inert ? 0 : (d.beam || 0) * dm * am,
      aura: d.inert ? 0 : (d.aura || 0) * dm * am,
      auraBlind: d.inert ? 0 : (d.auraBlind || 0),
      cloud: !d.inert && !!d.cloud,
      devour: d.inert ? 0 : (d.devour || 0) * dm * am,
      // v87 Ghost Field: rangeMult widens the hunt; dmgMult has nothing to raise.
      ghostEvery: d.inert ? 0 : (d.ghostEvery || 0) / am,
      ghostRange: d.inert ? 0 : (d.ghostRange || 0) * rm,
      ghostBlind: d.inert ? 0 : (d.ghostBlind || 0),
      aetherBonus: d.aetherBonus || 0,
      stun: d.stun || 0,           // v90: ms a landing hit stuns
      stunChance: d.stunChance || 0,   // v96: chance per hit and foe (0 = always)
      nova: !!d.nova,              // v90: one attack hits every foe in range
      strike: !!d.strike           // v90: the shot lands at once, from the sky
    };
  },

  // v94 Lazarus Pit: a foe that can't be targeted or hit for now.
  undying(e) {
    const M = EL.Minions;
    return !!(M && typeof M.undying === 'function' && M.undying(e));
  },

  // v94 Ethereal Flame: fx = the tower's craftSlow ({ amount, time }) or null.
  craftSlow(scene, e, fx) {
    if (fx && typeof EL.Minions.craftSlow === 'function') EL.Minions.craftSlow(scene, e, fx);
  },

  // Sandstorm-style aura: constant dot + blind + burn on everything in range; faint swirling ring while active.
  auraTick(scene, b, st, dt) {
    let any = false;
    const s = scene.state;
    for (const e of s.minions) {
      if (e.dead || (e.flying && !b.form.hitsAir) || this.undying(e)) continue;
      if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) > st.range) continue;
      any = true;
      const m = EL.matchup ? EL.matchup(b.form.element, e.element) : 1;
      if (st.filter > 0) EL.Combat.filter(scene, e, st.filter, st.filterTime);
      if (st.poison > 0) EL.Combat.poison(scene, e, st.poison, st.poisonTime, st.poisonMiss);
      if (st.aura > 0) EL.Minions.damage(scene, e, st.aura * dt / 1000 * m, true);
      if (e.dead || this.undying(e)) continue;   // v94: nothing more takes hold
      if (st.auraBlind > 0 && EL.Minions.blind) EL.Minions.blind(scene, e, st.auraBlind);
      if (st.burn > 0 && st.burnTime > 0) EL.Minions.tileIgnite(e, st.burn, st.burnTime);   // v102 Firestorm: strongest burn wins; proof minions shed it in their update
      if (b.form.slow > 0) this.craftSlow(scene, e, { amount: b.form.slow, time: b.form.slowTime || 500 });   // v99 Swelter: apart from a hit's slow, so it doesn't prolong that one
      if (b.craftSlow) this.craftSlow(scene, e, b.craftSlow);   // v94
    }
    this.auraRing(scene, b, any ? st.range : 0, dt);
  },

  auraRing(scene, b, range, dt) {
    let r = b.auraFx;
    if (r && !r.active) r = b.auraFx = null;
    if (!(range > 0)) { if (r) r.setVisible(false); return; }
    const el = b.form && b.form.element;
    const own = (el === 'swelter' || el === 'radiation' || el === 'firestorm') && scene.textures.exists('fx_' + el) ? 'fx_' + el : null;   // v99, v102
    const texKey = own || ((b.form && b.form.cloud && scene.textures.exists('fx_gas')) ? 'fx_gas' : 'fx_sandstorm');
    if (r && r.setTexture && r.texture && r.texture.key !== texKey && scene.textures.exists(texKey)) r.setTexture(texKey);
    if (!r) {
      if (scene.textures.exists(texKey)) r = scene.add.image(b.x, b.y, texKey);
      else {
        const g = scene.add.graphics();
        g.fillStyle(0xd9c27a, 0.25); g.fillCircle(0, 0, 100);
        g.lineStyle(3, 0xe8d79a, 0.6); g.strokeCircle(0, 0, 100);
        r = g;
        r.x = b.x; r.y = b.y;
      }
      r.setDepth((b.sprite && b.sprite.depth != null ? b.sprite.depth : 5) - 1);
      b.auraFx = r;
      (this._auras = this._auras || []).push(b);
    }
    r.setPosition(b.x, b.y);
    r.setDepth((b.sprite && b.sprite.depth != null ? b.sprite.depth : 5) - 1);
    const isImg = !!r.setTexture;
    const sc = isImg ? (range * 2) / (r.width || 1) : range / 100;
    r.setVisible(true).setAlpha(isImg ? 0.5 : 1).setScale(sc);
    if (isImg) r.rotation += 0.0006 * dt;
  },

  isUp(b) {
    return EL.Structures && EL.Structures.isUp ? EL.Structures.isUp(b) : !!(b && !b.dead && !b.wrecked);
  },

  // Laser: lock one minion, constant damage, line drawn to it.
  beamTick(scene, b, st, dt) {
    const f = b.form;
    let t = b.beamTarget;
    if (t) {
      const d = t.dead ? Infinity : Phaser.Math.Distance.Between(b.x, b.y, t.x, t.y);
      if (d > st.range || d < (f.minRange || 0) || (t.flying && !f.hitsAir) || t.thrall || this.undying(t)) t = null;
    }
    if (!t) t = this.findTarget(scene, b, st.range);
    b.beamTarget = t;
    if (!t) { this.beamLine(scene, b, null); return; }
    // Dodge: one roll per 500 ms window per beam, so a dodger is never immune.
    b.beamDodgeT = (b.beamDodgeT || 0) - dt;
    if (b.beamDodgeT <= 0 || b.beamDodgeFor !== t) {
      b.beamDodgeT = 500; b.beamDodgeFor = t;
      b.beamDodged = EL.Combat.dodges(scene, t);
    }
    if (b.beamDodged) { this.beamLine(scene, b, t); return; }
    const m = EL.matchup ? EL.matchup(f.element, t.element) : 1;
    if (st.filter > 0) EL.Combat.filter(scene, t, st.filter, st.filterTime);
    if (st.poison > 0) EL.Combat.poison(scene, t, st.poison, st.poisonTime, st.poisonMiss);
    EL.Minions.damage(scene, t, st.beam * dt / 1000 * m * (t.flying ? (f.airBonus || 1) : 1), true);
    // v94: this tick may have killed it or set off Lazarus Pit: nothing more takes hold.
    const held = !t.dead && !this.undying(t);
    if (held && b.craftSlow) this.craftSlow(scene, t, b.craftSlow);
    // Burn: same fields a normal hit sets (Combat.apply), refreshed at most every 250 ms.
    if (st.burn > 0 && held) {
      b.beamBurnT = (b.beamBurnT || 0) - dt;
      if (b.beamBurnT <= 0) {
        b.beamBurnT = 250;
        t.burnDps = t.burnT > 0 ? Math.max(t.burnDps || 0, st.burn) : st.burn;
        t.burnT = st.burnTime || 0;
      }
    }
    this.beamLine(scene, b, t);
  },

  beamLine(scene, b, t) {
    let g = b.beamFx;
    if (g && !g.active) g = b.beamFx = null;
    if (!t) { if (g) g.setVisible(false); return; }
    if (!g) {
      g = scene.add.graphics();
      g.setDepth(((b.sprite && b.sprite.depth != null) ? b.sprite.depth : 5) + 3);
      b.beamFx = g;
      (this._beams = this._beams || []).push(b);
    }
    const color = (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[b.form.element]) || b.form.color || 0xffffff;
    const fl = 0.85 + Math.random() * 0.15;
    const x1 = b.x, y1 = b.y - 22, x2 = t.x, y2 = t.y - (t.flying ? 18 : 8);
    g.setVisible(true).clear();
    g.lineStyle(9, color, 0.25 * fl); g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(4, color, 0.5 * fl); g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(2, 0xffffff, 0.9 * fl); g.lineBetween(x1, y1, x2, y2);
    g.fillStyle(color, 0.6 * fl); g.fillCircle(x2, y2, 5);
  },

  beamHide(b) {
    b.beamTarget = null;
    if (b.beamFx) b.beamFx.setVisible(false);
  },

  // v71 devour: grab one minion and eat it until it dies, however far it is; then pause `rate` ms.
  devourTick(scene, b, st, dt) {
    let t = b.devourTarget;
    if (t) {
      // Re-infused or moved since the grab: let go.
      if (b.devourForm !== b.form || b.devourX !== b.x || b.devourY !== b.y) { this.devourStop(b); t = null; }
      else if (t.dead) { this.devourStop(b); b.devourCd = st.rate; return; }
      else if (t.grabbedBy !== b || scene.state.minions.indexOf(t) < 0) { this.devourStop(b); t = null; }
    }
    if (!t) {
      if (b.devourCd > 0) { b.devourCd -= dt; if (b.devourCd > 0) return; }
      t = this.findTarget(scene, b, st.range, e => !!e.grabbedBy || e.safeT > 0);
      if (!t || !EL.Minions.grab(scene, t, b)) return;
      b.devourTarget = t; b.devourForm = b.form; b.devourX = b.x; b.devourY = b.y;
      b.devourAnim = 0; b.devourBite = 0;
      const list = this._devours || (this._devours = []);
      if (!list.some(d => d.b === b)) list.push({ scene, b });
    }
    EL.Minions.devour(scene, t, st.devour * dt / 1000);
    if (t.dead) { this.devourStop(b); b.devourCd = st.rate; return; }
    b.devourAnim += dt;
    b.devourBite -= dt;
    if (b.devourBite <= 0) { b.devourBite = 400; this.devourPulse(scene, b); }
    this.devourVines(scene, b, t);
  },

  // Squash and back. Only scaleY moves, measured from scaleX, so repeats can't drift.
  devourPulse(scene, b) {
    const sp = b.sprite;
    if (!sp || b.biteTween) return;
    const base = sp.scaleX;
    b.biteTween = scene.tweens.add({
      targets: sp, scaleY: base * 0.86, duration: 90, yoyo: true,
      onComplete: () => { sp.scaleY = base; b.biteTween = null; }
    });
  },

  // Three wavy thorny vines from the tower to the prey.
  devourVines(scene, b, t) {
    const base = (b.sprite && b.sprite.depth != null) ? b.sprite.depth : 5;
    let g = b.devourFx;
    if (!g || !g.active) g = b.devourFx = scene.add.graphics();
    g.setDepth(Math.max(base, (t.sprite && t.sprite.depth) || 0) + 3);
    g.setVisible(true).clear();
    const x1 = b.x, y1 = b.y - 22, x2 = t.x, y2 = t.y - (t.flying ? 18 : 8);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, time = b.devourAnim * 0.006, N = 10;
    const amp = Math.min(10, 3 + len * 0.08);
    const col = b.form && b.form.element === 'symbiont'   // v83: teal tendrils
      ? { mid: 0x178a78, side: 0x35c9a5, tip: 0xe8a0ff } : { mid: 0x2f7a24, side: 0x4fa833, tip: 0xcfe58a };
    for (let v = 0; v < 3; v++) {
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const k = i / N;
        const off = Math.sin(k * Math.PI) * (Math.sin(k * 7 - time + v * 2.1) * amp + (v - 1) * 4);
        pts.push({ x: x1 + dx * k + nx * off, y: y1 + dy * k + ny * off });
      }
      g.lineStyle(v === 1 ? 4 : 3, v === 1 ? col.mid : col.side, 1);
      g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i <= N; i++) g.lineTo(pts[i].x, pts[i].y);
      g.strokePath();
      g.fillStyle(col.tip, 1);
      for (let i = 2 + v % 2; i < N; i += 3) {
        const p = pts[i], side = (i + v) % 2 ? 5 : -5;
        g.fillTriangle(p.x - dx / len * 2, p.y - dy / len * 2, p.x + dx / len * 2, p.y + dy / len * 2,
          p.x + nx * side, p.y + ny * side);
      }
    }
    g.lineStyle(3, 0x2f7a24, 1); g.strokeCircle(x2, y2, 6 + Math.sin(time * 2) * 1.5);
  },

  // Let go of the prey (if still held) and remove the vines and the bite tween.
  devourStop(b) {
    const t = b.devourTarget;
    b.devourTarget = null;
    if (t && !t.dead && t.grabbedBy === b) EL.Minions.release(t);
    if (b.devourFx) { if (b.devourFx.active) b.devourFx.destroy(); b.devourFx = null; }
    if (b.biteTween) {
      b.biteTween.stop(); b.biteTween = null;
      if (b.sprite) b.sprite.scaleY = b.sprite.scaleX;
    }
  },

  // Towers that were sold, destroyed or wrecked (or left with an old run). Only this scene's:
  // a sleeping base keeps its grabs.
  devourCleanup(scene) {
    if (!this._devours || !this._devours.length) return;
    const alive = new Set(scene.state.structures);
    this._devours = this._devours.filter(d => {
      if (d.scene !== scene) return true;
      if (alive.has(d.b) && this.isUp(d.b)) return true;
      this.devourStop(d.b);
      d.b.devourCd = 0;
      return false;
    });
  },

  // Remove aura rings and beam lines whose tower is gone.
  auraCleanup(scene) {
    const alive = new Set(scene.state.structures);
    if (this._auras && this._auras.length) {
      this._auras = this._auras.filter(b => {
        if (alive.has(b) && b.auraFx && b.auraFx.active) return true;
        if (b.auraFx && b.auraFx.destroy) b.auraFx.destroy();
        b.auraFx = null;
        return false;
      });
    }
    if (this._beams && this._beams.length) {
      this._beams = this._beams.filter(b => {
        if (alive.has(b) && !b.dead && b.beamFx && b.beamFx.active) return true;
        if (b.beamFx && b.beamFx.destroy) b.beamFx.destroy();
        b.beamFx = null;
        return false;
      });
    }
  },

  // The Core's weak built-in arcane bolt (works at every level, infused or not).
  coreFire(scene, dt) {
    const c = scene.state.core;
    if (!c || c.dead || c.wrecked) return;   // v50: a wrecked home Core doesn't shoot
    const a = (EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.attack) ||
      { damage: 6, rate: 1000, range: 170, projSpeed: 450 };
    c.cd = (c.cd || 0) - dt;
    if (c.cd > 0) return;
    let target = null, bd = a.range;
    for (const e of scene.state.minions) {
      if (e.dead || e.thrall || this.undying(e)) continue;
      const d = Phaser.Math.Distance.Between(c.x, c.y, e.x, e.y);
      if (d <= bd) { bd = d; target = e; }
    }
    if (!target) { c.cd = 0; return; }
    c.cd = a.rate;
    this.arcaneBolt(scene, c, target, a);
  },

  // Plain arcane bolt shared by the Core and un-infused Mage Towers.
  arcaneBolt(scene, src, target, a) {
    EL.Combat.shoot(scene, {
      x: src.x, y: src.y - 16, target, tx: target.x, ty: target.y,
      element: 'arcane', damage: a.damage, texture: 'proj_arcane',
      speed: a.projSpeed || 450, lob: false, splash: 0, groundOnly: false, airBonus: 1,
      slow: 0, slowTime: 0, burn: 0, burnTime: 0, bleed: 0, bleedTime: 0, bleedStacks: 1, chain: 0, chainRange: 0,
      craftSlow: a.craftSlow || null,   // v94: only a Mage Tower passes it
      push: 0, pushDir: 'away', sx: src.x, sy: src.y
    });
  },

  // Un-infused standing Mage Tower: weak arcane bolt at the foe closest to the Core.
  plainFire(scene, b, dt) {
    const st = this.stats(b);
    if (!st) return;
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0) return;
    const target = this.findTarget(scene, b, st.range);
    if (!target) { b.cd = 0; return; }
    b.cd = st.rate;
    scene.tweens.add({ targets: b.sprite, scaleY: b.sprite.scaleX * 0.88, duration: 60, yoyo: true });
    this.arcaneBolt(scene, b, target, { damage: st.damage, projSpeed: this.plainAttack().projSpeed, craftSlow: b.craftSlow });
  },

  plainAttack() {
    return (EL.STRUCTURES && EL.STRUCTURES.mage && EL.STRUCTURES.mage.attack) ||
      { damage: 3, rate: 1000, range: 140, projSpeed: 450 };
  },

  // Tile shots (v49): a living terrain tile or block whose tile def has shotDamage > 0 fires the plain bolt at the nearest foe.
  tileShot(scene, t, dt) {
    if (!t || t.dead || !this.isUp(t)) return;
    const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[t.type];
    const td = d && d.tile;
    if (!td || !(td.shotDamage > 0)) return;
    t.shotCd = (t.shotCd || 0) - dt;
    if (t.shotCd > 0) return;
    const range = td.shotRange || 150;
    let target = null, bd = range;
    for (const e of scene.state.minions) {
      if (e.dead || e.thrall || this.undying(e)) continue;
      const dd = Phaser.Math.Distance.Between(t.x, t.y, e.x, e.y);
      if (dd <= bd) { bd = dd; target = e; }
    }
    if (!target) { t.shotCd = 0; return; }
    t.shotCd = Math.max(50, td.shotRate || 1000);
    this.arcaneBolt(scene, t, target, { damage: td.shotDamage, projSpeed: this.plainAttack().projSpeed });
  },

  update(scene, dt) {
    this.coreFire(scene, dt);
    this.auraCleanup(scene);
    this.devourCleanup(scene);
    const tl = scene.state.tiles;
    if (tl) for (let i = 0; i < tl.length; i++) this.tileShot(scene, tl[i], dt);
    for (const b of scene.state.structures) {
      if (b.kind === 'block') { this.tileShot(scene, b, dt); continue; }
      if (b.kind === 'tower' && !b.form && this.isUp(b)) {
        if (b.auraFx) b.auraFx.setVisible(false);
        if (b.beamFx || b.beamTarget) this.beamHide(b);
        if (b.devourTarget) this.devourStop(b);
        this.plainFire(scene, b, dt);
        continue;
      }
      if (b.kind !== 'tower' || !b.form || b.form.inert || !this.isUp(b)) {
        if (b.auraFx) b.auraFx.setVisible(false);
        if (b.beamFx || b.beamTarget) this.beamHide(b);
        if (b.devourTarget) this.devourStop(b);
        continue;
      }
      const st0 = this.stats(b);
      // v87: a ghost tower fires nothing itself; ghosts.js makes and moves its ghosts.
      if (st0 && st0.ghostEvery > 0) {
        if (b.auraFx) b.auraFx.setVisible(false);
        if (b.beamFx || b.beamTarget) this.beamHide(b);
        if (b.devourTarget) this.devourStop(b);
        continue;
      }
      if (st0 && st0.devour > 0) {
        if (b.auraFx) b.auraFx.setVisible(false);
        if (b.beamFx || b.beamTarget) this.beamHide(b);
        this.devourTick(scene, b, st0, dt);
        continue;
      }
      if (b.devourTarget) this.devourStop(b);
      if (st0 && st0.beam > 0) {
        if (b.auraFx) b.auraFx.setVisible(false);
        this.beamTick(scene, b, st0, dt);
        continue;
      }
      if (b.beamFx || b.beamTarget) this.beamHide(b);
      if (st0 && (st0.aura > 0 || st0.cloud)) { this.auraTick(scene, b, st0, dt); continue; }
      if (b.auraFx) b.auraFx.setVisible(false);
      b.cd -= dt;
      if (b.cd > 0) continue;
      const st = st0;
      if (!st) continue;
      if (st.nova) {
        const foes = this.foesInRange(scene, b, st.range);
        if (!foes.length) { b.cd = 0; continue; }
        b.cd = st.rate;
        this.nova(scene, b, foes, st);
        continue;
      }
      const target = this.findTarget(scene, b, st.range);
      if (!target) { b.cd = 0; continue; }
      b.cd = st.rate;
      this.fire(scene, b, target, st);
    }
  },

  // The foe in range that is closest to the Core: it is the most dangerous one.
  // `skip(e)` (optional) leaves out further minions.
  findTarget(scene, b, range, skip) {
    const f = b.form || {};
    if (f.inert || !(range > 0)) return null;
    const s = scene.state, hall = s.core;
    let best = null, bestD = Infinity;
    for (const e of s.minions) {
      if (!this.canReach(b, e, range) || (skip && skip(e))) continue;
      const d = Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y);
      const dh = hall ? Phaser.Math.Distance.Between(hall.x, hall.y, e.x, e.y) : d;
      if (dh < bestD) { bestD = dh; best = e; }
    }
    return best;
  },

  fire(scene, b, target, st) {
    const d = b.form;
    if (!d) return;
    this.recoil(scene, b);
    const p = this.payload(scene, b, target, st);
    // v90 strike: no flight, it lands where the target stands.
    if (st.strike) {
      p.x = p.tx = target.x; p.y = p.ty = target.y;
      p.strike = true; p.lob = false;
      p.boltY = target.y - (target.flying ? 16 : 0);
      EL.Combat.hit(scene, p);
      return;
    }
    // Pure instant arc (no lob): the chain itself is the shot.
    if (p.chain && !p.lob) { EL.Combat.chain(scene, { x: b.x, y: b.y - 22 }, target, p); return; }
    EL.Combat.shoot(scene, p);
  },

  // May this tower hit e at all? Alive, not a thrall (v83: they fight for the player), air rules, range and minRange.
  canReach(b, e, range) {
    const f = b.form || {};
    if (e.dead || e.thrall || (e.flying && !f.hitsAir && b.form)) return false;
    if (this.undying(e)) return false;
    const d = Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y);
    return d <= range && d >= (f.minRange || 0);
  },

  // v90: a new list, so minions dying or splitting during a nova don't disturb it.
  foesInRange(scene, b, range) {
    if (!b.form || b.form.inert || !(range > 0)) return [];
    return scene.state.minions.filter(e => this.canReach(b, e, range) && !EL.Minions.newborn(e));
  },

  // v90 nova: every foe at once, nothing aimed (dodge counts, evade doesn't).
  nova(scene, b, foes, st) {
    this.recoil(scene, b);
    EL.Combat.shockAt(scene, b.x, b.y, st.range, EL.ELEMENT_COLORS[b.form.element] || b.form.color, b.form.element);
    const p = this.payload(scene, b, null, st);
    for (const e of foes) EL.Combat.apply(scene, e, p, false);
  },

  recoil(scene, b) {
    scene.tweens.add({ targets: b.sprite, scaleY: b.sprite.scaleX * 0.88, duration: 60, yoyo: true });
  },

  // The projectile / hit data of an infused tower. target may be null (nova).
  payload(scene, b, target, st) {
    const d = b.form;
    const tex = 'proj_' + d.element;
    const p = {
      x: b.x, y: b.y - 16, target, tx: target ? target.x : b.x, ty: target ? target.y : b.y,
      element: d.element, damage: st.damage,
      texture: scene.textures.exists(tex) ? tex : 'proj_arcane',
      speed: d.projSpeed || 400, lob: !!d.lob,
      splash: d.splash || 0, groundOnly: !d.hitsAir, airBonus: d.airBonus || 1,
      slow: d.slow || 0, slowTime: d.slowTime || 0,
      burn: st.burn || 0, burnTime: d.burnTime || 0,
      bleed: st.bleed || 0, bleedTime: d.bleedTime || 0, bleedStacks: d.bleedStacks || 1,
      filter: st.filter || 0, filterTime: st.filterTime || 0,
      poison: st.poison || 0, poisonTime: st.poisonTime || 0, poisonMiss: st.poisonMiss || 0,
      chain: d.chain || 0, chainRange: d.chainRange || 0,
      confuse: st.confuse || 0, confuseTime: st.confuseTime || 0, hypno: st.hypno || 0,
      push: d.push || 0, pushDir: d.pushDir || 'away', sx: b.x, sy: b.y,
      aetherBonus: st.aetherBonus || 0,
      stun: st.stun || 0, stunChance: st.stunChance || 0,
      craftSlow: b.craftSlow || null   // v94 Ethereal Flame
    };
    return p;
  }
};

