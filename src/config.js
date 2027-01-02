// config.js â€” OWNER: balance-designer
// All numbers that shape the game live here, in three categories (see docs/DESIGN.md):
//   ELEMENTS   (paid with Elemental Power, EP)   -> infused into structures
//   STRUCTURES (paid with Elemental Matter, EM)  -> placed on the grid
//   MINIONS    (drop EP when defeated)           -> the raiders
// Other modules read these; they never hard-code balance.
window.EL = window.EL || {};

// ---- Screen and grid -------------------------------------------------------
EL.W = 1024;
EL.H = 768;
EL.TILE = 48;
EL.COLS = 200;            // v12 big map: 200x200 cells = 9600x9600 px world
EL.ROWS = 200;
EL.GRID_X = 0;            // grid cells are world coordinates (the HUD has its own camera)
EL.GRID_Y = 0;
// Camera (v12). panKeys in px/s at zoom 1; follow = fraction of the screen the cursor may approach the edge.
EL.VIEW = { zoomMin: 0.2, zoomMax: 2, zoomStep: 1.2, start: 1, panKeys: 900, dragThreshold: 8, follow: 0.18 };
// Minion spawn ring around the base bounds (cells).
EL.SPAWN = { margin: 9, minRadius: 12 };
EL.FONT = '"Trebuchet MS", Verdana, sans-serif';

// ============================================================================
// ELEMENTS
// ============================================================================
EL.ELEMENTS = ['water', 'air', 'earth', 'fire', 'aether'];
EL.ELEMENT_COLORS = {
  water: 0x3fa9f5,
  air: 0xd8f3ff,
  earth: 0xb07a43,
  fire: 0xff5a2a,
  aether: 0xc77dff,
  arcane: 0xffd34d   // neutral magic (un-infused Mage Tower); not part of EL.ELEMENTS
};
EL.ELEMENT_NAMES = { water: 'Water', air: 'Air', earth: 'Earth', fire: 'Fire', aether: 'Aether', arcane: 'Arcane' };

// The elemental cycle: each element beats the next one.
// Water douses Fire, Fire consumes Air, Air erodes Earth, Earth absorbs Water.
EL.BEATS = { water: 'fire', fire: 'air', air: 'earth', earth: 'water' };
EL.STRONG = 1.6;   // damage multiplier when the attack element beats the defender
EL.WEAK = 0.6;     // damage multiplier when the defender beats the attack element

// Damage multiplier for an attack of element `atk` against a target of element `def`.
EL.matchup = function (atk, def) {
  const ad = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[atk];
  if (ad && ad.compound) {                 // compound attacker: its own strongVs / weakVs lists
    if (ad.strongVs && ad.strongVs.indexOf(def) >= 0) return EL.STRONG;
    if (ad.weakVs && ad.weakVs.indexOf(def) >= 0) return EL.WEAK;
    return 1;
  }
  const dd = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[def];
  if (dd && dd.compound) return 1;         // base attacker vs compound defender: neutral
  if (atk === 'aether') return def === 'aether' ? EL.STRONG : 1;   // pure energy: neutral, but tears other aether
  if (def === 'aether') return 0.75;                              // aether foes shrug off the classic four
  if (EL.BEATS[atk] === def) return EL.STRONG;
  if (EL.BEATS[def] === atk) return EL.WEAK;
  return 1;
};
// v87: is base element `base` part of `el` (its recipe, taken apart down to the base elements)?
EL.madeOf = function (el, base, depth) {
  if (el === base) return true;
  const d = EL.ELEMENT_DEFS && EL.ELEMENT_DEFS[el];
  return !!(d && d.compound && Array.isArray(d.recipe) && (depth || 0) < 16 && d.recipe.some(r => EL.madeOf(r, base, (depth || 0) + 1)));
};
// Which element beats this one (for UI hints).
EL.weakTo = function (el) {
  for (const k in EL.BEATS) if (EL.BEATS[k] === el) return k;
  return null;
};

// Element definitions: power = EP cost to infuse. unlock = waves cleared (state.cleared).
// The four classic elements are open from the start: a level-1 Mage Tower only fires a weak bolt (STRUCTURES.mage.attack),
// so the player should be able to infuse before wave 1. Aether is the late-game prize.
// Costs reflect strength: earth (big splash, ground only) and aether (chain) cost more.
EL.ELEMENT_DEFS = {
  water:  { name: 'Water',  category: 'element', power: 10, unlock: 0, desc: 'Splash that slows foes',
    // Element tile (v3). tile.power = EP cost; cheaper than infusing (35-90) so it is a mid-game sink.
    // Strong vs Fire minions (burns them), Earth minions resist 25% of the slow.
    tile: { name: 'Water Pool', kind: 'terrain', power: 12, desc: 'Slows ground minions; burns Fire minions',
      dps: 8, dpsMult: { fire: 1, other: 0 }, dpsFlyers: false,
      slow: 0.4, slowMult: { earth: 0.25, other: 1 }, slowFlyers: false,
      hp: 0, resist: { other: 1 }, passBy: [] } },
  air:    { name: 'Air',    category: 'element', power: 11, unlock: 0, desc: 'Rapid fire, x2 vs flyers',
    // Gust Field (v7): a utility tile, no damage. 10 EP (between Earth Block 8 and Water Pool 12)
    // because a 15 px random jostle every tilePulse (900 ms) only delays a little; it also hits flyers.
    tile: { name: 'Gust Field', kind: 'terrain', power: 10, desc: 'Weakly and randomly pushes enemies around',
      dps: 0, dpsMult: { other: 1 }, dpsFlyers: false,
      slow: 0, slowMult: { other: 1 }, slowFlyers: false,
      hp: 0, resist: { other: 1 }, passBy: [],
      push: 15, pushDir: 'random', pushFlyers: true } },
  earth:  { name: 'Earth',  category: 'element', power: 12, unlock: 0, desc: 'Big splash, ground only',
    // Cheapest tile: a cheap block (80 hp, a few minion hits); Water minions erode it at half speed.
    tile: { name: 'Earth Block', kind: 'block', power: 8, desc: 'Cheap block; Air minions pass through',
      dps: 0, dpsMult: { other: 1 }, dpsFlyers: false,
      slow: 0, slowMult: { other: 1 }, slowFlyers: false,
      hp: 80, resist: { water: 0.5, other: 1 }, passBy: ['air'] } },
  fire:   { name: 'Fire',   category: 'element', power: 11, unlock: 0, desc: 'Sets foes ablaze',
    // Priciest tile (18 EP): 12 dps to everything; x0.5 vs Water, x1.5 vs Air (cycle: water>fire>air).
    tile: { name: 'Fire Patch', kind: 'terrain', power: 18, desc: 'Burns every minion over it',
      dps: 12, dpsMult: { water: 0.5, air: 1.5, other: 1 }, dpsFlyers: true,
      slow: 0, slowMult: { other: 1 }, slowFlyers: false,
      hp: 0, resist: { other: 1 }, passBy: [] } },
  aether: { name: 'Aether', category: 'element', power: 16, unlock: 0, desc: 'Arcs through 3 foes' }   // v32: user asked to lower it on 2026-12-16 (Aether compounds felt too expensive); was 22 (Dev Mode, 2026-12-13)
};

// Dev Mode limits for tile numbers (about 0 to 2.5x the base tiles; defaults = a mid Fire Patch / Water Pool).
EL.TECH_TILE_LIMITS = {
  power: { min: 1,  max: 100,  step: 1,    default: 15 },   // base tiles cost 8-18 EP
  dps:   { min: 0,  max: 40,  step: 1,    default: 8 },     // base 0-10
  slow:  { min: 0,  max: 0.9, step: 0.05, default: 0.4 },   // base 0-0.4
  hp:    { min: 10, max: 1000, step: 10,  default: 80 },    // base block 80; v36: max raised so the Tree (hp 900) is not clamped
  mult:  { min: 0,  max: 3,   step: 0.25, default: 1 },
  push:  { min: 0,  max: 80,  step: 5,    default: 0 },     // v48: px shoved per tile pulse; for 'flow' tiles it is a constant speed in px per second (base tiles: 0)
  blind: { min: 0,  max: 6000, step: 250, default: 0 },     // ms of blindness per hit (base tiles: none)
  // v17 tile fields
  area:   { min: 0, max: 3,  step: 1, default: 0 },         // Chebyshev cell radius of terrain effects (0 = own tile only)
  thorns: { min: 0, max: 60, step: 1, default: 0 },         // damage a block deals back to each minion that hits it
  energy: { min: 0, max: 10, step: 1, default: 0 },         // Summoner energy per living tile (Grass 1, Wheat 3)
  // v21 tile fields (flow is a boolean: no limit)
  heal:   { min: 0, max: 30, step: 1, default: 0 },         // HP/s healed to allies within `area` cells (Hot Spring)
  summon: { min: 0, max: 60, step: 1, default: 0 },         // Gateway: own energy pool per home wave (Lodge: 20/30/40)
  // v22.1 tile bleed (Clay Pit): same meaning as the tower bleed fields, ticked on walkers standing on the tile
  bleed:       { min: 0,   max: 20,   step: 1,   default: 0 },    // HP/s per stack
  bleedTime:   { min: 0,   max: 8000, step: 250, default: 0 },    // ms the bleed lasts after the last stack
  bleedStacks: { min: 1,   max: 10,   step: 1,   default: 1 },    // max stacks
  bleedEvery:  { min: 250, max: 4000, step: 250, default: 1000 }, // ms between stacks while standing on the tile
  // v26 tile fields
  confuseTime: { min: 0, max: 4000, step: 250, default: 0 },      // ms a walker is turned around on entering the tile (once per tile)
  lure:        { min: 0, max: 4,    step: 1,   default: 0 },      // cells: walkers within this Chebyshev radius attack this block first
  // v44 tile poison (Fumarole Lake): dps on the tile, ms lasting, chance an enemy's attack misses, dps for walkers in `area`
  poison:      { min: 0, max: 30,    step: 0.5,  default: 0 },
  poisonTime:  { min: 0, max: 10000, step: 250,  default: 0 },
  poisonMiss:  { min: 0, max: 0.9,   step: 0.05, default: 0 },
  areaPoison:  { min: 0, max: 30,    step: 0.5,  default: 0 },
  // v36 tile fields (blocksFlyers is a boolean, default false: no limit entry, like flow)
  blindChance: { min: 0, max: 1,    step: 0.05, default: 0 },     // chance the tile's blind applies on entering (0 = always blinds, as before)
  // v40 tile fields: Stone shield, Regolith dust burst
  shield:        { min: 0,   max: 300,  step: 5,   default: 0 },    // shield each touching structure gets from this block
  burst:         { min: 0,   max: 3,    step: 1,   default: 0 },    // cells: radius of the dust burst when a walker steps on the tile (0 = off)
  burstDamage:   { min: 0,   max: 50,   step: 1,   default: 0 },
  burstBleed:    { min: 0,   max: 20,   step: 1,   default: 0 },    // HP/s
  burstBleedTime:{ min: 0,   max: 8000, step: 250, default: 0 },    // ms
  burstCooldown: { min: 250, max: 5000, step: 250, default: 1000 }, // ms per tile between bursts
  // v40: filter = extra damage a walker takes from everything for filterTime ms after entering the tile
  filter:        { min: 0,   max: 1,    step: 0.05, default: 0 },
  filterTime:    { min: 0,   max: 8000, step: 250, default: 0 },
  // v43 tile fields: Fumarole Lake area damage, Geyser trap
  areaDps:       { min: 0,   max: 60,   step: 1,   default: 0 },    // dps to walkers within `area` cells (not flyers)
  trapRange:     { min: 0,   max: 200,  step: 4,   default: 0 },    // px: an enemy this close sets the trap off; 0 = only when a minion is on the trap's own tile
  trapDamage:    { min: 0,   max: 400,  step: 5,   default: 0 },
  trapRadius:    { min: 0,   max: 200,  step: 4,   default: 0 },    // px
  trapBleed:     { min: 0,   max: 20,   step: 1,   default: 0 },    // v82: HP/s everything in trapRadius bleeds until it dies (Regolith); makes the tile a trap, like trapDamage
  // v77 tile fields
  trapScatter:   { min: 0,   max: 3,    step: 1,   default: 0 },    // cells: the trap's blast lands on a random cell up to this far away, after EL.METEOR.delay (Meteorite)
  mend:          { min: 0,   max: 20,   step: 1,   default: 0 },    // HP/s a block gives the structures and blocks touching it (Limestone); the best one counts
  selfShield:    { min: 0,   max: 500,  step: 10,  default: 0 },    // the block's own shield, refilled between waves (Metal Ore)
  // v49 tile fields: Will-o'-the-wisp shot tile, Hypnosis tile
  shotDamage:    { min: 0,   max: 60,   step: 1,   default: 0 },    // damage of the tile's own shots (0 = tile does not shoot)
  shotRate:      { min: 200, max: 4000, step: 50,  default: 1000 }, // ms between shots
  shotRange:     { min: 0,   max: 300,  step: 5,   default: 0 },    // px
  // v70: Latifund, Kelp Farm
  energyBoost:       { min: 0, max: 2,    step: 0.05, default: 0 },  // extra share of energy for energy tiles within energyBoostRadius cells
  energyBoostRadius: { min: 0, max: 4,    step: 1,    default: 0 },
  stick:             { min: 0, max: 5000, step: 250,  default: 0 },  // ms a walker is held in place
  stickChance:       { min: 0, max: 1,    step: 0.05, default: 0 },  // chance per step onto the tile (0 = always)
  hypno:         { min: 0,   max: 8000, step: 250, default: 0 },    // ms a walker on the tile attacks other enemy minions
  // v87: Ghost Field (ms between ghosts, 0 = none; px from the tile they hunt in; ms they blind) and Haunted Swamp
  ghostEvery:    { min: 0,   max: 10000, step: 250, default: 0 },
  ghostRange:    { min: 0,   max: 400,  step: 5,   default: 0 },
  ghostBlind:    { min: 0,   max: 6000, step: 250, default: 0 },
  stun:          { min: 0,   max: 4000, step: 250, default: 0 },    // ms a walker is stunned
  stunChance:    { min: 0,   max: 1,    step: 0.05, default: 0 },   // chance per step onto the tile (0 = always)
  // v99 Flame: dps on one random neighbouring cell (0 = off), and ms until it moves on to another
  burn:          { min: 0,   max: 20,   step: 1,   default: 0 },    // v102 HP/s left burning on whoever the tile's dps / areaDps hurts
  burnTime:      { min: 0,   max: 6000, step: 250, default: 0 },    // v102 ms it lasts after leaving
  spreadDps:     { min: 0,   max: 40,   step: 1,   default: 0 },
  spreadEvery:   { min: 500, max: 20000, step: 500, default: 3000 },
  trapStun:      { min: 0,   max: 4000, step: 250, default: 0 },    // v90: ms a trap stuns everything in trapRadius (Thunder); makes the tile a trap, like trapDamage
  pull:          { min: 0,   max: 100,  step: 5,   default: 0 },    // v90: px per second every enemy within `area` cells is drawn to the tile, flyers too (Magnetism)
  hypnoPause:    { min: 0,   max: 20000, step: 500, default: 0 }    // v71: ms after it ends before tiles with a pause can hypnotise the same minion again (0 = only EL.HYPNO.immune)
};
// v87 Stun: a stunned minion can't walk or attack. immune = ms of immunity afterwards; bosses are stunned for that share of the time
EL.STUN = { immune: 3000, bossMult: 0.4 };
// v90 Magnetism: how many pulling tiles work per base (the first ones placed). With 4 or more, slow raiders were pinned all around until the time limit and every wave was won.
EL.MAGNET = { max: 2 };
// v87 Ghosts (Ghost Field): speed in px per second; max = ghosts one tile or tower keeps waiting; scan = ms between looks for a foe
EL.GHOST = { speed: 200, max: 5, scan: 200 };
// v52, v69 Firedamp: radius and push distance in px when a friendly building is destroyed (bosses are pushed half as far).
EL.VOLATILE = { radius: 96, push: 110 };
// v70 held by a tile (`stick`): ms of immunity afterwards; bosses are held for that share of the time
EL.STICK = { immune: 3000, bossMult: 0.4 };
// v49 Hypnosis: immune = ms of immunity after it ends; bossMult = bosses are hypnotised for that share of the time; range = px a hypnotised minion looks for a victim
EL.HYPNO = { immune: 3000, bossMult: 0.5, range: 200, bossKeep: 10000 };   // v83 bossKeep: ms a tile with hypnoKeep holds a boss (anyone else: for good)
// v17: compounds allowed on a level-2 Core to make it level 3 (costs levels[2].matter EM, no Power).
// v24: dust removed (Mirage replaces it); a legacy L3 Dust Core in old saves/base codes still loads, it just can't be made.
EL.CORE_TYPES_L3 = ['grass', 'spring', 'sand', 'steam', 'mirage', 'flame'];   // v99: flame = Air Core + Fire, or Fire Core + Air
// v34: tier 3 compounds a level 3 Core may take to become level 4 (Core type + a base element, EL.Tech.combine; matter only).
// Only ids that exist in custom-elements.js count; unknown ids are ignored by the logic.
// v48: only finished level 4 Cores can be made (user's choice); add a type here when it gets its content.
EL.CORE_TYPES_L4 = ['wheat', 'gravel', 'hotspring', 'shimmerpool', 'gas', 'blaze'];   // v101: blaze = Flame Core + Fire (no Crafter recipes, minion or level 5 yet); v49: shimmerpool finished; v52: gas finished
// v48: types that used to be possible; base codes holding one still load (like legacy Dust Cores), they just can't be made.
EL.CORE_TYPES_L4_OLD = ['pollen', 'moss', 'cactus', 'river', 'gateway', 'glass', 'clay',
  'electricity', 'mist', 'illusion', 'vertigo'];   // v90: Electricity is a level 5 type now; its old level 4 Cores still load   // v49: shimmerpool moved to CORE_TYPES_L4; v52: gas too
// v56: compounds a level 4 Core may take to become level 5 (v61: Farm = Wheat Core + Earth). Empty = level 4 is the top.
// To add one: create a tier 4 compound whose recipe contains a level 4 type, then put its id in this list.
// Optional: a minion, waves with core: 5.
EL.CORE_TYPES_L5 = ['farm', 'stone', 'sulfurlake', 'willowisp', 'electricity', 'helium', 'mantlerock'];   // v105: mantlerock = Blaze Core + Earth   // v95: helium = Gas Core + Air   // v90: electricity = Gas Core + Earth   // v87: willowisp = Shimmerpool Core + Fire   // v77: stone = Gravel Core + Earth; v83: sulfurlake = Hot Spring Core + Fire
// v8 Blindness: blinded minions wander in random directions.
EL.BLIND = {
  turn: 500,     // ms between random heading changes while blind
  immune: 3000,  // v46: was 1500. ms of immunity after blindness ends (prevents perma-blind)
  bossMult: 0.4  // bosses are blinded for only 40% of the duration
};
// v46: how long on-screen messages stay: min(max, base + perChar x length) ms.
EL.MESSAGES = { base: 2500, perChar: 45, max: 7000 };
EL.messageTime = function (msg) {
  const len = msg == null ? 0 : String(msg).length;
  return Math.min(EL.MESSAGES.max, EL.MESSAGES.base + EL.MESSAGES.perChar * len);
};
// v26 Confusion: a confused walker turns back toward its spawn for the effect time. It loses that distance going
// back and has to regain it, so it costs about 2x the time (1.5 s -> ~3 s, 2 s -> ~4 s of progress).
EL.CONFUSE = {
  immune: 2000,  // ms of immunity after confusion ends (stops perma-turnaround; Vertigo tower is ~25% uptime at most)
  bossMult: 0.4  // bosses are confused for only 40% of the duration (same as blindness)
};
EL.ELEMENT_ORDER = ['water', 'air', 'earth', 'fire', 'aether'];

// ---- Economy ----------------------------------------------------------------
// Opening (v9): 1 tower allowed. 120 EM = tower 50 + Cistern 45 (+25 spare, trickle refills it);
// 75 EP infuses the tower (35-50) with ~25-40 EP left toward a second element or a Fire/Water tile.
// v14: 80 -> 100. EP now only comes from here and Conduits (no wave bonus, no kill drops): Water tower 40 leaves 60,
// enough for a second tower's infusion (35-50) at Core 2 or a few tiles (8-18), with refunds as a safety net.
EL.START_POWER = 100;

// v27: players pay tile.power x TILE_COST_MULT for every element tile (EL.Elements.tilePrice rounds, min 1).
// Tiles felt weak next to towers/Lodges because EP is a fixed budget (100 start + Conduits, ~460 max at Core 3).
// 0.6 gives ~1.7x more tiles. The tile.power numbers in this file stay "list prices" (Dev Mode shows them);
// e.g. Earth Block 8 -> 5, Water Pool 12 -> 7, Fire Patch 18 -> 11, Gateway/Illusion ~56 -> ~34.
EL.TILE_COST_MULT = 0.6;

// v13 pathing: search window (tiles), hazard tile extra cost, A* budget per frame, repath interval (ms).
EL.PATHING = { window: 4, hazardCost: 3, maxSearchesPerFrame: 4, repathMs: 1500 };
EL.START_MATTER = 120;
// v22: Core trickle by Core level [l1..l5], EM/s, build phase only (was flat 6; playtest: 3 was ~1 tower per break and golems won at wave 4).
// v28: Generators now also produce in the build phase only (no Matter during waves). Rates are NOT bumped: income per
// build phase is unchanged, and the lost in-wave income is intended (waves are the spending gap; Matter piles up unspent).
// Generators (v29: limit 1/2/3, level cap 1/1/2) make up the rest: all built = 6.0 / 7.0 / 11.5 EM/s
// (3 x 2.5 at Core 3 = 7.5 + Core 4). Without Generators 4.5 / 4 / 4 / 4 / 4.
// v56: Core 5 holds 6 Generators, up to level 3.
EL.MATTER_RATE = [4.5, 4, 4, 4, 4];   // v34: Core 4 keeps 4 EM/s; its extra income is the 4th Generator and Generator level 3
EL.MAX_LEVEL = 3;
// Core repair, HP per second during the build phase only (base-builder applies it in Structures.update).
// 40/s clears a typical run's 100-440 damage in about 3-11 s, so replays do not wear the Core down.
EL.CORE_REGEN = 40;   // LEGACY (v10): replaced by EL.STRUCTURE_REGEN; kept in case old code reads it
// v10: every structure heals this fraction of its max HP per second in the build phase.
// 0.02 = full in 50 s: Core 2400 HP -> 48 HP/s (>= old 40), Mage Tower 200 -> 4/s, Cistern 300 -> 6/s.
EL.STRUCTURE_REGEN = 0.02;
// v31: wrecked (0 HP) buildings heal this fraction of max HP per second during the build phase; back in action at full HP.
EL.WRECK_REGEN = 0.1;
EL.SELL_REFUND = 0.5;     // fraction of the Matter spent on a structure (v28: towers refund 100% of their Power in code; other Power still x this)
// LEGACY / UNUSED since v14: Power is never a wave reward (waves give Matter via WAVE_LIST[*].reward.matter).
EL.WAVE_BONUS = function (wave) { return 25 + wave * 6; };   // Elemental Power for clearing a wave
EL.WAVE_SCORE = function (wave) { return wave * 100; };

// ============================================================================
// STRUCTURES (cost Elemental Matter)
// ============================================================================
// unlock = waves cleared. upgradeMatter[i] = EM to go from level i+1 to i+2.
EL.STRUCTURES = {
  // Core: levels[N-1] describes level N. towers = max Mage Towers; matterCap = EM storage cap.
  // 1->2 needs any element infused (EP, no EM); 2->3 costs levels[2].matter EM.
  core: {
    name: 'Elemental Core', category: 'structure', kind: 'core', texture: 'core', size: 4,
    hp: 2400, unlock: 0, desc: 'Lose it and the siege is lost',
    // Weak arcane bolt (v9). Range is from the Core centre (half-size 96 px) so it reaches any edge.
    // v16: 5 dmg / 800 ms = 6.25 dps; lead's simulation (3 runs per case) showed 10 let every wave be won with nothing built, 0 made the first waves unwinnable with the tower limit, 5 keeps waves easy with towers (<=19% core lost) while not building is punished.
    attack: { damage: 5, rate: 800, range: 170, projSpeed: 450 },
    levels: [
      // v9: Core 1 allows ONE tower (the first wave is 3 slimes); 3 and 6 fit the easy level-2 waves.
      { hp: 2400, towers: 1, matterCap: 300 },
      // v10: level 2 = pick the Core's type, paid in Matter only (80 EM ~ 13 s of trickle; was too high).
      { hp: 3200, towers: 2, matterCap: 400, matter: 80 },
      { hp: 4000, towers: 3, matterCap: 600, matter: 180 }, // tower limit lowered 6 -> 3 on request
      // v34: level 4 = a third element (Matter only). +800 HP like each step before; 320 EM ~ 80 s of Core trickle, a bit
      // under double the 180 of level 3 because it also unlocks the 4th tower, Crafter and Conduit/Lodge upgrades.
      { hp: 4800, towers: 4, matterCap: 800, matter: 320 },
      // v56: level 5 (needs a type in EL.CORE_TYPES_L5). towers 5 is the user's number; hp, cap and price are placeholders.
      { hp: 5600, towers: 5, matterCap: 1000, matter: 500 }
    ]
  },
  mage: {
    name: 'Mage Tower', category: 'structure', kind: 'tower', texture: 'tower_mage',
    // v28: towers have ONE level (strength comes from elements). Empty upgradeMatter -> upgradeInfo returns {matter: undefined}
    // -> canUpgrade() is false. (maxLevel() still reads EL.MAX_LEVEL, so base-builder also refuses in code.)
    matter: 50, hp: 200, unlock: 0, upgradeMatter: [],
    // v46: an un-infused tower fires a weak bolt (3 dmg/s), far below any infused form.
    attack: { damage: 3, rate: 1000, range: 140, projSpeed: 450 },
    desc: 'Fires a weak bolt until infused with an element'
  },
  // Cistern (v10): 2x2 building, so sturdier and bigger store (+150/level) for 60 EM. Opening 120 EM =
  // tower 50 + Cistern 60 (+10 spare). limit per Core level: see below (there were too many before).
  cistern: {
    name: 'Elemental Cistern', category: 'structure', kind: 'cistern', texture: 'cistern', size: 2,
    // v29: limit [1,2,2] (was [1,2,3]); maxLevelByCore [1,1,2]: Core 3 unlocks only the level 2 Cistern. v34: Core 4 same. v41: Core 4 holds 3 Cisterns (limit [1,2,2,3]; levels stay [1,1,2,2]). v56: level 3 at Core 5 (user).
    matter: 60, hp: 300, store: 150, unlock: 0, upgradeMatter: [50, 80], limit: [1, 2, 2, 3, 3], maxLevelByCore: [1, 1, 2, 2, 3],
    desc: '+150 Matter storage per level. Gust Wisps steal from it'
  },
  // Conduit (v10): no income. A one-time lump of Power on build and on each upgrade: grant[L-1] for level L
  // (25 + 20 + 30 = 75 total, about one wave bonus per level). Limit-gated only, open from the start.
  conduit: {
    name: 'Elemental Conduit', category: 'structure', kind: 'conduit', texture: 'conduit',
    matter: 60, hp: 200, unlock: 0, upgradeMatter: [50, 80], limit: [0, 2, 5, 6, 8], maxLevelByCore: [1, 1, 1, 2, 3],   // v34: 6th Conduit and level 2 from Core 4 (user: no upgrades below). v13: from Core level 2; Core level 3 raised 3 -> 4 -> 5 (v31) on request
    grant: [30, 25, 35],   // v14: was [25, 20, 30]; Conduit is now the only EP source after START_POWER (90 total)
    desc: '+30 Power when built, +25 on level 2 (Core 4), +35 on level 3 (Core 5)'   // v56: level 3 (+35) at Core 5 (user)
  },
  // Elemental Generator (v14): 1x1; limit by Core level below (buildable from level 1). Trickle of Matter in the BUILD phase only since v28 (matterRate[L-1] EM/s).
  // Build-phase Core trickle is 4-4.5/s, so even 2.5/s (level 2, the v29 cap; level 3's 3.5 is locked) is a supplement; level 1 pays back its 70 EM in ~47 s of build time.
  generator: {
    name: 'Elemental Generator', category: 'structure', kind: 'generator', texture: 'generator', size: 1,
    // v29: limit [1,2,3] (was [1,2,4]); maxLevelByCore [1,1,2]: Core 3 unlocks level 2 only (level 3 stays locked for now).
    matter: 70, hp: 220, unlock: 0, upgradeMatter: [55, 90], limit: [1, 2, 3, 4, 6], maxLevelByCore: [1, 1, 2, 3, 3],   // v34: 4th Generator and level 3 at Core 4; v56: 6 at Core 5, level 3 (user)
    matterRate: [1.5, 2.5, 3.5],
    desc: 'Produces a trickle of Elemental Matter'
  }
};
// Summoner's Lodge (v11): 2x2, available from Core level 2 (limit 0 at level 1). Army/energy numbers: EL.SUMMON.
EL.STRUCTURES.lodge = {
  name: "Summoner's Lodge", category: 'structure', kind: 'lodge', texture: 'lodge', size: 2,
  matter: 90, hp: 350, unlock: 0, upgradeMatter: [70, 110], limit: [0, 1, 2, 2, 3],   // v22: second Lodge at Core level 3; v56: third at Core 5
  maxLevelByCore: [1, 1, 1, 2, 2],   // v34: Lodge level 2 from Core 4 (uses EL.SUMMON level 2 energies)
  desc: 'Summons your army: defends automatically, raids other bases [L]'
};
// v56 Elemental Portal: 3x3, Core 5 only. v63: leads to the secondary base (EL.PORTAL_BASE). Cost and HP are placeholders.
EL.STRUCTURES.portal = {
  name: 'Elemental Portal', category: 'structure', kind: 'portal', texture: 'portal', size: 3,
  matter: 300, hp: 800, unlock: 0, upgradeMatter: [], limit: [0, 0, 0, 0, 1], maxLevelByCore: [1, 1, 1, 1, 1],
  desc: 'A gateway to your secondary base [E]'
};
// v63 secondary base. Portal Core: its Core, also the Portal back. One level for now (user). Numbers = the normal Core at level 1.
EL.STRUCTURES.portalcore = {
  name: 'Portal Core', category: 'structure', kind: 'core', texture: 'portalcore', size: 4, hp: 2400, unlock: 0, portalOnly: true,
  desc: 'The heart of this base and the way back to your main base [E]',
  levels: [{ hp: 2400, towers: 2, matterCap: 300 }]
};
// v65 Crafter: 2x2, main base, from Core 4, for Core types in EL.CRAFTS. Price and HP are first guesses.
EL.STRUCTURES.crafter = {
  name: 'Crafter', category: 'structure', kind: 'crafter', texture: 'crafter', size: 2,
  matter: 120, hp: 350, unlock: 0, upgradeMatter: [200], limit: [0, 0, 0, 1, 1], maxLevelByCore: [1, 1, 1, 1, 2],   // v70: level 2 adds a third element
  desc: 'Fuses elements into a resource that helps all your bases [C]'
};
// v63: what every secondary base has in common, by Portal Core level (index 0 = level 1; the only level for now). limits: max count of each structure;
// what is not listed cannot be built there. Structures stay at maxLevel.
EL.PORTAL_BASE = {
  name: 'Secondary Base', core: 'portalcore', startMatter: 120, startPower: 100, matterRate: [4.5],
  elementMatter: 80,   // v73: Matter (of this base) to give the Portal Core its base element; same as a normal Core's level 2
  structures: ['mage', 'cistern', 'conduit', 'generator', 'lodge'],
  elements: ['water', 'air', 'earth', 'fire', 'aether'],
  levels: [{ maxLevel: 1, limits: { mage: 2, cistern: 2, conduit: 3, generator: 2, lodge: 1 } }]
};
// v64: the Portal of each level 5 Core type: names, pictures and extra elements (besides PORTAL_BASE.elements).
EL.PORTAL_KINDS = {
  farm: {
    name: 'Farm Portal', baseName: 'Farm Portal Base', coreName: 'Farm Portal Core', texture: 'portal_farm', coreTexture: 'portalcore_farm',
    elements: ['wheat']
  },
  stone: {   // v82: the Stone tile
    name: 'Stone Portal', baseName: 'Stone Portal Base', coreName: 'Stone Portal Core', texture: 'portal_stone', coreTexture: 'portalcore_stone',
    elements: ['stone']
  },
  sulfurlake: {   // v83: the Fumarole Lake tile
    name: 'Fumarole Portal', baseName: 'Fumarole Portal Base', coreName: 'Fumarole Portal Core', texture: 'portal_sulfurlake', coreTexture: 'portalcore_sulfurlake',
    elements: ['sulfurlake']
  },
  willowisp: {   // v87: the Will-o'-the-wisp tile
    name: 'Wisp Portal', baseName: 'Wisp Portal Base', coreName: 'Wisp Portal Core', texture: 'portal_willowisp', coreTexture: 'portalcore_willowisp',
    elements: ['willowisp']
  },
  electricity: {   // v90: the Electricity tile (Live Wire)
    name: 'Electric Portal', baseName: 'Electric Portal Base', coreName: 'Electric Portal Core', texture: 'portal_electricity', coreTexture: 'portalcore_electricity',
    elements: ['electricity']
  },
  helium: {   // v95: the Helium tile (Helium Mine)
    name: 'Helium Portal', baseName: 'Helium Portal Base', coreName: 'Helium Portal Core', texture: 'portal_helium', coreTexture: 'portalcore_helium',
    elements: ['helium']
  },
  mantlerock: {   // v105: the Mantle Rock tile
    name: 'Mantle Portal', baseName: 'Mantle Portal Base', coreName: 'Mantle Portal Core', texture: 'portal_mantlerock', coreTexture: 'portalcore_mantlerock',
    elements: ['mantlerock']
  }
};
// v70: `plus` = what a level 2 Crafter makes when a third element (`with`) joins that result; others make nothing.
// v65: what the Crafter makes, by level 4 Core type: `base` + one base element (docs/DESIGN.md v65). All effect numbers are first guesses. malt: time/after in ms, poison = share of max HP per second.
EL.CRAFTS = {
  wheat: { base: 'wheat', results: [
    { with: 'water', id: 'flour', name: 'Flour', icon: 'craft_flour', effect: { allyRegen: 0.02 },
      desc: 'Your minions regain 2% of their health every second',
      plus: [ { with: 'fire', id: 'bread', name: 'Bread', icon: 'craft_bread', effect: { allyRegen: 0.04 },
        desc: 'Your minions regain 4% of their health every second' } ] },
    { with: 'air', id: 'straw', name: 'Straw', icon: 'craft_straw', effect: { buildingHpMult: 1.2 },
      desc: 'Your buildings have 20% more health',
      plus: [ { with: 'earth', id: 'strawbale', name: 'Straw-bale', icon: 'craft_strawbale', effect: { buildingHpMult: 1.2, buildingRegen: 0.01 },
        desc: 'Your buildings have 20% more health and regain 1% of it every second, even during waves' } ] },
    { with: 'earth', id: 'adobe', name: 'Adobe', icon: 'craft_adobe', effect: { blockHpMult: 1.6 },
      desc: 'Your barrier blocks have 60% more health',
      plus: [ { with: 'earth', id: 'homestead', name: 'Homestead', icon: 'craft_homestead', effect: { homestead: { energy: 1.2, hp: 1.3 }, blockHpMult: 1.6 },
        desc: 'Your Lodges become Homesteads: 20% more energy, 30% more health, and walkers can\'t cross them. Your barrier blocks keep their 60% more health' } ] },
    { with: 'fire', id: 'malt', name: 'Malt', icon: 'craft_malt', effect: { malt: { time: 10000, speed: 1.5, damage: 1.5, after: 5000, poison: 0.025 } },
      desc: 'For 10 s from your first summon in a wave or raid, your minions are 50% faster and deal 50% more damage. Then they are blind and poisoned for 5 s',
      plus: [ { with: 'water', id: 'ale', name: 'Ale', icon: 'craft_ale', effect: { malt: { time: 12000, speed: 1.6, damage: 1.75, after: 5000, poison: 0.025 } },
        desc: 'For 12 s from your first summon in a wave or raid, your minions are 60% faster and deal 75% more damage. Then they are blind and poisoned for 5 s' } ] },
    { with: 'aether', id: 'manna', name: 'Manna', icon: 'craft_manna', effect: { energyMult: 1.25 },
      desc: 'Your Summoners have 25% more energy in waves and raids',
      plus: [ { with: 'fire', id: 'mannabread', name: 'Manna Bread', icon: 'craft_mannabread', effect: { energyMult: 1.4 },
        desc: 'Your Summoners have 40% more energy in waves and raids' } ] }
  ] },
  // v66. slag: radius in px (48 = 1 cell) around a destroyed block, burn damage per second, burn time in ms. v78: ash = the same for structures too, plus push in px.
  gravel: { base: 'gravel', results: [
    { with: 'water', id: 'plaster', name: 'Plaster', icon: 'craft_plaster', effect: { buildingHpMult: 1.2 },
      desc: 'Your structures have 20% more health',
      plus: [ { with: 'earth', id: 'concrete', name: 'Concrete', icon: 'craft_concrete', effect: { buildingHpMult: 1.35 },
        desc: 'Your structures have 35% more health' } ] },
    { with: 'air', id: 'pumice', name: 'Pumice', icon: 'craft_pumice', effect: { allySpeedMult: 1.3, allyHpMult: 0.85 },
      desc: 'Your minions are 30% faster but have 15% less health',
      plus: [ { with: 'water', id: 'lightconcrete', name: 'Light Concrete', icon: 'craft_lightconcrete', effect: { allySpeedMult: 1.3, allyHpMult: 0.85, allySteady: 1 },
        desc: 'Your minions are 30% faster and can\'t be slowed or blinded, but have 15% less health' } ] },
    { with: 'earth', id: 'slate', name: 'Slate', icon: 'craft_slate', effect: { coreHpMult: 1.4 },
      desc: 'Your Core has 40% more health',
      plus: [ { with: 'earth', id: 'bedrock', name: 'Bedrock', icon: 'craft_bedrock', effect: { coreHpMult: 1.7 },
        desc: 'Your Core has 70% more health' } ] },
    { with: 'fire', id: 'slag', name: 'Slag', icon: 'craft_slag', effect: { slag: { radius: 96, dps: 10, time: 4000 } },
      desc: 'When one of your barrier blocks is destroyed, enemies within 2 cells burn for 4 s (10 damage per second)',
      plus: [ { with: 'air', id: 'burningash', name: 'Burning Ash', icon: 'craft_burningash', effect: { ash: { radius: 96, dps: 10, time: 4000, push: 110 } },
        desc: 'When one of your structures or barrier blocks is destroyed, enemies within 2 cells are pushed away and burn for 4 s (10 damage per second)' } ] },
    { with: 'aether', id: 'runestone', name: 'Runestone', icon: 'craft_runestone', effect: { allyHpMult: 1.2 },
      desc: 'Your minions have 20% more health',
      plus: [ { with: 'earth', id: 'earthrunestone', name: 'Earth Runestone', icon: 'craft_earthrunestone', effect: { allyHpMult: 1.35 },
        desc: 'Your minions have 35% more health' } ] }
  ] },
  // v94 `only` (on a `plus` entry): the level 5 Core type that can make it; missing = every level 5 Core of this line.
  // v67. scald: burn damage per second, burn time in ms. lastStand: ms a saved minion cannot be hurt.
  hotspring: { base: 'hotspring', results: [
    { with: 'water', id: 'thermalbath', name: 'Thermal Bath', icon: 'craft_thermalbath', effect: { allyRegen: 0.02 },
      desc: 'Your minions regain 2% of their health every second',
      plus: [ { with: 'earth', only: 'sulfurlake', id: 'mudbath', name: 'Mud Bath', icon: 'craft_mudbath', effect: { allyRegen: 0.03, allyProof: 1 },
        desc: 'Your minions regain 3% of their health every second, and burning and poison do not hurt them' },
      { with: 'aether', only: 'willowisp', id: 'lazaruspit', name: 'Lazarus Pit', icon: 'craft_lazaruspit', effect: { lazarus: { time: 3000, damage: 2, speed: 1.5 } },
        desc: 'A deadly hit does not stop your minions: for 3 s nothing can hurt or target them, and they are 50% faster and deal double damage. Then they die. Thermal Bath\'s healing is lost' } ] },
    { with: 'air', id: 'sauna', name: 'Sauna', icon: 'craft_sauna', effect: { allySpeedMult: 1.2 },
      desc: 'Your minions are 20% faster',
      plus: [ { with: 'water', id: 'banya', name: 'Banya', icon: 'craft_banya', effect: { allySpeedMult: 1.2, allyRateMult: 1.2 },
        desc: 'Your minions move and attack 20% faster' } ] },
    { with: 'earth', id: 'travertine', name: 'Travertine', icon: 'craft_travertine', effect: { buildingRegen: 0.01 },
      desc: 'Your structures (not the Core) regain 1% of their health every second, even during waves',
      plus: [ { with: 'fire', id: 'marble', name: 'Marble', icon: 'craft_marble', effect: { buildingRegen: 0.02, coreRegen: 0.005 },
        desc: 'Your structures regain 2% of their health every second, and your Core 0.5%, even during waves' } ] },
    { with: 'fire', id: 'boilingwater', name: 'Boiling Water', icon: 'craft_boilingwater', effect: { scald: { dps: 6, time: 3000 } },
      desc: 'Enemies that hit your structures burn for 3 s (6 damage per second)',
      plus: [ { with: 'earth', id: 'vitriol', name: 'Vitriol', icon: 'craft_vitriol', effect: { scald: { dps: 6, time: 3000 }, vitriol: { poison: 4, time: 4000, miss: 0.25 } },
        desc: 'Enemies that hit your structures burn for 3 s (6 damage per second) and are poisoned for 4 s (4 damage per second, and they miss 25% of attacks)' } ] },
    { with: 'aether', id: 'elixir', name: 'Elixir', icon: 'craft_elixir', effect: { lastStand: 2000 },
      desc: 'Each of your minions survives its first deadly hit with 1 health, then nothing can hurt it for 2 s',
      plus: [ { with: 'fire', id: 'phoenixelixir', name: 'Phoenix Elixir', icon: 'craft_phoenixelixir', effect: { lastStand: 2000, lastStandHp: 0.3 },
        desc: 'Each of your minions survives its first deadly hit with 30% of its health, then nothing can hurt it for 2 s' } ] }
  ] },
  // v68. shieldShare: share of max HP. v88 shieldRegen: after `delay` ms without a hit the shield regains `rate` of max HP per second. glare: chance per hit, blind time in ms.
  shimmerpool: { base: 'shimmerpool', results: [
    { with: 'water', id: 'moonwater', name: 'Moonwater', icon: 'craft_moonwater', effect: { conduitPowerMult: 1.2 },
      desc: 'Your Conduits give 20% more Power',
      plus: [ { with: 'aether', id: 'spiritwater', name: 'Spirit Water', icon: 'craft_spiritwater', effect: { conduitPowerMult: 1.2, energyMult: 1.2 },
        desc: 'Your Conduits give 20% more Power, and your Summoners have 20% more energy in waves and raids' } ] },
    { with: 'air', id: 'haze', name: 'Haze', icon: 'craft_haze', effect: { structureMiss: 0.15 },
      desc: 'Enemy minions miss 15% of their attacks on your structures',
      plus: [ { with: 'air', id: 'etherealstructures', name: 'Ethereal Structures', icon: 'craft_etherealstructures', effect: { structureMiss: 0.25 },
        desc: 'Enemy minions miss 25% of their attacks on your structures' } ] },
    { with: 'earth', id: 'opal', name: 'Opal', icon: 'craft_opal', effect: { shieldShare: 0.15 },
      desc: 'Your structures start each wave with a shield worth 15% of their health',
      plus: [ { with: 'water', id: 'nacre', name: 'Nacre', icon: 'craft_nacre', effect: { shieldShare: 0.15, shieldRegen: { delay: 5000, rate: 0.015 } },
        desc: 'Your structures start each wave with a shield worth 15% of their health; when not hit for 5 s, it slowly grows back' } ] },
    { with: 'fire', id: 'glare', name: 'Glare', icon: 'craft_glare', effect: { glare: { chance: 0.05, time: 500 } },
      desc: 'Enemy minions that hit your structures have a 5% chance to be blinded for 0.5 s',
      plus: [ { with: 'earth', id: 'shiver', name: 'Shiver', icon: 'craft_shiver', effect: { glare: { chance: 0.05, time: 500 }, shiver: { chance: 0.05, time: 500 } },
        desc: 'Enemy minions that hit your structures have a 5% chance to be blinded for 0.5 s, and a 5% chance to be stunned for 0.5 s' } ] },
    { with: 'aether', id: 'phantomplasma', name: 'Phantom Plasma', icon: 'craft_phantomplasma', effect: { allyDodge: 0.15 },
      desc: 'Your minions dodge 15% more hits',
      plus: [ { with: 'air', id: 'phantomphlegm', name: 'Phantom Phlegm', icon: 'craft_phantomphlegm', effect: { allyDodge: 0.15, allyHpMult: 1.15 },
        desc: 'Your minions dodge 15% more hits and have 15% more health' } ] }
  ] },
  // v69. skyCistern: share of the normal storage a floating Cistern keeps. v90 windTurbines: Conduits look and are called Wind Turbines; towerRateMult: towers attack that much faster.
  gas: { base: 'gas', results: [
    { with: 'water', id: 'aerosol', name: 'Aerosol', icon: 'craft_aerosol', effect: { skyCistern: 0.6 },
      desc: 'Your Cisterns become Sky Cisterns: they store 40% less, but only flying enemies can attack them',
      plus: [ { with: 'fire', id: 'propellant', name: 'Propellant', icon: 'craft_propellant', effect: { skyCistern: 0.8 },
        desc: 'Your Cisterns become Sky Cisterns that store only 20% less instead of 40%, and only flying enemies can attack them' } ] },
    { with: 'air', id: 'winddraft', name: 'Wind Draft', icon: 'craft_winddraft', effect: { allySpeedMult: 1.2 },
      desc: 'Your minions are 20% faster',
      plus: [ { with: 'earth', only: 'electricity', id: 'turbines', name: 'Turbines', icon: 'craft_turbines', effect: { conduitPowerMult: 1.4, windTurbines: 1 },
        desc: 'Your Conduits become Wind Turbines, which give 40% more Power. Your minions lose the speed of Wind Draft' },
      { with: 'air', id: 'tailwind', name: 'Tailwind', icon: 'craft_tailwind', effect: { allySpeedMult: 1.35 },
        desc: 'Your minions are 35% faster' } ] },
    { with: 'earth', id: 'firedamp', name: 'Firedamp', icon: 'craft_firedamp', effect: { deathPush: 1 },
      desc: 'When one of your structures is destroyed, it blasts enemy minions within 2 cells away',
      plus: [ { with: 'water', id: 'fireextinguisher', name: 'Fire Extinguisher', icon: 'craft_fireextinguisher', effect: { deathPush: 1, buildingRegen: 0.01 },
        desc: 'When one of your structures is destroyed, it blasts enemy minions within 2 cells away. Your structures (not the Core) regain 1% of their health every second, even during waves' } ] },
    { with: 'fire', id: 'blowtorch', name: 'Blowtorch', icon: 'craft_blowtorch', effect: { towerDamageMult: 1.1 },
      desc: 'Your towers deal 10% more damage',
      plus: [ { with: 'earth', only: 'electricity', id: 'overcharge', name: 'Overcharge', icon: 'craft_overcharge', effect: { towerDamageMult: 1.1, towerRateMult: 1.15 },
        desc: 'Your towers deal 10% more damage and attack 15% faster' },
      { with: 'aether', only: 'willowisp', id: 'etherealflame', name: 'Ethereal Flame', icon: 'craft_etherealflame', effect: { towerDamageMult: 1.1, towerSlow: { amount: 0.25, time: 2000 } },
        desc: 'Your towers deal 10% more damage, and enemies they hit are 25% slower for 2 s' },
      { with: 'air', only: 'helium', id: 'plasma', name: 'Plasma Torch', icon: 'craft_plasma', effect: { towerDamageMult: 1.25 },   // v97
        desc: 'Your towers deal 25% more damage' } ] },
    { with: 'aether', id: 'nebula', name: 'Stardust', icon: 'craft_nebula', effect: { towerRangeMult: 1.1 },
      desc: 'Your towers have 10% more range',
      plus: [ { with: 'earth', id: 'starcore', name: 'Star Core', icon: 'craft_starcore', effect: { towerRangeMult: 1.2 },
        desc: 'Your towers have 20% more range' } ] }
  ] },
  // v103. thermalGenerators: Generators look and are called Thermal Generators; generatorMult: their Matter. allyAttackHeal: share of max HP per attack.
  // wildfire: every `every` ms a burning enemy may (chance, each) set enemies within `radius` px on fire, for the burn time it has left itself.
  // burnSlow: share of speed a burning enemy loses. burnTimeMult: burns on enemies last that much longer. burnDamageMult: and hurt that much more per second.
  blaze: { base: 'blaze', results: [
    { with: 'water', id: 'quench', name: 'Quench', icon: 'craft_quench', effect: { burnSlow: 0.2 },
      desc: 'Burning enemies are 20% slower' },
    { with: 'air', id: 'oven', name: 'Oven', icon: 'craft_oven', effect: { thermalGenerators: 1, generatorMult: 1.5 },
      desc: 'Your Generators become Thermal Generators, which produce 50% more Matter' },
    { with: 'earth', id: 'campfire', name: 'Campfire', icon: 'craft_campfire', effect: { allyAttackHeal: 0.04 },
      desc: 'Your minions regain 4% of their health every time they attack' },
    { with: 'fire', id: 'wildfire', name: 'Wildfire', icon: 'craft_wildfire', effect: { wildfire: { radius: 72, every: 500, chance: 0.3 } },
      desc: 'Fire spreads: enemies within 1.5 cells of a burning enemy may start burning too' },
    { with: 'aether', id: 'eternalflame', name: 'Eternal Flame', icon: 'craft_eternalflame', effect: { burnTimeMult: 1.5, burnDamageMult: 1.5 },
      desc: 'Enemies you set on fire burn 50% longer and take 50% more damage from it' }
  ] }
};
EL.STRUCTURE_ORDER = ['mage', 'cistern', 'conduit', 'generator', 'lodge', 'crafter', 'portal'];

// ---- Summoner (v11) ---------------------------------------------------------
// Costs follow minion strength (hp x damage, speed). Attack energy is ~5x defence energy so raids are worth it.
// Lodge L1 defence 20 = two slimes; attack 100 = ten slimes' worth.
EL.SUMMON = {
  armySlots: 6,
  // v28: armies are filtered to minions whose element is in the Core's lineage (Water L2 -> slime only; Sand L3 -> sand, imp, golem);
  // if this default is empty after filtering, the Summoner falls back to the cheapest usable minion x3.
  defaultArmy: ['slime', 'slime', 'imp'],
  cost: { slime: 10, wisp: 14, imp: 15, golem: 10, shade: 25 },   // LEGACY fallback: per-minion summonCost in EL.MINIONS is authoritative; there is no boss any more
  attackEnergy: [100, 150, 240],     // raid pool by Lodge level
  defenceEnergy: [20, 30, 40],       // per defence wave by Lodge level
  // v17: max Summoner energy from tiles (Grass +1, Wheat +3 per tile), added at home and in raids.
  // 30 is about one defence wave's worth at Lodge 2, and under a third of a Lodge-1 raid pool: a bonus, not a rival.
  // v37: cap raised 30 -> 90 (user request) so Wheat/Farm tiles keep paying off past ~10 Wheat tiles.
  tileEnergyCap: 90,
  energyBoostCap: 45,   // v70: max extra energy from Latifunds, on top of tileEnergyCap
  // v21: max living Spiritual Gateways per base (each has its own pool of tile.summon energy per home wave).
  // 2 x 15 = 30 energy/wave = a Lodge-2 pool for ~112 list EP (~67 paid after TILE_COST_MULT 0.6); still capped by
  // count, so the cheaper price does not change it: a third would out-pace the Lodge (40 at L3) on Power alone.
  gatewayMax: 2,
  // v25: max living Illusion-style tiles (summonOnly set) per base, counted apart from gatewayMax.
  // 2 x 16 = 32 energy/wave = 4 Shade Illusions (160 HP, 24 dps total): a cheap screen, well under one real Shade squad.
  illusionMax: 2,
  onlyMax: { underworld: 2 },   // v87: the same limit for one tile type; types not listed use illusionMax. Counted per type
  // v22: a raid uses the best Lodge's attackEnergy + this share x each other Lodge's attackEnergy (+ tile energy; v56: up to 3 Lodges).
  // 0.5: two L3 Lodges = 240 + 120 = 360, not 480. Raid base HP is fixed (raidHpMult/raidCoreHpMult, base 3 beatable
  // with 180), so the second Lodge (90 EM + upgrades) is a margin/speed bonus, not a requirement.
  secondLodgeRaidShare: 1,   // v46: was 0.5. A second Lodge adds its full raid energy (as the tooltip says); two L1 Lodges = 200
  firstDelay: 2500,                  // v46: ms from wave start to each Lodge's first defence summon (was 600)
  interval: 1200,                    // ms between defence summons
  deployInner: 3,                    // raid deploy zone: cells beyond the base bounds expanded by this...
  deployOuter: 7,                    // ...and within the bounds expanded by this
  deployInterval: 250,               // min ms between raid deploys
  allyHpMult: 1,
  allyDamageMult: 1,
  // Enemy HP multipliers in raids (playtest: 100 energy dealt ~800 dmg, a full 2400 HP Core was unbeatable).
  // Core 0.3 -> 720 / 960 / 1200 HP at Core lv1/2/3, vs ~800 / ~1100 / ~1440 dealt by 100/140/180 energy.
  raidCoreHpMult: 0.3,
  raidHpMult: 0.8,
  // v49: Matter a raid-base Cistern (by its level) / Core (no Cistern left) holds for the player's thieves (steal > 0).
  // 0 once the base was won, so replays cannot farm it. Loot is on top of the base's reward.matter.
  raidCisternStock: [80, 160],
  raidCoreStock: 60,
  // v60: most Matter all imported bases together can give in one game (they can be edited freely, so they must not be a farm).
  importedLootMax: 540
};

// v50: Stars. A raid earns a star when at least this share of the enemy's counted base (not barriers/terrain) is destroyed.
EL.STARS = { raidDestroyPct: 0.75 };
// v55: time limits in ms of game time (0 = no limit). The raid clock starts at the first summon; warn = when the countdown turns red.
// Chosen from simulation: dragging waves have 1-3 stragglers left by 180 s; 140 simulated raids all ended within 145 s.
EL.TIME_LIMITS = { wave: 180000, raid: 180000, warn: 30000 };

// ---- Raid bases (v11) -------------------------------------------------------
// v2 layouts: dc/dr are offsets from the Core's top-left cell (converted from the old 20x13 grid, Core at c 8, r 4).
// The Core is 4x4 (dc 0..3, dr 0..3, implicit). Pieces overlap neither the Core nor each other.
// Beatable with the Lodge level that unlocks them: L1 100 energy, L2 140, L3 180; Core 4: two L1 Lodges = 200 (300 with Lodge L2).
EL.RAID_BASES = [
  // v38: three EASY bases (see DESIGN.md "Raid base difficulty scale"), locked by home Core level (core) and won bases (needs).
  // Sprout Hamlet: a lone un-infused tower and two tiles; enemy Core level 1 (1 tower, base elements only). Easy (lead sim 2026-12-17, every Core type, 70% random): un-infused watchtower; theme comes from tiles and the Core's element.
  { id: 'r2a', name: 'Sprout Hamlet', core: 2, needs: [], reward: { matter: 135 },   // v50: x1.5 (paid in thirds per star; 2 stars = the old full reward)
    layout: { v: 2, name: 'Sprout Hamlet',
      core: { level: 1, element: null },
      structures: [ { t: 'mage', dc: -3, dr: 1, lv: 1, el: null } ],
      tiles: [ { el: 'water', dc: -2, dr: -1 }, { el: 'earth', dc: 5, dr: 4 } ] } },
  // Cinder Farmstead: fire theme; enemy Core level 2 (fire). v46, two Lodges = 200 energy: Easy (lead sim 2026-12-19, 70% random): a Fire tower; 47/50 wins at 70%, 18/25 at 50%.
  { id: 'r3a', name: 'Cinder Farmstead', core: 3, needs: ['r2a'], reward: { matter: 210 },   // v50: x1.5
    layout: { v: 2, name: 'Cinder Farmstead',
      core: { level: 2, element: 'fire', line: ['fire'] },
      structures: [
        { t: 'mage', dc: -3, dr: 0, lv: 1, el: 'fire' },
        { t: 'conduit', dc: -3, dr: 2, lv: 1 },
        { t: 'cistern', dc: 5, dr: 4, lv: 1 },
        { t: 'generator', dc: -2, dr: 4, lv: 1 } ],
      tiles: [ { el: 'fire', dc: -1, dr: 5 }, { el: 'fire', dc: 5, dr: -1 }, { el: 'earth', dc: 6, dr: 2 } ] } },
  // Brook Watch: water theme; enemy Core level 2 (water). v46, two Lodges = 200 energy: Easy (lead sim 2026-12-19, 70% random): a Water tower and an un-infused one; 59/60 wins at 70%, 21/25 at 50%.
  { id: 'r3b', name: 'Brook Watch', core: 3, needs: ['r2a'], reward: { matter: 225 },   // v50: x1.5
    layout: { v: 2, name: 'Brook Watch',
      core: { level: 2, element: 'water', line: ['water'] },
      structures: [
        { t: 'mage', dc: -3, dr: 0, lv: 1, el: 'water' },
        { t: 'mage', dc: 5, dr: 0, lv: 1, el: null },
        { t: 'conduit', dc: -3, dr: 2, lv: 1 },
        { t: 'cistern', dc: 5, dr: 4, lv: 1 },
        { t: 'generator', dc: -2, dr: 4, lv: 1 } ],
      tiles: [ { el: 'water', dc: -1, dr: 5 }, { el: 'water', dc: 5, dr: -1 }, { el: 'air', dc: 6, dr: 2 } ] } },
  // v53: four level 4 bases (DESIGN.md "v53"). Raid energy at Core 4 = two L1 Lodges = 200 (300 with Lodge L2).
  // Quarry Hold: gravel theme; MODERATE (lead sim 2026-12-21): random 15/15 full at 200, 6/15 at 140.
  { id: 'r4a', name: 'Quarry Hold', core: 4, needs: ['r3a'], reward: { matter: 300 },
    layout: { v: 2, name: 'Quarry Hold',
      core: { level: 4, element: 'gravel', line: ['fire', 'sand', 'gravel'] },
      structures: [
        { t: 'mage', dc: -3, dr: -1, lv: 1, el: 'gravel' },
        { t: 'mage', dc: 6, dr: 1, lv: 1, el: null },
        { t: 'mage', dc: 1, dr: -3, lv: 1, el: null },
        { t: 'mage', dc: 2, dr: 6, lv: 1, el: null },
        { t: 'cistern', dc: -4, dr: 3, lv: 1 },
        { t: 'generator', dc: 5, dr: -2, lv: 1 },
        { t: 'conduit', dc: 5, dr: 4, lv: 1 } ],
      tiles: [ { el: 'gravel', dc: -1, dr: 1 }, { el: 'gravel', dc: 4, dr: 1 }, { el: 'gravel', dc: 1, dr: 4 }, { el: 'gravel', dc: 2, dr: -1 } ] } },
  // Geyser Baths: hot spring theme; MODERATE (lead sim 2026-12-21): random 12/15 full at 200, 6/15 at 140.
  { id: 'r4b', name: 'Geyser Baths', core: 4, needs: ['r3b'], reward: { matter: 330 },
    layout: { v: 2, name: 'Geyser Baths',
      core: { level: 4, element: 'hotspring', line: ['water', 'spring', 'hotspring'] },
      structures: [
        { t: 'mage', dc: -3, dr: 0, lv: 1, el: 'steam' },
        { t: 'mage', dc: 6, dr: 2, lv: 1, el: null },
        { t: 'mage', dc: 1, dr: -3, lv: 1, el: null },
        { t: 'mage', dc: 2, dr: 6, lv: 1, el: null },
        { t: 'cistern', dc: 5, dr: -3, lv: 1 },
        { t: 'conduit', dc: -3, dr: 3, lv: 1 },
        { t: 'generator', dc: -2, dr: -2, lv: 1 } ],
      tiles: [ { el: 'geyser', dc: -1, dr: 4 }, { el: 'water', dc: 3, dr: -2 }, { el: 'water', dc: 4, dr: 4 }, { el: 'water', dc: -2, dr: -1 } ] } },
  // Mirage Citadel: shimmerpool theme; HARD (lead sim 2026-12-21): random 0/25 full; planned full for all 5 Cores (single-type army from the left).
  { id: 'r4c', name: 'Mirage Citadel', core: 4, needs: ['r4a'], reward: { matter: 420 },
    layout: { v: 2, name: 'Mirage Citadel',
      core: { level: 4, element: 'shimmerpool', line: ['air', 'mirage', 'shimmerpool'] },
      structures: [
        { t: 'mage', dc: -3, dr: 1, lv: 1, el: 'hypnosis' },
        { t: 'mage', dc: 6, dr: 1, lv: 1, el: 'willowisp' },
        { t: 'mage', dc: 1, dr: -3, lv: 1, el: 'willowisp' },
        { t: 'mage', dc: 2, dr: 6, lv: 1, el: 'vertigo' },
        { t: 'cistern', dc: -5, dr: -3, lv: 2 },
        { t: 'cistern', dc: 7, dr: 5, lv: 2 },
        { t: 'crafter', dc: 5, dr: -4, lv: 1 },
        { t: 'conduit', dc: -3, dr: 4, lv: 1 },
        { t: 'generator', dc: -2, dr: -2, lv: 1 } ],
      tiles: [ { el: 'mirror', dc: -2, dr: 3 }, { el: 'mirror', dc: 5, dr: 3 }, { el: 'fatamorgana', dc: 4, dr: -2 },
        { el: 'shimmerpool', dc: -1, dr: -1 }, { el: 'shimmerpool', dc: 4, dr: 4 }, { el: 'illusion', dc: 0, dr: -2 }, { el: 'vertigo', dc: 3, dr: 5 } ] } },
  // Gas Refinery: gas theme; HARD (lead sim 2026-12-21): random 1/15 full; planned full for Wheat, Gravel, Hot Spring, Gas (Shimmerpool reaches 86%).
  { id: 'r4d', name: 'Gas Refinery', core: 4, needs: ['r4b'], reward: { matter: 450 },
    layout: { v: 2, name: 'Gas Refinery',
      core: { level: 4, element: 'gas', line: ['fire', 'steam', 'gas'] },
      structures: [
        { t: 'mage', dc: -6, dr: 1, lv: 1, el: 'fireball' },
        { t: 'mage', dc: 6, dr: 3, lv: 1, el: null },
        { t: 'mage', dc: 2, dr: -3, lv: 1, el: null },
        { t: 'mage', dc: 1, dr: 6, lv: 1, el: null },
        { t: 'cistern', dc: -4, dr: 3, lv: 1 },
        { t: 'generator', dc: -2, dr: -2, lv: 1 } ],
      tiles: [ { el: 'hydrogen', dc: 4, dr: 2 }, { el: 'helium', dc: 0, dr: -2 } ] } }
];

// Mage Tower forms, one per infused element (old per-element tower stats).
// rate = ms between shots. splash = radius in px. minRange = blind spot.
EL.MAGE_FORMS = {
  water:  { name: 'Water Mage Tower',  element: 'water',  texture: 'tower_water',  hp: 240, range: 150, rate: 950,  damage: 11, splash: 46, slow: 0.45, slowTime: 1600, hitsAir: true,  projSpeed: 420, desc: 'Splash that slows foes' },
  air:    { name: 'Air Mage Tower',    element: 'air',    texture: 'tower_air',    hp: 190, range: 200, rate: 380,  damage: 6,  airBonus: 2,                              hitsAir: true,  projSpeed: 650, desc: 'Rapid fire, x2 vs flyers' },
  earth:  { name: 'Earth Mage Tower',  element: 'earth',  texture: 'tower_earth',  hp: 340, range: 200, minRange: 55, rate: 1900, damage: 30, splash: 62, lob: true,   hitsAir: false, projSpeed: 260, desc: 'Big splash, ground only' },
  fire:   { name: 'Fire Mage Tower',   element: 'fire',   texture: 'tower_fire',   hp: 250, range: 145, rate: 720,  damage: 12, burn: 7, burnTime: 3000,                hitsAir: true,  projSpeed: 480, desc: 'Sets foes ablaze' },
  aether: { name: 'Aether Mage Tower', element: 'aether', texture: 'tower_aether', hp: 280, range: 175, rate: 1150, damage: 20, chain: 3, chainRange: 120,               hitsAir: true,  projSpeed: 500, desc: 'Arcs through 3 foes' }
};

// Dev Mode tech tree limits for compound elements (editor clamps to these).
// Defaults are a middle-of-the-road form; ranges span the base MAGE_FORMS above.
EL.TECH_LIMITS = {
  power:      { min: 10,  max: 200,  step: 5,   default: 60 },    // EP cost to infuse
  unlock:     { min: 0,   max: 20,   step: 1,   default: 0 },     // waves cleared
  damage:     { min: 1,   max: 200,  step: 1,   default: 12 },   // v90: was 100 (Lightning hits for 130)
  range:      { min: 80,  max: 300,  step: 5,   default: 160 },
  rate:       { min: 200, max: 5000, step: 50,  default: 800 },   // ms between shots; v90: max was 3000
  projSpeed:  { min: 150, max: 800,  step: 10,  default: 450 },
  airBonus:   { min: 1,   max: 4,    step: 0.25, default: 1 },
  splash:     { min: 0,   max: 100,  step: 2,   default: 0 },
  slow:       { min: 0,   max: 0.9,  step: 0.05, default: 0 },
  slowTime:   { min: 200, max: 4000, step: 100, default: 1500 },
  burn:       { min: 0,   max: 20,   step: 1,   default: 0 },     // dps
  burnTime:   { min: 500, max: 6000, step: 250, default: 2500 },
  bleed:      { min: 0,   max: 20,   step: 1,   default: 0 },     // v22: dps per stack
  bleedTime:  { min: 0,   max: 8000, step: 250, default: 0 },     // ms, refreshed by each hit
  bleedStacks:{ min: 1,   max: 10,   step: 1,   default: 1 },
  aura:       { min: 0,   max: 20,   step: 1,   default: 0 },     // v23.1: dps to every minion in range (tower fires no projectiles)
  auraBlind:  { min: 0,   max: 6000, step: 250, default: 0 },     // v23.1: ms of blindness the aura applies
  beam:       { min: 0,   max: 200,  step: 1,   default: 0 },     // v31: dps of a laser beam on one locked minion (tower fires no projectiles)
  chain:      { min: 0,   max: 6,    step: 1,   default: 0 },
  chainRange: { min: 40,  max: 220,  step: 5,   default: 110 },
  minRange:   { min: 0,   max: 120,  step: 5,   default: 0 },
  hp:         { min: 80,  max: 600,  step: 10,  default: 250 },
  push:       { min: 0,   max: 120,  step: 5,   default: 0 },     // px shoved per tower hit (base towers: 0); 120 px = 2.5 tiles
  confuse:     { min: 0, max: 1,    step: 0.05, default: 0 },     // v26: chance per landed hit to turn a walker around
  confuseTime: { min: 0, max: 4000, step: 250,  default: 0 },     // v26: ms the confusion lasts
  // v40: filter = extra damage a hit minion takes from everything (0.25 = +25%) for filterTime ms
  filter:      { min: 0, max: 1,    step: 0.05, default: 0 },
  filterTime:  { min: 0, max: 8000, step: 250,  default: 0 },
  // v43: poison (Sulfur): dps, duration, chance the poisoned minion's attacks miss
  poison:      { min: 0, max: 20,    step: 0.5,  default: 0 },
  poisonTime:  { min: 0, max: 10000, step: 250,  default: 0 },
  poisonMiss:  { min: 0, max: 0.9,   step: 0.05, default: 0 },
  hypno:       { min: 0, max: 8000,  step: 250,  default: 0 },     // v49: ms a hit minion attacks other enemy minions (Hypnosis)
  // v87: Ghost Field tower (as the tile's; it sends ghosts instead of shooting) and Phantom Fire (extra share of damage to minions made with Aether)
  ghostEvery:  { min: 0, max: 10000, step: 250,  default: 0 },
  ghostRange:  { min: 0, max: 400,   step: 5,    default: 0 },
  ghostBlind:  { min: 0, max: 6000,  step: 250,  default: 0 },
  aetherBonus: { min: 0, max: 2,     step: 0.05, default: 0 },
  stun:        { min: 0, max: 4000,  step: 250,  default: 0 },     // v90: ms a hit stuns (Thunder)
  stunChance:  { min: 0, max: 1,     step: 0.05, default: 0 },     // v96: chance that a hit stuns (0 = always) (Liquid Helium)
  devour:      { min: 0, max: 200,   step: 5,    default: 0 }      // v71: HP per second eaten from one grabbed minion (tower fires no projectiles); rate = pause after a kill
};

// Push (knockback), v6. Base elements keep push 0; only compound elements set it.
// Direction modes for a push: away from / toward the source, a random direction, or back along the path.
// v21: 'flow' = along the river's flow; only meaningful for River tiles (uses the tile instance's flowDir).
// v48: 'flow' is constant, every frame; its push value is a speed in px per second (follows bends via flowOut).
EL.PUSH_DIRS = ['away', 'toward', 'random', 'back', 'flow'];
// v86: which tiles start each river's flow ('default' = every other flowing tile). Any flowing river also feeds the next one.
EL.FLOW_SOURCES = {
  default: ['spring'],
  boilingriver: ['hotspring'],
  anoxicriver: ['caldera', 'primordiallake']
};
EL.PUSH = {
  time: 220,       // ms a shove takes to play out
  bossMult: 0.3,   // bosses are shoved only 30% as far
  tilePulse: 900   // ms between tile pushes on a minion standing on a pushing tile
};
// v23: inert = tower never targets or fires (Unfinished Sand Tower)
// v47: cloud = tower fires nothing; it applies its poison/filter/auraBlind to every minion in range each frame (Gas)
// v90: nova = each attack hits every minion in range at once (Thunder); strike = the shot lands at once, as a bolt from the sky (Lightning)
EL.TECH_BOOL = ['hitsAir', 'lob', 'inert', 'cloud', 'nova', 'strike'];
EL.TECH_BOOL_DEFAULTS = { hitsAir: true, lob: false, inert: false, cloud: false, nova: false, strike: false };

// ============================================================================
// MINIONS
// ============================================================================
// target: 'any' (nearest structure), 'barrier' (v89: barrier blocks), 'resource' (cisterns, generators, conduits), 
//         'summoner' (v84: enemy minions and Summoner's Lodges), 'defense' (towers), 'core'
// v89: a minion's type follows from its target. EL.minionRole(def) gives the entry.
EL.MINION_ROLES = {
  any:      { name: 'Grunt',       color: '#d5d9e6', goes: 'whatever is closest' },
  barrier:  { name: 'Sieger',      color: '#f0a860', goes: 'barriers' },
  resource: { name: 'Robber',      color: '#5fe6c4', goes: 'resource buildings' },
  summoner: { name: 'Fighter',     color: '#ff8f8f', goes: 'minions and Lodges' },
  defense:  { name: 'Tank',        color: '#ffd75e', goes: 'towers' },
  core:     { name: 'Core Hunter', color: '#cda6ff', goes: 'the Core' }
};
EL.minionRole = def => EL.MINION_ROLES[def && (def.target === 'minion' ? 'summoner' : def.target)] || EL.MINION_ROLES.any;   // v99: 'minion' = old data, all Fighters hunt Lodges too
// reward = 0 for all (v14: kills give no Power; field kept for compatibility). steal = Matter taken from a Cistern per theft (then flees); only the Wisp steals (v15.1).
EL.MINIONS = {
  slime:  { name: 'Tide Slime',    category: 'minion', element: 'water',  hp: 60,  speed: 42, damage: 10, rate: 800,  reward: 0,  score: 10, target: 'any',      size: 14, summonCost: 10 },
  wisp:   { name: 'Gust Wisp',     category: 'minion', element: 'air',    hp: 30,  speed: 90, damage: 2,  rate: 600,  reward: 0,  score: 12, target: 'resource', size: 14, flying: true, steal: 40, summonCost: 14 },   // v15.1: the thief (fast, fragile, flies); 2 dmg so it only matters when it steals
  imp:    { name: 'Cinder Imp',    category: 'minion', element: 'fire',   hp: 52,  speed: 66, damage: 14, rate: 700,  reward: 0,  score: 15, target: 'any',      size: 14, steal: 0, summonCost: 15 },
  golem:  { name: 'Earth Golem',   category: 'minion', element: 'earth',  hp: 75,  speed: 36, damage: 12, rate: 900,  reward: 0,  score: 12, target: 'barrier',  size: 15, summonCost: 10, barrierHeal: 0.08 },   // v77: close to a Tide Slime, a little slower and tougher; the tank is now the Stone Golem (custom-elements.js)
  // v15.1: the boss Wraith is gone; Aether Shade is a normal summonable (sturdier than an imp, cheaper and weaker than a golem; heads for the Core)
  shade:  { name: 'Aether Shade',  category: 'minion', element: 'aether', hp: 120, speed: 40, damage: 16, rate: 1000, reward: 0,  score: 30, target: 'core',     size: 16, summonCost: 25 }
};

// ---- Wave list (v9) ---------------------------------------------------------------
// core = minimum Core level; needs = wave ids that must be cleared first. Reward only on first clear.
// hpScale multiplies minion hp. Wave 1 (3 slimes x 48 hp) is beatable by one infused tower.
EL.WAVE_LIST = [
  { id: 'w1', name: 'First Stirrings', core: 1, needs: [],
    minions: [['slime', 3]], interval: 1500, hpScale: 0.8,
    reward: { matter: 60, score: 50 } },   // v14: Matter, first clear only (60 EM ~ most of Core 2's 80)
  { id: 'w2a', name: 'Tide and Gale', core: 2, needs: ['w1'],
    minions: [['slime', 4], ['wisp', 3]], interval: 1300, hpScale: 0.9,
    reward: { matter: 90, score: 120 } },
  { id: 'w2b', name: 'Ember Quarry', core: 2, needs: ['w1'],
    minions: [['imp', 3], ['golem', 3], ['slime', 2]], interval: 1400, hpScale: 0.9,
    reward: { matter: 110, score: 150 } },
  // v31: Core 3 waves. Two easy (a fresh Core 3 base clears them), two moderate (need a sensible setup).
  // Compound raiders (steam/sand/grass/spring/mirage) come from custom-elements.js.
  { id: 'w3a', name: 'Meadow Swarm', core: 3, needs: ['w2a'],
    minions: [['slime', 4], ['grass', 8], ['wisp', 2]], interval: 1100, hpScale: 0.9,
    reward: { matter: 130, score: 200 } },   // EASY: mostly 30-hp hoppers, few real threats
  { id: 'w3b', name: 'Steam Vents', core: 3, needs: ['w2b'],
    minions: [['imp', 3], ['steam', 3], ['sand', 1]], interval: 1400, hpScale: 0.95,
    reward: { matter: 150, score: 240 } },   // EASY: small, spaced out, one Sand Golem that breaks into three
  { id: 'w3c', name: 'Dune March', core: 3, needs: ['w3a', 'w3b'],
    minions: [['sand', 3], ['steam', 4], ['imp', 3], ['grass', 6]], interval: 1100, hpScale: 1.1,
    reward: { matter: 190, score: 320 } },   // MODERATE: Sand Golems that break into small ones, plus flying Phantoms; needs air-capable towers
  { id: 'w3d', name: 'Mirage Tide', core: 3, needs: ['w3a', 'w3b'],
    minions: [['spring', 1], ['mirage', 2], ['golem', 2], ['sand', 2], ['grass', 6]], interval: 1100, hpScale: 1.0,   // eased twice after play-tests: was 2 spring, 3 mirage, 2 golem, hpScale 1.2 (bare base lost)
    reward: { matter: 220, score: 380 } },   // MODERATE: evasive Djinn and tanky Naiads head for the Core
  // v54: raiders are now the level 4 Core minions (Field Mice, Pebble Swarm, Steam Naiad, Fire Ghost, Hot Air Balloon). Wave counts are single minions, not groups. No Grasshoppers: a lone one drags the wave out.
  { id: 'w4a', name: 'Creeping Rubble', core: 4, needs: ['w3c'],
    minions: [['pebbles', 12], ['mice', 12], ['stonegolem', 2], ['sand', 3]], interval: 900, hpScale: 1.5,
    reward: { matter: 300, score: 520 } },    // MODERATE (win = Core survives; "small" = 4 sensible towers + 2 L1 Lodges, no tiles; "full" = sensible towers, L2 Lodges and tiles; "random full" = random towers/tiles/placement): small 38/40, full 39/40, random full 27/40; bare Core and Lodges without towers 0/10
  { id: 'w4b', name: 'Ghostlight Drift', core: 4, needs: ['w3d'],
    minions: [['fireghost', 4], ['balloon', 3], ['mirage', 3], ['steam', 3], ['steamnaiad', 3]], interval: 1000, hpScale: 1.2,
    reward: { matter: 340, score: 580 } },    // MODERATE: small 37/40, full 39/40, random full 27/40; bare / no towers 0/10
  { id: 'w4c', name: 'Boiling Siege', core: 4, needs: ['w4a', 'w4b'],
    minions: [['balloon', 3], ['pebbles', 12], ['steamnaiad', 4], ['fireghost', 4], ['stonegolem', 2]], interval: 800, hpScale: 1.15,
    reward: { matter: 420, score: 760 } },    // HARD: full 39/40, random full 24/40, small 34/40, small without Lodges 24/40
  { id: 'w4d', name: 'Grand Convergence', core: 4, needs: ['w4a', 'w4b'],
    minions: [['balloon', 3], ['steamnaiad', 3], ['pebbles', 8], ['mice', 9], ['fireghost', 4], ['stonegolem', 1], ['shade', 3], ['mirage', 2]], interval: 700, hpScale: 1.02,
    reward: { matter: 480, score: 900 } }    // HARD: full 38/40, random full 27/40, small 33/40, small without Lodges 29/40
];

// ---- Waves (LEGACY: replaced by EL.WAVE_LIST in v9; kept so nothing that reads it breaks) ----
EL.WAVES = {
  baseCount: 4,           // minions in wave n = baseCount + n * perWave
  perWave: 2,
  hpGrowth: 0.16,         // +16% minion hp per wave
  intervalStart: 1000,    // ms between spawns on wave 1
  intervalStep: 45,
  intervalMin: 260,
  unlock: { slime: 1, wisp: 2, imp: 3, golem: 4 },
  bossEvery: 5            // LEGACY and unused: there is no boss since v15.1
};

// v77: a minion with `split` (Sand Golem) leaves that many smaller ones of its own kind when it dies.
// size/speed = factors on the parent's; spread = px around the spot. Health and damage shares are the minion's own fields.
EL.SPLIT = { size: 0.6, speed: 1.35, spread: 16 };
// v77: ms between a Meteorite trap going off and the impact (the landing spot is marked meanwhile).
EL.METEOR = { delay: 500 };

// ---- Tech Tree minion editor limits (v15) -----------------------------------
// Bounds for editing minion stats; span the built-in minions with headroom.
EL.TECH_MINION_LIMITS = {
  hp:         { min: 10,  max: 1500, step: 10,  default: 60 },
  speed:      { min: 10,  max: 120,  step: 2,   default: 40 },
  damage:     { min: 1,   max: 80,   step: 1,   default: 10 },
  rate:       { min: 200, max: 3000, step: 50,  default: 800 },   // ms between attacks
  size:       { min: 8,   max: 30,   step: 1,   default: 14 },
  score:      { min: 0,   max: 500,  step: 5,   default: 10 },
  steal:      { min: 0,   max: 60,   step: 1,   default: 0 },
  evade:      { min: 0,   max: 0.6,  step: 0.05, default: 0 },   // v24: chance a projectile/chain jump aimed at it misses (cap 0.6 = 2.5x effective hp vs single target)
  summonCost: { min: 1,   max: 80,   step: 1,   default: 10 },
  dodge:      { min: 0,   max: 0.9,  step: 0.05, default: 0 },   // v43: chance to dodge a tower hit or minion attack (Steam Naiad)
  group:      { min: 1,   max: 5,    step: 1,   default: 1 },      // v39: minions created per summon, for one summonCost
  // v49 trail burn (Fire Ghost): burns minions/structures it passes over
  trailBurn:     { min: 0, max: 20,   step: 0.5, default: 0 },     // burn dps applied
  trailBurnTime: { min: 0, max: 6000, step: 250, default: 0 },     // ms the burn lasts
  trailRadius:   { min: 0, max: 80,   step: 2,   default: 0 },     // px around the minion
  guard:         { min: 0, max: 1,    step: 0.05, default: 0 },    // v62: share of nearby friendly minions' damage it takes instead
  guardRadius:   { min: 0, max: 240,  step: 8,   default: 0 },     // px
  trailDps:      { min: 0, max: 40,   step: 1,   default: 0 },     // direct dps to things under the trail
  // v77: small ones left behind when it dies (Sand Golem); health and damage as a share of the parent's
  split:         { min: 0, max: 6,    step: 1,   default: 0 },
  splitHp:       { min: 0.05, max: 1, step: 0.05, default: 0.3 },
  splitDamage:   { min: 0.05, max: 1, step: 0.05, default: 0.3 },
  // v84: its hits poison enemy minions (Fumarole Naiad): HP/s, ms, chance that the poisoned one misses
  poison:        { min: 0, max: 30,   step: 0.5, default: 0 },
  poisonTime:    { min: 0, max: 10000, step: 250, default: 0 },
  poisonMiss:    { min: 0, max: 0.9,  step: 0.05, default: 0 },
  arcRange:      { min: 0, max: 200,  step: 5,   default: 0 },     // v90: px its hit jumps to a second foe; each then takes half the damage (Spark)
  barrierHeal:   { min: 0, max: 1,    step: 0.01, default: 0 },    // v91: share of its max HP it regains with every hit on a barrier (Earth Golem)
  shootRange:    { min: 0, max: 300,  step: 5,   default: 0 }      // v87: px a home ally shoots from (Skeleton); 0 = fights hand to hand
};
