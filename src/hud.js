// hud.js â€” OWNER: ui-engineer
// Top bar (power, matter, towers, core, wave, score, wave button), bottom bar with two groups
// (Structures / Elements) and the info panel with Upgrade / Sell. Everything clickable has a key.
window.EL = window.EL || {};

(function () {
  const D = 9000;  // HUD depth
  const GREEN = '#7dffb0';
  const GOLD = '#ffd34d', TEAL = '#4fe0d0', RED = '#ff7a6a', GREY = '#8a90a8', WARN = '#ffb347';
  const style = (size, color, bold) => ({
    fontFamily: EL.FONT, fontSize: size + 'px', color: color || '#e8ecff',
    fontStyle: bold ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: bold ? 3 : 0
  });

  // v55: ms -> "m:ss", seconds rounded up
  function clock(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000)), r = sec % 60;
    return Math.floor(sec / 60) + ':' + (r < 10 ? '0' : '') + r;
  }
  // v55: { text, warn } for a countdown, or null when that kind has no limit
  function countdown(kind, left) {
    const L = EL.TIME_LIMITS || {};
    if (!(L[kind] > 0) || left == null) return null;
    return { text: clock(left), warn: left <= (L.warn || 0) };
  }

  function button(scene, x, y, tex, label, size, onClick) {
    const bg = scene.add.image(x, y, tex).setDepth(D).setInteractive({ useHandCursor: true });
    const txt = scene.add.text(x, y, label, style(size, '#ffffff', true)).setOrigin(0.5).setDepth(D + 1);
    bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); onClick(); });
    return { bg, txt };
  }

  // zoom buttons on the right, just below the top bar: + - Home, plus a zoom readout
  function zoomControls(scene, h) {
    const step = (EL.VIEW && EL.VIEW.zoomStep) || 1.2;
    const defs = [
      ['icon_zoom_in', '+', '[+]', () => scene.zoomBy && scene.zoomBy(step)],
      ['icon_zoom_out', '-', '[-]', () => scene.zoomBy && scene.zoomBy(1 / step)],
      ['icon_home', 'H', '[H]', () => scene.centerOnCore && scene.centerOnCore()]
    ];
    h.zoomBtns = defs.map((d, i) => {
      const y = 70 + i * 34, x = 996;
      const b = button(scene, x, y, 'btnSmall', scene.textures.exists(d[0]) ? '' : d[1], 16, d[3]);
      b.bg.setDisplaySize(40, 30);
      if (scene.textures.exists(d[0])) {
        b.icon = scene.add.image(x - 6, y, d[0]).setDepth(D + 1);
        b.icon.setScale(Math.min(1, 20 / Math.max(b.icon.width, b.icon.height, 1)));
      }
      b.key = scene.add.text(x + 10, y + 2, d[2].replace(/[\[\]]/g, ''), style(10, '#9aa3c7', true)).setOrigin(0.5).setDepth(D + 2);
      return b;
    });
    h.zoomTxt = scene.add.text(996, 70 + 3 * 34 - 8, '', style(11, '#c9d0ee', true)).setOrigin(0.5).setDepth(D);
  }
  function zoomUpdate(scene, h) {
    if (h.zoomTxt && scene.cameras && scene.cameras.main) h.zoomTxt.setText('x' + scene.cameras.main.zoom.toFixed(1));
  }

  let SW_BG = 55;
  // shrink a slot label until it fits inside its button
  function fitSlot(t) {
    let fs = parseInt(t.style.fontSize, 10);
    while (t.width > SW_BG - 2 && fs > 7) t.setFontSize(--fs);
  }
  // v77: does any of this Core's Crafter results take a third element?
  const hasThirds = scene => !!EL.Crafter && EL.Crafter.recipes(scene).some(r => r.plus && r.plus.length);
  const cells = n => Math.round(n) + (Math.round(n) === 1 ? ' cell' : ' cells');
  // upgradeInfo, except that a level 4 Core with no level 5 type of its own counts as top level
  function upInfo(scene, b) {
    const u = EL.Structures.upgradeInfo(scene, b) || {};
    if (b.kind === 'core' && b.level === 4 && u.element && !(u.choices && u.choices.length) && !(u.upgrades && u.upgrades.length)) return { max: true };
    return u;
  }
  // v61: one Lodge's energy at its level (the Summoner adds what the Crafter gives a Homestead)
  function lodgeEnergy(state, b, kind) {
    if (EL.Summoner && EL.Summoner.lodgeEnergy) return EL.Summoner.lodgeEnergy(state, b, kind) || 0;
    const a = EL.SUMMON && (kind === 'defence' ? EL.SUMMON.defenceEnergy : EL.SUMMON.attackEnergy);
    return (a && a[Math.min((b && b.level) || 1, a.length) - 1]) || 0;
  }
  // v103: Matter/s of one Generator (the Oven included); two decimals, so 2.25 reads as it is
  const rate2 = v => Math.round((v || 0) * 100) / 100;
  function genRateOf(scene, b) {
    const S = EL.Structures;
    if (S && S.generatorRate) return S.generatorRate(scene, b) || 0;
    return (b.def && b.def.matterRate && b.def.matterRate[(b.level || 1) - 1]) || 0;
  }
  // t = a structure type or a structure object
  function stName(scene, t) {
    if (EL.Structures.displayName) return EL.Structures.displayName(scene, t);
    const d = (typeof t === 'string' ? EL.STRUCTURES[t] : t.def) || {};
    return d.name || (typeof t === 'string' ? t : t.type);
  }
  function stTex(scene, type) {
    const own = (EL.STRUCTURES[type] && EL.STRUCTURES[type].texture) || type;
    const tex = EL.Structures.textureFor ? EL.Structures.textureFor(scene, type) : own;
    return tex && scene.textures.exists(tex) ? tex : own;
  }
  // v63: each base has its own build bar (the secondary base: EL.PORTAL_BASE)
  const structOrder = scene => (scene && scene.structureOrder ? scene.structureOrder() : EL.STRUCTURE_ORDER) || [];
  const elemOrder = scene => (scene && scene.elementOrder ? scene.elementOrder() : EL.ELEMENT_ORDER || EL.ELEMENTS) || [];
  const baseName = scene => (scene && scene.baseName && scene.baseName()) || (EL.PORTAL_BASE && EL.PORTAL_BASE.name) || 'Secondary Base';
  // v64: elements the secondary base adds to the base five (Wheat): placed on the map only, never combined
  const mapOnly = (scene, el) => !!(scene && scene.isPortal && el && elDef(el).compound && elemOrder(scene).indexOf(el) >= 0);
  const mapOnlyText = el => elName(el) + ": map tile only, can't be combined";
  // v73: the Portal Core's base element (null without one) and the ones it may take; both work in either base
  const portalEl = scene => (EL.Elements && typeof EL.Elements.portalElement === 'function' && EL.Elements.portalElement(scene)) || null;
  const portalPicks = scene => (EL.Elements && typeof EL.Elements.portalChoices === 'function' && EL.Elements.portalChoices(scene)) || [];
  const portalPrice = () => (EL.PORTAL_BASE && EL.PORTAL_BASE.elementMatter) || 0;
  // what the chosen element lets the secondary base make, in a line or two
  function portalUnlocks(scene, el) {
    let ids = [];
    try {
      ids = (EL.Tech.list() || []).filter(d => d && d.id && elDef(d.id).compound && !mapOnly(scene, d.id) &&
        EL.Elements.allowed(scene, d.id) === true).map(d => d.id);
    } catch (e) { ids = []; }
    if (!ids.length) return 'Its two-element recipes work in both bases';
    const list = ids.map(elName).join(', ');
    return list.length > 80 ? ids.length + ' ' + elName(el) + ' recipes unlocked: see Recipes [B]' : 'Unlocks: ' + list;
  }
  const num = v => Math.round(v * 10) / 10;   // one decimal, so a 10% bonus shows on small numbers
  // v64: a Crafter result in a few words for the panel (the Crafter screen shows the full description)
  function craftShort(r) {
    const e = (r && r.effect) || {}, pct = v => Math.round(v * 100) + '%', more = v => (v < 1 ? '-' : '+') + pct(Math.abs(v - 1));
    // v70: results with more than one effect come first
    if (e.burnSlow) return 'burning raiders are ' + pct(e.burnSlow) + ' slower';   // v104
    if (e.burnTimeMult && e.burnDamageMult) return 'burns on raiders last ' + pct(e.burnTimeMult - 1) + ' longer and hurt ' + pct(e.burnDamageMult - 1) + ' more';
    if (e.burnDamageMult) return 'burns on raiders hurt ' + pct(e.burnDamageMult - 1) + ' more';
    if (e.burnTimeMult) return 'burns on raiders last ' + pct(e.burnTimeMult - 1) + ' longer';
    if (e.thermalGenerators) return 'Thermal Generators' + (e.generatorMult ? ': ' + more(e.generatorMult) + ' Matter' : '');   // v103
    if (e.allyAttackHeal) return 'minions regain ' + pct(e.allyAttackHeal) + ' HP per attack';
    if (e.wildfire) return 'burning raiders spread fire within ' + num(e.wildfire.radius / EL.TILE) + ' cells';
    if (e.windTurbines) return 'Wind Turbines' + (e.conduitPowerMult ? ': ' + more(e.conduitPowerMult) + ' Power' : '');   // v90
    if (e.deathPush && e.buildingRegen) return 'ruins blast raiders, buildings regain ' + pct(e.buildingRegen) + '/s';
    if (e.towerSlow) return 'towers ' + more(e.towerDamageMult || 1) + ' damage, slow raiders ' + pct(e.towerSlow.amount);   // v94
    if (e.lazarus) {
      const z = e.lazarus;
      return 'the dying fight on for ' + num(z.time / 1000) + ' s, ' +
        (z.speed === z.damage ? more(z.speed) + ' speed, damage' : more(z.speed) + ' speed, ' + more(z.damage) + ' damage');
    }
    if (e.towerDamageMult && e.towerRateMult) return 'towers ' + more(e.towerDamageMult) + ' damage, ' + more(e.towerRateMult) + ' attack speed';
    if (e.conduitPowerMult && e.energyMult) return 'Conduits ' + more(e.conduitPowerMult) + ' Power, energy ' + more(e.energyMult);   // v87
    if (e.glare && e.shiver) return 'attackers: ' + pct(e.glare.chance) + ' blind, ' + pct(e.shiver.chance) + ' stun';
    if (e.shieldShare && e.shieldRegen) return 'wave shields, ' + pct(e.shieldShare) + ' HP, that grow back';   // v88
    if (e.allyDodge && e.allyHpMult) return 'minion dodge ' + more(1 + e.allyDodge) + ', HP ' + more(e.allyHpMult);
    if (e.homestead) return 'Lodges ' + more(e.homestead.energy) + ' energy, ' + more(e.homestead.hp) + ' HP';
    if (e.buildingHpMult && e.buildingRegen) return 'buildings ' + more(e.buildingHpMult) + ' HP, regain ' + pct(e.buildingRegen) + '/s';
    if (e.allyProof) return 'minions regain ' + pct(e.allyRegen) + ' HP/s, no burn or poison';   // v85
    if (e.allyRateMult) return 'minions ' + more(e.allySpeedMult) + ' speed, ' + more(e.allyRateMult) + ' attack speed';
    if (e.coreRegen) return 'buildings regain ' + pct(e.buildingRegen) + ', Core ' + num(e.coreRegen * 100) + '% HP/s';
    if (e.vitriol) return 'your attackers burn, are poisoned';
    if (e.lastStandHp) return 'minions cheat death once, ' + pct(e.lastStandHp) + ' HP';
    if (e.malt && e.malt.damage > 1.5) return 'stronger boost, then poison';
    if (e.allySpeedMult || e.allyHpMult) {   // v66: Pumice has both, Runestone health only; v78: Light Concrete adds allySteady
      return 'minions ' + [e.allySpeedMult && more(e.allySpeedMult) + ' speed', e.allyHpMult && more(e.allyHpMult) + ' HP',
        e.allySteady && 'no slow or blind'].filter(Boolean).join(', ');
    }
    if (e.buildingRegen) return 'buildings regain ' + pct(e.buildingRegen) + ' HP/s';
    if (e.scald) return 'your attackers burn';
    if (e.lastStand) return 'minions cheat death once';
    if (e.coreHpMult) return 'your Core ' + more(e.coreHpMult) + ' HP';
    if (e.slag) return 'broken barriers burn raiders';
    if (e.ash) return 'ruins and broken blocks push, burn raiders';
    if (e.allyRegen) return 'minions regain ' + pct(e.allyRegen) + ' HP/s';
    if (e.buildingHpMult) return 'buildings ' + more(e.buildingHpMult) + ' HP';
    if (e.blockHpMult) return 'barrier blocks ' + more(e.blockHpMult) + ' HP';
    if (e.malt) return 'minion boost, then blind and poison';
    if (e.energyMult) return 'Summoner energy ' + more(e.energyMult);
    if (e.conduitPowerMult) return 'Conduits ' + more(e.conduitPowerMult) + ' Power';
    if (e.structureMiss) return 'raiders miss ' + pct(e.structureMiss);
    if (e.shieldShare) return 'wave shields, ' + pct(e.shieldShare) + ' HP';
    if (e.glare) return Math.round(e.glare.chance * 1000) / 10 + '% to blind attackers';
    if (e.allyDodge) return 'minion dodge ' + more(1 + e.allyDodge);
    if (e.skyCistern) return 'flying Cisterns' + (e.skyCistern > 1 ? ', store ' + more(e.skyCistern) : '');
    if (e.deathPush) return 'ruins blast raiders';
    if (e.towerDamageMult) return 'towers ' + more(e.towerDamageMult) + ' damage';
    if (e.towerRateMult) return 'towers ' + more(e.towerRateMult) + ' attack speed';
    if (e.towerRangeMult) return 'towers ' + more(e.towerRangeMult) + ' range';
    return (r && r.desc) || '';
  }
  // v91: the slot of the Core's own element: hidden until the Core has one
  function syncDirect(scene, sl) {
    const el = EL.Elements.coreDirect(scene);
    if (el === sl.type) return;
    sl.type = el;
    [sl.bg, sl.icon, sl.key].forEach(o => o.setVisible(!!el));
    if (!el) { [sl.cost, sl.cost2, sl.sep, sl.lock].forEach(o => o.setVisible(false)); return; }
    sl.cost.setVisible(true);
    const tx = scene.textures.exists('el_' + el) ? 'el_' + el : 'spark';
    sl.icon.setTexture(tx).setScale(1);
    sl.icon.setScale(Math.min(1, 28 / Math.max(sl.icon.width, sl.icon.height, 1)));
  }
  // v64, v69: slot pictures can change during a game (Core-specific Portals, Sky Cisterns)
  function syncPictures(scene, h) {
    for (const sl of h.slots) {
      if (sl.direct) syncDirect(scene, sl);
      if (sl.cat !== 'structure') continue;
      const tx = stTex(scene, sl.type);
      if (sl.icon.texture.key !== tx) {
        sl.icon.setTexture(tx).setScale(1);
        sl.icon.setScale(Math.min(1, 34 / Math.max(sl.icon.width, sl.icon.height, 1)));
      }
    }
  }
  // the pick keys in words, for n slots: '1-9, 0, K'
  function keyText(n) {
    const keys = EL.PICK_KEYS || '1234567890-=';
    if (n <= 9) return '1-' + n;
    return ['1-9'].concat(keys.slice(9, n).toUpperCase().split('')).join(', ');
  }
  const elDef = el => (EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[el]) || {};
  const elName = el => elDef(el).name || (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[el]) || String(el);
  const elCost = el => elDef(el).power || 0;
  const stCost = d => (d && d.matter) || 0;

  EL.Hud = {
    create(scene) {
      const h = scene.hud = {};
      const g = scene.add.graphics().setDepth(D - 1);
      g.fillStyle(0x12152a, 1); g.fillRect(0, 0, EL.W, 48);
      g.fillStyle(0x2a3050, 1); g.fillRect(0, 47, EL.W, 2);
      g.fillStyle(0x12152a, 1); g.fillRect(0, 680, EL.W, 88);
      g.fillStyle(0x2a3050, 1); g.fillRect(0, 680, EL.W, 2);
      g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(682, 686, 336, 78, 10);

      // top bar
      h.powerIcon = scene.add.image(26, 24, 'icon_power').setDepth(D);
      h.power = scene.add.text(42, 14, '', style(19, GOLD, true)).setDepth(D);
      h.debt = scene.add.text(0, 15, '', style(16, RED, true)).setDepth(D);
      h.matterIcon = scene.add.image(128, 24, 'icon_matter').setDepth(D);
      h.matter = scene.add.text(144, 15, '', style(16, TEAL, true)).setDepth(D);
      h.towers = scene.add.text(316, 16, '', style(15)).setDepth(D);
      h.coreLv = scene.add.text(412, 16, '', style(15)).setDepth(D);
      h.wave = scene.add.text(486, 16, '', style(15)).setDepth(D);
      h.score = scene.add.text(580, 16, '', style(15)).setDepth(D);
      h.coreBar = scene.add.graphics().setDepth(D);
      h.trophyIcon = scene.add.image(324, 40, scene.textures.exists('ui_trophy') ? 'ui_trophy' : 'spark').setDepth(D).setVisible(false);
      h.trophyIcon.setScale(Math.min(1, 14 / Math.max(h.trophyIcon.width, h.trophyIcon.height, 1)));
      h.trophyTxt = scene.add.text(335, 33, '', style(11, GOLD, true)).setDepth(D).setVisible(false);

      h.score.setX(558);
      h.menuBtn = button(scene, 704, 24, 'btnSmall', 'Menu [M]', 12, () => { if (scene.toMenu) scene.toMenu(); else scene.scene.start('Title'); });
      h.menuBtn.bg.setDisplaySize(68, 28);
      h.waveBtn = button(scene, 878, 24, 'btnWave', '', 12, () => { if (EL.Waves && EL.Waves.call) EL.Waves.call(scene); });
      h.waveBtn.bg.setDisplaySize(176, 40);
      h.waveBtn.txt.setAlign('center');
      h.nextBtn = button(scene, 995, 24, 'btnSmall', 'Next [N]', 10, () => EL.Hud.nextWave(scene));
      h.nextBtn.bg.setDisplaySize(52, 40);
      // v63: the secondary base has no waves or score: its name, and the way back where the wave button is
      if (scene.isPortal) {
        [h.wave, h.score, h.waveBtn.bg, h.waveBtn.txt, h.nextBtn.bg, h.nextBtn.txt].forEach(o => o.setVisible(false));
        h.baseName = scene.add.text(486, 15, baseName(scene), style(16, '#bfa8ff', true)).setDepth(D);
        h.homeBtn = button(scene, 878, 24, 'btnWave', 'Main base [E]', 15, () => scene.usePortal());
        h.homeBtn.bg.setDisplaySize(176, 40);
      }

      // bottom bar: two groups of slots
      const nS = structOrder(scene).length;
      h.slots = [];
      const X0 = 5, GAP = 8, Y = 729;
      const els = scene.isPortal ? elemOrder(scene) : EL.ELEMENT_ORDER, direct = !scene.isPortal;   // v91: one more slot for the Core's element
      const SW = Math.min(58, Math.floor((676 - X0 - GAP) / Math.max(1, nS + els.length + (direct ? 1 : 0))));
      SW_BG = SW - 3;
      const keys = EL.PICK_KEYS || '1234567890-=';
      const keyOf = (cat, type) => { const pk = scene.picks || []; const i = pk.findIndex(p => p.cat === cat && p.type === type); return i >= 0 && i < keys.length ? keys[i].toUpperCase() : ''; };
      scene.add.text(X0 + 2, 684, 'Structures (EM)', style(11, TEAL, true)).setDepth(D);
      scene.add.text(X0 + nS * SW + GAP + 2, 684, 'Elements (EP)', style(11, GOLD, true)).setDepth(D);
      const mk = (cat, type, i, keyNo, x) => {
        const bg = scene.add.image(x, Y, 'btn').setDepth(D).setInteractive({ useHandCursor: true });
        bg.setDisplaySize(SW_BG, 60);
        const slot = { cat, type };
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); EL.Hud.pick(scene, slot.cat, slot.type); });
        const tex = cat === 'element' ? 'el_' + type : stTex(scene, type);
        const icon = scene.add.image(x, Y - 7, tex).setDepth(D + 1);
        const sc = Math.min(1, (cat === 'element' ? 28 : 34) / Math.max(icon.width, icon.height, 1));
        icon.setScale(sc);
        if (cat === 'element') icon.y = Y - 15;
        const key = scene.add.text(x - Math.floor(SW_BG / 2), Y - 29, (keyOf(cat, type) ? '[' + keyOf(cat, type) + ']' : ''), style(11, '#9aa3c7', true)).setDepth(D + 2);
        const cost = scene.add.text(x, Y + 20, '', style(13, GOLD, true)).setOrigin(0.5).setDepth(D + 2);
        const lock = scene.add.image(x, Y - 5, 'lock').setDepth(D + 3).setVisible(false);
        const cost2 = scene.add.text(x + 15, Y + 20, '', style(12, GOLD, true)).setOrigin(0.5).setDepth(D + 2).setVisible(false);
        const sep = scene.add.text(x, Y + 20, '|', style(12, GREY, true)).setOrigin(0.5).setDepth(D + 2).setVisible(false);
        h.slots.push(Object.assign(slot, { bg, icon, key, cost, cost2, sep, lock, sc }));
      };
      structOrder(scene).forEach((t, i) => mk('structure', t, i, i + 1, X0 + SW / 2 + i * SW));
      els.forEach((t, i) => mk('element', t, i, nS + i + 1, X0 + nS * SW + GAP + SW / 2 + i * SW));
      if (direct) {
        mk('element', EL.ELEMENT_ORDER[0], els.length, 0, X0 + nS * SW + GAP + SW / 2 + els.length * SW);
        const sl = h.slots[h.slots.length - 1];
        sl.direct = true;
        sl.key.setText('[G]');
        syncDirect(scene, sl);
      }

      // info panel
      h.title = scene.add.text(696, 691, '', style(15, '#ffffff', true)).setDepth(D);
      h.info = scene.add.text(696, 711, '', style(12, '#c9d0ee')).setDepth(D).setLineSpacing(1).setWordWrapWidth(214);
      h.upBtn = button(scene, 962, 706, 'btnSmall', '', 12, () => scene.tryUpgrade());
      h.sellBtn = button(scene, 962, 752, 'btnSmall', '', 12, () => scene.trySell());
      h.moveBtn = button(scene, 962, 729, 'btnSmall', 'Move [V]', 12, () => {
        if (scene.state.moving) { if (scene.cancelMove) scene.cancelMove(); }
        else if (scene.startMove) scene.startMove();
      });
      [h.upBtn, h.moveBtn, h.sellBtn].forEach(bt => bt.bg.setDisplaySize(104, 22));
      h.moveBtn.bg.setVisible(false); h.moveBtn.txt.setVisible(false);
      // v63: through the Elemental Portal, or back from the Portal Core (takes the Upgrade button's place)
      h.portalBtn = button(scene, 962, 706, 'btnSmall', '', 12, () => { if (scene.usePortal) scene.usePortal(); });
      h.portalBtn.bg.setDisplaySize(104, 22);
      h.portalBtn.bg.setVisible(false); h.portalBtn.txt.setVisible(false);
      h.auto = scene.add.text(EL.W / 2, 686, 'Auto-battle', style(11, GOLD, true)).setOrigin(0.5, 0).setDepth(D + 2).setVisible(false);
      h.allies = scene.add.text(474, 33, '', style(11, GREEN, true)).setDepth(D);
      h.lodgeBtn = button(scene, 800, 754, 'btnSmall', 'Summon / Raid [L]', 11, () => { if (scene.openLodge) scene.openLodge(); });
      h.lodgeBtn.bg.setDisplaySize(190, 22);
      h.lodgeBtn.bg.setVisible(false); h.lodgeBtn.txt.setVisible(false);
      // v64: the Crafter screen (takes the Upgrade button's place; the Crafter has no levels)
      h.craftBtn = button(scene, 962, 706, 'btnSmall', 'Craft [C]', 12, () => { if (scene.openCrafter) scene.openCrafter(); });
      h.craftBtn.bg.setDisplaySize(104, 22);
      h.craftBtn.bg.setVisible(false); h.craftBtn.txt.setVisible(false);
      h.title.setInteractive({ useHandCursor: true });
      h.title.on('pointerdown', (p, lx, ly, ev) => {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (!scene.state.selected && !scene.state.pick) EL.Hud.nextWave(scene);
      });

      h.banner = scene.add.text(EL.W / 2, 110, '', style(30, '#ffffff', true)).setOrigin(0.5).setDepth(D + 5).setAlpha(0);
      h.pause = scene.add.text(EL.W / 2, 360, 'PAUSED\nP to resume', style(44, '#ffffff', true))
        .setOrigin(0.5).setAlign('center').setDepth(D + 6).setVisible(false);
      zoomControls(scene, h);
      h.recipeBtn = button(scene, 62, 66, 'btnSmall', 'Recipes [B]', 12, () => { if (scene.openRecipes) scene.openRecipes(); });
      h.recipeBtn.bg.setDisplaySize(104, 26);
    },

    pick(scene, cat, type) {
      const s = scene.state;
      if (scene.locked && scene.locked()) {
        if (scene.say) scene.say('Auto-battle: wait for the wave to end');
        return;
      }
      let unlocked, need;
      if (cat === 'element') { unlocked = true; need = 0; }
      else { unlocked = EL.Structures.isUnlocked(scene, type); need = EL.STRUCTURES[type].unlock; }
      if (!unlocked) {
        EL.Hud.banner(scene, 'Unlocks after wave ' + need);
        return;
      }
      if (s.pick && s.pick.cat === cat && s.pick.type === type) s.pick = null;
      else s.pick = { cat, type };
      s.selected = null;
    },

    nextWave(scene) {
      if (!scene.isPortal && EL.Waves && EL.Waves.next && scene.state.phase === 'build') EL.Waves.next(scene);
    },

    // the wave def currently selected (or running)
    waveDef(scene) {
      const list = EL.WAVE_LIST || [], id = scene.state.waveId;
      return list.find(w => w.id === id) || null;
    },

    // { name, sub, ok } for the call button and idle info panel
    waveInfo(scene) {
      const s = scene.state, W = EL.Waves || {};
      const avail = W.available ? W.available(scene) : [];
      let def = EL.Hud.waveDef(scene);
      if (!def || (W.isUnlocked && !W.isUnlocked(scene, def.id))) def = avail[0] || null;
      if (!def) {
        const locked = (EL.WAVE_LIST || []).find(w => W.lockReason && W.lockReason(scene, w.id));
        return { name: '', sub: locked ? W.lockReason(scene, locked.id) : 'No wave available', ok: false };
      }
      const done = (s.wavesDone && s.wavesDone[def.id]) > 0;
      const rw = def.reward && def.reward.matter;
      const best = (s.waveStars && s.waveStars[def.id]) || 0;
      const sub = best >= 3 ? 'Trophy ' + starStr(3) : best > 0 ? 'Best ' + starStr(best) + ' (more stars pay)' : 'Reward: ' + (rw || 0) + ' Matter';
      return { name: def.name, sub, ok: true };
    },

    // small stars panel when a wave ends: stars = [bool,bool,bool] or a count
    waveResult(scene, stars, text) {
      const h = scene.hud; if (!h) return;
      const n = Array.isArray(stars) ? stars.filter(Boolean).length : (stars | 0);
      const flags = Array.isArray(stars) ? stars : [0, 1, 2].map(i => i < n);
      if (h.waveRes) { h.waveRes.forEach(o => { scene.tweens.killTweensOf(o); o.destroy(); }); }
      const objs = h.waveRes = [];
      const ui = o => { if (scene.ui) scene.ui(o); objs.push(o); return o; };
      const cx = EL.W / 2, y0 = 150;
      const g = ui(scene.add.graphics().setDepth(D + 5));
      starRow(scene, flags, cx, y0 + 30, 36, ui, D + 6);
      // the message may run to several lines: the panel grows with it
      const msg = ui(scene.add.text(cx, y0 + 52, (text || (n > 0 ? 'Wave won' : 'Wave lost')) + (n >= 3 ? '  Trophy!' : ''), style(15, n > 0 ? GOLD : RED, true))
        .setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(320).setDepth(D + 6));
      const below = y0 + 52 + msg.height;
      g.fillStyle(0x12152a, 0.92); g.fillRoundedRect(cx - 170, y0, 340, below - y0 + (n >= 3 ? 38 : 12), 10);
      if (n >= 3) { const t = ui(scene.add.image(cx, below + 18, scene.textures.exists('ui_trophy') ? 'ui_trophy' : 'spark').setDepth(D + 6)); t.setScale(Math.min(1, 24 / Math.max(t.width, t.height, 1))); }
      scene.tweens.add({ targets: objs, alpha: 0, delay: 4000, duration: 700, onComplete: () => { objs.forEach(o => o.destroy()); if (h.waveRes === objs) h.waveRes = null; } });
    },

    banner(scene, msg) {
      const b = scene.hud.banner;
      scene.tweens.killTweensOf(b);
      b.setAlign('center').setText(msg).setAlpha(1).setY(110);
      const hold = (EL.messageTime ? EL.messageTime(msg) : 0) || 2500;
      scene.tweens.add({ targets: b, alpha: 0, y: 96, delay: hold, duration: 600 });
    },

    update(scene) {
      const s = scene.state, h = scene.hud;
      const S = EL.Structures;
      zoomUpdate(scene, h);
      syncPictures(scene, h);
      const cap = S.matterCap(scene);
      const building = s.phase === 'build';

      const debt = Math.ceil(s.powerDebt || 0);
      h.power.setText(String(Math.floor(s.power)));
      h.debt.setText(debt > 0 ? '-' + debt : '').setPosition(h.power.x + h.power.width + 4, 15);
      const pRight = h.power.x + h.power.width + (debt > 0 ? h.debt.width + 4 : 0);
      const shift = Math.max(0, Math.round(pRight + 18 - 128));
      h.matterIcon.setX(128 + shift); h.matter.setX(144 + shift);
      let mt = Math.floor(s.matter) + ' / ' + cap;
      const genRate = EL.Hud.generatorRate(scene);
      if (building || genRate > 0) mt += '  +' + rate2((building ? EL.Hud.matterRate(scene) : 0) + genRate) + '/s';
      h.matter.setText(mt).setColor(building || genRate > 0 ? TEAL : GREY);
      h.matterIcon.setAlpha(building ? 1 : 0.5);
      h.towers.setText('Towers ' + S.towerCount(scene) + ' / ' + S.towerLimit(scene));
      h.coreLv.setText('Core Lv ' + S.coreLevel(scene));
      h.wave.setText('Waves ' + (s.cleared || 0) + '/' + (EL.WAVE_LIST ? EL.WAVE_LIST.length : '?'));
      h.score.setText('Score ' + s.score).setX(h.wave.x + h.wave.width + 16);
      const tr = s.trophies || 0;
      h.trophyIcon.setVisible(tr > 0); h.trophyTxt.setVisible(tr > 0).setText('x' + tr);
      const na = (s.allies || []).filter(a => a && !a.dead && (a.hp == null || a.hp > 0)).length;
      h.allies.setText(na > 0 ? 'Allies: ' + na : '');

      const core = s.core, k = core ? Math.max(0, core.hp / core.maxHp) : 0;
      h.coreBar.clear();
      h.coreBar.fillStyle(0x2a2f4a, 1); h.coreBar.fillRoundedRect(742, 17, 40, 16, 5);
      h.coreBar.fillStyle(k > 0.5 ? 0x5fe08a : k > 0.25 ? 0xffc94d : 0xff5a4d, 1);
      if (k > 0) h.coreBar.fillRoundedRect(742, 17, 40 * k, 16, 5);

      const home = !scene.isPortal;   // v63: no waves in the secondary base
      const wi = home ? EL.Hud.waveInfo(scene) : null;
      const tm = building ? null : countdown('wave', s.timeLeft);
      h.waveBtn.txt.setColor(tm && tm.warn ? RED : '#ffffff');
      if (!home) {
        // the wave buttons are hidden
      } else if (building) {
        const nm = wi.name.length > 15 ? wi.name.slice(0, 14) + '.' : wi.name;
        h.waveBtn.txt.setText(wi.ok ? 'Call: ' + nm + ' [Space]\n' + wi.sub : wi.sub);
        h.waveBtn.bg.setAlpha(wi.ok ? 1 : 0.45);
        h.nextBtn.bg.setAlpha(1);
      } else {
        const wd = EL.Hud.waveDef(scene);
        h.waveBtn.txt.setText('Wave in progress' + (wd ? ': ' + wd.name : '') + '\nMinions left: ' + (s.minions.length + s.spawnQueue.length) + (tm ? '  \u00b7  ' + tm.text : ''));
        h.waveBtn.bg.setAlpha(0.45);
        h.nextBtn.bg.setAlpha(0.45);
      }
      h.waveBtn.txt.setFontSize(11).setLineSpacing(0);

      let combineWarn = false;
      const curTarget = s.cursor ? (S.at(scene, s.cursor.c, s.cursor.r) || { c: s.cursor.c, r: s.cursor.r }) : null;
      for (const sl of h.slots) {
        if (sl.direct && !sl.type) continue;
        const isEl = sl.cat === 'element';
        const picked = s.pick && s.pick.cat === sl.cat && s.pick.type === sl.type;
        sl.bg.setTexture(picked ? 'btnSel' : 'btn').setDisplaySize(SW_BG, 60);
        const unlocked = isEl ? true : S.isUnlocked(scene, sl.type);
        if (!unlocked) {
          const need = EL.STRUCTURES[sl.type].unlock;
          sl.icon.setAlpha(0.25);
          sl.lock.setVisible(true);
          sl.cost.setText('Wave ' + need).setColor(GREY).setX(sl.icon.x).setY(sl.bg.y + 20).setFontSize(13);
          sl.cost2.setVisible(false); sl.sep.setVisible(false);
          continue;
        }
        sl.lock.setVisible(false);
        if (!isEl && EL.Hud.limitMax(scene, sl.type) === 0) {
          sl.icon.setAlpha(0.25);
          sl.cost.setText(scene.isPortal ? 'Not here' : 'Core Lv ' + EL.Hud.minCoreLevel(sl.type)).setColor(GREY).setX(sl.icon.x).setY(sl.bg.y + 20).setFontSize(11);
          sl.cost2.setVisible(false); sl.sep.setVisible(false);
          continue;
        }
        if (!isEl && EL.Hud.atLimit(scene, sl.type)) {
          sl.icon.setAlpha(0.25);
          sl.cost.setText('Limit').setColor(GREY).setX(sl.icon.x).setY(sl.bg.y + 20).setFontSize(13);
          sl.cost2.setVisible(false); sl.sep.setVisible(false);
          continue;
        }
        const ecs = isEl ? EL.Hud.elCosts(scene, sl.type, curTarget) : null;
        const ec = ecs ? ecs.st : null;
        const only = isEl && (mapOnly(scene, sl.type) || (sl.direct && !(EL.MAGE_FORMS && EL.MAGE_FORMS[sl.type])));
        const cost = only ? ecs.tile && ecs.tile.power : isEl ? ec.power : stCost(EL.STRUCTURES[sl.type]);
        const have = isEl ? s.power : s.matter;
        const ok = have >= cost;
        const dcol = ec && ec.discount > 0 ? GREEN : GOLD;
        if (only) {
          sl.icon.setAlpha(ok ? 1 : 0.45);
          sl.cost.setText('Tile ' + cost).setColor(ok ? (ecs.tile.discount > 0 ? GREEN : GOLD) : RED).setX(sl.icon.x).setY(sl.bg.y + 16).setFontSize(10);
          sl.cost2.setVisible(false); sl.sep.setVisible(false);
        } else if (isEl) {
          const tc = ecs.tile.power, tok = have >= tc;
          sl.icon.setAlpha(ok || tok ? 1 : 0.45);
          const cy = sl.bg.y;
          sl.cost.setText('Tile ' + tc).setColor(tok ? dcol : RED).setX(sl.icon.x).setY(cy + 10).setFontSize(10);
          sl.cost2.setText('Tower ' + cost).setColor(ok ? dcol : RED).setX(sl.icon.x).setY(cy + 21).setFontSize(10).setVisible(true);
          sl.sep.setVisible(false);
        } else {
          sl.icon.setAlpha(ok ? 1 : 0.45);
          const cy = sl.bg.y;
          sl.cost.setText(cost + ' EM').setColor(ok ? TEAL : RED).setX(sl.icon.x).setY(cy + 20).setFontSize(13);
          sl.cost2.setVisible(false); sl.sep.setVisible(false);
        }
      }

      for (const sl of h.slots) { fitSlot(sl.cost); if (sl.cost2.visible) fitSlot(sl.cost2); }

      let onCore = false;   // v79: an element picked and the cursor on a Core
      const b = s.selected;
      const isCore = !!b && b.kind === 'core';
      const isTile = !!b && b.category === 'element';
      let upMax = false;
      if (b && !isTile && b.kind !== 'tower') { try { const ui = upInfo(scene, b); upMax = !!ui.max || (!!scene.isPortal && !!ui.blocked); } catch (e) { upMax = false; } }
      const isPortalB = !!b && !isTile && b.kind === 'portal';
      const isPortalCore = isCore && !!scene.isPortal;
      const isCrafter = !!b && !isTile && b.kind === 'crafter';
      // v79: a Core's button opens its screen, which there is something to see on even at top level
      const showUp = !!b && !isTile && b.kind !== 'tower' && (isCore || !upMax) && !isPortalB, showSell = !!b && !isCore;
      h.upBtn.bg.setVisible(showUp); h.upBtn.txt.setVisible(showUp);
      // v70: an upgradable Crafter has four buttons (Craft, Upgrade, Move, Sell), so they are packed tighter
      const tight = isCrafter && showUp;
      [[h.craftBtn, tight ? 693 : 706], [h.upBtn, tight ? 714 : 706], [h.moveBtn, tight ? 735 : 729], [h.sellBtn, tight ? 756 : 752]].forEach(p => {
        p[0].bg.setPosition(962, p[1]).setDisplaySize(104, tight ? 20 : 22); p[0].txt.setPosition(962, p[1]);
      });
      const cDim = isCrafter && b.wrecked ? 0.4 : 1;   // the screen stays closed while wrecked
      h.craftBtn.bg.setVisible(isCrafter).setAlpha(cDim); h.craftBtn.txt.setVisible(isCrafter).setAlpha(cDim);
      h.sellBtn.bg.setVisible(showSell); h.sellBtn.txt.setVisible(showSell);
      const locked = !!(scene.locked && scene.locked());
      const mv = s.moving || null;
      const showMove = !!mv || !!b;
      h.moveBtn.bg.setVisible(showMove); h.moveBtn.txt.setVisible(showMove);
      h.moveBtn.txt.setText(mv ? 'Cancel [Q]' : 'Move [V]');
      h.auto.setVisible(locked);
      const dis = locked ? 0.4 : 1;
      h.upBtn.bg.setAlpha(dis); h.upBtn.txt.setAlpha(dis);
      h.sellBtn.bg.setAlpha(dis); h.sellBtn.txt.setAlpha(dis);
      h.moveBtn.bg.setAlpha(mv ? 1 : dis); h.moveBtn.txt.setAlpha(mv ? 1 : dis);
      if (locked) for (const sl of h.slots) { sl.bg.setAlpha(0.4); sl.icon.setAlpha(0.35); }
      else for (const sl of h.slots) sl.bg.setAlpha(1);
      const isLodge = !!b && b.kind === 'lodge' && !scene.isPortal;
      const showPortal = isPortalB || isPortalCore;
      const why = isPortalB && scene.portalReason ? scene.portalReason() : '';
      const portalY = isPortalCore ? 752 : 706;   // v79: the Portal Core: Upgrade [U] on top, the way back where Sell would be
      h.portalBtn.bg.setPosition(962, portalY).setVisible(showPortal).setAlpha(why ? 0.4 : 1);
      h.portalBtn.txt.setPosition(962, portalY).setVisible(showPortal).setAlpha(why ? 0.5 : 1).setText(isPortalCore ? 'Main base [E]' : 'Enter [E]');
      h.lodgeBtn.bg.setVisible(isLodge).setAlpha(building ? 1 : 0.45);
      h.lodgeBtn.txt.setVisible(isLodge);
      if (isTile) {
        const td = elDef(b.type).tile || {};
        h.title.setText(td.name || elName(b.type));
        const lines = [];
        if (b.kind === 'block') lines.push('HP ' + Math.ceil(b.hp) + ' / ' + b.maxHp +
          (b.maxShield > 0 ? '  Shield ' + Math.round(b.shield || 0) + '/' + Math.round(b.maxShield) : ''));
        { const mt = EL.Hud.mendText(td); if (mt) lines.push(mt); }
        const fire = EL.Hud.fireText(td, b.type);   // v102: says damage, fire, reach and slow in one line
        if (fire) { lines.push(fire); h.spareLine = td.desc || ''; }
        { const sp = EL.Hud.spreadText(td); if (sp) { lines.push(sp); h.spareLine = td.desc || ''; } }   // v99
        if (td.selfShield > 0) lines.push(EL.Hud.selfShieldText(td));
        if (td.filter > 0) lines.push('Filters walkers: +' + Math.round(td.filter * 100) + '% damage for ' + Math.round((td.filterTime || 0) / 100) / 10 + ' s');
        if (td.areaDps > 0 && !fire) { const ar = Math.max(1, Math.round(td.area || 1)); lines.push('Burns walkers within ' + ar + ' cell' + (ar === 1 ? '' : 's') + ': ' + Math.round(td.areaDps * 10) / 10 + ' HP/s' + (td.areaDpsFlyers ? ', flyers too' : '')); }
        if (td.poison > 0 && td.poisonFlyers && td.areaPoison > 0 && td.areaPoison === td.poison) {
          const ap = Math.max(1, Math.round(td.area || 1));
          lines.push('Poisons everything within ' + ap + ' cell' + (ap === 1 ? '' : 's') + ', flyers too: ' + Math.round(td.poison * 10) / 10 + ' HP/s for ' + Math.round((td.poisonTime || 0) / 100) / 10 + ' s' + (td.poisonMiss > 0 ? ', ' + Math.round(td.poisonMiss * 100) + '% miss' : ''));
        } else if (td.poison > 0) {
          lines.push('Poisons walkers' + (td.poisonFlyers ? ' and flyers' : '') + ' on it: ' + Math.round(td.poison * 10) / 10 + ' HP/s for ' + Math.round((td.poisonTime || 0) / 100) / 10 + ' s, ' + Math.round((td.poisonMiss || 0) * 100) + '% miss');
          if (td.areaPoison > 0) { const ap = Math.max(1, Math.round(td.area || 1)); lines.push('Within ' + ap + ' cell' + (ap === 1 ? '' : 's') + ': ' + Math.round(td.areaPoison * 10) / 10 + ' HP/s'); }
        }
        if (b.type === 'radiation') h.spareLine = td.desc || '';   // v99
        if (td.trapBleed > 0) {   // v82: Regolith
          lines.push('Trap, once per wave: ' + (td.trapRange > 0 ? 'a minion within ' + Math.round(td.trapRange) + ' px' : 'a minion on it') + ' sets it off' + (s.trapUsed && s.trapUsed[b.c + ',' + b.r] ? ' (spent until next wave)' : ''));
          lines.push(EL.Hud.trapBleedText(td));
          h.spareLine = td.desc || '';
        }
        if (td.trapStun > 0) {   // v90: Thunder
          const spent = s.trapUsed && s.trapUsed[b.c + ',' + b.r], tr = Math.round(td.trapRange || 0);
          lines.push('Trap, once per wave' + (tr > 0 ? ' (foe within ' + tr + ' px)' : '') + ': stuns all within ' + Math.round(td.trapRadius || 0) + ' px for ' +
            Math.round(td.trapStun / 100) / 10 + ' s, ' + (td.trapFlyers === false ? 'walkers only' : 'flyers too') + (spent ? ' (spent until next wave)' : ''));
          h.spareLine = td.desc || '';
        }
        { const pl = EL.Hud.pullText(td); if (pl) { lines.push(EL.Minions.pullTiles(scene).indexOf(b) < 0 ? 'Not working: only ' + EL.MAGNET.max + ' of these work per base' : pl); h.spareLine = td.desc || ''; } }
        if (td.trapDamage > 0) {
          const spent = s.trapUsed && s.trapUsed[b.c + ',' + b.r];
          const tr = Math.round(td.trapRange || 0);
          if (td.trapScatter > 0) lines.push('Once a wave, ' + (tr > 0 ? 'minion within ' + tr + ' px' : 'minion on it') + ': falls up to ' + cells(td.trapScatter) + ' off, ' + Math.round(td.trapDamage) + ' damage, radius ' + Math.round(td.trapRadius || 0) + ' px, ' + (td.trapFlyers === false ? 'walkers only' : 'flyers too') + (spent ? ' (spent)' : ''));
          else lines.push((b.type === 'lightning' ? 'Strikes' : b.type === 'solarflare' ? 'Flares up' : 'Erupts') + ' once per wave ' + (tr > 0 ? 'when a minion is within ' + tr + ' px' : 'when a minion steps on it') + ': ' + Math.round(td.trapDamage) + ' damage within ' + Math.round(td.trapRadius || 0) + ' px, ' + (td.trapFlyers === false ? 'walkers only' : 'flyers too') + (spent ? ' (spent until next wave)' : ''));
        }
        if (td.discountNeedsFlow && td.discount > 0) lines.push('While flowing: water elements within ' + (td.discountRadius || 1) + ' cell' + ((td.discountRadius || 1) === 1 ? '' : 's') + ' cost ' + Math.round(td.discount * 100) + '% less');
        if (td.shield > 0) lines.push('Shields touching structures: +' + Math.round(td.shield));
        // v77: the lines above already say what these tiles do, so the description goes first when the panel is full
        if (td.mend > 0 || td.selfShield > 0 || td.trapScatter > 0 || td.areaDpsFlyers || td.hypnoKeep || td.lureFlyers ||   // v83
          (td.energy > 0 && td.slow > 0) || (td.flow && td.poison > 0)) h.spareLine = td.desc || '';
        lines.push(td.desc || '');
        const sm = EL.Hud.tileSummary(td);
        if (elDef(b.type).compound && sm && !(td.spreadDps > 0) && !fire) lines.push(sm);
        const pt = EL.Hud.pushText(td); if (pt) lines.push(pt);
        const bt = [EL.Hud.blindText(td), EL.Hud.stunText(td)].filter(Boolean).join(', '); if (bt) lines.push(bt);
        if (td.ghostEvery > 0 || td.summonOnly || td.stun > 0) h.spareLine = td.desc || '';   // v87: said by their own lines below
        const xt = EL.Hud.extraText(td, b.type, b, s); if (xt) lines.push(xt);
        if (mapOnly(scene, b.type)) lines.push(mapOnlyText(b.type));
        else if (s.pick && s.pick.cat === 'element') { lines.push(EL.Hud.tileCombineText(scene, s.pick.type, b)); combineWarn = EL.Hud.lastCombineWarn; }
        const refund = Math.floor(b.spentPower || 0);
        const owed = Math.ceil(s.powerDebt || 0);
        const ar = EL.Elements.gonePlan ? EL.Elements.gonePlan(scene, b).around : 0, net = refund - ar;   // v75
        const sg = n => (n < 0 ? '-' + (-n) : '+' + n);
        lines.push(ar ? 'Remove [X]: ' + sg(net) + ' EP (refund ' + refund + ', tiles around ' + sg(-ar) + ')'
          : 'Remove [X]: +' + refund + ' EP (full refund)' + (owed > 0 ? ', pays debt' : ''));
        h.info.setText(lines.join('\n'));
        h.sellBtn.txt.setText('Remove ' + sg(net) + ' EP [X]');
      } else if (b) {
        const unattuned = b.kind === 'tower' && !b.form;
        const name = b.form ? b.form.name : unattuned ? 'Mage Tower (no element)' : stName(scene, b);
        h.title.setText(name + (b.kind === 'tower' ? '' : '  Lv ' + b.level));
        // v68: the shield shares the HP line (with Opal every structure has one, and the panel has no line to spare)
        const lines = ['HP ' + Math.ceil(b.hp) + ' / ' + b.maxHp +
          (b.maxShield > 0 ? '  Shield ' + Math.round(b.shield || 0) + '/' + Math.round(b.maxShield) : '')];
        if (b.floating) lines.push('Only flyers can reach it');
        if (b.wrecked && !isPortalB) lines.push('Wrecked: repairs between waves (' + Math.floor(Math.max(0, b.hp) / Math.max(1, b.maxHp) * 100) + '%)');
        if (b.kind === 'tower') {
          if (b.form) {
            let st = null, devours = false;
            try { st = EL.Towers.stats(b); } catch (e) { st = null; }
            const fe = b.form.element || b.element, fd = elDef(fe);
            const next = el => EL.Hud.inertNext(el, scene);
            const gh = EL.Hud.ghostText(st && st.ghostEvery > 0 ? st : b.form);   // v87: sends ghosts, fires nothing
            if (b.form.inert) {
              lines.push('Unfinished — does not attack');
              const nx = next(fe);
              if (nx) lines.push('Can become: ' + nx);
            } else if (gh) {
              lines.push(gh);
              devours = true;   // no damage, so no match-up or push lines
            } else if (((st && st.devour != null ? st.devour : b.form.devour) || 0) > 0) {
              // v71: fires nothing, so no damage or rate lines
              const dv = (st && st.devour != null) ? st.devour : b.form.devour;
              const rg = (st && st.range) || b.form.range || 0;
              const prey = b.devourTarget;
              lines.push('Grabs one enemy: ' + num(dv) + ' HP/s  Range ' + Math.round(rg));
              lines.push(prey && !prey.dead && prey.hp > 0 ? 'Eating: ' + ((prey.def && prey.def.name) || prey.name || 'an enemy') : 'Holds it until it is dead');
              devours = true;
            } else if (st && st.cloud) {
              const cAir = b.form.hitsAir != null ? b.form.hitsAir : st.hitsAir;
              const cp = st.poison != null ? st.poison : b.form.poison;
              const brief = fe === 'radiation' && !(st.poisonMiss > 0) && st.poisonTime > 0;   // v99: how long goes on the same line
              if (cp > 0) lines.push('Poison cloud: ' + Math.round(cp * 10) / 10 + ' HP/s' + (brief ? ' for ' + Math.round(st.poisonTime / 100) / 10 + ' s' : '') + ' within ' + Math.round(st.range) + (cAir ? ', flyers too' : ''));
              else lines.push('Cloud: all foes within ' + Math.round(st.range) + (cAir ? ', flyers too' : ''));
              if (st.auraBlind > 0) lines.push('Blinds for ' + (st.auraBlind / 1000) + ' s' + (cAir ? '' : ' (not flyers)'));
            } else if (st && st.beam > 0) {
              lines.push('Beam ' + num(st.beam) + '/s  Range ' + Math.round(st.range));
              const nx = fd.compound ? '' : next(fe);
              if (nx) lines.push('Can become: ' + nx);
            } else if (st && st.aura > 0) {
              const slow = st.slow != null ? st.slow : b.form.slow;   // v99: Swelter
              const burns = EL.Hud.auraBurnText(Object.assign({}, b.form, st));   // v102: Firestorm
              if (burns) lines.push('All within ' + Math.round(st.range) + ': ' + burns);
              else lines.push((fe === 'swelter' ? 'Swelter: ' : 'Sandstorm: ') + num(st.aura) + ' dmg/s' + (slow > 0 ? ', slows ' + Math.round(slow * 100) + '%,' : ' to') + ' all foes within ' + Math.round(st.range));
              if (st.auraBlind > 0) lines.push('Blinds for ' + (st.auraBlind / 1000) + ' s' + ((b.form.hitsAir != null ? b.form.hitsAir : st.hitsAir) ? '' : ' (not flyers)'));
              if (fe !== 'swelter' && !burns) lines.push('Range ' + Math.round(st.range));   // v99: Swelter's line says it
              const nx = next(fe);
              if (nx) lines.push('Can become: ' + nx);
            } else if (st) {
              const o = Object.assign({}, b.form, st), at = EL.Hud.attackText(o);   // v90: st.rate has the Crafter's attack speed
              if (at) { lines.push(at); h.spareLine = 'Also placeable on the map'; }
              else {
                lines.push('Damage ' + num(st.damage) + '  Range ' + Math.round(st.range));
                const sn = EL.Hud.stunText(o); if (sn) lines.push(sn);
              }
              const nx = fd.compound ? '' : next(fe);
              if (nx) lines.push('Can become: ' + nx);
            }
            { const ab = EL.Hud.aetherText(st && st.aetherBonus > 0 ? st : b.form); if (ab) { lines.push(ab); h.spareLine = 'Also placeable on the map'; } }
            if (fd.compound && fd.recipe && (!devours || gh)) lines.push('Recipe: ' + elName(fd.recipe[0]) + ' + ' + elName(fd.recipe[1]));
            { const cf = (st && st.confuse != null) ? st.confuse : b.form.confuse, ct = (st && st.confuseTime != null) ? st.confuseTime : b.form.confuseTime; if (cf > 0) lines.push('Turns foes around: ' + Math.round(cf * 100) + '% per hit, ' + ((ct || 0) / 1000) + ' s'); }
            { const hy = EL.Hud.hypnoText({ hypno: (st && st.hypno != null) ? st.hypno : b.form.hypno }); if (hy) lines.push(hy); }
            if (!devours) lines.push(EL.Hud.matchText(fe));   // devour ignores match-ups
            const bl = EL.Hud.bleedText(st && st.bleed > 0 ? Object.assign({}, b.form, { bleed: st.bleed, bleedTime: st.bleedTime != null ? st.bleedTime : b.form.bleedTime, bleedStacks: st.bleedStacks != null ? st.bleedStacks : b.form.bleedStacks }) : b.form); if (bl) lines.push(bl);
            { const fl = (st && st.filter != null ? st.filter : b.form.filter) || 0, ft = (st && st.filterTime != null ? st.filterTime : b.form.filterTime) || 0; if (fl > 0) lines.push('Filters +' + Math.round(fl * 100) + '% for ' + Math.round(ft / 100) / 10 + ' s'); }
            { const pz = (st && st.poison != null ? st.poison : b.form.poison) || 0;
              if (pz > 0 && st && st.cloud && fe === 'radiation' && !(st.poisonMiss > 0) && st.poisonTime > 0) {
                // v99: said on the cloud line
              } else if (pz > 0 && st && st.cloud) {
                const pm = (st.poisonMiss != null ? st.poisonMiss : b.form.poisonMiss) || 0, pTm = (st.poisonTime != null ? st.poisonTime : b.form.poisonTime) || 0;
                lines.push('Poison lasts ' + Math.round(pTm / 100) / 10 + ' s' + (pm > 0 ? ', ' + Math.round(pm * 100) + '% miss' : ''));
              } else if (pz > 0) {
                const pm = (st && st.poisonMiss != null ? st.poisonMiss : b.form.poisonMiss) || 0, pTm = (st && st.poisonTime != null ? st.poisonTime : b.form.poisonTime) || 0;
                lines.push('Poisons: ' + Math.round(pz * 10) / 10 + ' HP/s for ' + Math.round(pTm / 100) / 10 + ' s, ' + Math.round(pm * 100) + '% miss');
              } }
            if ((fe === 'blaze' || fe === 'hellfire') && st) {   // v99: on the damage line
              const bn = EL.Hud.burnText(Object.assign({}, b.form, st)), i = lines.findIndex(l => l.indexOf('Damage ') === 0);
              if (bn && i >= 0) lines[i] += '  ' + bn.replace('Burns foes:', 'Burns');
            }
            const pt = EL.Hud.pushText(b.form); if (pt) lines.push(pt);
            if (fd.tile && (!devours || gh)) lines.push('Also placeable on the map');
            if (s.pick && s.pick.cat === 'element') { lines.push(EL.Hud.towerCombineText(scene, fe, s.pick.type, b)); combineWarn = EL.Hud.lastCombineWarn; }
          } else {
            let wa = null;
            try { wa = EL.Towers.stats(b); } catch (e) { wa = null; }   // v69: with Blowtorch / Stardust
            if (wa && wa.damage) lines.push('Weak bolt: Damage ' + num(wa.damage) + '  Range ' + Math.round(wa.range));
            lines.push('Pick an element and click this tower to make it stronger');
          }
        } else if (isPortalCore) {
          const pe = portalEl(scene), opts = portalPicks(scene);
          if (pe) {
            lines.push('Element: ' + elName(pe));
            lines.push(portalUnlocks(scene, pe));
          } else if (opts.length) {
            lines.push('Upgrade [U] to add ' + EL.Hud.listOr(opts.map(elName)) + ' (' + portalPrice() + ' EM)');
            lines.push('Both bases get its minion and recipes');
          } else lines.push('Leads back to your main base.');
        } else if (isPortalB) {
          lines.push(why || 'Leads to your secondary base.');
          const pe = portalEl(scene);
          if (pe) lines.push('Portal Core element: ' + elName(pe));
        } else if (isCrafter) {
          lines.push(...EL.Hud.crafterLines(scene, b));
          if ((b.level || 1) < 2 && !upMax && !b.wrecked) {
            const why2 = upInfo(scene, b).blocked;
            lines.push(!hasThirds(scene) ? 'No third-element recipes for this Core yet'
              : why2 ? 'Level 2 (third element): ' + why2.charAt(0).toLowerCase() + why2.slice(1) : 'Level 2 takes a third element');
          }
        } else if (b.kind === 'lodge' && scene.isPortal) {
          lines.push('It has nothing to do here yet.');
        } else if (isCore) {
          const u0 = upInfo(scene, b);
          lines.push('Tower limit ' + S.towerLimit(scene));
          if (b.element) lines.push('Type: ' + elName(b.element));
          let opts = [];
          try { opts = EL.Elements.coreOptions(scene) || []; } catch (e) { opts = []; }
          if (opts.length) lines.push('Upgrade [U]: see what it can become');
          else lines.push(b.level >= 5 || !b.element ? 'Top level: this Core cannot be upgraded further' : 'Top level for a ' + elName(b.element) + ' Core');
        } else {
          const lt = EL.Hud.limitText(scene, b.type || b.def.kind);
          if (b.kind === 'lodge') {
            const SM = EL.SUMMON || {};
            let te = 0;
            try { te = (EL.Summoner && EL.Summoner.tileEnergy && Math.round(EL.Summoner.tileEnergy(s))) || 0; } catch (e) { te = 0; }
            // v61: three lines fit above the Summon / Raid button, so all Lodges' raid total goes on the energy line.
            const ls = (EL.Summoner && EL.Summoner.lodges) ? EL.Summoner.lodges(s) : [];
            let tot = 0;
            if (ls.length > 1) { try { tot = EL.Summoner.raidEnergy(s); } catch (e) { tot = 0; } }
            // v64: with the Summoner energy multiplier (Manna), like the raid total already has
            const em = (EL.Summoner && EL.Summoner.energyMult && EL.Summoner.energyMult(scene)) || 1;
            const def = lodgeEnergy(s, b, 'defence'), dm = Math.round(def * em), tm = Math.round((def + te) * em) - dm;
            lines.push('Defence ' + dm + (tm > 0 ? ' + ' + tm + ' (tiles)' : '') +
              '  Raid ' + Math.round(lodgeEnergy(s, b, 'attack') * em) + (tot > 0 ? ' (all ' + ls.length + ': ' + tot + ')' : '') + ' energy');
            lines.push('Army: ' + EL.Hud.armyText(s.army || SM.defaultArmy || []));
          } else {
            lines.push(EL.Hud.structDesc(b.type || b.def.kind, b.def, scene, b));
            if (lt) lines.push(lt);
          }
          const uiN = S.upgradeInfo(scene, b) || {}, canUp = !uiN.max && !uiN.blocked;
          const gr = b.def.grant && b.def.grant[b.level];
          if (gr && canUp) lines.push('Upgrade: +' + (b.kind === 'conduit' ? S.grantPreview(scene, b) : gr) + ' Power');
          const mr = b.def.matterRate;
          if (mr && b.kind === 'generator') {
            const now = genRateOf(scene, b), base = mr[b.level - 1] || 0;   // v103: a Thermal Generator gives more
            lines.push('+' + rate2(now) + ' Matter/s (level ' + b.level + ')');
            if (mr[b.level] != null && canUp) lines.push('Next level: +' + rate2(mr[b.level] * (base > 0 ? now / base : 1)) + ' Matter/s');
          }
        }
        h.info.setText(lines.join('\n'));

        const u = upInfo(scene, b);
        let ut;
        const price2 = isCrafter && b.def.upgradeMatter ? b.def.upgradeMatter[(b.level || 1) - 1] : null;
        if (isCore) ut = EL.Elements.coreOptions(scene).length ? 'Upgrade [U]' : 'View Core [U]';
        else if (b.wrecked) ut = 'Repair it first';
        else if (isCrafter && u.blocked) ut = price2 + ' EM [U]';   // the panel line says why not yet
        else if (u.max) ut = 'Max level';
        else if (u.blocked) ut = 'Locked';
        else ut = (u.matter != null && isFinite(u.matter) ? u.matter : 0) + ' EM [U]';
        if (u.blocked && b.kind !== 'lodge' && !scene.isPortal && !isPortalB && !isCrafter &&
          !(b.form && (b.form.ghostEvery > 0 || b.form.aetherBonus > 0))) lines.push(u.blocked);   // v87: no room for it
        h.info.setText(lines.join('\n'));
        h.upBtn.txt.setText(ut);
        h.upBtn.txt.setColor(!isCore && u.matter != null && s.matter < u.matter ? RED : '#ffffff');
        if (isCrafter && u.blocked) { h.upBtn.bg.setAlpha(0.4); h.upBtn.txt.setAlpha(0.6); }
        if (showSell) {
          let sp = null;
          try { sp = S.sellPreview ? S.sellPreview(scene, b) : null; } catch (e) { sp = null; }
          if (!sp) { const sv = S.sellValue(b) || {}; sp = { matter: sv.matter || 0, power: 0, capped: false }; }
          let label = 'Sell +' + (sp.matter || 0) + (sp.capped ? ' (cap)' : ' EM') + ' [X]';
          if (b.kind === 'tower' && sp.power > 0) {
            label = 'Sell +' + (sp.matter || 0) + ' EM +' + Math.round(sp.power) + ' EP [X]';
            lines.push('Selling refunds ' + Math.round(sp.power) + ' EP (100%)' + ((sp.matter || 0) > 0 ? ' and ' + (sp.matter || 0) + ' EM' : ''));
            h.info.setText(lines.join('\n'));
          } else if (sp.power < 0) {
            const take = Math.round(-sp.power);
            label = 'Sell -' + take + ' EP [X]';
            if (take > s.power) label = 'Sell: owe ' + Math.ceil(take - s.power) + ' EP [X]';
          }
          h.sellBtn.txt.setText(label);
        }
      } else if (s.pick && s.pick.cat === 'structure') {
        const d = EL.STRUCTURES[s.pick.type];
        h.title.setText(stName(scene, s.pick.type) + '  ' + stCost(d) + ' EM');
        const lt = EL.Hud.limitText(scene, s.pick.type);
        h.info.setText(EL.Hud.structDesc(s.pick.type, d, scene) + (lt ? '\n' + lt : '') + '\nClick an empty tile or Enter to build');
      } else if (s.pick && s.pick.cat === 'element') {
        const el = s.pick.type;
        const tile = elDef(el).tile;
        const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '.' : t;
        const cur0 = s.cursor && S.at(scene, s.cursor.c, s.cursor.r);
        const curCore = s.cursor && S.at(scene, s.cursor.c, s.cursor.r);
        if (curCore && curCore.kind === 'core') {   // v79: elements are chosen on the Core screen
          h.title.setText(elName(el) + ' on the ' + (scene.isPortal ? 'Portal Core' : 'Core'));
          h.info.setText('Select the Core, then Upgrade [U]\nto add an element to it.');
          onCore = true;
        } else if (mapOnly(scene, el)) {
          const ec = EL.Hud.elCosts(scene, el, curCore).tile || { power: elDef(el).tile && elDef(el).tile.power };
          h.title.setText(elName(el) + ' - tile ' + ec.power + ' EP');
          h.info.setText(mapOnlyText(el) + '\n' + cut((tile && tile.desc) || '', 76) + '\nTap an empty cell or Enter to place');
        } else if (cur0 && cur0.category === 'element') {
          h.title.setText(elName(el) + ' on ' + ((elDef(cur0.type).tile || {}).name || elName(cur0.type)));
          h.info.setText(EL.Hud.tileCombineText(scene, el, cur0)); combineWarn = EL.Hud.lastCombineWarn;
        } else if (tile) {
          const ecs = EL.Hud.elCosts(scene, el, curCore);
          const ec = ecs.st;
          const noTower = !(EL.MAGE_FORMS && EL.MAGE_FORMS[el]);   // v91: the Core's own element (Grass, Farm...)
          h.title.setText(elName(el) + ' - tile ' + ecs.tile.power + (noTower ? '' : ' | tower ' + ec.power) + ' EP');
          const dt = el === 'plasma' && ecs.tile.source === 'plasma' ? '' : EL.Hud.discText(ecs.tile.discount > 0 ? ecs.tile : ec);   // v102: its own line says the 30%
          const pt = [dt,EL.Hud.pushText(tile), EL.Hud.blindText(tile), EL.Hud.stunText(tile), EL.Hud.fakeText(tile), EL.Hud.hypnoText(tile), EL.Hud.boostText(tile), EL.Hud.stickText(tile), tile.poison > 0 && el !== 'radiation' ? (tile.poisonFlyers ? 'Poisons flyers too' : 'Poisons walkers') : ''].filter(Boolean).join(' \u2022 ');
          const nt = EL.Hud.newTileText(tile, el);   // v77: said instead of the description
          h.info.setText(cut(EL.Hud.matchText(el), 38) + '\n' + (nt || cut(tile.desc || '', 38)) +
            (pt ? '\n' + pt : '') + (noTower ? '\nEmpty cell: tile - element tile: combine' : '\nMage Tower: add - empty cell: tile'));
        } else {
          const ecs = EL.Hud.elCosts(scene, el, curCore), ec = ecs.st;
          h.title.setText(elName(el) + ' - tile ' + ecs.tile.power + ' | tower ' + ec.power + ' EP' + (ec.discount > 0 ? '  ' + EL.Hud.discText(ec) : ''));
          let more = '\nAdd it to a Mage Tower or an element tile\n(it has no tile of its own)';
          const aura = EL.Hud.auraText(EL.MAGE_FORMS && EL.MAGE_FORMS[el]);   // v99: Swelter
          if (aura) more = '\n' + aura + '\nAdd it to a Mage Tower or an element tile';
          const cur = s.cursor && S.at(scene, s.cursor.c, s.cursor.r);
          if (cur && cur.kind === 'tower' && cur.form) {
            more = '\n' + EL.Hud.towerCombineText(scene, cur.form.element || cur.element, el, cur); combineWarn = EL.Hud.lastCombineWarn;
          }
          h.info.setText(EL.Hud.matchText(el) + more);
        }
      } else if (scene.isPortal) {
        const n = structOrder(scene).length + elemOrder(scene).length;
        h.title.setText(baseName(scene));
        const opts = portalEl(scene) ? [] : portalPicks(scene);
        h.info.setText('Nothing attacks here. Pick with ' + keyText(n) + ' or tap, then click a tile. E: main base.' +
          (opts.length ? '\nSelect the Portal Core to add ' + EL.Hud.listOr(opts.map(elName)) + ' (' + portalPrice() + ' EM)' : ''));
      } else {
        h.title.setText(wi.ok ? 'Wave: ' + wi.name + ' (click: next)' : 'No wave available');
        h.info.setText(wi.sub + '\nElements (EP) are infused into Mage Towers.\nPick with ' + keyText(structOrder(scene).length + elemOrder(scene).length) + ', then click a tile. Space calls the wave.');
      }
      const pk = s.pick && s.pick.cat === 'element' ? s.pick.type : null;
      const wn = pk && !onCore && EL.Hud.allowedReason(scene, pk);
      if (wn && h.info.text.indexOf(wn) < 0) h.info.setText(h.info.text + '\n' + wn);
      h.info.setColor(wn || combineWarn ? WARN : '#c9d0ee');
      for (const bt of [h.upBtn, h.sellBtn, h.moveBtn, h.portalBtn, h.craftBtn]) {
        if (!bt.txt.visible) continue;
        let fs = 12; bt.txt.setFontSize(fs);
        while (bt.txt.width > 100 && fs > 7) { fs--; bt.txt.setFontSize(fs); }
      }
      if (mv) {
        const mn = mv.category === 'element' ? ((elDef(mv.type).tile || {}).name || elName(mv.type)) :
          (mv.form ? mv.form.name : mv.def ? stName(scene, mv) : 'structure');
        h.title.setText('Moving ' + mn);
        const mvTile = mv.category === 'element' && (mv.kind === 'terrain' || mv.kind === 'block');
        const over = mvTile && s.cursor ? S.at(scene, s.cursor.c, s.cursor.r) : null;
        const only = mvTile && mapOnly(scene, mv.type);
        const tt = !only && over && over.kind === 'tower' ? EL.Hud.tileToTowerText(scene, mv, over) : null;
        if (tt) h.info.setText(tt.text).setColor(tt.warn ? WARN : '#c9d0ee');
        else h.info.setText('Moving ' + mn + ': tap a free spot (Q cancels)' + (mvTile && !only ? '\nDrop it on an element tile or a Mage Tower to combine them' : '')).setColor('#c9d0ee');
      }
      EL.Hud.fitInfo(h);
    },

    // Matter/s from living Generators (sum of matterRate[level-1])
    matterRate(scene) {
      const S = EL.Structures;
      if (S && S.matterRate) return S.matterRate(scene) || 0;
      const r = EL.MATTER_RATE;
      return Array.isArray(r) ? (r[(S && S.coreLevel ? S.coreLevel(scene) : 1) - 1] || 0) : (r || 0);
    },
    generatorRate(scene) {
      let t = 0;
      for (const b of (scene.state.structures || [])) {
        if (b && b.kind === 'generator' && !b.dead && b.def && b.def.matterRate) t += genRateOf(scene, b);
      }
      return t;
    },

    // { n, max } for a structure type, or null when the API is missing
    limitOf(scene, type) {
      const S = EL.Structures;
      const sd = EL.STRUCTURES && EL.STRUCTURES[type];
      if (S && sd && sd.kind === 'tower' && S.towerCount && S.towerLimit) {
        const own = S.limit ? S.limit(scene, type) : null, tl = S.towerLimit(scene);
        return { n: S.towerCount(scene), max: own == null ? tl : Math.min(own, tl) };
      }
      if (!S || !S.limit || !S.count) return null;
      const max = S.limit(scene, type);
      if (max == null) return null;
      return { n: S.count(scene, type), max };
    },

    limitText(scene, type) {
      const l = EL.Hud.limitOf(scene, type);
      const d = EL.STRUCTURES[type] || {};
      const nm = type === 'mage' ? 'Towers' : (((type === 'lodge' || type === 'conduit' || type === 'generator') && stName(scene, type)) || d.name || type).replace('Elemental ', '').replace(/y$/, 'ie') + 's';
      return l ? nm + ' ' + l.n + '/' + l.max : '';
    },

    atLimit(scene, type) {
      const l = EL.Hud.limitOf(scene, type);
      return !!l && l.n >= l.max;
    },

    // v65: the selected Crafter's panel lines: empty, picked or locked, wrecked, or during a wave
    crafterLines(scene, b) {
      const C = EL.Crafter;
      if (!C || !C.recipes(scene).length) return ['Nothing to craft for this Core yet'];
      const wave = scene.state.phase !== 'build';
      const r = C.choice(scene), on = C.active(scene), third = C.third(scene);
      if (on) {
        const head = on.name + ' (locked): ' + craftShort(on);
        // v70: a level 2 Crafter can still take a third element on top of a locked result
        if (hasThirds(scene) && !C.isFull(scene) && !b.wrecked) {
          return [head, !third ? 'Third element slot free [C]' : r ? 'Picked: ' + r.name + ' (not locked)'
            : C.barred(scene) ? 'Third element: another Core\'s recipe' : 'That third element makes nothing'];
        }
        return [head, b.wrecked ? 'Still working; selling loses it' : 'Selling the Crafter loses it'];
      }
      const barred = C.barred(scene);   // v94: another Core type's recipe
      const only = barred ? 'Only ' + (/^[aeiou]/i.test(elName(barred.only)) ? 'an ' : 'a ') + elName(barred.only) + ' Core can make it' : '';
      if (!r && third) return [only || 'These elements make nothing', b.wrecked ? 'Repair it first' : 'Pick others [C]'];
      if (r) return ['Picked: ' + r.name + ' (not locked)', b.wrecked ? 'Repair it, then lock [C]' : wave ? 'No effect. Lock after the wave' : 'No effect until locked'];
      if (b.wrecked) return ['Empty: repair it first'];
      return [wave ? 'Empty: pick now, lock after the wave [C]' : 'Empty: pick what to make [C]'];
    },

    // description lines for a structure type (no Power/s wording)
    structDesc(type, d, scene, b) {
      const away = !!(scene && scene.isPortal);   // v63: one level, no raiders
      if (away && type === 'lodge') return 'It has nothing to do here yet.';
      if (type === 'lodge') {
        const hs = scene && !scene.isRaid && EL.Crafter && EL.Crafter.value(scene, 'homestead', null);
        if (hs) return 'Summons your army [L]. ' + Math.round((d.hp || 0) * hs.hp) + ' HP, ' + Math.round((hs.energy - 1) * 100) + '% more energy.\nWalkers cannot cross it';
      }
      if (type === 'conduit') {
        return '+' + EL.Structures.grantPreview(scene) + ' Power when built' + (away ? '' : '; each upgrade grants more Power');
      }
      if (type === 'cistern') {
        // one level of a placed Cistern, or of a new one (a Sky Cistern while Aerosol is active)
        const S = EL.Structures, n = Math.round(S.storeOf(scene, b || type)), floating = S.isSky(scene, b || type);
        const head = b && b.level > 1 ? '+' + n * b.level + ' Matter storage (' + n + ' per level)' : '+' + n + ' Matter storage' + (away ? '' : ' per level');
        if (away) return head;
        // a placed Sky Cistern already says who reaches it
        if (floating) return head + (b ? '\nFlying thieves still steal from it' : '\nOnly flyers can reach it (thieves too)');
        return head + '\nGust Wisps and Fire Ghosts steal Matter from it\n(or from the Core if no Cistern), in raids too';
      }
      return d.desc || '';
    },

    // warning reason when a compound element is not allowed, else ''
    allowedReason(scene, el) {
      const E = EL.Elements;
      if (!E || !E.allowed) return '';
      const r = E.allowed(scene, el);
      return typeof r === 'string' ? r : '';
    },

    fitInfo(h) {
      h.title.setFontSize(h.title.text.length > 24 ? 13 : 15);
      h.info.setFontSize(12);
      const spare = h.spareLine; h.spareLine = '';
      if (spare) {
        if (h.info.height > 52) h.info.setFontSize(11);
        if (h.info.height > 52) h.info.setText(h.info.text.split('\n').filter(l => l !== spare).join('\n'));
        h.info.setFontSize(12);
      }
      if (h.info.height > 52) h.info.setFontSize(11);
      if (h.info.height > 52) h.info.setFontSize(10);
      if (h.info.height > 52) { h.info.setFontSize(9).setLineSpacing(0); }
      else h.info.setLineSpacing(1);
      // v99: a tower panel that still runs off the screen loses its filler lines
      for (const fill of ['Towers grow through elements, not levels', 'Also placeable on the map']) {
        if (h.info.height > 52) h.info.setText(h.info.text.split('\n').filter(l => l !== fill).join('\n'));
      }
      if (h.lodgeBtn && h.lodgeBtn.bg.visible) h.info.setFontSize(9).setLineSpacing(0);
    },

    combineText(have, add, scene, target) {
      const c = EL.Tech && EL.Tech.combine ? EL.Tech.combine(have, add) : null;
      if (!c) return 'No recipe';
      const ec = EL.Hud.elCost(scene, add, target, c);
      return 'Combine: ' + elName(c) + ' (' + ec.power + ' EP)' + (ec.discount > 0 ? ' ' + EL.Hud.discText(ec) : '');
    },

    // { power, discount, source } for placing/infusing element `el` at `target` (structure or {c,r}).
    // optional resultId: the combine result, so auras that count the result discount it too
    elCost(scene, el, target, resultId) {
      const base = { power: elCost(el), discount: 0, source: '' };
      try {
        if (scene && EL.Elements && EL.Elements.cost) {
          const r = resultId ? EL.Elements.cost(scene, el, target || null, resultId) : EL.Elements.cost(scene, el, target || null);
          if (r && typeof r === 'object' && r.power != null) return { power: r.power, discount: r.discount || 0, source: r.source || '' };
        }
      } catch (e) { /* fall back to the base cost */ }
      return base;
    },

    // separate prices: st = into a Mage Tower (the one under the cursor, if any), tile = on the cursor cell
    elCosts(scene, el, cell) {
      const s = scene.state;
      const cur = cell && cell.kind === 'tower' ? cell : null;
      // combine result when the cursor is over an element tile or an infused tower
      let res = null;
      try {
        const have = cell && cell.category === 'element' ? cell.type : (cur && cur.kind === 'tower' && cur.form ? (cur.form.element || cur.element) : null);
        if (have && EL.Tech && EL.Tech.combine) res = EL.Tech.combine(have, el) || null;
      } catch (e) { res = null; }
      const st = EL.Hud.elCost(scene, el, cur || { kind: 'tower' }, cur ? res : null);
      const c = cell && cell.c != null ? { c: cell.c, r: cell.r } : (s.cursor ? { c: s.cursor.c, r: s.cursor.r } : null);
      // an element without a tile of its own (Aether) can still be added to another tile
      const tile = EL.Hud.elCost(scene, el, c || { c: -1, r: -1 }, cell && cell.category === 'element' ? res : null);
      return { st, tile };
    },

    // apply a cost's discount fraction to another base price (e.g. the tile price)
    discounted(basePower, ec) {
      return ec && ec.discount > 0 ? Math.max(1, Math.round(basePower * (1 - ec.discount))) : basePower;
    },

    // '-30% (Water Spring)' or ''
    discText(ec) {
      if (!ec || !(ec.discount > 0)) return '';
      return '-' + Math.round(ec.discount * 100) + '%' + (ec.source ? ' (' + elName(ec.source) + ')' : '');
    },

    // 'slime x2, imp'
    armyText(list) {
      if (!list || !list.length) return 'empty';
      const out = [];
      list.forEach(t => { const l = out[out.length - 1]; if (l && l.t === t) l.n++; else out.push({ t, n: 1 }); });
      return out.map(o => o.t + (o.n > 1 ? ' x' + o.n : '')).join(', ');
    },

    // lowest Core level at which a structure type may be built (from its limit table)
    minCoreLevel(type) {
      const d = EL.STRUCTURES && EL.STRUCTURES[type];
      const lim = d && Array.isArray(d.limit) ? d.limit : null;
      if (lim) { const i = lim.findIndex(n => n > 0); if (i >= 0) return i + 1; }
      return type === 'crafter' ? 4 : 2;
    },

    // structure limit for the current Core level (number) or null
    limitMax(scene, type) {
      const l = EL.Hud.limitOf(scene, type);
      return l ? l.max : null;
    },

    // Recipe line for combining `have` + `add` on `target`: "Water + Fire \u2192 Steam Mage Tower \u2014 45 EP".
    // Sets EL.Hud.lastCombineWarn when the line is a problem (shown in amber).
    combineLine(scene, have, add, target, isTile) {
      const H = EL.Hud, E = EL.Elements;
      H.lastCombineWarn = true;
      const c = EL.Tech && EL.Tech.combine ? EL.Tech.combine(have, add) : null;
      const only = mapOnly(scene, have) ? have : mapOnly(scene, add) ? add : null;
      if (only) return mapOnlyText(only);
      if (!c || !EL.ELEMENT_DEFS[c]) return 'No recipe for ' + elName(have) + ' + ' + elName(add);
      const al = E && E.allowed ? E.allowed(scene, c) : true;
      if (al !== true) return String(al);
      let name;
      if (isTile) {
        const td = elDef(c).tile;
        if (!td) return elName(c) + ' has no map tile';
        const r = E && E.canCombineTile ? E.canCombineTile(scene, add, target) : true;
        if (r !== true) return String(r);
        name = td.name || elName(c);
      } else {
        const f = EL.MAGE_FORMS && EL.MAGE_FORMS[c];
        if (E && E.tileOnlyPair && E.tileOnlyPair(have, add)) return elName(have) + ' + ' + elName(add) + ' works on the map only';
        if (!f) return elName(c) + ' cannot go in a tower';
        name = f.name || (elName(c) + ' Mage Tower');
      }
      const ec = H.elCost(scene, add, target, c), have$ = Math.floor(scene.state.power);
      // v76: a discount tile made or replaced here changes the prices of the tiles around it
      const ar = isTile && E.combineAround ? E.combineAround(scene, add, target, c, ec.power).pay : 0, due = ec.power + ar;
      const line = elName(have) + ' + ' + elName(add) + ' \u2192 ' + name + ' \u2014 ' + ec.power + ' EP' +
        (ec.discount > 0 ? ' ' + H.discText(ec) : '') +
        (ar ? '\nTiles around: ' + (ar > 0 ? '+' + ar : ar) + ' EP, total ' + (due < 0 ? -due + ' EP back' : due + ' EP') : '');
      if (have$ < due) return line + '\nNeed ' + due + ' EP (you have ' + have$ + ')';
      H.lastCombineWarn = false;
      return line;
    },

    // "Earth → Gravel, Fire → Glass": recipes (main and alt) containing `el` whose result has a tower
    // with `scene` in the secondary base: only what can be made there
    inertNext(el, scene) {
      const out = [], seen = {};
      let defs = [];
      try { defs = EL.Tech && EL.Tech.list ? EL.Tech.list() : []; } catch (e) { defs = []; }
      for (const d of defs) {
        if (!d.recipe || !d.tower) continue;
        if (scene && scene.isPortal && EL.Elements.allowed(scene, d.id) !== true) continue;
        for (const p of [d.recipe].concat(d.alt || [])) {
          if (!p || p.indexOf(el) < 0) continue;
          const other = p[0] === el ? p[1] : p[0];
          const E = EL.Elements;
          if (E && E.tileOnlyPair && E.tileOnlyPair(el, other)) continue;
          const t = elName(other) + ' → ' + (d.name || elName(d.id));
          if (!seen[t]) { seen[t] = 1; out.push(t); }
        }
      }
      return out.join(', ');
    },

    tileCombineText(scene, el, tile) { return EL.Hud.combineLine(scene, tile.type, el, tile, true); },

    towerCombineText(scene, have, add, b) { return EL.Hud.combineLine(scene, have, add, b, false); },

    // { text, warn } for dragging element tile `moved` onto Mage Tower `tower`, or null without the API
    tileToTowerText(scene, moved, tower) {
      const E = EL.Elements;
      if (!E || !E.planTower) return null;
      const p = E.planTower(scene, moved, tower);
      if (!p) return null;
      if (typeof p === 'string') return { text: p, warn: true };
      const f = EL.MAGE_FORMS && EL.MAGE_FORMS[p.target];
      const lines = [((f && f.name) || (elName(p.target) + ' Mage Tower')) + ': tower price ' + p.price + ' EP',
        '- ' + p.credit + ' EP paid for the tile = ' + (p.pay > 0 ? p.pay + ' EP' : p.pay < 0 ? -p.pay + ' EP back' : 'free')];
      const dt = EL.Hud.discText({ discount: p.discount, source: p.sourceName });
      if (dt) lines.push(dt);
      if (p.around) lines.push('Tiles around it: ' + (p.around > 0 ? p.around + ' EP more' : -p.around + ' EP back'));
      const short = p.total > 0 && p.total > scene.state.power;
      if (short) lines.push('Not enough power');
      return { text: lines.join('\n'), warn: short };
    },

    // 'Pushes 30px away' for anything with push > 0, else ''
    pushText(o) {
      if (!o || !(o.push > 0)) return '';
      const w = { away: 'away', toward: 'toward', random: 'randomly', back: 'back', flow: "along the river's flow" }[o.pushDir || 'away'] || 'away';
      if (o.pushDir === 'flow') return 'Carries walkers along at ' + Math.round(o.push) + ' px/s';
      return 'Pushes ' + Math.round(o.push) + 'px ' + w;
    },

    // 'Blinds for 2.5s (flyers too)' for anything with blind > 0, else ''
    evadeText(m) {
      return m && m.evade > 0 ? 'Evades ' + Math.round(m.evade * 100) + '% of shots' : '';
    },
    trailText(m) {
      if (!m) return '';
      const p = [];
      if (m.trailBurn > 0) p.push('Burns enemies it passes: ' + Math.round(m.trailBurn * 10) / 10 + ' HP/s');
      if (m.trailDps > 0) p.push('Burns buildings it passes: ' + Math.round(m.trailDps * 10) / 10 + ' HP/s');
      return p.join(', ');
    },
    // 'Hypnotizes for 2.5 s: they attack other raiders' for anything with hypno > 0;
    // tiles with an area or hypnoFlyers (v71, Flower Field) say how far and whom
    hypnoText(o) {
      if (o && o.hypnoKeep) return 'Hypnotizes one walker for good; takes the next when it dies';   // v83
      if (o && o.hypno > 0 && (o.area > 0 || o.hypnoFlyers)) {
        const n = Math.round(o.area || 0);
        return 'Hypnotizes ' + (n > 0 ? 'within ' + n + ' cell' + (n === 1 ? '' : 's') + ' ' : '') + 'for ' + Math.round(o.hypno / 100) / 10 + ' s' +
          (o.hypnoFlyers ? ', flyers too' : '') + ': they attack each other';
      }
      return o && o.hypno > 0 ? 'Hypnotizes for ' + Math.round(o.hypno / 100) / 10 + ' s: they attack other raiders' : '';
    },
    // v83: whom a hypnoKeep tile holds, '' while it has no living thrall (bosses are held only for a while)
    thrallText(tile, state) {
      const m = tile && state && (state.minions || []).find(e => e && e.thrall === tile && !e.dead && e.hp > 0);
      if (!m) return '';
      const name = (m.def && m.def.name) || m.name || 'a walker';
      return isFinite(m.hypnoT) ? 'Holds ' + name + ' for ' + Math.ceil(m.hypnoT / 1000) + ' s more (a boss), then takes another'
        : 'Holds ' + name + ' for good; takes the next when it dies';
    },
    // 'Shoots 12 damage every 0.7 s, range 160'
    shotText(o) {
      if (!o || !(o.shotDamage > 0)) return '';
      return 'Shoots ' + Math.round(o.shotDamage * 10) / 10 + ' damage every ' + Math.round((o.shotRate || 1000) / 100) / 10 + ' s, range ' + Math.round(o.shotRange || 0);
    },
    fakeText(o) {
      if (!o || !o.fakeAs) return '';
      return 'Looks like a ' + (o.fakeAs === 'cistern' ? 'Cistern' : 'Mage Tower') + ' to raiders';
    },
    dodgeText(m) {
      return m && m.dodge > 0 ? 'Dodges ' + Math.round(m.dodge * 100) + '% of hits' : '';
    },
    // 'Takes all damage for friends within 2 cells' for anything with guard > 0 (48 px = 1 cell), else ''
    guardText(m) {
      if (!m || !(m.guard > 0) || !(m.guardRadius > 0)) return '';
      const n = Math.round(m.guardRadius / 48 * 10) / 10;
      return (m.guard >= 1 ? 'Takes all damage' : 'Takes ' + Math.round(m.guard * 100) + '% of the damage') +
        ' for friends within ' + n + (n === 1 ? ' cell' : ' cells');
    },
    // v77: 'Breaks into 3 small ones' for a minion with split (Sand Golem)
    splitText(m) {
      const n = m ? Math.round(m.split || 0) : 0;
      return n > 0 ? 'Breaks into ' + n + ' small one' + (n === 1 ? '' : 's') : '';
    },
    // v103: 'Leaves a Cinder Imp when it dies' for a minion with deathSpawn (Cinder Demon), else ''
    deathSpawnText(m) {
      const d = m && m.deathSpawn ? EL.Hud.minionDef(m.deathSpawn) : null;
      if (!d) return '';
      const name = d.name || m.deathSpawn, n = Math.min(5, Math.max(1, Math.round(m.deathSpawnCount || 1)));
      if (n === 1) return 'Leaves ' + (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + name + ' when it dies';
      const many = /[^aeiou]y$/i.test(name) ? name.slice(0, -1) + 'ies' : name + (/(s|x|ch|sh)$/i.test(name) ? 'es' : 's');
      return 'Leaves ' + n + ' ' + many + ' when it dies';
    },
    // v87: Phantom, Skeleton
    phaseText(m) {
      return m && m.phases ? 'Walks through buildings and barriers' : '';
    },
    rangeText(m) {
      return m && m.shootRange > 0 ? 'Shoots from range ' + Math.round(m.shootRange) + ', flyers too' : '';
    },
    // v90: Thunder (nova) and Lightning (strike) towers; '' for any other
    attackText(o) {
      if (!o || !(o.nova || o.strike)) return '';
      const sec = v => Math.round((v || 0) / 100) / 10, air = o.hitsAir === false ? ', walkers only' : ', flyers too';
      const hit = num(o.damage || 0) + ' damage';
      const st = EL.Hud.stunText(o), sure = st && !(o.stunChance > 0 && o.stunChance < 1);   // v96: a chance to stun is said last
      if (o.nova) return (sure ? 'Stuns every foe in range for ' + sec(o.stun) + 's' : 'Hits every foe in range') +
        ': ' + hit + ' every ' + sec(o.rate) + ' s, range ' + Math.round(o.range || 0) + air + (st && !sure ? ', ' + st : '');
      return 'Lightning strikes every ' + sec(o.rate) + ' s: ' + hit + (o.splash > 0 ? ', blast ' + Math.round(o.splash) + ' px' : '') +
        ', range ' + Math.round(o.range || 0) + air + (sure ? ', stuns ' + sec(o.stun) + 's' : st ? ', ' + st : '');
    },
    // v90: Magnetism
    pullText(o) {
      if (!o || !(o.pull > 0)) return '';
      return 'Draws enemies within ' + cells(Math.max(1, o.area || 1)) + ' in, flyers too; only those faster than ' + Math.round(o.pull) + ' get away' + (EL.MAGNET && EL.MAGNET.max ? ' (' + EL.MAGNET.max + ' work per base)' : '');
    },
    // v96: a lure block; Neon draws flyers too
    lureText(o) {
      if (!o || !(o.lure > 0)) return '';
      return 'Lures walkers' + (o.lureFlyers ? ' and flyers' : '') + ' within ' + cells(Math.round(o.lure)) + ': they attack it instead';
    },
    // v91: Earth Golem
    barrierText(m) {
      return m && m.barrierHeal > 0 ? 'Heals when it hits barriers' : '';
    },
    // v98: Wisp (Dev Mode's Minions tab)
    stealText(m) {
      return m && m.steal > 0 ? 'Steals up to ' + Math.round(m.steal) + ' Matter from a Cistern (or the Core if there is none), then flees' : '';
    },
    // v90: Spark
    arcText(m) {
      return m && m.arcRange > 0 ? 'Its hits split between two foes close together' : '';
    },
    // v87: Ghost Field tile and tower
    ghostText(o) {
      if (!o || !(o.ghostEvery > 0)) return '';
      const sec = v => Math.round((v || 0) / 100) / 10;
      return 'Sends a ghost every ' + sec(o.ghostEvery) + ' s, range ' + Math.round(o.ghostRange || 0) + ': blinds for ' + sec(o.ghostBlind) + ' s, flyers too';
    },
    aetherText(o) {
      return o && o.aetherBonus > 0 ? '+' + Math.round(o.aetherBonus * 100) + '% damage to minions made with Aether' : '';
    },
    stunText(o) {
      if (!o || !(o.stun > 0)) return '';
      const c = o.stunChance, t = Math.round(o.stun / 100) / 10 + 's';
      return c > 0 && c < 1 ? Math.round(c * 100) + '% chance to stun for ' + t : 'Stuns for ' + t;
    },
    // v87: how many tiles of one summonOnly type work per base
    onlyMax(type) {
      const S = EL.Summoner, C = EL.SUMMON || {};
      if (S && S.onlyMax) return S.onlyMax(type);
      return (C.onlyMax && C.onlyMax[type]) || C.illusionMax || 0;
    },
    // a summonOnly tile's line (Illusion, Underworld Gateway)
    summonOnlyText(td, type) {
      if (!td || !(td.summon > 0) || !td.summonOnly) return '';
      const mn = EL.Hud.minionDef(td.summonOnly), name = (mn && mn.name) || td.summonOnly;
      const c = (EL.Summoner && EL.Summoner.armyCost ? EL.Summoner.armyCost(td.summonOnly) : 0) || (mn && mn.summonCost) || 0;
      const max = EL.Hud.onlyMax(type), n = c > 0 ? Math.floor(td.summon / c) : 0;
      if (type === 'underworld' && n > 0) return 'Summons ' + n + ' ' + name + (n === 1 ? '' : 's') + ' each home wave' + (max ? ', max ' + max + ' gateways work' : '');
      return 'Summons ' + name + 's: ' + Math.round(td.summon) + ' energy per home wave (each costs ' + c + ')' + (max ? ', max ' + max + ' work' : '');
    },
    // v84: 'Its hits poison minions: 8 HP/s for 4 s, 25% misses' for a minion with poison
    venomText(m) {
      if (!m || !(m.poison > 0) || !(m.poisonTime > 0)) return '';
      return 'Its hits poison minions: ' + Math.round(m.poison * 10) / 10 + ' HP/s for ' + Math.round(m.poisonTime / 100) / 10 + ' s' +
        (m.poisonMiss > 0 ? ', ' + Math.round(m.poisonMiss * 100) + '% misses' : '');
    },
    // v99: Flame tile, Blaze and Swelter towers
    spreadText(o) {
      if (!o || !(o.spreadDps > 0)) return '';
      const own = o.dps > 0 && o.dps !== o.spreadDps;
      return 'Burns foes on it and on one random neighbouring tile, which changes every ' + Math.round((o.spreadEvery || 3000) / 100) / 10 + ' s: ' +
        (own ? num(o.dps) + ' HP/s, ' + num(o.spreadDps) + ' beside' : num(o.spreadDps) + ' HP/s') + (o.dpsFlyers ? ', flyers too' : '');
    },
    burnText(o) {
      return o && o.burn > 0 ? 'Burns foes: ' + num(o.burn) + ' HP/s for ' + Math.round((o.burnTime || 0) / 100) / 10 + ' s' : '';
    },
    auraText(f) {
      return f && f.aura > 0 && f.slow > 0 ? 'Tower: ' + num(f.aura) + ' dmg/s, slows ' + Math.round(f.slow * 100) + '%, range ' + Math.round(f.range || 0) : '';
    },
    // v102: Blaze's four results. A tile that sets foes on fire (or Plasma): damage, fire, reach, flyers, slow
    fireText(o, type) {
      if (!o || !((o.burn > 0 && (o.dps > 0 || o.areaDps > 0)) || (type === 'plasma' && o.dps > 0))) return '';
      const around = o.areaDps > 0, air = around ? o.areaDpsFlyers : o.dpsFlyers;
      const where = around ? 'within ' + cells(Math.max(1, Math.round(o.area || 1))) : 'on it';
      return (air ? 'Foes ' + where + ', flyers too: ' : 'Walkers ' + where + ': ') + (around && o.dps > 0 ? num(o.dps) + ' HP/s on it, ' : '') +
        num(around ? o.areaDps : o.dps) + ' HP/s' + (o.burn > 0 ? ' + fire ' + num(o.burn) + ' HP/s (lasts ' + Math.round((o.burnTime || 0) / 100) / 10 + ' s after)' : '') +
        (o.slow > 0 ? ', slows ' + Math.round(o.slow * 100) + '%' : '');
    },
    // v102: Plasma's discount on its own kind
    plasmaText(o, type) {
      return type === 'plasma' && o && o.discount > 0 ? 'Plasma tiles within ' + cells(Math.round(o.discountRadius || 1)) + ' cost ' + Math.round(o.discount * 100) + '% less' : '';
    },
    // v102: an aura tower that burns (Firestorm)
    auraBurnText(f) {
      return f && f.aura > 0 && f.burn > 0 ? num(f.aura) + ' HP/s + fire ' + num(f.burn) + ' HP/s for ' + Math.round((f.burnTime || 0) / 100) / 10 + ' s' : '';
    },
    // v102: { tower, map } lines of the Core and Recipes screens for Blaze's four results; null for any other element
    fireCard(id) {
      if (['firestorm', 'mantlerock', 'hellfire', 'plasma'].indexOf(id) < 0) return null;
      const t = (EL.ELEMENT_DEFS[id] || {}).tile, f = EL.MAGE_FORMS && EL.MAGE_FORMS[id];
      const map = t ? [EL.Hud.fireText(t, id), EL.Hud.plasmaText(t, id)].filter(Boolean).join('. ') : '';
      let tower = '';
      if (f && f.aura > 0) tower = 'all within ' + Math.round(f.range || 0) + ', flyers too: ' + EL.Hud.auraBurnText(f);
      else if (f) tower = num(f.damage || 0) + ' damage every ' + Math.round((f.rate || 0) / 100) / 10 + ' s, range ' + Math.round(f.range || 0) +
        (f.burn > 0 ? ', fire ' + num(f.burn) + ' HP/s for ' + Math.round((f.burnTime || 0) / 100) / 10 + ' s' : '') + (f.hitsAir ? ', flyers too' : ', walkers only');
      return { tower, map };
    },
    // v77 tile fields: Limestone, Metal Ore, Meteorite
    mendText(o) {
      return o && o.mend > 0 ? 'Heals touching structures and blocks ' + Math.round(o.mend * 10) / 10 + ' HP/s' : '';
    },
    selfShieldText(o) {
      return o && o.selfShield > 0 ? 'Own shield ' + Math.round(o.selfShield) + ', refills between waves' : '';
    },
    trapBleedText(o) {
      return o && o.trapBleed > 0 ? (o.trapFlyers === false ? 'Walkers' : 'Foes') + ' within ' + cells(Math.max(1, (o.trapRadius || 96) / EL.TILE - 0.5)) + ' bleed ' + o.trapBleed + ' HP/s until they die' : '';
    },
    newTileText(o, type) {
      if (!o) return '';
      const fire = EL.Hud.fireText(o, type);   // v102
      if (fire) return [fire, EL.Hud.plasmaText(o, type)].filter(Boolean).join(' \u2022 ');
      const trap = o.trapScatter > 0 && o.trapDamage > 0 ? 'Once a wave: lands up to ' + cells(o.trapScatter) + ' off, ' +
        Math.round(o.trapDamage) + ' damage, radius ' + Math.round(o.trapRadius || 0) + ' px' : '';
      // v83: Caldera (the burn around it reaches flyers) and Primordial Lake (energy and slow)
      const burn = o.areaDpsFlyers && o.areaDps > 0 ? (o.dps > 0 ? num(o.dps) + ' dmg/s on it, ' : '') + num(o.areaDps) + ' around, flyers too' : '';
      const lake = o.energy > 0 && o.slow > 0 ? '+' + o.energy + ' Summoner energy, slow ' + Math.round(o.slow * 100) + '%' : '';
      const swamp = o.stun > 0 && o.slow > 0 ? 'Slows walkers ' + Math.round(o.slow * 100) + '%' : '';   // v87
      // v90: Thunder, Lightning, Magnetism
      const thunder = o.trapStun > 0 ? 'Once a wave: stuns all within ' + Math.round(o.trapRadius || 0) + ' px for ' + Math.round(o.trapStun / 100) / 10 + ' s' : '';
      const bolt = type === 'lightning' && o.trapDamage > 0 ? 'Once a wave: strikes for ' + Math.round(o.trapDamage) + ' within ' + Math.round(o.trapRadius || 0) + ' px' +
        (o.trapFlyers === false ? ', walkers only' : '') : '';
      // v96: Solar Flare, Neon
      const flare = type === 'solarflare' && o.trapDamage > 0 ? 'Once a wave: flares up for ' + Math.round(o.trapDamage) + ' within ' + Math.round(o.trapRadius || 0) + ' px' +
        (o.trapFlyers === false ? ', walkers only' : ', flyers too') : '';
      const neon = o.lureFlyers ? EL.Hud.lureText(o) : '';
      // v99: Flame, Blaze, Radiation, Scorched Earth
      const spread = EL.Hud.spreadText(o);
      const blaze = type === 'blaze' && o.dps > 0 ? num(o.dps) + ' HP/s on it' + (o.dpsFlyers ? ', flyers too' : '') : '';
      const ap = Math.max(1, Math.round(o.area || 1));
      const rad = type === 'radiation' && o.areaPoison > 0 ? 'Poisons all within ' + cells(ap) + (o.poisonFlyers ? ', flyers too' : '') + ': ' + num(o.areaPoison) + ' HP/s' : '';
      const scorch = o.discountExact && o.discount > 0 ? EL.Hud.exactText(o) : '';
      return [spread, blaze, rad, scorch, thunder, bolt, flare, neon, EL.Hud.pullText(o), EL.Hud.mendText(o), EL.Hud.selfShieldText(o), trap, EL.Hud.trapBleedText(o), burn, lake, swamp, EL.Hud.ghostText(o), EL.Hud.summonOnlyText(o, type)].filter(Boolean).join(' \u2022 ');
    },
    // v99: a discountExact tile (Scorched Earth)
    exactText(o) {
      const f = [].concat(o.discountFor == null ? [] : o.discountFor), n = Math.round(o.discountRadius || 1);
      return 'Adding ' + (f.length ? EL.Hud.listOr(f.map(elName)) : 'an element') + ' on ' + (n === 1 ? 'neighbouring tiles' : 'tiles within ' + n + ' cells') +
        ' costs ' + Math.round(o.discount * 100) + '% less';
    },
    minionDef(id) {
      if (EL.MINIONS && EL.MINIONS[id]) return EL.MINIONS[id];
      for (const k in (EL.ELEMENT_DEFS || {})) { const m = EL.ELEMENT_DEFS[k].minion; if (m && m.id === id) return m; }
      return null;
    },
    bleedText(o) {
      if (!o || !(o.bleed > 0)) return '';
      const t = Math.round((o.bleedTime || 0) / 100) / 10;
      const bv = Math.round(o.bleed * 10) / 10;
      return 'Bleeds ' + bv + ' HP/s per stack, up to ' + (o.bleedStacks || 1) + ' stacks (one per hit)' + (t > 0 ? ', ' + t + ' s' : '');
    },
    blindText(o) {
      if (!o || !(o.blind > 0)) return '';
      const c = o.blindChance;
      return (c > 0 && c < 1 ? Math.round(c * 100) + '% chance to blind for ' : 'Blinds for ') + (Math.round(o.blind / 100) / 10) + 's' + (o.blindFlyers ? ' (flyers too)' : '') + (o.area > 0 ? ', within ' + o.area + ' tile' + (o.area > 1 ? 's' : '') : '');
    },

    // 'a, b or c'
    listOr(a) {
      a = a || [];
      return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
    },

    // v70 Latifund, Kelp Farm
    boostText(o) {
      if (!o || !(o.energyBoost > 0) || !(o.energyBoostRadius > 0)) return '';
      const n = Math.round(o.energyBoostRadius);
      return '+' + Math.round(o.energyBoost * 100) + '% energy for tiles within ' + n + ' cell' + (n === 1 ? '' : 's');
    },
    stickText(o) {
      if (!o || !(o.stick > 0)) return '';
      const c = o.stickChance, t = Math.round(o.stick / 100) / 10 + ' s';
      return c > 0 && c < 1 ? Math.round(c * 100) + '% chance to hold walkers for ' + t : 'Holds walkers for ' + t;
    },

    // area / thorns / energy / discount lines for a tile definition
    extraText(td, type, inst, state) {
      if (!td) return '';
      const p = [];
      if (td.heal > 0) {
        p.push('Heals allies ' + Math.round(td.heal * 10) / 10 + ' HP/s ' +
          (td.area > 0 ? 'within ' + Math.round(td.area) + ' cell' + (Math.round(td.area) === 1 ? '' : 's') : 'on this tile'));
      }
      { const gh = EL.Hud.ghostText(td); if (gh) p.push(gh); }
      if (td.summon > 0 && td.summonOnly) {
        p.push(EL.Hud.summonOnlyText(td, type));
      } else if (td.summon > 0) {
        const gm = EL.SUMMON && EL.SUMMON.gatewayMax;
        p.push('Summons your army: ' + Math.round(td.summon) + ' energy per wave (home only)' + (gm ? ', max ' + gm + ' total' : ''));
      }
      if (td.flow) {
        const fd = inst && inst.flowDir;
        if (fd && (fd.dx || fd.dy)) {
          const nm = fd.dx > 0 ? (fd.dy > 0 ? 'south-east' : fd.dy < 0 ? 'north-east' : 'east')
            : fd.dx < 0 ? (fd.dy > 0 ? 'south-west' : fd.dy < 0 ? 'north-west' : 'west') : (fd.dy > 0 ? 'south' : 'north');
          const ar = { east: '→', west: '←', north: '↑', south: '↓', 'north-east': '↗', 'north-west': '↖', 'south-east': '↘', 'south-west': '↙' }[nm];
          const fo = inst.flowOut;
          if (fo && (fo.dx || fo.dy) && (fo.dx !== fd.dx || fo.dy !== fd.dy)) {
            const a2 = { '1,0': '→', '-1,0': '←', '0,-1': '↑', '0,1': '↓', '1,-1': '↗', '-1,-1': '↖', '1,1': '↘', '-1,1': '↙' }[Math.sign(fo.dx) + ',' + Math.sign(fo.dy)] || '';
            p.push('Flows ' + ar + ' (' + nm + '), then ' + a2);
          } else p.push('Flows ' + ar + ' (' + nm + ')');
        } else p.push('Still water: place next to a ' + EL.Elements.flowSources(type).map(elName).join(', ') + ' or flowing river to make it flow');
      }
      { const fk = EL.Hud.fakeText(td); if (fk) p.push(fk); }
      { const sh = EL.Hud.shotText(td); if (sh) p.push(sh); }
      { const hy = EL.Hud.thrallText(inst, state) || EL.Hud.hypnoText(td); if (hy) p.push(hy); }
      if (td.area > 0 && !(td.pull > 0) && !EL.Hud.fireText(td, type)) { const n = 2 * Math.round(td.area) + 1; p.push('Area: ' + n + 'x' + n); }
      if (td.confuseTime > 0) p.push('Turns walkers around once for ' + (td.confuseTime / 1000) + ' s');
      { const lu = EL.Hud.lureText(td); if (lu) p.push(lu); }
      if (td.thorns > 0) p.push('Thorns: ' + Math.round(td.thorns) + ' damage per hit');
      if (td.energy > 0) {
        let e = td.energy;   // v70: a Latifund nearby may raise it
        if (inst && state && EL.Summoner && EL.Summoner.tileEnergyOf) {
          try { const v = EL.Summoner.tileEnergyOf(state, inst); if (v > 0) e = Math.round(v * 10) / 10; } catch (err) { /* keep the tile's own */ }
        }
        p.push('+' + e + ' Summoner energy' + (e > td.energy ? ' (boosted from ' + td.energy + ')' : ''));
      }
      { const bo = EL.Hud.boostText(td); if (bo) p.push(bo); }
      { const st = EL.Hud.stickText(td); if (st) p.push(st); }
      if (td.bleed > 0) {
        const sec = v => Math.round(v / 100) / 10;
        p.push('Walkers bleed: +1 stack every ' + sec(td.bleedEvery || 1000) + ' s, ' + td.bleed + ' HP/s per stack, up to ' +
          (td.bleedStacks || 3) + ', lasts ' + sec(td.bleedTime || 3000) + ' s');
      }
      if (td.discount > 0) {
        const f = td.discountFor == null ? [] : [].concat(td.discountFor);
        const rad = td.discountRadius || 1, pc = Math.round(td.discount * 100);
        if (td.discountExact) p.push(EL.Hud.exactText(td));   // v99
        else if (EL.Hud.plasmaText(td, type)) p.push(EL.Hud.plasmaText(td, type));   // v102
        else if (f.length === 1 && f[0] === 'shimmerpool' && !td.discountTiles) p.push('Shimmerpool elements within ' + rad + ' cost ' + pc + '% less');
        else {
          const what = (td.discountTiles ? 'Tiles' : 'Structures') + (f.length ? ' using ' + EL.Hud.listOr(f.map(elName)) : '');
          p.push(what + ' within ' + rad + ' cost ' + pc + '% less');
        }
      }
      return p.join('\n');
    },

    tileSummary(td) {
      if (!td) return '';
      const p = [];
      if (td.slow > 0) p.push('Slow ' + Math.round(td.slow * 100) + '%');
      if (td.dps > 0) p.push(td.dps + ' dmg/s');
      if ((td.dps > 0 && td.dpsFlyers) || (td.slow > 0 && td.slowFlyers)) p.push('hits flyers');
      return p.join(' \u2022 ');
    },

    matchText(el) {
      const d = elDef(el);
      if (d.compound) {
        const nm = a => (a || []).map(elName).join(', ') || 'none';
        if (!(d.strongVs && d.strongVs.length) && !(d.weakVs && d.weakVs.length)) return 'Neutral vs all elements';
        return 'Strong vs ' + nm(d.strongVs) + '; weak vs ' + nm(d.weakVs);
      }
      if (el === 'arcane') return 'Neutral vs all elements';
      if (el === 'aether') return 'Strong vs Aether, neutral to all';
      const beats = EL.BEATS && EL.BEATS[el], weak = EL.weakTo && EL.weakTo(el);
      if (!beats || !weak) return 'Neutral vs all elements';
      return 'Strong vs ' + EL.ELEMENT_NAMES[beats] + ', weak vs ' + EL.ELEMENT_NAMES[weak];
    }
  };

  // ------------------------------------------------------------------ raid HUD
  function starStr(n) { return '\u2605'.repeat(Math.max(0, Math.min(3, n | 0))) + '\u2606'.repeat(3 - Math.max(0, Math.min(3, n | 0))); }
  // row of 3 stars (images, or text fallback) centred on cx; ui wraps each object
  function starRow(scene, flags, cx, y, gap, ui, depth) {
    const have = scene.textures.exists('ui_star') && scene.textures.exists('ui_star_empty');
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * gap, on = !!flags[i];
      const o = have ? scene.add.image(x, y, on ? 'ui_star' : 'ui_star_empty') : scene.add.text(x, y, on ? '\u2605' : '\u2606', style(32, on ? GOLD : GREY, true)).setOrigin(0.5);
      ui(o.setDepth(depth));
    }
  }
  const unitCost = t => (EL.Summoner && EL.Summoner.armyCost ? EL.Summoner.armyCost(t) : (EL.SUMMON && EL.SUMMON.cost && EL.SUMMON.cost[t]) || 0);

  EL.RaidHud = {
    liveLine(scene) {
      const R = scene.state.raid;
      const st = EL.Stars && EL.Stars.raidStars ? EL.Stars.raidStars(scene) : null;
      if (!st) { const lt = Math.floor((R && R.loot) || 0); return lt > 0 ? 'Stolen: ' + lt + ' Matter' : ''; }
      return 'Core ' + (st.core ? '\u2713' : '\u2717') + ' \u00b7 ' + Math.floor((st.pct || 0) * 100) + '% destroyed \u00b7 Stolen ' + Math.floor(st.loot || 0) + ' / ' + Math.floor(st.stock || 0);
    },

    create(scene) {
      const h = scene.hud = {};
      const s = scene.state, R = s.raid;
      const g = scene.add.graphics().setDepth(D - 1);
      g.fillStyle(0x12152a, 1); g.fillRect(0, 0, EL.W, 48);
      g.fillStyle(0x2a3050, 1); g.fillRect(0, 47, EL.W, 2);
      g.fillStyle(0x12152a, 1); g.fillRect(0, 680, EL.W, 88);
      g.fillStyle(0x2a3050, 1); g.fillRect(0, 680, EL.W, 2);

      h.target = scene.add.text(14, 14, 'Raid: ' + ((R && R.target && R.target.name) || 'enemy base'), style(18, '#ffffff', true)).setDepth(D);
      h.eIcon = scene.add.image(470, 24, 'icon_summoner').setDepth(D);
      h.eBar = scene.add.graphics().setDepth(D);
      h.eTxt = scene.add.text(630, 15, '', style(16, '#bfa8ff', true)).setDepth(D);
      h.timer = scene.add.text(825, 15, '', style(16, '#ffffff', true)).setOrigin(0.5, 0).setDepth(D);
      h.loot = scene.add.text(14, 54, '', style(15, '#7dff9a', true)).setDepth(D).setVisible(false);
      h.retreat = button(scene, 940, 24, 'btnSmall', 'Retreat [R]', 12, () => { if (scene.retreat) scene.retreat(); });
      h.retreat.bg.setDisplaySize(120, 32);

      h.hint = scene.add.text(14, 686, 'Deploy: click/Enter in the violet zone', style(12, '#c9a8ff', true)).setDepth(D);
      h.units = [];
      const army = (R && R.army) || [];
      const W = 112, X0 = 8, Y = 729;
      army.forEach((type, i) => {
        const x = X0 + W / 2 + i * (W + 4);
        const bg = scene.add.image(x, Y + 6, 'btn').setDepth(D).setInteractive({ useHandCursor: true });
        bg.setDisplaySize(W, 52);
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); if (scene.state.raid) scene.state.raid.pick = i; });
        const tex = 'enemy_' + type;
        const icon = scene.add.image(x - 34, Y + 6, scene.textures.exists(tex) ? tex : 'spark').setDepth(D + 1);
        icon.setScale(Math.min(1, 34 / Math.max(icon.width, icon.height, 1)));
        const key = scene.add.text(x - W / 2 + 4, Y - 18, '[' + (i + 1) + ']', style(11, '#9aa3c7', true)).setDepth(D + 2);
        const label = scene.add.text(x + 14, Y + 6, (((EL.MINIONS && EL.MINIONS[type] && EL.MINIONS[type].name) || type) + (EL.MINIONS && EL.MINIONS[type] && EL.MINIONS[type].group > 1 ? ' ×' + EL.MINIONS[type].group : '')) + '\n' + unitCost(type), style(12, '#ffffff', true)).setOrigin(0.5).setAlign('center').setDepth(D + 2);
        if (label.width > 72) label.setFontSize(Math.max(8, Math.floor(12 * 72 / label.width)));
        h.units.push({ bg, icon, key, label, type, i });
      });

      h.banner = scene.add.text(EL.W / 2, 110, '', style(30, '#ffffff', true)).setOrigin(0.5).setDepth(D + 5).setAlpha(0);
      h.pause = scene.add.text(EL.W / 2, 360, 'PAUSED\nP to resume', style(44, '#ffffff', true))
        .setOrigin(0.5).setAlign('center').setDepth(D + 6).setVisible(false);
      zoomControls(scene, h);
    },

    update(scene) {
      const h = scene.hud, s = scene.state, R = s.raid;
      if (!h || !R) return;
      zoomUpdate(scene, h);
      const e = Math.max(0, Math.floor(R.energy)), mx = Math.max(1, R.maxEnergy || 1);
      h.eBar.clear();
      h.eBar.fillStyle(0x2a2f4a, 1); h.eBar.fillRoundedRect(490, 17, 130, 16, 5);
      h.eBar.fillStyle(0xa07bff, 1);
      if (e > 0) h.eBar.fillRoundedRect(490, 17, 130 * Math.min(1, e / mx), 16, 5);
      h.eTxt.setText('Energy ' + e + '/' + Math.floor(mx));
      const tm = countdown('raid', R.timeLeft);
      h.timer.setVisible(!!tm);
      if (tm) h.timer.setText(tm.text).setColor(tm.warn ? RED : '#ffffff');
      h.retreat.bg.setAlpha(R.over ? 0.4 : 1);
      const ll = EL.RaidHud.liveLine(scene);
      h.loot.setVisible(!!ll).setText(ll);
      for (const u of h.units) {
        const cost = unitCost(u.type), ok = R.energy >= cost, sel = R.pick === u.i;
        u.bg.setTexture(sel ? 'btnSel' : 'btn').setDisplaySize(112, 52);
        u.bg.setAlpha(ok ? 1 : 0.45); u.icon.setAlpha(ok ? 1 : 0.35);
        u.label.setColor(ok ? '#ffffff' : RED);
      }
    },

    result(scene, won) {
      const h = scene.hud;
      if (!h || h.resultShown) return;
      h.resultShown = true;
      const ui = o => (scene.ui ? scene.ui(o) : o);
      const o = ui(scene.add.graphics().setDepth(D + 7));
      o.fillStyle(0x000000, 0.6); o.fillRect(0, 0, EL.W, EL.H);
      const R = scene.state.raid, tg = R && R.target;
      const flags = (R && Array.isArray(R.stars) && R.stars.length === 3) ? R.stars.map(Boolean) : [false, false, false];
      const n = flags.filter(Boolean).length;
      if (n > 0) won = true; else if (R && Array.isArray(R.stars)) won = false;
      ui(scene.add.text(EL.W / 2, 220, won ? 'VICTORY' : 'DEFEAT', style(64, won ? GOLD : RED, true)).setOrigin(0.5).setDepth(D + 8));
      starRow(scene, flags, EL.W / 2, 290, 60, ui, D + 8);
      const why = ['Core destroyed', '75% of the base destroyed', 'All resources stolen'];
      let sub = flags.map((f, i) => (f ? '\u2713 ' : '\u2717 ') + why[i]).join('\n');
      if (R && R.timeUp) sub = 'Time\'s up\n' + sub;
      if (n >= 3) {
        const t = ui(scene.add.image(EL.W / 2 - 60, 356, scene.textures.exists('ui_trophy') ? 'ui_trophy' : 'spark').setDepth(D + 8));
        t.setScale(Math.min(1, 28 / Math.max(t.width, t.height, 1)));
        ui(scene.add.text(EL.W / 2 - 40, 356, 'Trophy!', style(24, GOLD, true)).setOrigin(0, 0.5).setDepth(D + 8));
      }
      if (R && R.reward && R.reward.text) sub += '\n' + R.reward.text;
      else if (won && tg && tg.reward) sub += '\nRewards are paid per new star';
      if (R && R.loot > 0) sub += '\nYour thieves stole ' + Math.floor(R.loot) + ' Matter';
      ui(scene.add.text(EL.W / 2, 410, sub, style(18, '#e8ecff')).setOrigin(0.5, 0).setAlign('center').setDepth(D + 8));
      let left = false;
      const leave = () => { if (left) return; left = true; if (scene.leave) scene.leave(); };
      const btn = button(scene, EL.W / 2, 640, 'btnWave', 'Back to your base [Enter]', 20, leave);
      ui(btn.bg); ui(btn.txt);
      btn.bg.setDisplaySize(340, 56).setDepth(D + 8); btn.txt.setDepth(D + 9);
      scene.time.delayedCall(500, () => {
        scene.input.keyboard.on('keydown', ev => { if ((ev.key || '') === 'Enter') leave(); });
      });
    }
  };
})();


