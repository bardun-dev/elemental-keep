// combat.js â€” OWNER: combat-engineer
// Projectiles, elemental damage, status effects (slow, burn) and visual effects.
window.EL = window.EL || {};

EL.Combat = {
  shoot(scene, p) {
    p.sprite = scene.add.image(p.x, p.y, p.texture).setDepth(4500);
    p.dead = false;
    if (p.lob) {
      p.lx = p.x; p.ly = p.y; p.t = 0;
      p.dur = Math.max(350, Phaser.Math.Distance.Between(p.x, p.y, p.tx, p.ty) / p.speed * 1000);
    }
    scene.state.projectiles.push(p);
  },

  update(scene, dt) {
    const s = scene.state;
    for (const p of s.projectiles) {
      if (p.dead) continue;
      if (p.lob) {
        p.t += dt;
        const k = Math.min(1, p.t / p.dur);
        p.x = p.lx + (p.tx - p.lx) * k;
        p.y = p.ly + (p.ty - p.ly) * k - Math.sin(k * Math.PI) * 70;
        p.sprite.setPosition(p.x, p.y).setRotation(k * 6);
        if (k >= 1) this.hit(scene, p);
        continue;
      }
      // v94: its target turned untouchable, the shot just ends.
      if (p.target && !p.target.dead && EL.Towers.undying(p.target)) { p.dead = true; p.sprite.destroy(); continue; }
      if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y - (p.target.flying ? 16 : 0); }
      const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy);
      const step = p.speed * dt / 1000;
      if (dist <= step + 4) { p.x = p.tx; p.y = p.ty; this.hit(scene, p); continue; }
      p.x += dx / dist * step; p.y += dy / dist * step;
      p.sprite.setPosition(p.x, p.y);
      if (p.texture === 'proj_bone') p.sprite.setRotation(Math.atan2(dy, dx));   // v87: an arrow points where it flies
    }
    s.projectiles = s.projectiles.filter(p => !p.dead);
  },

  hit(scene, p) {
    p.dead = true;
    if (p.sprite) p.sprite.destroy();   // v90: a strike never had one
    const isBall = p.element === 'fireball';
    const color = EL.ELEMENT_COLORS[p.element] || (isBall ? 0xff7a2a : 0xffffff);
    let first = null;
    if (p.strike) this.boltAt(scene, p.tx, p.boltY !== undefined ? p.boltY : p.ty, p.splash || 0);
    if (p.splash) {
      if (!p.strike) this.ring(scene, p.tx, p.ty, p.splash, color);
      if (isBall) this.explosion(scene, p.tx, p.ty, p.splash, color);
      let bd = Infinity;
      for (const e of scene.state.minions) {
        if (e.dead || (p.groundOnly && e.flying) || EL.Minions.newborn(e) || EL.Towers.undying(e)) continue;   // v77: small ones of a golem this blast just broke
        const d = Phaser.Math.Distance.Between(p.tx, p.ty, e.x, e.y);
        if (d <= p.splash) { this.apply(scene, e, p, e === p.target); if (d < bd) { bd = d; first = e; } }
      }
    } else {
      let t = p.target && !p.target.dead && !EL.Towers.undying(p.target) ? p.target : null;
      if (!t && p.lob) {
        let bd = 36;
        for (const e of scene.state.minions) {
          if (e.dead || (p.groundOnly && e.flying) || EL.Towers.undying(e)) continue;
          const d = Phaser.Math.Distance.Between(p.tx, p.ty, e.x, e.y);
          if (d < bd) { bd = d; t = e; }
        }
      }
      if (t) { this.apply(scene, t, p, true); first = t; this.burst(scene, p.tx, p.ty, color, 3); }
    }
    // Chain after impact (lobbed or splash shots): jump on from the nearest foe struck.
    if (p.chain && first && !first.dead) this.chain(scene, { x: first.x, y: first.y }, null, p, first);
  },

  // Armour-stripping filter status (v40). Uses Minions.filter when present, else sets fields directly.
  filter(scene, e, amt, time) {
    if (!e || e.dead || !(amt > 0)) return;
    if (typeof EL.Minions.filter === 'function') { EL.Minions.filter(scene, e, amt, time); return; }
    e.filterAmt = Math.max(e.filterAmt || 0, amt);
    e.filterT = time || 0;
  },

  // Poison status (v43). Uses Minions.poison when present, else sets fields with max semantics.
  poison(scene, e, dps, time, miss) {
    if (!e || e.dead || !(dps > 0)) return;
    if (typeof EL.Minions.poison === 'function') { EL.Minions.poison(scene, e, dps, time, miss); return; }
    e.poisonDps = Math.max(e.poisonDps || 0, dps);
    e.poisonT = Math.max(e.poisonT || 0, time || 0);
    e.poisonMiss = Math.max(e.poisonMiss || 0, miss || 0);
  },

  // Dodge roll (v43): minion def.dodge chance; true = hit skipped. Shows throttled "dodge" text.
  dodges(scene, e) {
    const dg = (typeof EL.Minions.dodgeChance === 'function') ? (EL.Minions.dodgeChance(scene, e) || 0)
      : ((e.def && e.def.dodge) || e.dodge || 0);
    if (!(dg > 0) || Math.random() >= dg) return false;
    const now = scene.time ? scene.time.now : Date.now();
    if (!(e._dodgeTxt > now - 600)) {
      e._dodgeTxt = now;
      this.floatText(scene, e.x, e.y - (e.flying ? 30 : 20), 'dodge', '#bfeaff');
    }
    return true;
  },

  // Apply one hit of element damage plus status effects to an enemy.
  // `aimed` = e is the shot's target (or a chain jump): it may evade (minion field `evade`).
  apply(scene, e, p, aimed) {
    if (!e || e.dead || EL.Towers.undying(e)) return;
    if (this.dodges(scene, e)) return;
    if (aimed) {
      const ev = e.evade || (e.def && e.def.evade) || 0;
      if (ev > 0 && Math.random() < ev) { this.miss(scene, e); return; }
    }
    let dmg = p.damage * EL.matchup(p.element, e.element);
    if (e.flying) dmg *= p.airBonus || 1;
    if (p.aetherBonus > 0 && EL.madeOf(e.element, 'aether')) dmg *= 1 + p.aetherBonus;   // v87 Phantom Fire
    if (p.slow && !(EL.Minions.steady && EL.Minions.steady(scene, e))) { e.slowT = p.slowTime || 0; e.slowAmt = Math.max(e.slowAmt || 0, p.slow); }
    if (p.burn) { e.burnDps = e.burnT > 0 ? Math.max(e.burnDps || 0, p.burn) : p.burn; e.burnT = p.burnTime || 0; }
    if (p.bleed > 0) {
      const active = e.bleedT > 0;
      e.bleedStacks = Math.min(p.bleedStacks || 1, (active ? e.bleedStacks || 0 : 0) + 1);
      e.bleedDps = active ? Math.max(e.bleedDps || 0, p.bleed) : p.bleed;
      e.bleedT = p.bleedTime || 0;
      e.bleedMul = EL.matchup(p.element, e.element);
    }
    this.filter(scene, e, p.filter, p.filterTime);
    this.poison(scene, e, p.poison, p.poisonTime, p.poisonMiss);
    EL.Minions.damage(scene, e, dmg);
    if (e.dead || EL.Towers.undying(e)) return;   // v94: Lazarus Pit, nothing more takes hold
    if (p.craftSlow) EL.Towers.craftSlow(scene, e, p.craftSlow);
    // v90: immunity and bosses are Minions' business. v96: stunChance rolled per foe (0 = always).
    if (p.stun > 0 && EL.Minions.stun && (!(p.stunChance > 0) || Math.random() < p.stunChance)) EL.Minions.stun(scene, e, p.stun);
    if (aimed && p.confuse > 0 && p.confuseTime > 0 && !e.dead && Math.random() < p.confuse && EL.Minions.confuse) {
      EL.Minions.confuse(scene, e, p.confuseTime);
    }
    if (aimed && p.hypno > 0 && !e.dead && typeof EL.Minions.hypnotize === 'function') {
      EL.Minions.hypnotize(scene, e, p.hypno);
    }
    if (aimed && p.push > 0 && !e.dead && EL.Minions.push) {
      EL.Minions.push(scene, e, p.sx, p.sy, p.push, p.pushDir || 'away');
      scene.state.rings.push({ x: e.x, y: e.y, r: 14, color: EL.ELEMENT_COLORS[p.element] || 0xffffff, life: 260 });
    }
  },

  // Generic chain: arc that jumps between foes, losing 25% per jump. Each jump applies the
  // full payload p (element, slow, burn...). If `skip` is given it was already struck by the
  // impact, so the arc starts from it and only hits others.
  chain(scene, origin, first, p, skip) {
    const s = scene.state, hit = new Set();
    const color = EL.ELEMENT_COLORS[p.element] || 0xc77dff;
    const range = p.chainRange || 120;
    let from = origin, cur = first, i = 0;
    const jumps = p.chain || 1;
    const nearest = (c) => {
      let next = null, nd = range;
      for (const e of s.minions) {
        if (e.dead || e.thrall || hit.has(e) || (p.groundOnly && e.flying) || EL.Towers.undying(e)) continue;
        const dd = Phaser.Math.Distance.Between(c.x, c.y, e.x, e.y);
        if (dd < nd) { nd = dd; next = e; }
      }
      return next;
    };
    if (skip) { hit.add(skip); cur = nearest(skip); i = 1; from = { x: skip.x, y: skip.y - (skip.flying ? 16 : 0) }; }
    for (; i < jumps && cur; i++) {
      hit.add(cur);
      const cy = cur.y - (cur.flying ? 16 : 0);
      s.beams.push({ x1: from.x, y1: from.y, x2: cur.x, y2: cy, life: 180, color });
      this.apply(scene, cur, Object.assign({}, p, { damage: p.damage * Math.pow(0.75, i), push: 0 }), true); // chain jumps never push (v29)
      from = { x: cur.x, y: cy };
      cur = nearest(cur);
    }
  },
  // Brief "miss" shimmer for an evaded hit.
  miss(scene, e) {
    this.floatText(scene, e.x, e.y - (e.flying ? 30 : 20), 'miss', '#cfe8ff');
    const sp = e.sprite;
    if (sp && sp.active) scene.tweens.add({ targets: sp, alpha: 0.35, duration: 70, yoyo: true });
  },
  burst(scene, x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 26;
      const sp = scene.add.image(x, y, 'spark').setTint(color).setDepth(4600).setScale(0.4 + Math.random() * 0.6);
      scene.tweens.add({
        targets: sp, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: 0, scale: 0.1,
        duration: 300 + Math.random() * 250, onComplete: () => sp.destroy()
      });
    }
  },

  // Big expanding, fading blast (Fireball): fx_fireball sprite when it exists, plus sparks.
  explosion(scene, x, y, r, color) {
    if (scene.textures.exists('fx_fireball')) {
      const img = scene.add.image(x, y, 'fx_fireball').setDepth(4600).setAlpha(0.95);
      const base = Math.max(1, img.width || 64);
      const full = (r * 2.2) / base;
      img.setScale(full * 0.3);
      scene.tweens.add({
        targets: img, scale: full, alpha: 0, duration: 420, ease: 'Quad.easeOut',
        onComplete: () => img.destroy()
      });
    }
    this.burst(scene, x, y, color, 14);
  },

  ring(scene, x, y, r, color) { scene.state.rings.push({ x, y, r, color, life: 260 }); },

  // v90 Thunder: shock ring growing to `radius` and fading. fx_thunder has a natural radius of 100.
  // v96: element 'solarflare' shows fx_solarflare (natural radius 100 too) when it exists.
  shockAt(scene, x, y, radius, color, element) {
    const key = element === 'solarflare' && scene.textures.exists('fx_solarflare') ? 'fx_solarflare' : 'fx_thunder';
    if (!scene.textures.exists(key)) { this.ring(scene, x, y, radius, color || (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[element]) || 0xffd84a); return; }
    const full = radius / 100;
    const img = scene.add.image(x, y, key).setDepth(4600).setScale(full * 0.3);
    scene.tweens.add({
      targets: img, scale: full, alpha: 0, duration: 420, ease: 'Quad.easeOut',
      onComplete: () => img.destroy()
    });
  },

  // v90 Lightning: a bolt from the sky striking (x, y), plus a blast ring of `radius` (none when 0).
  boltAt(scene, x, y, radius) {
    const color = (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS.lightning) || 0xfff27a;
    if (scene.textures.exists('fx_lightning')) {
      const img = scene.add.image(x, y, 'fx_lightning').setOrigin(0.5, 1).setDepth(4601);   // 48x160
      scene.tweens.add({
        targets: img, alpha: 0, scaleX: 0.5, duration: 260, ease: 'Quad.easeIn',
        onComplete: () => img.destroy()
      });
    }
    // A jagged core, different every strike.
    const g = scene.add.graphics().setDepth(4602);
    const pts = [{ x, y: y - 160 }];
    for (let i = 1; i < 6; i++) pts.push({ x: x + (i % 2 ? 1 : -1) * (4 + Math.random() * 9), y: y - 160 + i * 160 / 6 });
    pts.push({ x, y });
    for (const [w, c, a] of [[6, color, 0.5], [2, 0xffffff, 1]]) {
      g.lineStyle(w, c, a);
      g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.strokePath();
    }
    scene.tweens.add({ targets: g, alpha: 0, duration: 180, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
    if (radius > 0) this.ring(scene, x, y, radius, color);
    this.burst(scene, x, y, color, 6);
  },

  // ms (optional): stay fully visible and in place for ms, then fade out in 400 ms. Returns the text.
  floatText(scene, x, y, str, color, ms) {
    const t = scene.add.text(x, y, str, {
      fontFamily: EL.FONT, fontSize: '16px', fontStyle: 'bold', color: color || '#ffffff',
      stroke: '#000000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(7000);
    if (ms > 0) scene.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 400, onComplete: () => t.destroy() });
    else scene.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    return t;
  },

  // Draw beams and splash rings onto scene.fx (cleared each frame by the scene).
  drawFx(scene, dt) {
    const s = scene.state, g = scene.fx;
    for (const bm of s.beams) {
      bm.life -= dt;
      const a = Math.max(0, bm.life / 180);
      g.lineStyle(6, bm.color || 0xc77dff, 0.35 * a); g.lineBetween(bm.x1, bm.y1, bm.x2, bm.y2);
      g.lineStyle(2, 0xf3dcff, a); g.lineBetween(bm.x1, bm.y1, bm.x2, bm.y2);
    }
    s.beams = s.beams.filter(bm => bm.life > 0);
    for (const rg of s.rings) {
      rg.life -= dt;
      const k = 1 - Math.max(0, rg.life / 260);
      g.lineStyle(3, rg.color, 1 - k); g.strokeCircle(rg.x, rg.y, rg.r * (0.4 + 0.6 * k));
      g.fillStyle(rg.color, 0.18 * (1 - k)); g.fillCircle(rg.x, rg.y, rg.r * (0.4 + 0.6 * k));
    }
    s.rings = s.rings.filter(rg => rg.life > 0);
  }
};

