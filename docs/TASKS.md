# Task board

Each task belongs to one lane, and each lane owns its own files (see `CLAUDE.md`), so agents
in different lanes can work at the same time without touching each other's code.
Pick a task in your lane, mark it `[~]` while working, `[x]` when done with a short note.

Status: `[ ]` open · `[~]` in progress · `[x]` done

## Balance — balance-designer (`src/config.js`)
- [ ] B1 Play-test waves 1–10 (`node tools/serve.mjs`) and tune enemy HP growth so wave 10 is hard but fair.
- [ ] B2 Add a second boss for every 10th wave (config entry only; ask enemy-engineer to spawn it).
- [ ] B3 Make walls cheaper per upgrade level and stronger against Earth golems.

## Art — art-director (`src/textures.js`)
- [ ] A1 Give each tower a distinct look at level 2 and 3 (`tower_water_2`, ... ) and tell combat-engineer the keys.
- [ ] A2 Add decorative tiles (flowers, rocks) for the battlefield edges.
- [ ] A3 Redraw the Rock Golem bigger and chunkier.

## Base — base-builder (`src/buildings.js`, `src/save.js`)
- [ ] D1 Remember the last base layout in the save and offer "Rebuild last base" on start.
- [ ] D2 Add a 2x2 "Elemental Shrine" building that boosts nearby towers by 15%.
- [ ] D3 Allow moving a building for free during the build phase.

## Combat — combat-engineer (`src/towers.js`, `src/combat.js`)
- [ ] C1 Tower targeting modes (closest to Core / strongest / first) switchable per tower.
- [ ] C2 Elemental combos: a burning enemy hit by Water makes a steam cloud that blinds nearby foes.
- [ ] C3 Use the level-2/3 textures from A1 when a tower upgrades.

## Enemies — enemy-engineer (`src/enemies.js`, `src/waves.js`)
- [ ] E1 Healer enemy (Aether) that restores nearby allies.
- [ ] E2 Smarter pathing: walk around walls when a gap is close instead of always breaking them.
- [ ] E3 Show the next wave's composition during the build phase (data only; ui-engineer draws it).

## UI — ui-engineer (`src/hud.js`, `src/scenes/MenuScenes.js`)
- [ ] U1 Next-wave preview panel using E3's data.
- [ ] U2 Sound effects made in code with the Web Audio API (no sound files), with an M key / button to mute.
- [ ] U3 A "How to play" page on the title screen (H key or tap a button).

## QA — qa-tester (`tools/`, read-only elsewhere)
- [ ] Q1 Add a headless simulation script that runs 10 waves with a fixed base and reports when the Core falls.
- [ ] Q2 After each merged task: run check, build, play one wave, report bugs below.

## Done
- [x] F1 Mage Tower start + wave unlocks, 4x4 Core (2026-12-11) — balance-designer: config (mage def, `unlock` schedule, 8-slot build order, hall size 4 / 2400 hp); art-director: `tower_mage`, `proj_arcane`, `lock`, 192px `hall`; base-builder: `isUnlocked` + locked check in `place()`; enemy-engineer: `state.cleared`, unlock banner, edge-reach for big buildings, spawn guard; ui-engineer: 8-slot bar with locks, title updates; lead: GameScene keys 1-8, centred Core, state.cleared, play-test.

- [x] F2 Elements / Structures / Minions redesign (2026-12-11), contract in docs/DESIGN.md — lead: renamed modules (structures.js, minions.js, EL.Structures, EL.Minions, state.power, core), DESIGN.md, GameScene picks/infusion/call-wave, sim play-test; balance-designer: config split into ELEMENTS/STRUCTURES/MAGE_FORMS/MINIONS, two currencies, Core levels and tower limits 4/6/9, Matter 6/s; art-director: elemental Mage Tower sprites, el_* icons, icon_power/icon_matter; base-builder: EL.Structures (tower limit, Matter trickle/cap, upgrades) and new EL.Elements (infusion); combat-engineer: only infused towers fire, stats from form; enemy-engineer: minions naming/targeting, player-called waves, unlock banner; ui-engineer: two-currency top bar, Structures/Elements bar, info panel, title text.

- [x] F3 Element tiles: Water pools, Earth blocks, Fire patches placed on the map (2026-12-12), contract in docs/DESIGN.md "Element tiles (v3)" — lead: contract, GameScene clicks/preview/select/remove, rule tests; balance-designer: tile numbers (12/8/18 EP); art-director: tile_water/tile_earth/tile_fire; base-builder: canPlaceTile/placeTile/terrainAt/removeTile, terrain blocks structures; enemy-engineer: slow/burn/resist effects, Air passes Earth blocks; ui-engineer: dual costs, panel texts, title line.
- [x] F4 Stone Wall removed, main menu, Dev Mode tech tree (2026-12-12), contract in docs/DESIGN.md "v4" — lead: contract, stubs/wiring, M key, combine range preview, tests; balance-designer: wall removal, TECH_LIMITS, compound-aware matchup; art-director: wall texture removed, EL.makeElementTextures; base-builder: EL.Tech (recipes, validation, storage, export/import), Steam/Magma/Storm built-ins, combining in infuse; combat-engineer: generic tower payload (any stat mix); ui-engineer: main menu, Menu button, combine info, DevScene editor.
- [x] F5 Elements as towers and/or map tiles (2026-12-12), contract docs/DESIGN.md "v5" — lead: contract, GameScene tile combining + cursor, tests; balance-designer: generic tile schema for base tiles, TECH_TILE_LIMITS; art-director: tile_<id> for any element; base-builder: optional tower/tile, canCombineTile/combineTile, Steam Cloud/Lava Pool; enemy-engineer: minions read only the generic schema; ui-engineer: Dev Mode switches + tile section, HUD combine/tile texts.
- [x] F6 Editable base elements + push (2026-12-12), contract docs/DESIGN.md "v6" — lead: contract, browser tests; balance-designer: TECH_LIMITS.push, TECH_TILE_LIMITS.push, PUSH_DIRS, PUSH {time 220, bossMult 0.3, tilePulse 900}; base-builder: base overrides (saveBase/resetBase/isBaseModified/baseDefault, key elemental-keep-basestats-v1, BASE_ELEMENT_OVERRIDES export), push fields; combat-engineer: push in payload + Combat.apply; enemy-engineer: Minions.push knockback, tile push pulse; ui-engineer: Dev Mode base editing, push controls, reset button, HUD push text (fixed multiplier `other` loss found in test).

- [x] F7 Air tile + seven compounds (2026-12-12), contract docs/DESIGN.md "v7" — lead: contract, tests; balance-designer: Gust Field (10 EP, push 15 random); art-director: tile_air; base-builder: Mud, Flame, Dust, Sunbeam, Sand (replaces Magma), Grass (placeholder), Stream; ui-engineer: title text, tech tree labels beside nodes when crowded.
- [x] F8 Splash, map-only compounds, blindness, save fix (2026-12-12), contract docs/DESIGN.md "v8" — lead: contract, tests; balance-designer: TECH_TILE_LIMITS.blind, EL.BLIND; art-director: fx_blind; base-builder: Splash replaces Storm, Stream/Dust/Sand tile-only, Dust blinds, Dev Mode storage keeps only edited entries (old full copies dropped), EL.Save.sanitizeGame (unused until games are saved); enemy-engineer: blindness wandering; ui-engineer: Dev Mode blind fields, HUD blind text.
- [x] F9 Wave list gated by Core level, Cisterns, Conduits (2026-12-12), contract docs/DESIGN.md "v9" — lead: contract, GameScene state + N key, play-tests (found the Core dying to 1 slime out of the single tower's reach → Core bolt + regen); balance-designer: WAVE_LIST (3 waves), Core towers 1/3/6, cistern/conduit (replaces Power Well), imp steal 15, core.attack, CORE_REGEN, opening economy; art-director: cistern, conduit, fx_carry; base-builder: Cistern Matter cap, Conduit income, Core regen; enemy-engineer: Waves API (unlock, select, replay without reward), stealing and fleeing carriers; combat-engineer: Core bolt; ui-engineer: wave picker, top bar, 3+5 bar, title hints.
- [x] F10 Matter-only structures, Core types, limits by Core level (2026-12-12), contract docs/DESIGN.md "v10" — lead: contract, tests; balance-designer: Core L2 80 / L3 180 EM, aether unlock 0, conduit grant [25,20,30] + limit [1,2,3], cistern 2x2 + limit [1,2,3], STRUCTURE_REGEN; base-builder: Core type via element pick paid in Matter, EL.Elements.allowed + EL.Tech.ancestry, Structures.limit/count, conduit grant/clawback on sell, regen for all structures; art-director: 2x2 cistern; ui-engineer: Core/limit/conduit/compound-gate texts.
- [x] F11 Mirage (Air + Aether), map-only: Mirage Field tile blinds walkers 4 s, 12 EP (2026-12-12) — base-builder: custom-elements.js entry; lead: browser test.
- [x] F12 No element locked by waves; only the Core level/type gates elements (2026-12-12) — base-builder: isUnlocked ignores unlock, compounds unlock 0; ui-engineer: no wave locks on element slots, Dev Mode unlock field removed; lead: tests.
- [x] F13 Water Spring replaces Stream; Summoner's Lodge with auto-defence allies and raids; Core Lv2 = 2 towers (2026-12-13), contract DESIGN.md "v11" — balance-designer: lodge, EL.SUMMON, EL.RAID_BASES, raid HP mults, tuning; base-builder: spring + discount aura (EL.Elements.cost), lodge structure, raid-mode skips, src/basecode.js; enemy-engineer: src/summoner.js, allies, spawnAt, raid rules; art-director: lodge, spring, fx_ally/fx_summon, deploy_zone, icon_summoner; ui-engineer: LodgeScene, EL.RaidHud, lodge/discount HUD, Dev Mode discount fields; lead: contract, RaidScene, GameScene wiring, browser tests.
- [x] F14 Big map 200x200 with zoom/pan (2026-12-13), contract DESIGN.md "v12" — balance-designer: COLS/ROWS 200, GRID 0, EL.VIEW, EL.SPAWN, deploy ring, raid bases v2; base-builder: baseBounds, state.tiles, base codes EK2 (EK1 still imports); enemy-engineer: spawn ring around the base, thieves escape past it, raid deploy zone; art-director: ground texture, zoom icons; ui-engineer: zoom buttons, HUD on its own camera, help text; lead: src/scenes/view.js (cameras, wheel/pinch/keys zoom, drag pan, tap on pointer-up), scene wiring, tests.
- [x] F15 v13 (2026-12-13), contract DESIGN.md "v13" — lead: fixed drawCursor crash (element over a ground tile, Core Lv 2+), recipe book wiring, tests; balance-designer: Aether 90→45, compounds 35–50 EP, Conduit limit [0,2,3], START_POWER 80, EL.PATHING; enemy-engineer: src/pathing.js A* (walls/structures cost their break time), path cache on layoutVersion; base-builder: layoutVersion; ui-engineer: RecipeScene, Recipes [B] button, combine preview text.
- [x] F16 Fix: built-ins (Sand) hidden forever by automatic 'deleted' markers in Dev Mode storage (2026-12-13) — base-builder: only Dev Mode deletes are stored (by:'user'), legacy markers ignored and cleaned; lead: reproduced + tested.
- [x] F17 Placement cursor outlines the whole footprint (2x2 Cistern/Lodge), red cells where blocked; Mage Tower slot shows "Limit" (2026-12-13) — lead: GameScene.drawCursor; ui-engineer: Hud.limitOf uses towerCount/towerLimit for towers.
- [x] F18 v14 (2026-12-13), contract DESIGN.md "v14" — balance-designer: no kill/wave/raid EP (waves+raids pay Matter), START_POWER 100, Conduit grants 30/25/35, Generator numbers; base-builder: full tile refund, combine = added element's price, Generator trickle; enemy-engineer: no kill EP, Matter wave rewards, allies ignore structures, imps target Generators; art-director: generator texture; ui-engineer: 10-slot bar with [0], reward/refund/Generator texts; lead: keys 0/Q, Matter-only raid rewards, tests.
- [x] F19 v15 (2026-12-13), contract DESIGN.md "v15" — base-builder: compound costs derived (sum of recipe; costBreakdown), element `minion` blocks + EL.MINIONS rebuilt from elements; ui-engineer: Dev Mode Minion section, read-only cost breakdown, Lodge lists all non-boss minions, recipe book; balance-designer: summonCost, TECH_MINION_LIMITS; art-director: makeMinionTexture; enemy-engineer: summonCost, robust Dev-made minions; lead: contract, tests.
- [x] F20 v15.1 (2026-12-13) — balance-designer: Aether Shade replaces the Wraith (normal, summonable, targets the Core), Imp no longer steals, Wisp is the thief (steal 40, damage 2); enemy-engineer: thieves steal from the Core when there is no Cistern and skip Generators/Conduits; art-director: enemy_shade, Wisp satchel; ui-engineer: Cistern text, Lodge buttons show names; lead: contract, tests.
- [x] F21 base element tower costs set by the user in Dev Mode made built-in (2026-12-13): Water 10, Air 11, Earth 12, Fire 11, Aether 22 — balance-designer. Aether tiles now count 22 (Spring 34, Mirage 32, Grass 30, Sunspot 40).
- [x] F22 Economy check (2026-12-13): Core bolt damage 10 → 5 — lead simulated w1/w2a/w2b at 0/3/5/7/10 (3 runs at 5 and 10): 10 = every wave winnable with nothing built; 0 = first waves lost at the tower limit; 5 = ≤19% core lost with allowed towers, not building punished. Element costs barely matter (tower limit binds). balance-designer: config.
- [x] Allies ignore structures now (v14), so they need no pathing.
- [ ] Level 3 Core waves (not designed yet) — balance-designer + enemy-engineer.
- [ ] Grass is a placeholder with no effect — give it a role later.

## Ideas noted during F2
- [ ] Elemental Power has no sink once towers are infused (it piles up by wave 8+). Partly addressed by F3 element tiles; watch in play-tests — balance-designer.
- [ ] A minion parked at a Core corner out of tower range stalls a wave. Idea: the Core gets a short-range pulse once infused — combat-engineer.

## Requests (cross-lane)
<!-- Format: - [ ] to <owner>: what you need, why — from <your role> -->

## Bugs
<!-- Format: - [ ] <file>: what happens, how to reproduce — found by <role> -->
