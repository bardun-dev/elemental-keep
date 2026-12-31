// GameScene.js — OWNER: lead (integrator)
// Wires the modules together: state, input, the update loop and per-frame drawing
// of health bars, cursor and range rings. Game rules live in the modules, not here.
// Categories (see docs/DESIGN.md): Elements (EL.Elements), Structures (EL.Structures), Minions (EL.Minions).
window.EL = window.EL || {};

EL.GameScene = class extends Phaser.Scene {
  constructor(key) { super(key || 'Game'); }

  // v63: what differs in the secondary base (EL.PortalScene overrides these).
  coreType() { return 'core'; }
  structureOrder() { return EL.STRUCTURE_ORDER; }
  // What each pick key picks: the first five structures 1-5, the elements 6-0, then further structures and elements,
  // so the element keys never move.
  get picks() {
    const st = this.structureOrder().map(t => ({ cat: 'structure', type: t }));
    const el = this.elementOrder().map(t => ({ cat: 'element', type: t }));
    return st.slice(0, 5).concat(el.slice(0, 5), st.slice(5), el.slice(5));   // v64: Wheat in the Farm base comes last
  }
  // v91: from Core level 3 on, the Core's own element can be picked too (key G).
  elementOrder() { const el = this.state && EL.Elements.coreDirect(this); return el ? EL.ELEMENT_ORDER.concat([el]) : EL.ELEMENT_ORDER; }
  welcome() { return 'Build Mage Towers, infuse them with elements,\nthen call the wave with Space'; }

  create() {
    const grid = [], terrain = [];
    for (let r = 0; r < EL.ROWS; r++) { grid.push(new Array(EL.COLS).fill(null)); terrain.push(new Array(EL.COLS).fill(null)); }
    this.state = {
      power: EL.START_POWER, powerDebt: 0, matter: EL.START_MATTER,   // v16: powerDebt = Conduit grants taken back
      score: 0, wave: 0, kills: 0, cleared: 0, phase: 'build',
      grid, terrain, structures: [], minions: [], projectiles: [], beams: [], rings: [],
      spawnQueue: [], spawnTimer: 0, spawnInterval: 1000, hpScale: 1, wellTimer: 0, conduitTimer: 0,
      wavesDone: {}, waveId: (EL.WAVE_LIST && EL.WAVE_LIST[0] && EL.WAVE_LIST[0].id) || null,
      pick: null, selected: null, cursor: { c: 8, r: 5 }, core: null, over: false,
      army: ((EL.SUMMON && EL.SUMMON.defaultArmy) || []).slice(), allies: [], raidsWon: {}, waveStars: {}, raidStars: {}, trophies: 0, moving: null,   // v18: object being moved (V)
      summoner: { energy: 0, timer: 0, idx: 0 }
    };
    this.isRaid = false;
    this.isPortal = !!this.isPortal;   // v63: PortalScene sets it before calling this
    this.paused = false;
    this.events.once('shutdown', () => this.closePortalBase());
    this.best = EL.Save.load().best;

    EL.PICK_KEYS = '1234567890kog';   // of this.picks. K = Crafter; O = Elemental Portal; G = the Core's element ('-' and '=' zoom the map)

    this.cameras.main.setBackgroundColor('#0d1020');
    EL.View.install(this);       // world camera (zoom/pan), HUD camera, ground (v12 big map)

    this.fx = this.add.graphics().setDepth(5000);
    this.bars = this.add.graphics().setDepth(6000);
    this.cursorG = this.add.graphics().setDepth(4000);
    this.areaG = this.add.graphics().setDepth(-4);   // v32: tile effect areas, just above ground tiles (depth -5)
    this.ghost = this.add.image(0, 0, 'tower_mage').setAlpha(0.6).setDepth(4001).setVisible(false);
    // v51: move-to-combine indicator (icon at the cell corner + "Combine: X" label)
    this.combineIcon = this.add.image(0, 0, this.textures.exists('ui_combine') ? 'ui_combine' : 'spark').setDepth(9803).setVisible(false);
    this.combineLabel = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '14px', color: '#ffd34d', fontStyle: 'bold',
      stroke: '#1a1208', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(9803).setVisible(false);

    // Centre the Core on the grid, whatever its size.
    const ct = this.coreType(), hs = EL.STRUCTURES[ct].size || 1;
    this.state.core = EL.Structures.place(this, ct, Math.floor((EL.COLS - hs) / 2), Math.floor((EL.ROWS - hs) / 2), true);
    const core = this.state.core;
    this.state.cursor = { c: core.c + core.size, r: core.r + Math.floor(core.size / 2) };
    EL.View.hud(this, () => EL.Hud.create(this));
    this.centerOnCore();
    this.setupInput();
    EL.Hud.banner(this, this.welcome());
  }

  setupInput() {
    const kb = this.input.keyboard;
    kb.addCapture('SPACE,UP,DOWN,LEFT,RIGHT,ENTER');
    kb.on('keydown', ev => this.onKey(ev));
    this.events.once('shutdown', () => kb.removeAllListeners('keydown'));
    // Pointer: EL.View handles hover, drag-to-pan, wheel/pinch zoom, and calls this on a tap (no drag).
    this.onMapTap = t => {
      if (this.paused || this.state.over) return;
      this.state.cursor = t;
      this.activateCursor();
    };
  }

  // v18: waves are an auto-battle. During a wave the player can only watch (camera, pause, menu, recipe book,
  // selecting to read info); every command that changes the base is refused.
  locked() { return this.state.phase === 'wave'; }

  refuseLocked() {
    const now = this.time.now;
    if (!this._lockSaid || now - this._lockSaid > 900) { this._lockSaid = now; this.say('Auto-battle: wait for the wave to end'); }
  }

  // v18: move the selected structure or element tile (DESIGN.md "Moving structures and element tiles").
  startMove() {
    const s = this.state, b = s.selected;
    if (this.locked()) return this.refuseLocked();
    if (!b || b.dead) { this.say('Select a structure or tile to move'); return; }
    if (!EL.Structures.move) { this.say('Moving is not available'); return; }
    s.moving = b; s.pick = null;
  }

  cancelMove() { this.state.moving = null; }

  finishMove(c, r) {
    const s = this.state, b = s.moving;
    if (!b || b.dead) { s.moving = null; return; }
    const res = EL.Structures.move(this, b, c, r);
    if (typeof res === 'string') { this.say(res); return; }
    s.moving = null;
    if (!b.dead) s.selected = b;   // v59: a tile used up on a tile or tower leaves the result selected
  }

  onKey(ev) {
    const s = this.state;
    if (s.over) return;
    const k = ev.key.toLowerCase();
    if (k === 'p') { this.togglePause(); return; }
    if (k === 'm') { this.toMenu(); return; } // back to the main menu (abandons the run)
    if (this.paused) return;
    const idx = EL.PICK_KEYS.slice(0, this.picks.length).indexOf(k);   // 0 = the 10th pick (v14), K the 11th (v34)
    if (idx >= 0 && k.length === 1) {
      if (this.locked()) return this.refuseLocked();
      const p = this.picks[idx]; s.moving = null; EL.Hud.pick(this, p.cat, p.type); return;
    }
    const moves = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    if (moves[k]) {
      s.cursor = {
        c: Phaser.Math.Clamp(s.cursor.c + moves[k][0], 0, EL.COLS - 1),
        r: Phaser.Math.Clamp(s.cursor.r + moves[k][1], 0, EL.ROWS - 1)
      };
      EL.View.follow(this);
      return;
    }
    if (k === 'enter') this.activateCursor();
    else if (k === 'b') this.openRecipes();
    else if (k === 'q') { if (s.moving) s.moving = null; else { s.pick = null; s.selected = null; } }
    else if (this.locked() && ' nluxv'.indexOf(k) >= 0) this.refuseLocked();
    else if (k === ' ') EL.Waves.call(this);
    else if (k === 'n') { if (EL.Waves.next) EL.Waves.next(this); }
    else if (k === 'l') this.openLodge();
    else if (k === 'u') this.tryUpgrade();
    else if (k === 'x') this.trySell();
    else if (k === 'v') this.startMove();
    else if (k === 'e') this.usePortal();
    else if (k === 'c') this.openCrafter();
  }

  // v65: the Crafter screen (EL.CrafterScene). Viewing is allowed during a wave; EL.Crafter refuses locking then.
  openCrafter() {
    if (this.state.over) return;
    const b = EL.Crafter.get(this);
    if (!b) { this.say('Build a Crafter first (level 4 Core)'); return; }
    if (b.wrecked) { this.say('Your Crafter is wrecked: it repairs between waves'); return; }
    this.scene.pause();
    this.scene.launch('Crafter', { home: this });
  }

  closeCrafter() {
    this.scene.stop('Crafter');
    this.scene.resume();
  }

  // v79: the Core screen (EL.CoreScene) of this base's Core: its type and level are chosen there, never by clicking it with an element.
  openCore() {
    const s = this.state, b = s.core;
    if (s.over || !b || b.dead) return;
    s.pick = null; s.moving = null; s.selected = b;
    this.scene.pause();
    this.scene.launch('Core', { home: this });
  }

  closeCore() {
    this.scene.stop('Core');
    this.scene.resume();
  }

  toMenu() { this.scene.start('Title'); }

  // ---- v63: the secondary base behind the Elemental Portal (docs/DESIGN.md v63) ----
  portal() { return this.state.structures.find(b => b.kind === 'portal' && !b.dead) || null; }

  // '' when the player can go through the Portal now, else why not.
  portalReason() {
    const p = this.portal();
    if (!p) return 'Build an Elemental Portal first (level 5 Core)';
    if (this.locked()) return 'Auto-battle: wait for the wave to end';
    if (p.wrecked) return 'Your Portal is wrecked: it repairs between waves';
    return '';
  }

  usePortal() {
    if (this.state.over || this.paused) return;
    const why = this.portalReason();
    if (why) { this.say(why); return; }
    this.state.pick = null; this.state.moving = null;
    this.scene.sleep();
    if (this.portalBase) this.scene.wake('Portal');
    else { this.scene.launch('Portal', { home: this }); this.portalBase = this.scene.get('Portal'); }
  }

  // The secondary base keeps producing while the player is here and the Portal stands.
  tickOtherBase(dt) {
    const o = this.portalBase, p = o && o.state && this.portal();
    if (p && !p.wrecked) EL.Structures.update(o, dt);
  }

  // The run ends (menu, game over, new game): the secondary base goes with it.
  closePortalBase() {
    if (this.portalBase) this.scene.stop('Portal');
    this.portalBase = null;
  }

  // Click / Enter on the cursor tile:
  //   element picked + Mage Tower      -> infuse it
  //   element picked + empty cell      -> place an element tile (water/earth/fire)
  //   structure picked + empty cell    -> place the structure
  //   otherwise                        -> select what is there (structure or tile), or deselect.
  //                                       The Core too: its screen opens from the panel button or U (v80)
  activateCursor() {
    const s = this.state, { c, r } = s.cursor;
    if (s.moving && !this.locked()) return this.finishMove(c, r);
    const b = EL.Structures.at(this, c, r);
    const tile = EL.Elements.terrainAt ? EL.Elements.terrainAt(this, c, r) : null;
    if (this.locked()) {                         // auto-battle: taps only select things to read their info
      s.pick = null; s.moving = null;
      s.selected = b || tile || null;
      return;
    }
    const pick = s.pick;
    const elPick = pick && pick.cat === 'element';
    if (b) {
      if (elPick && b.kind === 'tower') {
        const res = EL.Elements.infuse(this, pick.type, b);
        if (typeof res === 'string') this.say(res);
        s.selected = b;
        return;
      }
      if (elPick && b.kind === 'block') return this.combineTileAt(pick.type, b);
      s.selected = b; s.pick = null;
      return;
    }
    if (tile) {
      if (elPick) return this.combineTileAt(pick.type, tile);
      s.selected = tile; s.pick = null; return;
    }
    if (pick && pick.cat === 'structure') {
      const res = EL.Structures.place(this, pick.type, c, r);
      if (typeof res === 'string') this.say(res);
      return;
    }
    if (pick && pick.cat === 'element') {
      const res = EL.Elements.placeTile(this, pick.type, c, r);
      if (typeof res === 'string') this.say(res);
      return;
    }
    s.selected = null;
  }

  // Element picked + an existing element tile (ground or block): combine them (tech tree).
  combineTileAt(el, tile) {
    const res = EL.Elements.combineTile ? EL.Elements.combineTile(this, el, tile) : 'Cannot combine tiles';
    if (typeof res === 'string') { this.say(res); this.state.selected = tile; return; }
    this.state.selected = res;
  }

  tryUpgrade() {
    if (this.locked()) return this.refuseLocked();
    const b = this.state.selected;
    if (!b) return;
    if (b.kind === 'terrain') { this.say('Elements cannot be upgraded'); return; }
    if (b.kind === 'core') return this.openCore();
    const res = EL.Structures.upgrade(this, b);
    if (typeof res === 'string') this.say(res);
  }

  trySell() {
    if (this.locked()) return this.refuseLocked();
    const b = this.state.selected;
    if (!b) return;
    const res = b.kind === 'terrain' ? EL.Elements.removeTile(this, b) : EL.Structures.sell(this, b);
    if (typeof res === 'string') this.say(res);
    else if (this.state.moving === b) this.state.moving = null;   // v60: it is gone, so the move ends too
  }

  // v46: stays readable for EL.messageTime(msg); a new message replaces the old one.
  say(msg) {
    const { c, r } = this.state.cursor;
    if (this.sayText && this.sayText.active) { this.tweens.killTweensOf(this.sayText); this.sayText.destroy(); }
    this.sayText = EL.Combat.floatText(this, EL.GRID_X + (c + 0.5) * EL.TILE, EL.GRID_Y + r * EL.TILE, msg, '#ff8a7a', EL.messageTime(msg));
  }

  // ---- Summoner's Lodge and raids (docs/DESIGN.md v11 "Scene wiring") ----
  // v31: a wrecked Lodge (0 HP, repairing) doesn't count until it is repaired.
  livingLodge() { return this.state.structures.find(b => b.kind === 'lodge' && !b.dead && !b.wrecked) || null; }

  openLodge() {
    const s = this.state;
    if (!this.livingLodge()) {
      const wrecked = s.structures.some(b => b.kind === 'lodge' && !b.dead && b.wrecked);
      this.say(wrecked ? 'Your Lodge is wrecked: it repairs between waves' : "Build a Summoner's Lodge first");
      return;
    }
    if (this.locked()) return this.refuseLocked();
    this.scene.pause();
    this.scene.launch('Lodge', { home: this });
  }

  // Recipe book (docs/DESIGN.md v13): pauses the game and shows the compound recipes.
  openRecipes() {
    if (this.state.over) return;
    this.scene.pause();
    this.scene.launch('Recipes', { home: this });
  }

  closeRecipes() {
    this.scene.stop('Recipes');
    this.scene.resume();
  }

  closeLodge() {
    this.scene.stop('Lodge');
    this.scene.resume();
  }

  startRaid(target) {
    // v38: built-in bases are locked by Core level and won bases (EL.Summoner.raidLockReason).
    const why = target && target.id && !target.imported && EL.Summoner && EL.Summoner.raidLockReason
      ? EL.Summoner.raidLockReason(this.state, target.id) : '';
    if (why) { this.say(why); return; }
    this.scene.stop('Lodge');
    this.scene.resume();
    this.scene.sleep();
    this.scene.launch('Raid', { home: this, target });
  }

  endRaid(result) {
    const s = this.state, t = result.target;
    this.scene.wake();
    // v50: 1+ stars is a victory; the reward is paid in thirds for stars earned for the first time on this base.
    let msg = (result.won ? 'Raid won: ' : 'Raid failed: ') + t.name;
    if (EL.Stars) {
      const res = EL.Stars.award(this, 'raid', t.id && !t.imported ? t.id : null, result.stars || [], t.id && !t.imported ? t.reward : null);
      msg += '\n' + res.text;
    }
    // v49: Matter stolen by your thieves is kept whether the raid is won or lost (the storage cap applies).
    // Each base can only be robbed of its stock once per game, across all raids (lost ones too), so replays can't farm it.
    // v60: imported bases are recognised by their layout (a new name is not a new base) and share one cap per game.
    let loot = Math.max(0, result.loot || 0), capped = false;
    if (loot > 0) {
      const own = !!t.id && !t.imported;
      const key = own ? t.id : 'imported:' + JSON.stringify(Object.assign({}, t.layout, { name: '' }));
      if (!s.raidLooted) s.raidLooted = {};
      const SM = EL.SUMMON || {}, cs = SM.raidCisternStock || [80, 160];
      const pieces = (t.layout && t.layout.structures) || [];
      const total = pieces.filter(p => p.t === 'cistern').reduce((a, p) => a + (cs[Math.min(Math.max(1, p.lv || 1), cs.length) - 1] || 0), 0)
        + (SM.raidCoreStock == null ? 60 : SM.raidCoreStock);
      loot = Math.min(loot, Math.max(0, total - (s.raidLooted[key] || 0)));
      if (!own) {
        const left = Math.max(0, (SM.importedLootMax == null ? 540 : SM.importedLootMax) - (s.importedLoot || 0));
        capped = loot > left;
        loot = Math.min(loot, left);
        s.importedLoot = (s.importedLoot || 0) + loot;
      }
      s.raidLooted[key] = (s.raidLooted[key] || 0) + loot;
    }
    if (loot > 0) {
      const m0 = s.matter;
      if (EL.Structures.gainMatter) EL.Structures.gainMatter(this, loot);
      else { s.matter += loot; if (EL.Structures.matterCap) s.matter = Math.min(s.matter, EL.Structures.matterCap(this)); }
      const got = Math.max(0, Math.round(s.matter - m0));
      msg += '\n+' + got + ' Matter stolen' + (got < loot ? ' (storage full)' : '') + (capped ? '\n(limit for imported bases reached)' : '');
    } else if (result.loot > 0) msg += capped ? '\n(limit for imported bases reached: no Matter)' : '\n(this base has already been looted)';
    if (result.won && t.id) s.raidsWon[t.id] = true;
    EL.Hud.banner(this, msg);
  }

  togglePause() {
    this.paused = !this.paused;
    this.hud.pause.setVisible(this.paused);
    if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
  }

  endGame() {
    const s = this.state;
    if (s.over) return;
    s.over = true;
    const wave = s.wave;
    this.time.delayedCall(1200, () => this.scene.start('GameOver', { score: s.score, wave, kills: s.kills }));
  }

  update(time, delta) {
    if (this.paused || this.state.over) return;
    const dt = Math.min(delta, 50);
    if (this.locked() && (this.state.pick || this.state.moving)) { this.state.pick = null; this.state.moving = null; }
    EL.Waves.update(this, dt);
    EL.Minions.update(this, dt);
    EL.Towers.update(this, dt);
    EL.Combat.update(this, dt);
    if (EL.Ghosts) EL.Ghosts.update(this, dt);
    EL.Structures.update(this, dt);
    this.tickOtherBase(dt);
    if (EL.Summoner) EL.Summoner.update(this, dt);
    if (this.state.over) return;

    this.fx.clear();
    EL.Combat.drawFx(this, dt);
    this.drawBars();
    this.drawAreas();
    this.drawCursor();
    EL.Hud.update(this);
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
      if (b.hp < b.maxHp && b.kind !== 'core') bar(b.x, top - 2, 36, b.hp / b.maxHp, 0x5fe08a);
      // v40: Stone shields - light-blue bar above the HP bar (the Core included).
      if (b.maxShield > 0 && !b.dead) bar(b.x, top - 9, b.kind === 'core' ? 80 : 36, (b.shield || 0) / b.maxShield, 0x8fd8ff);
      const py = b.y + b.size * EL.TILE / 2 - 6;
      for (let i = 1; i < b.level; i++) { g.fillStyle(0xffd34d, 1); g.fillCircle(b.x - 4 * b.level + i * 8, py, 3); }
    }
    for (const e of s.minions) {
      if (e.hp < e.maxHp) bar(e.x, e.y - e.size - (e.flying ? 30 : 12), e.def.boss ? 48 : 26, e.hp / e.maxHp, EL.ELEMENT_COLORS[e.element]);
    }
  }

  // v32: how many cells around itself a tile of element `el` affects (Chebyshev), or 0.
  tileArea(el) {
    const d = el && EL.Elements.def(el);
    const a = d && d.tile && d.tile.area;
    return a > 0 ? a : 0;
  }

  // v32: square of cells a tile affects, clipped to the map. strong = selected / placement preview.
  areaSquare(g, c, r, area, col, strong) {
    const T = EL.TILE;
    const c0 = Math.max(0, c - area), r0 = Math.max(0, r - area);
    const c1 = Math.min(EL.COLS - 1, c + area), r1 = Math.min(EL.ROWS - 1, r + area);
    const x = EL.GRID_X + c0 * T, y = EL.GRID_Y + r0 * T, w = (c1 - c0 + 1) * T, h = (r1 - r0 + 1) * T;
    g.fillStyle(col, strong ? 0.16 : 0.08); g.fillRect(x, y, w, h);
    g.lineStyle(strong ? 2 : 1.5, col, strong ? 0.8 : 0.35); g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // v32: a faint square over the cells every area tile (Pollen, Hot Spring, Mist…) affects.
  drawAreas() {
    const s = this.state, g = this.areaG;
    g.clear();
    const mark = (t, strong) => {
      if (!t || t.dead || t.wrecked) return;
      const area = this.tileArea(t.type || t.element);
      if (!area) return;
      const col = EL.ELEMENT_COLORS[t.type || t.element];
      this.areaSquare(g, t.c, t.r, area, col !== undefined ? col : 0xffffff, strong);
    };
    if (s.terrain) for (const row of s.terrain) for (const t of row) if (t) mark(t, s.selected === t);
    for (const b of s.structures) if (b.kind === 'block') mark(b, s.selected === b);
    // Placement preview: the area a tile of the picked element would cover at the cursor.
    const pick = s.pick;
    if (pick && pick.cat === 'element' && !s.moving) {
      const { c, r } = s.cursor;
      const free = !EL.Structures.at(this, c, r) && !(EL.Elements.terrainAt && EL.Elements.terrainAt(this, c, r));
      const area = this.tileArea(pick.type);
      if (free && area && EL.Elements.def(pick.type).tile) {
        const col = EL.ELEMENT_COLORS[pick.type];
        this.areaSquare(g, c, r, area, col !== undefined ? col : 0xffffff, true);
      }
    }
  }

  // v51: when the moved element tile is over another element tile, show whether they would combine and into what.
  drawCombineHint(g, mv, c, r, x, y) {
    const E = EL.Elements, S = EL.Structures, T = EL.TILE;
    if (!E.planMerge || mv.category !== 'element' || (mv.kind !== 'terrain' && mv.kind !== 'block') || !S.inGrid(c, r)) return;
    const st = S.at(this, c, r), tr = E.terrainAt ? E.terrainAt(this, c, r) : null;
    const isEl = o => o && o !== mv && !o.dead && o.category === 'element' && (o.kind === 'terrain' || o.kind === 'block');
    const tower = st && !st.dead && st.kind === 'tower' && E.planTower ? st : null;   // v59: onto a Mage Tower
    const other = tower || (isEl(st) ? st : isEl(tr) ? tr : null);
    if (!other) {   // v74: what moving the tile here costs or gives back
      const pay = E.movePlan && !(mv.c === c && mv.r === r) && !st ? E.movePlan(this, mv, c, r).pay : 0;
      if (pay) this.combineLabel.setText(pay > this.state.power ? 'Not enough power (' + pay + ' EP)' : pay > 0 ? pay + ' EP to move here' : '+' + (-pay) + ' EP back')
        .setColor(pay > this.state.power ? '#ff8a7a' : '#ffd34d').setPosition(x + T / 2, y - 18).setVisible(true);
      return;
    }
    let p = tower ? E.planTower(this, mv, tower) : E.planMerge(this, mv, other), price = '';
    if (tower && typeof p !== 'string') {
      if (p.total > 0 && p.total > this.state.power) p = 'Not enough power (' + p.total + ' EP)';
      else price = p.total > 0 ? ' (' + p.total + ' EP)' : p.total < 0 ? ' (+' + (-p.total) + ' EP back)' : ' (free)';
    }
    if (!tower && typeof p !== 'string' && E.movePlan) {
      const pay = E.movePlan(this, mv, c, r, other, p.target).pay;
      if (pay > this.state.power) p = 'Not enough power (' + pay + ' EP)';
      else if (pay) price = pay > 0 ? ' (' + pay + ' EP)' : ' (+' + (-pay) + ' EP back)';
    }
    const cx = x + T / 2;
    if (typeof p === 'string') {
      this.combineLabel.setText(p).setColor('#ff8a7a').setPosition(cx, y - 18).setVisible(true);
      return;
    }
    const pulse = 0.5 + 0.5 * Math.sin(this.time.now / 160);
    g.fillStyle(0xffd34d, 0.18 + 0.12 * pulse); g.fillRect(x + 1, y + 1, T - 2, T - 2);
    g.lineStyle(3, 0xffd34d, 1); g.strokeRect(x + 1, y + 1, T - 2, T - 2);
    g.lineStyle(2, 0xffe9a0, 0.4 + 0.5 * pulse); g.strokeCircle(cx, y + T / 2, T * (0.45 + 0.15 * pulse));
    this.ghost.clearTint();
    this.combineIcon.setPosition(x + T - 4, y + 4).setScale(1 + 0.15 * pulse).setVisible(true);
    this.combineLabel.setText((tower && !tower.form ? 'Infuse: ' : 'Combine: ') + ((p.d && p.d.name) || p.target) + price).setColor('#ffd34d').setPosition(cx, y - 18).setVisible(true);
  }

  drawCursor() {
    const s = this.state, g = this.cursorG, T = EL.TILE;
    g.clear();
    const { c, r } = s.cursor;
    const x = EL.GRID_X + c * T, y = EL.GRID_Y + r * T;
    const pick = s.pick;
    const under = EL.Structures.at(this, c, r);

    if (s.selected && !s.selected.dead) {
      const b = s.selected;
      g.lineStyle(2, 0xffd34d, 1);
      g.strokeRect(EL.GRID_X + b.c * T, EL.GRID_Y + b.r * T, b.size * T, b.size * T);
      if (b.kind === 'tower' && EL.Towers.stats(b)) this.rangeRing(g, b.x, b.y, EL.Towers.stats(b).range, EL.ELEMENT_COLORS[b.element] || EL.ELEMENT_COLORS.arcane);
    }

    let col = 0xffffff, alpha = 0.5;
    const mv = s.moving && !s.moving.dead ? s.moving : null;
    this.combineIcon.setVisible(false); this.combineLabel.setVisible(false);
    if (mv) {
      // v18: ghost of the moved object over its whole footprint at the cursor (the cursor cell is the top-left).
      const S = EL.Structures, n = mv.size || 1;
      const ok = S.canMove ? S.canMove(this, mv, c, r) === true : false;
      g.lineStyle(2, 0x7fe3ff, 0.8);                  // where it is now
      g.strokeRect(EL.GRID_X + mv.c * T + 3, EL.GRID_Y + mv.r * T + 3, n * T - 6, n * T - 6);
      const key = mv.sprite && mv.sprite.texture ? mv.sprite.texture.key : null;
      const lift = (mv.kind === 'terrain' || mv.kind === 'block') ? 0 : (n > 1 ? 6 : 4);   // same offset as the sprite
      if (key) this.ghost.setTexture(key).setScale(mv.sprite.scaleX || 1).setAlpha(0.7).setPosition(x + n * T / 2, y + n * T / 2 - lift).setVisible(true);
      else this.ghost.setVisible(false);
      if (ok) this.ghost.clearTint(); else this.ghost.setTint(0xff6a5a);
      const isTerrain = mv.kind === 'terrain';
      for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) {
        const cc = c + dc, rr = r + dr;
        const st = S.inGrid(cc, rr) ? S.at(this, cc, rr) : null;
        const tr = S.inGrid(cc, rr) && EL.Elements.terrainAt ? EL.Elements.terrainAt(this, cc, rr) : null;
        const taken = !S.inGrid(cc, rr) || (st && st !== mv) || (tr && tr !== mv && !isTerrain) || (isTerrain && tr && tr !== mv);
        g.lineStyle(2, ok ? 0xffffff : 0xff3a2a, 0.9);
        if (taken && !ok) { g.fillStyle(0xff3a2a, 0.25); g.fillRect(x + dc * T + 1, y + dr * T + 1, T - 2, T - 2); }
        g.strokeRect(x + dc * T + 1, y + dr * T + 1, T - 2, T - 2);
      }
      this.drawCombineHint(g, mv, c, r, x, y);
      return;
    }
    if (pick && pick.cat === 'structure') {
      const d = EL.Structures.def(pick.type);
      const S = EL.Structures, n = d.size || 1;      // the cursor cell is the footprint's top-left
      const free = S.canPlace(this, pick.type, c, r);
      const max = d.kind === 'tower' ? S.towerLimit(this) : (S.limit ? S.limit(this, pick.type) : null);
      const have = d.kind === 'tower' ? S.towerCount(this) : (S.count ? S.count(this, pick.type) : 0);
      const ok = free && S.isUnlocked(this, pick.type) && s.matter >= d.matter && (max == null || have < max);
      this.ghost.setTexture(S.textureFor ? S.textureFor(this, pick.type) : d.texture).setScale(1).setPosition(x + n * T / 2, y + n * T / 2 - 4).setVisible(free);
      if (ok) this.ghost.clearTint(); else this.ghost.setTint(0xff6a5a);
      // Outline every cell of the footprint: white when buildable, red where the cell is taken or off the map
      // (and every cell red when the structure can't be built here for another reason).
      for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) {
        const cc = c + dc, rr = r + dr;
        const cellFree = S.inGrid(cc, rr) && !S.at(this, cc, rr) && !(EL.Elements.terrainAt && EL.Elements.terrainAt(this, cc, rr));
        g.lineStyle(2, ok ? 0xffffff : (cellFree && free ? 0xff6a5a : 0xff3a2a), cellFree ? 0.9 : 1);
        if (!cellFree) { g.fillStyle(0xff3a2a, 0.25); g.fillRect(x + dc * T + 1, y + dr * T + 1, T - 2, T - 2); }
        g.strokeRect(x + dc * T + 1, y + dr * T + 1, T - 2, T - 2);
      }
      return;                                         // footprint drawn; skip the single-cell cursor
    } else if (pick && pick.cat === 'element') {
      // Ring every structure this element can be infused into.
      const ecol = EL.ELEMENT_COLORS[pick.type];
      for (const b of s.structures) {
        if (b.kind === 'core' || EL.Elements.canInfuse(this, pick.type, b) !== true) continue;
        g.lineStyle(2, ecol, 0.9);
        g.strokeRect(EL.GRID_X + b.c * T + 2, EL.GRID_Y + b.r * T + 2, b.size * T - 4, b.size * T - 4);
      }
      const terr = EL.Elements.terrainAt ? EL.Elements.terrainAt(this, c, r) : null;
      const tileUnder = (under && under.kind === 'block') ? under : terr;
      const can = tileUnder
        ? (EL.Elements.canCombineTile ? EL.Elements.canCombineTile(this, pick.type, tileUnder) === true : false)
        : (under && under.kind !== 'core' && EL.Elements.canInfuse(this, pick.type, under) === true);
      if (can && under && under.kind === 'tower') {   // under is null over a ground tile (v13 crash fix)
        // Infusing an already-infused tower combines the two elements (tech tree).
        const res = under.form && EL.Tech && EL.Tech.combine ? EL.Tech.combine(under.element, pick.type) : pick.type;
        const f = res && EL.MAGE_FORMS[res];
        if (f && !f.inert) this.rangeRing(g, under.x, under.y, f.range * EL.Crafter.value(this, 'towerRangeMult', 1), ecol);   // v23: no ring for an unfinished tower
      }
      const emptyCell = !under && !(EL.Elements.terrainAt && EL.Elements.terrainAt(this, c, r));
      if (emptyCell && EL.Elements.def(pick.type).tile) {
        // Preview of the tile this element would place here.
        const ok = EL.Elements.canPlaceTile(this, pick.type, c, r) === true;
        this.ghost.setTexture('tile_' + pick.type).setScale(1).setAlpha(0.6)
          .setPosition(x + T / 2, y + T / 2).setVisible(true);
        if (ok) this.ghost.clearTint(); else this.ghost.setTint(0xff6a5a);
        col = ok ? ecol : 0xff6a5a;
      } else {
        this.ghost.setTexture('el_' + pick.type).setScale(0.6).setAlpha(0.6).clearTint()
          .setPosition(x + T - 10, y + 10).setVisible(true);
        col = can ? ecol : 0xffffff;
      }
      alpha = 0.9;
    } else {
      this.ghost.setVisible(false);
    }
    g.lineStyle(2, col, alpha);
    g.strokeRect(x + 1, y + 1, T - 2, T - 2);
  }

  rangeRing(g, x, y, r, col) {
    if (!(r > 0)) return;   // v23: inert (unfinished) towers have range 0
    g.fillStyle(col, 0.08); g.fillCircle(x, y, r);
    g.lineStyle(2, col, 0.6); g.strokeCircle(x, y, r);
  }
};
