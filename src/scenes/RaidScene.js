// RaidScene.js — OWNER: lead (integrator)
// The player attacks another base with the Summoner. The enemy base is built from a layout
// (EL.BaseCode.build); the player's summoned minions live in state.minions, so the normal minion AI
// attacks the enemy structures while the enemy towers, Core bolt and tiles fight back.
// See docs/DESIGN.md "v11: Raids".
window.EL = window.EL || {};

EL.RaidScene = class extends Phaser.Scene {
  constructor() { super('Raid'); }

  init(data) {
    this.home = data.home;
    this.target = data.target;
  }

  create() {
    this.isRaid = true;
    this.left = false;          // the scene object is reused between raids
    this.paused = false;
    this.retreatAsk = 0;        // v37: retreat confirmation
    const grid = [], terrain = [];
    for (let r = 0; r < EL.ROWS; r++) { grid.push(new Array(EL.COLS).fill(null)); terrain.push(new Array(EL.COLS).fill(null)); }
    const home = this.home.state;
    const lodge = home.structures.find(b => b.kind === 'lodge' && !b.dead);
    const lv = lodge ? lodge.level : 1;
    // v17: Grass/Wheat tiles at home add Summoner energy to raids too.
    const tileBonus = EL.Summoner && EL.Summoner.tileEnergy ? (EL.Summoner.tileEnergy(home) || 0) : 0;
    // v22: up to 2 Lodges; EL.Summoner.raidEnergy adds the second one in full (v46) (and the tile bonus).
    const energy = EL.Summoner && EL.Summoner.raidEnergy ? EL.Summoner.raidEnergy(home)
      : EL.SUMMON.attackEnergy[Math.min(lv, EL.SUMMON.attackEnergy.length) - 1] + tileBonus;
    // v24: drop minions the home Core can no longer summon (e.g. the removed Dust Devil).
    if (EL.Summoner && EL.Summoner.cleanArmy) EL.Summoner.cleanArmy(this.home);
    const army = (home.army && home.army.length ? home.army : EL.SUMMON.defaultArmy).slice();
    const types = army.filter((t, i) => army.indexOf(t) === i);   // unique, in army order
    this.state = {
      power: 0, matter: 0, score: 0, wave: 0, kills: 0, cleared: 0, phase: 'wave',
      grid, terrain, structures: [], minions: [], projectiles: [], beams: [], rings: [], allies: [],
      spawnQueue: [], spawnTimer: 0, spawnInterval: 1000, hpScale: 1, wellTimer: 0, conduitTimer: 0,
      wavesDone: {}, waveId: null, army: army,
      pick: null, selected: null, cursor: { c: 0, r: Math.floor(EL.ROWS / 2) }, core: null, over: false,
      raid: { energy, maxEnergy: energy, army: types, pick: 0, target: this.target, over: false,
              lodgeLevel: lv,
              timeLeft: (EL.TIME_LIMITS && EL.TIME_LIMITS.raid) || 0, started: false, timeUp: false }   // v55
    };
    this.paused = false;

    this.cameras.main.setBackgroundColor('#140d20');
    EL.View.install(this);       // world camera (zoom/pan), HUD camera, ground (v12 big map)
    this.fx = this.add.graphics().setDepth(5000);
    this.bars = this.add.graphics().setDepth(6000);
    this.cursorG = this.add.graphics().setDepth(4000);

    EL.BaseCode.build(this, this.target.layout);
    this.state.core = this.state.structures.find(b => b.kind === 'core') || this.state.core;
    if (EL.Stars) EL.Stars.raidStart(this);   // v50: base size and stock for the stars

    // Deploy zone overlay: every cell the Summoner may deploy on (only the zone's box is scanned).
    const probe = this.pickType() || 'slime';
    const z = EL.Summoner.deployZone(this), o = z.outer;
    this.zone = [];
    for (let r = o.r0; r <= o.r1; r++) for (let c = o.c0; c <= o.c1; c++) {
      if (this.inZone(probe, c, r)) this.zone.push(this.add.image(EL.GRID_X + c * EL.TILE, EL.GRID_Y + r * EL.TILE, 'deploy_zone').setOrigin(0).setDepth(-5));
    }
    // Camera: centred on the enemy Core, zoomed so the whole zone fits between the HUD bars.
    const T = EL.TILE, zw = (o.c1 - o.c0 + 1) * T, zh = (o.r1 - o.r0 + 1) * T;
    this.zoomTo(Math.min(EL.W / zw, (EL.H - 150) / zh));
    this.centerOn(EL.GRID_X + (o.c0 + o.c1 + 1) / 2 * T, EL.GRID_Y + (o.r0 + o.r1 + 1) / 2 * T + 20 / this.cameras.main.zoom);
    this.state.cursor = { c: o.c0, r: Math.floor((o.r0 + o.r1) / 2) };

    EL.View.hud(this, () => EL.RaidHud.create(this));
    this.setupInput();
  }

  // A cell is in the zone when canDeploy would only object to the energy or the timer.
  inZone(type, c, r) {
    const res = EL.Summoner.canDeploy(this, type, c, r);
    return res === true || (typeof res === 'string' && /energy|wait|ready|cooldown/i.test(res));
  }

  setupInput() {
    const kb = this.input.keyboard;
    kb.addCapture('UP,DOWN,LEFT,RIGHT,ENTER');
    kb.on('keydown', ev => this.onKey(ev));
    this.events.once('shutdown', () => kb.removeAllListeners('keydown'));
    // Pointer: EL.View handles hover, drag-to-pan, wheel/pinch zoom, and calls this on a tap (no drag).
    this.onMapTap = t => {
      if (this.paused || this.state.raid.over) return;
      this.state.cursor = t;
      this.deployAtCursor();
    };
  }

  onKey(ev) {
    const s = this.state, k = ev.key.toLowerCase();
    if (s.raid.over) { if (k === 'enter' || k === ' ') this.leave(); return; }
    if (k === 'p') { this.togglePause(); return; }
    if (this.paused) return;
    if (k === 'r') { this.retreat(); return; }
    const idx = '123456789'.slice(0, s.raid.army.length).indexOf(k);
    if (idx >= 0 && k.length === 1) { this.pickArmy(s.raid.army[idx]); return; }
    const moves = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    if (moves[k]) {
      s.cursor = {
        c: Phaser.Math.Clamp(s.cursor.c + moves[k][0], 0, EL.COLS - 1),
        r: Phaser.Math.Clamp(s.cursor.r + moves[k][1], 0, EL.ROWS - 1)
      };
      EL.View.follow(this);
      return;
    }
    if (k === 'enter' || k === ' ') this.deployAtCursor();
  }

  // state.raid.pick is an index into state.raid.army (the raid HUD sets it the same way).
  pickType() { const r = this.state.raid; return r.army[r.pick] || null; }
  pickArmy(type) { const i = this.state.raid.army.indexOf(type); if (i >= 0) this.state.raid.pick = i; }

  deployAtCursor() {
    const s = this.state, { c, r } = s.cursor, type = this.pickType();
    if (!type) return;
    const ok = EL.Summoner.canDeploy(this, type, c, r);
    if (ok !== true) { this.say(ok); return; }
    const x = EL.GRID_X + (c + 0.5) * EL.TILE, y = EL.GRID_Y + (r + 0.5) * EL.TILE;
    const res = EL.Summoner.deploy(this, type, x, y);   // plays its own fx_summon ring
    if (typeof res === 'string') this.say(res);
  }

  // v46: stays readable for EL.messageTime(msg); a new message replaces the old one.
  say(msg) {
    const { c, r } = this.state.cursor;
    if (this.sayText && this.sayText.active) { this.tweens.killTweensOf(this.sayText); this.sayText.destroy(); }
    this.sayText = EL.Combat.floatText(this, EL.GRID_X + (c + 0.5) * EL.TILE, EL.GRID_Y + r * EL.TILE, msg, '#ff8a7a', EL.messageTime(msg));
  }

  togglePause() {
    this.paused = !this.paused;
    if (this.hud && this.hud.pause) this.hud.pause.setVisible(this.paused);
    if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
  }

  // Called by EL.Structures when the enemy Core falls. v50: the raid goes on (more stars to earn).
  onEnemyCoreDestroyed() { this.say('Core destroyed! ★'); }
  // Defensive: if any module still calls endGame in a raid, it changes nothing (the Core star is read from the Core).
  endGame() { }

  // v37: R / the Retreat button asks first; a second press while the message shows (v46) retreats.
  retreat() {
    if (this.state.raid.over) return;
    const now = this.time.now, ask = 'Press R (or Retreat) again to retreat';
    if (this.retreatAsk && now - this.retreatAsk < EL.messageTime(ask)) { this.retreatAsk = 0; this.finish(); return; }
    this.retreatAsk = now;
    this.say(ask);
  }

  // v50: the result is the stars earned (1+ = victory), whatever ended the raid (retreat, defeat or a cleared base).
  finish() {
    const raid = this.state.raid;
    if (raid.over) return;
    const st = EL.Stars ? EL.Stars.raidStars(this) : { stars: [!!(this.state.core && this.state.core.dead), false, false] };
    raid.stars = st.stars;
    if (EL.Ghosts) EL.Ghosts.clear(this);
    if (EL.Minions.clearMeteors) EL.Minions.clearMeteors(this);   // v77: no landing mark on the result screen
    raid.over = true; raid.won = st.stars.some(Boolean);
    this.state.over = true;
    EL.RaidHud.result(this, raid.won);
  }

  leave() {
    if (this.left) return;      // the result banner and the scene's own keys can both call this
    this.left = true;
    const won = !!this.state.raid.won;
    const loot = Math.max(0, Math.floor(this.state.raid.loot || 0));   // v49: Matter your thieves escaped with
    const home = this.home;
    this.scene.stop();
    home.endRaid({ won, target: this.target, loot, stars: (this.state.raid.stars || []).slice() });
  }

  update(time, delta) {
    const s = this.state;
    if (!s.raid.over && !this.paused) {
      const dt = Math.min(delta, 50);
      this.tickTime(dt);
      EL.Summoner.update(this, dt);
      EL.Minions.update(this, dt);
      EL.Towers.update(this, dt);
      EL.Combat.update(this, dt);
      if (EL.Ghosts) EL.Ghosts.update(this, dt);
      EL.Structures.update(this, dt);
      if (!s.raid.over && (s.raid.timeUp || this.isDefeated() || (EL.Stars && EL.Stars.raidCleared(this)))) this.finish();
      this.fx.clear();
      EL.Combat.drawFx(this, dt);
      this.drawBars();
      this.drawCursor();
    }
    EL.RaidHud.update(this);
  }

  // v55: the clock starts at the first summon; at 0 the raid ends with the stars earned so far.
  tickTime(dt) {
    const raid = this.state.raid, limit = (EL.TIME_LIMITS && EL.TIME_LIMITS.raid) || 0;
    if (!(limit > 0) || raid.over) return;
    if (!raid.started) {
      if (!this.state.minions.length && raid.energy >= raid.maxEnergy) return;
      raid.started = true;
    }
    raid.timeLeft = Math.max(0, raid.timeLeft - dt);
    if (raid.timeLeft <= 0) raid.timeUp = true;
  }

  // Defeat: nobody left fighting and not enough energy to summon anything.
  isDefeated() {
    const s = this.state;
    if (s.minions.some(m => !m.dead)) return false;
    const costs = s.raid.army.map(t => EL.Summoner.armyCost(t));
    return !costs.some(cst => cst <= s.raid.energy);
  }

  drawBars() {
    const g = this.bars, s = this.state;
    g.clear();
    const bar = (x, y, w, k, col) => {
      g.fillStyle(0x000000, 0.6); g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
      g.fillStyle(col, 1); g.fillRect(x - w / 2, y, w * Math.max(0, k), 4);
    };
    for (const b of s.structures) {
      const top = b.y - b.size * EL.TILE / 2;
      if (b.hp < b.maxHp) bar(b.x, top - 2, b.kind === 'core' ? 80 : 36, b.hp / b.maxHp, 0xff6a5a);
      if (b.maxShield > 0 && !b.dead) bar(b.x, top - 9, b.kind === 'core' ? 80 : 36, (b.shield || 0) / b.maxShield, 0x8fd8ff);   // v40 shields
    }
    for (const e of s.minions) {
      if (e.hp < e.maxHp) bar(e.x, e.y - e.size - (e.flying ? 30 : 12), 26, e.hp / e.maxHp, 0x5fe08a);
    }
  }

  drawCursor() {
    const s = this.state, g = this.cursorG, T = EL.TILE;
    g.clear();
    const { c, r } = s.cursor;
    const type = this.pickType();
    const ok = type && EL.Summoner.canDeploy(this, type, c, r) === true;
    g.lineStyle(2, ok ? 0xc08aff : 0xff6a5a, 0.9);
    g.strokeRect(EL.GRID_X + c * T + 1, EL.GRID_Y + r * T + 1, T - 2, T - 2);
  }
};
