// DevScene.js — OWNER: ui-engineer
// Dev Mode: tech tree view + compound element editor. See docs/DESIGN.md "v4".
// Left: the tree drawn in Phaser. Right: a plain-DOM form overlay (removed on shutdown).
// Tabs (v57, v69): Elements (editor) and Crafting (view-only tree of each Core's Crafter recipes).
// v98: third tab Minions (view-only list and details of every EL.MINIONS entry).
window.EL = window.EL || {};

(function () {
  const TREE_W = 560;                 // width of the tree area on the canvas
  const VX = 0, VY = 70, VW = TREE_W - 2, VH = 566;   // tree camera viewport (between header and preview strip)
  const COL_W = 170, ROW_H = 68, X0 = 70, GROUP_GAP = 26;   // natural-size layout; GROUP_GAP = extra space between groups
  const ZMIN = 0.3, ZMAX = 2;
  const FALLBACK_STATS = {
    damage: [1, 999, 1, 10], range: [30, 600, 5, 160], rate: [0.1, 10, 0.05, 1], projSpeed: [100, 1200, 10, 400],
    airBonus: [0, 5, 0.1, 0], splash: [0, 200, 1, 0], slow: [0, 0.9, 0.05, 0], slowTime: [0, 10, 0.1, 0],
    burn: [0, 100, 1, 0], burnTime: [0, 10, 0.1, 0], chain: [0, 10, 1, 0], chainRange: [0, 300, 5, 0],
    aura: [0, 20, 1, 0], auraBlind: [0, 6000, 250, 0], beam: [0, 200, 1, 0], devour: [0, 200, 5, 0],
    bleed: [0, 20, 1, 0], bleedTime: [0, 8000, 250, 0], bleedStacks: [1, 10, 1, 1],
    confuse: [0, 1, 0.05, 0], confuseTime: [0, 4000, 250, 0],
    filter: [0, 1, 0.05, 0], filterTime: [0, 8000, 250, 0],
    poison: [0, 20, 0.5, 0], poisonTime: [0, 10000, 250, 0], poisonMiss: [0, 0.9, 0.05, 0],
    minRange: [0, 300, 5, 0], hp: [10, 2000, 5, 100], hypno: [0, 8000, 250, 0]
  };
  // v57 Crafting tab (ids keep the old name "research")
  const RES_W = 554, RES_HEAD = 22, RES_ROW = 110, NODE_GAP = 56, CARD_H = 30, CARD_GAP = 4;
  const HELP = {
    elements: 'Click a node or arrows + Enter. Drag / W A D / Shift+arrows pan, wheel or +/- zoom, F fit. N new, B back',
    research: 'Crafting, view only. Click a node or arrows + Enter. Drag / W A D / Shift+arrows pan, wheel or +/- zoom, F fit. B back',
    minions: 'Minions, view only. Click a row or Up/Down (PgUp/PgDn, Home/End). Wheel or drag scrolls. Click a column or S sort, R reverse. B back'
  };
  // v98 Minions tab: list viewport, row height, columns (x = left edge, or right edge when `right`)
  const MY = 94, MROW = 35, MH = 19 * MROW;   // whole rows only: the list scrolls row by row
  const MCOLS = [
    { k: 'name', t: 'Name', x: 44 }, { k: 'type', t: 'Type', x: 180 }, { k: 'energy', t: 'Energy', x: 312, right: true },
    { k: 'hp', t: 'HP', x: 352, right: true }, { k: 'damage', t: 'Dmg', x: 405, right: true }, { k: 'rate', t: 'Atk s', x: 453, right: true },
    { k: 'speed', t: 'Speed', x: 500, right: true }, { k: 'moves', t: 'Moves', x: 509 }
  ];
  const nameOf = id => {
    const d = EL.Tech && EL.Tech.get ? EL.Tech.get(id) : null;
    return (d && d.name) || (EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id]) || id;
  };
  const colorOf = id => colorNum((EL.Tech && EL.Tech.get && EL.Tech.get(id)) || { id });
  // v65: the Crafter recipes of a level 4 Core type (level 5 Cores keep them)
  const recipesOf = id => {
    const all = EL.CRAFTS || {}, k = Object.prototype.hasOwnProperty.call(all, id) ? all[id] : null;
    return ((k && k.results) || []).filter(r => r && r.id).map(r => ({ o: r, owner: id, craft: true, mix: nameOf(k.base) + ' + ' + nameOf(r.with) }));
  };
  const pct = v => Math.round(v * 100) + '%';
  const change = v => (v >= 1 ? '+' : '-') + pct(Math.abs(v - 1)) + ' (x' + v + ')';
  const EFFECTS = {
    homestead: v => 'Your Lodges become Homesteads: energy ' + change(v.energy) + ' (waves and raids, before tiles) and health ' + change(v.hp) +
      '. Walkers cannot cross them',
    energyMult: v => 'Summoner energy in waves and raids ' + change(v),
    buildingHpMult: v => 'Building health (not barrier blocks) ' + change(v),
    blockHpMult: v => 'Barrier block health ' + change(v),
    coreHpMult: v => 'Core health ' + change(v),
    slag: v => 'A barrier block destroyed by minions burns raiders within ' + v.radius / EL.TILE + ' cells (' + v.radius + ' px): ' +
      v.dps + ' damage per second for ' + v.time / 1000 + ' s',
    ash: v => 'When one of your structures (Core included) or barrier blocks is brought to 0 HP, enemy minions within ' +
      v.radius / EL.TILE + ' cells (' + v.radius + ' px) of its centre, flyers included, burn (' + v.dps + ' damage per second for ' +
      v.time / 1000 + ' s) and are pushed ' + v.push + ' px away (bosses half). Again each time it is destroyed after a repair. ' +
      'Not in raids; selling or removing does nothing',
    malt: v => 'For ' + v.time / 1000 + ' s from your first summon: minion speed ' + change(v.speed) + ', damage ' + change(v.damage) +
      '. Then blind and poisoned (' + Math.round(v.poison * 1000) / 10 + '% of max health per second) for ' + v.after / 1000 + ' s',
    buildingRegen: v => 'Your structures (not the Core, barrier blocks or wrecks) regain ' + pct(v) + ' of their max health per second, even during waves',
    scald: v => 'Enemy minions that hit your structures (Core included, not barrier blocks) burn: ' + v.dps + ' damage per second for ' +
      v.time / 1000 + ' s. A missed attack does nothing',
    lastStand: v => 'Each of your minions survives its first deadly damage with 1 health, once per minion, and nothing can hurt it for ' + v / 1000 + ' s after that',
    lastStandHp: v => 'They survive that hit with ' + pct(v) + ' of their max health instead of 1',
    coreRegen: v => 'Your Core regains ' + Math.round(v * 1000) / 10 + '% of its max health per second, even during waves',
    vitriol: v => 'They are also poisoned: ' + v.poison + ' damage per second for ' + v.time / 1000 + ' s, and miss ' + pct(v.miss) + ' of their attacks meanwhile',
    allyProof: () => 'Burning and poison do not hurt your minions, at home and in raids. Burning ground (tiles) still does',
    allyRateMult: v => 'Minion attack speed ' + change(v) + ', at home and in raids',
    allyRegen: v => 'Your minions regenerate ' + pct(v) + ' of their health per second',
    allyHpMult: v => 'Minion health ' + change(v),
    allySpeedMult: v => 'Minion speed ' + change(v),
    allySteady: () => 'Your minions, at home and in raids, cannot be slowed (tower hits, tiles) or blinded (tiles, auras). ' +
      'Holding (Kelp Farm, plants), pushes, hypnosis and confusion still work on them. Enemy minions are not affected',
    allyDodge: v => 'Your minions dodge ' + pct(v) + ' more hits, at home and in raids',
    structureMiss: v => 'Enemy minion attacks on your structures and barrier blocks miss ' + pct(v) + ' of the time',
    shieldShare: v => 'Your structures (Core included, not barrier blocks) have a shield worth ' + pct(v) +
      ' of their max health, refilled between waves; it adds to Stone block shields',
    shieldRegen: v => 'A structure (Core included, not barrier blocks) not hit for ' + v.delay / 1000 + ' s regains shield worth ' +
      Math.round(v.rate * 1000) / 10 + '% of its max health per second, even during waves, until the shield is full',
    glare: v => 'An enemy minion whose attack lands on your structure (Core included, not barrier blocks) has a ' +
      Math.round(v.chance * 1000) / 10 + '% chance to be blinded for ' + v.time / 1000 + ' s' +
      (EL.BLIND ? ', then cannot be blinded for ' + EL.BLIND.immune / 1000 + ' s (bosses are blinded ' + pct(EL.BLIND.bossMult) + ' as long)' : ''),
    conduitPowerMult: v => 'Power from Conduits ' + change(v),
    skyCistern: v => {
      const store = (EL.STRUCTURES && EL.STRUCTURES.cistern && EL.STRUCTURES.cistern.store) || 0;
      return 'Every Cistern of yours is a Sky Cistern: it stores ' + (v > 1 ? pct(v - 1) + ' more' : pct(v) + ' as much') + ' Matter (' + Math.round(store * v) +
        ' per level instead of ' + store + '). Walkers cannot reach it; flyers, thieves too, still can';
    },
    windTurbines: () => 'Your Conduits become Wind Turbines (new name and look; not in raids)',
    burnSlow: v => 'Enemy minions that are burning, whatever set them on fire, are ' + pct(v) +
      ' slower while the fire lasts. It adds to other slows as one more source; what ignores slows ignores it. Your own minions are never slowed. ' +
      'Not thralls. Not in raids',
    burnDamageMult: v => 'Burns on enemy minions deal ' + change(v) + ' damage per second, whatever set them on fire (not the direct damage of a hot tile)',
    burnTimeMult: v => 'Burns on enemy minions last ' + pct(v - 1) + ' longer (x' + v + '), whatever set them on fire. ' +
      'Your own minions are not affected. Not thralls. Not in raids',
    thermalGenerators: () => 'Your Generators become Thermal Generators (new name and look; not in raids)',
    generatorMult: v => 'Matter from your Generators ' + change(v),
    allyAttackHeal: v => 'Your minions (home allies and raid minions) regain ' + pct(v) +
      ' of their max health with every attack, on anything, hit or miss. Never above max health; not hypnotised raiders',
    wildfire: v => 'Every ' + v.every / 1000 + ' s each burning enemy minion may set each one within ' +
      Math.round(v.radius / EL.TILE * 10) / 10 + ' cells (' + v.radius + ' px) that is not burning on fire (' + pct(v.chance) +
      ' chance each), flyers too: the same damage per second, for the time it has left itself, so a chain ends with the first fire. ' +
      'Not thralls. Not in raids',
    deathPush: () => {
      const V = EL.VOLATILE || { radius: 96, push: 110 };
      return 'A structure of yours (not a barrier block) that is destroyed or wrecked blasts enemy minions within ' +
        Math.round(V.radius / EL.TILE * 10) / 10 + ' cells (' + V.radius + ' px) away: push ' + V.push + ' px (bosses half)';
    },
    towerDamageMult: v => 'Your Mage Towers deal ' + change(v) + ' damage: hits, splash, chains, beams and auras. Not burn, bleed or poison',
    towerRateMult: v => 'Your Mage Towers attack ' + change(v) + ' faster: shots and ghosts come sooner; beams, auras and devouring do that much more per second',
    towerSlow: v => 'Enemy minions your Mage Towers hit are ' + pct(v.amount) + ' slower for ' + v.time / 1000 +
      ' s: shots, splash, chains, novas, strikes, beams, auras, clouds, ghosts and the bolt of an empty tower. Not the Core\'s bolt or tile shots; ' +
      'a dodged or missed attack does not slow. It does not add to other slows (the strongest counts) and leaves theirs as they are. Not in raids',
    lazarus: v => 'At 0 health each of your minions (guards too, at home and in raids) stays at 1 health for ' + v.time / 1000 +
      ' s, once per minion: speed ' + change(v.speed) + ', damage ' + change(v.damage) + '. Its statuses are removed; nothing can hurt or target it, ' +
      'and no status, slow, push, pull or grab takes hold. It still attacks and steals. Then it dies. ' +
      'A minion held by a devouring tower still dies; the small ones of a split minion get their own time',
    towerRangeMult: v => 'Your Mage Towers have ' + change(v) + ' range (minimum range does not change)',
    shiver: v => 'An enemy minion whose attack lands on your structure (Core included, not barrier blocks) has a ' +
      Math.round(v.chance * 1000) / 10 + '% chance to be stunned for ' + v.time / 1000 + ' s (it cannot walk or attack; not in raids)' +
      (EL.STUN ? ', then cannot be stunned for ' + EL.STUN.immune / 1000 + ' s (bosses are stunned ' + pct(EL.STUN.bossMult) + ' as long)' : '')
  };
  const effectsOf = o => Object.keys(o.effect || {}).map(k => effectText(k, o.effect[k]));
  const effectText = (k, v) => Object.prototype.hasOwnProperty.call(EFFECTS, k) ? EFFECTS[k](v) : k + ': ' + v;

  // Core paths and rows, asked from the game's own rules on plain fake Cores.
  function researchData() {
    const E = EL.Elements || {};
    const list = fn => { try { return (E[fn] && E[fn]()) || []; } catch (e) { return []; } };
    const l2 = (EL.ELEMENTS || []).slice(), l3 = list('coreTypesL3'), l4 = list('coreTypesL4'), l5 = list('coreTypesL5');
    const levels = { 2: l2, 3: l3, 4: l4, 5: l5 }, edges = [];
    [2, 3, 4].forEach(lv => levels[lv].forEach(id => {
      let ups = [];
      const line = []; for (let i = 0; i < lv - 1; i++) line.push(id);
      try { ups = E.coreUpgrades({ kind: 'core', level: lv, element: id, line }) || []; } catch (e) { ups = []; }
      ups.forEach(u => {
        if (levels[lv + 1].indexOf(u.result) >= 0) edges.push({ from: 'c:' + lv + ':' + id, to: 'c:' + (lv + 1) + ':' + u.result, parent: id, via: u.el });
      });
    }));
    const third = (it, p) => ({ o: p, owner: it.owner, craft: true, third: true, mix: it.mix + ' + ' + nameOf(p.with) });
    const rows = l4.map(id => ({ id, level: 4, items: recipesOf(id) }));
    l5.forEach(id => {
      // v93: only what the level 5 Core itself unlocks: the three-element results on top of the recipes of the level 4 Core
      // in its main recipe. What it keeps from level 4 (and other ways to reach it) is shown at that level 4 Core.
      // v94: not those another Core type has to itself, and also those this one has to itself on any level 4 line.
      const def = (EL.ELEMENT_DEFS || {})[id] || {};
      let from = (def.recipe || []).find(x => l4.indexOf(x) >= 0);
      if (!from) { try { from = E.coreLine({ kind: 'core', level: 5, element: id })[2]; } catch (e) { from = null; } }
      const items = [], seen = {};
      const add = it => { if (!seen[it.o.id]) { seen[it.o.id] = true; items.push(it); } };
      const own = recipesOf(id);
      own.forEach(add);
      (from && from !== id ? recipesOf(from) : []).concat(own).forEach(it => (it.o.plus || []).forEach(p =>
        { if (!p.only || p.only === id) add(third(it, p)); }));
      l4.forEach(line => recipesOf(line).forEach(it => (it.o.plus || []).forEach(p => { if (p.only === id) add(third(it, p)); })));
      rows.push({ id, level: 5, items });
    });
    return { levels, edges, rows };
  }

  // ---- v98 minions: everything read from EL.MINIONS and the game's own rules when shown ----
  const num1 = v => String(Math.round((v || 0) * 100) / 100);
  const secs = ms => num1((ms || 0) / 1000) + ' s';
  // tiles that call only this minion (Illusion Pool, Underworld Gateway)
  const onlyTiles = id => Object.keys(EL.ELEMENT_DEFS || {}).filter(k => {
    const t = EL.ELEMENT_DEFS[k].tile; return t && t.summonOnly === id && t.summon > 0;
  });
  const costOf = id => (EL.Summoner && EL.Summoner.armyCost ? EL.Summoner.armyCost(id) : Infinity);
  function minionRows() {
    const roles = [];
    Object.keys(EL.MINION_ROLES).forEach(k => { const n = EL.MINION_ROLES[k].name; if (roles.indexOf(n) < 0) roles.push(n); });
    return Object.keys(EL.MINIONS || {}).map(id => {
      const m = EL.MINIONS[id], role = EL.minionRole(m), tile = onlyTiles(id).length > 0, cost = costOf(id);
      return { id, m, role, tile, cost, name: (m.name || id) + (m.group > 1 ? ' \u00d7' + m.group : ''), type: roles.indexOf(role.name),
        energy: tile || !isFinite(cost) ? 1e9 : cost, hp: m.hp || 0, damage: m.damage || 0, rate: (m.rate || 0) / 1000,
        speed: m.speed || 0, moves: m.flying ? 'Flies' : 'Walks' };
    });
  }
  function sortRows(rows, key, rev) {
    const cmp = (a, b) => typeof a === 'string' ? a.localeCompare(b) : a - b;
    rows.sort((a, b) => cmp(a[key], b[key]) || (key === 'type' ? a.energy - b.energy : 0) || a.name.localeCompare(b.name));
    return rev ? rows.reverse() : rows;
  }
  // every Core the game can grow, as plain Core-likes with their line
  function coreLines() {
    const data = researchData(), out = [];
    const walk = (lv, id, line) => {
      out.push({ kind: 'core', level: lv, element: id, line });
      data.edges.filter(e => e.from === 'c:' + lv + ':' + id).forEach(e => {
        const next = e.to.split(':')[2]; walk(lv + 1, next, line.concat(next));
      });
    };
    data.levels[2].forEach(id => walk(2, id, [id]));
    return out;
  }
  // the Core types for which ok(core) holds, one line per level; says from what when not every way there does
  function coresWith(ok) {
    const all = {}, out = [];
    coreLines().forEach(c => { (all[c.level + ':' + c.element] = all[c.level + ':' + c.element] || []).push(c); });
    [2, 3, 4, 5].forEach(lv => {
      const names = [];
      Object.keys(all).forEach(k => {
        const list = all[k]; if (list[0].level !== lv) return;
        const yes = list.filter(c => { try { return ok(c); } catch (e) { return false; } });
        if (!yes.length) return;
        let note = '';
        if (yes.length < list.length) {
          const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
          // v100: the latest earlier step of the line that tells exactly which ways count
          let i = lv - 3, from;
          for (; i >= 0; i--) {
            from = uniq(yes.map(c => c.line[i]));
            if (list.every(c => (from.indexOf(c.line[i]) >= 0) === (yes.indexOf(c) >= 0))) break;
          }
          note = ' (only ' + (i > 0 ? 'grown from ' : 'if started as ') + from.map(nameOf).join(' or ') + ')';
        }
        names.push(nameOf(list[0].element) + ' Core' + note);
      });
      if (names.length) out.push('Level ' + lv + ': ' + names.join(', '));
    });
    return out;
  }
  function abilitiesOf(m) {
    const H = EL.Hud, out = [];
    const add = (t, more) => { if (t) out.push(t + (more || '')); };
    if (m.flying) add('Flies over buildings and barriers');
    if (m.boss) add('Boss: pushes and statuses affect it less; it cannot be summoned');
    if (m.group > 1) add('One summon brings ' + m.group + ' of them; the stats are for each one');
    add(H.phaseText(m));
    add(H.evadeText(m));
    add(H.dodgeText(m), ' (tower hits and minion attacks)');
    add(H.guardText(m));
    add(H.splitText(m), m.split >= 1 ? ', each with ' + pct(m.splitHp || 0.3) + ' of its health and ' + pct(m.splitDamage || 0.3) +
      ' of its damage; they do not split again' : '');
    add(H.deathSpawnText(m), m.deathSpawn ? ': full strength, and it leaves nothing this way when it dies' : '');
    add(H.venomText(m));
    add(H.stealText(m));
    const trail = H.trailText(m);
    if (trail) add(trail, (m.trailBurn > 0 ? '. The burn lasts ' + secs(m.trailBurnTime || 2000) : '') + '. Trail radius ' + (m.trailRadius || 26) + ' px');
    add(H.rangeText(m), ' (only as your own ally at home; otherwise hand to hand)');
    add(H.arcText(m), ' (second foe within ' + Math.round(m.arcRange || 0) + ' px; half the damage each)');
    add(H.barrierText(m), ' (' + pct(m.barrierHeal || 0) + ' of its max health per hit)');
    return out;
  }

  const toHex = n =>'#' + ('000000' + (n >>> 0).toString(16)).slice(-6);
  const isInput = () => {
    const a = document.activeElement;
    return !!a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
  };

  function limits() {
    const out = {};
    const L = EL.TECH_LIMITS;
    if (L) {
      for (const k of Object.keys(L)) out[k] = L[k];
      ['bleed', 'bleedTime', 'bleedStacks', 'aura', 'auraBlind', 'confuse', 'confuseTime', 'beam', 'filter', 'filterTime', 'poison', 'poisonTime', 'poisonMiss', 'hypno', 'devour'].forEach(k => {
        if (!out[k]) { const f = FALLBACK_STATS[k]; out[k] = { min: f[0], max: f[1], step: f[2], default: f[3] }; }
      });
    } else for (const k of Object.keys(FALLBACK_STATS)) {
      const f = FALLBACK_STATS[k]; out[k] = { min: f[0], max: f[1], step: f[2], default: f[3] };
    }
    return out;
  }
  // v87: tower numbers that are only stored once set
  const GHOST_STATS = {
    ghostEvery: 'Ghost every ms (0 = shoots)', ghostRange: 'Ghost hunting range px', ghostBlind: 'Ghost blinds for ms',
    aetherBonus: 'Extra damage vs Aether-made minions (0.5 = +50%)',
    stun: 'Hits stun for ms (0 = no; not beams, auras, clouds)',   // v90
    stunChance: 'Chance a hit stuns, 0 = always'   // v96
  };
  const boolStats = () => { const b = EL.TECH_BOOL || ['hitsAir', 'lob']; return b.indexOf('inert') < 0 ? b.concat('inert') : b; };
  const boolLabel = k => k === 'nova' ? 'Nova (each attack hits every foe in range at once)' : k === 'strike' ? 'Strike (lands at once, as a bolt from the sky)' : k === 'inert' ? 'Does not attack (unfinished)' : k === 'cloud' ? 'Cloud (no shots; applies poison/filter/blind to all in range)' : k;
  const allDefs = () => (EL.Tech && EL.Tech.list ? EL.Tech.list() : []);
  const isBase = id => (EL.ELEMENTS || []).indexOf(id) >= 0;
  function colorNum(def) {
    if (!def) return 0xffffff;
    if (typeof def.color === 'number') return def.color;
    if (typeof def.color === 'string' && /^#[0-9a-f]{6}$/i.test(def.color)) return parseInt(def.color.slice(1), 16);
    return (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[def.id]) || 0xffffff;
  }

  EL.DevScene = class DevScene extends Phaser.Scene {
    constructor() { super('Dev'); }

    create() {
      this.cameras.main.setBackgroundColor('#0d1020');
      this.sel = null; this.isNew = false; this.cursor = 0; this.resetArmed = false;
      this.treeObjs = []; this.nodePos = {}; this.order = [];
      this.held = {}; this.shift = false; this.drag = null; this.dragMoved = false; this.pinch = null;
      this.bounds = { x0: 0, x1: 400, y0: -200, y1: 200 };
      this.tab = 'elements'; this.saved = {}; this.rsel = null; this.rdata = null; this.ckey = null; this.rtall = false;
      this.msel = null; this.msort = 'type'; this.mrev = false; this.mscroll = 0; this.mrows = []; this.mshown = undefined;   // v98
      this.rpreview = null; this.rlabel = null; this.cleaned = false; this.gameBtn = null; this.canSaveGame = false; this.saving = false;

      // Two cameras: main (title, help, buttons, preview) and treeCam (graph, labels, zones only).
      // Each camera ignores the other's objects, so zoom/scroll of the tree never moves the UI.
      this.treeCam = this.cameras.add(VX, VY, VW, VH);
      const M = o => { this.treeCam.ignore(o); return o; };      // main-camera-only object
      const bg = M(this.add.graphics());
      bg.fillStyle(0x12152a, 1); bg.fillRect(0, 0, TREE_W, EL.H);
      bg.fillStyle(0x2a3050, 1); bg.fillRect(TREE_W - 2, 0, 2, EL.H);
      const strip = this.strip = M(this.add.graphics());   // preview strip band (v98: not on the Minions tab)
      strip.fillStyle(0x0d1020, 1); strip.fillRect(0, VY + VH, TREE_W - 2, EL.H - VY - VH);
      strip.fillStyle(0x2a3050, 1); strip.fillRect(0, VY + VH, TREE_W - 2, 2);
      const title = M(this.add.text(14, 9, 'DEV MODE', { fontFamily: EL.FONT, fontSize: '22px', color: '#ffd34d', fontStyle: 'bold' }));
      let tx = title.x + title.width + 8;
      this.tabBtns = {};
      [['elements', 'Elements [1]'], ['research', 'Crafting [2]'], ['minions', 'Minions [3]']].forEach(b => {
        const t = M(this.add.text(tx, 10, b[1], { fontFamily: EL.FONT, fontSize: '13px', color: '#ffffff', backgroundColor: '#2b3354',
          padding: { x: 5, y: 4 } }).setInteractive({ useHandCursor: true }));
        t.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.setTab(b[0]); });
        this.tabBtns[b[0]] = t;
        tx += t.width + 4;
      });
      this.helpText = M(this.add.text(14, 40, HELP.elements, {
        fontFamily: EL.FONT, fontSize: '12px', color: '#9aa3c7', wordWrap: { width: TREE_W - 30 } }));
      this.zoomBtns = []; this.listBtns = [];
      this.graph = this.add.graphics();
      this.cameras.main.ignore(this.graph);
      this.mbar = this.add.graphics().setScrollFactor(0).setDepth(10);   // v98: list scrollbar
      this.cameras.main.ignore(this.mbar);
      this.previewLabel = M(this.add.text(16, 712, '', { fontFamily: EL.FONT, fontSize: '13px', color: '#c9d0ee' }));
      this.preview = null;

      // zoom buttons (header, outside the tree viewport so they never fight the tree's hit zones)
      let bx = TREE_W - 10;
      [['Fit [F]', () => this.fitView()], ['+ [+]', () => this.zoomBy(1.25)], ['- [-]', () => this.zoomBy(0.8)]].forEach(b => {
        const t = M(this.add.text(bx, 10, b[0], { fontFamily: EL.FONT, fontSize: '14px', color: '#ffffff', backgroundColor: '#2b3354',
          padding: { x: 7, y: 4 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true }));
        t.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); b[1](); });
        bx -= t.width + 6;
        this.zoomBtns.push(t);
      });
      // v98: the Minions tab has sort buttons there, and column headers over its list
      bx = TREE_W - 10;
      [['Reverse [R]', () => this.sortBy(this.msort)], ['Sort [S]', () => this.sortStep(1)]].forEach(b => {
        const t = M(this.add.text(bx, 10, b[0], { fontFamily: EL.FONT, fontSize: '14px', color: '#ffffff', backgroundColor: '#2b3354',
          padding: { x: 7, y: 4 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true }));
        t.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); b[1](); });
        bx -= t.width + 6;
        this.listBtns.push(t);
      });
      this.colHeads = MCOLS.map(c => {
        const t = M(this.add.text(c.x, MY - 11, c.t, { fontFamily: EL.FONT, fontSize: '12px', color: '#9aa3c7', padding: { x: 0, y: 3 } })
          .setOrigin(c.right ? 1 : 0, 0.5).setInteractive({ useHandCursor: true }));
        t.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.sortBy(c.k); });
        return t;
      });
      this.paintTabs();

      // keyboard: not while typing in the form
      this.input.keyboard.disableGlobalCapture();
      this.input.keyboard.on('keydown', ev => this.onKey(ev));
      this.input.keyboard.on('keyup', ev => { this.shift = !!ev.shiftKey; delete this.held[(ev.key || '').toLowerCase()]; });
      this.setupPointer();

      this.buildDom();
      this.onResize = () => this.placeDom();
      window.addEventListener('resize', this.onResize);
      this.scale.on('resize', this.onResize);
      this.events.once('shutdown', () => this.cleanup());
      this.events.once('destroy', () => this.cleanup());

      this.redraw();
      this.fitView();
      const first = allDefs().find(d => !isBase(d.id));
      if (first) this.select(first.id); else this.newDef();
      this.time.delayedCall(50, () => this.placeDom());
    }

    // ---------------------------------------------------------------- tree camera
    inTree(p) { const c = this.treeCam; return p.x >= c.x && p.x <= c.x + c.width && p.y >= c.y && p.y <= c.y + c.height; }

    s2w(sx, sy) {
      const c = this.treeCam, z = c.zoom;
      return { x: c.scrollX + VW / 2 + (sx - VX - VW / 2) / z, y: c.scrollY + VH / 2 + (sy - VY - VH / 2) / z };
    }

    clampView() {
      const c = this.treeCam, b = this.bounds, m = 120;
      const cx = Math.min(b.x1 + m, Math.max(b.x0 - m, c.scrollX + VW / 2));
      const cy = Math.min(b.y1 + m, Math.max(b.y0 - m, c.scrollY + VH / 2));
      c.setScroll(cx - VW / 2, cy - VH / 2);
    }

    zoomAt(z, sx, sy) {
      const c = this.treeCam, w = this.s2w(sx, sy);
      z = Math.min(ZMAX, Math.max(ZMIN, z));
      c.setZoom(z);
      c.setScroll(w.x - VW / 2 - (sx - VX - VW / 2) / z, w.y - VH / 2 - (sy - VY - VH / 2) / z);
      this.clampView();
    }
    zoomBy(f) { this.zoomAt(this.treeCam.zoom * f, VX + VW / 2, VY + VH / 2); }

    fitView() {
      const c = this.treeCam, b = this.bounds;
      const z = Math.min(ZMAX, Math.max(ZMIN, Math.min(1, VW / (b.x1 - b.x0), VH / (b.y1 - b.y0))));
      c.setZoom(z);
      c.setScroll((b.x0 + b.x1) / 2 - VW / 2, (b.y0 + b.y1) / 2 - VH / 2);
    }

    // scroll just enough to keep the keyboard cursor node in view
    ensureVisible() {
      const id = this.order[this.cursor], p = id && this.nodePos[id];
      if (!p) return;
      const c = this.treeCam, z = c.zoom, hw = VW / (2 * z), hh = VH / (2 * z);
      const mx = p.mx || 70, my = p.my || 60;      // margin in world px (node + label)
      let cx = c.scrollX + VW / 2, cy = c.scrollY + VH / 2;
      if (p.x - mx < cx - hw) cx = p.x - mx + hw; else if (p.x + mx > cx + hw) cx = p.x + mx - hw;
      if (p.y - my < cy - hh) cy = p.y - my + hh; else if (p.y + my > cy + hh) cy = p.y + my - hh;
      c.setScroll(cx - VW / 2, cy - VH / 2);
      this.clampView();
    }

    setupPointer() {
      const inp = this.input;
      if (!inp.pointer2) inp.addPointer(1);
      inp.on('pointerdown', p => {
        this.dragMoved = false;
        if (!this.inTree(p)) return;
        this.drag = { x: p.x, y: p.y, sx: this.treeCam.scrollX, sy: this.treeCam.scrollY, moved: false, id: p.id };
        if (this.tab === 'minions') this.drag.sy = this.mscroll;
      });
      inp.on('pointermove', p => {
        const a = inp.pointer1, b = inp.pointer2;
        if (this.tab !== 'minions' && a && b && a.isDown && b.isDown && this.inTree(a) && this.inTree(b)) {      // two-finger pinch
          const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          if (!this.pinch) this.pinch = { d, z: this.treeCam.zoom };
          this.dragMoved = true; this.drag = null;
          this.zoomAt(this.pinch.z * d / this.pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
          return;
        }
        this.pinch = null;
        const g = this.drag;
        if (!g || !p.isDown || p.id !== g.id) return;
        if (!g.moved && Math.hypot(p.x - g.x, p.y - g.y) < 6) return;
        g.moved = true; this.dragMoved = true;
        if (this.tab === 'minions') return this.scrollList(g.sy - (p.y - g.y));
        const z = this.treeCam.zoom;
        this.treeCam.setScroll(g.sx - (p.x - g.x) / z, g.sy - (p.y - g.y) / z);
        this.clampView();
      });
      const up = p => { if (this.drag && this.drag.id === p.id) this.drag = null; this.pinch = null; };
      inp.on('pointerup', up);
      inp.on('pointerupoutside', up);
      inp.on('wheel', (p, objs, dx, dy) => {
        if (!this.inTree(p)) return;
        if (this.tab === 'minions') return this.scrollList(this.mscroll + Math.sign(dy) * 2 * MROW);
        this.zoomAt(this.treeCam.zoom * (dy < 0 ? 1.15 : 1 / 1.15), p.x, p.y);
      });
      this.onBlur = () => { this.held = {}; };
      window.addEventListener('blur', this.onBlur);
    }

    update(time, delta) {
      if (!this.treeCam) return;
      if (isInput()) { this.held = {}; return; }
      if (this.tab === 'minions') return;
      const h = this.held; let dx = 0, dy = 0;
      if (h.a || (this.shift && h.arrowleft)) dx -= 1;
      if (h.d || (this.shift && h.arrowright)) dx += 1;
      if (h.w || (this.shift && h.arrowup)) dy -= 1;
      if (this.shift && h.arrowdown) dy += 1;
      if (!dx && !dy) return;
      const v = 600 * (delta / 1000) / this.treeCam.zoom;
      this.treeCam.setScroll(this.treeCam.scrollX + dx * v, this.treeCam.scrollY + dy * v);
      this.clampView();
    }

    cleanup() {
      if (this.cleaned) return; this.cleaned = true;
      window.removeEventListener('resize', this.onResize);
      if (this.onBlur) window.removeEventListener('blur', this.onBlur);
      if (this.scale) this.scale.off('resize', this.onResize);
      if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
      if (this.input && this.input.keyboard) this.input.keyboard.enableGlobalCapture();
    }

    // ---------------------------------------------------------------- tree
    redraw() {
      this.treeObjs.forEach(o => o.destroy()); this.treeObjs = [];
      this.mbar.clear();
      if (this.tab === 'minions') return this.redrawMinions();
      if (this.tab === 'research') return this.redrawResearch();
      const defs = allDefs(), tier = id => (EL.Tech.tier ? EL.Tech.tier(id) - 1 : isBase(id) ? 0 : 1);
      const cols = [];
      defs.forEach(d => { const t = tier(d.id); (cols[t] = cols[t] || []).push(d); });
      for (let i = 0; i < cols.length; i++) cols[i] = cols[i] || [];
      const T = cols.length, pos = {}; this.order = [];
      const groups = [];                           // v92: a column's elements in groups with the same first ingredient
      let hy = 0;
      cols.forEach((col, t) => {                   // natural size: fixed column and row spacing
        const x = X0 + t * COL_W;
        const list = [];
        col.forEach(d => {
          const first = (d.recipe && d.recipe[0]) || null;
          let gr = list.find(o => o.first === first);
          if (!gr) list.push(gr = { first, x, ds: [] });
          gr.ds.push(d);
        });
        // in the order of those ingredients in the columns before; the rest keeps the order of the element list
        const at = gr => { const i = this.order.indexOf(gr.first); return i < 0 ? 1e9 : i; };
        list.map((gr, i) => ({ gr, i })).sort((a, b) => at(a.gr) - at(b.gr) || a.i - b.i).forEach((o, i) => { list[i] = o.gr; });
        const h = Math.max(0, col.length - 1) * ROW_H + Math.max(0, list.length - 1) * GROUP_GAP;
        hy = Math.max(hy, h / 2);
        let y = -h / 2;
        const ids = [];
        list.forEach(gr => {
          gr.y0 = y;
          gr.ds.forEach(d => { pos[d.id] = { x, y, d }; ids.push(d.id); gr.y1 = y; y += ROW_H; });
          y += GROUP_GAP;
          if (gr.first) groups.push(gr);
        });
        this.order.push(...ids);
      });
      this.bounds = { x0: X0 - 90, x1: X0 + Math.max(0, T - 1) * COL_W + 90, y0: -hy - 50, y1: hy + 65 };
      this.nodePos = pos;
      const g = this.graph; g.clear();
      groups.forEach(gr => {                       // a tint in the first ingredient's colour behind each group
        const c = pos[gr.first] ? colorNum(pos[gr.first].d) : 0x4a5382, w = COL_W - 16, top = gr.y0 - 32, h = gr.y1 - gr.y0 + 82;
        g.fillStyle(c, 0.12); g.fillRoundedRect(gr.x - w / 2, top, w, h, 12);
        g.lineStyle(2, c, 0.55); g.strokeRoundedRect(gr.x - w / 2, top, w, h, 12);
      });
      // edges
      g.lineStyle(2, 0x4a5382, 1);
      defs.forEach(d => (d.recipe || []).forEach(r => {
        if (pos[r] && pos[d.id]) g.lineBetween(pos[r].x, pos[r].y, pos[d.id].x, pos[d.id].y);
      }));
      this.order.forEach((id, idx) => {
        const p = pos[id], c = colorNum(p.d), selected = id === this.sel;
        if (selected) { g.lineStyle(4, 0xffffff, 1); g.strokeCircle(p.x, p.y, 25); }
        if (idx === this.cursor && !isInput()) { g.lineStyle(2, 0xffd34d, 1); g.strokeCircle(p.x, p.y, 29); }
        g.fillStyle(c, 1); g.fillCircle(p.x, p.y, 19);
        g.lineStyle(2, 0x0b0d16, 1); g.strokeCircle(p.x, p.y, 19);
        const t = this.add.text(p.x, p.y + 30, (p.d.name || id) + (p.d.modified ? ' *' : ''), {
          fontFamily: EL.FONT, fontSize: '12px', color: selected ? '#ffffff' : '#c9d0ee', align: 'center',
          fontStyle: selected ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: 3, wordWrap: { width: COL_W - 20 }
        }).setOrigin(0.5, 0);
        // zone covers the circle and the whole label, stopping before the next row (top at p.y + ROW_H - 24)
        const zb = Math.min(p.y + ROW_H - 24, p.y + 30 + t.height + 4), zt = p.y - 24;
        const zw = Math.min(COL_W - 10, Math.max(110, t.width + 10));
        const z = this.add.zone(p.x, (zt + zb) / 2, zw, zb - zt).setInteractive({ useHandCursor: true });
        // select on release, and only if the press was not a drag
        z.on('pointerup', () => { if (this.dragMoved) return; this.cursor = idx; this.select(id); });
        this.cameras.main.ignore([t, z]);
        this.treeObjs.push(t, z);
      });
    }

    onKey(ev) {
      if (isInput()) return;
      const k = (ev.key || '').toLowerCase();
      const n = this.order.length;
      this.shift = !!ev.shiftKey; this.held[k] = true;
      if (this.tab === 'minions') return this.onMinionKey(k, ev);
      if (k === '+' || k === '=') return this.zoomBy(1.25);
      if (k === '-' || k === '_') return this.zoomBy(0.8);
      if ((k === '1' || k === '2' || k === '3') && !ev.ctrlKey && !ev.metaKey && !ev.altKey) return this.setTab(k === '1' ? 'elements' : k === '2' ? 'research' : 'minions');
      if (k === 'f') return this.fitView();
      if (k === 'w' || k === 'a' || k === 'd') return;           // held: panned in update()
      if (ev.shiftKey && k.indexOf('arrow') === 0) return;       // Shift+arrows pan the view
      if (k === 'b') return this.back();
      if (k === 'p') return this.playTest();
      if (this.tab === 'research') return this.onResearchKey(k);
      if (k === 'n') return this.newDef();
      if (k === 's') return this.doSave();
      if (k === 'delete') return this.doDelete();
      if (k === 'g') return this.saveToGame();
      if (k === 'e') return this.toggleBox('export');
      if (k === 'i') return this.toggleBox('import');
      if (k === 'r') return this.doReset();
      if (!n) return;
      const col = id => (EL.Tech.tier ? EL.Tech.tier(id) - 1 : 0);
      const cur = this.order[this.cursor];
      let moved = false;
      if (k === 'arrowdown' || k === 'arrowup') {
        const same = this.order.filter(id => col(id) === col(cur));
        const i = same.indexOf(cur), j = (i + (k === 'arrowdown' ? 1 : -1) + same.length) % same.length;
        this.cursor = this.order.indexOf(same[j]); moved = true;
      } else if (k === 'arrowleft' || k === 'arrowright') {
        const nt = col(cur) + (k === 'arrowright' ? 1 : -1);
        const cand = this.order.filter(id => col(id) === nt);
        if (cand.length) {
          const cy = this.nodePos[cur].y;
          cand.sort((a, b) => Math.abs(this.nodePos[a].y - cy) - Math.abs(this.nodePos[b].y - cy));
          this.cursor = this.order.indexOf(cand[0]); moved = true;
        }
      } else if (k === 'enter' || k === ' ') {
        return this.select(cur);
      }
      if (moved) { this.ensureVisible(); this.redraw(); }
    }

    // ---------------------------------------------------------------- tabs
    paintTabs() {
      Object.keys(this.tabBtns).forEach(k => {
        const on = k === this.tab;
        this.tabBtns[k].setBackgroundColor(on ? '#ffd34d' : '#2b3354').setColor(on ? '#12152a' : '#ffffff');
      });
      this.helpText.setText(HELP[this.tab]);
      const list = this.tab === 'minions';   // v98
      (this.zoomBtns || []).forEach(t => t.setVisible(!list));
      (this.listBtns || []).concat(this.colHeads || []).forEach(t => t.setVisible(list));
      if (this.strip) this.strip.setVisible(!list);
    }

    setTab(tab) {
      if (tab === this.tab) return;
      const c = this.treeCam;
      this.saved[this.tab] = { cursor: this.cursor, order: this.order, nodePos: this.nodePos, bounds: this.bounds,
        zoom: c.zoom, sx: c.scrollX, sy: c.scrollY, panel: this.root.scrollTop };
      const a = document.activeElement;
      if (a && this.root.contains(a) && a.blur) a.blur();
      if (this.resetArmed) this.disarmReset();
      this.drag = null; this.pinch = null;
      this.tab = tab;
      this.rshown = undefined;     // rebuild the details: elements may have been edited meanwhile
      this.mshown = undefined;
      // v98: the Minions list has its own, taller viewport and never zooms
      if (tab === 'minions') { c.setViewport(VX, MY, VW, MH); c.setZoom(1); } else c.setViewport(VX, VY, VW, VH);
      const v = this.saved[tab];
      if (v) { this.cursor = v.cursor; this.order = v.order; this.nodePos = v.nodePos; this.bounds = v.bounds; }
      else { this.cursor = 0; this.order = []; this.nodePos = {}; }
      this.paintTabs();
      this.applyTabDom();
      this.redraw();
      if (tab !== 'minions') {
        if (v) { c.setZoom(v.zoom); c.setScroll(v.sx, v.sy); this.clampView(); }
        else this.homeResearchView();
      }
      this.root.scrollTop = v ? v.panel : 0;
      this.showPreviewTab();
    }

    // Show only the active tab's panel parts. Nothing is rebuilt, so unsaved typing survives.
    applyTabDom() {
      const el = this.tab === 'elements';
      this.editOnly.concat(this.gameBtn || []).forEach(e => { e.style.display = el ? '' : 'none'; });
      this.rdetail.style.display = this.tab === 'research' ? '' : 'none';
      this.mdetail.style.display = this.tab === 'minions' ? '' : 'none';
    }

    showPreviewTab() {
      const el = this.tab === 'elements';
      [this.previewLabel, this.preview, this.preview2, this.preview3].forEach(o => { if (o) o.setVisible(el); });
      [this.rpreview, this.rlabel].forEach(o => { if (o) o.setVisible(this.tab === 'research'); });
    }

    // ---------------------------------------------------------------- minions (v98)
    redrawMinions() {
      const rows = this.mrows = sortRows(minionRows(), this.msort, this.mrev);
      if (!rows.some(r => r.id === this.msel)) this.msel = rows.length ? rows[0].id : null;
      const g = this.graph; g.clear();
      const keep = o => { this.cameras.main.ignore(o); this.treeObjs.push(o); return o; };
      MCOLS.forEach((c, i) => {
        const on = c.k === this.msort;
        this.colHeads[i].setText(c.t + (on ? (this.mrev ? ' \u25bc' : ' \u25b2') : '')).setColor(on ? '#ffd34d' : '#9aa3c7');
        this.colHeads[i].input.hitArea.setSize(this.colHeads[i].width, this.colHeads[i].height);
      });
      rows.forEach((r, i) => {
        const y = i * MROW, mid = y + MROW / 2, selected = r.id === this.msel;
        g.fillStyle(selected ? 0x2b3354 : i % 2 ? 0x171b30 : 0x1a1e36, 1); g.fillRoundedRect(4, y + 1, VW - 14, MROW - 2, 6);
        if (selected) { g.lineStyle(2, 0xffffff, 1); g.strokeRoundedRect(4, y + 1, VW - 14, MROW - 2, 6); }
        const key = 'enemy_' + r.id;
        if (this.textures.exists(key)) {
          const im = keep(this.add.image(24, mid, key));
          im.setScale(Math.min(1, 34 / im.width, (MROW - 4) / im.height));
        } else { g.fillStyle(colorOf(r.m.element), 1); g.fillCircle(24, mid, 9); }
        const cells = { name: r.name, type: r.role.name, energy: r.tile ? 'tile' : isFinite(r.cost) ? num1(r.cost) : '-',
          hp: num1(r.hp), damage: num1(r.damage), rate: num1(r.rate), speed: num1(r.speed), moves: r.moves };
        MCOLS.forEach(c => {
          const t = keep(this.add.text(c.x, mid, cells[c.k], { fontFamily: EL.FONT, fontSize: '12px',
            color: c.k === 'type' ? r.role.color : c.k === 'name' ? '#ffffff' : '#c9d0ee' }).setOrigin(c.right ? 1 : 0, 0.5));
          const max = c.k === 'name' ? MCOLS[1].x - c.x - 4 : 0;
          if (max && t.width > max) t.setScale(max / t.width);
        });
        const z = keep(this.add.zone(VW / 2 - 3, mid, VW - 14, MROW).setInteractive({ useHandCursor: true }));
        z.on('pointerup', () => { if (!this.dragMoved) this.selectMinion(r.id); });
      });
      this.scrollList(this.mscroll);
      if (this.mshown !== this.msel) this.showMinion();
    }

    scrollList(y) {
      const total = this.mrows.length * MROW, max = Math.max(0, total - MH);
      this.mscroll = Math.min(max, Math.max(0, Math.round(y / MROW) * MROW));
      this.treeCam.setScroll(0, this.mscroll);
      const b = this.mbar; b.clear();
      if (!max) return;
      const h = Math.max(30, MH * MH / total);
      b.fillStyle(0x2a3050, 1); b.fillRect(VW - 7, 0, 5, MH);
      b.fillStyle(0x7d88b8, 1); b.fillRect(VW - 7, (MH - h) * this.mscroll / max, 5, h);
    }

    showRow() {
      const i = this.mrows.findIndex(r => r.id === this.msel);
      if (i < 0) return;
      this.scrollList(Math.min(i * MROW, Math.max((i + 1) * MROW - MH, this.mscroll)));
    }

    selectMinion(id) {
      this.msel = id;
      this.redraw(); this.showRow();
    }

    sortBy(key) {
      if (key === this.msort) this.mrev = !this.mrev; else { this.msort = key; this.mrev = false; }
      this.redraw(); this.showRow();
    }

    sortStep(d) {
      const i = MCOLS.findIndex(c => c.k === this.msort);
      this.sortBy(MCOLS[(i + d + MCOLS.length) % MCOLS.length].k);
    }

    onMinionKey(k, ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (k === '1') return this.setTab('elements');
      if (k === '2') return this.setTab('research');
      if (k === 'b') return this.back();
      if (k === 'p') return this.playTest();
      if (k === 's') return this.sortStep(ev.shiftKey ? -1 : 1);
      if (k === 'r') return this.sortBy(this.msort);
      const n = this.mrows.length, i = this.mrows.findIndex(r => r.id === this.msel);
      if (!n) return;
      const page = Math.floor(MH / MROW) - 1;
      const to = k === 'arrowdown' ? (i + 1) % n : k === 'arrowup' ? (i - 1 + n) % n : k === 'pagedown' ? Math.min(n - 1, i + page)
        : k === 'pageup' ? Math.max(0, i - page) : k === 'home' ? 0 : k === 'end' ? n - 1 : -1;
      if (to >= 0) this.selectMinion(this.mrows[to].id);
    }

    showMinion() {
      this.mshown = this.msel;
      const mk = this.mk, box = this.mdetail, r = this.mrows.find(x => x.id === this.msel);
      box.innerHTML = '';
      this.root.scrollTop = 0;
      if (!r) return;
      const m = r.m, id = r.id;
      const line = (t, color) => { const e = mk('div', { text: t, className: 'line' }); if (color) e.style.color = color; box.appendChild(e); };
      const head = t => box.appendChild(mk('label', { text: t }));
      const note = t => box.appendChild(mk('div', { className: 'note', text: t }));

      const top = mk('div', { className: 'mhead' }), pic = mk('div', { className: 'mpic' });
      if (this.textures.exists('enemy_' + id)) {
        const src = this.textures.get('enemy_' + id).getSourceImage(), k = Math.min(2, 76 / src.width, 76 / src.height);
        pic.appendChild(mk('img', { src: this.textures.getBase64('enemy_' + id), alt: '', width: Math.round(src.width * k), height: Math.round(src.height * k) }));
      }
      const title = mk('div');
      title.appendChild(mk('h3', { text: m.name || id }));
      const type = mk('div', { className: 'line', text: r.role.name + ' - goes for ' + r.role.goes }); type.style.color = r.role.color;
      title.appendChild(type);
      top.appendChild(pic); top.appendChild(title); box.appendChild(top);

      head('Element');
      line(m.element ? nameOf(m.element) : 'none');

      const tiles = onlyTiles(id);
      if (tiles.length) {
        head('How it comes into play');
        note('Not summoned from the Lodge and has no energy price there. A tile calls it during home waves.');
        tiles.forEach(k => {
          const td = EL.ELEMENT_DEFS[k].tile, n = isFinite(r.cost) && r.cost > 0 ? Math.floor(td.summon / r.cost) : 0;
          const max = EL.Hud.onlyMax(k);
          line((td.name || nameOf(k)) + ' tile: ' + n + ' per home wave (' + num1(td.summon) + ' tile energy, ' + num1(r.cost) + ' each)' +
            (max ? ', max ' + max + ' such tiles work' : ''));
          const who = coresWith(c => EL.Elements.allowedFor(c, k) === true);
          note(who.length ? 'Cores that can place this tile:' : 'No Core can place this tile yet.');
          who.forEach(t => line(t));
        });
      } else {
        head('Unlocked by');
        if (!m.element) line('Every Core');
        else if ((EL.ELEMENTS || []).indexOf(m.element) >= 0) {
          const el = nameOf(m.element);
          line('Every Core that started as ' + el + ' (level 2 and up)');
          if (EL.PORTAL_BASE && EL.PORTAL_BASE.elements.indexOf(m.element) >= 0) {
            line('Or any base, once your Portal Core has ' + el + ' (possible if your main Core type is made with ' + el + ')');
          }
        } else {
          const who = coresWith(c => EL.Summoner.lineage(c.level, c.element, c).indexOf(m.element) >= 0);
          who.forEach(t => line(t));
          if (!who.length) note('No Core unlocks it yet');
        }
        if (m.boss) note('A boss cannot be summoned');
      }

      head('Stats (before Crafter bonuses)');
      const grid = mk('div', { className: 'stats' });
      const stat = (label, v) => {
        const d = mk('div', { className: 'stat' }); d.appendChild(mk('span', { text: label })); d.appendChild(mk('b', { text: v })); grid.appendChild(d);
      };
      const dps = m.rate > 0 ? m.damage * 1000 / m.rate : 0;
      if (!r.tile && isFinite(r.cost)) stat(m.group > 1 ? 'Energy (for ' + m.group + ')' : 'Energy', num1(r.cost));
      if (m.group > 1) stat('Group', num1(m.group));
      if (m.hp) stat('HP', num1(m.hp));
      if (m.damage) stat('Damage', num1(m.damage));
      if (m.rate) stat('Attacks every', secs(m.rate));
      if (dps) stat('Damage per second', String(Math.round(dps * 10) / 10));
      if (m.speed) stat('Speed (px/s)', num1(m.speed));
      stat('Moves', r.moves);
      if (m.size) stat('Size', num1(m.size));
      if (m.score) stat('Score', num1(m.score));
      box.appendChild(grid);

      const ab = abilitiesOf(m);
      if (ab.length) { head('Special abilities'); ab.forEach(t => line('\u2022 ' + t)); }
    }

    // ---------------------------------------------------------------- crafting tree
    // First view: natural size; content too tall or wide starts at its top left.
    homeResearchView() {
      const c = this.treeCam, b = this.bounds, w = b.x1 - b.x0, h = b.y1 - b.y0;
      c.setZoom(1);
      c.setScroll(w <= VW ? b.x0 + (w - VW) / 2 : b.x0, h <= VH ? b.y0 + (h - VH) / 2 : b.y0);
    }

    // v70: which level 4/5 row shows its recipe cards: the selected Core's (or selected recipe's), else none
    shownRow() {
      const data = this.rdata, p = String(this.rsel || '').split(':');
      if (!data) return null;
      if (p[0] === 'c') return data.rows.find(r => r.level === +p[1] && r.id === p[2]) || null;
      if (p[0] === 'r') return data.rows.find(r => r.id === p[1]) || null;
      return null;
    }

    // is `key` a Core node or a recipe, shown right now or not
    researchKey(key) {
      const data = this.rdata, p = String(key || '').split(':');
      if (!data) return false;
      if (p[0] === 'c') return (data.levels[+p[1]] || []).indexOf(p[2]) >= 0;
      return p[0] === 'r' && data.rows.some(r => r.id === p[1] && r.items.some(it => it.o.id === p[2]));
    }

    redrawResearch() {
      const data = this.rdata = researchData();
      const g = this.graph; g.clear();
      const keep = o => { this.cameras.main.ignore(o); this.treeObjs.push(o); return o; };
      const text = (x, y, str, style) => keep(this.add.text(x, y, str, Object.assign({ fontFamily: EL.FONT, fontSize: '11px', color: '#c9d0ee' }, style)));
      const hasL5 = data.levels[5].length > 0;
      const lvs = hasL5 ? [2, 3, 4, 5] : [2, 3, 4];
      const step = hasL5 ? 74 : 88, x0 = hasL5 ? 36 : 38;
      const colX = {}; lvs.forEach((lv, i) => { colX[lv] = x0 + i * step; });
      const cardX = colX[lvs[lvs.length - 1]] + (hasL5 ? 42 : 48), cardW = RES_W - 4 - cardX;
      if (this.rsel && !this.researchKey(this.rsel)) this.rsel = null;
      const shown = this.shownRow();

      // v70: only the Cores set the height, so every Core fits the view without scrolling. v92: the longest column decides,
      // and every column spreads its Cores evenly over the whole height
      const n = Math.max(1, ...lvs.map(lv => data.levels[lv].length));
      const total = n * Math.max(NODE_GAP, Math.min(RES_ROW, Math.floor((VH - RES_HEAD - 4) / n)));
      const pos = {};
      // near(edge, key) = the node next to Core `key` on that edge, or false. Cores go in the order of those nodes, to keep lines short
      const place = (lv, near) => {
        const mean = id => {
          const ys = near ? data.edges.map(e => near(e, 'c:' + lv + ':' + id)).filter(k => k && pos[k]).map(k => pos[k].y) : [];
          return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 1e9;
        };
        const ids = data.levels[lv].map((id, i) => ({ id, i, m: mean(id) })).sort((a, b) => a.m - b.m || a.i - b.i);
        ids.forEach((o, i) => {
          pos['c:' + lv + ':' + o.id] = { x: colX[lv], y: RES_HEAD + (i + 0.5) * total / ids.length, lv, id: o.id, col: lv - 2 };
        });
      };
      const child = (e, key) => e.from === key && e.to, parent = (e, key) => e.to === key && e.from;
      place(4); place(3, child); place(2, child);
      if (hasL5) place(5, parent);
      const rows = data.rows.map(row => ({ row, cy: pos['c:' + row.level + ':' + row.id].y }));

      // the shown row's cards; long lists (level 5) drop the numbers line so they stay short
      const items = shown ? shown.items : [];
      const make = compact => items.map(it => {
        const cost = text(0, 0, it.mix, { color: '#ffd34d', fontSize: compact ? '10px' : '11px' }).setOrigin(1, 0.5);
        const name = text(0, 0, it.o.name || it.o.id, { fontSize: '12px', color: '#e8ecff',
          wordWrap: { width: cardW - cost.width - 24, useAdvancedWrap: true } }).setOrigin(0, 0.5);
        const head = Math.max(compact ? 20 : CARD_H - 6, Math.ceil(name.height) + 6);
        // v65: a recipe card also says what the result does, in words and in numbers
        const wrap = { width: cardW - 18, useAdvancedWrap: true };
        const desc = text(0, 0, it.o.desc || '', { wordWrap: wrap, fontSize: compact ? '10px' : '11px' });
        const fx = compact ? null : text(0, 0, effectsOf(it.o).join('\n'), { color: '#7dffb0', wordWrap: wrap });
        return { it, cost, name, head, desc, fx, h: head + Math.ceil(desc.height + (fx ? fx.height : 0)) + 6 };
      });
      let gap = CARD_GAP;
      const label = items.some(it => it.third) ? 18 : 0;
      const sum = list => list.reduce((s, c) => s + c.h + gap, -gap) + label;
      let cards = make(false);
      if (cards.length && sum(cards) > total) {
        cards.forEach(c => [c.cost, c.name, c.desc, c.fx].forEach(o => o.destroy()));
        cards = make(true); gap = 2;
      }
      const stack = cards.length ? sum(cards) : 0;
      const at = shown ? rows.find(r => r.row === shown) : null;
      const top = !at ? RES_HEAD : Math.max(RES_HEAD, Math.min(at.cy - stack / 2, RES_HEAD + total - stack));

      let cy = top, labelY = null;
      cards.forEach(c => {
        if (c.it.third && labelY === null) { labelY = cy + 7; cy += label; }
        pos['r:' + shown.id + ':' + c.it.o.id] = { x: cardX + cardW / 2, y: cy + c.h / 2, col: lvs.length, card: c, row: shown,
          o: c.it.o, owner: c.it.owner, mx: cardW / 2 + 8, my: c.h / 2 + 12 };
        cy += c.h + gap;
      });

      // order: column by column, top to bottom
      this.nodePos = pos;
      this.order = Object.keys(pos).sort((a, b) => pos[a].col - pos[b].col || pos[a].y - pos[b].y);
      const bottom = Math.max(RES_HEAD + total, cards.length ? top + stack : 0);
      this.bounds = { x0: 0, x1: RES_W, y0: 0, y1: bottom };
      this.cursor = Math.max(0, this.order.indexOf(this.ckey));

      lvs.forEach(lv => text(colX[lv], 4, 'Level ' + lv, { color: '#9aa3c7' }).setOrigin(0.5, 0));
      text(cardX + cardW / 2, 4, 'Crafter recipes', { color: '#9aa3c7' }).setOrigin(0.5, 0);

      // hint, or the tint behind the shown cards and the lines to them
      if (!cards.length) {
        const hint = !this.rsel ? 'Click a Core to see its Crafter recipes'
          : !shown ? 'This Core has no recipes: crafting starts at level 4' : 'No recipes yet';
        text(cardX + cardW / 2, at ? at.cy : RES_HEAD + total / 2, hint, { color: '#9aa3c7', fontSize: '12px', align: 'center',
          wordWrap: { width: cardW - 20, useAdvancedWrap: true } }).setOrigin(0.5);
      } else {
        const col = colorOf(shown.id), p = pos['c:' + shown.level + ':' + shown.id];
        g.fillStyle(col, 0.08); g.fillRoundedRect(cardX - 4, top - 3, cardW + 8, stack + 6, 8);
        cards.forEach(c => {
          const key = 'r:' + shown.id + ':' + c.it.o.id;
          const on = key === this.rsel || this.rsel === 'c:' + shown.level + ':' + shown.id;
          g.lineStyle(2, col, on ? 1 : 0.4); g.lineBetween(p.x, p.y, cardX, pos[key].y);
        });
        if (labelY !== null) text(cardX + cardW / 2, labelY, 'With a level 2 Crafter:', { color: '#9aa3c7' }).setOrigin(0.5);
      }
      data.edges.forEach(e => {
        const a = pos[e.from], b = pos[e.to];
        if (!a || !b) return;
        const on = e.from === this.rsel || e.to === this.rsel;
        g.lineStyle(on ? 3 : 2, colorOf(b.id), on ? 1 : 0.5); g.lineBetween(a.x, a.y, b.x, b.y);
      });

      this.order.forEach((key, idx) => {
        const p = pos[key], selected = key === this.rsel, cur = idx === this.cursor && !isInput();
        let zone;
        if (p.card) {
          const c = p.card, l = cardX, t = p.y - c.h / 2;
          g.fillStyle(0x1a1e36, 1); g.fillRoundedRect(l, t, cardW, c.h, 7);
          g.lineStyle(selected ? 3 : 1, selected ? 0xffffff : colorOf(p.row.id), 1); g.strokeRoundedRect(l, t, cardW, c.h, 7);
          if (cur) { g.lineStyle(2, 0xffd34d, 1); g.strokeRoundedRect(l - 3, t - 2, cardW + 6, c.h + 4, 9); }
          c.name.setPosition(l + 9, t + c.head / 2); c.cost.setPosition(l + cardW - 9, t + c.head / 2);
          c.desc.setPosition(l + 9, t + c.head);
          if (c.fx) c.fx.setPosition(l + 9, t + c.head + c.desc.height + 2);
          zone = keep(this.add.zone(p.x, p.y, cardW, c.h));
        } else {
          if (selected) { g.lineStyle(3, 0xffffff, 1); g.strokeCircle(p.x, p.y, 15); }
          if (cur) { g.lineStyle(2, 0xffd34d, 1); g.strokeCircle(p.x, p.y, 18); }
          g.fillStyle(colorOf(p.id), 1); g.fillCircle(p.x, p.y, 11);
          g.lineStyle(2, 0x0b0d16, 1); g.strokeCircle(p.x, p.y, 11);
          const t = text(p.x, p.y + 13, nameOf(p.id), { color: selected ? '#ffffff' : '#c9d0ee', align: 'center',
            fontStyle: selected ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: 3,
            wordWrap: { width: step } }).setOrigin(0.5, 0);
          if (t.width > step) t.setScale(step / t.width);   // v92: one long word (Will-o'-the-wisp) shrinks instead of breaking
          const zb = Math.min(p.y + 42, p.y + 13 + t.displayHeight);
          zone = keep(this.add.zone(p.x, (p.y - 13 + zb) / 2, step - 8, zb - p.y + 13));
        }
        zone.setInteractive({ useHandCursor: true });
        zone.on('pointerup', () => { if (!this.dragMoved) this.selectResearch(key); });
      });
      // a tall card list may have left the view scrolled: go back once it fits again
      const tall = bottom > VH;
      if (this.rtall && !tall) this.homeResearchView();
      this.rtall = tall;
      // texts and cards are re-made each time: the panel and preview only change on selection
      if (this.rshown !== this.rsel) this.showResearch();
    }

    selectResearch(key, reveal) {
      if (!this.researchKey(key)) return;
      this.rsel = this.ckey = key;
      this.redraw();                 // builds the cards of the selected Core
      if (reveal) { this.ensureVisible(); }
    }

    onResearchKey(k) {
      const cur = this.order[this.cursor], p = this.nodePos[cur];
      if (!p) return;
      if (k === 'enter' || k === ' ') return this.selectResearch(cur);
      let next = null;
      if (k === 'arrowdown' || k === 'arrowup') {
        const same = this.order.filter(id => this.nodePos[id].col === p.col);
        next = same[(same.indexOf(cur) + (k === 'arrowdown' ? 1 : -1) + same.length) % same.length];
      } else if (k === 'arrowleft' || k === 'arrowright') {
        const dir = k === 'arrowright' ? 1 : -1;
        const cols = this.order.map(id => this.nodePos[id].col).filter(c => (c - p.col) * dir > 0);
        if (!cols.length) return;
        const nc = dir > 0 ? Math.min.apply(null, cols) : Math.max.apply(null, cols);
        const dy = id => Math.abs(this.nodePos[id].y - p.y);
        next = this.order.filter(id => this.nodePos[id].col === nc).sort((a, b) => dy(a) - dy(b))[0];
      }
      if (!next) return;
      this.cursor = this.order.indexOf(next); this.ckey = next;
      this.ensureVisible(); this.redraw();
    }

    // ---------------------------------------------------------------- crafting details
    showResearch() {
      this.rshown = this.rsel;
      const mk = this.mk, box = this.rdetail, p = this.nodePos[this.rsel], data = this.rdata;
      box.innerHTML = '';
      this.showResearchPreview(p);
      if (!data) return;
      if (!p) {
        box.appendChild(mk('div', { className: 'note', text: 'Click a Core to see its Crafter recipes' }));
        return;
      }
      const note = t => box.appendChild(mk('div', { className: 'note', text: t }));
      const line = t => box.appendChild(mk('div', { text: t, className: 'line' }));
      const head = t => box.appendChild(mk('label', { text: t }));
      const link = (t, key) => {
        const b = this.mkBtn(t, () => this.selectResearch(key, true));
        b.className = 'lnk'; box.appendChild(b);
      };
      const title = (t, color) => {
        const h = mk('h3'), dot = mk('span', { className: 'dot' });
        dot.style.background = toHex(color);
        h.appendChild(dot); h.appendChild(document.createTextNode(t)); box.appendChild(h);
      };

      if (!p.card) {
        title(nameOf(p.id) + ' Core (level ' + p.lv + ')', colorOf(p.id));
        head('How to get it');
        if (p.lv === 2) line('Infuse ' + nameOf(p.id) + ' into a level 1 Core');
        else {
          const ways = data.edges.filter(e => e.to === this.rsel);
          ways.forEach(e => line(nameOf(e.parent) + ' Core (level ' + (p.lv - 1) + ') + ' + nameOf(e.via)));
          if (!ways.length) note('No way to reach it yet');
        }
        if (p.lv < 4) { head('Crafting'); note('It starts at level 4'); return; }
        const row = data.rows.find(r => r.level === p.lv && r.id === p.id);
        const items = (row && row.items) || [];
        if (!items.length) { head('Crafting'); note('No recipes yet'); return; }
        head('Crafter recipes');
        note('Needs a Crafter. One result can be active at a time' +
          (p.lv === 5 ? '. This Core also keeps the recipes of the level 4 Core it grew from' : ''));
        let told = false;
        items.forEach(it => {
          if (it.third && !told) { told = true; head('With a level 2 Crafter (third element)'); }
          link(it.o.name + ' - ' + it.mix, 'r:' + p.id + ':' + it.o.id);
          note(it.o.desc || '');
        });
        return;
      }

      const o = p.o, owner = p.owner;
      const ownerLv = data.levels[4].indexOf(owner) >= 0 ? 4 : 5;
      title(o.name || o.id, colorOf(owner));
      line(o.desc || '');
      head('Recipe'); line(p.card.it.mix);
      head(p.card.it.third ? 'Its first two elements come from' : 'Core that has it');
      link(nameOf(owner) + ' Core (level ' + ownerLv + ')', 'c:' + ownerLv + ':' + owner);
      const third = p.card.it.third;
      // v94: the Cores that can grow from the owner, only the one the recipe belongs to when it says so
      const keepers = data.rows.filter(r => r.id !== owner && (!o.only || r.id === o.only) &&
        data.edges.some(e => e.from === 'c:4:' + owner && e.to === 'c:' + r.level + ':' + r.id));
      if (keepers.length) {
        note(third ? 'Made with a level 2 Crafter at level 5 by' : 'Kept at level 5 by');
        keepers.forEach(r => link(nameOf(r.id) + ' Core (level ' + r.level + ')', 'c:' + r.level + ':' + r.id));
      }
      head('Needs');
      const needCore = 'A level ' + ownerLv + ' ' + nameOf(owner) + ' Core' + (keepers.length ? ' (or a level 5 Core grown from it)' : '');
      const grown = o.only ? (/^[aeiou]/i.test(nameOf(o.only)) ? 'An ' : 'A ') + nameOf(o.only) + ' Core (no other type can make it), grown from the '
        : 'A level 5 Core grown from the ';
      line(third ? grown + nameOf(owner) + ' Core, and a level 2 Crafter' : needCore + ' and a Crafter');
      note('One result can be active at a time. Pick it in the Crafter [C] and lock it between waves; selling the Crafter removes it');
      head('Effect');
      effectsOf(o).forEach(line);
    }

    showResearchPreview(p) {
      if (this.rpreview) { this.rpreview.destroy(); this.rpreview = null; }
      if (!this.rlabel) {
        this.rlabel = this.add.text(150, 694, '', { fontFamily: EL.FONT, fontSize: '13px', color: '#c9d0ee' });
        this.treeCam.ignore(this.rlabel);
      }
      this.rlabel.setText('');
      if (p) {
        const id = p.card ? p.row.id : p.id, lv = p.card ? p.row.level : p.lv;
        let key = null;
        try { key = EL.makeCoreTexture ? EL.makeCoreTexture(this, id, lv) : null; } catch (e) { key = null; }
        if (key && this.textures.exists(key)) {
          this.rpreview = this.add.image(76, (VY + VH + EL.H) / 2, key);
          this.rpreview.setScale((EL.H - VY - VH - 10) / Math.max(this.rpreview.width, this.rpreview.height, 1));
          this.treeCam.ignore(this.rpreview);
        }
        this.rlabel.setText('Preview: ' + nameOf(id) + ' Core, level ' + lv);
      }
      this.showPreviewTab();
    }

    // ---------------------------------------------------------------- DOM
    buildDom() {
      const css = document.createElement('style');
      css.textContent =
        '.ekd{position:fixed;box-sizing:border-box;overflow-y:auto;background:#12152a;color:#e8ecff;' +
        'font:13px system-ui,Segoe UI,Arial,sans-serif;padding:10px 12px;border-left:2px solid #2a3050;z-index:50}' +
        '.ekd *{box-sizing:border-box;font-family:inherit}' +
        '.ekd h3{margin:4px 0 8px;font-size:16px;color:#ffd34d}' +
        '.ekd label{display:block;margin:6px 0 2px;color:#9aa3c7;font-size:12px}' +
        '.ekd input[type=text],.ekd input[type=number],.ekd select,.ekd textarea{width:100%;background:#1a1e36;color:#e8ecff;' +
        'border:1px solid #3a4272;border-radius:4px;padding:4px 6px;font-size:13px}' +
        '.ekd input[type=color]{width:60px;height:26px;background:#1a1e36;border:1px solid #3a4272;padding:0}' +
        '.ekd input:disabled,.ekd select:disabled{opacity:.55}' +
        '.ekd button{background:#2b3354;color:#fff;border:1px solid #5a648f;border-radius:5px;padding:6px 9px;margin:2px 3px 2px 0;' +
        'cursor:pointer;font-size:12px;font-weight:600}.ekd button:hover{background:#3b4574}' +
        '.ekd .row{display:flex;gap:8px}.ekd .row>div{flex:1}' +
        '.ekd .chk{display:inline-block;margin:2px 10px 2px 0;color:#e8ecff;font-size:12px}' +
        '.ekd .chk input{margin-right:4px}' +
        '.ekd .stats{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}' +
        '.ekd .msg{min-height:18px;margin:6px 0;font-weight:600}' +
        '.ekd .note{color:#9aa3c7;font-size:12px;margin:4px 0}' +
        '.ekd textarea{height:110px;font:12px monospace}' +
        '.ekd .line{margin:2px 0;font-size:13px}' +
        '.ekd .mhead{display:flex;gap:10px;align-items:center}' +
        '.ekd .mpic{flex:0 0 84px;height:84px;display:flex;align-items:center;justify-content:center;background:#1a1e36;border-radius:8px}' +
        '.ekd .mpic img{display:block}' +
        '.ekd .stat{display:flex;justify-content:space-between;border-bottom:1px solid #232947;padding:2px 0;font-size:13px}' +
        '.ekd .stat span{color:#9aa3c7}' +
        '.ekd button.lnk{display:block;width:100%;text-align:left;margin:3px 0}' +
        '.ekd .dot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px}';
      const root = document.createElement('div');
      root.className = 'ekd';
      root.appendChild(css);
      this.root = root;

      const mk = (tag, props, kids) => {
        const e = document.createElement(tag);
        if (props) Object.keys(props).forEach(k => { if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; });
        (kids || []).forEach(c => e.appendChild(c));
        return e;
      };
      this.mk = mk;
      const btn = (label, fn) => {
        const b = mk('button', { text: label, type: 'button' });
        b.addEventListener('click', () => { fn(); b.blur(); });
        return b;
      };
      const bar = mk('div');
      const newBtn = btn('New [N]', () => this.newDef()), saveBtn = btn('Save [S]', () => this.doSave());
      bar.appendChild(newBtn);
      bar.appendChild(saveBtn);
      this.delBtn = btn('Delete [Del]', () => this.doDelete());
      bar.appendChild(this.delBtn);
      this.mkBtn = btn;
      this.exportBtn = btn('Export [E]', () => this.toggleBox('export'));
      bar.appendChild(this.exportBtn);
      const importBtn = btn('Import [I]', () => this.toggleBox('import'));
      bar.appendChild(importBtn);
      this.resetBtn = btn('Reset to built-in [R]', () => this.doReset());
      bar.appendChild(this.resetBtn);
      bar.appendChild(btn('Play test [P]', () => this.playTest()));
      bar.appendChild(btn('Back to menu [B]', () => this.back()));
      root.appendChild(bar);
      this.changedLine = mk('div', { className: 'note' });
      root.appendChild(this.changedLine);
      this.msg = mk('div', { className: 'msg' });
      root.appendChild(this.msg);
      this.refreshChanged();
      this.probeDevServer(bar);

      this.editor = mk('div');
      this.formDirty = false;
      ['input', 'change'].forEach(t => this.editor.addEventListener(t, () => { this.formDirty = true; }));
      root.appendChild(this.editor);

      // export / import boxes
      this.exportBox = mk('div'); this.exportBox.style.display = 'none';
      this.exportArea = mk('textarea', { readOnly: true });
      this.exportBox.appendChild(mk('h3', { text: 'Export' }));
      this.exportBox.appendChild(this.exportArea);
      this.exportBox.appendChild(btn('Copy', () => this.copyExport()));
      this.exportBox.appendChild(mk('div', { className: 'note', text: 'Paste into src/custom-elements.js so every player gets it' }));
      this.importBox = mk('div'); this.importBox.style.display = 'none';
      this.importArea = mk('textarea', { placeholder: 'Paste a JSON array of definitions' });
      this.importBox.appendChild(mk('h3', { text: 'Import' }));
      this.importBox.appendChild(this.importArea);
      this.importBox.appendChild(btn('Apply', () => this.doImport()));
      const boxes = mk('div');
      boxes.appendChild(this.exportBox);
      boxes.appendChild(this.importBox);
      root.appendChild(boxes);

      // crafting details (v57); the editor parts are only hidden while it shows
      this.rdetail = mk('div'); this.rdetail.style.display = 'none';
      this.rshown = undefined;
      root.appendChild(this.rdetail);
      this.mdetail = mk('div'); this.mdetail.style.display = 'none';   // v98
      root.appendChild(this.mdetail);
      this.editOnly = [newBtn, saveBtn, this.delBtn, this.exportBtn, importBtn, this.resetBtn,
        this.changedLine, this.msg, this.editor, boxes];

      // keep keystrokes in the form away from the game
      root.addEventListener('keydown', e => e.stopPropagation());
      document.body.appendChild(root);
      this.placeDom();
    }

    placeDom() {
      if (!this.root) return;
      const canvas = this.game.canvas;
      const r = canvas.getBoundingClientRect();
      const s = r.width / EL.W;
      this.root.style.left = (r.left + TREE_W * s) + 'px';
      this.root.style.top = r.top + 'px';
      this.root.style.width = (r.width - TREE_W * s) + 'px';
      this.root.style.height = r.height + 'px';
    }

    say(text, ok) {
      this.msg.textContent = text || ''; this.msg.style.color = ok ? '#5fe08a' : '#ff7a6a';
      this.refreshChanged();
    }

    refreshChanged() {
      if (!this.changedLine) return;
      let ids = [];
      try { if (EL.Tech && EL.Tech.changedIds) ids = EL.Tech.changedIds() || []; } catch (e) { ids = []; }
      const names = ids.map(id => { const d = EL.Tech.get && EL.Tech.get(id); return (d && d.name) || id; });
      this.changedLine.textContent = names.length ? 'Changed in this browser: ' + names.join(', ') : 'No browser-only changes';
    }

    // Save to game: only on localhost with the dev server's /__dev/save endpoint
    probeDevServer(bar) {
      const h = location.hostname;
      if (h !== 'localhost' && h !== '127.0.0.1') return;
      if (typeof fetch !== 'function') return;
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const to = setTimeout(() => { if (ctl) ctl.abort(); }, 1500);
      fetch('/__dev/ping', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(r => r.json())
        .then(j => {
          clearTimeout(to);
          if (this.cleaned || !j || !j.ok || !j.save || this.gameBtn) return;
          this.canSaveGame = true;
          this.gameBtn = this.mkBtn('Save to game [G]', () => this.saveToGame());
          const after = this.exportBtn && this.exportBtn.nextSibling;
          bar.insertBefore(this.gameBtn, after || null);
          this.applyTabDom();
        })
        .catch(() => { clearTimeout(to); });
    }

    saveToGame() {
      if (!this.canSaveGame) return;
      if (!EL.Tech || !EL.Tech.gameData) { this.say('Save to game is not available.'); return; }
      if (this.saving) return;
      if (this.formDirty) { this.say('Save the element first (S)'); return; }
      this.saving = true;
      let body;
      try { body = JSON.stringify(EL.Tech.gameData()); } catch (e) { this.saving = false; this.say('Could not read game data.'); return; }
      fetch('/__dev/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, cache: 'no-store' })
        .then(r => r.json().catch(() => ({ ok: false, error: 'Bad reply (' + r.status + ')' })))
        .then(j => {
          this.saving = false;
          if (this.cleaned) return;
          if (!j || !j.ok) { this.say('Save failed: ' + ((j && (j.error || j.message)) || 'unknown error')); return; }
          if (EL.Tech.clearLocalChanges) EL.Tech.clearLocalChanges(true);
          if (EL.Tech.registerAll) EL.Tech.registerAll(this);
          this.redraw();
          if (this.sel && EL.Tech.get(this.sel)) this.select(this.sel); else this.newDef();
          this.say('Saved to src/custom-elements.js - Commit and push to publish', true);
        })
        .catch(e => { this.saving = false; if (!this.cleaned) this.say('Save failed: ' + (e && e.message || e)); });
    }

    // ---------------------------------------------------------------- editor form
    newDef() {
      const lim = limits(), ids = allDefs().map(d => d.id), tower = {};
      Object.keys(lim).forEach(k => { tower[k] = lim[k].default; });
      boolStats().forEach(k => { tower[k] = false; });
      this.sel = null; this.isNew = true;
      this.renderEditor({
        id: '', name: '', color: '#88ccff', recipe: [ids[0] || 'fire', ids[1] || ids[0] || 'water'],
        power: 50, unlock: 0, desc: '', strongVs: [], weakVs: [], tower, tile: null
      }, true);
      this.say('');
      this.updateDeleteBtn();
      this.redraw();
    }

    updateDeleteBtn() {
      if (!this.delBtn) return;
      const base = !!this.sel && isBase(this.sel) && !!EL.Tech.saveBase;
      this.delBtn.textContent = base ? 'Reset to default [Del]' : 'Delete [Del]';
    }

    select(id) {
      const d = EL.Tech.get(id);
      if (!d) return;
      this.sel = id; this.isNew = false;
      // a late reply (Save to game) may select while Crafting is open: leave that tab's cursor alone
      const view = this.tab === 'elements' ? this : this.saved.elements;
      if (view) view.cursor = Math.max(0, view.order.indexOf(id));
      this.say('');
      if (isBase(id)) {
        if (EL.Tech.saveBase) this.renderEditor(d, false, true); else this.renderBase(d);
      } else this.renderEditor(d, false);
      this.updateDeleteBtn();
      this.showPreview(id);
      this.redraw();
    }

    renderBase(d) {
      const mk = this.mk, e = this.editor; e.innerHTML = '';
      e.appendChild(mk('h3', { text: (d.name || d.id) + ' (base element, read-only)' }));
      const form = (EL.MAGE_FORMS && EL.MAGE_FORMS[d.id]) || d.tower || {};
      const ed = (EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[d.id]) || d;
      const lines = ['id: ' + d.id, 'colour: ' + toHex(colorNum(d)), 'EP cost: ' + (ed.power != null ? ed.power : '-'),
        ed.desc || ''];
      Object.keys(form).forEach(k => {
        if (typeof form[k] === 'number' || typeof form[k] === 'boolean') lines.push(k + ': ' + form[k]);
      });
      const tl = ed.tile;
      if (tl) {
        const pc = o => Object.keys(o || {}).filter(k => k !== 'other' && o[k] !== 1).map(k => k + ' x' + o[k]).join(', ');
        lines.push('', 'Map tile: ' + (tl.name || '') + ' (' + tl.kind + ', ' + (tl.power || 0) + ' EP)', tl.desc || '',
          'dps: ' + (tl.dps || 0) + (tl.dpsFlyers ? ' (hits flyers)' : ''),
          'slow: ' + (tl.slow || 0) + (tl.slowFlyers ? ' (slows flyers)' : ''));
        if (tl.kind === 'block') lines.push('hp: ' + tl.hp, 'passes through: ' + ((tl.passBy || []).join(', ') || 'none'));
        const a = pc(tl.dpsMult), b = pc(tl.slowMult), c = pc(tl.resist);
        if (a) lines.push('damage mult: ' + a); if (b) lines.push('slow mult: ' + b); if (c) lines.push('block dmg taken: ' + c);
      }
      e.appendChild(mk('pre', { textContent: lines.join('\n'), style: 'white-space:pre-wrap;color:#c9d0ee' }));
    }

    renderEditor(def, isNew, base) {
      const mk = this.mk, e = this.editor; e.innerHTML = '';
      this.formDirty = false;
      const lim = limits(), ids = allDefs().map(d => d.id);
      const names = {}; allDefs().forEach(d => { names[d.id] = d.name || d.id; });
      const f = this.f = {};
      e.appendChild(mk('h3', { text: base ? 'Edit ' + (def.name || def.id) + ' (base element' + (def.modified ? ', edited' : '') + ')'
        : isNew ? 'New compound element' : 'Edit ' + (def.name || def.id) }));
      if (base) e.appendChild(mk('div', { className: 'note', text: 'Locked: id, name, colour, matchups, tower/tile switches, tile kind. Everything else can be edited.' + (def.recipe === null ? ' No recipe (not craftable).' : '') }));
      const field = (label, input) => { const w = mk('div'); w.appendChild(mk('label', { text: label })); w.appendChild(input); return w; };

      this.baseDef = base ? def : null;
      f.id = mk('input', { type: 'text', value: def.id || '', disabled: !isNew || !!base, placeholder: 'lowercase a-z 0-9 _' });
      f.name = mk('input', { type: 'text', value: def.name || '', disabled: !!base });
      f.color = mk('input', { type: 'color', value: typeof def.color === 'string' ? def.color : toHex(colorNum(def)), disabled: !!base });
      const sel = v => {
        const s = mk('select');
        ids.forEach(id => { const o = mk('option', { value: id, text: names[id] + ' (' + id + ')' }); if (id === v) o.selected = true; s.appendChild(o); });
        return s;
      };
      f.a = sel((def.recipe || [])[0]); f.b = sel((def.recipe || [])[1]);
      const num = (v, min, max, step) => {
        const i = mk('input', { type: 'number', value: v, min, max, step });
        i._orig = v; i._init = i.value; return i;
      };
      f.power = num(def.power != null ? def.power : 50, 0, 9999, 1);
      f.unlockKeep = def.unlock || 0; // no UI: the game ignores unlock, keep the stored value
      f.desc = mk('input', { type: 'text', value: def.desc || '' });

      let r = mk('div', { className: 'row' }); r.appendChild(field('Id', f.id)); r.appendChild(field('Name', f.name)); r.appendChild(field('Colour', f.color)); e.appendChild(r);
      f.noRecipe = !base && !isNew && def.recipe === null; f.tierKeep = def.tier;
      if (f.noRecipe) e.appendChild(mk('div', { className: 'note', text: 'No recipe (cannot be crafted' + (def.tier ? '; tier ' + def.tier : '') + ').' }));
      else if (!base) { r = mk('div', { className: 'row' }); r.appendChild(field('Ingredient A', f.a)); r.appendChild(field('Ingredient B', f.b)); e.appendChild(r); }
      // alternate recipes: any number of extra pairs, same pickers as the main recipe
      f.alts = []; f.hadAlt = def.alt !== undefined;
      if (!base) {
        const altBox = mk('div'); altBox.appendChild(mk('label', { text: 'Alternate recipes (any of these pairs also makes it)' }));
        const rowsBox = mk('div'); altBox.appendChild(rowsBox);
        const addAlt = pair => {
          const row = mk('div', { className: 'row' }), a = sel(pair[0]), b = sel(pair[1]);
          const rec = { a, b, row };
          const del = mk('button', { text: 'Remove', type: 'button' });
          del.addEventListener('click', () => { f.alts.splice(f.alts.indexOf(rec), 1); row.remove(); });
          row.appendChild(a); row.appendChild(b); row.appendChild(del); rowsBox.appendChild(row); f.alts.push(rec);
        };
        (def.alt || []).forEach(p => addAlt([p[0], p[1]]));
        const add = mk('button', { text: 'Add alternate recipe', type: 'button' });
        add.addEventListener('click', () => addAlt([ids[0], ids[1] || ids[0]]));
        altBox.appendChild(add); e.appendChild(altBox);
      }
      f.costNote = mk('div', { className: 'note' });
      if (base) { r = mk('div', { className: 'row' }); r.appendChild(field('EP cost', f.power)); e.appendChild(r); }
      else e.appendChild(f.costNote);   // compound costs are derived from the recipe: read-only
      e.appendChild(field('Description', f.desc));

      const checks = (title, chosen) => {
        const w = mk('div'); w.appendChild(mk('label', { text: title + (base ? ' (locked)' : '') })); const boxes = {};
        ids.forEach(id => {
          const cb = mk('input', { type: 'checkbox', checked: (chosen || []).indexOf(id) >= 0, disabled: !!base });
          boxes[id] = cb;
          const l = mk('span', { className: 'chk' }); l.appendChild(cb); l.appendChild(document.createTextNode(names[id]));
          w.appendChild(l);
        });
        e.appendChild(w); return boxes;
      };
      f.strong = checks('Strong vs', def.strongVs);
      f.weak = checks('Weak vs', def.weakVs);

      // two switches: tower and map tile
      const hasTower = def.tower !== null && def.tower !== undefined, hasTile = !!def.tile;
      const sw = (text, on) => {
        const cb = mk('input', { type: 'checkbox', checked: on, disabled: !!base });
        const l = mk('span', { className: 'chk' }); l.appendChild(cb); l.appendChild(document.createTextNode(text + (base ? ' (locked)' : '')));
        const w = mk('div'); w.appendChild(l); e.appendChild(w); return cb;
      };
      f.useTower = sw('Usable in a Mage Tower', hasTower);
      f.useTile = sw('Placeable on the map', hasTile);
      const towerBox = mk('div'), tileBox = mk('div');
      e.appendChild(towerBox); e.appendChild(tileBox);
      f.useTower.addEventListener('change', () => { towerBox.style.display = f.useTower.checked ? 'block' : 'none'; });
      f.useTile.addEventListener('change', () => { tileBox.style.display = f.useTile.checked ? 'block' : 'none'; });
      towerBox.style.display = hasTower ? 'block' : 'none';
      tileBox.style.display = hasTile ? 'block' : 'none';
      this.buildTileSection(tileBox, def.tile || {}, f, field, num);
      const minionBox = mk('div');
      this.buildMinionSection(e, minionBox, def, base, f, field, num);
      f.tile.costNote = mk('div', { className: 'note' });
      if (!base) { f.tile.power.disabled = true; tileBox.insertBefore(f.tile.costNote, tileBox.children[1] || null); }
      f.updateCosts = () => this.updateCosts(def);
      f.a.addEventListener('change', f.updateCosts); f.b.addEventListener('change', f.updateCosts);
      f.updateCosts();

      towerBox.appendChild(mk('label', { text: 'Tower stats' }));
      const grid = mk('div', { className: 'stats' }); f.stats = {};
      const t = def.tower || {};
      Object.keys(lim).forEach(k => {
        if (k === 'push' || k === 'power' || k === 'unlock') return;
        const L = lim[k];
        const inp = num(t[k] != null ? t[k] : L.default, L.min, L.max, L.step);
        f.stats[k] = inp;
        if (k === 'devour' || GHOST_STATS[k]) inp._absent = t[k] == null;
        const text = k === 'beam' ? 'Beam damage per second (0 = shoots)' : k === 'devour' ? 'Devour HP per second (0 = shoots)' : GHOST_STATS[k] || k;
        grid.appendChild(field(text + ' (' + L.min + '..' + L.max + ')', inp));
      });
      towerBox.appendChild(grid);
      f.tpush = this.pushControls(towerBox, t, 'tower', EL.TECH_LIMITS && EL.TECH_LIMITS.push, field, num, false);
      f.bools = {};
      const bw = mk('div'); bw.style.marginTop = '8px';
      boolStats().forEach(k => {
        const cb = mk('input', { type: 'checkbox', checked: !!t[k] }); f.bools[k] = cb;
        cb._absent = (k === 'nova' || k === 'strike') && t[k] == null;   // v90: only stored once set
        const l = mk('span', { className: 'chk' }); l.appendChild(cb); l.appendChild(document.createTextNode(boolLabel(k)));
        bw.appendChild(l);
      });
      towerBox.appendChild(bw);
    }

    // ---- derived cost display (compounds) ----
    costParts(recipe, tile) {
      const D = EL.ELEMENT_DEFS || {}, N = EL.ELEMENT_NAMES || {};
      const parts = recipe.map(id => {
        const d = D[id] || {};
        return { id, cost: tile ? (d.tile && d.tile.power != null ? d.tile.power : d.power || 0) : d.power || 0 };
      });
      return { total: parts.reduce((a, p) => a + p.cost, 0), parts, N };
    }
    updateCosts(def) {
      const f = this.f; if (!f || !f.costNote) return;
      if (f.noRecipe) { f.costNote.textContent = 'Cost: ' + (def && def.power != null ? def.power : f.power.value) + ' EP (stored; no recipe to derive it from)'; return; }
      const N =EL.ELEMENT_NAMES || {}, recipe = [f.a.value, f.b.value];
      let bd = null;
      const saved = def && def.id && EL.Tech.costBreakdown && EL.Tech.get(def.id);
      if (saved && !this.isNew && (saved.recipe || []).join('+') === recipe.join('+')) {
        try { bd = EL.Tech.costBreakdown(def.id); } catch (e) { bd = null; }
      }
      const line = (label, o) => o ? label + ' ' + o.total + ' EP (' + o.parts.map(p => (N[p.id] || p.id) + ' ' + p.cost).join(' + ') + ')' : '';
      const tw = bd && bd.tower ? bd.tower : this.costParts(recipe, false);
      const hasTile = f.useTile.checked;
      const tl = bd ? bd.tile : (hasTile ? this.costParts(recipe, true) : null);
      f.costNote.textContent = line('Tower', tw) + (tl ? '   |   ' + line('Tile', tl) : '') + '   (derived from the recipe)';
      if (f.tile.costNote) {
        f.tile.costNote.textContent = tl ? line('Tile', tl) + ' - derived, read-only' : '';
        if (tl && !this.baseDef) f.tile.power.value = tl.total;
      }
      if (!this.baseDef) f.power.value = tw.total;
      f.power._init = f.power.value;
    }

    // ---- minion section ----
    minionLimits() {
      const L = EL.TECH_MINION_LIMITS || {};
      const d = { hp: [10, 5000, 5, 60], speed: [10, 200, 1, 40], damage: [1, 300, 1, 10], rate: [200, 3000, 50, 800],
        size: [8, 40, 1, 14], score: [0, 500, 1, 10], steal: [0, 100, 1, 0], summonCost: [1, 200, 1, 10], evade: [0, 0.6, 0.05, 0], dodge: [0, 0.9, 0.05, 0], group: [1, 5, 1, 1],
        trailBurn: [0, 20, 1, 0], trailBurnTime: [0, 6000, 250, 0], trailRadius: [0, 80, 2, 0], trailDps: [0, 40, 1, 0],
        guard: [0, 1, 0.05, 0], guardRadius: [0, 240, 8, 0],
        deathSpawnCount: [1, 5, 1, 1],
        split: [0, 6, 1, 0], splitHp: [0.05, 1, 0.05, 0.3], splitDamage: [0.05, 1, 0.05, 0.3],
        poison: [0, 30, 0.5, 0], poisonTime: [0, 10000, 250, 0], poisonMiss: [0, 0.9, 0.05, 0],
        shootRange: [0, 300, 5, 0], arcRange: [0, 200, 5, 0], barrierHeal: [0, 1, 0.01, 0] };
      const out = {};
      Object.keys(d).forEach(k => { out[k] = Object.assign({ min: d[k][0], max: d[k][1], step: d[k][2], default: d[k][3] }, L[k] || {}); });
      return out;
    }
    defaultMinion(def) {
      const L = this.minionLimits(), m = { id: def.id || '', name: def.name || '', target: 'any', flying: false, boss: false };
      Object.keys(L).forEach(k => { m[k] = L[k].default; });
      return m;
    }
    baseMinionOf(id) {
      const M = EL.MINIONS || {};
      for (const k of Object.keys(M)) if (M[k].element === id) return Object.assign({ id: k }, M[k]);
      return null;
    }
    buildMinionSection(root, box, def, base, f, field, num) {
      const mk = this.mk, L = this.minionLimits();
      let orig = def.minion || null;
      if (!orig && base) { const bm = this.baseMinionOf(def.id); if (bm) { orig = {}; Object.keys(bm).forEach(k => { if (['category', 'element', 'reward'].indexOf(k) < 0) orig[k] = bm[k]; }); } }
      const mf = f.minion = { orig, L };
      const sw = mk('input', { type: 'checkbox', checked: !!orig || !!base, disabled: !!base });
      const l = mk('span', { className: 'chk' }); l.appendChild(sw);
      l.appendChild(document.createTextNode('Has a minion' + (base ? ' (always on)' : '')));
      mf.use = sw;
      const w = mk('div'); w.style.marginTop = '8px'; w.appendChild(l); root.appendChild(w);
      const m = orig || this.defaultMinion(def);
      const inner = mk('div'); box.appendChild(inner);
      inner.appendChild(mk('label', { text: 'Minion' }));
      mf.id = mk('input', { type: 'text', value: m.id || def.id || '', disabled: !!base, placeholder: 'minion id' });
      mf.name = mk('input', { type: 'text', value: m.name || '' });
      mf.name._init = mf.name.value; mf.id._init = mf.id.value;
      let r = mk('div', { className: 'row' }); r.appendChild(field('Minion id' + (base ? ' (fixed)' : ''), mf.id)); r.appendChild(field('Minion name', mf.name)); inner.appendChild(r);
      mf.nums = {};
      const grid = mk('div', { className: 'stats' });
      const labels = { group: 'Group (minions per summon)', guard: 'Guard: share of friends\' damage it takes', guardRadius: 'Guard radius in px (48 = 1 cell)',
        deathSpawnCount: 'Leaves on death: how many', split: 'Split: small ones left when it dies', splitHp: 'Split: health of each (share of max)', splitDamage: 'Split: damage of each (share)',
        poison: 'Poison: HP/s on minions it hits', poisonTime: 'Poison lasts (ms)', poisonMiss: 'Poisoned minion\'s miss chance',
        shootRange: 'Shoots from range in px, home allies only (0 = hand to hand)',
        arcRange: 'Splits its hit with a second foe within px (0 = no)',
        barrierHeal: 'Heals per hit on a barrier (share of max health)' };
      const tips = { guard: 'Share of the damage nearby friendly minions take that this minion takes instead: 1 = all, 0.6 = 60%, 0 = no guard.',
        guardRadius: 'Friends this close (px) are guarded. 48 px = 1 cell. 0 = no guard.',
        split: 'When it dies, this many smaller ones of its kind appear. 0 = none. The small ones never split.',
        deathSpawnCount: 'How many of the minion chosen under "Leaves on death" appear. Used only when one is chosen.',
        splitHp: 'Health of each small one, as a share of the parent\'s max health.',
        splitDamage: 'Damage of each small one, as a share of the parent\'s damage.',
        poison: 'Every hit on an enemy minion poisons it (flyers too). Buildings can\'t be poisoned. 0 = no poison.',
        poisonTime: 'How long the poison lasts after the last hit. 0 = no poison.',
        poisonMiss: 'Chance that a poisoned minion\'s attack misses: 0.25 = 25%.',
        shootRange: 'Only as your own ally at home: it stops this far from the nearest raider (flyers too) and shoots. As a raider or in raids it fights hand to hand.',
        arcRange: 'When a second foe is this close to the one it hits, each takes half the damage. Alone, the target takes it all. 0 = off.',
        barrierHeal: 'Share of its max health it regains every time it hits a barrier: 0.08 = 8%. 0 = none.' };
      Object.keys(L).forEach(k => {
        const inp = num(m[k] != null ? m[k] : L[k].default, L[k].min, L[k].max, L[k].step);
        inp._orig = m[k] != null ? m[k] : undefined;
        mf.nums[k] = inp; const w = field((labels[k] || k) + ' ('+ L[k].min + '..' + L[k].max + ')', inp);
        if (tips[k]) w.title = tips[k];
        grid.appendChild(w);
      });
      inner.appendChild(grid);
      // v103: the minion it leaves when it dies, and how many (the count moves here from the grid)
      mf.deathSpawn = mk('select');
      const left = m.deathSpawn || '', ids = Object.keys(EL.MINIONS || {});
      if (left && ids.indexOf(left) < 0) ids.push(left);
      [''].concat(ids).forEach(id => {
        const o = mk('option', { value: id, text: id ? ((EL.MINIONS[id] && EL.MINIONS[id].name) || id) : 'none' });
        if (left === id) o.selected = true; mf.deathSpawn.appendChild(o);
      });
      mf.deathSpawn._init = mf.deathSpawn.value;
      const ds = field('Leaves on death (a full-strength minion)', mf.deathSpawn);
      ds.title = 'This minion appears where it dies. The newcomer never leaves one itself.';
      const dsRow = mk('div', { className: 'row' }); dsRow.appendChild(ds); dsRow.appendChild(mf.nums.deathSpawnCount.parentNode);
      inner.appendChild(dsRow);
      mf.target = mk('select');
      Object.keys(EL.MINION_ROLES).forEach(t => { const r = EL.MINION_ROLES[t], o = mk('option', { value: t, text: r.name + ' (goes for ' + r.goes + ')' }); if ((m.target === 'minion' ? 'summoner' : m.target || 'any') === t) o.selected = true; mf.target.appendChild(o); });
      mf.target._init = mf.target.value;
      inner.appendChild(field('Type (target)', mf.target));
      mf.flags = {};
      const fw = mk('div'); fw.style.marginTop = '6px';
      const flagNames = { phases: 'phases (walks through buildings and barriers)' };
      ['flying', 'boss', 'phases'].forEach(k => {
        const cb = mk('input', { type: 'checkbox', checked: !!m[k] }); cb._init = cb.checked; mf.flags[k] = cb;
        const c = mk('span', { className: 'chk' }); c.appendChild(cb); c.appendChild(document.createTextNode(flagNames[k] || k)); fw.appendChild(c);
      });
      inner.appendChild(fw);
      const show = () => { inner.style.display = sw.checked ? 'block' : 'none'; };
      sw.addEventListener('change', () => {
        if (sw.checked && !mf.touched) { mf.touched = true; if (!mf.id.value) mf.id.value = f.id.value.trim(); if (!mf.name.value) mf.name.value = f.name.value.trim(); }
      });
      sw.addEventListener('change', show); show();
      root.appendChild(box);
    }

    readMinion() {
      const f = this.f, mf = f.minion;
      if (!mf.use.checked) return null;
      const out = mf.orig ? JSON.parse(JSON.stringify(mf.orig)) : {};
      const fresh = !mf.orig;
      const id = (mf.id.value.trim() || f.id.value.trim());
      if (fresh || mf.id.value !== mf.id._init) out.id = id;
      if (fresh || mf.name.value !== mf.name._init) out.name = mf.name.value.trim() || (f.name.value.trim());
      Object.keys(mf.nums).forEach(k => {
        const inp = mf.nums[k], L = mf.L[k];
        if (!fresh && inp.value === inp._init && inp._orig !== undefined) return;
        if (!fresh && inp.value === inp._init && out[k] === undefined && Number(inp.value) === L.default) return;
        let v = parseFloat(inp.value); if (isNaN(v)) v = L.default;
        out[k] = Math.min(L.max, Math.max(L.min, v));
      });
      if (fresh || mf.target.value !== mf.target._init) out.target = mf.target.value;
      if (fresh ? mf.deathSpawn.value : mf.deathSpawn.value !== mf.deathSpawn._init) out.deathSpawn = mf.deathSpawn.value;
      Object.keys(mf.flags).forEach(k => {
        const cb = mf.flags[k];
        if (fresh || cb.checked !== cb._init) out[k] = cb.checked;
      });
      return out;
    }

    // push strength + direction (+ "Flyers pushed" for tiles)
    pushControls(box, o, what, L, field, num, flyers) {
      const mk = this.mk;
      L = Object.assign({ min: 0, max: what === 'tower' ? 120 : 80, step: 5, default: 0 }, L || {});
      const dirs = (EL.PUSH_DIRS || ['away', 'toward', 'random', 'back']).slice();
      if (what === 'tile' && dirs.indexOf('flow') < 0) dirs.push('flow');
      const lab = { away: 'Away from ' + what, toward: 'Toward ' + what, random: 'Random', back: 'Back the way it came', flow: "Along the river's flow" };
      const p = { L };
      p.push = num(o.push != null ? o.push : 0, L.min, L.max, L.step);
      p.dir = mk('select');
      dirs.forEach(d => {
        const op = mk('option', { value: d, text: lab[d] || d }); if ((o.pushDir || 'away') === d) op.selected = true; p.dir.appendChild(op);
      });
      const r = mk('div', { className: 'row' });
      const unit = () => (p.dir.value === 'flow' ? 'px per second' : 'px per pulse');
      const lbl = field('Push strength (' + L.min + '..' + L.max + ' ' + unit() + ')', p.push);
      r.appendChild(lbl);
      p.dir.addEventListener('change', () => {
        const t = lbl.firstChild;
        if (t) t.textContent ='Push strength (' + L.min + '..' + L.max + ' ' + unit() + ')';
      });
      r.appendChild(field('Push direction', p.dir));
      box.appendChild(r);
      if (flyers) {
        const cb = mk('input', { type: 'checkbox', checked: o.pushFlyers !== false });
        const l = mk('span', { className: 'chk' }); l.appendChild(cb); l.appendChild(document.createTextNode('Flyers pushed'));
        const w = mk('div'); w.appendChild(l); box.appendChild(w); p.flyers = cb;
      }
      return p;
    }

    readPush(p) {
      let v = parseFloat(p.push.value); if (isNaN(v)) v = 0;
      v = Math.min(p.L.max, Math.max(p.L.min, v));
      if (p.push.value === p.push._init) v = p.push._orig;
      const out = { push: v, pushDir: p.dir.value || 'away' };
      if (p.flyers) out.pushFlyers = p.flyers.checked;
      return out;
    }

    // tile section (shown when "Placeable on the map" is on)
    buildTileSection(box, t, f, field, num) {
      const mk = this.mk, L = EL.TECH_TILE_LIMITS || {};
      const lm = (k, d) => Object.assign({}, d, L[k] || {});      const LP = lm('power', { min: 0, max: 9999, step: 1, default: 20 });
      const LD = lm('dps', { min: 0, max: 200, step: 1, default: 0 });
      const LS = lm('slow', { min: 0, max: 0.9, step: 0.05, default: 0 });
      const LH = lm('hp', { min: 10, max: 2000, step: 5, default: 80 });
      const LM = lm('mult', { min: 0, max: 3, step: 0.05, default: 1 });
      const nv = (v, d) => (v != null ? v : d);
      const cbox = (text, on) => {
        const cb = mk('input', { type: 'checkbox', checked: !!on });
        const l = mk('span', { className: 'chk' }); l.appendChild(cb); l.appendChild(document.createTextNode(text));
        return { cb, l };
      };
      const tf = f.tile = {};
      box.appendChild(mk('label', { text: 'Map tile' }));
      tf.name = mk('input', { type: 'text', value: t.name || '' });
      tf.kind = mk('select', { disabled: !!this.baseDef });
      [['terrain', 'Ground tile (minions walk over)'], ['block', 'Block (minions must break it)']].forEach(p => {
        const o = mk('option', { value: p[0], text: p[1] }); if ((t.kind || 'terrain') === p[0]) o.selected = true; tf.kind.appendChild(o);
      });
      tf.power = num(nv(t.power, LP.default), LP.min, LP.max, LP.step);
      tf.desc = mk('input', { type: 'text', value: t.desc || '' });
      tf.dps = num(nv(t.dps, LD.default), LD.min, LD.max, LD.step);
      tf.slow = num(nv(t.slow, LS.default), LS.min, LS.max, LS.step);
      tf.hp = num(nv(t.hp, LH.default), LH.min, LH.max, LH.step);
      let r = mk('div', { className: 'row' }); r.appendChild(field('Tile name', tf.name)); r.appendChild(field('Kind', tf.kind)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('EP cost', tf.power)); r.appendChild(field('Description', tf.desc)); box.appendChild(r);
      box.appendChild(mk('div', { className: 'note', text: 'Players pay \u00d7 ' + (EL.TILE_COST_MULT || 1) + ' for tiles (stored price here)' }));
      r = mk('div', { className: 'row' }); r.appendChild(field('Damage per second', tf.dps)); r.appendChild(field('Slow (0..' + LS.max + ')', tf.slow)); box.appendChild(r);
      const fl = cbox('Flyers take damage', t.dpsFlyers), sl = cbox('Flyers are slowed', t.slowFlyers);
      tf.dpsFlyers = fl.cb; tf.slowFlyers = sl.cb;
      const w = mk('div'); w.appendChild(fl.l); w.appendChild(sl.l); box.appendChild(w);
      const LBL = lm('bleed', { min: 0, max: 20, step: 1, default: 0 });
      const LBT = lm('bleedTime', { min: 0, max: 8000, step: 250, default: 3000 });
      const LBS = lm('bleedStacks', { min: 1, max: 10, step: 1, default: 3 });
      const LBE = lm('bleedEvery', { min: 250, max: 4000, step: 250, default: 1000 });
      tf.bleed = num(nv(t.bleed, LBL.default), LBL.min, LBL.max, LBL.step);
      tf.bleedTime = num(nv(t.bleedTime, LBT.default), LBT.min, LBT.max, LBT.step);
      tf.bleedStacks = num(nv(t.bleedStacks, LBS.default), LBS.min, LBS.max, LBS.step);
      tf.bleedEvery = num(nv(t.bleedEvery, LBE.default), LBE.min, LBE.max, LBE.step);
      r = mk('div', { className: 'row' }); r.appendChild(field('Bleed HP/s per stack', tf.bleed)); r.appendChild(field('Bleed lasts (ms)', tf.bleedTime)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Bleed max stacks', tf.bleedStacks)); r.appendChild(field('New stack every (ms)', tf.bleedEvery)); box.appendChild(r);

      const LSH = lm('shield', { min: 0, max: 300, step: 5, default: 0 });
      const LBU = lm('burst', { min: 0, max: 3, step: 1, default: 0 });
      const LBD = lm('burstDamage', { min: 0, max: 50, step: 1, default: 0 });
      const LBB = lm('burstBleed', { min: 0, max: 20, step: 1, default: 0 });
      const LBBT = lm('burstBleedTime', { min: 0, max: 8000, step: 250, default: 0 });
      const LBCD = lm('burstCooldown', { min: 250, max: 5000, step: 250, default: 1200 });
      tf.shield = num(nv(t.shield, LSH.default), LSH.min, LSH.max, LSH.step);
      tf.burst = num(nv(t.burst, LBU.default), LBU.min, LBU.max, LBU.step);
      tf.burstDamage = num(nv(t.burstDamage, LBD.default), LBD.min, LBD.max, LBD.step);
      tf.burstBleed = num(nv(t.burstBleed, LBB.default), LBB.min, LBB.max, LBB.step);
      tf.burstBleedTime = num(nv(t.burstBleedTime, LBBT.default), LBBT.min, LBBT.max, LBBT.step);
      tf.burstCooldown = num(nv(t.burstCooldown, LBCD.default), LBCD.min, LBCD.max, LBCD.step);
      r = mk('div', { className: 'row' }); r.appendChild(field('Shield granted to touching structures', tf.shield)); r.appendChild(field('Dust burst radius (cells, 0 = off)', tf.burst)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Burst damage', tf.burstDamage)); r.appendChild(field('Burst bleed HP/s', tf.burstBleed)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Burst bleed lasts (ms)', tf.burstBleedTime)); r.appendChild(field('Burst cooldown (ms)', tf.burstCooldown)); box.appendChild(r);

      const LFI = lm('filter', { min: 0, max: 1, step: 0.05, default: 0 });
      const LFT = lm('filterTime', { min: 0, max: 8000, step: 250, default: 0 });
      tf.filter = num(nv(t.filter, LFI.default), LFI.min, LFI.max, LFI.step);
      tf.filterTime = num(nv(t.filterTime, LFT.default), LFT.min, LFT.max, LFT.step);
      r = mk('div', { className: 'row' }); r.appendChild(field('Filter: extra damage taken (0..1)', tf.filter)); r.appendChild(field('Filter lasts (ms)', tf.filterTime)); box.appendChild(r);

      const LAD = lm('areaDps', { min: 0, max: 60, step: 1, default: 0 });
      const LTR = lm('trapRange', { min: 0, max: 200, step: 4, default: 0 });
      const LTD = lm('trapDamage', { min: 0, max: 400, step: 5, default: 0 });
      const LTRD = lm('trapRadius', { min: 0, max: 200, step: 4, default: 0 });
      tf.areaDps = num(nv(t.areaDps, LAD.default), LAD.min, LAD.max, LAD.step);
      tf.trapRange = num(nv(t.trapRange, LTR.default), LTR.min, LTR.max, LTR.step);
      tf.trapDamage = num(nv(t.trapDamage, LTD.default), LTD.min, LTD.max, LTD.step);
      tf.trapRadius = num(nv(t.trapRadius, LTRD.default), LTRD.min, LTRD.max, LTRD.step);
      tf.v43 = { areaDps: t.areaDps, trapRange: t.trapRange, trapDamage: t.trapDamage, trapRadius: t.trapRadius };
      tf.v43lim = { areaDps: LAD, trapRange: LTR, trapDamage: LTD, trapRadius: LTRD };
      r = mk('div', { className: 'row' }); r.appendChild(field('Area damage HP/s (uses Area)', tf.areaDps)); r.appendChild(field('Trap range (px, 0 = only on its own tile; a trap exists when trap damage, stun or bleed > 0)', tf.trapRange)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Trap damage (once per wave)', tf.trapDamage)); r.appendChild(field('Trap radius (px)', tf.trapRadius)); box.appendChild(r);
      // v77: Meteorite's scatter, Limestone's mending, Metal Ore's own shield
      const LTS = lm('trapScatter', { min: 0, max: 3, step: 1, default: 0 });
      const LMN = lm('mend', { min: 0, max: 20, step: 1, default: 0 });
      const LSS = lm('selfShield', { min: 0, max: 500, step: 10, default: 0 });
      tf.trapScatter = num(nv(t.trapScatter, LTS.default), LTS.min, LTS.max, LTS.step);
      tf.mend = num(nv(t.mend, LMN.default), LMN.min, LMN.max, LMN.step);
      tf.selfShield = num(nv(t.selfShield, LSS.default), LSS.min, LSS.max, LSS.step);
      const LTB = lm('trapBleed', { min: 0, max: 20, step: 1, default: 0 });
      tf.trapBleed = num(nv(t.trapBleed, LTB.default), LTB.min, LTB.max, LTB.step);
      tf.v77 = { trapScatter: t.trapScatter, trapBleed: t.trapBleed, mend: t.mend, selfShield: t.selfShield };
      tf.v77lim = { trapScatter: LTS, trapBleed: LTB, mend: LMN, selfShield: LSS };
      const scatterRow = mk('div', { className: 'row' });
      scatterRow.appendChild(field('Trap scatter: lands up to this many cells away (0..' + LTS.max + ')', tf.trapScatter)); scatterRow.appendChild(field('Trap bleed (HP/s until the minion dies)', tf.trapBleed)); box.appendChild(scatterRow);
      const LPO = lm('poison', { min: 0, max: 30, step: 0.5, default: 0 });
      const LPT = lm('poisonTime', { min: 0, max: 10000, step: 250, default: 0 });
      const LPM = lm('poisonMiss', { min: 0, max: 0.9, step: 0.05, default: 0 });
      const LAP = lm('areaPoison', { min: 0, max: 30, step: 0.5, default: 0 });
      tf.poison = num(nv(t.poison, LPO.default), LPO.min, LPO.max, LPO.step);
      tf.poisonTime = num(nv(t.poisonTime, LPT.default), LPT.min, LPT.max, LPT.step);
      tf.poisonMiss = num(nv(t.poisonMiss, LPM.default), LPM.min, LPM.max, LPM.step);
      tf.areaPoison = num(nv(t.areaPoison, LAP.default), LAP.min, LAP.max, LAP.step);
      tf.v44 = { poison: t.poison, poisonTime: t.poisonTime, poisonMiss: t.poisonMiss, areaPoison: t.areaPoison };
      tf.v44lim = { poison: LPO, poisonTime: LPT, poisonMiss: LPM, areaPoison: LAP };
      r = mk('div', { className: 'row' }); r.appendChild(field('Poison on tile HP/s (walkers)', tf.poison)); r.appendChild(field('Poison lasts (ms)', tf.poisonTime)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Poison miss chance (0..0.9)', tf.poisonMiss)); r.appendChild(field('Area poison HP/s (uses Area)', tf.areaPoison)); box.appendChild(r);
      const dnf = cbox('Discount only while flowing (River)', t.discountNeedsFlow); tf.discountNeedsFlow = dnf.cb; tf.discountNeedsFlowOrig = t.discountNeedsFlow;
      box.appendChild(dnf.l);

      // v49: fake structures, tile shots, hypnosis
      tf.fakeAsOrig = t.fakeAs;
      tf.fakeAs = mk('select');
      [['', 'none'], ['tower', 'Mage Tower (raiders see a tower)'], ['cistern', 'Cistern (raiders see a Cistern)']].forEach(p => {
        const o = mk('option', { value: p[0], text: p[1] }); if ((t.fakeAs || '') === p[0]) o.selected = true; tf.fakeAs.appendChild(o);
      });
      const mc = cbox('Mimic (looks like one of your Mage Towers)', t.mimic); tf.mimic = mc.cb; tf.mimicOrig = t.mimic;
      r = mk('div', { className: 'row' }); r.appendChild(field('Looks like to raiders (fakeAs)', tf.fakeAs)); box.appendChild(r);
      box.appendChild(mc.l);
      const LSD = lm('shotDamage', { min: 0, max: 60, step: 1, default: 0 });
      const LSR = lm('shotRate', { min: 200, max: 4000, step: 50, default: 0 });
      const LSG = lm('shotRange', { min: 0, max: 300, step: 5, default: 0 });
      const LHY = lm('hypno', { min: 0, max: 8000, step: 250, default: 0 });
      const LHP = lm('hypnoPause', { min: 0, max: 20000, step: 500, default: 0 });
      tf.shotDamage = num(nv(t.shotDamage, LSD.default), LSD.min, LSD.max, LSD.step);
      tf.shotRate = num(nv(t.shotRate, LSR.default), 0, LSR.max, LSR.step);
      tf.shotRange = num(nv(t.shotRange, LSG.default), LSG.min, LSG.max, LSG.step);
      tf.hypno = num(nv(t.hypno, LHY.default), LHY.min, LHY.max, LHY.step);
      tf.hypnoPause = num(nv(t.hypnoPause, LHP.default), LHP.min, LHP.max, LHP.step);
      tf.v49 = { shotDamage: t.shotDamage, shotRate: t.shotRate, shotRange: t.shotRange, hypno: t.hypno, hypnoPause: t.hypnoPause };
      tf.v49lim = { shotDamage: LSD, shotRate: Object.assign({}, LSR, { min: 0 }), shotRange: LSG, hypno: LHY, hypnoPause: LHP };
      r = mk('div', { className: 'row' }); r.appendChild(field('Shot damage (0 = no shots)', tf.shotDamage)); r.appendChild(field('Shot every (ms)', tf.shotRate)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Shot range (px)', tf.shotRange)); r.appendChild(field('Hypnosis on walkers (ms, 0 = off)', tf.hypno)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Hypnosis pause per enemy (ms)', tf.hypnoPause)); box.appendChild(r);

      // v70: energy boost (Latifund), holding walkers (Kelp Farm)
      const LEB = lm('energyBoost', { min: 0, max: 2, step: 0.05, default: 0 });
      const LER = lm('energyBoostRadius', { min: 0, max: 4, step: 1, default: 0 });
      const LSTK = lm('stick', { min: 0, max: 5000, step: 250, default: 0 });
      const LSC = lm('stickChance', { min: 0, max: 1, step: 0.05, default: 0 });
      tf.energyBoost = num(nv(t.energyBoost, LEB.default), LEB.min, LEB.max, LEB.step);
      tf.energyBoostRadius = num(nv(t.energyBoostRadius, LER.default), LER.min, LER.max, LER.step);
      tf.stick = num(nv(t.stick, LSTK.default), LSTK.min, LSTK.max, LSTK.step);
      tf.stickChance = num(nv(t.stickChance, LSC.default), LSC.min, LSC.max, LSC.step);
      tf.v70 = { energyBoost: t.energyBoost, energyBoostRadius: t.energyBoostRadius, stick: t.stick, stickChance: t.stickChance };
      tf.v70lim = { energyBoost: LEB, energyBoostRadius: LER, stick: LSTK, stickChance: LSC };
      r = mk('div', { className: 'row' }); r.appendChild(field('Energy boost for tiles nearby (0..' + LEB.max + ', 0.5 = +50%)', tf.energyBoost)); r.appendChild(field('Boost radius (0..' + LER.max + ' cells)', tf.energyBoostRadius)); box.appendChild(r);
      r = mk('div', { className: 'row' }); r.appendChild(field('Holds walkers (ms, 0 = off)', tf.stick)); r.appendChild(field('Hold chance (0..1, 0 = always)', tf.stickChance)); box.appendChild(r);

      const blockOnly = mk('div');
      blockOnly.appendChild(field('Block HP', tf.hp));
      blockOnly.appendChild(field('Heals touching structures and blocks (0..' + LMN.max + ' HP/s)', tf.mend));
      blockOnly.appendChild(field('Own shield, refilled between waves (0..' + LSS.max + ')', tf.selfShield));
      tf.pass = {};
      const pw = mk('div'); pw.appendChild(mk('label', { text: 'Passes through (never attacks it)' }));
      (EL.ELEMENTS || []).forEach(id => {
        const c = cbox(EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id] || id, (t.passBy || []).indexOf(id) >= 0);
        tf.pass[id] = c.cb; pw.appendChild(c.l);
      });
      blockOnly.appendChild(pw);
      box.appendChild(blockOnly);
      const LB = lm('blind', { min: 0, max: 6000, step: 250, default: 0 });
      tf.blind = num(nv(t.blind, LB.default), LB.min, LB.max, LB.step);
      const bf = cbox('Flyers blinded', t.blindFlyers); tf.blindFlyers = bf.cb;
      r = mk('div', { className: 'row' }); r.appendChild(field('Blind (ms)', tf.blind)); box.appendChild(r);
      box.appendChild(bf.l);
      const pf = cbox('Poison hits flyers', t.poisonFlyers); tf.poisonFlyers = pf.cb; tf.poisonFlyersOrig = t.poisonFlyers;
      box.appendChild(pf.l);
      const hf = cbox('Hypnosis hits flyers', t.hypnoFlyers); tf.hypnoFlyers = hf.cb; tf.hypnoFlyersOrig = t.hypnoFlyers;
      box.appendChild(hf.l);
      const lf = cbox('Lure draws flyers too (uses Lure radius)', t.lureFlyers); tf.lureFlyers = lf.cb; tf.lureFlyersOrig = t.lureFlyers;   // v96
      box.appendChild(lf.l);
      // v83: Caldera, Symbiont Spring
      const adf = cbox('Area damage hits flyers', t.areaDpsFlyers); tf.areaDpsFlyers = adf.cb; tf.areaDpsFlyersOrig = t.areaDpsFlyers;
      box.appendChild(adf.l);
      const hk = cbox('Keeps one walker hypnotized until it dies (bosses for a while)', t.hypnoKeep); tf.hypnoKeep = hk.cb; tf.hypnoKeepOrig = t.hypnoKeep;
      box.appendChild(hk.l);
      const LBC = lm('blindChance', { min: 0, max: 1, step: 0.05, default: 0 });
      tf.blindChance = num(nv(t.blindChance, LBC.default), LBC.min, LBC.max, LBC.step);
      tf.blindChanceOrig = t.blindChance;
      r = mk('div', { className: 'row' }); r.appendChild(field('Blind chance (0..1, 0 = always)', tf.blindChance)); box.appendChild(r);
      // v87: Ghost Field, Haunted Swamp; v90: Thunder trap, Magnetism
      const v87 = [['ghostEvery', 'Ghost every (ms, 0 = none)', 10000, 250], ['ghostRange', 'Ghost hunting range (px)', 400, 5], ['ghostBlind', 'Ghost blinds for (ms)', 6000, 250],
        ['stun', 'Stun walkers (ms)', 4000, 250], ['stunChance', 'Stun chance (0..1, 0 = always)', 1, 0.05],
        ['trapStun', 'Trap stuns (ms, once per wave, uses Trap radius)', 4000, 250], ['pull', 'Pulls enemies (px/s, flyers too, uses Area)', 100, 5]];
      tf.v87 = {}; tf.v87lim = {};
      let row87 = null;
      v87.forEach((d, i) => {
        const k = d[0], lim87 = tf.v87lim[k] = lm(k, { min: 0, max: d[2], step: d[3], default: 0 });
        tf.v87[k] = t[k];
        tf[k] = num(nv(t[k], lim87.default), lim87.min, lim87.max, lim87.step);
        if (i === 0 || i === 3 || i === 5) { row87 = mk('div', { className: 'row' }); box.appendChild(row87); }
        row87.appendChild(field(d[1], tf[k]));
      });
      // v99: Flame tile; v102: tiles that set foes on fire
      [['burn', 'Also sets them on fire (HP/s, 0 = off)', 20, 1, 0, 0], ['burnTime', 'Fire lasts after leaving (ms)', 6000, 250, 0, 0],
        ['spreadDps', 'Also burns one random neighbouring tile (HP/s, 0 = off)', 40, 1, 0, 0], ['spreadEvery', 'Neighbouring tile changes every (ms)', 20000, 500, 500, 3000]].forEach((d, i) => {
        const k = d[0], l99 = tf.v87lim[k] = lm(k, { min: d[4], max: d[2], step: d[3], default: d[5] });
        tf.v87[k] = t[k];
        tf[k] = num(nv(t[k], l99.default), l99.min, l99.max, l99.step);
        if (i === 0 || i === 2) { row87 = mk('div', { className: 'row' }); box.appendChild(row87); }
        row87.appendChild(field(d[1], tf[k]));
      });
      const bfl = cbox('Blocks flyers (they cannot fly over it)', t.blocksFlyers); tf.blocksFlyers = bfl.cb; tf.blocksFlyersOrig = t.blocksFlyers;
      box.appendChild(bfl.l);
      const LCT = lm('confuseTime', { min: 0, max: 4000, step: 250, default: 0 });
      const LLU = lm('lure', { min: 0, max: 4, step: 1, default: 0 });
      tf.confuseTime = num(nv(t.confuseTime, LCT.default), LCT.min, LCT.max, LCT.step);
      tf.lure = num(nv(t.lure, LLU.default), LLU.min, LLU.max, LLU.step);
      r = mk('div', { className: 'row' }); r.appendChild(field('Turns walkers around for (ms)', tf.confuseTime)); r.appendChild(field('Lure radius (cells, 0 = off)', tf.lure)); box.appendChild(r);
      tf.discount = num(nv(t.discount, 0), 0, 0.9, 0.05);
      tf.discountRadius = num(nv(t.discountRadius, 0), 0, 6, 1);
      tf.discountForOrig = t.discountFor;
      const dfList = t.discountFor == null ? [] : [].concat(t.discountFor);
      tf.discountFor = {};
      const dfw = mk('div'); dfw.appendChild(mk('label', { text: 'Discount for (elements and anything made from them)' }));
      allDefs().forEach(d => {
        const c = cbox(d.name || d.id, dfList.indexOf(d.id) >= 0);
        tf.discountFor[d.id] = c.cb; dfw.appendChild(c.l);
      });
      const dtc = cbox('Discount tiles only (not towers or the Core)', t.discountTiles);
      tf.discountTiles = dtc.cb; tf.discountTilesOrig = t.discountTiles;
      const dex = cbox('Only when the element added is itself in the list (Scorched Earth)', t.discountExact);   // v99
      tf.discountExact = dex.cb; tf.discountExactOrig = t.discountExact;
      r = mk('div', { className: 'row' });
      r.appendChild(field('Discount (0..0.9)', tf.discount)); r.appendChild(field('Discount radius (0..6)', tf.discountRadius));
      box.appendChild(r); box.appendChild(dfw); box.appendChild(dtc.l); box.appendChild(dex.l);
      tf.dfInit = Object.keys(tf.discountFor).filter(id => tf.discountFor[id].checked).join(',');
      tf.dtInit = tf.discountTiles.checked;
      const LA = lm('area', { min: 0, max: 3, step: 1, default: 0 });
      const LT = lm('thorns', { min: 0, max: 60, step: 1, default: 0 });
      const LE = lm('energy', { min: 0, max: 10, step: 1, default: 0 });
      tf.area = num(nv(t.area, LA.default), LA.min, LA.max, LA.step);
      tf.thorns = num(nv(t.thorns, LT.default), LT.min, LT.max, LT.step);
      tf.energy = num(nv(t.energy, LE.default), LE.min, LE.max, LE.step);
      tf.orig = { area: t.area, thorns: t.thorns, energy: t.energy };
      tf.lim = { area: LA, thorns: LT, energy: LE };
      r = mk('div', { className: 'row' });
      r.appendChild(field('Area (0..' + LA.max + ' cells)', tf.area));
      r.appendChild(field('Thorns (0..' + LT.max + ' damage per hit, blocks)', tf.thorns));
      r.appendChild(field('Summoner energy (0..' + LE.max + ')', tf.energy)); box.appendChild(r);
      const LHL = lm('heal', { min: 0, max: 30, step: 1, default: 0 });
      const LSM = lm('summon', { min: 0, max: 60, step: 1, default: 0 });
      tf.heal = num(nv(t.heal, LHL.default), LHL.min, LHL.max, LHL.step);
      tf.summon = num(nv(t.summon, LSM.default), LSM.min, LSM.max, LSM.step);
      tf.orig.heal = t.heal; tf.orig.summon = t.summon;
      tf.lim.heal = LHL; tf.lim.summon = LSM;
      r = mk('div', { className: 'row' });
      r.appendChild(field('Heal allies (0..' + LHL.max + ' HP/s, uses Area)', tf.heal));
      r.appendChild(field('Summon energy per wave (0..' + LSM.max + ', Gateway)', tf.summon));
      box.appendChild(r);
      tf.summonOnly = mk('select');
      const soIds = Object.keys(EL.MINIONS || {});
      Object.keys(EL.ELEMENT_DEFS || {}).forEach(k => { const m = EL.ELEMENT_DEFS[k].minion; if (m && m.id && soIds.indexOf(m.id) < 0) soIds.push(m.id); });
      tf.summonOnly.appendChild(mk('option', { value: '', text: 'none (summons your army)' }));
      soIds.forEach(id => {
        const mn = (EL.MINIONS || {})[id];
        const o = mk('option', { value: id, text: (mn && mn.name) || id });
        if (t.summonOnly === id) o.selected = true; tf.summonOnly.appendChild(o);
      });
      tf.summonOnlyOrig = t.summonOnly;
      r = mk('div', { className: 'row' });
      r.appendChild(field('Summon only (Illusion: one minion kind)', tf.summonOnly));
      box.appendChild(r);
      const fw = cbox('Flows (River)', t.flow); tf.flow = fw.cb; tf.flowOrig = t.flow; box.appendChild(fw.l);
      tf.pushC = this.pushControls(box, t, 'tile', EL.TECH_TILE_LIMITS && EL.TECH_TILE_LIMITS.push, field, num, true);

      // per-element multipliers
      box.appendChild(mk('label', { text: 'Per-minion-element multipliers (1 = normal)' }));
      const tbl = mk('table'); tbl.style.cssText = 'border-collapse:collapse;width:100%';
      const head = mk('tr'); const blockCol = [];
      ['Minion', 'Damage ×', 'Slow ×', 'Block dmg taken ×'].forEach((h, i) => {
        const th = mk('th', { text: h }); th.style.cssText = 'text-align:left;font-size:11px;color:#9aa3c7;padding:2px';
        if (i === 3) blockCol.push(th); head.appendChild(th);
      });
      tbl.appendChild(head);
      tf.mult = {};
      tf.otherIn = {};
      const cell = (key, map, id) => {
        const isOther = id === 'other';
        const orig = map ? map[id] : undefined;
        const shown = isOther ? nv(orig, 1) : nv(nv(orig, map && map.other), 1);
        const inp = num(shown, LM.min, LM.max, LM.step);
        inp._orig = orig; inp._keep = !!map;
        inp.style.width = '70px';
        if (isOther) tf.otherIn[key] = inp; else tf.mult[key][id] = inp;
        const td = mk('td'); td.style.padding = '1px 2px'; td.appendChild(inp); return td;
      };
      tf.mult.dps = {}; tf.mult.slow = {}; tf.mult.resist = {};
      (EL.ELEMENTS || []).concat(['other']).forEach(id => {
        const tr = mk('tr'); tr.appendChild(mk('td', { text: id === 'other' ? 'Other' : EL.ELEMENT_NAMES && EL.ELEMENT_NAMES[id] || id }));
        tr.appendChild(cell('dps', t.dpsMult, id)); tr.appendChild(cell('slow', t.slowMult, id));
        const c3 = cell('resist', t.resist, id); blockCol.push(c3); tr.appendChild(c3);
        tbl.appendChild(tr);
      });
      box.appendChild(tbl);
      const sync = () => {
        const blk = tf.kind.value === 'block';
        blockOnly.style.display = blk ? 'block' : 'none';
        blockCol.forEach(c => { c.style.display = blk ? '' : 'none'; });
        scatterRow.style.display = blk ? 'none' : '';
      };
      tf.kind.addEventListener('change', sync); sync();
    }

    readTile() {
      const tf = this.f.tile, L = EL.TECH_TILE_LIMITS || {};
      const clamp = (inp, lim, d) => {
        if (inp._orig != null && inp.value === inp._init) return inp._orig;
        let v = parseFloat(inp.value); if (isNaN(v)) v = d;
        return Math.min(lim.max, Math.max(lim.min, v));
      };
      const LM = Object.assign({ min: 0, max: 3 }, L.mult || {});
      const LS = Object.assign({ min: 0, max: 0.9 }, L.slow || {});
      const LD = Object.assign({ min: 0, max: 200 }, L.dps || {});
      const LH = Object.assign({ min: 10, max: 2000 }, L.hp || {});
      const LP = Object.assign({ min: 0, max: 9999 }, L.power || {});
      const kind = tf.kind.value, block = kind === 'block';
      const map = key => {
        const o = {};
        Object.keys(tf.mult[key]).forEach(id => {
          const inp = tf.mult[key][id];
          if (inp._keep && inp._orig === undefined && inp.value === inp._init) return; // was never stored
          o[id] = clamp(inp, LM, 1);
        });
        const oi = tf.otherIn[key];
        if (!(oi._keep && oi._orig === undefined && oi.value === oi._init)) o.other = clamp(oi, LM, 1);
        return o;
      };
      const tile = {
        name: tf.name.value.trim(), kind, power: Math.round(clamp(tf.power, LP, 0)), desc: tf.desc.value,
        dps: clamp(tf.dps, LD, 0), dpsMult: map('dps'), dpsFlyers: tf.dpsFlyers.checked,
        slow: clamp(tf.slow, LS, 0), slowMult: map('slow'), slowFlyers: tf.slowFlyers.checked
      };
      const LB = Object.assign({ min: 0, max: 6000 }, L.blind || {});
      tile.bleed = clamp(tf.bleed, Object.assign({ min: 0, max: 20 }, L.bleed || {}), 0);
      tile.bleedTime = clamp(tf.bleedTime, Object.assign({ min: 0, max: 8000 }, L.bleedTime || {}), 3000);
      tile.bleedStacks = clamp(tf.bleedStacks, Object.assign({ min: 1, max: 10 }, L.bleedStacks || {}), 3);
      tile.bleedEvery = clamp(tf.bleedEvery, Object.assign({ min: 250, max: 4000 }, L.bleedEvery || {}), 1000);
      tile.shield = clamp(tf.shield, Object.assign({ min: 0, max: 300 }, L.shield || {}), 0);
      tile.burst = Math.round(clamp(tf.burst, Object.assign({ min: 0, max: 3 }, L.burst || {}), 0));
      tile.burstDamage = clamp(tf.burstDamage, Object.assign({ min: 0, max: 50 }, L.burstDamage || {}), 0);
      tile.burstBleed = clamp(tf.burstBleed, Object.assign({ min: 0, max: 20 }, L.burstBleed || {}), 0);
      tile.burstBleedTime = clamp(tf.burstBleedTime, Object.assign({ min: 0, max: 8000 }, L.burstBleedTime || {}), 0);
      tile.burstCooldown = clamp(tf.burstCooldown, Object.assign({ min: 250, max: 5000 }, L.burstCooldown || {}), 1200);
      tile.filter = clamp(tf.filter, Object.assign({ min: 0, max: 1 }, L.filter || {}), 0);
      tile.filterTime = clamp(tf.filterTime, Object.assign({ min: 0, max: 8000 }, L.filterTime || {}), 0);
      tile.confuseTime = clamp(tf.confuseTime, Object.assign({ min: 0, max: 4000 }, L.confuseTime || {}), 0);
      tile.lure = Math.round(clamp(tf.lure, Object.assign({ min: 0, max: 4 }, L.lure || {}), 0));
      tile.blind = clamp(tf.blind, LB, 0); tile.blindFlyers = tf.blindFlyers.checked;
      { const bcv = clamp(tf.blindChance, Object.assign({ min: 0, max: 1 }, L.blindChance || {}), 0);
        if (bcv > 0 || tf.blindChanceOrig !== undefined) tile.blindChance = bcv; }
      if (tf.poisonFlyers.checked) tile.poisonFlyers = true;
      else if (tf.poisonFlyersOrig !== undefined) tile.poisonFlyers = false;
      if (tf.hypnoFlyers.checked) tile.hypnoFlyers = true;
      else if (tf.hypnoFlyersOrig !== undefined) tile.hypnoFlyers = false;
      if (tf.lureFlyers.checked) tile.lureFlyers = true;
      else if (tf.lureFlyersOrig !== undefined) tile.lureFlyers = false;
      if (tf.areaDpsFlyers.checked) tile.areaDpsFlyers = true;
      else if (tf.areaDpsFlyersOrig !== undefined) tile.areaDpsFlyers = false;
      if (tf.hypnoKeep.checked) tile.hypnoKeep = true;
      else if (tf.hypnoKeepOrig !== undefined) tile.hypnoKeep = false;
      if (tf.blocksFlyers.checked) tile.blocksFlyers = true;
      else if (tf.blocksFlyersOrig !== undefined) tile.blocksFlyers = false;
      const cl = (inp, lo, hi) => { const v = parseFloat(inp.value); return isNaN(v) ? lo : Math.min(hi, Math.max(lo, v)); };
      tile.discount = cl(tf.discount, 0, 0.9);
      tile.discountRadius = Math.round(cl(tf.discountRadius, 0, 6));
      const dfSel = Object.keys(tf.discountFor).filter(id => tf.discountFor[id].checked);
      if (dfSel.join(',') === tf.dfInit && tf.discountForOrig != null) tile.discountFor = tf.discountForOrig;
      else if (dfSel.length === 1) tile.discountFor = dfSel[0];
      else if (dfSel.length > 1) tile.discountFor = dfSel;
      else if (tile.discount > 0) tile.discountFor = 'water';
      if (tf.discountTiles.checked) tile.discountTiles = true;
      else if (tf.discountTilesOrig !== undefined) tile.discountTiles = false;
      if (tf.discountExact.checked) tile.discountExact = true;
      else if (tf.discountExactOrig !== undefined) tile.discountExact = false;
      ['areaDps', 'trapRange', 'trapDamage', 'trapRadius'].forEach(k => {
        const inp = tf[k], o = tf.v43[k], lm2 = tf.v43lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = v;
      });
      ['poison', 'poisonTime', 'poisonMiss', 'areaPoison'].forEach(k => {
        const inp = tf[k], o = tf.v44[k], lm2 = tf.v44lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = v;
      });
      ['shotDamage', 'shotRate', 'shotRange', 'hypno', 'hypnoPause'].forEach(k => {
        const inp = tf[k], o = tf.v49[k], lm2 = tf.v49lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = v;
      });
      ['energyBoost', 'energyBoostRadius', 'stick', 'stickChance'].forEach(k => {
        const inp = tf[k], o = tf.v70[k], lm2 = tf.v70lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = k === 'energyBoostRadius' ? Math.round(v) : v;
      });
      Object.keys(tf.v87).forEach(k => {
        const inp = tf[k], o = tf.v87[k], lm2 = tf.v87lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        // v99: these two have a minimum or default above 0: an untouched one stays out, unless the tile spreads
        if (o === undefined && inp.value === inp._init && !(k === 'spreadEvery' && tile.spreadDps > 0)) return;
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = v;
      });
      ['trapScatter', 'trapBleed', 'mend', 'selfShield'].forEach(k => {
        const inp = tf[k], o = tf.v77[k], lm2 = tf.v77lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = cl(inp, lm2.min, lm2.max);
        if (v > 0 || o !== undefined) tile[k] = k === 'trapScatter' ? Math.round(v) : v;
      });
      if (tf.fakeAs.value) tile.fakeAs = tf.fakeAs.value;
      else if (tf.fakeAsOrig) tile.fakeAs = '';
      if (tf.mimic.checked) tile.mimic = true;
      else if (tf.mimicOrig !== undefined) tile.mimic = false;
      if (tf.discountNeedsFlow.checked) tile.discountNeedsFlow = true;
      else if (tf.discountNeedsFlowOrig !== undefined) tile.discountNeedsFlow = false;
      if (tf.flow.checked) tile.flow = true;
      else if (tf.flowOrig !== undefined) tile.flow = false;
      ['area', 'thorns', 'energy', 'heal', 'summon'].forEach(k => {
        const inp = tf[k], o = tf.orig[k], lm2 = tf.lim[k];
        if (o !== undefined && inp.value === inp._init) { tile[k] = o; return; }
        const v = Math.round(cl(inp, lm2.min, lm2.max));
        if (v > 0 || o !== undefined) tile[k] = v;
      });
      if (tf.summonOnly.value) tile.summonOnly = tf.summonOnly.value;
      else if (tf.summonOnlyOrig) tile.summonOnly = '';
      Object.assign(tile, this.readPush(tf.pushC));
      if (block) {
        tile.hp = Math.round(clamp(tf.hp, LH, 80));
        tile.resist = map('resist');
        tile.passBy = Object.keys(tf.pass).filter(id => tf.pass[id].checked);
      }
      return tile;
    }

    readForm() {
      const f = this.f, lim = limits();
      let tower = null;
      if (f.useTower.checked) {
        tower = {};
        Object.keys(f.stats).forEach(k => {
          const L = lim[k], inp = f.stats[k];
          if (inp._absent && inp.value === inp._init) return;   // never stored: don't add it
          if (inp._orig != null && inp.value === inp._init) { tower[k] = inp._orig; return; }
          let v = parseFloat(inp.value);
          if (isNaN(v)) v = L.default;
          tower[k] = Math.min(L.max, Math.max(L.min, v));
        });
        Object.keys(f.bools).forEach(k => { const cb = f.bools[k]; if (!cb._absent || cb.checked) tower[k] = cb.checked; });
        Object.assign(tower, this.readPush(f.tpush));
      }
      const tile = f.useTile.checked ? this.readTile() : null;
      const pick = boxes => Object.keys(boxes).filter(id => boxes[id].checked);
      const out = {
        id: f.id.value.trim(), name: f.name.value.trim(), color: f.color.value, recipe: [f.a.value, f.b.value],
        power: Math.max(0, Math.round(parseFloat(f.power.value) || 0)),
        unlock: f.unlockKeep || 0,
        desc: f.desc.value, strongVs: pick(f.strong), weakVs: pick(f.weak), tower, tile
      };
      if (f.noRecipe) { out.recipe = null; if (f.tierKeep != null) out.tier = f.tierKeep; }
      if (f.minion) out.minion = this.readMinion();
      if (f.alts && (f.alts.length || f.hadAlt)) out.alt = f.alts.map(p => [p.a.value, p.b.value]);
      if (this.baseDef) { // locked fields come straight from the base definition
        const b = this.baseDef;
        out.id = b.id; out.name = b.name; out.color = b.color; out.recipe = b.recipe === null ? null : (b.recipe || []);
        if (b.tier != null) out.tier = b.tier;
        if (b.alt) out.alt = b.alt; else delete out.alt;
        out.strongVs = b.strongVs || []; out.weakVs = b.weakVs || [];
        if (tile && b.tile && b.tile.kind) tile.kind = b.tile.kind;
      }
      return out;
    }

    // ---------------------------------------------------------------- actions
    doSave() {
      if (this.sel && isBase(this.sel)) {
        if (!EL.Tech.saveBase || !this.f) { this.say('Base elements are read-only.'); return; }
        const bd = this.readForm();
        const br = EL.Tech.saveBase(bd);
        if (br !== true) { this.say(String(br)); return; }
        if (EL.Tech.registerAll) EL.Tech.registerAll(this);
        this.say('Saved ' + bd.name + '.', true);
        this.select(bd.id); this.say('Saved ' + bd.name + '.', true);
        return;
      }
      if (!this.f) return;
      const def = this.readForm();
      const r = EL.Tech.save(def);
      if (r !== true) { this.say(String(r)); return; }
      EL.Tech.registerAll(this);
      this.say('Saved ' + def.name + '.', true);
      this.sel = def.id; this.isNew = false;
      this.renderEditor(EL.Tech.get(def.id) || def, false);
      this.redraw();
      this.showPreview(def.id);
    }

    doDelete() {
      if (this.sel && isBase(this.sel) && EL.Tech.resetBase) {
        const id = this.sel;
        if (EL.Tech.isBaseModified && !EL.Tech.isBaseModified(id)) { this.say('Already at default.'); return; }
        const rr = EL.Tech.resetBase(id);
        if (rr !== true && rr !== undefined) { this.say(String(rr)); return; }
        if (EL.Tech.registerAll) EL.Tech.registerAll(this);
        this.select(id); this.say('Reset to default.', true);
        return;
      }
      if (!this.sel || isBase(this.sel)) { this.say(this.sel ? 'Base elements cannot be deleted.' : 'Nothing selected.'); return; }
      const r = EL.Tech.remove(this.sel);
      if (r !== true) { this.say(String(r)); return; }
      EL.Tech.registerAll(this);
      this.say('Deleted.', true);
      this.showPreview(null);
      this.redraw();
      this.newDef();
    }

    toggleBox(which) {
      const ex = which === 'export', box = ex ? this.exportBox : this.importBox, other = ex ? this.importBox : this.exportBox;
      other.style.display = 'none';
      const show = box.style.display === 'none';
      box.style.display = show ? 'block' : 'none';
      if (show && ex) this.exportArea.value = EL.Tech.exportText();
      if (show) this.root.scrollTop = this.root.scrollHeight;
    }

    copyExport() {
      const a = this.exportArea;
      const fallback = () => { a.focus(); a.select(); try { document.execCommand('copy'); this.say('Copied.', true); } catch (e) { this.say('Press Ctrl+C to copy.', true); } };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(a.value).then(() => this.say('Copied.', true), fallback);
      } else fallback();
    }

    doImport() {
      const r = EL.Tech.importJSON(this.importArea.value);
      if (r !== true) { this.say(String(r)); return; }
      EL.Tech.registerAll(this);
      this.say('Imported.', true);
      this.importBox.style.display = 'none';
      this.redraw(); this.newDef();
    }

    doReset() {
      if (!this.resetArmed) {
        this.resetArmed = true;
        this.resetBtn.textContent = 'Click again to confirm';
        this.resetTimer = setTimeout(() => this.disarmReset(), 3500);
        return;
      }
      this.disarmReset();
      EL.Tech.resetToBuiltIn();
      EL.Tech.registerAll(this);
      this.say('Reset to built-in elements.', true);
      this.showPreview(null);
      this.redraw(); this.newDef();
    }
    disarmReset() {
      this.resetArmed = false; clearTimeout(this.resetTimer);
      if (this.resetBtn) this.resetBtn.textContent = 'Reset to built-in [R]';
    }

    playTest() { this.scene.start('Game'); }
    back() { this.scene.start('Title'); }

    showPreview(id) {
      ['preview', 'preview2', 'preview3'].forEach(k => { if (this[k]) { this[k].destroy(); this[k] = null; } });
      const d = id && EL.Tech.get(id);
      const hasT = id && this.textures.exists('tower_' + id), hasTile = id && this.textures.exists('tile_' + id);
      let mkey = null;
      if (d) {
        const bm = isBase(id) ? this.baseMinionOf(id) : null, m = d.minion || bm;
        if (m) {
          const mid = (d.minion && d.minion.id) || (bm && bm.id) || id;
          mkey = 'enemy_' + mid;
          const builtIn = (EL.ELEMENTS || []).some(e => { const b = this.baseMinionOf(e); return b && b.id === mid; }) && isBase(id);
          if (!builtIn && EL.makeMinionTexture && !(EL.hasDrawnMinion && EL.hasDrawnMinion(mid))) {
            try {
              if (this.textures.exists(mkey)) this.textures.remove(mkey);
              EL.makeMinionTexture(this, mid, colorNum(d), m.size || 14, !!m.flying);
            } catch (e) { /* ignore */ }
          }
          if (!this.textures.exists(mkey)) mkey = null;
        }
      }
      if (!hasT && !hasTile && !mkey) { this.previewLabel.setText(''); this.showPreviewTab(); return; }
      const keep = o => this.treeCam.ignore(o);
      let x = 60; const names = [];
      if (hasT) { this.preview = this.add.image(x, 680, 'tower_' + id).setScale(2); keep(this.preview); x += 70; names.push('tower_' + id); }
      if (hasTile) { this.preview2 = this.add.image(x, 680, 'tile_' + id).setScale(1.5); keep(this.preview2); x += 50; names.push('tile_' + id); }
      if (mkey) { this.preview3 = this.add.image(x, 680, mkey).setScale(1.5); keep(this.preview3); x += 50; names.push(mkey); }
      this.previewLabel.setPosition(x, 672).setWordWrapWidth(548 - x).setText('Preview: ' + names.join(' + '));
      this.showPreviewTab();
    }
  };
})();
