// minions.js — OWNER: enemy-engineer
// Minions: spawning, choosing a target structure (each kind has a favourite),
// walking toward it, breaking walls in the way, attacking, and dying.
window.EL = window.EL || {};

EL.Minions = {
  // v31: structure that works / can be targeted (not dead, not a wreck).
  up(b) { return !!b && (EL.Structures && EL.Structures.isUp ? EL.Structures.isUp(b) : (!b.dead && !b.wrecked)); },

  // v69: a floating structure (b.floating: the player's Cisterns under Aerosol) that a walker ignores completely.
  floatsOver(e, b) { return !!(b && b.floating && !(e && e.flying)); },

  // v69: nothing about b stops walker e's next step: it floats, or e is already inside this Cistern (it stopped
  // floating, or was built, over the walker) and may walk out. Once out, it blocks like any other.
  // v87 `phases` (Phantom): it walks through everything, the Core included. Its own target is stopped at by the reach check.
  ignores(scene, e, b) {
    if (this.phases(e) || this.floatsOver(e, b)) return true;
    if (!b || b.kind !== 'cistern') return false;
    const tl = EL.Structures.tileAt(e.x, e.y);
    return !!tl && EL.Structures.at(scene, tl.c, tl.r) === b;
  },

  phases(e) { return !!(e && e.def && e.def.phases); },

  // v52: blast every living raider within radius away from (x,y) by dist px (bosses half); walls and the Core stop them.
  pushAway(scene, x, y, radius, dist) {
    for (const m of scene.state.minions.slice()) {
      if (m.dead || m.grabbedBy || this.undying(m) || Math.hypot(m.x - x, m.y - y) > radius) continue;
      const cfg = EL.PUSH || { bossMult: 0.3 };
      const k = m.def && m.def.boss ? 0.5 : 1;
      let ux = m.x - x, uy = m.y - y; const len = Math.hypot(ux, uy);
      if (len < 0.001) { const a = Math.random() * Math.PI * 2; ux = Math.cos(a); uy = Math.sin(a); } else { ux /= len; uy /= len; }
      const d = dist * k, steps = Math.max(1, Math.ceil(d / 12));
      for (let i = 0; i < steps; i++) if (this.moveBy(scene, m, ux * d / steps, uy * d / steps)) break;
      m.target = null; m.brk = null; m.path = null;
    }
  },

  // v66 Slag: set every living raider within radius of (x,y), flyers included, on fire: a normal burn (ticked in update).
  // Only sets the burn fields (no damage here), so it is safe inside a minion's own attack. In a raid scene.state.minions
  // are the player's own minions: nothing happens.
  burnArea(scene, x, y, radius, dps, time) {
    if (scene.isRaid || !(dps > 0) || !(time > 0)) return;
    for (const m of scene.state.minions) {
      if (m.dead || Math.hypot(m.x - x, m.y - y) > radius) continue;
      this.ignite(m, dps, time);
    }
  },

  // The normal burn (ticked in update): a stronger burn already on m stays, the longer time wins.
  ignite(m, dps, time) {
    if (this.undying(m)) return;   // v94
    m.burnDps = m.burnT > 0 ? Math.max(m.burnDps || 0, dps) : dps;
    m.burnT = Math.max(m.burnT || 0, time);
  },

  // v102: a burning tile's ignite, once per frame with the strongest tile reaching m. ignite() takes the higher dps and the
  // longer time separately, so here a weaker burn never lengthens a stronger one: a weaker tile does nothing, and a stronger
  // one starts over with its own time.
  tileIgnite(m, dps, time) {
    if (this.undying(m)) return;
    if (m.burnT > 0) {
      if (m.burnDps > dps) return;
      if (m.burnDps < dps) m.burnT = 0;
    }
    this.ignite(m, dps, time);
  },

  // v67 Boiling Water: a raider whose hit on a structure of the player's landed (not a block) burns. Never in a raid.
  scald(scene, e, b) {
    if (scene.isRaid || b.kind === 'block' || !EL.Crafter) return;
    const fx = EL.Crafter.value(scene, 'scald', null);
    if (fx && fx.dps > 0 && fx.time > 0) this.ignite(e, fx.dps, fx.time);
    const v = EL.Crafter.value(scene, 'vitriol', null);   // v85: and poison
    if (v && v.poison > 0) this.poison(scene, e, v.poison, v.time, v.miss);
  },

  // v68 Glare: a raider whose hit on a structure of the player's landed (not a block) may be blinded, by the normal
  // blindness rules (immunity, bosses shorter). It wanders from the next frame on and picks a target again afterwards. Never in a raid.
  glare(scene, e, b) {
    if (scene.isRaid || b.kind === 'block' || !EL.Crafter) return;
    const fx = EL.Crafter.value(scene, 'glare', null);
    if (!(fx && fx.time > 0 && Math.random() < fx.chance && this.blind(scene, e, fx.time))) return false;
    this.blip(scene, e, 'fx_glare');
    return true;
  },

  // v94 Lazarus Pit: true while m (home ally or raid minion) is saved by it: nothing hurts, affects or targets it.
  undying(m) { return !!m && m.lazT > 0; },

  // v94 `lazarus` { time, damage, speed }: m stays at 1 HP, faster and stronger, until lazTick kills it.
  lazarus(scene, m, fx) {
    m.stood = true;
    m.hp = 1;
    m.lazT = fx.time;
    m.lazFx = { speed: fx.speed || 1, damage: fx.damage || 1 };
    m.lazSpeed = m.speed; m.lazDmg = m.dmgMul;   // put back when the time is up
    m.speed *= m.lazFx.speed;
    m.dmgMul = (m.dmgMul || 1) * m.lazFx.damage;
    this.cleanse(scene, m);
    this.blip(scene, m, 'fx_lazarus');
    return true;
  },

  // v94: remove every running status. Also run every frame of Lazarus, for fields other files set directly.
  cleanse(scene, m) {
    if (m.confuseT > 0 || m.blindT > 0) { m.target = null; m.brk = null; m.path = null; }   // it may point at the confusion spot
    m.burnT = m.burnDps = m.poisonT = m.poisonDps = m.poisonMiss = 0;
    m.bleedT = m.bleedDps = m.bleedStacks = m.bleedCap = m.wound = 0; m.bleedMul = 1;
    m.slowT = m.slowAmt = m.craftSlowT = m.craftSlowAmt = m.filterT = m.filterAmt = 0;
    m.stickT = m.stunT = m.blindT = m.confuseT = m.kbT = m.kbX = m.kbY = 0;
    m.confSpot = null;
    if (m.blindFx || m.blindGrey) this.blindIcon(scene, m);   // home allies: nothing else removes it
  },

  // v94: one frame of Lazarus. True when the time is up and m died (speed and damage restored first, for a split).
  lazTick(scene, m, dt) {
    m.lazT -= dt;
    if (m.lazT > 0) { this.cleanse(scene, m); return false; }
    m.lazT = 0;
    m.speed = m.lazSpeed; m.dmgMul = m.lazDmg;
    if (m.ally) EL.Summoner.killAlly(scene, m); else this.kill(scene, m);
    return true;
  },

  // v67 Elixir: call when a minion of the player's (home ally or raid minion) is at 0 HP or less. True = it stays at 1 HP
  // (once per minion) and nothing hurts it for `lastStand` ms (m.safeT).
  lastStand(scene, m) {
    if (m.stood || !EL.Crafter) return false;
    const laz = EL.Crafter.value(scene, 'lazarus', null);   // v94: Lazarus Pit hooks in here too
    if (laz && laz.time > 0) return this.lazarus(scene, m, laz);
    const safe = EL.Crafter.value(scene, 'lastStand', 0);
    if (!(safe > 0)) return false;
    m.stood = true;
    m.safeT = safe;
    m.hp = Math.max(1, (m.maxHp || 0) * EL.Crafter.value(scene, 'lastStandHp', 0));   // v85: Phoenix Elixir
    this.blip(scene, m, 'fx_elixir');
    return true;
  },

  // v87 Shiver: as Glare, but may stun. Called only when Glare did not blind on this hit.
  shiver(scene, e, b) {
    if (scene.isRaid || b.kind === 'block' || !EL.Crafter) return;
    const fx = EL.Crafter.value(scene, 'shiver', null);
    if (fx && fx.time > 0 && Math.random() < fx.chance && this.stun(scene, e, fx.time)) this.blip(scene, e, 'fx_shiver');
  },

  // Short fading effect on a minion, if the texture exists.
  blip(scene, m, key) {
    if (!scene.textures || !scene.textures.exists(key)) return;
    const p = scene.add.image(m.x, m.y - (m.flying ? 18 : 0), key).setDepth(m.y + 3300);
    scene.tweens.add({ targets: p, alpha: 0, duration: 500, onComplete: () => p.destroy() });
  },

  spawn(scene, type, hpScale) {
    const d = EL.MINIONS[type];
    const R = this.ring(scene);
    const left = R.x0, right = R.x1, top = R.y0, bottom = R.y1;
    let x = left, y = top;
    for (let tries = 0; tries < 20; tries++) {
      switch (Phaser.Math.Between(0, 3)) {
        case 0: x = Phaser.Math.Between(left, right); y = top; break;
        case 1: x = Phaser.Math.Between(left, right); y = bottom; break;
        case 2: x = left; y = Phaser.Math.Between(top, bottom); break;
        default: x = right; y = Phaser.Math.Between(top, bottom);
      }
      const tl = EL.Structures.tileAt(x, y);
      const b = tl && EL.Structures.at(scene, tl.c, tl.r);
      if (!this.up(b)) break;   // never spawn inside a structure or block
    }
    return this.spawnAt(scene, type, x, y, hpScale);
  },

  // The spawn / escape ring in pixels: baseBounds + EL.SPAWN.margin, at least minRadius from the Core centre,
  // clamped to the map. Cheap: one pass over structures, no grid scan.
  ring(scene) {
    const sp = EL.SPAWN || { margin: 9, minRadius: 12 };
    const core = scene.state.structures.find(b => b.kind === 'core' && !b.dead);
    const sz = core ? (core.size || 1) : 1;
    let bb = EL.Structures.baseBounds && EL.Structures.baseBounds(scene);
    if (!bb) bb = core ? { c0: core.c, r0: core.r, c1: core.c + sz - 1, r1: core.r + sz - 1 }
      : { c0: Math.floor(EL.COLS / 2), r0: Math.floor(EL.ROWS / 2), c1: Math.floor(EL.COLS / 2), r1: Math.floor(EL.ROWS / 2) };
    let c0 = bb.c0 - sp.margin, r0 = bb.r0 - sp.margin, c1 = bb.c1 + sp.margin, r1 = bb.r1 + sp.margin;
    const cc = core ? core.c + (sz - 1) / 2 : (bb.c0 + bb.c1) / 2, cr = core ? core.r + (sz - 1) / 2 : (bb.r0 + bb.r1) / 2;
    c0 = Math.min(c0, Math.floor(cc - sp.minRadius)); c1 = Math.max(c1, Math.ceil(cc + sp.minRadius));
    r0 = Math.min(r0, Math.floor(cr - sp.minRadius)); r1 = Math.max(r1, Math.ceil(cr + sp.minRadius));
    c0 = Math.max(0, c0); r0 = Math.max(0, r0); c1 = Math.min(EL.COLS - 1, c1); r1 = Math.min(EL.ROWS - 1, r1);
    const T = EL.TILE;
    return {
      c0, r0, c1, r1,
      x0: EL.GRID_X + c0 * T + 6, x1: EL.GRID_X + (c1 + 1) * T - 6,
      y0: EL.GRID_Y + r0 * T + 6, y1: EL.GRID_Y + (r1 + 1) * T - 6
    };
  },

  // Spawn at an exact position (raid deploys, tests).
  spawnAt(scene, type, x, y, hpScale) {
    const s = scene.state, raw = EL.MINIONS[type];
    if (!raw) return null;
    const d = Object.assign({ flying: false, steal: 0, target: 'any', size: 14, speed: 40, hp: 10, damage: 1, rate: 1000, element: 'water' }, raw);
    hpScale = hpScale || 1;
    const e = {
      type, def: d, element: d.element, x, y, hpScale,
      hp: d.hp * hpScale, maxHp: d.hp * hpScale, speed: d.speed,
      flying: !!d.flying, size: d.size, cd: 0, target: null, evade: d.evade || 0,
      slowT: 0, slowAmt: 0, craftSlowT: 0, craftSlowAmt: 0, lazT: 0, burnT: 0, burnDps: 0, bleedT: 0, bleedStacks: 0, bleedDps: 0, bleedMul: 1, flashT: 0,
      bob: Math.random() * 6, dead: false, spawnX: x, spawnY: y
    };
    e.shadow = scene.add.image(x, y + d.size * 0.6, 'shadow').setScale(d.size / 14, 1).setDepth(y - 1);
    e.sprite = scene.add.image(x, y, scene.textures.exists('enemy_' + type) ? 'enemy_' + type : 'enemy_slime').setDepth(y + (e.flying ? 2000 : 0));
    e.sprite.setAlpha(0);
    scene.tweens.add({ targets: e.sprite, alpha: 1, duration: 300 });
    s.minions.push(e);
    return e;
  },

  // Pick the nearest structure this minion likes; fall back to anything that is not a wall.
  // 'any' = nearest non-wall, 'defense' = towers (attuned first), 'resource' = wells,
  // 'core' (alias 'hall') = the Core. v99 Fighters ('summoner') = a Summoner's Lodge (enemy minions: see hunt), else as 'any'.
  findTarget(scene, e) {
    const lure = this.findLure(scene, e);
    if (lure) return lure;
    if (this.fighter(e.def)) {
      const lodge = this.nearestLodge(scene, e);
      if (lodge) return lodge;
    }
    // earth blocks are obstacles only, never a primary target
    // v49: blocks with tile.fakeAs ('tower' / 'cistern') count as that kind (Mirror, Fata Morgana)
    const kindOf = b => b.kind === 'block' ? ((this.tileDef(b) || {}).fakeAs || 'block') : b.kind;
    const all = scene.state.structures.filter(b => this.up(b) && kindOf(b) !== 'block' && !this.floatsOver(e, b));
    const want = { defense: 'tower', tower: 'tower', resource: ['cistern', 'conduit', 'generator'], core: 'core', hall: 'core' }[e.def.target];
    const wants = Array.isArray(want) ? want : [want];
    let cands = [];
    if (e.def.target === 'barrier') {
      // v89 Siegers: any standing barrier block; fake buildings (Mirror, Fata Morgana) fool them too
      cands = scene.state.structures.filter(b => this.up(b) && kindOf(b) === 'block' && !this.floatsOver(e, b));
    } else if (e.def.target === 'resource') {
      // priority tiers: Cisterns, then Generators/Conduits, then the Core
      const tiers = e.def.steal > 0 ? [['cistern'], ['core']] : [['cistern'], ['generator', 'conduit'], ['core']];
      for (const tier of tiers) {
        cands = all.filter(b => tier.includes(kindOf(b)));
        if (cands.length) break;
      }
    } else if (want) cands = all.filter(b => wants.includes(kindOf(b)));
    if (want === 'tower') {
      const attuned = cands.filter(b => b.form || b.kind === 'block');   // a fake tower looks attuned
      if (attuned.length) cands = attuned;
    }
    if (!cands.length) cands = all.filter(b => kindOf(b) !== 'wall');
    if (!cands.length) cands = all;
    let best = null, bestD = Infinity;
    for (const b of cands) {
      const d = Phaser.Math.Distance.Between(e.x, e.y, b.x, b.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  },

  // v99: Fighters. 'minion' is old data and reads as 'summoner'.
  fighter(d) { return d.target === 'summoner' || d.target === 'minion'; },

  // v84: nearest standing Summoner's Lodge (fake buildings are blocks, so they never count), or null.
  nearestLodge(scene, e) {
    let best = null, bestD = Infinity;
    for (const b of scene.state.structures) {
      if (b.kind !== 'lodge' || !this.up(b) || this.floatsOver(e, b)) continue;
      const d = Math.hypot(b.x - e.x, b.y - e.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  },

  // v84 Fighters, once per walking frame: the nearest of the enemy's minions (home allies, never in a raid) and Lodges.
  // An ally being hunted is e.prey; e.target is then e.preySpot, a stand-in that follows it for the pathing and is never
  // damaged (the hit is the contact with touchingAlly). Lures come first; with neither, the nearest building as 'any'.
  hunt(scene, e, dt) {
    const spot = e.preySpot;
    if (e.prey && (e.prey.dead || this.undying(e.prey) || e.target !== spot)) this.dropPrey(e);
    if (e.target && (e.target === spot ? !e.prey : !this.up(e.target) || this.floatsOver(e, e.target))) e.target = null;
    e.preyT = (e.preyT || 0) - dt;
    if (e.target && e.preyT > 0) {   // between choices the spot keeps up with the prey
      if (e.prey) { spot.x = e.prey.x; spot.y = e.prey.y; }
      return;
    }
    e.preyT = 300;                   // allies move and appear
    let b = this.findLure(scene, e), prey = null;
    if (!b) {
      b = this.nearestLodge(scene, e);
      const al = scene.isRaid ? null : scene.state.allies;
      if (al) {
        let bd = b ? Math.hypot(b.x - e.x, b.y - e.y) : Infinity;
        for (const a of al) {
          if (a.dead || this.undying(a)) continue;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          if (d < bd) { bd = d; prey = a; }
        }
      }
    }
    if (prey) { this.chase(e, prey); return; }
    if (e.prey) this.dropPrey(e);
    if (!b) b = e.target || this.findTarget(scene, e);
    if (b !== e.target) { e.target = b; e.brk = null; e.path = null; }
  },

  // v84: make `prey` the hunted ally, moving the spot to it. A spot in a new cell drops brk (it may no longer be in the
  // way) and asks nextWaypoint for a new path, keeping the old one until that exists.
  chase(e, prey) {
    const spot = e.preySpot || (e.preySpot = { x: 0, y: 0, c: 0, r: 0, size: 1, kind: 'spot', dead: false });
    const c = Math.max(0, Math.min(EL.COLS - 1, Math.floor((prey.x - EL.GRID_X) / EL.TILE)));
    const r = Math.max(0, Math.min(EL.ROWS - 1, Math.floor((prey.y - EL.GRID_Y) / EL.TILE)));
    if (e.target !== spot) { e.target = spot; e.brk = null; e.path = null; }
    else if (c !== spot.c || r !== spot.r) { e.brk = null; e.pdrift = EL.TILE; }
    e.prey = prey;
    spot.x = prey.x; spot.y = prey.y; spot.c = c; spot.r = r;
  },

  // v84: stop hunting an ally.
  dropPrey(e) {
    e.prey = null;
    if (e.preySpot && e.target === e.preySpot) { e.target = null; e.brk = null; e.path = null; }
  },

  // v96: a lure tile draws walkers; flyers only with `lureFlyers` (Neon).
  lures(e, td) { return !!(td && td.lure > 0 && (!e.flying || td.lureFlyers)); },

  // v26: nearest living lure tile (tile.lure cells, Chebyshev by cell) for a minion not carrying loot, or null.
  findLure(scene, e) {
    if (e.carry > 0) return null;
    const me = EL.Structures.tileAt(e.x, e.y);
    if (!me) return null;
    let best = null, bestD = Infinity;
    for (const b of scene.state.structures) {
      if (!this.up(b) || b.kind !== 'block') continue;
      const td = this.tileDef(b);
      if (!this.lures(e, td)) continue;
      const n = b.size || 1;
      const dc = Math.max(b.c - me.c, me.c - (b.c + n - 1), 0), dr = Math.max(b.r - me.r, me.r - (b.r + n - 1), 0);
      if (Math.max(dc, dr) > td.lure) continue;
      const d = Math.hypot(b.x - e.x, b.y - e.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  },

  // v26: turn a minion around toward its spawn point for ms. False if confused, immune or dead.
  confuse(scene, e, ms) {
    if (!(ms > 0) || e.dead || this.undying(e) || e.grabbedBy || e.thrall || e.confuseT > 0 || e.immuneConfT > 0) return false;
    const cc = EL.CONFUSE || { immune: 2000, bossMult: 0.4 };
    e.confuseT = ms * (e.def.boss ? cc.bossMult : 1);
    e.target = null; e.brk = null; e.path = null;
    const T = EL.TILE, sx = e.spawnX != null ? e.spawnX : e.x, sy = e.spawnY != null ? e.spawnY : e.y;
    const tl = EL.Structures.tileAt(sx, sy);
    e.confSpot = { x: sx, y: sy, c: tl ? tl.c : 0, r: tl ? tl.r : 0, size: 1, kind: 'spot', dead: false };
    return true;
  },

  // Walk toward the spawn point (walkers via pathing, flyers straight); never attacks.
  confusedWalk(scene, e, dt, mul) {
    const sp = e.confSpot;
    if (!sp) return;
    const dx = sp.x - e.x, dy = sp.y - e.y, dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    let ax = dx, ay = dy, ad = dist;
    if (!e.flying && !this.phases(e)) {
      e.target = sp;
      const wp = this.nextWaypoint(scene, e, dt);
      if (wp) { ax = wp.x - e.x; ay = wp.y - e.y; ad = Math.hypot(ax, ay) || 1; }
    }
    const step = Math.min(e.speed * mul * dt / 1000, ad);
    const fs = this.flowStep(e, ax, ay, ad, step);
    const nx = e.x + fs.x, ny = e.y + fs.y;
    if (!e.flying) {
      const cur = EL.Structures.tileAt(e.x, e.y), tl = EL.Structures.tileAt(nx, ny);
      if (tl && (!cur || tl.c !== cur.c || tl.r !== cur.r)) {
        const b = EL.Structures.at(scene, tl.c, tl.r);
        if (this.up(b) && !this.ignores(scene, e, b)) {
          const bd = b.kind === 'block' ? this.tileDef(b) : null;
          if (!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element))) { e.path = null; return; }
        }
      }
    }
    e.x = nx; e.y = ny;
    if (Math.abs(ax) > 2) e.sprite.setFlipX(ax < 0);
  },

  // Floating dizzy icon (fx_confused) or a tint fallback.
  confuseIcon(scene, e, lift) {
    if (e.confuseT > 0) {
      if (!e.confuseFx && !e.confuseTint) {
        if (scene.textures.exists('fx_confused')) e.confuseFx = scene.add.image(e.x, e.y, 'fx_confused');
        else e.confuseTint = true;
      }
      if (e.confuseFx) e.confuseFx.setPosition(e.x, e.y - lift - e.size - (e.blindFx ? 24 : 10)).setDepth(e.y + 3000);
    } else {
      if (e.confuseFx) { e.confuseFx.destroy(); e.confuseFx = null; }
      e.confuseTint = false;
    }
  },

  // A living ally in contact with this raider, or null.
  touchingAlly(scene, e) {
    const al = scene.state.allies;
    if (!al || !al.length) return null;
    for (const a of al) {
      if (a.dead || this.undying(a)) continue;
      if (Math.hypot(a.x - e.x, a.y - e.y) <= (a.size + e.size) * 0.7 + 4) return a;
    }
    return null;
  },

  // Per-minion-element multiplier: map[el], else map.other, else 1.
  mult(map, el) {
    if (!map) return 1;
    if (map[el] != null) return map[el];
    return map.other != null ? map.other : 1;
  },

  // Generic tile schema of a terrain/block object (EL.ELEMENT_DEFS[type].tile), or null.
  tileDef(obj) {
    const d = obj && EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[obj.type];
    return (d && d.tile) || null;
  },

  // Largest tile `area` among element defs (cached), capped at 3 for scan cost.
  maxArea() {
    if (this._maxArea == null) {
      let m = 0;
      for (const k in (EL.ELEMENT_DEFS || {})) { const t = EL.ELEMENT_DEFS[k].tile; if (t && t.area > m) m = t.area; }
      this._maxArea = Math.min(3, m);
    }
    return this._maxArea;
  },

  // Damage per second a block deals to a minion touching it.
  blockDps(bd, e) {
    const dps = (bd && bd.dps) || 0;
    if (dps <= 0 || (e.flying && !bd.dpsFlyers)) return 0;
    return dps * this.mult(bd.dpsMult, e.element);
  },

  // Terrain tile under the minion, or null (defensive if terrain support is missing).
  terrainUnder(scene, e) {
    if (!scene.state.terrain || !EL.Elements || !EL.Elements.terrainAt) return null;
    const tl = EL.Structures.tileAt(e.x, e.y);
    return tl ? EL.Elements.terrainAt(scene, tl.c, tl.r) : null;
  },

  // Shove a minion: smooth knockback over EL.PUSH.time ms. dir: away|toward|random|back.
  push(scene, e, sx, sy, strength, dir) {
    if (!e || e.dead || this.undying(e) || e.grabbedBy || !(strength > 0)) return;
    const cfg = EL.PUSH || { time: 220, bossMult: 0.3, tilePulse: 900 };
    let ux = e.x - sx, uy = e.y - sy;
    const len = Math.hypot(ux, uy);
    const rnd = () => { const a = Math.random() * Math.PI * 2; ux = Math.cos(a); uy = Math.sin(a); };
    if (len < 0.001) rnd(); else { ux /= len; uy /= len; }
    if (dir === 'toward') { ux = -ux; uy = -uy; }
    else if (dir === 'random') rnd();
    else if (dir === 'back') {
      const h = Math.hypot(e.hx || 0, e.hy || 0);
      if (h > 0.001) { ux = -e.hx / h; uy = -e.hy / h; }
    }
    const str = strength * (e.def && e.def.boss ? cfg.bossMult : 1);
    e.kbX = ux * str; e.kbY = uy * str;
    e.kbT = Math.max(1, cfg.time);
    e.target = null;
  },

  // Advance a running knockback by dt; returns true while the minion is being shoved.
  // Move a minion by (mx,my) with the shared collision rules (map edge, Core, blocking structures).
  // Returns true when it was stopped by one of them.
  moveBy(scene, e, mx, my) {
    const x0 = EL.GRID_X + 1, x1 = EL.GRID_X + EL.COLS * EL.TILE - 1;
    const y0 = EL.GRID_Y + 1, y1 = EL.GRID_Y + EL.ROWS * EL.TILE - 1;
    const nx = Math.min(x1, Math.max(x0, e.x + mx)), ny = Math.min(y1, Math.max(y0, e.y + my));
    let stop = nx !== e.x + mx || ny !== e.y + my;   // hit the edge
    const cur = EL.Structures.tileAt(e.x, e.y), nt = EL.Structures.tileAt(nx, ny);
    if (nt && (!cur || nt.c !== cur.c || nt.r !== cur.r)) {
      const b = EL.Structures.at(scene, nt.c, nt.r);
      if (this.up(b) && !this.ignores(scene, e, b)) {
        const bd = b.kind === 'block' ? this.tileDef(b) : null;
        const passes = !!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element));
        if (b.kind === 'core' || (!e.flying && !passes)) stop = true;
        else { e.x = nx; e.y = ny; }
      } else { e.x = nx; e.y = ny; }
    } else { e.x = nx; e.y = ny; }
    return stop;
  },

  // Constant river drift: carry a walker along the water this frame. The direction follows a bend.
  flowDrift(scene, e, td, inst, cx, cy, dt) {
    const f = inst && inst.flowDir;
    if (e.flying || !f || (!f.dx && !f.dy)) return;   // still water or flyer
    const o = inst.flowOut;
    let dx = f.dx, dy = f.dy;
    if (o && (o.dx !== f.dx || o.dy !== f.dy)) {
      // p = progress along the inflow axis from the tile centre (-half..half); turn towards the
      // outflow side around the middle so a walker entering mid-height leaves mid-edge.
      const half = EL.TILE / 2;
      const p = (e.x - cx) * f.dx + (e.y - cy) * f.dy;
      const k = Math.min(1, Math.max(0, (p + half * 0.3) / (half * 0.6)));
      dx = f.dx * (1 - k) + o.dx * k; dy = f.dy * (1 - k) + o.dy * k;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    }
    const d = td.push * (e.def && e.def.boss ? ((EL.PUSH && EL.PUSH.bossMult) || 0.3) : 1) * dt / 1000;
    const x = e.x, y = e.y;
    this.moveBy(scene, e, dx * d, dy * d);
    const mx = e.x - x, my = e.y - y;
    e.drX = (e.drX || 0) + mx; e.drY = (e.drY || 0) + my;   // drift the stuck check must ignore
    e.pdrift = (e.pdrift || 0) + Math.hypot(mx, my);        // drift since the path was made (re-path at 0.75 tile)
    e.fdF = this._frame; e.fdx = dx; e.fdy = dy; e.fdd = d;  // this frame's flow, for flowStep
  },

  // Displacement for a walking step (ax,ay = wanted heading, ad its length) on a flowing tile:
  // upstream part is dropped when there is a real cross part; going mainly upstream always nets >= 1/3 speed.
  flowStep(e, ax, ay, ad, step) {
    const ux = ax / ad * step, uy = ay / ad * step;
    if (e.flying || e.fdF !== this._frame || !(step > 0)) return { x: ux, y: uy };
    const fx = e.fdx, fy = e.fdy;
    const along = (ax * fx + ay * fy) / ad;           // negative = upstream
    const crossS = (fx * ay - fy * ax) / ad;          // signed cross component
    if (along >= 0) return { x: ux, y: uy };
    if (Math.abs(crossS) >= 0.35) {
      const sg = crossS > 0 ? 1 : -1;                 // keep the cross side, full step length
      return { x: -fy * sg * step, y: fx * sg * step };
    }
    // mainly upstream: net progress (own step minus drift) at least step / 3
    const net = -along * step - e.fdd;
    const need = step / 3;
    let extra = net < need ? Math.min(need - net, e.fdd) : 0;
    return { x: ux - fx * extra, y: uy - fy * extra };
  },

  stepKnock(scene, e, dt) {
    if (!(e.kbT > 0)) return false;
    const f = Math.min(1, dt / e.kbT);
    let mx = e.kbX * f, my = e.kbY * f;
    e.kbX -= mx; e.kbY -= my; e.kbT -= dt;
    const stop = this.moveBy(scene, e, mx, my);
    if (stop) { e.kbT = 0; e.kbX = e.kbY = 0; }
    if (e.kbT <= 0) { e.kbT = 0; e.target = null; }
    return true;
  },

  // Periodic tile push for a minion standing on terrain or touching a block.
  tilePush(scene, e, td, cx, cy, dt, inst) {
    if (e.grabbedBy || !td || !(td.push > 0) || (e.flying && td.pushFlyers === false)) return;
    if (this.undying(e) && td.pushDir !== 'flow') return;   // v94: only a river's current still carries it
    if (td.pushDir === 'flow') {
      this.flowDrift(scene, e, td, inst, cx, cy, dt);   // constant, no knockback state
      return;
    }
    e.tilePushT = (e.tilePushT || 0) - dt;
    if (e.tilePushT > 0) return;
    e.tilePushT = (EL.PUSH && EL.PUSH.tilePulse) || 900;
    this.push(scene, e, cx, cy, td.push, td.pushDir || 'away');
  },

  // v78 'allySteady' (Light Concrete): the player's own minions (home allies, every minion in a raid) can't be slowed or blinded.
  // Raiders, hypnotised ones included, never count; they return before the Crafter is asked.
  steady(scene, m) {
    if (!m || !(m.ally || scene.isRaid) || !EL.Crafter) return false;
    return EL.Crafter.value(scene, 'allySteady', 0) > 0;
  },

  // v85 'allyProof' (Mud Bath): burning and poison don't hurt the player's own minions (home allies, every minion in a raid).
  proof(scene, m) {
    if (!m || !(m.ally || scene.isRaid) || !EL.Crafter) return false;
    return EL.Crafter.value(scene, 'allyProof', 0) > 0;
  },
  // v85 'allyRateMult' (Banya): ms between attacks of m; the player's own minions strike faster.
  attackGap(scene, m) {
    const k = (m.ally || scene.isRaid) && EL.Crafter ? EL.Crafter.value(scene, 'allyRateMult', 1) : 1;
    return m.def.rate / (k > 0 ? k : 1);
  },

  // Blind a minion for ms (boss multiplier applied). False if already blind, immune or steady. Caller checks flyers.
  blind(scene, e, ms) {
    if (!(ms > 0) || e.dead || this.undying(e) || e.grabbedBy || e.thrall || e.blindT > 0 || e.stunT > 0 || e.immuneT > 0 || this.steady(scene, e)) return false;
    const bc = EL.BLIND || { turn: 500, immune: 3000, bossMult: 0.4 };
    e.blindT = ms * (e.def.boss ? bc.bossMult : 1);
    e.headT = 0;
    return true;
  },

  // v70 Kelp Farm: hold a walker in place for ms (boss share EL.STICK.bossMult). False if already held, immune, dead or a flyer.
  // Held = update() walks it at speed 0; it still attacks, and knockback and river drift still move it.
  stick(scene, e, ms) {
    if (!(ms > 0) || e.dead || this.undying(e) || e.grabbedBy || e.flying || e.stickT > 0 || e.immuneStickT > 0) return false;
    const sc = EL.STICK || { immune: 3000, bossMult: 0.4 };
    e.stickT = ms * (e.def.boss ? sc.bossMult : 1);
    return true;
  },

  // v87: stun a minion for ms (boss share EL.STUN.bossMult). False if already stunned, immune, blind, held by a plant,
  // a thrall or dead. Stunned = update() gives it no action of its own; damage, tiles, shoves and drift still work.
  stun(scene, e, ms) {
    if (!(ms > 0) || !e || e.dead || this.undying(e) || e.grabbedBy || e.thrall || e.stunT > 0 || e.immuneStunT > 0 || e.blindT > 0) return false;
    const sc = EL.STUN || { immune: 3000, bossMult: 0.4 };
    e.stunT = ms * (e.def.boss ? sc.bossMult : 1);
    return true;
  },

  stunIcon(scene, e, lift) {
    if (e.stunT > 0) {
      if (!e.stunFx && scene.textures.exists('fx_stun')) e.stunFx = scene.add.image(e.x, e.y, 'fx_stun');
      if (e.stunFx) e.stunFx.setPosition(e.x, e.y - lift - e.size - (e.confuseFx || e.hypnoFx ? 24 : 10)).setDepth(e.y + 3100);
    } else if (e.stunFx) { e.stunFx.destroy(); e.stunFx = null; }
  },

  stickIcon(scene, e) {
    if (e.stickT > 0) {
      if (!e.stickFx && scene.textures.exists('fx_stick')) e.stickFx = scene.add.image(e.x, e.y, 'fx_stick');
      if (e.stickFx) e.stickFx.setPosition(e.x, e.y + e.size * 0.4).setDepth(e.y + 1);
    } else if (e.stickFx) { e.stickFx.destroy(); e.stickFx = null; }
  },

  // Random-heading walk while blind; never into structures/blocks or out of the battlefield.
  // `free` (home allies, who walk through buildings anyway): only the battlefield edge stops it.
  blindWalk(scene, e, dt, mul, bc, free) {
    e.headT = (e.headT || 0) - dt;
    if (e.headT <= 0 || e.bhx === undefined) {
      e.headT = bc.turn;
      const a = Math.random() * Math.PI * 2; e.bhx = Math.cos(a); e.bhy = Math.sin(a);
    }
    const step = e.speed * mul * dt / 1000;
    const nx = e.x + e.bhx * step, ny = e.y + e.bhy * step;
    const x0 = EL.GRID_X + 1, x1 = EL.GRID_X + EL.COLS * EL.TILE - 1;
    const y0 = EL.GRID_Y + 1, y1 = EL.GRID_Y + EL.ROWS * EL.TILE - 1;
    let bad = nx < x0 || nx > x1 || ny < y0 || ny > y1;
    if (!bad && !free) {
      const cur = EL.Structures.tileAt(e.x, e.y), tl = EL.Structures.tileAt(nx, ny);
      if (tl && (!cur || tl.c !== cur.c || tl.r !== cur.r)) {
        const b = EL.Structures.at(scene, tl.c, tl.r);
        if (this.up(b) && !this.ignores(scene, e, b)) {
          const bd = b.kind === 'block' ? this.tileDef(b) : null;
          const passes = !!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element));
          if (b.kind === 'core' || (!e.flying && !passes)) bad = true;
        }
      }
    }
    if (bad) { e.headT = 0; return; }   // re-roll next frame
    e.x = nx; e.y = ny;
    if (Math.abs(e.bhx) > 0.1) e.sprite.setFlipX(e.bhx < 0);
  },

  // Small floating icon above a blind minion.
  blindIcon(scene, e) {
    if (e.blindT > 0) {
      if (!e.blindFx) {
        if (scene.textures.exists('fx_blind')) e.blindFx = scene.add.image(e.x, e.y, 'fx_blind');
        else e.blindGrey = true;
      }
      if (e.blindFx) e.blindFx.setPosition(e.x, e.y - e.size - (e.flying ? 28 : 12)).setDepth(e.y + 3000).setVisible(true);
    } else {
      if (e.blindFx) { e.blindFx.destroy(); e.blindFx = null; }
      e.blindGrey = false;
    }
  },

  // Next waypoint {x,y} (cell centre) on the minion's cached path, or null to walk straight.
  // Searches are limited per frame (EL.PATHING.maxSearchesPerFrame); the rest walk straight meanwhile.
  nextWaypoint(scene, e, dt) {
    const P = EL.Pathing, t = e.target;
    if (!P || !t || t.dead || t.wrecked) return null;
    const cfg = P.cfg(), T = EL.TILE, lv = P.version(scene);
    // stuck check: no real progress over a repath interval -> drop the path
    // already at (or within ~a tile of) the target's footprint: close in straight, never back up to a cell centre
    if (t.size > 0) {
      const half = t.size * T / 2, ex = Math.max(Math.abs(t.x - e.x) - half, 0), ey = Math.max(Math.abs(t.y - e.y) - half, 0);
      if (Math.hypot(ex, ey) <= T * 0.75) { e.path = null; e.lx = null; return null; }
    }
    e.chkT = (e.chkT == null ? cfg.repathMs : e.chkT) - dt;
    if (e.chkT <= 0) {
      e.chkT = cfg.repathMs;
      // threshold scales with effective speed so slow / slowed walkers aren't counted as stuck
      const slow = Math.max(e.slowT > 0 ? e.slowAmt || 0 : 0, e.craftSlowT > 0 ? e.craftSlowAmt || 0 : 0, this.quench(e));   // v94, v104
      const eff = (e.speed || 0) * (1 - slow) * cfg.repathMs / 1000;
      // river drift is subtracted: only the walker's own progress counts, so a current doesn't look like "stuck"
      if (e.lx != null && Math.hypot(e.x - e.lx - (e.drX || 0), e.y - e.ly - (e.drY || 0)) < Math.min(T * 0.5, 0.4 * eff)) e.path = null;
      e.lx = e.x; e.ly = e.y; e.drX = 0; e.drY = 0;
    }
    if (e.path && (e.pathLv !== lv || e.pathTarget !== t)) e.path = null;
    // carried far off the path by a river: re-path from here, keeping the old path until the new one exists
    if (e.path && e.pdrift > T * 0.75 && this._budget > 0) {
      this._budget--; e.pdrift = 0;
      const np = P.find(scene, e, t);
      if (np) { e.path = np; e.pathLv = lv; e.pathTarget = t; e.pi = 0; }
    }
    if (!e.path) {
      if (e.noPathT > 0) { e.noPathT -= dt; return null; }
      if (this._budget <= 0) return null;
      this._budget--;
      e.path = P.find(scene, e, t);
      e.pathLv = lv; e.pathTarget = t; e.pi = 0; e.pdrift = 0;
      if (!e.path) { e.noPathT = cfg.repathMs; return null; }
    }
    // skip cells already reached
    while (e.pi < e.path.length) {
      const p = e.path[e.pi];
      const cx = EL.GRID_X + (p.c + 0.5) * T, cy = EL.GRID_Y + (p.r + 0.5) * T;
      if (Math.hypot(cx - e.x, cy - e.y) < 4 || (e.pi === 0 && e.path.length > 1)) e.pi++;
      else return { x: cx, y: cy };
    }
    return null;   // path finished: close in straight on the target
  },

  // Filtered: takes +amt extra damage for ms; refreshes the timer, keeps the higher amount.
  filter(scene, e, amt, ms) {
    if (!e || e.dead || this.undying(e) || !(amt > 0) || !(ms > 0)) return;
    e.filterAmt = e.filterT > 0 ? Math.max(e.filterAmt || 0, amt) : amt;
    e.filterT = Math.max(e.filterT || 0, ms);
  },

  dustBurst(scene, td, tc) {
    const cx = EL.GRID_X + (tc.c + 0.5) * EL.TILE, cy = EL.GRID_Y + (tc.r + 0.5) * EL.TILE;
    const reach = (td.burst + 0.5) * EL.TILE;
    for (const m of scene.state.minions.slice()) {
      if (m.dead || this.undying(m) || m.flying || Math.hypot(m.x - cx, m.y - cy) > reach) continue;
      if (td.burstDamage > 0) this.damage(scene, m, td.burstDamage, true);
      if (m.dead || this.undying(m) || !(td.burstBleed > 0)) continue;
      m.bleedCap = Math.max(m.bleedT > 0 ? (m.bleedCap || 0) : 0, 1);
      m.bleedStacks = 1;
      m.bleedDps = Math.max(m.bleedT > 0 ? m.bleedDps || 0 : 0, td.burstBleed);
      m.bleedT = td.burstBleedTime || 3000;
      m.bleedMul = 1;
    }
    if (scene.textures && scene.textures.exists('fx_dust')) {
      const p = scene.add.image(cx, cy, 'fx_dust').setDepth(cy + 3000).setAlpha(0.8).setScale(0.6);
      scene.tweens.add({ targets: p, alpha: 0, scale: 0.6 + td.burst * 0.9, duration: 500, onComplete: () => p.destroy() });
    }
  },

  // v94 Ethereal Flame: a Mage Tower's slow, apart from a tower's own (slowT), so it neither shortens nor prolongs
  // Ice's. update() takes the strongest of all slows. Called every frame by beams and auras.
  craftSlow(scene, e, fx) {
    if (!fx || !e || e.dead || !(fx.amount > 0) || !(fx.time > 0) || this.undying(e) || this.steady(scene, e)) return;
    e.craftSlowAmt = e.craftSlowT > 0 ? Math.max(e.craftSlowAmt, fx.amount) : fx.amount;
    e.craftSlowT = Math.max(e.craftSlowT || 0, fx.time);
  },

  // v43: poison status. Refreshes the timer, keeps the higher dps and miss chance.
  poison(scene, e, dps, ms, miss) {
    if (!e || e.dead || this.undying(e) || !(ms > 0)) return;
    const on = e.poisonT > 0;
    e.poisonDps = on ? Math.max(e.poisonDps || 0, dps || 0) : (dps || 0);
    e.poisonMiss = on ? Math.max(e.poisonMiss || 0, miss || 0) : (miss || 0);
    e.poisonT = Math.max(e.poisonT || 0, ms);
  },

  // v84: a hit of minion `by` landed on the enemy minion `victim`: poison it, if `by` has poison (Fumarole Naiad).
  venom(scene, by, victim) {
    const d = by.def;
    if (d && d.poison > 0 && !victim.dead && !this.newborn(victim)) this.poison(scene, victim, d.poison, d.poisonTime, d.poisonMiss);
  },

  // v43: true when a poisoned attacker's swing misses (small throttled "miss" text).
  // v49: vs the player's structures at home (structure = true) 'structureMiss' (v68 Haze) adds a miss chance: 1-(1-a)(1-b).
  attackMissed(scene, e, structure) {
    const a = (structure && !scene.isRaid) ? (EL.Crafter ? EL.Crafter.value(scene, 'structureMiss', 0) : 0) : 0;
    const b = e.poisonT > 0 ? (e.poisonMiss || 0) : 0;
    const p = 1 - (1 - a) * (1 - b);
    if (!(p > 0) || Math.random() >= p) return false;
    if (!(e.missTxtT > 0) && EL.Combat && EL.Combat.floatText) { e.missTxtT = 600; EL.Combat.floatText(scene, e.x, e.y - 14, 'miss', b > 0 ? '#9be86a' : '#cfd8ff'); }
    return true;
  },

  // v49: dodge chance of minion m: own def.dodge, plus 'allyDodge' (v68 Phantom Plasma) for the player's minions (home allies, raid minions); cap 0.9.
  dodgeChance(scene, m) {
    let d = (m && m.def && m.def.dodge) || 0;
    if (m && (m.ally || scene.isRaid)) {
      const hs = scene.isRaid && scene.home && scene.home.state ? { state: scene.home.state } : scene;
      d += (EL.Crafter ? EL.Crafter.value(hs, 'allyDodge', 0) : 0);
    }
    return Math.min(0.9, d);
  },

  // v43: dodge roll for a minion being hit by another minion; throttled "dodge" text.
  dodgeRoll(scene, m) {
    const d = this.dodgeChance(scene, m);
    if (!(d > 0) || Math.random() >= d) return false;
    if (!(m.dodgeTxtT > Date.now()) && EL.Combat && EL.Combat.floatText) { m.dodgeTxtT = Date.now() + 600; EL.Combat.floatText(scene, m.x, m.y - 14, 'dodge', '#bfe9ff'); }
    return true;
  },

  // v90 `arcRange` (Spark): call when a hit of minion `by` (raider, raid minion or home ally) lands on `first`, with the
  // plain damage (Malt included, before block resist). With a second foe within arcRange of the first, the second takes
  // half here and half is returned for the first; alone, all of it is returned. The second hit is plain damage only.
  arcShare(scene, by, first, amount) {
    const range = (by.def && by.def.arcRange) || 0;
    if (!(range > 0) || !(amount > 0)) return amount;
    const o = this.arcSecond(scene, by, first, range);
    if (!o) return amount;
    const half = amount / 2;
    this.arcBeam(scene, first, o);
    if (o.kind) {
      const bd = o.kind === 'block' ? this.tileDef(o) : null;
      EL.Structures.damage(scene, o, half * this.mult(bd && bd.resist, by.element));
    } else if (!this.dodgeRoll(scene, o)) {
      if (o.ally) EL.Summoner.damageAlly(scene, o, half); else this.damage(scene, o, half);
    }
    return half;
  },

  // v91 `barrierHeal` (Earth Golem): a hit on a barrier gives back this share of its max HP.
  barrierHeal(scene, e) {
    const n = Math.min(e.maxHp - e.hp, ((e.def && e.def.barrierHeal) || 0) * e.maxHp);
    if (e.dead || !(n > 0)) return;
    e.hp += n;
    if (EL.Combat && EL.Combat.floatText) EL.Combat.floatText(scene, e.x, e.y - 14, '+' + Math.max(1, Math.round(n)), '#7fe08a');
  },

  // The nearest second foe within range of `first`, or null. `first` a structure or home ally: another standing,
  // non-floating structure or block, or a home ally. `first` a raider: another raider (a home ally never hits thralls,
  // nor does a thrall). Buildings bigger than one cell are measured that much closer.
  arcSecond(scene, by, first, range) {
    const s = scene.state;
    const extra = o => (o.kind && o.size > 1 ? (o.size - 1) * EL.TILE / 2 : 0);
    let best = null, bestD = Infinity;
    const see = o => {
      const d = Math.max(0, Math.hypot(o.x - first.x, o.y - first.y) - extra(o) - extra(first));
      if (d <= range && d < bestD) { bestD = d; best = o; }
    };
    if (first.kind || first.ally) {
      for (const b of s.structures) if (b !== first && !b.floating && this.up(b)) see(b);
      if (!scene.isRaid) for (const a of s.allies || []) if (a !== first && !a.dead && !this.undying(a) && !this.newborn(a)) see(a);
    } else {
      const noThralls = by.ally || !!by.thrall;
      for (const m of s.minions) if (m !== first && m !== by && !m.dead && !this.undying(m) && !this.newborn(m) && !(noThralls && m.thrall)) see(m);
    }
    return best;
  },

  // A small two-colour spark from a to b, with a kink in the middle.
  arcBeam(scene, a, b) {
    const beams = scene.state.beams;
    if (!beams) return;
    const ay = a.y - (a.flying ? 18 : 0), by = b.y - (b.flying ? 18 : 0);
    const dx = b.x - a.x, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const k = (Math.random() < 0.5 ? -1 : 1) * Math.min(8, len * 0.2);
    const mx = a.x + dx / 2 - dy / len * k, my = ay + dy / 2 + dx / len * k;
    beams.push({ x1: a.x, y1: ay, x2: mx, y2: my, life: 180, color: 0xffe45a });
    beams.push({ x1: mx, y1: my, x2: b.x, y2: by, life: 180, color: 0x4fb8ff });
  },

  // v90: the pulling tiles that work: the first EL.MAGNET.max standing ones, in the order they were placed.
  pullTiles(scene) {
    const s = scene.state, v = s.layoutVersion || 0;
    if (s._pullTiles && s._pullV === v) return s._pullTiles;
    const max = (EL.MAGNET && EL.MAGNET.max) || Infinity, out = [];
    for (const t of (s.tiles || [])) { const td = this.tileDef(t); if (td && td.pull > 0 && this.up(t) && out.length < max) out.push(t); }
    s._pullTiles = out; s._pullV = v;
    return out;
  },

  // v90 `pull` (Magnetism): move e px*dt towards (x,y), at most up to it. Walkers are stopped by structures (moveBy;
  // phasing ones pass), flyers aren't. Counted as drift, like a river's: not the walker's own progress for the stuck
  // check, and a walker dragged far gets a new path.
  magnet(scene, e, x, y, px, dt) {
    const dx = x - e.x, dy = y - e.y, dist = Math.hypot(dx, dy);
    if (dist < 0.001 || this.undying(e)) return;
    const step = Math.min(dist, px * dt / 1000), mx = dx / dist * step, my = dy / dist * step;
    const ox = e.x, oy = e.y;
    if (e.flying) { e.x += mx; e.y += my; }
    else this.moveBy(scene, e, mx, my);
    e.drX = (e.drX || 0) + e.x - ox; e.drY = (e.drY || 0) + e.y - oy;
    e.pdrift = (e.pdrift || 0) + Math.hypot(e.x - ox, e.y - oy);
  },

  // v49: hypnotise a raider for ms (boss x bossMult): it attacks other raiders instead of buildings. False if already hypnotised, immune, dead, or the player's.
  // v71: pause (tile hypnoPause) = ms such tiles must wait after it ends before they catch the same minion again; other sources ignore it.
  hypnotize(scene, e, ms, pause) {
    const hc = EL.HYPNO || { immune: 3000, bossMult: 0.5, range: 200 };
    if (!(ms > 0) || !e || e.dead || e.grabbedBy || e.ally || scene.isRaid || e.hypnoT > 0 || e.immuneHypT > 0 || (pause > 0 && e.hypnoPauseT > 0)) return false;
    e.hypnoT = ms * (e.def.boss ? hc.bossMult : 1);
    if (pause > 0) e.hypnoPauseT = e.hypnoT + pause;
    e.hypnoVic = null; e.hypnoScan = 0;
    e.target = null; e.brk = null; e.path = null;
    return true;
  },

  // v71 Carnivorous Plant tower: the tower b takes hold of raider e. False if dead, already held, under spawn protection
  // (safeT) or one of the player's home allies. Held = no walking, attacking, stealing, fleeing, trail, shoves or
  // status that would move it; damage over time and other hits still count.
  grab(scene, e, b) {
    if (!e || !b || e.dead || e.ally || e.grabbedBy || e.thrall || e.safeT > 0 || this.undying(e)) return false;
    e.grabbedBy = b;
    e.grabHp = e.hp;                      // ceiling for devour: healing since the last bite is undone
    e.grabX = b.x; e.grabY = b.y;         // a moved tower lets go
    e.hypnoT = 0; e.hypnoVic = null; e.stickT = 0; e.stunT = 0; e.blindT = 0; e.confuseT = 0; e.confSpot = null;
    e.kbT = e.kbX = e.kbY = 0;
    e.target = null; e.brk = null; e.path = null; e.prey = null;
    return true;
  },

  // v71: let go (the tower is gone or no longer devours). The minion walks on with the health it has left.
  release(e) {
    if (!e || !e.grabbedBy) return;
    e.grabbedBy = null; e.grabHp = null;
    e.target = null; e.brk = null; e.path = null;
    e.lx = null; e.chkT = null; e.noPathT = 0;   // the pause must not count as being stuck
  },

  // v71: take `amount` HP from a held minion past every defence (safeT, Elixir, filter, guards). False if not held.
  devour(scene, e, amount) {
    if (!e || e.dead || !e.grabbedBy || !(amount > 0)) return false;
    e.hp = e.grabHp = Math.min(e.hp, e.grabHp) - amount;
    if (e.hp <= 0) this.kill(scene, e);
    return true;
  },

  // v83: a living thrall of a `hypnoKeep` tile (a boss only while the tile still holds it).
  isThrall(m) { return !!(m && m.thrall && !m.dead); },

  // v83 Symbiont Spring: the walker e on the `hypnoKeep` tile becomes its thrall, for good (a boss for EL.HYPNO.bossKeep ms).
  // Immunity from earlier hypnosis doesn't protect and a running timed hypnosis is replaced; keptT does (a boss just set
  // free). False for flyers, held minions, the player's, or while the tile's thrall lives.
  enthrall(scene, e, tile) {
    if (scene.isRaid || !e || e.dead || e.ally || e.flying || e.grabbedBy || e.thrall || e.keptT > 0) return false;
    for (const m of scene.state.minions) if (m.thrall === tile && !m.dead) return false;
    e.thrall = tile;
    e.hypnoT = e.def.boss ? ((EL.HYPNO && EL.HYPNO.bossKeep) || 10000) : Infinity;
    e.hypnoVic = null; e.hypnoScan = 0;
    // wandering states wait out hypnosis, which would never end here
    e.stunT = 0; e.blindT = 0; e.confuseT = 0; e.confSpot = null;
    e.target = null; e.brk = null; e.path = null;
    return true;
  },

  // v49: one frame of hypnotised behaviour: hit the nearest other raider in range (walkers pick walkers), else stand still.
  hypnoAct(scene, e, dt, mul) {
    const hc = EL.HYPNO || { range: 200 };
    e.hypnoScan = (e.hypnoScan || 0) - dt;
    let v = e.hypnoVic;
    if (v && (v.dead || v === e || (e.thrall && v.thrall))) v = e.hypnoVic = null;
    if (!v || e.hypnoScan <= 0) {
      e.hypnoScan = 300;
      v = null; let bd = e.thrall ? Infinity : hc.range;   // v83: a thrall hunts across the map
      for (const m of scene.state.minions) {
        if (m.dead || m === e || (m.flying && !e.flying) || (e.thrall && m.thrall)) continue;   // thralls leave each other alone
        const d = Math.hypot(m.x - e.x, m.y - e.y);
        if (d <= bd) { bd = d; v = m; }
      }
      e.hypnoVic = v;
    }
    if (!v) return;
    const dx = v.x - e.x, dy = v.y - e.y, dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 2) e.sprite.setFlipX(dx < 0);
    if (dist <= (e.size + v.size) * 0.7 + 4) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = e.def.rate;
        if (!this.attackMissed(scene, e) && !this.dodgeRoll(scene, v)) { this.damage(scene, v, this.arcShare(scene, e, v, e.def.damage)); this.venom(scene, e, v); }
        this.punch(scene, e);
      }
    } else {
      const step = Math.min(e.speed * mul * dt / 1000, dist);
      if (e.flying) { e.x += dx / dist * step; e.y += dy / dist * step; }
      else this.moveBy(scene, e, dx / dist * step, dy / dist * step);
    }
  },

  // Floating icon (fx_hypno) or a purple tint fallback while hypnotised.
  hypnoIcon(scene, e, lift) {
    if (e.hypnoT > 0) {
      if (!e.hypnoFx && !e.hypnoTint) {
        if (scene.textures.exists('fx_hypno')) e.hypnoFx = scene.add.image(e.x, e.y, 'fx_hypno');
        else e.hypnoTint = true;
      }
      if (e.hypnoFx) e.hypnoFx.setPosition(e.x, e.y - lift - e.size - 10).setDepth(e.y + 3000);
    } else {
      if (e.hypnoFx) { e.hypnoFx.destroy(); e.hypnoFx = null; }
      e.hypnoTint = false;
    }
  },

  // v49: Fire Ghost trail (def.trailDps / trailBurn / trailRadius). Damages the buildings under it (the raid base's in a raid, the player's
  // at home when it is an enemy) and, at home, burns the player's summoned allies near it. Allies' own trail: Summoner.updateAllies.
  trailUpdate(scene, e, dt) {
    const d = e.def;
    if (e.hypnoT > 0 || !(d.trailDps > 0) && !(d.trailBurn > 0)) return;   // v71: a hypnotised Fire Ghost leaves no trail
    if (d.trailDps > 0) {
      const tl = EL.Structures.tileAt(e.x, e.y);
      const b = tl && EL.Structures.at(scene, tl.c, tl.r);
      if (this.up(b) && !this.floatsOver(e, b)) EL.Structures.damage(scene, b, d.trailDps * (e.dmgMul || 1) * dt / 1000);
    }
    e.trailT = (e.trailT || 0) - dt;
    if (e.trailT > 0) return;
    e.trailT = 250;
    if (d.trailBurn > 0 && !scene.isRaid && scene.state.allies) {
      const rad = d.trailRadius || 26;
      for (const a of scene.state.allies.slice()) {
        if (!a.dead && !this.proof(scene, a) && Math.hypot(a.x - e.x, a.y - e.y) <= rad + a.size * 0.5) EL.Summoner.damageAlly(scene, a, d.trailBurn * 0.25 * ((d.trailBurnTime || 2000) / 1000));
      }
    }
    this.trailPuff(scene, e);
  },

  trailPuff(scene, e) {
    if (scene.textures.exists('fx_fireghost')) {
      const p = scene.add.image(e.x, e.y - 8, 'fx_fireghost').setDepth(e.y + 1900).setAlpha(0.8);
      scene.tweens.add({ targets: p, alpha: 0, scale: 0.4, duration: 500, onComplete: () => p.destroy() });
    } else if (EL.Combat && EL.Combat.burst) EL.Combat.burst(scene, e.x, e.y, 0xff7a2a, 2);
  },

  // v77: the attack "punch"; small ones of a split (e.scale) keep their own size.
  punch(scene, e) { scene.tweens.add({ targets: e.sprite, scale: 1.2 * (e.scale || 1), duration: 80, yoyo: true }); },

  // v77: born this frame: nothing hurts it yet, so the blast that killed the parent doesn't take the small ones too.
  newborn(e) { return e.born !== undefined && e.born === (this._frame || 0); },

  // v77 `split`: how many small ones m leaves (0 for a small one).
  splitCount(m) {
    return m.small ? 0 : Math.max(0, Math.min(6, Math.floor((m.def && m.def.split) || 0)));
  },

  // v77: the small ones' own def. Health (maxHp) and damage are shares of the parent's; size and speed follow EL.SPLIT.
  splitStats(m) {
    const sp = EL.SPLIT || { size: 0.6, speed: 1.35 }, d = m.def;
    const share = v => Math.max(0.05, Math.min(1, v || 0.3));
    const hp = share(d.splitHp), dmg = share(d.splitDamage), size = m.size * sp.size;
    const def = Object.assign({}, d, { split: 0, score: 0, size, speed: d.speed * sp.speed, hp: d.hp * hp, damage: d.damage * dmg });
    if (d.trailDps) def.trailDps = d.trailDps * dmg;
    if (d.trailBurn) def.trailBurn = d.trailBurn * dmg;
    return { def, size, speed: m.speed * sp.speed, maxHp: m.maxHp * hp, dmg, scale: sp.size };
  },

  // v77: where the small ones appear: a ring around the parent, on the map, walkers never inside a structure.
  // The parent's own spot is the fallback.
  splitSpots(scene, m, n) {
    const R = (EL.SPLIT && EL.SPLIT.spread) || 16, a0 = Math.random() * Math.PI * 2, out = [];
    const x0 = EL.GRID_X + 4, x1 = EL.GRID_X + EL.COLS * EL.TILE - 4;
    const y0 = EL.GRID_Y + 4, y1 = EL.GRID_Y + EL.ROWS * EL.TILE - 4;
    const free = (x, y) => {
      if (m.flying) return true;
      const tl = EL.Structures.tileAt(x, y), b = tl && EL.Structures.at(scene, tl.c, tl.r);
      if (!this.up(b) || this.ignores(scene, m, b)) return true;
      const bd = b.kind === 'block' ? this.tileDef(b) : null;
      return b.kind !== 'core' && !!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(m.element));
    };
    for (let i = 0; i < n; i++) {
      let spot = { x: m.x, y: m.y };
      for (const k of [1, 0.5]) {
        const a = a0 + i * Math.PI * 2 / n;
        const x = Math.max(x0, Math.min(x1, m.x + Math.cos(a) * R * k)), y = Math.max(y0, Math.min(y1, m.y + Math.sin(a) * R * k));
        if (free(x, y)) { spot = { x, y }; break; }
      }
      out.push(spot);
    }
    return out;
  },

  // v77: give a freshly spawned minion (raider, raid minion or home ally) its small stats, taken from the parent m.
  makeSmall(e, m, st) {
    e.small = true;
    e.born = this._frame || 0;
    e.def = st.def; e.size = st.size; e.speed = st.speed;
    e.hp = e.maxHp = st.maxHp;
    e.scale = st.scale;
    e.sprite.setScale(st.scale);
    e.shadow.setScale(st.size / 14, 1).setPosition(e.x, e.y + st.size * 0.6);
    // v64 Malt: the boost and its end carry over
    if (m.dmgMul !== undefined) e.dmgMul = m.dmgMul;
    if (m.maltBase != null) e.maltBase = m.maltBase * ((EL.SPLIT && EL.SPLIT.speed) || 1.35);
  },

  // v77: a raider or raid minion died: its small ones join scene.state.minions at once, so the wave or raid isn't over.
  split(scene, m) {
    const n = this.splitCount(m);
    if (!n) return;
    const st = this.splitStats(m);
    for (const p of this.splitSpots(scene, m, n)) {
      const e = this.spawnAt(scene, m.type, p.x, p.y, 1);
      if (!e) return;
      this.makeSmall(e, m, st);
      e.spawnX = m.spawnX; e.spawnY = m.spawnY;
    }
  },

  // v103 `deathSpawn`: how many minions of that kind m leaves. None for an unknown id, for one left by deathSpawn itself
  // (`spawned`, no chains) and for a split's small ones.
  deathSpawnCount(m) {
    const d = m.def;
    if (m.spawned || m.small || !d || !d.deathSpawn || !EL.MINIONS[d.deathSpawn]) return 0;
    return Math.max(1, Math.min(5, Math.round(d.deathSpawnCount || 1)));
  },

  // v103: splitSpots for the newcomers, who may walk where the dead one flew.
  deathSpawnSpots(scene, m, n) {
    const d = EL.MINIONS[m.def.deathSpawn];
    return this.splitSpots(scene, { x: m.x, y: m.y, flying: !!d.flying, element: d.element || 'water', def: d }, n);
  },

  // v103: a raider or raid minion died: full-strength minions of its deathSpawn kind join scene.state.minions at once.
  // A raider's get its wave's hpScale, a raid minion's the usual Crafter multipliers (and the Malt boost it still had).
  deathSpawn(scene, m) {
    const n = this.deathSpawnCount(m);
    if (!n) return;
    for (const p of this.deathSpawnSpots(scene, m, n)) {
      const e = this.spawnAt(scene, m.def.deathSpawn, p.x, p.y, m.hpScale);
      if (!e) return;
      e.spawned = true;
      e.born = this._frame || 0;
      e.spawnX = m.spawnX; e.spawnY = m.spawnY;
      if (scene.isRaid) {
        EL.Summoner.raidScale(scene, e);
        if (m.maltBase != null) EL.Summoner.maltSummon(scene, e);
      }
    }
  },

  // v103 'allyAttackHeal' (Campfire): call once for every attack of a minion of the player's (home ally or raid minion),
  // hit or miss. Raiders, hypnotised ones included, never heal.
  attackHeal(scene, m) {
    if (!(m.ally || scene.isRaid) || m.dead || this.undying(m) || !(m.hp < m.maxHp) || !EL.Crafter) return;
    const share = EL.Crafter.value(scene, 'allyAttackHeal', 0);
    if (!(share > 0)) return;
    m.hp = Math.min(m.maxHp, m.hp + share * m.maxHp);
    const now = scene.time ? scene.time.now : Date.now();
    if (m.healPlusAt != null && now - m.healPlusAt < 900) return;
    m.healPlusAt = now;
    this.healPlus(scene, m);
  },

  // The small rising '+' over a healed minion.
  healPlus(scene, m) {
    if (!scene.add.text) return;
    const t = scene.add.text(m.x, m.y - m.size - 6, '+', { fontFamily: 'monospace', fontSize: '14px', color: '#6dff8a', stroke: '#063', strokeThickness: 3 }).setOrigin(0.5).setDepth(m.y + 3500);
    scene.tweens.add({ targets: t, y: t.y - 16, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  },

  // v103 'wildfire' (home and Portal base, during a wave): every `every` ms each burning raider may set each raider within
  // `radius` that is not burning on fire, with its own burnDps and the time it has left. The Crafter is only asked once per
  // pass. `wildN` marks who caught fire in this pass: they spread from the next one on.
  wildfire(scene, dt) {
    const s = scene.state;
    if (scene.isRaid || s.phase !== 'wave') { s.wildT = 0; return; }
    s.wildT = (s.wildT || 0) - dt;
    if (s.wildT > 0) return;
    const fx = EL.Crafter ? EL.Crafter.value(scene, 'wildfire', null) : null;
    if (!fx || !(fx.every > 0)) { s.wildT = 500; return; }
    s.wildT += fx.every;
    const list = s.minions, pass = s.wildN = (s.wildN || 0) + 1, q = fx.radius * fx.radius;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || a.thrall || !(a.burnT > 0) || a.wildN === pass) continue;
      for (let j = 0; j < list.length; j++) {
        const b = list[j];
        if (b.dead || b.thrall || b.burnT > 0 || this.newborn(b)) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (dx * dx + dy * dy > q || Math.random() >= fx.chance) continue;
        this.tileIgnite(b, a.burnDps, a.burnT);
        if (!(b.burnT > 0)) continue;
        b.wildN = pass;
        this.blip(scene, b, 'fx_wildfire');
      }
    }
  },

  // v104: the Crafter's burn effects on raiders, asked once per update: 'burnSlow' (Quench) and 'burnTimeMult' (Eternal
  // Flame). Never in a raid (the minions there are the player's); a missing or invalid value does nothing.
  craftBurn(scene) {
    const get = key => {
      const v = !scene.isRaid && EL.Crafter ? EL.Crafter.value(scene, key, 0) : 0;
      return Number.isFinite(v) && v > 0 ? v : 0;
    };
    this._burnSlow = Math.min(0.95, get('burnSlow'));
    this._burnMult = get('burnTimeMult') || 1;
    this._burnHurt = get('burnDamageMult') || 1;   // only the burning status, not a hot tile's own damage
  },

  // v104: the share of speed raider e loses to Quench now: only while burning, never hypnotised ones (thralls included).
  quench(e) { return e.burnT > 0 && !(e.hypnoT > 0) ? this._burnSlow || 0 : 0; },

  // v82: a trap is a terrain tile that hurts (trapDamage), makes bleed (trapBleed, Regolith) or stuns (v90 trapStun)
  // once per wave.
  isTrap(td) { return !!td && (td.trapDamage > 0 || td.trapBleed > 0 || td.trapStun > 0); },

  // v43: traps go off when an enemy comes near; spent until the next wave.
  trapTiles(scene) {
    const s = scene.state, v = s.layoutVersion || 0;
    if (s._trapTiles && s._trapV === v) return s._trapTiles;
    const out = [];
    for (const t of (s.tiles || [])) { const td = this.tileDef(t); if (this.isTrap(td)) out.push(t); }
    s._trapTiles = out; s._trapV = v;
    return out;
  },

  updateTraps(scene) {
    const s = scene.state;
    const list = this.trapTiles(scene);
    if (!s.trapUsed) s.trapUsed = {};
    for (const t of list) {
      const key = t.c + ',' + t.r, used = !!s.trapUsed[key];
      if (t.sprite && t._spentShown !== used) { t._spentShown = used; t.sprite.setAlpha(used ? 0.45 : 1); }
      if (scene.isRaid && t.sprite) t.sprite.setVisible(used);   // v82: the attacker doesn't see a trap before it goes off
      if (used || !this.up(t) || !s.minions.length) continue;
      const td = this.tileDef(t), rng = td.trapRange || 0;
      let hit = false;
      if (rng > 0) {
        for (const e of s.minions) if (!e.dead && !this.undying(e) && !(e.flying && td.trapFlyers === false) && Math.hypot(e.x - t.x, e.y - t.y) <= rng) { hit = true; break; }
      } else {
        // range 0: only a living minion whose centre is inside the trap's own cell (flyers passing over count)
        for (const e of s.minions) {
          if (e.dead || this.undying(e) || (e.flying && td.trapFlyers === false)) continue;
          const c = Math.floor((e.x - EL.GRID_X) / EL.TILE), r = Math.floor((e.y - EL.GRID_Y) / EL.TILE);
          if (c === t.c && r === t.r) { hit = true; break; }
        }
      }
      if (!hit) continue;
      s.trapUsed[key] = true;
      if (td.trapScatter > 0) { this.dropMeteor(scene, t, td); continue; }
      const rad = td.trapRadius || 96;
      for (const e of s.minions.slice()) {
        if (!e.dead && !this.undying(e) && !(e.flying && td.trapFlyers === false) && Math.hypot(e.x - t.x, e.y - t.y) <= rad) {
          if (td.trapBleed > 0) e.wound = Math.max(e.wound || 0, td.trapBleed);   // v82: bleeds until it dies
          if (td.trapDamage > 0) this.damage(scene, e, td.trapDamage);
          if (td.trapStun > 0) this.stun(scene, e, td.trapStun);
        }
      }
      this.trapLook(scene, t, td, rad);
    }
  },

  // v90: a Lightning trap is struck by a bolt, a stunning trap sends out a thunder ring; the others keep their puff.
  trapLook(scene, t, td, rad) {
    const has = k => !!(scene.textures && scene.textures.exists(k));
    if (t.type === 'solarflare' && EL.Combat && EL.Combat.shockAt) {   // v96: expanding flare ring
      EL.Combat.shockAt(scene, t.x, t.y, rad, (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS.solarflare) || 0xffb02e, 'solarflare');
      return;
    }
    const bolt = t.type === 'lightning' && !!(EL.Combat && EL.Combat.boltAt);
    const ring = td.trapStun > 0 && has('fx_thunder');
    if (bolt) EL.Combat.boltAt(scene, t.x, t.y, rad);
    if (ring) {
      const k = rad / 100;   // fx_thunder: natural radius 100
      const p = scene.add.image(t.x, t.y, 'fx_thunder').setDepth(t.y + 3000).setAlpha(0.95).setScale(k * 0.3);
      scene.tweens.add({ targets: p, alpha: 0, scale: k, duration: 500, onComplete: () => p.destroy() });
    }
    if (bolt || ring) return;
    const fxk = !(td.trapDamage > 0) && has('fx_dust') ? 'fx_dust' : td.trapFlyers === false && has('fx_hydrogen') ? 'fx_hydrogen' : 'fx_geyser';
    if (has(fxk)) {
      const p = scene.add.image(t.x, t.y, fxk).setDepth(t.y + 3000).setAlpha(0.9).setScale(0.5);
      scene.tweens.add({ targets: p, alpha: 0, scale: Math.max(1, rad / 40), duration: 600, onComplete: () => p.destroy() });
    }
  },

  // v77 Meteorite: the blast lands EL.METEOR.delay ms later on a random cell up to trapScatter cells from the trap
  // (its own included). The wait is counted in game time (updateMeteors); the spot is marked meanwhile.
  dropMeteor(scene, t, td) {
    const s = scene.state, n = Math.floor(td.trapScatter), me = EL.Structures.tileAt(t.x, t.y), cells = [];
    for (let r = me.r - n; r <= me.r + n; r++) for (let c = me.c - n; c <= me.c + n; c++) if (EL.Structures.inGrid(c, r)) cells.push({ c, r });
    const cell = cells[Math.floor(Math.random() * cells.length)] || me;
    const x = EL.GRID_X + (cell.c + 0.5) * EL.TILE, y = EL.GRID_Y + (cell.r + 0.5) * EL.TILE;
    let mark = null;
    if (scene.textures && scene.textures.exists('fx_meteormark')) mark = scene.add.image(x, y, 'fx_meteormark').setDepth(y - 2).setScale((td.trapRadius || 96) / 100);   // natural radius 100
    else if (scene.add.graphics) {
      mark = scene.add.graphics().setDepth(y - 2);
      mark.lineStyle(3, 0xff5a3a, 0.9); mark.strokeCircle(x, y, EL.TILE * 0.45);
      mark.lineBetween(x - 6, y, x + 6, y); mark.lineBetween(x, y - 6, x, y + 6);
    }
    (s.meteors || (s.meteors = [])).push({ x, y, t: (EL.METEOR && EL.METEOR.delay) || 500,
      damage: td.trapDamage, stun: td.trapStun || 0, radius: td.trapRadius || 96, flyers: td.trapFlyers !== false, mark });
  },

  updateMeteors(scene, dt) {
    const s = scene.state, list = s.meteors;
    if (!list || !list.length) return;
    if (scene.isRaid ? (s.raid && s.raid.over) : (s.over || s.phase === 'build')) { this.clearMeteors(scene); return; }
    for (const m of list.slice()) {
      m.t -= dt;
      if (m.t > 0) continue;
      list.splice(list.indexOf(m), 1);
      if (m.mark) m.mark.destroy();
      for (const e of s.minions.slice()) {
        if (e.dead || (e.flying && !m.flyers) || Math.hypot(e.x - m.x, e.y - m.y) > m.radius) continue;
        if (m.damage > 0) this.damage(scene, e, m.damage);
        if (m.stun > 0) this.stun(scene, e, m.stun);
      }
      const fxk = scene.textures && ['fx_meteor', 'fx_geyser'].find(k => scene.textures.exists(k));
      if (fxk) {
        const k = fxk === 'fx_meteor' ? m.radius / 100 : Math.max(1, m.radius / 40);   // fx_meteor: natural radius 100
        const p = scene.add.image(m.x, m.y, fxk).setDepth(m.y + 3000).setAlpha(0.95).setScale(k * 0.5);
        scene.tweens.add({ targets: p, alpha: 0, scale: k, duration: 600, onComplete: () => p.destroy() });
      } else if (EL.Combat && EL.Combat.burst) EL.Combat.burst(scene, m.x, m.y, 0xff7a2a, 14);
    }
  },

  // Meteors still in the air never land.
  clearMeteors(scene) {
    const s = scene.state;
    for (const m of s.meteors || []) if (m.mark) m.mark.destroy();
    s.meteors = [];
  },

  // v43: new wave or raid: every trap is armed again.
  resetTraps(scene) {
    const s = scene.state;
    this.clearMeteors(scene);
    s.trapUsed = {};
    for (const t of (s._trapTiles || [])) if (t.sprite && t._spentShown) { t._spentShown = false; t.sprite.setAlpha(1); }
  },

  // v99 `spreadDps` (Flame): the terrain tiles that have it, one entry each with its burning cell (not saved).
  spreadList(scene) {
    const s = scene.state, v = s.layoutVersion || 0;
    if (s._spread && s._spreadV === v) return s._spread;
    const old = new Map((s._spread || []).map(p => [p.tile, p])), out = [];
    for (const t of (s.tiles || [])) {
      const td = this.tileDef(t);
      if (!td || !(td.spreadDps > 0) || !this.up(t)) continue;
      out.push(old.get(t) || { tile: t, cell: null, t: 0, img: null, phase: Math.random() * 6 });
      old.delete(t);
    }
    for (const p of old.values()) this.douse(p);
    s._spread = out; s._spreadV = v;
    return out;
  },

  douse(p) {
    if (p.img) { p.img.destroy(); p.img = null; }
    p.cell = null;
  },

  // v99: move the burning cells on (game time; at once off a structure or when the tile moved), draw them, and map
  // cell -> tile numbers in s.burnCells for the minion loop.
  updateSpread(scene, dt) {
    const s = scene.state, list = this.spreadList(scene);
    if (s.burnCells) s.burnCells.clear();
    if (!list.length) return;
    const map = s.burnCells || (s.burnCells = new Map());
    s.spreadClock = (s.spreadClock || 0) + dt;
    const k = EL.TILE / 48;   // fx_flamelick is 48x48
    for (const p of list) {
      const t = p.tile, td = this.tileDef(t);
      if (!this.up(t) || !EL.Elements || EL.Elements.terrainAt(scene, t.c, t.r) !== t || !td) { this.douse(p); continue; }
      p.t -= dt;
      if (!p.cell || p.t <= 0 || p.oc !== t.c || p.or !== t.r || this.up(EL.Structures.at(scene, p.cell.c, p.cell.r))) this.spreadMove(scene, p, td);
      if (!p.cell) { if (p.img) p.img.setVisible(false); continue; }
      const key = p.cell.r * EL.COLS + p.cell.c;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(td);
      if (!p.img) {
        if (!scene.textures || !scene.textures.exists('fx_flamelick')) continue;
        p.img = scene.add.image(0, 0, 'fx_flamelick').setDepth(-4);
      }
      const a = s.spreadClock / 90 + p.phase;
      p.img.setVisible(true).setPosition(EL.GRID_X + (p.cell.c + 0.5) * EL.TILE, EL.GRID_Y + (p.cell.r + 0.5) * EL.TILE)
        .setAlpha(0.82 + 0.18 * Math.sin(a)).setScale(k * (1 + 0.06 * Math.sin(a * 0.63)), k * (1 + 0.1 * Math.sin(a * 1.37)));
      p.img.setFlipX(Math.sin(a * 0.41) < 0);
    }
  },

  // v99: a random free neighbour (of 8) of p's tile, not the one burning now if there is another.
  spreadMove(scene, p, td) {
    const t = p.tile, free = [];
    for (let r = t.r - 1; r <= t.r + 1; r++) {
      for (let c = t.c - 1; c <= t.c + 1; c++) {
        if ((c !== t.c || r !== t.r) && EL.Structures.inGrid(c, r) && !this.up(EL.Structures.at(scene, c, r))) free.push({ c, r });
      }
    }
    const was = p.cell;
    const other = was ? free.filter(f => f.c !== was.c || f.r !== was.r) : free;
    const pick = other.length ? other : free;
    p.cell = pick.length ? pick[Math.floor(Math.random() * pick.length)] : null;
    p.oc = t.c; p.or = t.r;
    p.t = td.spreadEvery > 0 ? td.spreadEvery : 3000;
  },

  update(scene, dt) {
    const s = scene.state;
    if (s.burstCd) for (const k in s.burstCd) if ((s.burstCd[k] -= dt) <= 0) delete s.burstCd[k];
    this._frame = (this._frame || 0) + 1;
    this.updateMeteors(scene, dt);
    this.updateTraps(scene);
    this.updateSpread(scene, dt);
    this.wildfire(scene, dt);   // v103
    this.craftBurn(scene);      // v104
    this._budget = (EL.PATHING && EL.PATHING.maxSearchesPerFrame) || 4;
    for (const e of s.minions) {
      if (e.dead) continue;
      if (e.safeT > 0) e.safeT -= dt;   // v67: Elixir
      if (e.lazT > 0 && this.lazTick(scene, e, dt)) continue;   // v94: Lazarus Pit
      if (e.keptT > 0) e.keptT -= dt;   // v83: a boss freed by a Symbiont Spring
      if (e.grabbedBy) {                // v71: the tower let go (destroyed, wrecked, sold, moved, changed)
        const b = e.grabbedBy;
        if (!this.up(b) || !(b.form && b.form.devour > 0) || b.x !== e.grabX || b.y !== e.grabY) this.release(e);
      }

      // status effects
      if ((e.burnT > 0 || e.poisonT > 0) && this.proof(scene, e)) { e.burnT = 0; e.poisonT = 0; e.poisonDps = 0; e.poisonMiss = 0; }
      if (e.burnT > 0) {
        // v104 Eternal Flame: the burn runs down slower; its last frame pays only for what was left
        const k = e.hypnoT > 0 ? 1 : this._burnMult || 1;
        const paid = k === 1 ? dt : Math.min(dt, e.burnT * k);
        e.burnT -= dt / k;
        this.damage(scene, e, e.burnDps * (e.hypnoT > 0 ? 1 : this._burnHurt || 1) * paid / 1000 * EL.matchup('fire', e.element), true);
        if (e.dead) continue;
      }
      if (e.bleedT > 0) {
        e.bleedT -= dt;
        this.damage(scene, e, (e.bleedDps || 0) * (e.bleedStacks || 0) * (e.bleedMul || 1) * dt / 1000, true);
        if (e.dead) continue;
        if (e.bleedT <= 0) { e.bleedStacks = 0; e.bleedDps = 0; }
      }
      if (e.wound > 0) {   // v82: Regolith, no time limit
        this.damage(scene, e, e.wound * dt / 1000, true);
        if (e.dead) continue;
      }
      if (e.poisonT > 0) {
        e.poisonT -= dt;
        this.damage(scene, e, (e.poisonDps || 0) * dt / 1000, true);
        if (e.dead) continue;
        if (e.poisonT <= 0) { e.poisonT = 0; e.poisonDps = 0; e.poisonMiss = 0; }
      }
      if (e.missTxtT > 0) e.missTxtT -= dt;
      if (e.stickT > 0) {   // v70: held, then immune for a while
        e.stickT -= dt;
        if (e.stickT <= 0) { e.stickT = 0; e.immuneStickT = (EL.STICK || { immune: 3000 }).immune; }
      } else if (e.immuneStickT > 0) e.immuneStickT -= dt;
      if (e.stunT > 0) {   // v87: stunned, then immune for a while
        e.stunT -= dt;
        if (e.stunT <= 0) { e.stunT = 0; e.immuneStunT = (EL.STUN || { immune: 3000 }).immune; }
      } else if (e.immuneStunT > 0) e.immuneStunT -= dt;
      let mul = 1;
      const steady = this.steady(scene, e);   // v78: no slow from an earlier hit or from tiles
      if (steady) e.slowT = e.craftSlowT = 0;
      if (e.slowT > 0) { e.slowT -= dt; mul = 1 - e.slowAmt; } else e.slowAmt = 0;
      if (e.craftSlowT > 0) { e.craftSlowT -= dt; mul = Math.min(mul, 1 - Math.min(e.craftSlowAmt, 0.95)); }   // v94: strongest wins
      if (!steady) mul = Math.min(mul, 1 - this.quench(e));   // v104

      // element tiles under the minion
      let onFire = false;
      const bc = EL.BLIND || { turn: 500, immune: 3000, bossMult: 0.4 };
      if (e.immuneT > 0) e.immuneT -= dt;
      let dead = false;
      let onBleed = false;
      let pull = 0, pullX = 0, pullY = 0, pullD = Infinity;   // v90: the nearest pulling tile
      const tcell = scene.state.terrain && EL.Elements && EL.Elements.terrainAt ? EL.Structures.tileAt(e.x, e.y) : null;
      if (tcell) {
        const M = this.maxArea();
        let areaBest = 0, poisonBest = null;
        let burnBest = 0, burnMs = 0;   // v102: the strongest burning tile reaching it
        for (let r = tcell.r - M; r <= tcell.r + M && !dead; r++) {
          for (let c = tcell.c - M; c <= tcell.c + M; c++) {
            if (!EL.Structures.inGrid(c, r)) continue;
            const ter = EL.Elements.terrainAt(scene, c, r);
            if (!this.up(ter)) continue;
            const td = this.tileDef(ter);
            if (!td) continue;
            const cheb = Math.max(Math.abs(c - tcell.c), Math.abs(r - tcell.r));
            if (cheb > (td.area || 0)) continue;
            if (this.undying(e)) {   // v94: tiles do nothing to it, but a river still carries it
              if (td.push > 0 && td.pushDir === 'flow') this.tilePush(scene, e, td, EL.GRID_X + (c + 0.5) * EL.TILE, EL.GRID_Y + (r + 0.5) * EL.TILE, dt, ter);
              continue;
            }
            if (td.pull > 0 && this.pullTiles(scene).indexOf(ter) >= 0) {
              const px = EL.GRID_X + (c + 0.5) * EL.TILE, py = EL.GRID_Y + (r + 0.5) * EL.TILE, d = Math.hypot(px - e.x, py - e.y);
              if (d < pullD) { pullD = d; pull = td.pull; pullX = px; pullY = py; }
            }
            const hasArea = td.areaDps > 0;
            if (!e.flying || td.poisonFlyers) {   // v44/v47: poison tiles (strongest source wins); flyers only with poisonFlyers
              if (cheb === 0 && td.poison > 0) { if (!poisonBest || td.poison > poisonBest.dps) poisonBest = { dps: td.poison, ms: td.poisonTime || 3000, miss: td.poisonMiss || 0 }; }
              else if (cheb > 0 && td.areaPoison > 0) { if (!poisonBest || td.areaPoison > poisonBest.dps) poisonBest = { dps: td.areaPoison, ms: td.poisonTime || 3000, miss: td.poisonMiss || 0 }; }
            }
            // v43: strongest area source; v83 areaDpsFlyers. Never on top of the same tile's own dps.
            if (hasArea && (!e.flying || td.areaDpsFlyers) && !(cheb === 0 && td.dps > 0 && (!e.flying || td.dpsFlyers))) areaBest = Math.max(areaBest, td.areaDps);
            // v102 `burn`: whoever this tile's areaDps or dps (below) hurts also catches fire
            let burns = hasArea && (!e.flying || td.areaDpsFlyers);
            const sl = (td.slow || 0) * this.mult(td.slowMult, e.element);
            if (sl > 0 && !steady && (!e.flying || td.slowFlyers)) mul = Math.min(mul, 1 - Math.min(sl, 0.95));   // stronger slow wins
            const dps = (hasArea && cheb > 0) ? 0 : (td.dps || 0) * this.mult(td.dpsMult, e.element);   // v43: with areaDps, dps is only for the tile itself
            if (dps > 0 && (!e.flying || td.dpsFlyers)) {
              this.damage(scene, e, dps * dt / 1000, true);
              burns = true;
              if (e.dead) { dead = true; break; }
              onFire = true;
            }
            if (burns && td.burn > 0 && td.burnTime > 0 && (td.burn > burnBest || (td.burn === burnBest && td.burnTime > burnMs))) { burnBest = td.burn; burnMs = td.burnTime; }
            if (td.bleed > 0 && !e.flying) {
              onBleed = true;
              const every = td.bleedEvery || 1000;
              if (e.tileBleedAcc == null) e.tileBleedAcc = every;   // first stack is immediate
              e.tileBleedAcc += dt;
              while (e.tileBleedAcc >= every) {
                e.tileBleedAcc -= every;
                const on = e.bleedT > 0;
                const cap = Math.max(on ? (e.bleedCap || 0) : 0, td.bleedStacks || 1);
                e.bleedCap = cap;
                e.bleedStacks = Math.min(cap, (on ? e.bleedStacks || 0 : 0) + 1);
                e.bleedDps = Math.max(on ? e.bleedDps || 0 : 0, td.bleed);
                e.bleedT = td.bleedTime || 3000;
                e.bleedMul = on ? (e.bleedMul || 1) : 1;
              }
            }
            if (td.push > 0) this.tilePush(scene, e, td, EL.GRID_X + (c + 0.5) * EL.TILE, EL.GRID_Y + (r + 0.5) * EL.TILE, dt, ter);
            // blindness: applied by terrain, then a short immunity
            if (td.blind > 0 && (!e.flying || td.blindFlyers)) {
              if (td.blindChance > 0 && td.blindChance < 1) {
                // chance roll once per entry of this tile
                if (!e.blindNow) e.blindNow = new Set();
                e.blindNow.add(ter);
                if (!(e.blindSeen && e.blindSeen.has(ter)) && Math.random() < td.blindChance) this.blind(scene, e, td.blind);
              } else this.blind(scene, e, td.blind);
            }
            // v70: stick tile (walkers): rolled once per step onto the tile (stickChance 0 = always)
            if (td.stick > 0 && !e.flying) {
              if (!e.stickNow) e.stickNow = new Set();
              e.stickNow.add(ter);
              if (!(e.stickSeen && e.stickSeen.has(ter)) && (!(td.stickChance > 0) || Math.random() < td.stickChance)) this.stick(scene, e, td.stick);
            }
            // v87: stun tile (walkers): rolled once per step onto the tile, as stick (stunChance 0 = always)
            if (td.stun > 0 && !e.flying) {
              if (!e.stunNow) e.stunNow = new Set();
              e.stunNow.add(ter);
              if (!(e.stunSeen && e.stunSeen.has(ter)) && (!(td.stunChance > 0) || Math.random() < td.stunChance)) this.stun(scene, e, td.stun);
            }
            // v49: hypnosis tile (v71: flyers too with hypnoFlyers; hypnotize() respects immunity)
            if (td.hypno > 0 && (!e.flying || td.hypnoFlyers)) this.hypnotize(scene, e, td.hypno, td.hypnoPause);
            // v83: hypnosis that keeps (walkers on the tile itself, one living thrall per tile)
            if (td.hypnoKeep && cheb === 0) this.enthrall(scene, e, ter);
            // confusion: once per tile instance, walkers only
            if (td.confuseTime > 0 && !e.flying) {
              if (!e.confTiles) e.confTiles = new Set();
              if (!e.confTiles.has(ter)) { e.confTiles.add(ter); this.confuse(scene, e, td.confuseTime); }
            }
          }
        }
        // v99: a Flame's burning cell is one more area source (strongest wins)
        const lit = s.burnCells && s.burnCells.get(tcell.r * EL.COLS + tcell.c);
        if (lit && !this.undying(e)) {
          for (const td of lit) if (!e.flying || td.dpsFlyers) areaBest = Math.max(areaBest, td.spreadDps * this.mult(td.dpsMult, e.element));
        }
        if (poisonBest && !dead && !e.dead) this.poison(scene, e, poisonBest.dps, poisonBest.ms, poisonBest.miss);
        if (areaBest > 0 && !dead) {
          this.damage(scene, e, areaBest * dt / 1000, true);
          if (e.dead) dead = true; else onFire = true;
        }
        if (burnBest > 0 && !dead && !e.dead) this.tileIgnite(e, burnBest, burnMs);
      }
      // dust burst: a walker stepping onto a burst tile (off cooldown) hits every walker nearby
      let burstKey = null;
      if (tcell && !e.flying && !dead && !e.dead && !this.undying(e) && EL.Elements && EL.Elements.terrainAt) {
        const ter = EL.Elements.terrainAt(scene, tcell.c, tcell.r);
        const td = ter && this.up(ter) ? this.tileDef(ter) : null;
        if (td && td.burst > 0) {
          burstKey = tcell.c + ',' + tcell.r;
          if (e.burstOn !== burstKey) {
            if (!s.burstCd) s.burstCd = {};
            if (!(s.burstCd[burstKey] > 0)) {
              s.burstCd[burstKey] = td.burstCooldown || 1000;
              this.dustBurst(scene, td, tcell);
              if (e.dead) continue;
            }
          }
        }
      }
      e.burstOn = burstKey;
      // filter tiles: applied when a walker enters the tile
      let filtKey = null;
      if (tcell && !e.flying && !e.dead && EL.Elements && EL.Elements.terrainAt) {
        const ter = EL.Elements.terrainAt(scene, tcell.c, tcell.r);
        const td = ter && this.up(ter) ? this.tileDef(ter) : null;
        if (td && td.filter > 0) {
          filtKey = tcell.c + ',' + tcell.r;
          if (e.filterOn !== filtKey) this.filter(scene, e, td.filter, td.filterTime || 3000);
        }
      }
      e.filterOn = filtKey;
      if (e.filterT > 0) { e.filterT -= dt; if (e.filterT <= 0) { e.filterT = 0; e.filterAmt = 0; } }
      if (dead || e.dead) continue;
      if (e.grabbedBy) {   // v71: held by a Carnivorous Plant tower: it only takes damage
        this.drawMinion(scene, e, dt, onFire);
        continue;
      }
      // v90: Magnetism, on top of its own walking; no status or slow changes it
      if (pull > 0 && !e.thrall) this.magnet(scene, e, pullX, pullY, pull, dt);
      e.blindSeen = e.blindNow || null; e.blindNow = null;
      e.stickSeen = e.stickNow || null; e.stickNow = null;
      e.stunSeen = e.stunNow || null; e.stunNow = null;
      // held: no steps of its own in any state; the path's stuck check starts over so the pause doesn't count
      if (e.stickT > 0) { mul = 0; e.lx = null; e.chkT = null; }
      if (!onBleed) e.tileBleedAcc = null;
      // v87: stunned = nothing of its own (the hypnosis and confusion clocks keep running); not "stuck" either
      const stunned = e.stunT > 0;
      if (stunned) { e.lx = null; e.chkT = null; }

      const shoved = this.stepKnock(scene, e, dt);
      if (e.immuneHypT > 0) e.immuneHypT -= dt;
      if (e.hypnoPauseT > 0) e.hypnoPauseT -= dt;
      let hyp = e.hypnoT > 0 && !shoved;   // v49: hypnosis overrides blind / confused wandering and fleeing
      if (hyp) {
        e.hypnoT -= dt;
        if (e.hypnoT <= 0) {
          e.hypnoT = 0; hyp = false; e.hypnoVic = null; e.target = null; e.path = null; e.brk = null;
          e.immuneHypT = (EL.HYPNO || { immune: 3000 }).immune;
          if (e.thrall) { e.thrall = null; e.keptT = e.immuneHypT; }   // v83: a boss is free again
        }
      }
      let blind = false;
      if (e.blindT > 0 && !hyp) {
        if (!shoved) {
          e.blindT -= dt;
          if (e.blindT <= 0) { e.blindT = 0; e.target = null; e.immuneT = bc.immune; }
          else { blind = true; this.blindWalk(scene, e, dt, mul, bc); }
        }
      }
      this.blindIcon(scene, e);
      // priority: shove > blind > confused > flee-with-loot > normal
      const cn = EL.CONFUSE || { immune: 2000, bossMult: 0.4 };
      if (e.immuneConfT > 0) e.immuneConfT -= dt;
      let confused = false;
      if (e.confuseT > 0 && !shoved && !blind && !hyp) {
        e.confuseT -= dt;
        if (e.confuseT <= 0) { e.confuseT = 0; e.target = null; e.path = null; e.confSpot = null; e.immuneConfT = cn.immune; }
        else { confused = true; if (!stunned) { e.brk = null; this.confusedWalk(scene, e, dt, mul); } }
      }
      const fleeing = e.carry > 0 && !confused && !hyp;
      if (fleeing && !shoved && !blind && !stunned) {
        if (this.flee(scene, e, dt, mul)) continue;   // escaped
      }
      if (shoved || blind) { e.path = null; e.brk = null; }
      if (e.prey && (shoved || blind || confused || fleeing || hyp)) this.dropPrey(e);
      if (hyp && !stunned) this.hypnoAct(scene, e, dt, mul);
      if (!shoved && !blind && !confused && !fleeing && !hyp && !stunned) {
        if (this.fighter(e.def)) this.hunt(scene, e, dt);
        else if (!e.target || !this.up(e.target) || this.floatsOver(e, e.target)) e.target = this.findTarget(scene, e);
        else if (!(e.carry > 0) && !this.lures(e, this.tileDef(e.target))) {
          e.lureT = (e.lureT || 0) - dt;   // a lure placed later still catches them (v96: flyers too)
          if (e.lureT <= 0) { e.lureT = 500; const l = this.findLure(scene, e); if (l) { e.target = l; e.brk = null; e.path = null; } }
        }
      }
      if (e.brk && (!this.up(e.brk) || this.floatsOver(e, e.brk))) e.brk = null;
      const t = (shoved || blind || confused || fleeing || hyp || stunned) ? null : (e.brk || e.target);
      const al = (!shoved && !blind && !confused && !fleeing && !hyp && !stunned && !scene.isRaid) ? this.touchingAlly(scene, e) : null;
      if (al) {
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = e.def.rate;
          if (!this.attackMissed(scene, e) && !EL.Summoner.dodged(scene, al)) { EL.Summoner.damageAlly(scene, al, this.arcShare(scene, e, al, e.def.damage)); this.venom(scene, e, al); }
          this.punch(scene, e);
        }
        if (Math.abs(al.x - e.x) > 2) e.sprite.setFlipX(al.x < e.x);
      } else if (t) {
        const half = t.size * EL.TILE / 2;
        const dx = t.x - e.x, dy = t.y - e.y, dist = Math.hypot(dx, dy);
        // distance to the building's square footprint (not its centre), so big buildings
        // can be reached from a corner too
        const edge = Math.hypot(Math.max(Math.abs(dx) - half, 0), Math.max(Math.abs(dy) - half, 0));
        const reach = t.size > 1 ? e.size * 0.7 + 4 : half + e.size * 0.7;
        const spot = t === e.preySpot;   // v84: only walked to, never attacked
        if (!spot && (t.size > 1 ? edge <= reach : dist <= reach)) {
          if (t.kind === 'block') {
            const bd = this.tileDef(t);
            if (bd) {
              this.damage(scene, e, this.blockDps(bd, e) * dt / 1000, true); if (e.dead) continue;
              this.tilePush(scene, e, bd, t.x, t.y, dt);
            }
          }
          e.cd -= dt;
          if (e.cd <= 0) {
            e.cd = this.attackGap(scene, e);
            if (e.def.steal > 0 && !scene.isRaid && (t.kind === 'cistern' || (t.kind === 'core' && !s.structures.some(b => this.up(b) && b.kind === 'cistern' && !this.floatsOver(e, b)))) && !(e.carry > 0)) {
              const take = Math.floor(Math.min(e.def.steal, s.matter));
              if (take > 0) { e.carry = take; s.matter -= take; e.target = null; }
            }
            if (e.def.steal > 0 && scene.isRaid && !(e.carry > 0) && (t.kind === 'cistern' || (t.kind === 'core' && !s.structures.some(b => this.up(b) && b.kind === 'cistern' && !this.floatsOver(e, b))))) {
              if (t.stock === undefined) {
                const S = EL.SUMMON || {};
                const cs = S.raidCisternStock || [80, 160];
                t.stock = (t.kind === 'cistern' ? (cs[Math.min(cs.length, Math.max(1, t.level || 1)) - 1] || 0) : (S.raidCoreStock !== undefined ? S.raidCoreStock : 60));
              }
              const take = Math.floor(Math.min(e.def.steal, t.stock));
              if (take > 0) { t.stock -= take; e.carry = take; e.target = null; }
            }
            const missed = this.attackMissed(scene, e, true);   // v44: a miss only skips the hit
            if (!missed) {
              let dmg = this.arcShare(scene, e, t, e.def.damage * (e.dmgMul || 1));   // v64: Malt (raid minions)
              if (t.kind === 'block') {
                const bt = this.tileDef(t);
                dmg *= this.mult(bt && bt.resist, e.element);
              }
              EL.Structures.damage(scene, t, dmg); this.scald(scene, e, t); if (!this.glare(scene, e, t)) this.shiver(scene, e, t);
            }
            if (!missed && t.kind === 'block') {
              const bt = this.tileDef(t);
              if (bt && bt.thorns > 0) {
                const hp = e.hp;
                this.damage(scene, e, bt.thorns);
                const lost = Math.min(bt.thorns, hp - e.hp);   // v62: a guard may take some or all of it
                if (lost > 0 && EL.Combat && EL.Combat.floatText) EL.Combat.floatText(scene, e.x, e.y - 14, '-' + Math.round(lost), '#9be07a');
                if (e.dead) continue;
              }
            }
            if (!missed && t.kind === 'block') this.barrierHeal(scene, e);   // v91
            this.attackHeal(scene, e);   // v103: raid minions only here
            this.punch(scene, e);
          }
        } else {
          let step = e.speed * mul * dt / 1000;
          if (spot) step = Math.min(step, dist);
          // aim at the next path cell centre (ground minions), else straight at the target
          let ax = dx, ay = dy, adist = dist;
          if (!e.flying && !e.brk && !this.phases(e)) {
            const wp = this.nextWaypoint(scene, e, dt);
            if (wp) { ax = wp.x - e.x; ay = wp.y - e.y; adist = Math.hypot(ax, ay) || 1; }
          }
          const fs = this.flowStep(e, ax, ay, adist, step);
          const nx = e.x + fs.x, ny = e.y + fs.y;
          let blocked = false;
          {
            const tile = EL.Structures.tileAt(nx, ny);
            const b = EL.Structures.at(scene, tile.c, tile.r);
            const bd = b && b.kind === 'block' ? this.tileDef(b) : null;
            const passes = !!(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element));   // walks through
            // smash through whatever is in the way; flyers only stop for blocks that block flyers (Tree)
            if (this.up(b) && b !== t && !passes && !this.ignores(scene, e, b) && (!e.flying || (bd && bd.blocksFlyers))) { e.brk = b; blocked = true; }
            if (blocked && bd) {
              this.damage(scene, e, this.blockDps(bd, e) * dt / 1000, true); if (e.dead) continue;
              this.tilePush(scene, e, bd, b.x, b.y, dt);
            }
          }
          e.hx = ax / adist; e.hy = ay / adist;
          if (!blocked) { e.x = nx; e.y = ny; }
          if (Math.abs(ax) > 2) e.sprite.setFlipX(ax < 0);
        }
      }

      if (!stunned) this.trailUpdate(scene, e, dt);
      if (e.dead) continue;

      this.drawMinion(scene, e, dt, onFire);
    }
    s.minions = s.minions.filter(e => !e.dead);
  },

  // Sprite, shadow, status icons and tint. A held minion stops bobbing.
  drawMinion(scene, e, dt, onFire) {
    if (!e.grabbedBy && !(e.stunT > 0)) e.bob += dt / 160;
    const lift = e.flying ? 18 + Math.sin(e.bob) * 3 : Math.abs(Math.sin(e.bob)) * 2;
    e.sprite.setPosition(e.x, e.y - lift).setDepth(e.y + (e.flying ? 2000 : 0));
    e.shadow.setPosition(e.x, e.y + e.size * 0.6).setDepth(e.y - 1);
    if (e.maltFx) e.maltFx.setPosition(e.x, e.y - lift - e.size - 6).setDepth(e.y + 3200);
    if (e.carry > 0 && !e.carryFx && scene.textures.exists('fx_carry')) e.carryFx = scene.add.image(e.x, e.y, 'fx_carry');
    this.blindIcon(scene, e);
    if (e.blindFx) e.blindFx.setPosition(e.x, e.y - lift - e.size - 10).setDepth(e.y + 3000);
    this.confuseIcon(scene, e, lift);
    this.hypnoIcon(scene, e, lift);
    this.stickIcon(scene, e);
    this.stunIcon(scene, e, lift);
    if (e.carryFx) e.carryFx.setPosition(e.x, e.y - lift - e.size - (e.blindFx ? 24 : 8)).setDepth(e.y + 3000);
    if (e.flashT > 0) { e.flashT -= dt; e.sprite.setTint(0xffffff); }
    else if (e.safeT > 0) e.sprite.setTint(0xffe04a);   // v67: Elixir
    else if (e.lazT > 0) e.sprite.setTint(0xb28cff);   // v94: Lazarus Pit
    else if (e.blindGrey) e.sprite.setTint(0x999999);
    else if (e.hypnoT > 0) e.sprite.setTint(0xb070ff);
    else if (e.confuseTint) e.sprite.setTint(0xd9a0ff);
    else if (e.slowT > 0 || e.craftSlowT > 0) e.sprite.setTint(0x8fd0ff);
    else if (e.bleedT > 0 || e.wound > 0) e.sprite.setTint(0xc0392b);
    else if (e.burnT > 0 || onFire) e.sprite.setTint(0xffb27a);
    else if (e.filterT > 0) e.sprite.setTint(0xbff4ff);
    else if (e.poisonT > 0) e.sprite.setTint(0x9be86a);
    else if (e.dmgMul) e.sprite.setTint(0xffd070);   // v64: Malt boost
    else e.sprite.clearTint();
  },

  damage(scene, e, amount, quiet) {
    if (e.dead || e.safeT > 0 || this.undying(e) || this.newborn(e)) return;   // safeT: saved by the Elixir a moment ago
    if (e.filterT > 0) amount *= 1 + (e.filterAmt || 0);
    const left = this.guarded(scene, scene.state.minions, e, amount, quiet);
    if (left !== amount && !(left > 0)) return;   // a guard took it all
    e.hp -= left;
    if (!quiet) e.flashT = 70;
    // in a raid scene.state.minions are the player's own
    if (e.hp <= 0 && !(scene.isRaid && !e.grabbedBy && this.lastStand(scene, e))) this.kill(scene, e);   // v71: held = it dies
  },

  // v62: the nearest living guard (def.guard) of `list` whose guardRadius reaches the victim takes that share of the damage,
  // up to its HP left. Moved damage is final: no filter, no second guard. Guards and hypnotised minions are never guarded,
  // hypnotised ones never guard. Returns what is left for the victim. Runs per hit: no allocations.
  guarded(scene, list, victim, amount, quiet) {
    if (!list || !(amount > 0) || victim.hypnoT > 0 || (victim.def && victim.def.guard > 0)) return amount;
    let g = null, best = Infinity;
    for (let i = 0; i < list.length; i++) {
      const m = list[i], d = m.def;
      if (!d || !(d.guard > 0) || m.dead || m.grabbedBy || m.hypnoT > 0 || m.safeT > 0 || m.lazT > 0 || m === victim) continue;
      const dx = m.x - victim.x, dy = m.y - victim.y, q = dx * dx + dy * dy, r = d.guardRadius || 0;
      if (r > 0 && q <= r * r && q < best) { best = q; g = m; }
    }
    if (!g) return amount;
    const moved = Math.min(amount * Math.min(1, g.def.guard), g.hp);
    if (!(moved > 0)) return amount;
    g.hp -= moved;
    if (!quiet) g.flashT = 70;
    this.guardPulse(scene, g);
    if (g.hp <= 0 && !((g.ally || scene.isRaid) && this.lastStand(scene, g))) {
      if (g.ally) EL.Summoner.killAlly(scene, g); else this.kill(scene, g);
    }
    return amount - moved;
  },

  // v62: small fx_guard pulse on an absorbing guard, at most once per 300 ms per guard.
  guardPulse(scene, g) {
    const now = scene.time ? scene.time.now : Date.now();
    if (g.guardFxAt != null && now - g.guardFxAt < 300) return;
    if (!scene.textures || !scene.textures.exists('fx_guard')) return;
    g.guardFxAt = now;
    const p = scene.add.image(g.x, g.y - (g.flying ? 18 : 0), 'fx_guard').setDepth(g.y + 3000).setAlpha(0.9).setScale(0.6);
    scene.tweens.add({ targets: p, alpha: 0, scale: 1.3, duration: 300, onComplete: () => p.destroy() });
  },

  // Run for the nearest map edge carrying stolen Matter. Returns true when it escaped (removed).
  flee(scene, e, dt, mul) {
    const x0 = EL.GRID_X, x1 = EL.GRID_X + EL.COLS * EL.TILE;
    const y0 = EL.GRID_Y, y1 = EL.GRID_Y + EL.ROWS * EL.TILE;
    const R = this.ring(scene);   // escape when past the spawn ring
    const ds = [e.x - R.x0, R.x1 - e.x, e.y - R.y0, R.y1 - e.y];
    const m = Math.min(...ds), i = ds.indexOf(m);
    if (m <= 4) { this.escape(scene, e); return true; }
    const dir = [[-1, 0], [1, 0], [0, -1], [0, 1]][i];
    const step = e.speed * mul * dt / 1000;
    const blockedAt = (nx, ny) => {
      if (e.flying) return false;
      const tl = EL.Structures.tileAt(nx, ny);
      const cur = EL.Structures.tileAt(e.x, e.y);
      if (!tl || (cur && tl.c === cur.c && tl.r === cur.r)) return false;
      const b = EL.Structures.at(scene, tl.c, tl.r);
      if (!this.up(b) || this.ignores(scene, e, b)) return false;
      const bd = b.kind === 'block' ? this.tileDef(b) : null;
      return !(bd && Array.isArray(bd.passBy) && bd.passBy.includes(e.element));
    };
    const tries = [[dir[0], dir[1]], [dir[1], dir[0]], [-dir[1], -dir[0]]];
    if (e.fleeSide) tries.splice(1, 2, tries[2], tries[1]);
    for (let k = 0; k < tries.length; k++) {
      const [vx, vy] = tries[k];
      const nx = Math.min(x1, Math.max(x0, e.x + vx * step)), ny = Math.min(y1, Math.max(y0, e.y + vy * step));
      if (!blockedAt(nx, ny)) {
        e.x = nx; e.y = ny;
        if (k > 0) e.fleeSide = k === 2 ? 1 : 0;
        if (Math.abs(vx) > 0.1) e.sprite.setFlipX(vx < 0);
        break;
      }
    }
    return false;
  },

  // Reached the edge with stolen Matter: vanish silently (no reward, Matter lost).
  escape(scene, e) {
    if (e.dead) return;
    e.dead = true;
    if (scene.isRaid && scene.state.raid) {
      scene.state.raid.loot = (scene.state.raid.loot || 0) + e.carry;
      if (EL.Combat && EL.Combat.floatText) EL.Combat.floatText(scene, e.x, e.y - 12, '+' + e.carry + ' Matter', '#7fe08a');
    } else {
      scene.state.waveStolen = (scene.state.waveStolen || 0) + e.carry;
      if (EL.Combat && EL.Combat.floatText) EL.Combat.floatText(scene, e.x, e.y - 12, '-' + e.carry + ' Matter', '#ff8a8a');
    }
    e.carry = 0;
    this.cleanup(e);
  },

  cleanup(e) {
    if (e.sprite) e.sprite.destroy();
    if (e.shadow) e.shadow.destroy();
    if (e.blindFx) { e.blindFx.destroy(); e.blindFx = null; }
    if (e.confuseFx) { e.confuseFx.destroy(); e.confuseFx = null; }
    if (e.hypnoFx) { e.hypnoFx.destroy(); e.hypnoFx = null; }
    if (e.stickFx) { e.stickFx.destroy(); e.stickFx = null; }
    if (e.stunFx) { e.stunFx.destroy(); e.stunFx = null; }
    if (e.carryFx) { e.carryFx.destroy(); e.carryFx = null; }
    if (e.maltFx) { e.maltFx.destroy(); e.maltFx = null; }
  },

  kill(scene, e) {
    if (e.dead) return;
    const s = scene.state, d = e.def;
    e.dead = true;
    if (e.carry > 0 && scene.isRaid) e.carry = 0;   // raid loot is lost with the thief
    if (e.carry > 0) {
      let back;
      if (EL.Structures.gainMatter) back = EL.Structures.gainMatter(scene, e.carry);
      else {
        const cap = EL.Structures.matterCap ? EL.Structures.matterCap(scene) : Infinity;
        back = Math.max(0, Math.min(e.carry, cap - s.matter));
        s.matter += back;
      }
      if (back > 0) EL.Combat.floatText(scene, e.x, e.y - 40, '+' + back + ' Matter', '#7fd4ff');
      e.carry = 0;
    }
    if (!scene.isRaid && !e.small) {
      s.score += d.score;
      s.kills += 1;
    }
    EL.Combat.burst(scene, e.x, e.y - (e.flying ? 18 : 0), EL.ELEMENT_COLORS[e.element], d.boss ? 30 : 8);
    this.cleanup(e);
    this.split(scene, e);   // v77: only here (and killAlly): escaping, retreating or being removed never splits
    this.deathSpawn(scene, e);   // v103: the same two places
  }
};
