// towers.js â€” OWNER: combat-engineer
// Tower targeting and firing. Damage itself is applied in combat.js.
window.EL = window.EL || {};

EL.Towers = {
  // Stats after upgrades.
  stats(b) {
    const d = b && b.form;
    if (!d) return null;
    const L = (b.level || 1) - 1;
    return {
      damage: d.damage * (1 + 0.5 * L),
      range: d.range * (1 + 0.1 * L),
      rate: d.rate * (1 - 0.08 * L),
      burn: (d.burn || 0) * (1 + 0.5 * L)
    };
  },

  // The Core's weak built-in arcane bolt (works at every level, infused or not).
  coreFire(scene, dt) {
    const c = scene.state.core;
    if (!c || c.dead) return;
    const a = (EL.STRUCTURES && EL.STRUCTURES.core && EL.STRUCTURES.core.attack) ||
      { damage: 6, rate: 1000, range: 170, projSpeed: 450 };
    c.cd = (c.cd || 0) - dt;
    if (c.cd > 0) return;
    let target = null, bd = a.range;
    for (const e of scene.state.minions) {
      if (e.dead) continue;
      const d = Phaser.Math.Distance.Between(c.x, c.y, e.x, e.y);
      if (d <= bd) { bd = d; target = e; }
    }
    if (!target) { c.cd = 0; return; }
    c.cd = a.rate;
    EL.Combat.shoot(scene, {
      x: c.x, y: c.y - 16, target, tx: target.x, ty: target.y,
      element: 'arcane', damage: a.damage, texture: 'proj_arcane',
      speed: a.projSpeed || 450, lob: false, splash: 0, groundOnly: false, airBonus: 1,
      slow: 0, slowTime: 0, burn: 0, burnTime: 0, bleed: 0, bleedTime: 0, bleedStacks: 1, chain: 0, chainRange: 0,
      push: 0, pushDir: 'away', sx: c.x, sy: c.y
    });
  },

  update(scene, dt) {
    this.coreFire(scene, dt);
    for (const b of scene.state.structures) {
      if (b.kind !== 'tower' || !b.form) continue;
      b.cd -= dt;
      if (b.cd > 0) continue;
      const st = this.stats(b);
      if (!st) continue;
      const target = this.findTarget(scene, b, st.range);
      if (!target) { b.cd = 0; continue; }
      b.cd = st.rate;
      this.fire(scene, b, target, st);
    }
  },

  // The foe in range that is closest to the Core: it is the most dangerous one.
  findTarget(scene, b, range) {
    if (!b.form) return null;
    const s = scene.state, hall = s.core;
    let best = null, bestD = Infinity;
    for (const e of s.minions) {
      if (e.dead || (e.flying && !b.form.hitsAir)) continue;
      const d = Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y);
      if (d > range || d < (b.form.minRange || 0)) continue;
      const dh = hall ? Phaser.Math.Distance.Between(hall.x, hall.y, e.x, e.y) : d;
      if (dh < bestD) { bestD = dh; best = e; }
    }
    return best;
  },

  fire(scene, b, target, st) {
    const d = b.form;
    if (!d) return;
    // recoil
    scene.tweens.add({ targets: b.sprite, scaleY: b.sprite.scaleX * 0.88, duration: 60, yoyo: true });
    const tex = 'proj_' + d.element;
    const p = {
      x: b.x, y: b.y - 16, target, tx: target.x, ty: target.y,
      element: d.element, damage: st.damage,
      texture: scene.textures.exists(tex) ? tex : 'proj_arcane',
      speed: d.projSpeed || 400, lob: !!d.lob,
      splash: d.splash || 0, groundOnly: !d.hitsAir, airBonus: d.airBonus || 1,
      slow: d.slow || 0, slowTime: d.slowTime || 0,
      burn: st.burn || 0, burnTime: d.burnTime || 0,
      bleed: d.bleed || 0, bleedTime: d.bleedTime || 0, bleedStacks: d.bleedStacks || 1,
      chain: d.chain || 0, chainRange: d.chainRange || 0,
      push: d.push || 0, pushDir: d.pushDir || 'away', sx: b.x, sy: b.y
    };
    // Pure instant arc (no lob): the chain itself is the shot.
    if (p.chain && !p.lob) { EL.Combat.chain(scene, { x: b.x, y: b.y - 22 }, target, p); return; }
    EL.Combat.shoot(scene, p);  }
};

