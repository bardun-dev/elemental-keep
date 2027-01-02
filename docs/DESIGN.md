# Elemental Keep — design contract (v2: Elements, Structures, Minions)

Every agent codes against this document. If something here is wrong or missing, write a
request in docs/TASKS.md instead of inventing a different interface.

## The three categories

| Category | What | Paid with | Code |
|---|---|---|---|
| **Elements** | Water, Air, Earth, Fire, Aether. Never placed on the grid: they are *infused* into a structure. | **Elemental Power** (EP) | `EL.ELEMENT_DEFS`, `EL.ELEMENT_ORDER`, `src/elements.js` → `EL.Elements` |
| **Structures** | Elemental Core, Mage Tower, Stone Wall, Power Well. Placed on the grid and upgraded. | **Elemental Matter** (EM) | `EL.STRUCTURES`, `EL.STRUCTURE_ORDER`, `src/structures.js` → `EL.Structures` |
| **Minions** | The raiders that attack each wave. | — (they drop EP when defeated) | `EL.MINIONS`, `src/minions.js` → `EL.Minions` |

Every def carries `category: 'element' | 'structure' | 'minion'`.

## Currencies
- **Elemental Power** `state.power` — spent only on elements. Earned from defeated minions
  (`reward`), the wave-clear bonus `EL.WAVE_BONUS(wave)`, and Power Wells during waves.
- **Elemental Matter** `state.matter` — spent only on placing/upgrading structures.
  Trickles at `EL.MATTER_RATE` per second **only during the build phase** (stops during a wave),
  up to a cap set by the Core level. Starts at `EL.START_MATTER`.

## Waves
There is no timer. A wave starts only when the player calls it: `EL.Waves.call(scene)`
(Space key or the "Call wave" button). Between waves is the build phase.

## Core (structure, kind `'core'`, 4x4, texture `'core'`)
`EL.STRUCTURES.core.levels` = array, entry `N-1` describes level N:
`{ hp, towers, matterCap, needs: 'element' }` or `{ hp, towers, matterCap, matter: <EM cost> }`.
- Level 1 → 2: **infuse any unlocked base element** (pay that element's EP). No EM.
- Level 2 → 3: pay EM (`levels[2].matter`). Max level = `levels.length` (3).
- `towers` = hard limit of Mage Towers on the field at that Core level.
- When infused the Core keeps `core.element` (shown in the UI; no other effect yet).

## Mage Tower (structure, kind `'tower'`, texture `'tower_mage'`)
- Placing one costs `EL.STRUCTURES.mage.matter` EM and needs a free tower slot
  (count of kind `'tower'` < current Core level `towers`).
- **Level 1 Mage Tower does nothing** (never targets or fires) until an element is infused.
- Infusing base element `el` (pay `EL.ELEMENT_DEFS[el].power` EP) transforms it into
  `EL.MAGE_FORMS[el]`: "Water Mage Tower", "Air Mage Tower", "Earth Mage Tower",
  "Fire Mage Tower" or "Aether Mage Tower". Its sprite becomes `form.texture`
  (`tower_water`, `tower_air`, `tower_earth`, `tower_fire`, `tower_aether`), hp/maxHp become `form.hp`.
  It stays level 1; an attuned tower cannot be re-infused.
- Attuned towers upgrade to level 2 and 3 with EM: `EL.STRUCTURES.mage.upgradeMatter[level-1]`.
  Unattuned towers cannot upgrade.
- `EL.MAGE_FORMS[el]` = combat stats: `{ name, element, texture, hp, range, rate, damage,
  hitsAir, projSpeed, splash?, slow?, slowTime?, burn?, burnTime?, lob?, minRange?, airBonus?, chain?, chainRange?, desc }`.

## Element tiles (v3): Water, Earth and Fire placed directly on the map
Elements can also be placed on an **empty grid tile**, paid with Elemental Power
(`EL.ELEMENT_DEFS[el].tile.power`, cheaper than infusing). Only elements whose def has a `tile` entry
(water, earth, fire) can be placed. Air and Aether cannot. Tiles are still category `'element'`.

| Tile | Kind | Effect (numbers in `EL.ELEMENT_DEFS[el].tile`) |
|---|---|---|
| Water pool | `'terrain'`, does not block | Ground minions on it are slowed (`slow`, e.g. 0.4). Earth minions resist: their slow is multiplied by `earthResist` (e.g. 0.25). Fire minions on it take `fireDps` damage per second. Flying minions are not affected. |
| Earth block | `'block'`, blocks like a wall | A wall block with minimal `hp` (e.g. 80). Ground minions must break it, except **Air minions, which pass through it** (and never target it). Water minions deal only `waterResist` (e.g. 0.5) of their damage to it. |
| Fire patch | `'terrain'`, does not block | Every minion over it, **flying ones included**, takes `dps` damage per second, multiplied by `mult[minion element]` (water 0.5, air 1.5, others 1). |

Code:
- `state.terrain[r][c]` holds water/fire tile objects `{ type, category:'element', kind:'terrain', c, r, x, y, size:1, sprite, spentPower }`.
  They are not in `state.structures` or `state.grid`.
- An Earth block is a structure-like object **in `state.structures` and `state.grid`**:
  `{ type:'earth', category:'element', kind:'block', def: EL.ELEMENT_DEFS.earth, c, r, size:1, x, y, hp, maxHp, level:1, element:'earth', form:null, spentMatter:0, spentPower, dead, flashT, sprite }`,
  so damage/destroy/blocking/health bars work as for walls. It cannot be upgraded or infused.
- A tile can only go on a cell with no structure and no terrain; structures cannot be placed on terrain cells.
- Selling (X) a tile removes it and refunds `EL.SELL_REFUND` of its Power.
- `EL.Elements` gains: `canPlaceTile(scene, el, c, r)` → true | string, `placeTile(scene, el, c, r)` → tile | string,
  `terrainAt(scene, c, r)` → terrain tile | null, `removeTile(scene, tile)` → true (refund).
- Minion effects live in `EL.Minions.update` (minions.js). Fire tile damage goes through `EL.Minions.damage(scene, e, amount, true)`,
  so kills still pay rewards.
- Textures: `tile_water`, `tile_fire` (48x48 ground patches, drawn under structures at depth -5), `tile_earth` (48x48 low block).
- Clicking with an element picked: on a Mage Tower or Core → infuse; on an empty tile → place a tile (water/earth/fire only).
  Clicking a terrain tile with nothing picked selects it (info + Sell).

## v4: Stone Wall removed, main menu, Dev Mode tech tree

### Stone Wall is gone
`EL.STRUCTURES.wall` and the `'wall'` texture are removed. `EL.STRUCTURE_ORDER = ['mage', 'well']`.
Keys: structures 1-2, elements 3-7 (computed from the order lists, never hard-coded).
Earth Blocks (element tiles) are now the only blocking pieces besides structures.

### Main menu
Scene `'Title'` is the main menu: buttons **Play** (key Enter or 1) → `'Game'` (the starting area),
**Dev Mode** (key D or 2) → `'Dev'`. Best score shown. In the game, a **Menu** button in the HUD
and the **M** key return to `'Title'` (abandoning the run, no save of the run). Never Escape.

### Compound elements (the tech tree)
A compound element is made from a **recipe of exactly two ingredients** (any base or compound element,
the same one twice allowed). In play: a Mage Tower already infused with element A, infused with
element B, becomes the compound C whose recipe is {A, B} (order doesn't matter) — if C is unlocked
and the player pays `ELEMENT_DEFS[C].power` EP. Its level is kept. Compounds are not in the bar:
they're only made by combining. A recipe pair maps to at most one compound.

Definition (data; what Dev Mode edits and exports):
```
{ id: 'steam',            // lowercase a-z0-9_, unique, not a base element
  name: 'Steam', color: '#d8e8f0', recipe: ['fire', 'water'],
  power: 60, unlock: 0, desc: 'Scalding splash that slows',
  strongVs: ['fire'], weakVs: ['earth'],          // element ids (base or custom)
  tower: { damage, range, rate, projSpeed, hitsAir, airBonus, splash, slow, slowTime,
           burn, burnTime, chain, chainRange, lob, minRange, hp } }   // same meaning as EL.MAGE_FORMS
```
- Built-in compounds ship in `src/custom-elements.js` as `EL.CUSTOM_ELEMENTS = [ ... ]`.
- Dev Mode edits are saved in the developer's browser (localStorage key `elemental-keep-techtree-v1`,
  an array of definitions that overrides/extends the built-ins by id; a stored `{ id, deleted: true }` hides a built-in).
  **Export** produces the full list as JS text `EL.CUSTOM_ELEMENTS = [...];` to paste into
  `src/custom-elements.js` so every player gets it. **Import** accepts the same JSON array.
- `EL.TECH_LIMITS` (config) gives `{ min, max, step, default }` for every numeric stat; the editor clamps to it.

### EL.Tech (src/techtree.js)
- `init()` — loads built-ins + localStorage, validates, then `registerAll()`.
- `registerAll(scene?)` — for every valid compound: `EL.ELEMENT_DEFS[id] = { name, category:'element', compound:true,
  recipe, power, unlock, desc, strongVs, weakVs }`, `EL.MAGE_FORMS[id] = { ...tower, name: name + ' Mage Tower',
  element: id, texture: 'tower_' + id, desc }`, `EL.ELEMENT_COLORS[id]` (number), `EL.ELEMENT_NAMES[id]`.
  Removes entries of compounds that no longer exist. If `scene` is given, calls
  `EL.makeElementTextures(scene, id, color)` for each (regenerating when the colour changed).
- `list()` → all definitions (base elements read-only + compounds), `get(id)`, `combine(a, b)` → compound id | null,
  `tier(id)` (base = 0, compound = 1 + max tier of ingredients), `validate(def)` → true | reason string
  (id format/unique, two existing ingredients, no cycle, pair not used by another compound, numbers within limits),
  `save(def)` → true | reason, `remove(id)` → true | reason (refuses if another compound uses it as an ingredient),
  `exportText()` → string, `importJSON(text)` → true | reason, `resetToBuiltIn()`.
- `EL.matchup(atk, def)` handles compounds: if `ELEMENT_DEFS[atk].strongVs` includes def → `EL.STRONG`,
  `weakVs` → `EL.WEAK`, else 1 (base rules unchanged).

### Textures for any element
`EL.makeElementTextures(scene, id, color)` (textures.js) creates or replaces `tower_<id>` (Mage Tower in that colour
with a generic compound motif), `proj_<id>` and `el_<id>` for any element id. Used at boot and live in Dev Mode.

### Dev scene (`'Dev'`, src/scenes/DevScene.js)
Left: the tech tree drawn in Phaser — columns by tier, one node per element (colour circle + name),
lines from ingredients to compounds. Click / arrow keys + Enter select a node. Right: an **HTML form overlay**
(plain DOM, removed on scene shutdown) to create/edit a compound: name, colour, two ingredient selects,
EP cost, unlock wave, description, strong vs / weak vs checkboxes, and every tower stat (number inputs with limits).
Buttons: New, Save, Delete, Export (shows the text in a textarea + Copy button), Import (paste box), Reset to
built-in, Play test (→ 'Game'), Back to menu. Base elements show read-only stats. While the form has focus,
game keys must not fire and Phaser must not swallow Space/arrows (`this.input.keyboard.clearCaptures()` and
`disableGlobalCapture()` on enter, `enableGlobalCapture()` on leave).

## v5: every element can be a tower, a map tile, or both

### One generic tile schema (base and compound elements)
`EL.ELEMENT_DEFS[el].tile` (absent = cannot be placed on the map). The same fields for every element;
the minion code reads ONLY these fields and never special-cases an element name:
```
tile: {
  name: 'Fire Patch', kind: 'terrain' | 'block', power: 18, desc: '...',
  // terrain and block
  dps: 10,                    // damage per second to minions on the tile (terrain) / touching it (block: 0 = none)
  dpsMult: { water: 0.5, air: 1.5, other: 1 },   // per minion element; 'other' = any element not listed (default 1)
  dpsFlyers: true,            // do flying minions take the dps?
  slow: 0,                    // 0..0.9 speed reduction for ground minions on the tile (terrain only)
  slowMult: { earth: 0.25, other: 1 },           // per minion element, multiplies slow
  slowFlyers: false,          // are flying minions slowed?
  // block only
  hp: 80,                     // block HP
  resist: { water: 0.5, other: 1 },              // damage a block takes from minions of that element
  passBy: ['air']             // minion elements that walk through the block and never attack it
}
```
Base tiles expressed in it: Water Pool = terrain, slow 0.4, slowMult {earth 0.25}, dps 8, dpsMult {fire 1, other 0}.
Earth Block = block, hp 80, resist {water 0.5}, passBy ['air'], dps 0. Fire Patch = terrain, dps 10,
dpsMult {water 0.5, air 1.5}, dpsFlyers true, slow 0. Air and Aether still have no tile.
Limits for every number: `EL.TECH_TILE_LIMITS` (config) `{ power, dps, slow, hp, mult }` each `{min,max,step,default}`
(`mult` is the range for every per-element multiplier, e.g. 0..3).

### Compound definitions
`tower` and `tile` are both optional, **at least one is required** (validate: 'Needs a tower or a tile').
- `tower: null` → it can't be infused: combining a tower into it is refused ('<Name> cannot go in a tower').
- `tile: null` → combining tiles into it is refused ('<Name> cannot be placed on the map').
- registerAll sets `ELEMENT_DEFS[id].tile` (normalized, defaults filled) and only creates `MAGE_FORMS[id]` when tower is set.

### Making compound tiles in play (same idea as towers)
Pick element B and click an existing tile of element A (a terrain tile or an element block) → it becomes the
compound tile C = combine(A, B), paying `ELEMENT_DEFS[C].tile.power`, if C has a tile and is unlocked.
The old tile is replaced in place (terrain ↔ block switches are allowed: remove the old one, put the new one;
`spentPower` accumulates). `EL.Elements.canCombineTile(scene, el, tile)` → true | reason, `combineTile(scene, el, tile)`
→ new tile | reason. Compounds are never placed on an empty cell directly (they aren't in the bar).
A compound block/terrain object looks like the base ones (`type: id`, `category:'element'`, kind from tile.kind).

### Textures
`EL.makeElementTextures(scene, id, color, tileKind)` also makes `tile_<id>`: a ground patch in that colour for
'terrain', a low block for 'block' (none if tileKind is falsy).

### Dev Mode editor
Two switches: **Usable in a Mage Tower** (shows the tower stats) and **Placeable on the map** (shows the tile
section: name, terrain/block, EP cost, description, dps, dps per minion element, flyers take dps, slow, slow per
minion element, flyers slowed, and for blocks hp, damage taken per minion element, which minion elements pass through).
Per-element multipliers are one small number input per base minion element (water, air, earth, fire, aether), default 1.

## v6: editable base elements, and push

### Base elements are editable in Dev Mode
The five base elements (water, air, earth, fire, aether) can be selected in the tech tree and their **stats** edited.
Locked for base elements (shown read-only): id, name, colour, recipe (none), strong/weak matchups (the cycle),
and whether they have a tower / a tile (water, earth, fire keep their tile; air and aether stay tower-only;
all five keep their tower). Editable: `power`, `unlock`, `desc`, every tower stat (numbers, `hitsAir`, `lob`,
push), and every tile stat (tile name, power, desc, dps, dpsMult, dpsFlyers, slow, slowMult, slowFlyers, hp,
resist, passBy, push) — but not `tile.kind`.

Storage: **overrides**, separate from compounds, so the compound format stays the same.
- localStorage key `elemental-keep-basestats-v1` = `{ water: {power, unlock, desc, tower:{...}, tile:{...}}, ... }`
  (only edited elements). In-memory fallback as for compounds.
- `EL.BASE_ELEMENT_OVERRIDES` (optional, in `custom-elements.js`) = built-in overrides shipped with the game;
  localStorage overrides go on top. Empty `{}` by default (no balance change).
- `EL.Tech` snapshots the untouched config values of every base element at `init()` (before any override) and
  applies overrides **in place**: `Object.assign` into `EL.MAGE_FORMS[id]` (keep its `name`, `element`,
  `texture`) and into `EL.ELEMENT_DEFS[id]` (power, unlock, desc, and `tile` replaced by the merged tile, keeping
  `kind`). In place matters: placed towers hold a reference to their `form`, so they pick up new stats.
- New API:
  - `Tech.saveBase(def)` → true | reason. `def` has the shape `Tech.get(id)` returns. Clamps with the same limits
    as compounds, then stores only what differs from the snapshot.
  - `Tech.resetBase(id)` → true. Restores the snapshot for that element.
  - `Tech.isBaseModified(id)` → bool. `Tech.baseDefault(id)` → the snapshot in `get()` shape.
  - `list()` / `get()` for base elements include `modified: bool` and the push fields.
  - `exportText()` also writes `EL.BASE_ELEMENT_OVERRIDES = {...};` after `EL.CUSTOM_ELEMENTS`;
    `importJSON()` accepts the file with both statements (or the old one-statement form / a bare array, which
    leaves overrides untouched). `resetToBuiltIn()` also clears the stored base overrides.

### Push (towers and tiles, any element)
New optional fields, default 0 / 'away' (no push). Same names on a tower form and on a tile:
```
push: 0,          // pixels a minion is shoved by one push (0 = no push)
pushDir: 'away',  // 'away' | 'toward' | 'random' | 'back'
pushFlyers: true  // tile only: do flying minions get pushed by the tile? (towers push whatever they hit)
```
- `'away'` = away from the tower (or from the tile's centre), `'toward'` = toward it, `'random'` = a random angle
  each push, `'back'` = opposite to where the minion is walking (back the way it came).
- **Tower:** every minion the projectile hits gets one push (direct hit, each splash victim, each chain victim),
  measured from the **tower's** position (`p.sx, p.sy` in the payload). Lobbed shots push on landing.
- **Tile:** a pulse every `EL.PUSH.tilePulse` ms for each minion standing on a terrain tile or touching a block
  (the same minions that take its dps), measured from the tile centre. Flyers only if `pushFlyers`.
- Limits in config: `EL.TECH_LIMITS.push` and `EL.TECH_TILE_LIMITS.push` `{min,max,step,default}`, plus
  `EL.PUSH_DIRS = ['away','toward','random','back']` and
  `EL.PUSH = { time, bossMult, tilePulse }` (time = ms a shove takes; bossMult multiplies push on bosses).
- Base elements ship with push 0 (no change to balance); developers turn it on in Dev Mode.

`EL.Minions.push(scene, e, sx, sy, strength, dir)` (enemy-engineer) is the only way to shove a minion:
- Turns `dir` into a unit vector (random: any angle; back: minus its current heading, else away from sx,sy;
  if the minion is exactly on sx,sy use a random angle), scales `strength` by `EL.PUSH.bossMult` for bosses.
- Sets a knockback the minion travels over `EL.PUSH.time` ms (smooth, not a teleport); a new push replaces the
  remaining one. While being shoved it doesn't walk or attack.
- The shove stops at the battlefield edge and, for ground minions, at any structure or block it would enter
  (except blocks it passes through). Flyers ignore structures. It never ends inside the Core.
- After a shove the minion re-picks its target (`e.target = null`).

Combat (combat-engineer) calls it from `Combat.apply` when `p.push > 0`. The tile pulse lives in
`Minions.update` next to the tile dps. The info panel (ui-engineer) shows e.g. "Pushes 30px away" for towers and
tiles that push. Dev Mode shows a push strength input and a direction select in the tower section and the tile
section, plus "Flyers pushed" for tiles.

## v7: Air tile and seven new compounds

### Air can be placed on the map
`EL.ELEMENT_DEFS.air.tile` (balance-designer): **Gust Field**, terrain, cheap (~10 EP), no dps, no slow,
`push` small (~15 px), `pushDir: 'random'`, `pushFlyers: true`. Desc e.g. "Gusts jostle minions about".
It jostles minions randomly and weakly every `EL.PUSH.tilePulse`. Texture `tile_air` (art-director): a pale
swirl/wind patch drawn like the other base tiles. Air's tower is unchanged. Water/earth/fire/air now have tiles;
only aether has none. Nothing else is hard-coded: the bar, cursor and HUD already read `ELEMENT_DEFS[el].tile`.

### New built-in compounds (`src/custom-elements.js`, base-builder)
Magma is **removed**; Sand takes Fire + Earth. Steam and Storm stay. Suggested values (keep inside
TECH_LIMITS / TECH_TILE_LIMITS; base-builder may round):

| id / name | recipe | colour | EP / unlock | strong / weak | Tower | Tile |
|---|---|---|---|---|---|---|
| mud / Mud | water + earth | #6b4f2a | 65 / 0 | fire / air | dmg 12, rate 1100, range 160, splash 50, slow 0.5 2000ms, hitsAir false | **Mud Pit** terrain 16 EP: slow 0.55, slowMult {earth 0.5}, ground only |
| flame / Flame | air + fire | #ff9f1c | 75 / 1 | air / water | dmg 8, rate 450, range 170, burn 6 2500ms, airBonus 1.5 | **Flame Vent** terrain 22 EP: dps 12, flyers too, push 15 random |
| dust / Dust | air + earth | #c8b48a | 60 / 1 | air / water | dmg 7, rate 900, range 170, splash 60, slow 0.2 1000ms, push 25 random | **Dust Cloud** terrain 14 EP: slow 0.3 (flyers too), push 15 random (flyers too) |
| sunbeam / Sunbeam | fire + aether | #ffe066 | 110 / 3 | aether / water | dmg 40, rate 1600, range 260, projSpeed 800, burn 5 2000ms | **Sunspot** terrain 30 EP: dps 14, flyers too |
| sand / Sand | fire + earth | #e3c27a | 70 / 2 | air / water | lob, dmg 18, rate 1500, range 190, minRange 50, splash 60, slow 0.35 1500ms, hitsAir false | **Sandstone Block** block 14 EP: hp 160, resist {water 1.5, air 0.75} |
| grass / Grass | earth + aether | #5cbf4a | 10 / 3 | – / – | none (`tower: null`) | **Grass** terrain 1-5 EP: all zero. Desc "Placeholder: no effect yet" |
| stream / Stream | aether + water | #4fd1c5 | 95 / 3 | fire / earth | dmg 12, rate 900, range 180, chain 2 chainRange 100, push 30 back | **Stream** terrain 20 EP: slow 0.15, push 25 back, ground only |

Grass is a placeholder: placeable, does nothing (no tower; tile has dps 0, slow 0, push 0).
Old browser saves that still hold a user-edited Magma on Fire + Earth: settle() drops the conflicting one; fine.

## v8: Splash replaces Storm, tile-only Stream/Dust/Sand, blindness, saves that follow the built-ins

### Built-in compound changes (`src/custom-elements.js`, base-builder)
- **Storm is removed.** **Splash** (id `splash`, Air + Water, colour #9fd8ff, 55 EP, unlock 1, strong fire / weak earth)
  replaces it. Tower: dmg 9, rate 1000, range 160, splash 70, slow 0.2 1200ms, push 20 away. Tile **Splash Puddle**:
  terrain 12 EP, slow 0.25, push 20 away, ground only (pushFlyers false).
- **Stream, Dust and Sand: `tower: null`** (map only; combining them into a tower is refused as for Grass).
- **Dust Cloud** tile: slow 0.3 (flyers too), push 0, **blind 2500 ms**, `blindFlyers: false`.
- Sand already replaced Magma (v7); keep it that way.

### Local Dev Mode saves must not freeze the built-in set
Today `writeStore()` writes every compound, so one Dev Mode save in a browser freezes that browser on the built-ins
of that day (old Storm/Magma come back, and they clash with new recipes). New rule:
- `elemental-keep-techtree-v1` keeps the same key, but `writeStore()` stores **only** entries that differ from the
  current built-in (deep compare after normalize) plus `{id, deleted:true}` for removed built-ins. Unchanged built-ins
  are never stored.
- On load, a stored entry that equals a built-in or a **retired** built-in id (`magma`, `storm`) is dropped, unless
  the user really changed it. For old full-copy saves, treat a stored entry whose id is a built-in or retired id as an
  old snapshot and drop it, except when it was edited by the user. Old saves have no edit marker, so
  **drop them all**. New saves write `edited: true` on entries the user saved.
  User-created ids (not built-in, not retired) are always kept.
- If a stored entry's recipe clashes with a built-in's recipe, the **built-in wins** and the stored one is dropped.
- Net effect: every browser (localhost, file, GitHub Pages, the Claude artifact) shows the same built-in elements,
  plus only that browser's own genuine edits.
- Saved games (`EL.Save`) holding a tower whose element no longer has a tower form (storm, dust, stream, sand) load as
  an un-infused Mage Tower. Tiles of a removed element (magma) are dropped. Never crash on unknown elements.

### Blindness (generic tile stat)
New optional tile fields, default off:
```
blind: 0,           // ms of blindness given to a minion that walks onto the tile (0 = none)
blindFlyers: false  // are flying minions blinded?
```
- A blinded minion is disoriented: it stops chasing its target and walks in a random direction, choosing a new random
  heading every `EL.BLIND.turn` ms, at its normal (slowed) speed. It doesn't attack while blind. It never walks into
  structures or blocks it can't pass (pick a new heading instead) and stays inside the battlefield.
- Applied when a minion is on such a terrain tile and isn't blind; after blindness ends it is immune for
  `EL.BLIND.immune` ms so it can't be blinded forever. Bosses get `EL.BLIND.bossMult` x the duration.
- When it ends, `e.target = null` (re-pick).
- Visual: a small `fx_blind` icon (art-director, e.g. grey swirl or "?" stars) floats above a blinded minion.
- Config (balance-designer): `EL.TECH_TILE_LIMITS.blind = {min 0, max 6000, step 250, default 0}`,
  `EL.BLIND = { turn, immune, bossMult }`.
- Dev Mode tile section: "Blind (ms)" number and "Flyers blinded" checkbox. Info panel: "Blinds for 2.5s".
- Only tiles have blindness for now (not towers).

## v9: a wave list gated by Core level, Cisterns, Conduits

### Waves are a fixed list, unlocked by Core level and cleared waves
`EL.WAVE_LIST` (config, balance-designer) replaces the endless `EL.WAVES` formula (keep `EL.WAVES` only if
something else still reads it). Each entry:
```
{ id: 'w1', name: 'First Stirrings', core: 1, needs: [],      // Core level >= core AND every id in needs cleared
  minions: [['slime', 3]],           // [type, count] pairs, spawned in order (shuffled within the wave is fine)
  interval: 1500, hpScale: 0.8,      // ms between spawns, minion hp multiplier
  reward: { power: 10, score: 50 } } // paid on the FIRST clear only
```
- Level 1 Core: **one very easy wave** with a meagre reward (e.g. 3 slimes, ~10 Power).
- Level 2 Core: **two different easy waves** with small rewards (e.g. one water/air mix, one fire/earth mix,
  ~20–25 Power each), both needing the Level 1 wave cleared.
- Level 3: no waves of its own yet (the Core can still reach level 3; it just offers the same waves).
- **Replays:** any unlocked wave can be called again; a replay pays **no** completion reward (minion kills still
  drop their own Power, as now). The banner says "Replay — no reward".
- State (lead adds to GameScene): `state.wavesDone = { id: timesCleared }`, `state.waveId` = the wave currently
  selected to call, `state.wave` = id-less counter of waves called (for the HUD), `state.cleared` = number of
  **distinct** waves cleared (first clears only). `cleared` keeps driving `unlock: N` of structures and elements.
- `EL.Waves` API (enemy-engineer):
  - `available(scene)` → unlocked wave defs in list order;
  - `isUnlocked(scene, id)`; `lockReason(scene, id)` → '' | 'Needs Core level 2' | 'Clear First Stirrings first';
  - `select(scene, id)`; `next(scene)` cycles `state.waveId` through available waves;
  - `call(scene)` calls `state.waveId` (falls back to the first available); does nothing during a wave;
  - `update` as now; on clear: first clear → reward + `cleared++`, replay → no reward. `wavesDone[id]++`.
    If the Core level-up unlocks new waves, the select moves to the first new uncleared wave.
- Keys and HUD (ui-engineer): the call button reads `Call: <name> [Space]`, with a small **Next wave [N]**
  button that cycles through available waves (lead binds N). The button or info line shows the reward or
  "Replay: no reward". Top bar shows "Waves 1/3" (distinct cleared / total in list) instead of "Wave N".
  Clicking the wave name also cycles.

### Core level 1 allows 1 Mage Tower
`STRUCTURES.core.levels[0].towers = 1` (balance-designer picks level 2/3 values, e.g. 3 and 6, to fit easy waves).

### The Core defends itself weakly
With only 1 Mage Tower at Core level 1, a minion hitting the far side of the 4x4 Core is out of the tower's range
(found in play-test: the Core fell to 3 slimes). So the Core fires a weak arcane bolt:
`STRUCTURES.core.attack = { damage, rate, range, projSpeed }` (balance-designer; range measured from the Core
centre and must reach minions touching any edge, ~170). combat-engineer fires it from the Core (texture
`proj_arcane`, element 'arcane' = neutral, hits flyers) at the nearest minion in range, using the same projectile
path as towers. It is weak: it alone should take a long time to kill a slime; towers stay the real defence.

### Elemental Cistern (structure, kind `'cistern'`, texture `'cistern'`)
- Costs EM, upgradeable, has hp. Each Cistern adds `store` x level to the Matter cap:
  `Structures.matterCap(scene) = core cap + Σ cistern.store * level`. If a Cistern is destroyed, Matter above the
  new cap is lost.
- **Stealing:** minions with `steal: N` in their MINIONS def (balance-designer: e.g. Cinder Imp 15) that attack a
  Cistern take up to N Matter on their first hit from `state.matter` (the hit also deals its normal damage),
  add it to `e.carry`, and once carrying they stop attacking and **run for the nearest map edge**. If one reaches the
  edge it vanishes with the Matter (lost; it no longer blocks the wave from ending). If it is killed, `e.carry` goes
  back to `state.matter` (capped) with a floating "+N" text. A carrier shows a small `fx_carry` icon (art-director).
- Which minions go for Cisterns: target `'resource'` means Cisterns and Conduits (nearest). Others hit them only
  when they are the nearest structure.

### Elemental Conduit replaces the Power Well (kind `'conduit'`, texture `'conduit'`)
- Same role as the old Power Well: gives `income` x level Elemental Power per second **during waves**; can be
  attacked and destroyed like any structure (destroyed = gone). The `well` structure, kind and texture are removed;
  everything that said `well` now says `conduit`.
- `STRUCTURE_ORDER = ['mage', 'cistern', 'conduit']`. Bar keys: 1-3 structures, 4-8 elements (GameScene already
  maps 1-9 to the picks in order).

## v10: Matter-only structures, Core types, structure limits by Core level

### Structures cost Elemental Matter only
Building and upgrading any structure, **the Core included**, costs Matter, never Power. Elements still cost Power
(infusing a Mage Tower, placing/combining tiles).
- **Core level 2 = choose the Core's type.** Pick a base element (water, air, earth, fire, aether) and click the
  Core (or Enter on it): the Core goes to level 2 *of that type*, paying `levels[1].matter` Matter (no Power).
  `core.element` = the type. Upgrade [U] on a level-1 Core says "Pick an element to choose the Core's type".
  Compounds can't be a Core type. Level 2 → 3 is a normal [U] upgrade (Matter), keeping the type.
  `upgradeInfo(core level 1)` → `{ element: true, matter: levels[1].matter }` so the HUD can show the cost.
- The level-2 Matter cost must be modest (the user found it too high): balance-designer, e.g. ~80 EM.

### Elements allowed by the Core type
- **Base elements are always available** (no wave lock either: Aether `unlock: 0`).
- A **compound** can be made (tower combine or tile combine) only if the Core is level ≥ 2 and the Core's type is
  in the compound's recipe **ancestry** (e.g. a Water Core allows Steam, Splash, Mud, Stream and any compound
  built from those). A level-1 Core (no type) allows no compounds.
- `EL.Elements.allowed(scene, el)` → true | reason (base-builder), e.g. 'Needs a Water or Fire Core' (list the
  base elements in the ancestry), 'Needs a level 2 Core'. Used by `plan()` (tower combine) and
  `canCombineTile`/`planTile`. `EL.Tech.ancestry(id)` → set of base element ids (base-builder, techtree.js).
- **No element is ever locked by waves cleared** (v10.1): only the Core level/type locks elements. `unlock` on
  element definitions is ignored by the game (all built-ins set it to 0); Dev Mode no longer shows it for elements.
  Structures may still use `unlock`.

### Structure limits by Core level
`STRUCTURES[type].limit = [L1, L2, L3]` (max living count per Core level; absent = unlimited; Mage Towers keep
using `levels[].towers`). `Structures.limit(scene, type)` and `count(scene, type)`; `place()` refuses with
'<Name> limit reached (N)'. Conduits are gated **only** by this (`unlock: 0`), not by waves. Cisterns get a
limit too (the user found there were too many), e.g. [1, 2, 3].

### Elemental Cistern is 2x2
`cistern.size = 2` (art-director redraws `cistern` at 2x2 = 96px). Placement/selection/cursor already handle `size`.

### Elemental Conduit: a fixed lump of Power, not income
No more Power per second. Building a Conduit grants `grant[0]` Power once; each upgrade to level L grants
`grant[L-1]` once (balance-designer, e.g. [25, 20, 30]). `b.grantedPower` records the total. **Selling** a Conduit
refunds Matter as usual but takes back its granted Power (down to 0 Power) so build–sell loops don't print Power.
Being destroyed takes nothing back. Info panel: "+25 Power when built" / "+20 Power on upgrade".

### All structures heal between waves
During the build phase every living structure (Core, Mage Towers, Cisterns, Conduits, element blocks are tiles and
don't heal) repairs `EL.STRUCTURE_REGEN` x maxHp per second (fraction, e.g. 0.05 = full in 20 s), replacing
`EL.CORE_REGEN` (keep the Core healing at least as fast as before, ~40 HP/s).

## v11: Water Spring, Summoner's Lodge, raids

### Stream removed; Water + Aether = Water Spring
- `stream` is removed from `EL.CUSTOM_ELEMENTS` and added to the retired ids (old browser saves drop it).
- **Water Spring** (id `spring`, recipe water + aether, colour #7fe3ff, tile only: `tower: null`).
  Tile **Water Spring**: terrain, ~15 EP, no dps/slow/push/blind. Its job is a **discount aura**.
- New generic tile fields (any element can use them, Dev Mode edits them):
  ```
  discount: 0,          // 0..0.9 fraction taken off the Power cost
  discountRadius: 0,    // in tiles (Chebyshev distance from the aura tile to the target cell/footprint)
  discountFor: 'water'  // base element id: applies to elements whose recipe ancestry includes it (water itself too)
  ```
  Spring: discount ~0.3, radius 2, discountFor 'water'.
- Power is a **one-time** cost (unchanged). The discount lowers the one-time cost of: placing a tile,
  combining a tile, and infusing/combining a Mage Tower, when the resulting element "uses water" (ancestry has
  `discountFor`) and the target is within `discountRadius` of a tile that has the aura. Several auras don't stack:
  the best one applies. `EL.Elements.cost(scene, el, target)` → { power, discount } is the single place that
  computes it (base-builder); HUD shows "-30% (Spring)".

### Summoner's Lodge (structure `lodge`, kind `'lodge'`, texture `'lodge'`, 2x2)
- Costs Matter, upgradeable with Matter, `limit: [0, 1, 1]` → available from **Core level 2** (bar slot shows
  "Core Lv 2" when the limit is 0). `STRUCTURE_ORDER = ['mage','cistern','conduit','lodge']` (keys 1-4,
  elements 5-9).
- **Army (pre-selection):** `state.army` = ordered list of up to `EL.SUMMON.armySlots` minion types the player
  chose (home state; default e.g. ['slime','slime','imp']). Summonable types and their **energy cost** are in
  `EL.SUMMON.cost` (balance-designer, e.g. slime 10, wisp 12, imp 15, golem 30; the boss wraith not summonable).
- **The Summoner's energy:** much more when attacking than when defending, scaling with Lodge level:
  `EL.SUMMON.attackEnergy[lv-1]` (e.g. 100/140/180) and `EL.SUMMON.defenceEnergy[lv-1]` (e.g. 20/30/40).
- **Defence (automatic):** when a defence wave is called, a living Lodge gets its defence energy and, every
  `EL.SUMMON.interval` ms, summons the next army minion it can afford next to the Lodge, cycling through the army,
  until energy runs out. These are **allies** (`state.allies`): they walk to the nearest raider and fight it;
  raiders that touch an ally (or are blocked by one) fight back. Towers never shoot allies. Allies left when the
  wave ends vanish. Allies give no rewards. Small `fx_ally` marker (art-director) over allies.
- `EL.Summoner` (enemy-engineer, new file `src/summoner.js`): `armyCost(type)`, `setArmy(scene, list)`,
  `startDefence(scene)` (called by `EL.Waves.start`), `update(scene, dt)` (home: allies AI and auto-summon;
  raid: nothing automatic), `deploy(scene, type, x, y)` → minion | reason (raid: spends energy, spawns a
  **player** minion at x,y via `EL.Minions.spawnAt`), `canDeploy(scene, type, c, r)` → true | reason.
  `EL.Minions.spawnAt(scene, type, x, y, hpScale)` (enemy-engineer) = spawn without picking an edge.

### Raids (attacking other bases)
- From the home base, in the build phase, with a living Lodge: select the Lodge and press **L** (or its
  "Summon / Raid [L]" button) → the **Lodge screen** (`src/scenes/LodgeScene.js`, ui-engineer, launched over the
  paused home scene): edit the army (add/remove/reorder types, see costs), pick a target, export your own base
  code, import someone's code, and **Raid!** Keyboard and click for everything; never Escape. "Back [B]" returns.
- **Targets:** `EL.RAID_BASES` (config, balance-designer): AI bases of rising difficulty, each
  `{ id, name, reward: { power, matter }, layout }`; plus **imported base codes** (no reward: they could be
  crafted). AI bases pay their reward on the **first** victory only (`state.raidsWon[id]`).
- **Base layout format** (also the decoded base code):
  ```
  { v: 1, name: 'Outpost',
    core: { level: 1|2|3, element: null|'water'... },        // Core is always at its home position (centre)
    structures: [ { t: 'mage'|'cistern'|'conduit'|'lodge', c, r, lv, el: null|'fire'|'steam'... } ],
    tiles:      [ { el: 'water'|'mud'..., c, r } ] }
  ```
  `EL.BaseCode` (base-builder, new file `src/basecode.js`): `encode(state)` → string `"EK1:" + base64(JSON)` of the
  home base; `decode(str)` → layout | reason (validates types, cells, sizes, overlaps; drops anything invalid;
  caps counts at the Core level's limits); `build(scene, layout)` → places the enemy base into a raid scene for free
  (structures, levels, infusions incl. compounds, tiles), ignoring costs, limits and Core-type rules.
- **Raid scene** (`src/scenes/RaidScene.js`, lead): its own `state` (same shape as the home one: grid, terrain,
  structures, minions, projectiles...), the enemy base built with `EL.BaseCode.build`. The **player's** summoned
  minions live in `state.minions`, so the existing minion AI attacks the enemy structures and the enemy towers,
  Core bolt and tiles fight them — the same code as home defence, roles reversed.
  - The player picks an army type (keys 1–n or the raid bar) and taps/Enter on a cell in the **deploy zone**
    (the outer 2 rings of cells, not on a structure or block) to summon it, paying its energy cost from the raid
    energy pool (`attackEnergy` of the home Lodge's level).
  - **Victory:** the enemy Core is destroyed → reward (if any) is added to the home state; banner; back home.
  - **Defeat:** no player minion alive and not enough energy for any army type, or **Retreat [R]** → back home.
  - No Power/score from kills in a raid. The home base is untouched while raiding (it is asleep).
  - `EL.RaidHud` (ui-engineer, in hud.js): energy bar, army buttons with costs, target name, Retreat button,
    result banner.

### Scene wiring (lead) and shared names
- Home `GameScene` state gains `army` (default `EL.SUMMON.defaultArmy`), `allies: []`, `raidsWon: {}`,
  `summoner: { energy, timer, idx }`. `scene.isRaid` is false at home, true in `RaidScene`.
- `GameScene.openLodge()` (L key / button): only in the build phase with a living, selected-or-any Lodge →
  `this.scene.pause(); this.scene.launch('Lodge', { home: this })`. LodgeScene calls `home.closeLodge()` to come
  back, or `home.startRaid(target)` with `target = { id|null, name, reward|null, layout }`.
- `startRaid(target)`: home sleeps, `this.scene.launch('Raid', { home: this, target })`. RaidScene calls
  `home.endRaid({ won, target })` when done: home adds the reward on a first AI win, sets `raidsWon`, wakes, banner.
- RaidScene state = home-shaped (`grid, terrain, structures, minions, projectiles, beams, rings, power: 0,
  matter: 0, phase: 'wave', cursor, core`) + `raid: { energy, maxEnergy, army, pick, target, over }`.
  `EL.Structures.update` must skip regen/Matter trickle/wave logic when `scene.isRaid` (base-builder);
  `EL.Minions` gives no Power/score/steal-to-home when `scene.isRaid` (enemy-engineer); a destroyed Core in a raid
  calls `scene.onEnemyCoreDestroyed()` instead of ending the game (base-builder: in the Core-destroy path,
  `if (scene.isRaid) return scene.onEnemyCoreDestroyed()`).
- `EL.RaidHud.create(scene)`, `.update(scene)`, `.result(scene, won)` (ui-engineer). Raid bar keys: 1..n pick an
  army type, Enter/click deploys at the cursor, R retreats, P pauses. `EL.Summoner.canDeploy` decides the zone.
- Texture names (art-director): `lodge` (2x2, 96x96), `tile_spring` (and `el_spring` icon), `fx_ally` (small
  green chevron/halo), `fx_summon` (summon flash ring), `deploy_zone` (translucent 48x48 cell overlay).

### Core level 2 allows 2 Mage Towers
`STRUCTURES.core.levels[1].towers = 2` (the Lodge's defenders make up for it).

## v12: Big map (200x200), camera zoom and pan

### World and camera
- `EL.COLS = EL.ROWS = 200`, `EL.TILE = 48` → the world is 9600 x 9600 px. `EL.GRID_X = EL.GRID_Y = 0`: grid
  cells are **world** coordinates. The canvas stays 1024 x 768; the HUD stays in **screen** coordinates.
- The Core starts at the map centre (`Math.floor((COLS - size) / 2)` as today → c = r = 98 for a 4x4 Core).
- Two cameras (lead): `cameras.main` shows the world (zoom, scroll); `scene.uiCam` (zoom 1, never scrolls) shows
  the HUD. Every object created inside `EL.Hud.create` / `EL.RaidHud.create` is HUD; any HUD object created later
  (result banners, popups) must be passed through `scene.ui(obj)` (returns obj). Everything else is world.
- `EL.VIEW = { zoomMin: 0.2, zoomMax: 2, zoomStep: 1.2, start: 1, panKeys: 900 /* px/s at zoom 1 */,
  dragThreshold: 8, follow: 0.18 /* keep the cursor this fraction away from the screen edge */ }` (config).
- Ground: one `TileSprite` of texture `'ground'` (art-director: 96x96 = 2x2 checker of the two tile colours) over the
  whole world, plus a border line (lead). Never one image per cell.
- Lead's scene API (both GameScene and RaidScene): `zoomBy(f, screenX?, screenY?)`, `zoomTo(z)`,
  `centerOn(x, y)`, `centerOnCore()`, `ui(obj)`, `worldPoint(p)` (pointer → world).
- Controls: mouse wheel / pinch zoom (toward the pointer); **+ / =** and **-** zoom; **H** centres on the Core;
  drag (mouse or one finger, past `dragThreshold`) pans and does not click; arrow keys/WASD move the cursor and the
  camera follows it. HUD buttons **+**, **-**, **Home** (ui-engineer) call `scene.zoomBy(EL.VIEW.zoomStep)`,
  `scene.zoomBy(1/EL.VIEW.zoomStep)`, `scene.centerOnCore()`. Never Escape.

### The base area: spawning and deploy zone
- `EL.Structures.baseBounds(scene)` (base-builder) → `{ c0, r0, c1, r1 }`: the bounding box, in cells (inclusive),
  of every living structure (Core, towers, cistern, conduit, lodge, block tiles) and every ground element tile.
  Cheap: iterate `state.structures` and a terrain list, never all 40,000 cells. Cache per frame is fine.
- **Minions spawn** on the border of `baseBounds` expanded by `EL.SPAWN.margin` (config, ~9 cells) and at least
  `EL.SPAWN.minRadius` (~12) cells from the Core centre, clamped to the map (enemy-engineer). Thieves **escape** when
  they get past that same ring (not the map edge). Knockback/blind walk stay clamped to the map.
- **Raid deploy zone**: cells outside `baseBounds` expanded by `EL.SUMMON.deployInner` (~3) and inside it expanded
  by `EL.SUMMON.deployOuter` (~7), inside the map and free (enemy-engineer, `canDeploy`). The raid camera starts
  centred on the enemy Core at a zoom that fits the zone (lead).

### Base codes v2 (base-builder)
- Positions become **relative to the Core's top-left cell**: structures/tiles `{ dc, dr }` instead of `{ c, r }`.
  `encode` writes `"EK2:" + base64(JSON {v: 2, ...})`. `decode` accepts EK2 and the old EK1 (absolute cells on the
  old 20x13 grid, Core at c 8, r 4: convert with dc = c - 8, dr = r - 4). `build` places the Core at the map centre
  and everything relative to it.
- `EL.RAID_BASES` layouts (config, balance-designer) are converted to v2 (`v: 2`, `dc/dr`) — same bases.

## v13: Pathing, recipe book, cheaper Aether and compounds

### Bugs found (lead)
- Crash: `GameScene.drawCursor` read `under.kind` with no structure under the cursor when an element was
  hovered over a ground tile it could combine with (only possible with a level 2+ Core). Fixed by the lead.
- "Tier 2 towers impossible": combining worked, but cost 40 EP (base) + 70 EP (Steam) with ~60 EP on hand at
  Core level 2, and the only feedback was a floating "Not enough power". Fixed by balance + clearer HUD text.

### Balance (balance-designer)
- Aether's Power cost roughly halved (90 → ~45), in line with the other base elements; its tower/tile stay as is
  (tone damage down slightly only if it becomes the obvious best pick at that price).
- Compound **tower** costs lowered so a base tower + its first compound fits the Power a player has on reaching
  Core level 2 (~60 EP after wave 1): about 35–50 EP for tier-2 compounds (Sunbeam, needing Aether, at the top).
  Map-only compound tile costs reviewed the same way.
- Elemental Conduit `limit: [0, 2, 3]` → available from Core level 2. The build bar shows "Core Lv 2" like the
  Lodge. Check the level-1 opening still works without the Conduit's +25 Power (START_POWER may rise a little).

### Minion pathing (enemy-engineer)
- Ground minions no longer walk in a straight line and break whatever is in the way. They path over the cell grid
  to their target with a weighted search (A* or Dijkstra) where each cell costs:
  free cell 1; a cell holding a **block/wall** (element block tile) or a **structure that is not their target** costs
  1 + its break time (hp / the minion's dps, in cells-walked equivalent: break seconds × speed / TILE); harmful ground
  tiles (dps > 0) add a small extra cost; the Core is never walked through.
  So they go around walls when the detour is cheaper than breaking through, and break through when it is not.
- Search window: the spawn ring box (`EL.Minions.ring`) + a few cells, never the whole 200x200 map. Paths are cached
  and recomputed when the base changes (place/sell/destroy/tile change — `EL.Structures.baseBounds` cache key or a
  `state.layoutVersion` counter bumped by base-builder/elements) or when the minion's target changes. Budget: a few
  searches per frame at most (queue the rest; minions walk straight until their path is ready).
- Flyers ignore pathing (straight line). Knockback/blindness interrupt the path; the minion re-paths afterwards.
- Pathing numbers in config: `EL.PATHING = { window: 4, hazardCost: 3, maxSearchesPerFrame: 4, repathMs: 1500 }`.

### Recipe book (ui-engineer, `src/scenes/RecipeScene.js`, key 'Recipes')
- Opened from home with **B** or a "Recipes [B]" HUD button (lead pauses the game and launches it, like the Lodge).
- Lists the compound recipes: "Water + Fire = Steam", element colours/icons, Power cost (tower and/or tile),
  "Tower" / "Map" / "Tower and map", one-line effect. **Available** recipes first (allowed by the Core's level and
  type: `EL.Elements.allowed(scene, id) === true`); then the rest greyed with the reason ("Needs a Fire or Water
  Core"). Includes Dev Mode compounds. Scrolls with W/S / arrows and wheel; **B** or "Back" closes. Never Escape.
- HUD: when an element is picked and the cursor is over an infused tower or a tile, the info panel says
  "Water + Fire → Steam Mage Tower — 45 EP" and, if short, "Need 45 EP (you have 35)" in amber.
- Lead: `GameScene.openRecipes()` / `closeRecipes()` (pause + launch 'Recipes' with `{ home: this }`).

## v14: Power is a budget, not a reward; Elemental Generator

### Elemental Power is never a reward
- EP comes only from `START_POWER` and Elemental Conduits (their one-time grant), and comes back as refunds.
- Killing enemy minions gives **no** reward: no EP (score may stay). `MINIONS[*].reward` = 0 / ignored.
- Wave rewards give **Matter** (first clear only), never EP: `WAVE_LIST[*].reward = { matter, score }`.
  `EL.WAVE_BONUS` (legacy EP bonus) must not be used anywhere.
- Raid rewards give **Matter** only: `RAID_BASES[*].reward = { matter }` (lead ignores any `power`).

### Element costs and refunds (base-builder)
- **Removing a placed element tile refunds 100%** of the EP spent on it. `tile.spentPower` = total EP paid for that
  tile, including combines onto it; combining replaces the old tile and carries its `spentPower` over.
- **Combining costs the added element's own price where the target is:** dropping element X onto
  - a ground/block tile → X's **tile** placement cost (`ELEMENT_DEFS[X].tile.power`, with Spring discount),
  - an infused Mage Tower (or the Core) → X's **infusion** cost (`ELEMENT_DEFS[X].power`, with discount),
  not the resulting compound's price. `EL.Elements.cost(scene, el, target)` keeps returning the price of using `el`
  on `target`, so the HUD shows the right number (ui-engineer: "Water + Fire → Steam Mage Tower — 45 EP", where 45
  is Fire's infusion cost). A compound's own `power` is now only used if it is ever placed directly.
- Selling a structure: unchanged (`SELL_REFUND` of Matter and of the EP infused into it).

### Allies ignore structures (enemy-engineer)
- Summoned defenders never target, attack, collide with or get blocked by any structure or block (theirs or
  otherwise); they move freely (straight line) to raiders and only fight raiders. Raiders may still attack them.

### Elemental Generator (structure `generator`, kind `'generator'`, texture `'generator'`, 1x1)
- Costs Matter, upgradeable, `limit: [0, 1, 2]` → from Core level 2. Produces a **trickle of Matter**:
  `matterRate: [lv1, lv2, lv3]` EM/s, in **both** phases (build and wave), capped by the Matter cap like the Core
  trickle. Minions that favour resources (Cinder Imps) also target Generators. Destroyable, regen like others.
- `STRUCTURE_ORDER = ['mage', 'cistern', 'conduit', 'generator', 'lodge']` → 5 structures + 5 elements = 10 picks:
  keys **1–9 and 0** (0 = the 10th pick, Aether). Clearing the pick is **Q** only (lead, GameScene). HUD key labels
  show `[0]` on the 10th slot (ui-engineer).

## v15: Derived compound costs; minions belong to elements (Dev Mode)

### Compound costs are derived, not typed (base-builder, techtree.js)
- Since v14 you pay a base element, then the added element. So a compound's price is **the sum of its recipe's
  prices**, computed, never edited:
  - tower: `power = Σ ingredient infusion cost` (`ELEMENT_DEFS[x].power`; a compound ingredient uses its own derived
    power, recursively),
  - tile: `tile.power = Σ ingredient tile cost` (`ELEMENT_DEFS[x].tile.power`, or `power` when the ingredient has no
    tile — exactly what `EL.Elements.cost` charges).
  e.g. Steam = Water 40 + Fire 45 = 85 EP (tower), 12 + 18 = 30 EP (tile). Recomputed in `registerAll` whenever a
  base element changes. Stored/imported compound `power` values are ignored.
- Dev Mode (ui-engineer) shows them read-only with the breakdown: "Tower 85 EP (Water 40 + Fire 45)".

### Minions belong to elements (like towers and tiles)
- An element def may hold a **minion** block (or none):
  ```
  minion: { id, name, hp, speed, damage, rate, size, score, target: 'any'|'defense'|'resource'|'core',
            flying: false, steal: 0, boss: false, summonCost: 10 }
  ```
  `id` is the key in `EL.MINIONS` (waves and saves use it). Built-ins keep their ids: water → `slime`,
  air → `wisp`, fire → `imp`, earth → `golem`, aether → `wraith`. A compound's minion id defaults to the element id.
- Source of truth (base-builder): base minions start from `EL.MINIONS` in config (each has `element`); Dev Mode edits
  to a base element's minion go through the base-override storage; compound minions live in the compound def
  (`custom-elements.js` / Dev Mode storage). `registerAll` rebuilds `EL.MINIONS[id] = { ...minion, element, category:
  'minion', reward: 0 }` from every element; built-in ids are never deleted (waves use them), stale Dev ones are.
- Limits for the editor: `EL.TECH_MINION_LIMITS` (balance-designer) for hp, speed, damage, rate, size, score, steal,
  summonCost.
- Summoning (enemy-engineer): cost = `EL.MINIONS[id].summonCost` (fallback `EL.SUMMON.cost[id]`); bosses are never
  summonable; any non-boss minion (incl. Dev-made ones) can be put in the army. Waves are unchanged.
- Textures (art-director): `EL.makeMinionTexture(scene, id, color, size, flying)` draws a generic minion
  ('enemy_' + id) in the element's colour for any minion without a hand-drawn texture; techtree calls it.
- Dev Mode (ui-engineer): a **Minion** section like Tower and Tile ("Has a minion" toggle + fields + preview), for base
  and compound elements. Base minions can be edited and reset, not removed.

## v15.1: Minion roles fit their elements
- **Aether Shade** (new id `shade`, Aether) replaces the Aether Wraith (`wraith` removed; no wave used it). A normal,
  summonable minion, not a boss: mid hp, slow-medium speed, `target: 'core'` (pure energy drawn to the Core).
  Texture `enemy_shade` (built-in, hand-drawn). Built-in minion ids: slime, wisp, imp, golem, shade.
- **Cinder Imp** (Fire) is no longer a thief: `steal: 0`, `target: 'any'` (a fast, hard-hitting raider).
- **Gust Wisp** (Air) is the Matter thief: `target: 'resource'`, `steal` ≈ 40 (big carry), `damage` 2 (very little),
  still flying (passes over walls). It steals from a Cistern; **if the player has no living Cistern it steals from the
  Core** (same rule: attack it, take `min(steal, matter)`, fly to the nearest edge; killing it returns the Matter).
  Damage stays > 0 so a thief never stalls a wave.
- Resource-favouring minions (now the Wisp) go for Cisterns, then Generators/Conduits, then the Core as before.

## v16: Adversary-test fixes (findings 1–7 in TASKS "Adversary test")

### Power debt (fixes 1 and 2: Conduit Power laundering)
- `state.powerDebt` (number ≥ 0, default 0). When a Conduit is **sold or destroyed**, its `grantedPower` is taken
  back: `take = min(power, granted)`; `power -= take`; `powerDebt += granted - take`.
- **Every Power gain** (tile/structure refunds, Conduit grants, anything that adds Power) goes through one helper,
  `EL.Structures.gainPower(scene, n)`: it pays `powerDebt` first, then adds the rest to `power`. No code adds to
  `state.power` directly except spending/debt logic.
- Rebuilding a destroyed Conduit grants again as normal, which pays the debt off: destroy + rebuild nets 0.
- HUD (ui-engineer): when `powerDebt > 0` the Power counter shows it, e.g. "0 EP (owes 6)" in a warning colour; the
  Conduit sell preview says "Takes back 30 EP".

### Matter cap (fixes 3 and 7)
- The cap limits **new** Matter only: trickle, Generators, wave/raid rewards **and sell refunds** add at most up to
  the cap (`matter = max(matter, min(cap, matter + gain))`). It never deletes Matter you already have: selling a
  Cistern leaves Matter above the new cap alone (income just stops until you are back under it).
- Sell preview (ui-engineer) shows the refund actually received after the cap, e.g. "+25 EM (cap)".

### Untrusted ids (fixes 4–6)
- All lookups by an id from data (base codes, Dev Mode data, saves) use own-property checks
  (`Object.prototype.hasOwnProperty.call(map, id)`) or `Object.create(null)` maps; never plain `map[id]` truthiness.
- Ids `__proto__`, `constructor`, `prototype` and any name of an `Object.prototype` member are rejected as element,
  compound, minion and recipe ids ("Reserved id"). Stored data containing them is dropped on load (that entry only),
  never crashing `EL.Tech.init`.
- Base codes with unknown structure/element/tile ids are rejected (or that entry dropped) with a message.

## v17: Level 3 Core types, three-element recipes, Grass family

### Level 3 Core types (base-builder, balance-designer)
- `EL.CORE_TYPES_L3 = ['grass', 'spring', 'sand', 'steam', 'dust']` (config). Level 2 → 3 is **no longer** a plain [U]
  upgrade: like level 2, the player drops one of these compounds on a level-2 Core, paying `levels[2].matter` Matter
  (no Power). Allowed only if the compound's recipe contains the Core's current base type (Water Core → Steam or
  Spring; Earth → Grass, Sand or Dust; Fire → Sand or Steam; Air → Dust; Aether → Grass or Spring). `core.element`
  becomes the compound. Other compounds/elements dropped on a level-2 Core: "Level 3 Core types: …" message.
- `upgradeInfo(core level 2)` → `{ element: true, matter, choices: [ids allowed for this Core] }`.
- **Allowed compounds at level 3:** the Core's ancestry is the compound's base elements (e.g. Steam Core = water +
  fire): a compound is allowed if its ancestry shares any element with the Core's ancestry (so a level-3 Core unlocks
  both families). `EL.Elements.allowed` uses `EL.Tech.ancestry(core.element)`.
- The Core bolt keeps working (its element may now be a compound; `EL.matchup` handles it). Core art shows the type
  colour (art-director). Existing waves need Core ≤ 2, unchanged.

### Alternate recipes ("in any order")
- A compound may have **alternate recipes**: `alt: [[a, b], ...]` besides `recipe: [a, b]`. `EL.Tech.combine(x, y)`
  matches `recipe` or any `alt` (order-free). Every pair across all compounds must be unique (validate). Derived costs
  use `recipe` (all paths of the same three elements cost the same anyway). `ancestry` = union over recipe and alts
  (identical for valid data). `EL.Tech.lineage(id)` → set of every element id in its recipe tree (incl. compounds).
- Dev Mode edits alternates (ui-engineer); export/import/storage carry `alt` (base-builder).

### New and changed compounds (base-builder data in custom-elements.js; numbers by balance-designer)
All tile-only (`tower: null`), all unlock 0.
- **Grass** (earth+aether): no longer a placeholder: terrain tile with `energy: 1` (+1 Summoner energy per tile).
- **Pollen** (`pollen`; user wrote "Polen") = Grass+Air, alt Dust+Aether, Mirage+Earth: like Dust (slow + blind
  walkers) with `area: 1` — its effects reach minions within 1 cell (3x3) instead of only on the tile.
- **Moss** (`moss`) = Grass+Water: terrain, no combat effect; discount aura for **tiles only**: `discount` (e.g. 0.3),
  `discountRadius` (e.g. 2), `discountFor: ['water', 'grass']`, `discountTiles: true` (towers/Core not discounted).
- **Cactus** (`cactus`) = Grass+Fire, alt Sand+Aether, Sunbeam+Earth: a **block** (barrier) with low hp (weaker than
  Earth/Sand) and `thorns: N` — each time a minion hits it, that minion takes N damage (element 'cactus').
- **Wheat** (`wheat`) = Grass+Aether: terrain, `energy: 3` (more Summoner energy than Grass).

### Tile fields (new; techtree normalises/validates, Dev Mode edits)
- `area` (0–3 cells): terrain effects (dps, slow, blind, push) apply to minions within this Chebyshev radius.
- `thorns` (0–60): damage dealt back to a minion each time it hits this block.
- `energy` (0–10): Summoner energy per living tile of this type.
- `discountFor`: string **or array** of element ids; a target matches if any id is in its **lineage** (so 'grass'
  matches Moss, Wheat, Pollen, Cactus...). `discountTiles: true` → the aura discounts tile placement/combines only.
  Discounts still don't stack (best one wins).

### Summoner energy from tiles (enemy-engineer + lead)
- `EL.Summoner.tileEnergy(state)` = Σ `tile.energy` over the player's living tiles, capped at `EL.SUMMON.tileEnergyCap`
  (balance-designer). Added to the defence energy (home) **and** to the raid attack energy (lead, RaidScene).
- Lodge screen shows the bonus ("Energy 100 + 6 from Grass/Wheat").

## v105: Mantle Rock Core (level 5), empty (user, 2027-01-02)

A level 5 Core grown from a level 4 **Blaze** Core + Earth (`EL.CORE_TYPES_L5` gains `mantlerock`), in the game as a reminder: **no recipes, minion or Crafter recipes of its own until the user picks them**.
It keeps everything of the Blaze Core. Portal: `EL.PORTAL_KINDS.mantlerock` (Mantle Portal, Mantle Portal Base, Mantle Portal Core); its base can place the Mantle Rock tile.
**Art** (art-director): level 5 Mantle Rock Core look (on map, build and Core screens), `portal_mantlerock`, `portalcore_mantlerock`, in the way the Helium Core has them (HELIUM_STYLE and its places):
dark cracked basalt with glowing magma seams and molten orange-red #b5482a light. Clearly different from the Blaze, Stone and Fumarole Lake Cores.

## v104: Quench, Eternal Flame (user, 2027-01-02)

The last two level 1 Crafter recipes of a Blaze Core; it now has all five. Home and Portal base only (raids have no enemy minions; the player's own raid minions are never touched). Not hypnotised/thrall raiders.

| Recipe | Result | Effect |
|---|---|---|
| Blaze + Water | `quench` Quench | `burnSlow` 0.2: a raider with the burning status (`burnT` > 0, any source) is that much slower, only while it burns. Counts as one more slow source under the existing rule for slows from different channels; whatever ignores slows ignores this |
| Blaze + Aether | `eternalflame` Eternal Flame | `burnTimeMult` 1.5: burns on raiders last that much longer, and `burnDamageMult` 1.5 (user, after measuring): each second hurts that much more, 2.25x in all. Only the burning status, not a hot tile's own damage. Done in one place, where `burnT` runs down (`dt / burnTimeMult`), so every source is covered and the strongest-wins rules stay as they are |

**Art**: `craft_quench`, `craft_eternalflame` (64x64).

**Measured** (w4d at HP x1.3, 12 random Blaze bases with one extra Blaze tower; wins, Core health left): nothing 10/12, 50%; **Quench** 12/12, 48%; **Eternal Flame** with the longer time only 11/12, 52%.
On w4a x1.7 (4 each) neither made a difference. Burning that never stops (x1000, 8 bases) did no better than x1.5: 7/8, 50% both. Towers keep re-lighting what they shoot, so a longer burn rarely
gets used. So the user had the damage added. With `burnDamageMult` 1.5, same 12 bases: 12/12, 63%; Blowtorch for comparison 12/12, 55%.

## v103: Cinder Demon, Oven, Campfire, Wildfire (user, 2027-01-02)

**Cinder Demon** (`cinderdemon`, minion of `blaze`): target `defense` (Tank), walks, HP 230, speed 32, damage 24, rate 1100, size 20, score 36, 36 energy. In no wave. Leaves a Cinder Imp when it dies.
- New minion field **`deathSpawn`**: id of the minion it leaves ('' or missing = none), and **`deathSpawnCount`** (1-5, default 1). Works where `split` works: raiders, raid minions, home allies; only on a real death, not on
  escape, retreat or cleanup. The newcomer is a normal, full-strength minion of that kind: its own HP with the same multipliers as any other (a raider gets the dead one's wave `hpScale`), on the same side, no summon energy, no summon ring.
  It joins at once, so the wave or raid is not over. A Malt boost and its end carry over as with `split`. It is marked `spawned` and never leaves anything by `deathSpawn` itself (no endless chains); `split` still works on it.
  A hypnotised raider behaves as it does for `split`. Unknown id = nothing. `EL.Tech.check` refuses an unknown id.

**Crafter of a Blaze Core** (`EL.CRAFTS.blaze`, level 1 only, no `plus`). Water and Aether wait for the user's pick, so there are three recipes.

| Recipe | Result | Effect |
|---|---|---|
| Blaze + Air | `oven` Oven | `thermalGenerators` 1, `generatorMult` 1.5: Generators in the player's bases are Thermal Generators (name, texture `thermalgenerator`) and give 50% more Matter. Never a raid base. Selling the Crafter turns them back. Same pattern as Wind Turbines (`isThermal`, flag `b.thermal`) |
| Blaze + Earth | `campfire` Campfire | `allyAttackHeal` 0.04: a minion of the player's (home ally or raid minion) regains that share of max HP with every attack, on anything (minion, structure, block, shot), hit or miss. Never over max HP; not hypnotised raiders |
| Blaze + Fire | `wildfire` Wildfire | `wildfire` { radius 72, every 500, chance 0.3 }: every `every` ms each burning raider (`burnT` > 0) may set each raider within `radius` that is not burning on fire (roll per neighbour): same `burnDps`, for the time it has **left** itself, so a chain always ends with the first fire. Flyers too. Not thralls, not dead ones. Home and Portal base, not raids (no enemy minions there). Someone lit in a pass spreads from the next pass on |

`EL.Structures.generatorRate(scene, b)` (Matter/s of one Generator, Thermal included) is the one place for that number: the trickle and the HUD use it.

**Art** (art-director): `enemy_cinderdemon`, `thermalgenerator` (48x48, a Generator's footing), `craft_oven`, `craft_campfire`, `craft_wildfire` (64x64), `fx_wildfire` (about 24x24, a jumping flame, for `EL.Minions.blip` on someone who just caught fire).

**As built**: the small ones of a `split` never leave a `deathSpawn`. Campfire doesn't heal a minion held at 1 HP by the Lazarus Pit, and a raid minion heals after thorns hurt it.
Wildfire counts only the burning status (`burnT`), not merely standing on a hot tile.

**Measured**
- Raids, one minion type only (r4b at 80 energy / r4d at 144, 5 each): Cinder Demon 0/5, 3/5; Stone Golem (level 5) 4/5, 3/5; Sand Golem 0/5, 2/5; Pebble Swarm 0/5, 0/5.
- Raids with Cinder Demons (r4d at 108 / r4b at 72): nothing 0/5, 0/5; **Campfire** 5/5, 4/5; Flour or Thermal Bath (2% per second) 4/5, 5/5; Runestone 1/5, 2/5. Cinder Imps won none of these with any of them.
- Waves, random Blaze bases, all with one extra Blaze tower (3 each, all won; Core health left, w4a x1.7 / w4d x1.3): nothing 79 / 69%; **Wildfire** 80 / 80%; Blowtorch 100 / 65%. Without the extra tower Wildfire gives 58 / 76% against 61 / 65%. Small samples.

**Offered for the two open recipes** (the user took Quench and Eternal Flame, v104): Water = Quench (burning enemies 20% slower), Steam Engine (Lodges send defenders 30% faster), Tempered Steel (Mage Towers 40% more health);
Aether = Eternal Flame (burns last 50% longer), Soulfire (enemies that die burning give the Lodges energy), Witchfire (burning enemies take 15% more damage).

## v102: The Blaze Core's four recipes (user, 2027-01-01)

Tier 4, all from a level 4 Blaze Core. No two elements share a base mix (checked). `alt` [] until the user picks. strongVs, weakVs and `dpsMult` empty for all four. Prices are derived.

| Recipe | id, name, colour | Tower | Tile (terrain, hp 80) |
|---|---|---|---|
| Blaze + Air | `firestorm` Firestorm #ff8c2e | "Firestorm Mage Tower": `aura` 6, range 150, `burn` 4, `burnTime` 2000, hitsAir, hp 260 | `area` 1, `areaDps` 6, `areaDpsFlyers`, `burn` 3, `burnTime` 2000 (its own cell and the 8 around it) |
| Blaze + Earth | `mantlerock` Mantle Rock #b5482a | none | walkers: `dps` 12, `slow` 0.35, `burn` 5, `burnTime` 3000 |
| Blaze + Fire | `hellfire` Hellfire #d4142e | "Hellfire Mage Tower": damage 75, rate 2000, range 170, `burn` 11, `burnTime` 4000, projSpeed 480, hitsAir, no splash, hp 270 | walkers: `dps` 22, `burn` 8, `burnTime` 3000 |
| Blaze + Aether | `plasma` Plasma #ff4df0 | none | walkers: `dps` 18; `discount` 0.5, `discountRadius` 1, `discountFor` 'plasma', `discountTiles` true (Plasma and everything made from it, tiles only) |

The Crafter result `plasma` (Helium) is another namespace: textures `craft_plasma` versus `tile_plasma` / the element icon. Neither may overwrite the other.

**New rules**
- **Tile `burn` / `burnTime`** (`EL.TECH_TILE_LIMITS`): whoever the tile's `dps` or `areaDps` hurts also catches fire (`EL.Minions.ignite`, the same burning as from towers: strongest wins, Fire's matchup, immunities respected), and goes on burning `burnTime` ms after leaving. Same reach and same flyer rule as the damage itself. Works in raids. On the tile, both count.
- **Aura towers burn** when they have `burn`: every foe in range is ignited with `burn` / `burnTime`.

**Art** (art-director): tiles of all four, towers of Firestorm and Hellfire, Hellfire's projectile, icons of all four, `fx_firestorm` (aura image like `fx_swelter`, used by `auraRing`).

**As built**: tiles and aura towers use `EL.Minions.tileIgnite`: a weaker burn never prolongs a stronger one; a stronger one replaces a weaker one.
No `burnTime`, no burn. The Plasma discount, like all others, covers the step that makes Plasma (Aether on a Blaze tile: 10 -> 5 EP), not the Blaze below it.

**Measured** (random level 4 Blaze bases, w4a at HP x1.3 / w4d at x1; Core health left. Nearly all won, so health is the measure)

| Extra | w4a | w4d |
|---|---|---|
| nothing (4 battles) | 61% (3/4 won) | 49% (3/4) |
| tower, 4 battles: Blaze / Fireball / Electricity | 99 / 100 / 99% | 80 / 74 / 78% |
| tower, 4 battles: **Firestorm** / **Hellfire** | 90 / 98% | 79 / 79% |
| 3 tiles, 6 battles: Radiation / **Firestorm** / Caldera | 70 / 85 / 89% | 88 / 90 / 91% |
| 6 tiles, 3-4 battles: Blaze / **Mantle Rock** / **Hellfire** / **Plasma** | 42 / 59 / 63 / 34% | 84 / 83 / 86 / 86% |

Firestorm's tile started at 8 + 4 HP/s and matched Caldera (tier 5, dearer); lowered to 6 + 3.

**Free alternates offered to the user** (none added): Firestorm = Fire + Swelter (tower), Flame + Flame; Mantle Rock = Fire + Scorched Earth, Flame + Sand;
Plasma = Fire + Radiation, Flame + Sunbeam; Hellfire none. Existing elements with the new ones fit, but no Core can make them:
Solar Flare = Water + Firestorm, Lightning = Water + Mantle Rock, Phantom Fire = Water + Plasma.

## v101: Blaze Core (user, 2027-01-01)

The user asked for a "Level 3 Core: Blaze". Blaze is a tier 3 element (Flame + Fire), so its Core is **level 4**: a level 3 Flame Core + Fire
(`EL.CORE_TYPES_L4` gains `blaze`). It keeps the Flame Core's recipes and Flicker, and opens Fireball (Water + Blaze).
No Crafter recipes (so no Crafter: "Your Core has nothing to craft"), no minion and no level 5 Core until the user picks them.
Recipes with Blaze: Fireball = Water + Blaze; Solar Flare = Splash + Blaze (Helium Core). Free and fitting, but no Core can make them:
Lightning = Mud + Blaze, Phantom Fire = Water Spring + Blaze. Blaze + Air / Earth / Fire / Aether match no element: free for new ones.
**Art** (art-director): `core_blaze_4`.

## v100: Minions follow the Core's line (user, 2027-01-01)

From level 4 on, a Core keeps only the tier 2 minion of its own line (its level 3 type). Before, every ingredient of the type's main
recipe counted too, so a Flame > Gas Core also had the Steam Phantom. `EL.Summoner.lineage(level, el, core)` filters this; levels 4 and 5,
home defence, raids and saved armies all use it. Refusal at level 4+: "Needs a Core that was Steam at level 3".
The user then asked for the same with the Fire Ghost, the only such tier 3 case: a Will-o'-the-wisp Core has it only if it was Shimmerpool.
So a Core's minions are now exactly those of the elements in its line.
Dev Mode > Minions > "Unlocked by" names the step that decides it ("grown from Steam").

## v99: Flame Core and Flicker, minion type changes (user, 2027-01-01)
**Core**: `EL.CORE_TYPES_L3` gains `flame`: a level 3 **Flame Core** = Air Core + Fire, or Fire Core + Air. It unlocks Gas (Flame + Water, existing alternate) and the four new tier 3 elements; level 4 from it is the Gas Core (+ Water). No Portal (level 3).

**Minions**
- **Fighters** hunt the nearest of enemy minions **and** Summoner's Lodges: target `minion` is gone as a choice; old data with it is read as `summoner`. Phantom becomes `summoner`.
- **Zeppelin** any -> `core` (Core Hunter). **Pebble Swarm** defense -> `any` (Grunt).
- New **Flicker** (`flicker`, of `flame`): target `summoner` (Fighter), walks, HP 32, speed 95, damage 16, rate 600, dodge 0.35, size 11, 16 energy, score 18. In no wave.

**Elements** (tier 3, `custom-elements.js`; `alt` [] until the user picks; prices derived)

| Recipe | id, name, colour | Tower | Tile |
|---|---|---|---|
| (Flame itself) | `flame` | unchanged | NEW terrain "Flame", hp 80: `dps` 12 on it, `spreadDps` 12, `spreadEvery` 3000, flyers too, `dpsMult` as the Fire Patch |
| Flame + Air | `swelter` Swelter #ffb45a | "Swelter Mage Tower": `aura` 4, range 200, `slow` 0.25, hitsAir, hp 240 | none |
| Flame + Fire | `blaze` Blaze #ff3d14 | "Blaze Mage Tower": damage 20, rate 700, range 150, `burn` 11, `burnTime` 3000, projSpeed 480, hitsAir, hp 260 | terrain "Blaze", hp 80: `dps` 20, flyers too, `dpsMult` as the Fire Patch |
| Flame + Earth | `scorchedearth` Scorched Earth #7a4a32 | none | terrain, hp 80: `discount` 0.5, `discountRadius` 1, `discountFor` 'fire', `discountTiles` true, `discountExact` true |
| Flame + Aether | `radiation` Radiation #a6ff3d | "Radiation Mage Tower": `cloud`, range 160, `poison` 5, `poisonTime` 4000, `poisonMiss` 0, hitsAir, hp 250 | terrain, hp 80: `area` 1, `poison` 5, `areaPoison` 5, `poisonTime` 4000, `poisonFlyers` |

Blaze has Fire's matchup (strongVs air, weakVs water); the other three none.

**New rules**
- **`spreadDps` / `spreadEvery`** (tile numbers): the tile also burns one random neighbouring cell (of 8, inside the grid, without a standing structure or block), and every `spreadEvery` ms moves to another one (not the same twice running if there is a choice). It counts as an area source like Caldera's ring: strongest wins, never added up. Uses the tile's `dpsMult` and `dpsFlyers`. Works in raids. Not saved. The burning cell shows `fx_flamelick` (48x48, looping flicker) always, also between waves; it goes when the tile is removed, wrecked or moved. Owner: minions.js.
- **Aura towers slow** when they have `slow` (kept up while in range, ends `slowTime` after; strongest slow wins as always).
- **`discountExact`** (tile switch): the discount counts only when the element being added is itself in `discountFor` ("using Fire as a recipe"): placing a Fire Patch or adding Fire to a tile, not other elements or results that contain Fire.
- Aura look: `fx_swelter` for Swelter, `fx_radiation` for Radiation (as `fx_gas` / `fx_sandstorm`: an image scaled to the range).

**Art** (art-director): level 3 Flame Core, `tile_`/`tower_`/icon/projectile of the above, `fx_flamelick`, `fx_swelter`, `fx_radiation`, `enemy_flicker`.

**As built**: Swelter's slow uses the separate `craftSlow` channel (`slowTime` 1000), so it never prolongs a stronger slow such as Water's.

**Measured** (6 random level 3 Flame bases, w3c at HP x1.3 / w3d at x1.7, one extra tower or a few random tiles; wins, Core health left)

| Extra | w3c | w3d |
|---|---|---|
| nothing | 4/6, 48% | 5/6, 44% |
| Clay / Gas / Gravel tower | 5/6 each, 71 / 64 / 71% | 6/6, 5/6, 5/6, 67 / 62 / 65% |
| **Blaze tower** | 6/6, 85% | 6/6, 77% |
| **Swelter tower** | 5/6, 66% | 5/6, 63% |
| **Radiation tower** | 5/6, 69% | 5/6, 63% |
| 6 Fire / **Flame** / **Blaze** tiles | 5/6 each, 52 / 64 / 52% | 5/6 each, 40 / 60 / 40% |
| 4 **Radiation** tiles | 6/6, 64% | 5/6, 51% |

- Pebble Swarm as a Grunt, at normal strength (before -> after): Creeping Rubble 11/12 -> 10/12, Core 82% -> 62%; Grand Convergence 4/8 -> 5/8. Waves left as they are.
- Flicker was not measured.

**Alternates added** (user: "Add all usable ones"): Scorched Earth = Air + Sand, Fire + Dust; Radiation = Air + Sunbeam, Fire + Mirage;
Electricity = Water + Scorched Earth; Will-o'-the-wisp = Water + Radiation; Fireball = Water + Blaze; Ghost Field = Splash + Radiation;
Phantom Fire = Steam + Radiation; Thunder = Splash + Scorched Earth; Lightning = Steam + Scorched Earth; Solar Flare = Steam + Swelter, Splash + Blaze.
Not added, because no Core can make them: see `node tools/recipes.mjs`.

## v98: Dev Mode, Minions tab (user, 2027-01-01)
- A third tab next to Elements [1] and Crafting [2]: **Minions [3]**, view only. It lists every entry of `EL.MINIONS` as it is now (Dev Mode edits included), nothing hard-coded: a new minion appears by itself.
- **List** (left, on the canvas): one row per minion with its sprite, name, **type** (`EL.minionRole`, in its colour), energy, HP, damage, attack time in s, speed and whether it flies or walks. Grouped by type in the order of `EL.MINION_ROLES`, by energy within a type. Clicking a column header sorts by it, again reverses it. Scrolls when it doesn't fit.
- **Details** (right panel, like the Crafting tab's): the picked minion's sprite, type and what it goes for, which element it belongs to and which Cores unlock it, all its stats, damage per second, and its special abilities in words (the same texts as the Lodge where they exist). Stats that are zero or don't apply are left out.
- Mouse and keyboard for everything: arrows move the choice, a key each for sorting and for reversing; B goes back.
- **Owner**: ui-engineer (`DevScene.js`, `hud.js` if an ability has no text yet).

## v97: Plasma Torch (user, 2027-01-01; called Plasma until v102)
- Level 2 Crafter: Blowtorch + Air = **Plasma Torch** (id still `plasma`, `only: 'helium'`): `towerDamageMult` 1.25 (replaces Blowtorch's 1.1; not burns, bleeding or poison). Close to Overcharge (1.1 x 1.15 speed = 1.265). Icon `craft_plasma`. Owner: lead (small change).

## v96: Liquid Helium, Neon, Solar Flare and the Zeppelin (user, 2027-01-01)
**Recipes** (tier 5, need a Helium Core; `custom-elements.js`, strongVs/weakVs empty, unlock 0, `alt` [], prices derived as always: `power` 10, tile `power` 20)

| Recipe | id, name, colour | Tower | Tile |
|---|---|---|---|
| Helium + Water | `liquidhelium` Liquid Helium #bfe6ff | "Liquid Helium Mage Tower": damage 14, rate 1000, range 170, projSpeed 460, hp 260, hitsAir, single target; `slow` 0.5, `slowTime` 2000, `stun` 1000 with `stunChance` 0.2 | terrain "Freezing Pool", hp 80: `slow` 0.55, `stun` 1000 with `stunChance` 0.35; walkers only |
| Helium + Air | `neon` Neon #ff4fd8 | none | **block** "Neon Sign", hp 160: `lure` 3, `lureFlyers` true |
| Helium + Fire | `solarflare` Solar Flare #ffb02e | "Solar Flare Mage Tower": damage 110, rate 5000, range 160, hp 260, hitsAir, `nova` | terrain "Solar Flare", hp 80, trap: `trapDamage` 260, `trapRadius` 120, `trapFlyers` true |

**New engine rules**
- **`stunChance`** (tower number, 0..1, default 0 = always, like the tile's): a landing hit of a tower with `stun` stuns with this chance, rolled per foe. In `EL.TECH_LIMITS`.
- **`lureFlyers`** (tile switch, default false): the block's `lure` also draws flyers, by the same rules (within `lure` cells, not while carrying loot, checked again every 500 ms while on the way). "Attracts enemies towards it" is a decoy, as Magnetism already pulls: enemies go to the sign and attack it, Siegers, Tanks and Core Hunters too. Hunters (`hunt`) as for other lures. Works in raids on the player's minions too.
- **Solar Flare look**: nova and trap show `fx_solarflare` (natural radius 100, as `fx_thunder`) instead of the thunder ring; chosen by the element.

**Zeppelin** (`zeppelin`, minion of `helium`, the user wrote "Zepellin"): HP 440, speed 20, damage 26, rate 1500, size 26, 45 energy, score 55, target any (Grunt), flying. In no wave.

**Measured** (6 random Helium bases each, w4c at HP x1.3 / w4d at x1.15, one extra tower or a few tiles; wins, Core health left)

| Extra | w4c | w4d |
|---|---|---|
| nothing | 4/6, 30% | 4/6, 41% |
| Thunder tower | 5/6, 56% | 6/6, 73% |
| Lightning tower | 5/6, 59% | 6/6, 85% |
| **Liquid Helium tower** | 5/6, 61% | 6/6, 76% |
| **Solar Flare tower** | 6/6, 82% | 6/6, 81% |
| 1 / 3 **Neon Signs** | 4/6, 40% / 4/6, 45% | 5/6, 47% / 4/6, 53% |
| 6 **Freezing Pools** | 3/6, 29% | 5/6, 60% |
| 3 **Solar Flare** tiles | 5/6, 57% | 5/6, 62% |
| 3 Hydrogen Wells | 5/6, 51% | 4/6, 51% |

- w4c at x1.45 (4 bases): Solar Flare and Lightning towers both 3/4, Core 33% and 28%. Damage 95 or 75 instead of 110 changed little. Numbers kept.
- Zeppelin in raids, only one minion type (won): Geyser Baths at 90 energy 5/5 (Stone Golem 4/5, Balloon 0/5); Gas Refinery at 135: 1/5 (3/5, 0/5), at 180: 4/4 (3/4, 0/4). On a par with the Stone Golem; kept.

**Art** (art-director): `tower_`, `tile_`, icon and projectile of the three (Neon has no tower), `fx_solarflare`, `enemy_zeppelin`.

## v95: Helium Core (level 5) (user, 2027-01-01)
**Core**: `EL.CORE_TYPES_L5` gains `helium`: a level 4 **Gas** Core + Air (the user first asked for Hydrogen, then replaced it: Hydrogen + Aether has Haunted Swamp's base mix; Hydrogen is a plain level 4 element again). Portal: `EL.PORTAL_KINDS.helium` (Helium Portal, Helium Portal Base, Helium Portal Core); its base can place the Helium tile. Its Crafter keeps Gas's recipes, with a level 2 Crafter all but those of one other Core type. Thunder (Earth + Helium) and Ghost Field (Aether + Helium) already belonged to it; the rest is v96. Exclusive Crafter recipes wait for the user.
**Art** (art-director): level 5 Helium Core look, `portal_helium`, `portalcore_helium`, in the way the Electricity Core has them (ELECTRIC_STYLE and its places): pale lilac-pink #f6d8ff with warm gold, balloons tugging at their strings in place of the coils. Clearly different from Will-o'-the-wisp, Gas and Electricity. No Hydrogen Core look stays behind.

## v94: recipes of one Core type, Wind Draft, Ethereal Flame, Tailwind, Lazarus Pit (user, 2027-01-01)
**`only`** on an `EL.CRAFTS` `plus` entry = the one level 5 Core type that can make it: Turbines and Overcharge `electricity`; Mud Bath `sulfurlake` (the user first said Electricity, which never has Hot Spring's recipes, then chose Fumarole Lake); Ethereal Flame and Lazarus Pit `willowisp`. `EL.Crafter` (lead): `allowed(scene, r)`, `choice()` is null for a barred recipe, `barred(scene)` returns it for the message, `active()` is never one. A save that had one locked falls back to its two-element result, third slot free.
**Renamed:** the Gas + Air result is now **Wind Draft** (id `winddraft`, icon `craft_winddraft`, still +20% speed); saves store elements, not ids. Turbines is Wind Draft + Earth. **Tailwind** (id `tailwind`, `craft_tailwind`) is Wind Draft + Air: minions +35% speed, every level 5 Core of the Gas line.
**Ethereal Flame** (Blowtorch + Aether): `towerDamageMult` 1.1 and `towerSlow: { amount, time }`.
- structures.js `applyCraftFlags` (lead) sets `b.craftSlow` on Mage Towers (null without it, never in a raid). Combat puts it on everything a Mage Tower does to a foe: shots, splash, chain, nova, strike, beam, aura / cloud, the plain bolt of an un-infused tower, and a ghost's touch. Not the Core's bolt nor tile shots. Dodged and missed attacks don't slow.
- `EL.Minions.craftSlow(scene, e, fx)` (enemy-engineer): its own fields `e.craftSlowT`, `e.craftSlowAmt`, apart from a tower's own slow, so it can neither shorten nor prolong Ice's. The strongest of own slow, tile slow and this one counts, never a sum. Steady minions are not slowed. The stuck check counts it. Tint as slowed.
**Lazarus Pit** (Thermal Bath + Aether): `lazarus: { time, damage, speed }`, no healing. Hooks where `lastStand` does, home allies and raid minions, once per minion (`m.stood`), a guard too; a minion held by a devouring tower still dies, as with Elixir.
- At 0 HP: 1 HP, `m.lazT = time`; speed and damage multiplied (`dmgMul`); every running status is removed; blip `fx_lazarus`. While `lazT > 0`: nothing hurts it, no status, slow, push, pull or grab takes hold, and **no enemy targets it**: raiders walk past allies like that, hunters choose again, arcs and towers (beams that were on it, novas, splash, chains, bolts, tile shots) leave it out. It attacks and steals as usual.
- When the time is up speed and damage are put back (before a split, so small ones are normal) and it dies normally. Small ones of a golem get their own time.
- A river's current still carries it; it sets off no trap or dust burst; a thief that gets away with its loot in that time lives.
- Measured (v94): in simulated raids about as good as Elixir, below Thermal Bath's healing even with double damage (1.5 and 2 gave nearly the same). Ethereal Flame at 25% / 2 s: about Blowtorch or a little better in waves, below Overcharge.
- Tint 0xb28cff. Everybody else asks `EL.Minions.undying(m)` (true while `lazT > 0`).

## v93: Crafting tab, level 5 recipes (user, 2027-01-01)
A level 5 Core lists only the recipes it unlocks itself: the three-element results built on the level 4 Core of its **main** recipe. The recipes kept from level 4 stay with that level 4 Core (its panel says a level 5 Core keeps them). Display only: the game's Crafter is unchanged, so a Will-o'-the-wisp Core grown from Hot Spring still uses Hot Spring's.

## v92: Dev Mode layout (user, 2027-01-01)
**Elements tab**: inside each tier's column, elements with the same first ingredient (`recipe[0]` of the main recipe) form a group: a gap (`GROUP_GAP`) and a tinted box in that ingredient's colour. Groups follow the order of their ingredients in the column before; inside a group the element list's order stays. Rows are 68 px (were 78) and zoom goes down to 0.3, so Fit shows everything.
**Crafting tab**: every Core column (levels 2-5) spreads evenly over the same full height. Level 4 keeps the config order; levels 3 and 2 go by the Cores they lead to, level 5 by the Cores it comes from. A long one-word name shrinks instead of breaking.

## v91: Gateway recipe, Earth Golem, defence star, the Core's element (user, 2026-12-31)
**No two elements may share the same base elements** (user). Underworld Gateway and Magnetism both had all five, so Underworld Gateway is now Will-o'-the-wisp + **Aether**; alternates Air + Geyser, Fire + Hypnosis, Sunbeam + Shimmerpool, Hot Spring + Mirage, Steam + Illusion, Flame + Spiritual Gateway (nothing can combine the last one today: Flame has no tile, Spiritual Gateway no tower). Its old recipe, Will-o'-the-wisp + Earth, is now an alternate of Magnetism, so a Will-o'-the-wisp Core can make Magnetism too.

**Earth Golem**: minion field `barrierHeal` 0.08 = share of max HP regained with every hit that lands on a barrier (kind `block`), as a raider and in the player's raids. In Dev Mode's minion fields.

**Defence star 3** (replaces v50's rule): lost only when thieves took everything: some Matter stolen this wave and none left at its end. Wrecked Cisterns or a wrecked Core no longer matter. A base with nothing standing never gets it: otherwise a wave without thieves could not be lost (0 stars = game over).

**The Core's element** (`EL.Elements.coreDirect(scene)`): from level 3 on the main Core's compound is a sixth element in the build bar (key **G**, hidden before): tile, empty Mage Tower (if it has a tower) or combining, at its normal `cost` (within 1 EP of making it step by step). The secondary base keeps its v64 map-only rule.

## v90: Electricity Core (level 5), its four recipes, the Spark, Stardust and level 2 Crafter recipes (user, 2026-12-31)
**Core**: `EL.CORE_TYPES_L5` gains `electricity`: a level 4 **Gas** Core + Earth. Portal: `EL.PORTAL_KINDS.electricity` (Electric Portal, Electric Portal Base, Electric Portal Core); its base can place the Electricity tile. Its Crafter keeps Gas's recipes.

**Recipes** (tier 5, need an Electricity Core; `custom-elements.js`, strongVs/weakVs empty, unlock 0, prices derived as always: `power` 10, tile `power` 20, tile `hp` 80)

| Recipe | id, name, colour | Tower | Tile (terrain) |
|---|---|---|---|
| + Air | `thunder` Thunder #ffd84a | "Thunder Mage Tower": damage 12, rate 4700 (over stun + immunity even with Overcharge, so every attack stuns), range 150, hp 260, hitsAir, `nova`, `stun` 1000 | trap: `trapStun` 2500, `trapRadius` 120, flyers too |
| + Water | `electrifiedpond` Electrified Pond #3fb8ff | none | `slow` 0.4, `dps` 18; walkers only |
| + Fire | `lightning` Lightning #fff27a | "Lightning Mage Tower": damage 130, rate 3000, range 185, hp 260, splash 44, hitsAir false, `strike` | trap: `trapDamage` 280, `trapRadius` 84, `trapFlyers` false |
| + Aether | `magnetism` Magnetism #ff5a6e | none | `pull` 40, `area` 2; flyers too |

**Electricity gets a tile** (user, 2026-12-31): `Live Wire`, terrain, `power` 20, `dps` 16, walkers only. Without it Electrified Pond and Magnetism, which are tiles only, could not be made from Electricity on the map.

**New engine rules**
- **`nova`** (tower switch): when a foe is in range and the tower is ready, one attack hits **every** foe in range at once (flyers only with hitsAir; thralls never), each through `Combat.apply` with `aimed` false (dodge counts, evade doesn't). No projectile. Look: a yellow shock ring to the full range (`fx_thunder`, natural radius 100).
- **`stun`** (tower number, ms): a hit that lands stuns, by `EL.Minions.stun`'s usual rules (immunity, bosses shorter, never together with blindness). Works with any firing tower, not beams, auras or clouds.
- **`strike`** (tower switch): the shot has no flight: it lands on the target at once (`Combat.hit` with its `splash`), drawn as a jagged bolt from the sky (`fx_lightning`, 48x160, its bottom centre is the impact point) and a blast ring.
- **`trapStun`** (tile, ms): makes a terrain tile a trap (`isTrap`), once per wave like the others: stuns every foe within `trapRadius` (`trapFlyers` respected). Look: `fx_thunder`. A Lightning trap (`trapDamage` of `lightning`) shows `fx_lightning`.
- **`pull`** (tile, px per second): each frame every enemy within `area` cells, flyers too, is moved `pull` px/s straight towards the tile's centre, on top of its own walking, and stops at the centre. The amount is fixed: slows, bosses and several tiles don't change it (the nearest pulling tile counts). Only the first `EL.MAGNET.max` (2) standing pulling tiles of a base work. Structures and blocks stop a pulled walker (`moveBy`). Not for held (`grabbedBy`) minions or thralls; stunned and stuck ones are pulled. So whoever is slower than 40 can't leave: Stone Golem, Hot Air Balloon, Pebble Swarm, Earth Golem. It must not count as "stuck" for the pathing. Works in raids on the player's minions (`allySteady` doesn't protect).
- **`arcRange`** (minion, px): when its attack lands and a second foe is within `arcRange` px of the first, each takes **half** the damage and a small spark arc (`state.beams`) is drawn; alone, the target takes it all. Second foe of a raider at home or of a raid minion: the nearest other standing structure or block (never a floating one, never terrain) or home ally; of a home ally or a hypnotised minion: the nearest other raider. Only the plain damage is split off (block `resist` counts; no thorns, stealing or Crafter answers from the second one).
- **`towerRateMult`** (Crafter): `b.rateMult` on Mage Towers, applied in `Towers.stats` only: `rate` and `ghostEvery` divided by it; `beam`, `aura` and `devour` multiplied by it, as they have no pauses. Plain towers too.
- **`windTurbines`**: Conduits get the name "Wind Turbine" and texture `windturbine` (as Sky Cisterns do), in both of the player's bases, never in raids.

**Spark** (`spark`, minion of `electricity`): HP 14 (12 died to one Earth Golem hit before striking), speed 100, damage 6, rate 500, size 8, 5 energy, score 5, target any, walker, `arcRange` 90. In no wave.

**Stardust** is Nebula's new name (id `nebula` and icon stay).

**Level 2 Crafter** (Gas +): Water + Fire `propellant` Propellant (`skyCistern` 0.8, Aerosol has 0.6; 1.2 was too strong for the user); Air + Earth `turbines` Turbines (`conduitPowerMult` 1.4, `windTurbines`, no Tailwind); Earth + Water `fireextinguisher` Fire Extinguisher (`deathPush`, `buildingRegen` 0.01); Fire + Earth `overcharge` Overcharge (`towerDamageMult` 1.1, `towerRateMult` 1.15); Aether + Earth `starcore` Star Core (`towerRangeMult` 1.2).

**Measured** (random towers and 2 Lodges, Electricity Core, Boiling Siege with raider HP x1.4; 3-5 battles per set, so rough; won, Core health left): nothing added 1/5, 16% and 2/5, 11%. One extra tower: Thunder (at 4.5 s; 4.7 s was not measured) 4/5, 53% and 3/5, 42%; Lightning 5/5, 67% and 5/5, 82%; Fireball for comparison 5/5, 81% and 5/5, 67%. Tiles in a ring round the Core: 4 Thunder 2/5, 30%; 4 Lightning 3/5, 40%; 8 Electrified Ponds 3/5, 34%; 8 Live Wires 3/5, 32%; 8 Lava 3/4, 46%. Magnetism without a limit: 8 tiles 4/4, 93%, always by the time limit, so `EL.MAGNET.max` 2: 3/3, 44% and 3/4, 57%, battles still long (165-179 s). Crafter: Overcharge 4/5, 39%; Star Core 3/5, 34%; Fire Extinguisher 5/5, 41%. Propellant, Turbines and the Spark were checked in the game but not measured in battles.

**Decided while building**: Dev Mode limits for compound towers raised: `damage` 100 -> 200, `rate` 3000 -> 5000 (they silently capped Lightning and Thunder). Ghost Field towers follow `rateMult` too (ghosts.js). Old level 4 Electricity Cores in saves still load and get the Spark.

**Alternates** (user, 2026-12-31): Thunder = Earth + Helium, Dust + Gas. Electrified Pond = Earth + Hydrogen, Mud + Gas, Dust + Mist. Lightning = Earth + Fireball, Flame + Clay, Sand + Gas. Magnetism = Fire + Mirror, Steam + Pollen, Dust + Hot Spring, Sand + Shimmerpool, Mirage + Clay. Some need ingredients no Electricity Core can have today; the user wants them in anyway. Rejected (in `tools/recipes.mjs`): Splash + Clay (Pond), Splash + Glass (Lightning), Splash + Cactus and Grass + Gas (Magnetism). Not added because nothing can combine them: Air + Sulfur, Flame + Moss (Magnetism).

**Owners**: lead: config, crafter, ghosts.js, scenes, tests, docs. base-builder: custom-elements.js, techtree.js, structures.js (rateMult, Wind Turbines). combat-engineer: towers.js, combat.js. enemy-engineer: minions.js, summoner.js. art-director: `tile_`, tower, icons and projectile of the four, `fx_thunder`, `fx_lightning`, `enemy_spark`, `portal_electricity`, `portalcore_electricity`, Electricity Core look, `windturbine`, `craft_propellant`, `craft_turbines`, `craft_fireextinguisher`, `craft_overcharge`, `craft_starcore`. ui-engineer: hud.js, DevScene, LodgeScene and other texts.

## v89: minion types (user, 2026-12-30)
- A minion's **type** follows from its `target`: `EL.MINION_ROLES` / `EL.minionRole(def)` in config.js. any = Grunt, **`barrier`** (new) = Sieger, resource = Robber, minion and summoner = Fighter, defense = Tank (the user's name for anti-tower), core = Core Hunter.
- **`barrier`**: the nearest standing barrier block, wherever it is; blocks with `fakeAs` (Mirror, Fata Morgana) don't count, as they look like buildings. With none, the nearest building as 'any'. Lures come first, as for every walker.
- **Mirage Djinn** any -> defense (Tank); **Earth Golem** any -> barrier (Sieger). Fire Ghost was already resource with `steal` 40.
- The Lodge shows the type, in its colour, on every army row, add button and locked minion, with a legend under the panels. Dev Mode's target list names the types.
- **Measured** (random bases without barriers, 5-8 battles, before -> after): Mirage Tide 8/8 -> 8/8, Core 81% -> 87%; Ghostlight Drift 5/5 -> 4/5, Core 39% -> 37%; Ember Quarry unchanged (8/8, 90%). Waves left as they are. Bases with barriers were not measured.
- **Owner**: lead (all files, small change).

## v88: Nacre and the Will-o'-the-wisp alternates (user, 2026-12-29)
- **Nacre** (`nacre`, Shimmerpool + Earth + Water, Will-o'-the-wisp Core): Opal's `shieldShare` 0.15 + new effect **`shieldRegen`** { delay 5000 ms, rate 0.015 }: a structure (Core included, not blocks, terrain or wrecks) not hit for `delay` regains `rate` of its max HP per second as shield, up to `maxShield`. `b.calmT` counts ms since the last `Structures.damage`. Home only. Measured (Boiling Siege, raider HP x1.2, 4 battles each, rough): nothing 3/4 won, Core 29%; Opal 3/4, 54%; Nacre 3/4, 59%.
- **Alternates**: Ghost Field = Fire + Fata Morgana, Aether + Helium, Flame + Shimmerpool. Phantom Fire = Air + Fumarole Lake (so Fumarole Lake Cores can make it too), Aether + Fireball, Sunbeam + Gas. Haunted Swamp = Air + Boiling River, Steam + Shimmerpool, Water Spring + Gas. Rejected by the user (in `tools/recipes.mjs`): Flame + Hot Spring, Aether + Hydrogen, Splash + Hot Spring, Fire + Mirror.
- **Owner**: lead (all files, small change).

## v87: Will-o'-the-wisp Core (level 5), its four recipes, the Phantom and level 2 Crafter recipes (user, 2026-12-29)
**Core**: `EL.CORE_TYPES_L5` gains `willowisp`: a level 4 **Shimmerpool** Core + Fire. Portal: `EL.PORTAL_KINDS.willowisp` (Wisp Portal, Wisp Portal Base, Wisp Portal Core); its base can place the Will-o'-the-wisp tile. Its Crafter keeps Shimmerpool's recipes.

**Recipes** (tier 5, need a Will-o'-the-wisp Core; `custom-elements.js`, strongVs/weakVs empty, unlock 0, prices derived as always, tile `hp` 80, `power` 20)

| Recipe | id, name, colour | Tower | Tile (terrain) |
|---|---|---|---|
| + Air | `ghostfield` Ghost Field #b9c8ff | "Ghost Field Mage Tower": damage 1, rate 1000, hp 260, range 220, hitsAir; `ghostEvery` 500, `ghostRange` 220, `ghostBlind` 2500 | `ghostEvery` 4000, `ghostRange` 120, `ghostBlind` 1500 |
| + Fire | `phantomfire` Phantom Fire #7a5cff | "Phantom Fire Mage Tower": damage 90, rate 2000, range 190, projSpeed 480, hp 260, hitsAir; `aetherBonus` 0.5 | `dps` 30, walkers only |
| + Water | `hauntedswamp` Haunted Swamp #5f7d4a | none | `slow` 0.45, `blind` 1000 with `blindChance` 0.25, `stun` 1000 with `stunChance` 0.25; walkers only |
| + Earth | `underworld` Underworld Gateway #6b3fa0 | none | `summonOnly` 'skeleton', `summon` 20 (= one Skeleton per home wave) |

**New engine rules**
- **Ghosts** (new file `src/ghosts.js`, `EL.Ghosts`): not minions. A tile or tower with `ghostEvery` > 0 makes a ghost every `ghostEvery` ms while enemies can come (home wave running, or a raid running), and keeps at most `EL.GHOST.max` alive. A ghost hovers around its source until an enemy (flyers too, thralls never) is within `ghostRange` px **of the source**, then flies to it at `EL.GHOST.speed`; on touching it, it blinds it for `ghostBlind` ms by the usual rules (`EL.Minions.blind`: immunity, bosses shorter) and vanishes, also when the attack is dodged or blindness fails. No damage. It prefers the nearest foe that can be blinded now (not blind, not immune, not stunned, not held) and that no other ghost is after; it doesn't spend itself on others. A foe that leaves the range by more than 60 px, or dies, is let go. Nothing can attack ghosts. They vanish when their source is gone, wrecked, moved or changed, and at the end of a wave or raid.
  API: `update(scene, dt)`, `clear(scene)`; list in `scene.state.ghosts`. A tower with `ghostEvery` fires nothing else. In a raid the raided base's ghosts blind the player's minions (`steady` respected).
- **`aetherBonus`** (tower number): a hit does `1 + aetherBonus` times the damage to a minion whose element has Aether in it (`EL.madeOf(e.element, 'aether')`), Aether itself included.
- **Stun** (`EL.STUN`, `EL.Minions.stun(scene, e, ms)`, `e.stunT`, `e.immuneStunT`): a stunned minion doesn't walk, attack, flee or shoot; shoves, rivers and damage still work. Bosses `bossMult`. False if already stunned, immune, blind, held by a plant, a thrall or dead. A stunned minion can't be blinded either: one or the other. Icon `fx_stun` over the head.
  Tile fields `stun`, `stunChance`: rolled once per step onto the tile, walkers only, as `stick`.
- **`EL.SUMMON.onlyMax`**: how many tiles of one `summonOnly` type work per base (else `illusionMax`), now counted per tile type.
- **Skeleton** (`skeleton`, minion of `underworld`): new minion number **`shootRange`** (px): as the player's **home ally** it stops at that distance from the nearest raider, flyers too, and shoots it: an ordinary projectile (`EL.Combat.shoot`, texture `proj_bone`, damage its own x Malt) at its normal attack rate. As raider or in raids it fights hand to hand. HP 90, speed 40, damage 8, rate 900, `shootRange` 170, 20 energy, size 14, target any, walker.

**Phantom** (`phantom`, minion of `willowisp`): HP 90, speed 84, damage 12, rate 700, `dodge` 0.3, size 14, 24 energy, walker, score 30. In no wave yet.
- New minion switch **`phases`** (boolean): it walks straight through structures, barrier blocks and the Core, without a path (no thorns or contact damage from what it only passes), and still stops to attack its target. Ground tiles and ground-only towers affect it as any walker.
- New minion target **`minion`**: the nearest enemy minion, wherever it is (hunting as `summoner` does, but Lodges are nothing special); with none, the nearest building as 'any'. Lures come first, as for every walker.

**Level 2 Crafter** (Shimmerpool +): Water + Aether `spiritwater` Spirit Water (`conduitPowerMult` 1.2, `energyMult` 1.2); Air + Air `etherealstructures` Ethereal Structures (`structureMiss` 0.25, Haze has 0.15); Fire + Earth `shiver` Shiver (Glare's `glare` + new **`shiver`** { chance 0.05, time 500 }: a hit that lands on the player's structure, Core included, not blocks, may stun the attacker; never in raids); Aether + Air `phantomphlegm` Phantom Phlegm (`allyDodge` 0.15, `allyHpMult` 1.15). A Crafter locked on a result without a level 2 recipe can't be upgraded (Opal's came in v88).

**Measured** (base with a Will-o'-the-wisp Core, random towers and 2 Lodges, Boiling Siege with 40% more raider HP; only 3-6 battles each, so rough): nothing added 1/4 won, Core at 12%. Skeleton with 16 damage and 4 gateways 6/6, 89%: too strong, so now 8 damage and `EL.SUMMON.onlyMax` 2: 4/4, 56%. Ghost Field tower (one extra tower) at 1500/1500 ms, speed 130, max 3: 0/8, no help; now 500/2500, `EL.GHOST` speed 200, max 5: 2/5, 25%, like Hypnosis (2/3, 27%). One extra Phantom Fire tower 4/4, 63%, like Fireball (4/4, 64%). 6 Haunted Swamps 1/4, 12%; 6 Phantom Fire tiles 1/3, 17% (placed at random, seldom walked over). Shiver 1/4, 14%; Ethereal Structures 2/4, 19%. Spirit Water and Phantom Phlegm not measured.

**Decided while building**: grabbing or enthralling a stunned minion ends the stun; hypnosis and confusion clocks run on during it. Skeleton arrows are ordinary projectiles, so element matchups count. Enemy bases have no minions, so in raids the Phantom goes for the nearest building.

**Alternates**: see v88.

**Owners**: lead: config, crafter/structures upgrade rule, index.html, scene hooks, tests, docs. base-builder: custom-elements.js, techtree.js. combat-engineer: ghosts.js, towers.js, combat.js. enemy-engineer: minions.js, summoner.js. art-director: `tile_`, tower, icons and `proj_phantomfire` of the four, `tower_ghostfield`, `tower_phantomfire`, `fx_ghost`, `fx_stun`, `fx_shiver`, `proj_bone`, `enemy_phantom`, `enemy_skeleton`, `portal_willowisp`, `portalcore_willowisp`, Will-o'-the-wisp Core look, `craft_spiritwater`, `craft_etherealstructures`, `craft_shiver`, `craft_phantomphlegm`. ui-engineer: hud.js, DevScene, LodgeScene and other texts.

## v86: each river has its own source (user, 2026-12-29)
- `EL.FLOW_SOURCES` (config.js): River and any other flowing tile: `spring` (default). Boiling River: `hotspring`. Anoxic River: `caldera`, `primordiallake`. A Water Spring no longer starts those two.
- All v21/v37/v48 flow rules stay, with "Spring" read as the river's own source (`EL.Elements.feeds(tile, river)`). A river of any kind still carries on the flow of any flowing river that touches it, so mixed chains work as before.
- No river flows into its own source, nor into a Water Spring.
- Sources count as tiles that change prices (`isDiscounter`): a Hot Spring that starts or stops a Boiling River also updates the prices around that river (v75/v76 rules).
- Base codes don't hold the flow: it is worked out by these rules when the base is built.
- Panel: "Still water: place next to a Hot Spring or flowing river to make it flow".

**Owners**: lead (config.js, elements.js, hud.js, tests, docs).

## v85: Level 2 Crafter recipes for the Fumarole Lake Core (user approved the lead's draft, 2026-12-27)
| Hot Spring + | Result | Effect (config.js, first guesses) |
|---|---|---|
| Water + Earth | `mudbath` Mud Bath | `allyRegen` 0.03 (Thermal Bath 0.02), **`allyProof`** 1 |
| Air + Water | `banya` Banya | `allySpeedMult` 1.2 (as Sauna), **`allyRateMult`** 1.2 |
| Earth + Fire | `marble` Marble | `buildingRegen` 0.02 (Travertine 0.01), **`coreRegen`** 0.005 |
| Fire + Earth | `vitriol` Vitriol | `scald` as Boiling Water, **`vitriol`** { poison 4, time 4000, miss 0.25 } |
| Aether + Fire | `phoenixelixir` Phoenix Elixir | `lastStand` 2000 (as Elixir), **`lastStandHp`** 0.3 |

- `allyProof`: burn and poison statuses don't hurt the player's own minions (home allies, every minion in a raid), nor does a Fire Ghost's trail. Tiles' direct damage (Fire, Magma) and bleeding still do.
- `allyRateMult`: time between attacks of the player's own minions divided by it (`EL.Minions.attackGap`).
- `coreRegen`: share of the Core's max HP per second, also during waves; not a wrecked Core.
- `vitriol`: goes with `scald`, on the same hits (attacks that land on the player's structures, Core included, not blocks; never in raids), by the usual poison rules.
- `lastStandHp`: health share left by `lastStand` (at least 1 HP).
- The level 2 Crafter upgrade is open to this Core again (v83 blocked it for want of recipes).

- **Measured** (level 5 Fumarole Lake Core, 5 random bases, towers, 2 Lodges, no tiles; bases that survived, average Core health left):
  w4c: none 5/5, 73%; Travertine 5/5, 81%; Marble 5/5, 100%; Boiling Water 5/5, 93%; Vitriol 5/5, 96%. w4c with 60% more raider health: none and Travertine 0/5; Marble 4/5, 33% (with `coreRegen` 0.003: 2/5, 20%); Boiling Water 5/5, 70%; Vitriol 5/5, 90%. The three minion results were not measured.

**Owners**: lead: config, the small effects (minions.js, summoner.js, structures.js), hud.js and DevScene texts, tests, docs. art-director: `craft_mudbath`, `craft_banya`, `craft_marble`, `craft_vitriol`, `craft_phoenixelixir` (64x64).

## v84: Fumarole Naiad (user, 2026-12-27)
The minion of Fumarole Lake (`fumarolenaiad`, element `sulfurlake`), for armies of a Fumarole Lake Core. HP 200, speed 42, damage 12 every 1000 ms, size 15, 35 energy, walker. In no wave yet.
- **New minion target `summoner`**: the nearest of the enemy's minions and standing Summoner's Lodges; with neither, the nearest building as 'any'. Lures still come first, as for every walker.
  - As a **raider** at home: enemy minions = the player's `state.allies`. It re-chooses every 300 ms (allies move and appear), walks to an ally by the usual pathing (breaking through what blocks it) and hits it when they touch. A building it is already hitting is left for an ally only when that one is nearer than the next Lodge.
  - In the **player's raid**: the base has no minions, so Lodges first. Fake buildings (`fakeAs`) don't count as Lodges.
  - As a **home ally** of the player: allies only fight raiders, nothing changes.
- **New minion fields** `poison` (HP/s, 0-30), `poisonTime` (ms), `poisonMiss` (chance to miss): every hit that lands on an enemy **minion** poisons it by the usual rules (strongest counts, time refreshes, flyers too). Naiad: 8, 4000, 0.25. Buildings can't be poisoned; they take its plain damage.
  Works for raiders hitting allies, allies hitting raiders, and hypnotized ones hitting raiders. A poisoned ally also misses by `poisonMiss` (Malt's poison has 0).

**Owners**: enemy-engineer: minions.js, summoner.js. art-director: `enemy_fumarolenaiad`. ui-engineer: hud.js, DevScene, LodgeScene texts. lead: config, the element's data and techtree.js (small), tests, docs.

## v83: Fumarole Lake Core (level 5) and its four recipes (user, 2026-12-27)
**Fumarole Lake Core**: `EL.CORE_TYPES_L5` gains `sulfurlake`: a level 4 **Hot Spring** Core + Fire. Portal: `EL.PORTAL_KINDS.sulfurlake` (Fumarole Portal, Fumarole Portal Base, Fumarole Portal Core); its base can place the Fumarole Lake tile, as Wheat and Stone in theirs. Its Crafter keeps Hot Spring's recipes; no level 2 recipes yet. Until there are some, its Crafter can't be upgraded (it would cost 200 Matter for nothing). Fumarole Lake + Air is open.

**Recipes** (tier 5, need a Fumarole Lake Core; entries in `custom-elements.js`, all strongVs/weakVs empty, unlock 0, minion null; prices derived as always)

| Recipe | id, name, colour | Tower | Tile (terrain, hp 80) |
|---|---|---|---|
| + Fire | `caldera` Caldera #e2571f | none | `area` 1, `dps` 24 on it, `dpsFlyers` true, `areaDps` 12 around it, **`areaDpsFlyers`** true |
| + Earth | `primordiallake` Primordial Lake #5f9e6a | none | `energy` 6, `slow` 0.4 (walkers) |
| + Water | `anoxicriver` Anoxic River #a8508c | none | `flow` true, `push` 40, `pushDir` 'flow', `pushFlyers` false; `poison` 10, `poisonTime` 3000, `poisonMiss` 0.25, walkers only. No slow, no discount |
| + Aether | `symbiont` Symbiont Spring #35c9a5 | "Symbiont Mage Tower": as the Carnivorous Plant's: `devour` 40, range 95, rate 1000, hp 300, hitsAir false | **`hypnoKeep`** true |

The user wrote "Anoxyc River"; the usual spelling is used.

**New tile fields** (terrain only, booleans, default false):
- `areaDpsFlyers`: `areaDps` hits flyers too. As before only the strongest area source counts, and it isn't added to a tile's own `dps`.
- `hypnoKeep`: a walker stepping on the tile becomes its **thrall**: `minion.thrall = tile`, `hypnoT = Infinity`. It attacks other raiders until it dies. A tile has one living thrall at a time; when it dies the next walker to step on it is taken. Raiders only, at home only, as all hypnosis (immunity from earlier hypnosis doesn't protect).
  A minion under timed hypnosis can be taken too. Bosses: `EL.HYPNO.bossKeep` ms, then free (no thrall any more), then the usual immunity.
  - A thrall hunts the nearest walker anywhere on the map (timed hypnosis: `EL.HYPNO.range`). Thralls never attack thralls (a timed-hypnotised raider still attacks anyone). Towers (Core bolt, beams, chains, plants included) and the player's allies don't aim at thralls; area effects still hurt them.
  - Removing, moving or losing the tile doesn't free its thrall.
  - **End of a wave**: when the spawn queue is empty and every living raider is a thrall for good (bosses aren't), they all die at once (ordinary kills with score), so the wave ends. Losing by time is judged as before.

- `EL.TECH_TILE_LIMITS.power.max` 80 -> 100 (Caldera's derived list price is 82).
- **Measured** (level 5 Fumarole Lake Core, random towers, 2 Lodges, 3 to 6 bases each; average Core health left): w4c: no tiles 49%, 10 Symbiont Springs 94%, 10 Calderas 90%. w4d: no tiles 79%, 4 Symbiont Springs 88%, 10 88%, 10 Calderas 93%. All were won. Ten such tiles cost most of a run's Power.
- **Alternates** (picked by the user): Primordial Lake: Sand + Hot Spring. Anoxic River: Boiling River + Fire, Steam + Hot Spring, Sunbeam + Mist. Symbiont Spring: Geyser + Fire, Sunbeam + Hot Spring. Caldera has none. Rejected: Sunbeam + Clay for Primordial Lake.

**Owners**: base-builder: custom-elements.js, techtree.js (the two fields everywhere `hypnoFlyers` is handled), elements.js / basecode.js if a list of level 5 types or flow tiles needs it. enemy-engineer: minions.js, summoner.js, waves.js (`areaDpsFlyers`, `hypnoKeep`, wave end; helper `EL.Minions.isThrall(m)`).
art-director: tiles and icons of the four (Anoxic River with straight, bend and still art like Boiling River), `tower_symbiont`, `portal_sulfurlake`, `portalcore_sulfurlake` (style for `makePortalCoreTexture` too), Fumarole Lake Core look if the generic one is poor. ui-engineer: hud.js, DevScene, other texts. lead: config, towers.js/combat.js (aiming, vine colour by element), tests, docs.

## v82: Regolith trap, hidden traps, Stone in Stone Portal Bases, Aether's tile price, Earth Golem (user, 2026-12-27)
- **Traps**: a terrain tile with `trapDamage` > 0 or the new **`trapBleed`** > 0 (HP/s, 0-20, terrain only). Each goes off once per wave or raid. They never count in minions' pathfinding.
  **In a raid every trap is invisible to the attacker until it goes off**; then it shows dimmed, as a spent one. The owner always sees their own.
- `trapBleed`: every enemy within `trapRadius` (flyers unless `trapFlyers` is false) bleeds that much per second **until it dies**: `minion.wound`, apart from the timed, stacking bleed. A second trap doesn't add up; the stronger one counts.
- **Regolith** is such a trap: `trapRange` 0 (a minion on its cell), `trapRadius` 72 (1.5 cells: the 8 cells around it), `trapBleed` 4, no direct damage. Its dust burst (4 damage, 3 s bleed, again every 1.2 s) is gone; the `burst*` fields stay for Dev Mode.
- **Meteorite** is for walkers only: `trapFlyers` false (flyers neither set it off nor are hit).
- **Stone Portal Base**: `PORTAL_KINDS.stone.elements` = `['stone']`, a map tile only, exactly as Wheat in a Farm Portal Base (key K).
- **Aether** has no tile of its own, but can be added to other tiles: the build bar and panel show that price (0.6 x 16 = 10 EP) beside the tower's, as for the other elements.
- **Rock Golem is now called Earth Golem** (id `golem` kept; older sections use the old name).

## v81: Sulfur Lake is now called Fumarole Lake (user, 2026-12-26)
Name only: the id stays `sulfurlake` (saves, base codes), and so do recipes, effects and art. Older sections below use the old name.

## v80: The Core is selected first (user, 2026-12-26)
Clicking a Core (or Enter on it) only selects it, like any structure, also with an element picked (the pick is cleared, nothing is infused). Its screen (v79) opens from the panel button or **U**: "Upgrade [U]", or "View Core [U]" when nothing is left to add. Portal Cores too. This replaces v79's opening by a click.

## v79: Cores are upgraded on their own screen (user, 2026-12-26)
Cores (the Portal Core too) no longer take elements by picking one and clicking them. **Clicking a Core** (or Enter on it, or **U** with it selected) opens the **Core screen**, built like the Crafter's.
- **Opening**: `GameScene.openCore()` selects the Core, clears the pick and any pending move, pauses the base and launches scene `Core` with `{ home }` (home = the base the player is in). `closeCore()` ends it. A picked element does nothing to a Core: the screen opens with an empty slot.
  During a wave a click only selects the Core, as for every structure. Moving still works from the panel [V] after closing. Prices, levels, types and results are unchanged.
- **Equation**: the Core's current element, locked, + an empty slot = the next Core. A level 1 Core has no element: its first term is the plain Core. The five base elements are below; those that lead nowhere are dimmed, and picking one says so. Picking the same one again empties the slot.
- **Result**: name ("Sand Core"), level and picture of that Core, the price against the Matter in store, and **what it unlocks**: the elements that can be made with that Core and not before (4 or 5 in the built-in game), each with its recipe and how it works
  in a tower and on the map. No Crafter results.
- **Upgrade** asks twice, as the Crafter's lock (it is final), then closes so the Core is seen changing. Not enough Matter, a wreck or a wave: the screen says so, everything can still be looked at.
- **Nothing left to add** (top level, or a type without a next level; a Portal Core that has its element): the screen shows the Core with what its present type unlocked, without a slot.
- **Portal Core**: first term the Portal Core, the slot takes the elements of `portalChoices`, the result is that Core with the element; unlocks = the tier 2 elements this adds, "in both bases".

**API** (base-builder, `elements.js`, all pure):
- `corePreview(scene, el)` -> `{ ok, el, result, level, matter, reason, unlocks }` for `scene.state.core` + base element `el`. `result` = element id of the next type (`null` with `reason` when it makes nothing); `matter` = price; `unlocks` = ids. Enough Matter is not judged here.
- `coreOptions(scene)` -> the base elements that lead somewhere, in `EL.ELEMENTS` order ([] when nothing is left to add).
- `coreUnlocked(scene)` -> ids the present level's type unlocked.
- `EL.Structures.coreTexture(scene, core, element, level)` -> texture key of that Core (Portal Cores too); `refreshCore` uses it.
`infuse` / `canInfuse` on a Core stay as they are; only the Core screen calls them.

**Owners**: base-builder: elements.js, structures.js. ui-engineer: `src/scenes/CoreScene.js` (new), hud.js, MenuScenes. lead: GameScene, PortalScene, main.js, index.html, docs, tests.

## v78: Level 2 Crafter recipes for the Stone Core; Plaster and Slate (user, 2026-12-26)
**Renames** (same effects): Gravel + Water, once Concrete, is **Plaster** (`plaster`); Gravel + Earth, once Bedrock, is **Slate** (`slate`). The names, ids and icons `concrete` and `bedrock` now belong to the level 2 results below.
Nothing stores a result's id (`b.craft` holds the elements), so old saves just show the new names.

| Gravel + | Result | Effect (config.js, first guesses) |
|---|---|---|
| Water + Earth | `concrete` Concrete | `buildingHpMult` 1.35 (Plaster 1.2) |
| Air + Water | `lightconcrete` Light Concrete | Pumice's `allySpeedMult` 1.3 and `allyHpMult` 0.85, and **`allySteady`** 1 |
| Earth + Earth | `bedrock` Bedrock | `coreHpMult` 1.7 (Slate 1.4) |
| Fire + Air | `burningash` Burning Ash | **`ash`** { radius 96, dps 10, time 4000, push 110 } |
| Aether + Earth | `earthrunestone` Earth Runestone | `allyHpMult` 1.35 (Runestone 1.2) |

- **`allySteady`**: the player's own minions, at home and in raids, can't be slowed (tower hits and tiles) or blinded (tiles, auras). Holding (Kelp Farm, plants), pushes, hypnosis and confusion still work on them. Raiders are not affected.
- **`ash`**: when one of the player's structures (Core included) or element blocks is brought to 0 HP, every raider within `radius` px of its centre, flyers included, starts burning (`burnArea`) and is then pushed `push` px away (`pushAway`, bosses half).
  It happens again after it has been repaired. Player bases only, never in a raid; selling or removing does nothing. It replaces Slag's effect (one result works at a time).

- **Measured** (Stone Core, random towers near the Core, 2 Lodges, no tiles; average Core health left, share of the full bar): Boiling Siege, 12 bases: none 70%, Burning Ash 87%, Concrete 90%, Bedrock 81%. Grand Convergence, 6 bases: 75%, 81%, 83%, 84%. None stands out.

**Owners**: base-builder: structures.js (`ash`). enemy-engineer: minions.js, summoner.js (`allySteady`; helper `EL.Minions.steady(scene, m)`). lead: config, the slow in combat.js, tests, docs. ui-engineer: hud.js, DevScene, CrafterScene.
art-director: `craft_plaster`, `craft_slate`, `craft_lightconcrete`, `craft_burningash`, `craft_earthrunestone` (64x64), `fx_ash` (192x192). The old Concrete and Bedrock icons stay for the new results.

## v77: Stone Core (level 5), its four recipes, Stone Golem, new Sand and Rock Golems (user, 2026-12-26)
**Stone Core**: `EL.CORE_TYPES_L5 = ['farm', 'stone']`. A level 4 **Gravel** Core + Earth. Its Portal is a Stone Portal (`EL.PORTAL_KINDS.stone`, no extra element); the Portal Core may take Earth or Fire.
Its Crafter keeps Gravel's recipes; its level 2 recipes came in v78.

**Recipes** (tier 5, need a Stone Core; alternates picked by the user: Limestone = Earth + Water Purifier or Mud + Gravel, Magma = Earth + Coal, Meteorite = Earth + Regolith; rejected: Sand + Gravel for Magma, Grass + Gravel for Meteorite; Stone + Air is still open). Entries in `custom-elements.js` (base-builder); prices are derived as always.

| Recipe | id, name | Tower | Tile |
|---|---|---|---|
| Stone + Water | `limestone` Limestone | "Limestone Mage Tower": damage 16, range 165, rate 1300, projSpeed 380, splash 60, **filter 0.35, filterTime 4000**, hp 320, hitsAir false | block "Limestone Block": hp 320, **`mend` 4** |
| Stone + Fire | `lava` **Magma** | "Magma Mage Tower": damage 95, range 165, rate 2600, projSpeed 300, burn 14, burnTime 4000, no splash, hp 340, hitsAir false | terrain "Magma Pool": **dps 36**, dpsMult { water 0.5, air 1.5, other 1 }, dpsFlyers true (Fire: 12) |
| Stone + Earth | `metalore` Metal Ore | none | block "Metal Ore": hp 400, **`selfShield` 200** |
| Stone + Aether | `meteorite` Meteorite | none | terrain "Meteorite", trap: `trapRange` 72, `trapDamage` 300, `trapRadius` 100, `trapFlyers` true, **`trapScatter` 1** |

The id is `lava` because `magma` is on techtree's RETIRED list (old browser saves). Colours: limestone #d9d0b4, lava #ff5a1f, metalore #8a94a6, meteorite #6f5a86. strongVs/weakVs: limestone fire/air, lava air/water.

**New tile fields** (blocks: `mend`, `selfShield`; terrain traps: `trapScatter`); limits in `EL.TECH_TILE_LIMITS`; default 0.
- `mend`: every living, not wrecked block with it gives that HP/s to each living, not wrecked structure and block touching it edge to edge (Core and other Limestone included), in both phases, up to max HP. Only the best one counts, they don't add up. Also in raid bases.
- `selfShield`: the block itself has this much shield, by the rules of `refreshShields` (refilled between waves, also in raid bases). Stone still shields structures only.
- `trapScatter`: when the trap goes off (once per wave, as Geyser) the landing cell is drawn at random from the cells up to that far away, its own included. `EL.METEOR.delay` ms later everything within `trapRadius` of that cell's centre takes `trapDamage`. The spot is marked meanwhile. Nothing may land after the wave or raid is over.

**Minions**
| Minion | Before | Now |
|---|---|---|
| Rock Golem (Earth) | hp 230, speed 25, dmg 32 / 1200 ms, towers, 30 energy | hp 75, speed 36, dmg 12 / 900 ms, any target, 10 energy (Tide Slime: 60, 42, 10 / 800, any, 10) |
| Sand Golem | hp 130, speed 38, dmg 20 / 1000 ms, towers, 20 energy | hp 65, rest as before, **`split` 3, `splitHp` 0.35, `splitDamage` 0.35** |
| Stone Golem (new, `stonegolem`, element `stone`) | - | hp 360, speed 25, dmg 36 / 1200 ms, towers ('defense'), size 21, 40 energy, score 40 |

- **New minion fields** `split` (0-6, default 0), `splitHp`, `splitDamage` (0.05-1, default 0.3): when it dies in any way (not when it escapes, retreats or is removed), that many small ones of the same type appear around the spot: health = share of the parent's **max** HP,
  damage share likewise, size and speed by `EL.SPLIT`. Small ones never split, give no score (kills neither) and keep the parent's target rule. Works for raiders, home allies and the player's minions in raids (`dmgMul`, health and speed bonuses carry over). Not in the Lodge list: they are no type of their own.
- A wave or raid isn't over while small ones live. They are free: no energy.

**Waves** (golem counts changed so each wave keeps its difficulty): w2b 1 to 3 Rock Golems, w3d 1 to 2; Stone Golems replace Rock Golems in w4a (3 to 2), w4c (3 to 2), w4d (2 to 1). w3b and w3c keep their Sand Golems.
Same seeded random bases (random towers and spots near the Core, 2 Lodges, no tiles) in the version before and after; Core survived / runs, average Core health left:

| Wave | Before | After |
|---|---|---|
| w2b | 12/12, 90% | 12/12, 82% |
| w3b | 14/14, 96% | 14/14, 97% |
| w3c | 14/16, 69% | 15/16, 73% |
| w3d | 16/16, 91% | 16/16, 87% |
| w4a | 10/15, 56% | 10/15, 49% |
| w4c | 6/15, 27% | 5/14, 24% |
| w4d | 3/15, 16% | 4/15, 13% |

Raids with random deployments (full destruction): Brook Watch and Cinder Farmstead stay sure wins; Quarry Hold with a Gravel Core (started as Earth) 22/25 before, 31/50 now (its old tanks are gone), with a Stone Core 23/25.

**Owners**: base-builder: custom-elements.js (4 elements, the Sand and Stone minions), techtree.js (new tile and minion fields), structures.js (`mend`, `selfShield`). enemy-engineer: minions.js, summoner.js, waves.js (`split`, `trapScatter`).
art-director: towers `tower_limestone`, `tower_lava`; tiles and icons of the four elements; `enemy_stonegolem` (and a lighter, crumbly Sand Golem and a smaller rounder Rock Golem if the present art says "tank"); `portal_stone`, `portalcore_stone` (style for `makePortalCoreTexture` too); `fx_meteor`, `fx_meteormark`.
ui-engineer: hud.js, DevScene, LodgeScene texts and editor fields. lead: config, waves balance, tests, docs.

## v75/v76: Making, moving or removing a discount tile re-prices the tiles around it (user, 2026-12-26)
When the player moves, merges, combines onto, removes or puts into a tower a tile that is a discount source (or a River), every other tile whose price changes is set to its new price and the difference is paid or given back in one sum. Refused when it can't be paid.
- `EL.Elements.repricePlan(scene, gone, add)` tries the new layout without changing anything (River flow included). `movePlan`, `gonePlan`, `combineAround` and `planTower().total` use it for the previews and the real action, so they always agree.
- v76: making a new discount tile (placing, combining or merging) re-prices the tiles around it the same way (`placeAround`, `combineAround`, `movePlan`).
- Not re-priced: when discount tiles are destroyed in a wave. Infused towers keep their price.

## v74: Base minions follow the first element; moved tiles are re-priced (user, 2026-12-26)
**Minions**: of the five base minions, a Core allows only that of the element it started with, at every level. Compound minions are unchanged. (`EL.Summoner.lineage(level, el, core)`; the Portal Core's element adds its own base minion in both bases, also in raids and after the Portal is sold: `canUse` and `cleanArmy` need the scene for that.)

**Moving a tile** to another cell charges the Power it would have cost there minus what was paid, and gives Power back when it would have been cheaper there. Refused with "Not enough power" when it can't be paid; `spentPower` becomes the new price, so selling refunds that.
- `tile.steps` keeps every purchase in the tile ([element, result]); `EL.Elements.movePrice(scene, tile, c, r, onto)` asks their prices again at the new cell (the moved tile's own discount never counts). Tiles without steps (raid bases) never change price.
- Merging a tile into another applies the same difference to the moved tile. Dragging into a tower already charges the tower's price minus what was paid.
- Structures and infused towers move free, as before. Moving a discount tile re-prices the tiles around it since v75.

## v73: An element for the Portal Core (user, 2026-12-26)
**Limits** of the secondary base: 2 Mage Towers, 2 Cisterns, 2 Generators, 3 Conduits (Lodge stays 1).

**The Portal Core takes one base element**, picked and clicked like on a level 1 Core. It costs `EL.PORTAL_BASE.elementMatter` (80) of the secondary base's Matter, no Power, and is final. The Portal Core stays level 1 with the same limits, HP and art size.
- Only base elements in the full recipe of the main Core's type: `EL.Tech.ancestry(home.state.core.element)`. A Farm Core gives Earth or Aether.
- **In the secondary base** the tier 2 elements with that base element in their recipe can then be made, in towers and on the map, by every usual way (add, combine, drag). Nothing of tier 3 or above. Wheat still cannot be combined or go in towers.
- **In the main base** the same tier 2 elements are allowed too, on top of the Core's own four (v72). An Earth-started Farm Core that picks Earth gains nothing at home; picking Aether adds Sunbeam, Water Spring and Mirage.
- The unlock stays for the rest of the run, also when the Portal is wrecked or sold (the secondary base is kept then).
- Base codes and raid layouts: no change needed (loading uses the wider rule, which covers these).

**API** (`EL.Elements`, base-builder): `portalChoices(scene)` array of base element ids allowed for the Portal Core (either scene); `portalElement(scene)` its chosen element or null (either scene; the main scene reaches it by `scene.portalBase.state.core`, the secondary one by its own state).
`plan / canInfuse / infuse` on the Portal Core return and apply `{ target, d, matter }` without raising its level. `allowed(scene, el)` holds the new rules for both scenes. Reasons:
"Give the Portal Core an element first"; "Only two-element recipes with Earth can be made here"; "Choose Earth or Aether for this Core"; "This Core already has Earth"; in the main base with a Portal kind, when it would help: "Needs a Core that started as Fire or Aether, or Aether in your Portal Base".
**Look** (art-director): `EL.makePortalCoreTexture(scene, baseKey, el)` returns the key `<baseKey>_<el>` (made once): the Portal Core picture with the element's colour and symbol in it. structures.js uses it once an element is chosen.

## v72: Tier 2 depends on the Core's first element only (user, 2026-12-26)
A tier 2 element is allowed only if its recipe contains the base element the Core **started with** (`coreLine(core)[0]`), at every Core level: four tier 2 elements per Core. Before, level 3 also opened those of its second base element, and
level 4 of its third. Tier 3+ rules, Core upgrades and Lodge minions are unchanged. This replaces the tier 2 part of v17 and v28.
Loading (saves, base codes, raid bases) uses `allowedFor(core, el, true)`, the old wider rule, so existing bases lose nothing.

## v71: Hypnotic Flower Field, devouring Carnivorous tower (user, 2026-12-25)
**Flower Field** no longer blinds. It hypnotises every enemy within its area, flyers too: tile `area` 3, `hypno` 2000, new tile number `hypnoPause` 8000 (ms after it ends before a tile with a pause can catch the same enemy again; other hypnosis ignores it), new tile boolean `hypnoFlyers` true (default false: Hypnosis tiles stay walkers only); `blind` 0, `blindFlyers` false.
The usual rules hold (`EL.HYPNO`: 3 s immunity afterwards, bosses half the time, nobody hypnotised in raids).

Measured as in v70 (Mist about 43%): with the usual 3 s immunity alone 2 s prevents 75% of structure damage and 0.75 s 47%; 2 s with the 8 s pause 48%, and enemies really reach and hit each other.

**Alternate recipes** (user-approved): Flower Field = Earth + Tree, Dust + Wheat, Grass + Pollen; Kelp Farm = Mud + Wheat, Grass + Moss; Carnivorous = Grass + Wheat (tile). Rejected: Earth + Overgrowth for Kelp Farm.

**Carnivorous Plant Field** also gets a tower, "Carnivorous Plant Mage Tower" (`tower_carnivorous`). It is made on an Aether tower by moving a Farm tile onto it (Farm has no tower; same rule as Sulfur).
New tower number `devour` (HP per second, 0 = off; `EL.TECH_LIMITS.devour`). Values: `devour` 40, `range` 95 (two cells, as Sand), `rate` 1000, `hp` 300, `hitsAir` false (walkers only; user, 2026-12-25), no other effect.
- A tower with `devour` > 0 fires nothing. It grabs one enemy in range (usual target choice: closest to the Core), never one that is already grabbed by another tower or is under spawn protection (`safeT` > 0).
- A grabbed enemy stays where it is, cannot move, attack, steal, flee or be pushed, and loses `devour` HP per second until it dies. So time to kill = health / devour.
- **It always dies**: healing and regeneration don't help while grabbed, dodging, guarding (Balloon-style `guard`), filter, resistances and match-ups don't change devour damage. Bosses can be grabbed too. Other towers may still hit it, which ends it sooner.
- The tower keeps that one target until it is dead, whatever the distance; then it pauses `rate` ms. The only release: the tower is destroyed, wrecked, sold, moved or no longer a devour tower. Then the enemy walks on with the health it has left.
- `b.dmgMult` (Blowtorch) multiplies `devour`; `b.rangeMult` (Nebula) the grab range. No tower-level scaling of its own.
- Works in raids against the player's minions as in defence.
- API, enemy-engineer (minions.js): `EL.Minions.grab(scene, e, b)` true/false, sets `e.grabbedBy = b` and cancels hypnosis, stick, blind wandering and shoves; `EL.Minions.release(e)`; `EL.Minions.devour(scene, e, amount)` removes `amount` HP from a grabbed minion past every
  defence, undoing any healing since the last call, and kills it through the normal death path. `update` releases by itself when `grabbedBy` is no longer standing (`EL.Structures.isUp`) or its form has no `devour`.
- API, combat-engineer (towers.js): `stats().devour`, `devourTick(scene, b, st, dt)` with `b.devourTarget`, and thorny vines drawn from the tower to the prey (Graphics, like `beamLine`), hidden and cleaned up as beams are.

## v70: Level 2 Crafter, Farm's own elements, calmer Crafting tab (user, 2026-12-25)
**Dev Mode, Crafting tab**: recipe cards are hidden until a Core is clicked; then only that Core's cards show (also while one of its recipes is selected).

**Level 2 Crafter** (Core 5, 200 Matter): a third element can be added to the recipe. Order matters: base + second element is a level 1 result,
and its `plus` list in `EL.CRAFTS` says which third elements work and what they make. A combination that is not listed makes nothing and cannot be locked.
- State: `b.craft = { el, locked, el2, locked2 }`. The second and third element can be locked together, or the third later: a result locked at level 1 stays locked and
  working after the upgrade, and the third slot is then free. Locking the third element replaces the level 1 result by the new one. Only selling the Crafter removes either.
- `EL.Crafter`: `canThird(scene)` (level 2 Crafter), `pick(scene, el)` (second), `pickThird(scene, el)`, `third(scene)` (element id or null), `first(scene)` (level 1 recipe or null),
  `choice(scene)` (the recipe the picked elements make, null when they make nothing), `active(scene)` (the working recipe), `isLocked(scene)` (something works),
  `isFull(scene)` (nothing left to lock). Everything that reads effects keeps using `value`.

| Wheat + | Result | Effect |
|---|---|---|
| Water + Fire | Bread | Flour's regeneration, 4% per second instead of 2% (`allyRegen` 0.04) |
| Air + Earth | Straw-bale | Straw's +20% building health, and buildings regain 1% per second, also in waves (`buildingRegen` 0.01; as Travertine: not the Core, not blocks) |
| Earth + Earth | Homestead | `homestead` { energy 1.2, hp 1.3 }: the player's Lodges are Homesteads. 20% more energy (below Manna Bread, which does nothing else) from each Lodge (raids and defence, before tiles), 30% more Lodge health. Adobe's block health stays |
| Fire + Water | Ale | Malt: 12 s, +60% speed, +75% damage; the price afterwards is the same |
| Aether + Fire | Manna Bread | Manna, +40% energy instead of +25% (`energyMult` 1.4) |

- **Homestead**: same building in another look (place, level, wreck state stay; `b.homestead` flag kept by `applyCraftFlags`; kind and type stay `lodge`); name "Homestead", texture `homestead`. Never in a raid base.
  Walkers can't cross it: true for every building already (they go around or smash through); it must be tested, not added.

**Farm recipes** (tier 5 compounds, only tiles, no tower or minion; need a Farm Core): terrain. Prices are derived from the recipe as for every compound: 34 / 35 / 36 / 38 EP.
| Recipe | Element | Tile |
|---|---|---|
| Farm + Earth | `latifund` Latifund | `energy` 8, `energyBoost` 0.5, `energyBoostRadius` 2: other tiles within 2 cells (Chebyshev) that grow energy give 50% more; several Latifunds do not add up |
| Farm + Air | `flowerfield` Flower Field | `area` 3, `blind` 1000, `blindFlyers` |
| Farm + Water | `kelpfarm` Kelp Farm | `slow` 0.5, `stick` 2000, `stickChance` 0.5: chance, once per step onto the tile, that a walker is held in place |
| Farm + Aether | `carnivorous` Carnivorous Plant Field | `dps` 18, `slow` 0.3 (walkers) |

- **Measured** (level 4 waves, 4 towers, structure damage prevented): 14 spread tiles: Flower Field 58% at 1.5 s, 48% at 1 s (chosen), Mist 43%. Closed ring of 52: Carnivorous 28%, Sunbeam 22%, Boiling River 15%.
  Walkers path around damaging tiles when they can, so Carnivorous fields only work without gaps. Kelp was set by crossing time (about 40% more delay than Mud); slowing tiles hardly change damage in these waves.
- **New tile fields**: `energyBoost` (0-2), `energyBoostRadius` (0-4), `stick` (ms, 0-5000), `stickChance` (0-1).
- **Energy cap**: `tileEnergyCap` 90 limits the tiles' own energy as before; the extra from Latifunds comes on top, at most `EL.SUMMON.energyBoostCap` 45.
- **Held** (`stick`): a walker can't move for that time but still attacks what it reaches; then 3 s immune (`EL.STICK`); bosses 40% of the time. Knockback and drift still move it. In a raid the enemy's tiles do it to the player's minions.

**Owners**: base-builder: structures.js, custom-elements.js, techtree.js. enemy-engineer: minions.js, summoner.js. ui-engineer: hud.js, CrafterScene, DevScene, LodgeScene, RecipeScene.
art-director: `craft_bread`, `craft_strawbale`, `craft_homestead`, `craft_ale`, `craft_mannabread`, `homestead` (96x96), tiles and icons of the four elements, `fx_stick`.
lead: config, crafter.js, balance, docs.

## v69: Gas Cores get the Crafter; the Wizard's Library is gone (user, 2026-12-24)
Last Core converted (rules: v65). `EL.CRAFTS.gas`. The Library, its research screen, `EL.Research`, `EL.RESEARCH`, the R key and the separate 1x1 Sky Cistern (key J) are removed.

| Gas + | Result | `effect` | Rule |
|---|---|---|---|
| Water | Aerosol | `skyCistern` 0.6 | While it is active, EVERY Cistern of the player is a Sky Cistern, in place: same 2x2 tiles, level, limit, price and HP, 60% of the storage (90 per level instead of 150). It floats: walkers neither target nor hit it and walk under it; flyers (thieves too) still reach it. New Cisterns are built as Sky Cisterns. When it stops (Crafter sold) they are normal Cisterns again. User: a full replacement, not a second storage structure |
| Air | Tailwind | `allySpeedMult` 1.2 | The player's minions are 20% faster, at home and in raids (the old Light Feet) |
| Earth | Firedamp | `deathPush` 1 | A structure of the player's (not a block) that is destroyed or wrecked blasts enemy minions within 2 cells away (the old Volatile Materials; `EL.VOLATILE`) |
| Fire | Blowtorch | `towerDamageMult` 1.1 | The player's Mage Towers deal 10% more damage: hits, splash, chains, beams and auras. Not burn, bleed or poison over time, not the Core's bolt, never the towers of a raid base |
| Aether | Nebula | `towerRangeMult` 1.1 | The player's Mage Towers have 10% more range (not a `minRange`, not the Core's bolt, never the towers of a raid base) |

- **Flags on structures** (base-builder keeps them right; everybody else only reads them): `b.floating` on Cisterns (true / false); `b.dmgMult` and `b.rangeMult` on
  Mage Towers (1 without a result). Set on place and in the function `EL.Crafter.changed` already calls (`applyHpResearch`); both bases, never in a raid.
- Sky Cisterns alone can't hold a base: once every other building is wrecked the wave ends, and a floating Cistern doesn't earn the survival star.
- A Cistern whose storage shrinks does not destroy Matter: as before, Matter above the cap stays and only new Matter is limited.
- A Mage Tower's shown damage and range, and its range ring, include the result.
- The Crafter is only buildable when the Core's type has recipes (`EL.Crafter.craft(scene)`); `EL.Crafter.slot` is gone. The K slot is always the Crafter.
- The raid base Mirage Citadel has a Crafter where its Library stood.
- Old saves and base codes that hold a `library` or `skycistern` must still load: the structure is skipped.

**Owners**: base-builder: structures.js, save.js, basecode.js. enemy-engineer: minions.js, summoner.js. combat-engineer: towers.js, combat.js. ui-engineer: hud.js, DevScene,
MenuScenes, LodgeScene, CrafterScene. art-director: `skycistern` redrawn 2x2, `craft_aerosol`, `craft_tailwind`, `craft_firedamp`, `craft_blowtorch`, `craft_nebula`; the `library` texture goes.
lead: config, crafter.js, GameScene, PortalScene, main, index.html, removing research.js and ResearchScene.js, docs.

## v68: Shimmerpool Cores get the Crafter (user approved the lead's draft with changes, 2026-12-24)
Fourth Core converted (rules: v65). `EL.CRAFTS.shimmerpool`; the Shimmerpool research (Illusionism, Confusing Architecture, Psychic Energy) is removed. Only Gas still has the Library.

| Shimmerpool + | Result | `effect` | Rule |
|---|---|---|---|
| Water | Moonwater | `conduitPowerMult` 1.2 | The player's Conduits grant 20% more Power, standing ones too when the result is locked. When it stops (Crafter sold), the extra is taken back like a sold Conduit's Power (missing Power becomes debt), so selling and rebuilding never gains anything |
| Air | Haze | `structureMiss` 0.15 | Enemy minions miss 15% of their attacks on the player's structures and blocks (the old Confusing Architecture) |
| Earth | Opal | `shieldShare` 0.15 | The player's structures (Core included, not blocks) have a shield of 15% of their max HP, refilled between waves; adds to Stone block shields |
| Fire | Glare | `glare` { chance, time } | When an enemy minion's attack on a player's structure (Core included, not blocks) lands, it has a `chance` to be blinded for `time` ms, by the normal blindness rules: 3 s of immunity afterwards, bosses 40% of the time |
| Aether | Phantom Plasma | `allyDodge` 0.15 | The player's minions dodge 15% more hits, at home and in raids (the old Illusionism) |

**Glare's balance** (user: not too powerful, a chance only): the lead measures it in waves; it should save about as much structure damage as Haze, not more. Structure damage prevented over the six
level 3-4 waves against the same 4-tower base (12 seeded runs per wave): Haze 9%, Glare at 5% / 0.5 s 10% (chosen), 3% / 1 s 11%, 5% / 1 s 15%. In separate, smaller runs: 10% / 1.5 s 29%, 20% / 1.5 s 39%,
always / 2 s (the first draft) 66%. Lost hits count for more than blind time because a blinded minion walks off, stays in tower range and has to come back.

**Owners**: base-builder: structures.js (Moonwater, Opal). enemy-engineer: minions.js (Haze, Glare, Phantom Plasma). ui-engineer: hud.js, DevScene. art-director:
`craft_moonwater`, `craft_haze`, `craft_opal`, `craft_glare`, `craft_phantomplasma`, `fx_glare`. lead: config, Glare's numbers, docs.

## v67: Hot Spring Cores get the Crafter (user approved the lead's draft, 2026-12-24)
Third Core converted (rules: v65). `EL.CRAFTS.hotspring`; the Hot Spring research (Abundant Life, Healing Springs, Renewed energies) is removed.

| Hot Spring + | Result | `effect` | Rule |
|---|---|---|---|
| Water | Thermal Bath | `allyRegen` 0.02 | The player's minions regain 2% of max HP per second, at home and in raids, like Flour (user, replaces healing on enemy deaths) |
| Air | Sauna | `allySpeedMult` 1.2 | The player's minions are 20% faster, at home and in raids |
| Earth | Travertine | `buildingRegen` 0.01 | The player's structures regain 1% of max HP per second, also during waves. Not the Core, not element blocks, not wrecks |
| Fire | Boiling Water | `scald` { dps 6, time 3000 } | An enemy minion that hits one of the player's structures (Core included, not element blocks) burns: a normal burn (v66 rules). A missed attack does nothing |
| Aether | Elixir | `lastStand` 2000 | Each of the player's minions survives its first deadly damage with 1 HP, once per minion, at home and in raids, whatever the damage came from (hits, burns, poison, guarding). Then no damage reaches it for 2 s (`lastStand` in ms; user) |

The burn and "not the Core" (like the old Natural materials) are the lead's first guesses.

**Owners**: base-builder: structures.js (Travertine). enemy-engineer: minions.js, summoner.js (Boiling Water, Elixir). ui-engineer: hud.js, DevScene.
art-director: `craft_thermalbath`, `craft_sauna`, `craft_travertine`, `craft_boilingwater`, `craft_elixir`, `fx_elixir`. lead: config, docs.

## v66: Gravel Cores get the Crafter (user's request, 2026-12-24)
Second Core converted (rules: v65). `EL.CRAFTS.gravel`; the Gravel research (Strong materials, Sturdy defenses, Robust minions) is removed (Sturdy defenses has no successor).

| Gravel + | Result | `effect` | Rule |
|---|---|---|---|
| Water | Concrete | `buildingHpMult` 1.2 | The player's structures (towers and Cores included, not element blocks): +20% max HP, like Straw |
| Air | Pumice | `allySpeedMult` 1.3, `allyHpMult` 0.85 | The player's minions, at home and in raids: 30% faster, 15% less health |
| Earth | Bedrock | `coreHpMult` 1.4 | The player's Core only: +40% max HP |
| Fire | Slag | `slag` | See below |
| Aether | Runestone | `allyHpMult` 1.2 | The player's minions, at home and in raids: +20% health |

**Slag** (`{ radius, dps, time }`): when one of the player's element blocks is brought to 0 HP by minions, every raider within `radius` px of its centre, flyers included, burns with
`dps` damage per second for `time` ms: a normal burn (fire matchup; a stronger burn already on it stays; the longer time wins). Not on selling, moving, combining or removing a
block. A block burns again after it has been repaired. Player bases only. The user's other effect numbers are as given; Concrete's 20% and Slag's are first guesses.

**Owners**: base-builder: structures.js. enemy-engineer: summoner.js, minions.js (burn helper). ui-engineer: hud.js, DevScene. art-director: `craft_concrete`,
`craft_pumice`, `craft_bedrock`, `craft_slag`, `craft_runestone`, `fx_slag`. lead: config, docs.

## v65: The Crafter replaces the Library, one Core at a time (user's request, 2026-12-24)
The Library's role goes to the Crafter. Each level 4 Core type gets five Crafter results (its element + each base element), designed one Core at a time.
**Converted so far: Wheat** (`EL.CRAFTS.wheat`, the five results of v64, unchanged). A level 4 type without an `EL.CRAFTS` entry keeps the Wizard's Library and its
research until its recipes exist; when the last one is converted, the Library and EL.Research can be deleted.

- **One or the other.** The Crafter is a main base structure from a level 4 Core (limit 1, never in the secondary base). A Core with recipes can build the Crafter and not the
  Library; a Core without can build the Library and not the Crafter. `EL.Crafter.slot(scene)` = 'crafter' or 'library' says which one the K slot of the build bar
  holds ('crafter' below Core 4). A level 5 Core keeps the recipes of its level 4 type (Farm: Wheat's).
- **Same rules as v64** for picking, locking, selling and the effects (both bases and raids). New: locking only between waves; not while the Crafter is wrecked. A wrecked
  Crafter keeps its result working, as finished research did; sold (or removed), the result is lost.
- **Secondary base**: no Crafter for now (user). Wheat as a map tile stays.
- **Removed** (user): all Wheat research (Abundant food, An apple a day, Natural materials) and all Farm research (An apple a day level 2, Homestead). Homesteads leave the
  game: rules, energy arrays, picture, texts.
- To convert the next Core: add `EL.CRAFTS[<type>]`, delete `EL.RESEARCH[<type>]`, draw its `craft_<id>` icons, write any new effect.

**Owners**: lead: config, crafter.js, GameScene, PortalScene, summoner.js and textures.js (Homestead removal only). base-builder: structures.js, research.js.
ui-engineer: hud.js, CrafterScene, LodgeScene, ResearchScene, DevScene.

## v64: Core-specific Portals, Wheat in the Farm base, the Crafter works (user's request, 2026-12-24)
**Portals follow the Core.** `EL.PORTAL_KINDS[<main Core element>]` says which Portal a Core has: a Farm Core has the **Farm Portal** (name, picture, name of
its base, Portal Core picture, extra elements, craft recipes). `EL.Crafter.kind(scene)` returns the entry (any scene), or null: then it is the plain
Elemental Portal of v63, with the base elements only and a Crafter that has nothing to make. The limits of `EL.PORTAL_BASE` stay common to all kinds.

**Wheat in the Farm base** (`kind.elements`): a sixth element in the build bar (key **J**), placed directly as a map tile at Wheat's own tile price. It cannot be
combined with anything on the map, dragged onto towers or used to make compounds.

**The Crafter** (`src/crafter.js`, key **C** or the panel button opens the screen `EL.CrafterScene`, key 'Crafter'): the first element is fixed (Wheat), the
second slot takes any of the five base elements. Picking one shows the result and what it does; the player can change it freely until they **lock** it.
Only a locked result works. Locking is free and final; selling the Crafter removes the result, and a new Crafter starts empty (lead's choice).
The result works for the whole run, main base, secondary base and raids, as long as the Crafter stands, whether or not the Portal does.

| Wheat + | Result | `effect` | Rule |
|---|---|---|---|
| Water | Flour | `allyRegen` 0.02 | The player's minions regain 2% of max HP per second (adds to An apple a day) |
| Air | Straw | `buildingHpMult` 1.2 | The player's buildings, Cores and towers included, not element blocks: +20% max HP |
| Earth | Adobe | `blockHpMult` 1.6 | The player's element blocks: +60% max HP (a 1 HP Mirror stays at 1) |
| Fire | Malt | `malt` | See below |
| Aether | Manna | `energyMult` 1.25 | +25% Summoner energy, at home and in raids (tile energy included, like the research) |

Numbers are first guesses. **Malt**: the boost lasts `time` ms from the player's first summon of the wave or raid: minions alive in it move and hit harder
(`speed`, `damage`). When it ends, every minion that had it is blind and poisoned for `after` ms (`poison` = share of max HP per second). Minions summoned
later get neither. Blindness works as for raiders (they lose their way and their targets).

**API** (`EL.Crafter`, by the lead): `kind(scene)`, `recipes(scene)` (array of `{ with, id, name, icon, desc, effect }`), `base(scene)`, `get(scene)` (the standing
Crafter of the run or null), `choice(scene)`, `pick(scene, el)`, `lock(scene)` (true or a reason), `isLocked(scene)`, `active(scene)` (locked recipe or null),
`value(scene, key, fallback)` (effect number of the active result; 0-cost to call), `changed(scene)` (re-applies building HP in both bases). All accept
the main scene, the secondary base's scene, a raid scene, or `{ state }` of the main base.

**Owners**: base-builder: structures.js, elements.js. enemy-engineer: summoner.js, minions.js. ui-engineer: hud.js, `src/scenes/CrafterScene.js` (new), RecipeScene,
MenuScenes. art-director: `portal_farm`, `portalcore_farm`, `craft_flour`, `craft_straw`, `craft_adobe`, `craft_malt`, `craft_manna`, `fx_malt`. lead: config,
crafter.js, GameScene, PortalScene, main, index.html, README.

## v63: Secondary bases through the Elemental Portal (user's request, 2026-12-24)
The Elemental Portal opens a **secondary base** with a special Core, the **Portal Core**, that is also the Portal back to the main base. User's answers:
**no waves there for now**, and **its own Matter and Power**.

**Data** (`config.js`): `EL.STRUCTURES.portalcore` (kind `core`, 4x4, one level), `EL.STRUCTURES.crafter` (kind `crafter`, 2x2, no function yet) and
`EL.PORTAL_BASE` = what every secondary base has in common at each level (only level 1 exists): `structures` (its build bar), `elements` (the base five),
`limits`. Later kinds of secondary base add to this table. Level 1 limits (user): 1 Mage Tower, 1 Cistern, 1 Generator, 1 Lodge, 2 Conduits, 1 Crafter,
all at most level 1. Prices of the usual structures are the same; Crafter price, HP and Portal Core numbers are first guesses.

**Rules**
- `scene.isPortal` is true in the secondary base (`EL.PortalScene`, key 'Portal', extends `EL.GameScene`; `scene.home` = the main GameScene). All rules read
  `scene.state` as usual, so Matter, Power, limits and tiles are separate. Research of the main base does not apply there.
- `scene.usePortal()` goes through, in both directions (key **E**, the info panel button, and in the secondary base also the top bar button);
  `scene.portalReason()` = '' or why not (no Portal, wrecked, wave running). It is created on the first visit and kept until the run ends.
- Selling the Portal keeps the secondary base; a new Portal leads to the same one.
- Both bases keep producing Matter in whichever one the player is (the secondary one only while the Portal stands and the game is not paused or raiding).
- The Portal Core cannot be upgraded, infused, sold or lost for now. Compounds cannot be made there (they need a level 2 Core).
- No waves (Space, N), raids (L) or research (R) there: a short message says so.
- The Crafter exists only in secondary bases; the Library, Sky Cistern and Portal only in the main base. Base codes and raid layouts refuse `crafter` and
  `portalcore`.
- Lost with the run, like everything else in a run (the game saves records only).

**Owners**: base-builder: structures.js, elements.js, basecode.js. ui-engineer: hud.js, RecipeScene, MenuScenes. art-director: `portalcore` (192x192), `crafter` (96x96),
`ground_portal`. lead: config numbers, PortalScene, GameScene, view, main, index.html.

## v62: Peasant, the Farm minion (user's request, 2026-12-24)
"A tanky minion that can absorb the damage that nearby friendly minions around it take."

`farm.minion` = `{ id: 'peasant', name: 'Peasant', target: 'any', flying: false, boss: false, hp: 360, speed: 40, damage: 8, rate: 1100, size: 17,
score: 40, steal: 0, summonCost: 35, evade: 0, group: 1, dodge: 0, guard: 1, guardRadius: 96 }`. Numbers are first guesses. Only a Farm Core can summon it.

**New minion fields** (Dev Mode editable): **`guard`** 0-1 = share of the damage taken by friendly minions within **`guardRadius`** px (0-240) that this
minion takes instead (1 = all of it).

**Rules**
- Works on both sides: raiders guard raiders (`EL.Minions.damage`), home allies guard allies (`EL.Summoner.damageAlly`), in raids and at home.
- Every kind of damage counts (hits, splash, burn, bleed, poison, tiles, thorns). Dodges and misses are rolled before, on the original target; the
  damage is worked out for the original target (matchups, filter) and moved as is: the guard's own filter does not raise it again.
- Only the nearest living guard in range takes it. A guard never takes damage for another guard, so nothing chains.
- A guard takes no more than its HP left; the rest hits the original target.
- Only damage moves; slow, blind, burn and other effects stay on the target. A hypnotised minion neither guards nor is guarded.
- When it absorbs, a small `fx_guard` pulse shows on the guard, at most once per 300 ms per guard.

**Owners**: base-builder: data in custom-elements.js, field in techtree.js. enemy-engineer: minions.js, summoner.js. art-director: `enemy_peasant` (about
34 x 40), `fx_guard` (48x48). ui-engineer: `EL.Hud.guardText(def)`, Lodge screen, Dev Mode minion form. lead: `TECH_MINION_LIMITS`, README, tests.
No waves use it yet (there are no level 5 waves).

**Also fixed**: previewing an element in Dev Mode removed its minion's hand-drawn picture (it became a slime or a generic blob until a reload).
`make()` now records every `enemy_` texture it draws; `EL.hasDrawnMinion(id)` keeps previews and the generic generator away from them, so there is no
skip list to maintain any more.

## v61: Farm Core (level 5), Library level 2 research, Homestead (user's request, 2026-12-24)
The first level 5 Core: `EL.CORE_TYPES_L5 = ['farm']`. Farm already exists (Wheat + Earth, tier 4), so a level 4 **Wheat** Core + Earth
becomes a Farm Core. **No recipe needs a Farm Core yet, and it has no minion** (user's choice, for now). Other level 4 Cores still top out at level 4.

**Research** (`EL.RESEARCH.farm`; the Farm Core also keeps Wheat's three). New optional option fields:
- `library: 2` = needs a Library of that level (missing = 1).
- `needs: 'id'` = that research must be done first.
- `replaces: 'id'` = once done, that research's effect no longer counts (this one takes its place).

| id | Name | Effect | Matter |
|---|---|---|---|
| `apple2` | An apple a day level 2 | Your minions regain 4% of their health per second instead of 2% (`allyRegen 0.04`, needs and replaces `apple`) | 400 |
| `homestead` | Homestead | Lodges become Homesteads (`homestead: 1`) | 450 |

**Homestead**: every Lodge of the player (kind stays `lodge`), standing or built later, is a Homestead: own name and picture, and energy by
level from `EL.SUMMON.homesteadAttack` [130, 200, 310] / `homesteadDefence` [30, 45, 60] in place of `attackEnergy` / `defenceEnergy`
[100, 150, 240] / [20, 30, 40]. HP, price, limits and levels are the Lodge's. Lodges of an enemy base in a raid stay Lodges. All numbers are first guesses.

**API**
- base-builder, research.js: `status` reasons in this order after the Library checks: `'Needs a level 2 Library'`, `'Research An apple a day first'`; `value` skips replaced ones.
- base-builder, structures.js: `EL.Structures.isHomestead(scene)` (false when `scene.isRaid`); `displayName(scene, typeOrStructure)` and
  `textureFor(scene, type)` (Homestead or the def's own); `place` uses `textureFor`; `applyHomestead(scene)` re-textures standing Lodges, called by `EL.Research.research`.
- enemy-engineer, summoner.js: `EL.Summoner.lodgeEnergy(state, lodge, 'attack' | 'defence')` = energy of one Lodge before tiles and research
  multipliers (`state` = the home state); `raidEnergy` and `startDefence` use it.
- art-director: texture `homestead` (96x96, same footprint as `lodge`).
- ui-engineer: name, picture and energy everywhere the player's Lodge is shown; Research screen; Dev Mode Research tab; no "coming soon" text.
- lead: config.js, build ghost, tests.

**Lead's tests (2026-12-24, browser).** Earth, Aether, Aether, Earth on the Core gives a Farm Core for 500 Matter (refused at 499). Two level 2 Lodges:
raid energy 300, 360 (Abundant food), 480 (Homestead); three: 720. Defence per Lodge 30 -> 45 before the multiplier. Standing, wrecked and new
Lodges change picture; the enemy's stay Lodges in a raid. A Farm Core base code round-trips. The other level 4 Cores say "Top level".

## v60: Adversary-test fixes (user's request, 2026-12-24)
1. **Imported loot** (lead, `GameScene.endRaid`): an imported base is recognised by its cleaned layout without the name, not by
   its name. On top of the per-base cap, all imported bases together pay at most `EL.SUMMON.importedLootMax` (540) Matter per game
   (`state.importedLoot` = paid so far). Built-in bases are unchanged.
2. **Volatile Materials** (base-builder): `b._pushed` is cleared when a wrecked building finishes repairing, so it blasts again the
   next time it is wrecked (still once per wreck).
3. **Base code length** (base-builder): every base the Lodge exports must import again. The limits are named constants (400 structures,
   4000 tiles); `encode` writes no more than those, and the length limit is computed
   from the longest current ids (`maxLen()`, Dev Mode ids can be long). Format stays `EK2:`; old codes load.
4. **Selling while moving** (lead, `GameScene.trySell`): selling the thing being moved ends the move.
5. **Towers in base codes** (base-builder): `sanitize` keeps a tower's element only if `Elements.allowedFor(coreLike, el)` is true, as for
   tiles; otherwise the tower stays, un-infused. Built-in raid bases must come out unchanged.
6. **Dev server reach** (qa-tester, `tools/serve.mjs`): listens on this computer only (127.0.0.1 and ::1) and answers 404 for any path
   with a part starting with a dot (`.git`, `.claude`).
7. **Dev server crash** (qa-tester): a malformed address gets a 400 and the server keeps running.

## v59: Drag an element tile onto a Mage Tower (user's request, 2026-12-24)

In Move mode (V) an element tile (terrain or block) can be dropped on a **Mage Tower**. The tile is used up and its element goes into the tower.

- **Price (the user's point: tiles and towers have different price lists).** The tower must end up costing the same as without the tile:
  `price` = the element's **tower** price on that tower (`EL.Elements.cost(scene, moved.type, tower, result)`, tower-side discounts included);
  `credit` = what was really paid for the tile (`moved.spentPower`, so a discounted tile gives a smaller credit); `pay = price - credit`.
  - `pay > 0`: the player pays it ("Not enough power" if they can't). `pay < 0`: the difference is given back (`Structures.gainPower`).
  - The tower's `spentPower` grows by the full `price`, so selling it refunds what it cost in total. It is the same as selling the
    tile (100% refund) and infusing the tower. Example: Water tile 7, tower price 10 -> pay 3.
  - The tile that is being used up never discounts its own drag (a Water Spring next to the tower).
- **Infused tower:** needs a recipe tower element + tile element (`EL.Tech.combine`), the same Core rule and the same refusals as picking an
  element (`plan`): no recipe, map-only pair, no tower form, Core not allowed.
- **Empty tower:** takes the tile's element, compounds too (a Steam tile makes a Steam tower for Steam's tower price), if it has a tower form
  and the Core allows it. Picking compounds stays impossible; this is only for tiles.
- Build phase only, not in raids, not when the tower or tile is wrecked. The Core and other structures don't take tiles.
- This makes Coal = Sand + Sand, Electricity = Steam + Dust, Fireball = Steam + Flame, Will-o'-the-wisp = Flame + Water Spring and Sulfur = Hot Spring + Earth
  possible. **Helium = Splash + Flame is removed** (Flame has no tile, Helium has no tower).

**API (base-builder):** `EL.Elements.planTower(scene, moved, tower)` -> `{ target, d, price, credit, pay, discount, sourceName }` or a reason (it does
not check the player's Power); `EL.Elements.tileToTower(scene, moved, tower)` -> `true` or a reason. `Structures.canMove` / `move` use them when the
cell holds a tower and the moved thing is an element tile. After it, `state.selected` is the tower (also in `GameScene.finishMove`).
**Lead:** the move ghost shows "Combine: Coal (7 EP)", "(free)" or "(+2 EP back)", or the reason in red. **ui-engineer:** the same in the info panel.

**Lead's tests (2026-12-24, browser, real keys and taps):** Coal 46, Electricity 44, Fireball 43, Will-o'-the-wisp 48 and Sulfur 49 EP in total, each equal to its
recipe price; Water and Steam tiles into empty towers 10 and 21; selling gives back exactly what was paid. Next to a Water Spring (30% off) a Water tile
is free to drop and a Steam tile gives 3 EP back; a dragged Water Spring does not discount itself. Refused with nothing lost: too little Power, wrecked tower, no
recipe, Sand + Water (map only), Grass (no tower form), Core, Cistern, during a wave. Tile-on-tile, plain moves and picks unchanged.

## v58: Nine more alternate recipes (user's request, 2026-12-24)

Same base elements as the main recipe, found with `tools/recipes.mjs`. Added to `alt` in `custom-elements.js` (base-builder); no Core is
unlocked by them, and main recipes, prices of the main path and existing alternates do not change.

| Element | New alternate |
|---|---|
| `thornbush` | `cactus` + `aether` |
| `overgrowth` | `moss` + `aether` |
| `tree` | `pollen` + `aether` |
| `coal` | `sand` + `sand` |
| `purifier` | `clay` + `earth` |
| `sulfurlake` | `steam` + `sunbeam` |
| `boilingriver` | `steam` + `spring` (keeps `river` + `fire`) |
| `fatamorgana` | `splash` + `mirage` (keeps `vertigo` + `water`) |
| `hypnosis` | `mirage` + `spring` (keeps its two) |

**Lead's tests (2026-12-24, browser):** eight of nine work: all as map tiles (in both orders where both are tiles), Water Purifier also as a tower (Clay tower + Earth).
**Known problem:** towers only take base elements and Coal has no tile, so **players cannot make Sand + Sand**. Five older recipes have the same
problem: Electricity = Steam + Dust, Fireball = Steam + Flame, Helium = Splash + Flame, Will-o'-the-wisp = Flame + Water Spring, and Sulfur's
main recipe Hot Spring + Earth (Clay + Aether works). `tools/recipes.mjs` lists such recipes. **Solved in v59.**

## v57: Research tab in Dev Mode (user's request, 2026-12-24)

Dev Mode gets two tabs in its header: **Elements [1]** (everything as before) and **Research [2]**, a tree of the research each Core can do.
The tab is **view-only**; research itself stays in `EL.RESEARCH` (config.js). Owner: ui-engineer (`DevScene.js`).

- **Which Cores:** every existing type in `EL.CORE_TYPES_L4`, then `EL.CORE_TYPES_L5`, in list order, read live, so new Cores and research
  appear by themselves. A Core without research says "No research yet". A level 5 Core also shows the research it keeps from its level 4 type.
- **Tree (left), one row per Core, readable at 100% zoom, all five visible without scrolling:** columns Level 2 -> Level 3 -> Level 4 ->
  Research. Lines join each Core to every Core that can become it; the paths come from the game's own rules (`EL.Elements.coreUpgrades`), so
  alternate recipes are included. Research cards show name and Matter cost.
- **Details (right), replacing the element form while the tab is open:** for a Core: its colour and name, every way to reach it (which Core +
  which element), and its research with description and cost. For a research: description, cost, which Core has it, what it needs
  (level 4 Core + Wizard's Library), the effect in plain words with its number, and what it unlocks, if anything.
- **Keyboard and click:** 1 / 2 switch tabs; arrows move, Enter or click selects; drag, wheel, +/-, F, W A D, Shift+arrows, P and B work in both tabs.
  Editing keys and buttons (N, S, Delete, G, E, I, R) belong to Elements only: hidden and inert in Research.
- Switching tabs keeps the element being edited, unsaved typing included, and each tab's own zoom and position.

**Lead's tests (2026-12-24, browser):** all 5 Cores, 7 ways to reach them and 15 research cards fit at 100%; clicks, arrows + Enter and both tab keys work; editing keys do
nothing in Research; unsaved typing and the zoom survive a tab switch; a temporary level 5 type gets its own column and the kept research; no errors.

## v56: Level 5 Core template, Elemental Portal (user's request, 2026-12-21)

The rules for level 5 Cores exist, but **no level 5 Core can be reached**: `EL.CORE_TYPES_L5 = []`. While it is empty the game plays exactly as
before (a level 4 Core is the top level and says so). To add one later: create a tier 4 compound whose recipe contains a level 4 type, then put
its id in `EL.CORE_TYPES_L5`. Optional: `EL.RESEARCH[id]`, a minion, waves with `core: 5`.

**Config (balance-designer)**, per Core level 1-5; bold = the user's numbers for level 5:

| Structure | limit | maxLevelByCore |
|---|---|---|
| Mage Tower | `core.levels[4].towers` **5** | (one level) **1** |
| Lodge | 0, 1, 2, 2, **3** | 1, 1, 1, 2, **2** |
| Conduit | 0, 2, 5, 6, **8** | 1, 1, 1, 2, **3** |
| Generator | 1, 2, 3, 4, **6** | 1, 1, 2, 3, **3** |
| Cistern | 1, 2, 2, 3, **3** | 1, 1, 2, 2, **3** |
| Library | 0, 0, 0, 1, **1** | 1, 1, 1, 1, **2** |
| Portal | 0, 0, 0, 0, 1 | 1, 1, 1, 1, 1 |

- `core.levels[4]` = `{ hp: 5600, towers: 5, matterCap: 1000, matter: 500 }`; hp, cap and price are placeholders that continue the pattern.
- `library.upgradeMatter: [200]` (placeholder); level 2 gives nothing yet. Sky Cistern keeps its Core 4 values.
- `EL.STRUCTURES.portal`: "Elemental Portal", kind `portal`, texture `portal`, **size 3**, 300 Matter, 800 HP (placeholders), no upgrades, last in
  `STRUCTURE_ORDER`, key **O**. It does nothing yet; later it opens a secondary base with extra bonuses. It counts as a building for stars.

**Code**
- base-builder: `EL.Elements.coreTypesL5()` (existing ids of `CORE_TYPES_L5`, no fallback); `allowedFor`, `plan`, `coreLine`, `coreChoices`,
  `coreUpgrades` go one step further (level 4 -> 5 works like 3 -> 4, alt recipes included, never a map-only pair).
  `EL.Structures.maxLevel(core)` = 5 only when `coreTypesL5()` is not empty, else 4, so `upgradeInfo` keeps answering `{ max: true }` at level 4.
  `basecode.js`: level 5 only with a type in the list, else it drops to level 4 or lower. `research.js`: a level 5 Core keeps its level 4 type's
  research (from `coreLine`) and adds its own.
- enemy-engineer: `raidEnergy` adds **every** Lodge after the first (share `secondLodgeRaidShare`); `canUse` names level 5 Cores where needed.
- ui-engineer: build bar with 13 slots; Portal text; Core panel handles level 4 -> 5; Lodge screen text for 3 Lodges.
- art-director: `portal` (144x144); `EL.makeCoreTexture` level 5 look.
- lead: key O; tests with a temporary level 5 type.

**Lead's tests (2026-12-21, browser).** With the list empty, a level 4 Gravel Core is still the top level, limits are unchanged and the Portal is
refused ("Needs a level 5 Core"). With `stone` added to the list in memory only: Gravel + Earth makes a level 5 Core (5600 HP, line of 4); every limit
and level in the table is reached and one more is refused; three level 2 Lodges give 450 raid energy; Gravel research is kept; the Portal
fills 3x3, moves, is wrecked, repairs, and survives a base code. A level 5 code whose type is not in the list loads as a level 1 Core. Level 5 balance and waves are not designed.
Messages only name reachable Core levels for upgrades, so a Core 4 Library says "Max level".

## v55: Time limits for waves and raids (user's request, 2026-12-21)

A weak raider out of tower range could chew on buildings for minutes. Every wave and raid now has a time limit.
- `EL.TIME_LIMITS = { wave: 180000, raid: 180000, warn: 30000 }` (ms, game time, so pausing stops it; 0 = no limit) — balance-designer.
- **Wave** (enemy-engineer, `waves.js`): `state.timeLeft` = limit at `start`, minus dt while the wave runs. At 0 with raiders left (alive or
  still queued): `state.timeUp = true`, all leave at once (no score or kills); Matter still carried by thieves goes back to the player
  (`EL.Structures.gainMatter`; it does not count as stolen). Then the normal end: stars for what still stands, 0 stars = game over.
  The result text says "Time's up: the raiders retreat".
- **Raid** (lead, `RaidScene.js`): `state.raid.timeLeft` starts counting at the first summon (`raid.started`), so planning is free. At 0:
  `raid.timeUp = true` and `finish()`: stars as earned so far; loot still being carried is lost.
- **HUD** (ui-engineer): countdown m:ss (rounded up) in the wave button during a wave and in the raid top bar; red in the last `warn` ms.
  The raid result says "Time's up".

**Lead's tests (2026-12-21).**
- Why 3:00: without a limit, waves dragging past 180 s nearly always had 1-3 raiders left (one ran 377 s); 140 random raids on all seven bases took
  145 s at most. A few late losses (Core falling after 180 s) now become wins.
- Browser: countdown shows, turns red, holds while paused; the raid clock waits for the first summon; both timeouts end cleanly;
  carried Matter is refunded once; queued raiders are dropped; no score or kills.
- Core 4 waves with the limit, 25 per case, small / full / random full (terms as in v54): w4a 23, 25, 19; w4b 24, 25, 21; w4c 19, 25, 16;
  w4d 14, 24, 16. The difficulties hold. 68 of 300 waves reached the limit.

## v54: Level 4 Core waves redone with the level 4 minions; Flame fix (user's request, 2026-12-21)

The four `core: 4` waves (v35) used only level 1-3 raiders. They now use all five level 4 Core minions (Field Mice, Pebble Swarm, Steam
Naiad, Fire Ghost, Hot Air Balloon). Ids, unlocks and rewards are unchanged. Wave counts are single minions, not summon groups.

| id | Name | Raiders (spawn order) | interval / hpScale | Idea | Difficulty |
|---|---|---|---|---|---|
| w4a | Creeping Rubble | 12 pebbles, 12 mice, 3 golem, 3 sand | 900 / 1.5 | Ground swarm, then tanks: splash and tough towers | **Moderate** |
| w4b | Ghostlight Drift | 4 fireghost, 3 balloon, 3 mirage, 3 steam, 3 steamnaiad | 1000 / 1.2 | Mostly flyers and thieves: needs anti-air | **Moderate** |
| w4c | Boiling Siege | 3 balloon, 12 pebbles, 4 steamnaiad, 4 fireghost, 3 golem | 800 / 1.15 | Towers attacked from air and ground while Naiads go for the Core | **Hard** |
| w4d | Grand Convergence | 3 balloon, 3 steamnaiad, 8 pebbles, 9 mice, 4 fireghost, 2 golem, 3 shade, 2 mirage | 700 / 1.02 | Everything at once | **Hard** |

**Lead's simulation** (browser; all five level 4 Cores equally; win = the Core survives; random placement every run, Power limited to what
100 + 6 Conduits gives). *Small* = 4 sensible towers, 2 level 1 Lodges, no tiles. *Full* = sensible towers, level 2 Lodges, tiles.
*Random full* = any legal towers (weak ones too), tiles and spots.

| | Bare Core | Lodges only | Small without Lodges | Small | Full | Random full |
|---|---|---|---|---|---|---|
| w4a | 0/10 | 0/10 | 37/40 | 38/40 | 39/40 | 27/40 |
| w4b | 0/10 | 0/10 | 36/40 | 37/40 | 39/40 | 27/40 |
| w4c | 0/10 | 0/10 | 24/40 | 34/40 | 39/40 | 24/40 |
| w4d | 0/10 | 0/10 | 29/40 | 33/40 | 38/40 | 27/40 |

- Re-run on the final files (10 more per case): w4a small 10/10, random full 9/10; w4b 9/10, 8/10; w4c full 8/10, random full 4/10; w4d 8/10, 6/10.
- Known limit: on the moderate waves Lodges help only a little (a level 1 Lodge has 20 defence energy, 1-2 minions); towers decide them.
- Trophies: thieves escape from most bases (about 1% Trophies on w4b-w4d). With the Cisterns against the Core and four anti-air towers around
  them: 88/90 wins, Trophies 8/30 (w4b), 3/30 (w4c), 2/30 (w4d).
- No Grasshoppers: a lone one chewing on a building out of tower range dragged a wave past 400 s. A nearly wrecked base can still take that long.
- **Flame fix:** the Flame Mage Tower's `hitsAir` was still true in `custom-elements.js`, so it hit flyers despite v50 and its description. Now false.

## v53: Four level 4 raid bases (user's request, 2026-12-21)

Raid energy at home Core 4 without upgrades = two level 1 Lodges = 200 (the scale's "available minions"); with Lodge level 2, 300.
Lead's simulation (browser, every level 4 home Core: Wheat, Gravel, Hot Spring, Shimmerpool, Gas; random armies of usable minions
deployed at random cells; "planned" = the best of single-type armies sent from 1 or 2 sides, and of up to 12 mixed armies).
"Full" = every counted building destroyed.

| id | Name | Unlock | Enemy Core | Towers | Other buildings | Tiles | Difficulty | Reward |
|---|---|---|---|---|---|---|---|---|
| r4a | Quarry Hold | Core 4, won r3a | 4 Gravel (fire > sand > gravel) | Gravel (-3,-1); plain (6,1), (1,-3), (2,6) | Cistern (-4,3), Generator (5,-2), Conduit (5,4) | Gravel blocks (-1,1), (4,1), (1,4), (2,-1) | **Moderate**: random 15/15 full at 200, 6/15 at 140 | 300 |
| r4b | Geyser Baths | Core 4, won r3b | 4 Hot Spring (water > spring > hotspring) | Steam (-3,0); plain (6,2), (1,-3), (2,6) | Cistern (5,-3), Conduit (-3,3), Generator (-2,-2) | Geyser (-1,4); Water (3,-2), (4,4), (-2,-1) | **Moderate**: random 12/15 full at 200 (the 3 misses were Shimmerpool armies), 6/15 at 140 | 330 |
| r4c | Mirage Citadel | Core 4, won r4a | 4 Shimmerpool (air > mirage > shimmerpool) | Hypnosis (-3,1), Will-o'-the-wisp (6,1), (1,-3), Vertigo (2,6) | Cisterns L2 (-5,-3), (7,5), Library (5,-4), Conduit (-3,4), Generator (-2,-2) | Mirror (-2,3), (5,3); Fata Morgana (4,-2); Shimmerpool (-1,-1), (4,4); Illusion (0,-2); Vertigo (3,5) | **Hard**: random 0/25 full; planned full for all 5 Cores (single-type army from the left) | 420 |
| r4d | Gas Refinery | Core 4, won r4b | 4 Gas (fire > steam > gas) | Fireball (-6,1), away from the Core; plain (6,3), (2,-3), (1,6) | Cistern (-4,3), Generator (-2,-2) | Hydrogen Well (4,2), Helium Mine (0,-2) | **Hard**: random 1/15 full; planned full for Wheat, Gravel, Hot Spring and Gas. Shimmerpool armies reach 86% at best (needs Lodge upgrades, i.e. Very Hard for that Core) | 450 |

- Tuning notes: a second infused tower that hits flyers (Sulfur, Steam, Stone) pushed the Moderate bases from ~90% to ~50%;
  Sulfur Lake and Hot Spring tiles were dropped from Geyser Baths for the same reason. On Gas Refinery, Electricity, Steam or Clay
  next to the Fireball made it unbeatable even when planned; a Fireball next to the Core blasts everything attacking the Core.
- Rewards are paid in thirds per new star, like the others. Each base's Cisterns give thieves their stock as usual.

## v52: Gas Core (level 4), Helium, Electricity, Fireball, Hydrogen, Hot Air Balloon, Gas research (user's requests, 2026-12-21)

### Gas Core
- `gas` moves from `EL.CORE_TYPES_L4_OLD` to `EL.CORE_TYPES_L4` (balance-designer). Made like the others: a level 3 **Steam** Core + **Air**
  (`EL.Tech.combine('steam','air') === 'gas'`), Matter only. Gas keeps its tower (poison cloud) and its Gas Vent tile.
- art-director: a level 4 Gas Core look if Cores have per-type art (check how `core_<type>_<lv>` is made; follow Shimmerpool).

### New tier 4 elements (base-builder writes them in custom-elements.js, numbers below are the lead's)
| id | Recipe | Alternates (same Tier 1 sum, all unused) | Form |
|---|---|---|---|
| `helium` (Helium, #f6d8ff) | Gas + Air | Splash + Flame | Tile **Helium Mine** (terrain, power 22, hp 80): discount 0.3, radius 2, `discountFor: ['gas']`, towers and tiles (`discountTiles: false`). Gas, Helium, Electricity, Fireball and Hydrogen all have Gas in their lineage. Power 12, no tower. |
| `electricity` (existing) | Gas + Earth (`recipe` was null; drop its `"tier": 3`) | Clay + Air, Steam + Dust (user removed Splash + Sand and Mud + Flame) | Tower, rebalanced for the longer, dearer path: damage 20, rate 500 (40 DPS, was 36), range 130 (was 115), `chain: 1`, chainRange 70, hp 220, hits flyers. Power 20 (was 55: now it is only the last step). No tile. |
| `fireball` (Fireball, #ff7a2a) | Gas + Fire | Steam + Flame | Tower: damage 75, rate 2400, splash 80, range 175, projSpeed 360, hitsAir true, burn 4 / 2000 ms, hp 240. A big fiery explosion. Power 20, no tile. |
| `hydrogen` (Hydrogen, #cfe9ff) | Gas + Water | Mist + Air, Steam + Splash | Tile **Hydrogen Well** (terrain, power 24, hp 60): a trap like Geyser, `trapDamage: 200`, `trapRadius: 96`, new **`trapFlyers: false`**: flyers neither set it off nor take its damage. Once per wave. Power 12, no tower. |
- 2+2 alternates are made by moving one tile onto another (v51). The Core rule is unchanged: they are allowed on a level 4 Gas Core.

### Hot Air Balloon (the Gas Core's minion; base-builder adds it as `gas.minion`)
- `{ id: 'balloon', name: 'Hot Air Balloon', target: 'defense' (towers; the recipe sanitiser only knows any/defense/resource/core), flying: true, hp: 260, speed: 28, damage: 14, rate: 1400, size: 20,
  score: 40, summonCost: 30, steal: 0 }`: very slow, very sturdy, goes for towers. Summoned in raids with a level 4 Gas Core.
- enemy-engineer: check that `target: 'tower'` + flying works (head for the nearest tower, then other buildings), and the "Needs a level 4 Gas Core" text.
- art-director: `enemy_balloon` (a patched balloon with a small basket and a flame), about 34 x 44.

### Gas Core research (balance-designer, `EL.RESEARCH.gas`; base-builder/enemy-engineer apply the effects)
- **Light Feet** (`lightfeet`, 250): "Your minions are 20% faster" -> `{ allySpeedMult: 1.2 }` (key already exists).
- **Gas Storage** (`gasstorage`, 250): "Cisterns store 40% less; unlocks the Sky Cistern" -> `{ cisternStoreMult: 0.6, unlockStructure: 'skycistern' }`.
  The multiplier applies to the normal Cistern only.
- **Volatile Materials** (`volatile`, 300): "When one of your buildings is destroyed, it blasts enemy minions within 2 cells away" ->
  `{ deathPush: 1 }` with `EL.VOLATILE = { radius: 96, push: 110 }` (px; bosses half).

### Sky Cistern (balance-designer config, base-builder logic, art-director `skycistern`, ui-engineer build bar, lead key J)
- `EL.STRUCTURES.skycistern`: name 'Sky Cistern', **kind 'cistern'** (so storage, theft, stars and the raid stock count it), `flying: true`,
  size 1, matter 50, hp 150, store 70 per level, upgradeMatter [40], limit [0, 0, 0, 3], maxLevelByCore [1, 1, 1, 2],
  `research: 'gasstorage'` (can't be built until researched; the build bar shows "Research Gas Storage"). Appended to
  `EL.STRUCTURE_ORDER`, so it is the 12th pick, key **J** (`EL.PICK_KEYS = '1234567890kj'`).
- **Flying:** it floats. Walkers walk under it (it never blocks paths) and never target or hit it; flyers (Gust Wisps, Fire Ghosts,
  balloons...) can attack it and thieves steal from it as from any Cistern. Its sprite has a soft shadow, drawn a little above the ground.
- Its limit is separate from the normal Cistern's.

### Owners
- balance-designer: config.js (Core list, research, Sky Cistern, STRUCTURE_ORDER, EL.VOLATILE).
- base-builder: custom-elements.js (four elements, Electricity, `gas.minion`), structures.js (Sky Cistern rules, `cisternStoreMult`,
  research gate, Volatile push on destroy/wreck via `EL.Minions.pushAway`), research/basecode/save if needed.
- enemy-engineer: minions.js/pathing: `trapFlyers`, `EL.Minions.pushAway(scene, x, y, radius, dist)`, walkers ignore and pass under
  `flying` structures, Hot Air Balloon behaviour, summoner text.
- combat-engineer: the Fireball explosion (big burst, hits flyers) and Electricity's chain, checked against the stats above.
- art-director: Helium Mine, Hydrogen Well, Fireball tower + projectile + `fx_fireball`, `fx_hydrogen`, `enemy_balloon`, `skycistern`, Gas Core.
- ui-engineer: the J slot (locked text), info lines ("walkers only" for `trapFlyers: false`, "Floats: walkers can't reach it").
- lead: PICK_KEYS, tests, docs.
- **Lead's tests (2026-12-21):** Steam Core + Air = level 4 Gas Core; Helium/Hydrogen tiles and Fireball/Electricity towers all made; a Gas tile
  next to a Helium Mine costs 4 instead of 6. Sky Cistern refused before Gas Storage, built after; Matter cap 950 -> 890 with the research
  (normal Cistern 150 -> 90) -> 960 with a Sky Cistern. Hydrogen Well: a flyer over it does nothing, a walker sets it off for 200. Fireball
  hits flyers. A walker next to a Sky Cistern goes for a tower and never hurts it. Volatile: a destroyed Generator pushed a golem 110 px.
  Balloon: summonable only with a Gas Core. Fixes: Dev Mode tower damage cap 60 -> 100 (it clamped Fireball's 75); balloon target
  'tower' -> 'defense' (the sanitiser turned 'tower' into 'any'). base-builder also taught techtree.js's tile sanitiser `trapFlyers`.

## v51: Combine tiles by moving one onto another; new alternate recipes (user's requests, 2026-12-21)

### Move-to-combine
- In Move mode (V), an **element tile** (terrain or block, `category === 'element'`) can be dropped on **another element tile**. If
  `EL.Tech.combine(moved.type, target.type)` gives an element that has a `tile` and is allowed by the Core (`EL.Elements.allowed`), the
  two tiles become one tile of the result **on the target's cell**. Otherwise the move is refused with the usual reason
  ("No recipe for A + B", "X cannot be placed on the map", "Needs a level 4 ... Core").
- **Free:** both tiles are already paid for. The new tile's `spentPower` = the two tiles' `spentPower` added, so selling it refunds both.
- Not when either tile is wrecked ("Repair it first"). Build phase only, like every move. Structures (towers, Core, ...) are never
  combined by moving; tiles keep combining with picked elements as before.
- This is the only way to use recipes made of two compounds (2+2), since picks are base elements only.
- **API (base-builder, elements.js):** `EL.Elements.planMerge(scene, moved, target)` -> `{ target: id, d }` or a reason string;
  `EL.Elements.mergeTiles(scene, moved, target)` -> the new tile or a reason (removes both old tiles, no refund, River reflow,
  burst + float text like `combineTile`, keeps the selection on the new tile).
- **structures.js (base-builder):** `canMove` returns `true` when the destination cell holds an element tile and `planMerge` succeeds
  (the reason otherwise); `move` calls `mergeTiles` in that case and returns `true`/the reason. Callers (GameScene.finishMove) don't change.
- **Indicator (lead, GameScene move ghost):** when the cursor is on a tile that would combine, the cell is outlined in gold with a pulsing
  ring and the `ui_combine` icon (art-director: 20 px, two drops swirling into one, gold) at its corner, and a label above it:
  "Combine: <Result>". A refused combine shows the red cell plus the reason as the label.
- **ui-engineer (hud.js):** while moving an element tile, the info panel adds the line "Drop it on another element tile to combine them".

### New alternate recipes (custom-elements.js `alt`)
- Geyser (Water, Fire, Aether, Aether): + **Sunbeam + Water Spring**.
- Will-o'-the-wisp (Water, Fire, Air, Aether): + **Hot Spring + Air**, **Steam + Mirage**, **Splash + Sunbeam**, **Flame + Water Spring**.
- Core rule unchanged: a tier 4 element is allowed when the level 4 Core's type is an ingredient of any of its recipes. So
  **Hot Spring + Air puts Will-o'-the-wisp on the Hot Spring Core** (tiles, and towers: Hot Spring tower + Air), as the user asked.
  The 2+2 alternates add no Core; they are another way to make the element where it is already allowed.
- **Lead's test (2026-12-21), Hot Spring Core:** Air tile onto Hot Spring -> Will-o'-the-wisp; Water Spring onto Sunbeam -> Geyser;
  Mirage onto Steam -> Will-o'-the-wisp; Water onto Water is refused and both stay. spentPower adds up (28 + 6 = 34). Water Spring and
  Hot Spring have no tower form, so on the Hot Spring Core Will-o'-the-wisp is a tile only. Water Spring's id is `spring`.

## v50b: Geyser moved to Hot Spring + Aether (user's choice, 2026-12-21)
- Geyser (Hot Spring + Air) and Will-o'-the-wisp (Shimmerpool + Fire) had the same Tier 1 sum (Water, Fire, Air, Aether). The user chose to move
  Geyser: **Hot Spring + Aether** (Water, Fire, Aether, Aether), alternate **Spiritual Gateway + Fire**. Hot Spring + Air is now free; Will-o'-the-wisp
  keeps Shimmerpool + Fire and its alternate Gas + Aether. Every tier 4 recipe now has its own Tier 1 sum.

## v50: Stars and Trophies, Flame beam, weaker Shimmerpool (user's requests, 2026-12-21)
**Counted base** = the side's buildings (`structures` whose kind is not `'block'`; Core included). Barriers (block tiles) and terrain tiles are
never counted. Raid: % destroyed = dead / count at raid start. Home: % kept = not wrecked / count at wave start.

**Raid stars** (attacking):
1. The enemy Core is destroyed.
2. At least `EL.STARS.raidDestroyPct` (0.75) of the counted base is destroyed.
3. All the base's resources are stolen: banked loot (thieves that escaped) >= the raid's total stock (sum of Cistern stocks + Core stock at the start).
   The stock is **always full** in every raid now (the v49 "won base -> 0 stock" rule is dropped); the per-base, per-game payout cap stays.
- **The raid goes on after the Core falls** (user). It ends on: retreat (confirm as today), defeat (no energy for any minion and none alive),
  or the whole counted base destroyed with no thief still carrying loot.

**Wave stars** (defending), computed when the wave ends:
1. The Core is not wrecked.
2. More than 0% of the counted base is not wrecked.
3. Nothing was stolen this wave (no thief escaped with Matter) **and** all Cisterns and the Core are not wrecked (user's choice).
- **Home Core wrecks** like other buildings (no longer `endGame` on destroy) and repairs between waves; while wrecked it doesn't shoot and raiders
  pick other targets. A wave ends when all raiders are gone **or** every counted building is wrecked. **0 stars = game over**; 1+ = victory.

**Victory** = 1+ stars (waves: counts as cleared, `wavesDone`; raids: `raidsWon[id] = true`, keeps the raid locks working).
**Rewards** (user: per star, new stars only): a wave/base reward (Matter and score) is split in thirds; each star earned for the first time on that
wave/base (`state.waveStars[id]`, `state.raidStars[id]` = best) pays its third. Replays pay only improvements. Imported bases: no reward, stars shown.
**Trophy**: a wave/base whose best is 3 stars; `state.trophies` = their count (this game). Save record `trophiesBest` (most in one game). Display only.

**Module `src/stars.js`** (lead): `EL.Stars.count(scene)`, `raidStars(raidScene)` -> {core, pct, loot, stock, stars:[b,b,b]}, `waveStars(scene)`,
`award(homeScene, kind 'wave'|'raid', id, stars, reward)` -> { newStars, matter, score, trophy, text } (updates best, pays thirds with gainMatter,
counts trophies, writes the save record).

**Other owners**
- enemy-engineer: `waves.js` end conditions + `EL.Stars.waveStars` / `award` (replaces the first-clear reward) + game over on 0 stars;
  `state.waveStolen` (reset at wave start, + carry on a home escape); `state.waveBase` = counted buildings at wave start. `minions.js`: raid stock
  always full (drop the raidsWon check).
- base-builder: `structures.js` home Core -> `wreck` (raid Core still destroyed, `onEnemyCoreDestroyed` only records); Core repair between waves;
  `save.js` `trophiesBest`; data: **Shimmerpool hp 300 -> 120**; **Flame tower -> beam**: `beam` 20 (dps), range 150, **`hitsAir` false**,
  `airBonus` 1, keeps burn 6 / 2500.
- combat-engineer: beams apply the form's `burn`/`burnTime` (refresh, like a hit) so Flame still burns; a beam never locks a flyer when
  `hitsAir` is false (already so).
- balance-designer: `EL.STARS = { raidDestroyPct: 0.75 }`; rebalance after the lead's simulations.
- art-director: `ui_star` (gold, ~28 px), `ui_star_empty`, `ui_trophy` (~24 px).
- **Lead's tests and rebalance (2026-12-21).** Waves: a clean wave gives 3 stars + Trophy; a fully wrecked base ends the game; wave numbers
  unchanged (star 1 = the old win, the Core surviving, so the difficulty scale still holds; losing only the Core is now survivable). Raids, 70% energy
  at random, 4 runs per Core: Steam/Sand/Grass/Water Spring win r2a 16/16, r3a 12/16, r3b 13/16 (mostly Core + 75% = 2 stars); Mirage armies
  (random) are weak as before. Thief-heavy Mirage armies steal everything on r2a and r3a (3/4 also took the Core on r3a). Only Air-family Cores have
  thieves, so others top out at 2 stars: **raid rewards x1.5** (r2a 90 -> 135, r3a 140 -> 210, r3b 150 -> 225), so 2 stars pays the old full reward.
  Bug fixed in testing: destroyed buildings leave the list, so % destroyed counts what still stands against the size at the start.
- ui-engineer: raid HUD live line (Core ✓/✗, "% destroyed", "Stolen x / y"); raid and wave result panels with 3 stars (+ "Trophy!");
  stars on the wave list and the Lodge raid list (best); trophy count in the top bar.

## v49: Shimmerpool Core, Mirror, Fata Morgana, Will-o'-the-wisp, Hypnosis, Fire Ghost, Shimmerpool research (user's requests, 2026-12-21)
**Core.** `EL.CORE_TYPES_L4` gets `'shimmerpool'` (and it leaves `CORE_TYPES_L4_OLD`). Shimmerpool = Mirage + Water (Air + Aether + Water).
Same-sum alternate added: **Water Spring + Air** (`shimmerpool.alt = [['spring','air']]`), so a Mirage Core + Water **or** a Water Spring Core + Air
becomes a level 4 Shimmerpool Core (like Hot Spring's two paths). **Geyser loses its alt Shimmerpool + Fire** (same sum as the new Will-o'-the-wisp;
the user's recipe wins), so Geyser stays Hot Spring + Air only.

**Tier 4 recipes** (base-builder data in `custom-elements.js`; alternates = tier 3 + base element with the same Tier 1 sum, no clash with any existing recipe):

| id | Recipe | Alternates | Tower | Tile |
|---|---|---|---|---|
| `mirror` Mirror | Shimmerpool + Earth | none (user removed Pollen + Water and Moss + Air) | none | block, **`fakeAs 'tower'`**, **`mimic`** (looks like one of this side's Mage Towers), hp 1 (any hit destroys it), shoots: `shotDamage` ~12, `shotRate` ~700, `shotRange` ~160 (hits flyers); power ~20 |
| `fatamorgana` Fata Morgana | Shimmerpool + Air | Vertigo + Water | none | block, **`fakeAs 'cistern'`**, looks like a Cistern (`tile_fatamorgana`), hp ~60 (breaks quickly); power ~18 |
| `willowisp` Will-o'-the-wisp | Shimmerpool + Fire | Gas + Aether | quick: dmg ~5, rate ~300, range ~130, hits air | terrain: `discount` 0.3, `discountRadius` 1, `discountFor 'shimmerpool'` (lineage: Shimmerpool and everything made from it), `discountTiles false`; power ~15 |
| `hypnosis` Hypnosis | Shimmerpool + Aether | Illusion + Water, Spiritual Gateway + Air | dmg ~6, rate ~1100, range ~150, hits air, **`hypno` ~2500** ms | terrain: **`hypno` ~3000** ms to walkers that step on it; power ~22 |

### New mechanics
- **`fakeAs`** (tile, '' / 'tower' / 'cistern'; enemy-engineer `findTarget`): a living block with `fakeAs` is a target candidate as if its kind were
  that ('defense' minions see a fake tower; 'resource' minions see a fake Cistern in the Cistern tier, thieves too; 'any' sees both as normal
  buildings). A thief hitting a fake Cistern takes **no Matter** and keeps attacking it. Pathing/targeting only; it is still a block (blocks walkers).
- **`mimic`** (tile bool; base-builder `elements.js`/sprite): when placed or loaded, the sprite takes the texture of a random living, infused Mage Tower
  of the same side (`tower_<form>` key as that tower shows it), scaled to one cell; none → plain Mage Tower art; fallback `tile_mirror`.
  Fixed for the tile's life (no re-roll each frame).
- **Tile shots** (`shotDamage`, `shotRate` ms, `shotRange` px; combat-engineer): a living block or terrain tile with `shotDamage > 0` fires a bolt at
  the nearest enemy in range (flyers too) every `shotRate`, like the plain Mage Tower bolt (reuse its projectile). At home against raiders; in raids
  raid-base tiles fire at the player's minions (same rule as raid towers).
- **Hypnosis** (`EL.Minions.hypnotize(scene, e, ms)`, enemy-engineer; `EL.HYPNO = { immune: 3000, bossMult: 0.5, range: 200 }` balance-designer):
  for `ms` (x bossMult for bosses) the minion stops going for buildings and attacks the nearest **other** enemy minion within `range` px (walkers
  pick walkers, flyers pick anyone) with its own damage and rate; no victim → it stands still. Victims don't fight back. Then `immune` ms of
  immunity. Purple tint + `fx_hypno` icon. Tower hits apply it (combat-engineer, after dodge, like confuse); tile `hypno` applies to walkers
  stepping on it. Carrying thieves drop nothing (keep it simple: their loot stays). Allies (player's minions in raids) ignore hypno.
- **Fire Ghost** (Shimmerpool minion, `shimmerpool.minion`, base-builder data; enemy-engineer behaviour in `minions.js` **and** `summoner.js`):
  id `fireghost`, flying, behaves like the Gust Wisp (target 'resource', fast, fragile, **`steal` 40**, user's follow-up; at home as an enemy only, like the Wisp): hp ~45, speed ~80, damage ~4, rate ~600,
  size 14, score 20, summonCost ~20. New minion fields: **`trailBurn`** ~4 (burn dps applied to enemy minions within **`trailRadius`** ~26 px,
  **`trailBurnTime`** ~2000 ms, refreshed every ~250 ms) and **`trailDps`** ~10 (HP/s to enemy structures, blocks and the Core whose footprint it
  is over). As the player's ally: burns raiders at home, raid-base buildings in raids. As an enemy (if ever used): burns the player's minions and
  buildings. Texture `enemy_fireghost`; flame trail puffs (`fx_fireghost` or tinted existing fx).
- **Research** (`EL.RESEARCH.shimmerpool`, balance-designer; ids unique):
  - `illusionism` **Illusionism** (250 EM): **`allyDodge` +0.15**: your minions dodge enemy hits (raid towers in `Combat.apply`, enemy minion attacks
    in `summoner`), added to the minion's own `dodge`, cap 0.9. Helper `EL.Minions.dodgeChance(scene, m)` (enemy-engineer) used by both.
  - `confusing` **Confusing Architecture** (250 EM): **`structureMiss` 0.15**: enemy minions' attacks on your structures, blocks and Core miss with
    that chance (combined with poison: 1 − (1−a)(1−b)); home only.
  - `psychic` **Psychic Energy** (300 EM): **`conduitPowerMult` 1.2**: Conduit Power grants x1.2 (base-builder `grantFor`); on completing the research,
    living Conduits grant the extra 20% of what they already gave (added to `grantedPower`, so selling takes it back).
- **Limits** (balance-designer): `TECH_TILE_LIMITS` shotDamage 0–60, shotRate 200–4000, shotRange 0–300, hypno 0–8000 (step 250); `fakeAs` and
  `mimic` are Dev Mode choices (ui-engineer); tower `hypno` 0–8000; `TECH_MINION_LIMITS` trailBurn 0–20, trailBurnTime 0–6000, trailRadius 0–80,
  trailDps 0–40.
- **Art** (art-director): `el_` + `tower_` for willowisp, hypnosis; `el_` + `tile_` for mirror, fatamorgana, willowisp, hypnosis; `enemy_fireghost`;
  `fx_hypno`; `tile_fatamorgana` = a Cistern look-alike drawn at one cell (with a faint shimmer so the player can tell); `tile_mirror` = Mage Tower
  look-alike fallback. Dev Mode re-draws like the other element textures.
- **Shimmerpool tower** (found in testing): Shimmerpool gets an inert "Shimmerpool Mage Tower" (`tower_shimmerpool`, like Mirage's), so
  Mirage tower + Water -> Shimmerpool tower -> + Fire / + Aether builds Will-o'-the-wisp / Hypnosis towers. Mirror keeps hp 1 (the `hp` limit's
  minimum 10 is waived for `mimic` blocks; research HP bonus ignored).
- **HUD/Dev Mode** (ui-engineer): panel lines ("Looks like a Mage Tower to raiders", "Looks like a Cistern to raiders", "Shoots N dmg every s",
  "Hypnotizes for N s: they attack other raiders", "Shimmerpool elements within 1 cost 30% less", Fire Ghost trail lines); Dev Mode fields.

### Thieves steal in raids too (user's follow-up, 2026-12-21)
- The player's minions with `steal > 0` (Gust Wisp, Fire Ghost) already pick the raid base's Cisterns first, then its Core (findTarget tiers).
  Now, like enemy thieves at home, a hit on a raid-base Cistern (or the raid Core when no Cistern is up) **takes Matter** instead of only damaging it:
  `take = min(def.steal, b.stock)`, `b.stock -= take`, `e.carry = take`, then the thief flees to the map edge (`flee`). No take -> plain attack.
- **Stock** (balance-designer, `EL.SUMMON.raidCisternStock` = [80, 160] by Cistern level, `raidCoreStock` = 60): set lazily on the first theft;
  **0 if the base was already won** (`home.state.raidsWon[id]`): a won base has been looted, so replays can't farm Matter. Imported bases (no id) count
  as not won.
- **Escape** in a raid (enemy-engineer): instead of "-N Matter", the loot is banked: `state.raid.loot += carry`, green "+N Matter" float.
  A thief killed while carrying drops it (lost; the base's stock is not refilled). Loot carried when the raid ends is lost.
- **Payout** (lead, `GameScene.endRaid`): `result.loot` (from `RaidScene.leave`) is added with `gainMatter` **whether the raid is won or lost**;
  the banner adds "+N Matter stolen" (only the part the cap let in).
- **Per-base cap** (lead, found while reviewing: a lost raid still pays, so replays could farm an unwon base): `state.raidLooted[id or 'imported:'+name]`
  counts what was paid; payout = min(loot, Σ Cistern stocks of the layout + Core stock − already looted). Tested: r3a, 3 Wisps: 80 paid, replay 60 paid (140 total).
- **HUD** (ui-engineer, `EL.RaidHud`): a "Stolen: N Matter" line while `raid.loot > 0`, and the result panel mentions it.

## v48: river bends, constant river push, only finished level 4 Cores (user's requests, 2026-12-20)
- **Bends.** A River flows in along its own `flowDir`. `tile.flowOut = {dx,dy}` (base-builder) = the direction the water leaves it:
  `flowDir` itself unless the cell ahead is not a River fed by this tile **and exactly one** side neighbour is a flowing River fed by it
  (neighbour n with `n.flowDir` = the direction from this tile to n); then that side direction. null when still. Recomputed for all Rivers
  at the end of every flow change (place, combine, move, remove, raid/base-code build). Both River and Boiling River, also mixed chains.
- **Bend art.** `tile_river_bend` and `tile_boilingriver_bend` (art-director): water enters from the **left** edge heading right and leaves
  through the **bottom** edge (a clockwise turn); curved banks, bent current lines and chevrons, foam/swirl on the outer bank; the open
  edges line up with `tile_river`'s banks. `setFlow`'s sprite code (base-builder): rotation = angle of `flowDir`; for a counter-clockwise turn
  the same texture with `setFlipY(true)`; straight/still tiles reset flipY to false.
- **Constant push.** Tiles with `pushDir 'flow'` carry walkers every frame: `push` is now a **speed in px per second** for them (other push
  tiles keep px per pulse). No knockback state, no target reset, no `tilePushT`; same wall/Core/map-edge collision as `stepKnock`; bosses x `bossMult`.
  On a bend the direction follows the curve (`flowDir` in the first half of the tile, turning to `flowOut` around the inner corner).
  **40 px/s** for River and Boiling River (lead's simulation, one walker, 30 px per 0.9 s pulse before): crossing a 1-cell river takes the same
  time as before (slime 13.6 s vs 14.1, golem 22.8 vs 24.4, imp 9.0 vs 8.9) and sweeps walkers 61-150 px (91-180 before).
  Walkers crossing let themselves be carried and re-path after 0.75 tile of drift; walkers going mainly upstream always keep 1/3 of their
  (slowed) speed, so no river holds one forever (the old pulses did: slime, golem and imp never passed 5 cells upstream; now 35 / 59 / 22 s).
  HUD: "Carries walkers along at N px/s"; Dev Mode push label says px per second for "Along the river's flow".
- **Level 4 Cores.** `EL.CORE_TYPES_L4 = ['wheat', 'gravel', 'hotspring']`: only finished types can be made (user's choice). Mirage Cores stop at
  level 3. `EL.CORE_TYPES_L4_OLD` = the types that used to be possible; base codes holding one still load (as legacy Dust Cores do).
  Tier 4 elements stay reachable through their recipes on these three Cores. New types are added to the list when they get their content.

## v47: Gas (Steam + Air) (user's request, 2026-12-20)
- **Element `gas`** "Gas", recipe `["steam","air"]`, alt `[["flame","water"],["splash","fire"]]` (user, 2026-12-20), tier 3 (needs a Steam Core at level 3+), usable in a tower and on the map.
  power 10, colour `#a8c86a` (murky yellow-green, paler than Sulfur), `strongVs`/`weakVs` empty (it only poisons; matchups don't touch poison).
- **Tower "Gas Mage Tower"**: a weak, large poison cloud around it; no shots. New tower boolean **`cloud`** (default false, in
  `EL.TECH_BOOL` + defaults, so Dev Mode shows it): the tower fires nothing and applies its `poison`/`filter` (and `auraBlind`)
  every frame to every minion within `range`; `aura` may be 0. `hitsAir` true = flyers too. Values: range 200, poison 3 HP/s,
  poisonTime 2000, poisonMiss 0.1, hp 240, aura 0, hitsAir true, cloud true. `Towers.stats` returns `cloud`.
  Cloud image: texture `fx_gas` when `cloud`, else `fx_sandstorm` (combat-engineer draws it through `auraRing`). Texture `tower_gas`.
- **Tile "Gas Vent"** (terrain): poisons everything within `area` 2 (5x5 cells), flyers too: poison 3, areaPoison 3,
  poisonTime 2000, poisonMiss 0.1, power 22, no damage, slow or push. New tile boolean **`poisonFlyers`** (default false: Sulfur Lake
  still spares flyers): the tile's `poison` and `areaPoison` also hit flyers. Texture `tile_gas`.
- Poison does not stack: the strongest source wins, so several vents or a vent plus a tower widen the area, not the damage.
- HUD: tower "Poison cloud: 3 HP/s within 200, flyers too"; tile "Poisons everything within 2 cells, flyers too: 3 HP/s ...".
- A level 4 Gas Core existed for one version only; v48 limits level 4 Cores to the finished types.

## v46: basic tower bolt, longer messages, full second Lodge, Geyser on touch, weaker blindness, Lodge delay (user's requests, 2026-12-19)
- **Un-infused Mage Tower attacks weakly.** `EL.STRUCTURES.mage.attack = { damage: 3, rate: 1000, range: 140, projSpeed: 450 }`
  (balance-designer; well under every infused tower). towers.js fires it for a standing (`isUp`) `kind 'tower'` with no `b.form`:
  element `'arcane'`, texture `proj_arcane`, hits flyers, no effects, targets through the same "closest to the Core" rule.
  `inert` forms (Unfinished Mirage) still do not attack. Works in raids too, so enemy watchtowers now shoot.
  Range ring and info panel of an un-infused tower show these numbers (ui-engineer / lead).
- **Messages last longer.** `EL.MESSAGES = { base: 2500, perChar: 45, max: 7000 }` (config). `EL.messageTime(msg)` (config.js, pure helper)
  = min(max, base + perChar × length) ms. `EL.Combat.floatText(scene, x, y, text, color, ms)`: optional `ms` = the text stays fully
  visible and in place for `ms`, then fades in 400 ms; without `ms` unchanged (damage numbers). It returns the text object.
  `say()` in GameScene/RaidScene passes `EL.messageTime(msg)` and removes the previous message first (lead).
  `Hud.banner` uses `EL.messageTime(msg)` as its hold time.
- **Second Lodge counts in full in raids.** `EL.SUMMON.secondLodgeRaidShare: 1` (was 0.5): two level 1 Lodges = 200 raid energy (was 150).
  Defence was already equal (20 each). Raid bases r3a/r3b are re-tuned to stay Easy (70% of 200 energy, random placement): r3a gets a Fire tower and a Conduit (47/50 sims won at 70%, 18/25 at 50%), r3b a Water tower, an un-infused tower and a Conduit (59/60, 21/25). r2a (one Lodge) stays Easy for Water, Earth, Fire and Aether Cores; an Air Core's Wisps alone can't win it (true before v46 too; Air minions are kept as they are for now).
- **Geyser erupts on touch.** `trapRange: 0` now means "only when a living minion's centre is in the trap's own cell" (flyers passing over it too);
  `trapRange > 0` keeps the old distance in px. Geyser's `trapRange` becomes 0; radius 96 and damage 120 stay.
- **Weaker blindness.** Durations: Dust 2500 → 1500, Pollen 1500 → 1000, Mirage Field 4000 → 2500, Mist 2000 → 1250, Overgrowth 1500 → 1000,
  Sand tower aura 1500 → 1000. `EL.BLIND.immune` 1500 → 3000. Descriptions keep matching.
- **Lodge start delay.** `EL.SUMMON.firstDelay: 2500` (ms from the start of a defence wave to each Lodge's first summon; was a fixed 600).
  Gateways and Illusion Pools keep 600.
- Waves re-simulated with the old and new rules (lead, 2026-12-19): no wave numbers changed. Core 3 moderate waves: full bases win all, a bare Core loses. Core 4 waves: three full bases (Gravel, Clay, Sand/Dust blinders) win every run under both rules; bases with only base-element and Steam towers mostly lose, before and after. Blindness-heavy bases lose more Core HP than before (w3c: 84% left -> 37%).

## v45: Moss Mage Tower (Spore shots), Mud + Aether = Moss
- **Moss tower** (user chose "Spore shots", 2026-12-18): a support tower. Weak spore shots: damage ~5, rate ~700,
  range ~160, ground only; each hit **slows** (`slow` 0.3, `slowTime` 1500) and **filters** (`filter` 0.2,
  `filterTime` 2500: the minion takes +20% damage from everything). Textures `tower_moss`, `proj_moss` (art-director).
  Moss tiles are unchanged.
- **Moss alternate recipe Mud + Aether** (user, 2026-12-18): same Tier 1 elements (Water, Earth, Aether). Mud towers
  exist, so a tower can become Moss: Water → Mud → Moss. Tier 3 gating is unchanged (a level 3+ Core whose level 3 stage
  is Grass or Water Spring), so Water Spring-line Hot Spring Cores get Sulfur towers as **Moss tower + Fire**, the
  Steam line as **Clay tower + Aether**.

## v44: Sulfur Lake poisons, more Hot Spring alternate recipes
- **Sulfur Lake** (user, 2026-12-18): no constant damage any more (`dps` 0, `areaDps` 0). Instead it **poisons**:
  walkers on the tile get tile `poison` 12 HP/s for `poisonTime` 3000 ms with `poisonMiss` 0.25; walkers within `area`
  1 cell around it (not on it) get `areaPoison` 4 HP/s (same time and miss). Not flyers. Re-applied every frame while
  inside (refreshes the timer, keeps the higher dps, as `EL.Minions.poison`), so the poison lingers 3 s after leaving.
  New tile fields `poison`, `poisonTime`, `poisonMiss`, `areaPoison` (enemy-engineer applies them; base-builder data +
  techtree; balance-designer `EL.TECH_TILE_LIMITS`: poison 0–30/0.5, poisonTime 0–10000/250, poisonMiss 0–0.9/0.05,
  areaPoison 0–30/0.5; ui-engineer Dev fields + HUD "Poisons walkers on it: X HP/s for T s, M% miss; within N cell(s): Y HP/s").
- **Alternate recipes** (base-builder `alt`): Boiling River + **River + Fire**; Sulfur + **Moss + Fire** (besides Clay +
  Aether); Geyser + **Shimmerpool + Fire**. Not added: Cactus + Water, Mist + Aether (user). Note: Moss is map-only and
  Sulfur tower-only, so Moss + Fire produces nothing until one of them changes (added on request; lead told the user).

## v43: Hot Spring Core recipes, flowing River discount, Steam Naiad, Hot Spring research
A level 4 **Hot Spring Core** (Spring + Fire, or Steam + Aether) gets four tier 4 recipes (base-builder data in
`custom-elements.js`, art by art-director, limits by balance-designer, Dev Mode fields + HUD lines by ui-engineer):

| id | Recipe | Tower | Tile |
|---|---|---|---|
| `sulfurlake` Sulfur Lake | Hot Spring + Fire | none (tile only) | terrain: `dps` ~30 to walkers **on** it; `areaDps` ~6 to walkers within `area` 1 cell around it (not flyers); power ~20 |
| `boilingriver` Boiling River | Hot Spring + Water | none (tile only) | a River (`flow: true`, slow 0.4, push 30 flow, same flow rules as River: it flows when fed by a Spring or a flowing River/Boiling River) plus `dps` ~10 to walkers on it; power ~18 |
| `sulfur` Sulfur | Hot Spring + Earth | dmg ~16, rate ~800, range ~160, hits air; **poison**: `poison` 4 dps, `poisonTime` 4000, `poisonMiss` 0.25 | none (tower only) |
| `geyser` Geyser | Hot Spring + Air | none (tile only) | terrain **trap** (walkable, doesn't block paths): when an enemy minion (flyers too) comes within `trapRange` ~72 px it erupts once: `trapDamage` ~120 to every enemy within `trapRadius` ~96 px, flyers included; then it's spent (dimmed) until the next wave starts; power ~22 |

Sulfur alternate recipe: Clay + Aether (user, 2026-12-18), so Sulfur towers can be built: a Clay tower + Aether.

### New mechanics
- **Tile `areaDps` / `area`** (enemy-engineer): terrain with `areaDps > 0` damages non-flying enemies within `area`
  cells (Chebyshev) of it, per second, besides its own `dps` on the tile itself. Several tiles don't stack per minion per
  frame beyond the strongest one (keep it simple: strongest source).
- **Geyser trap** (enemy-engineer): `state.trapUsed["c,r"]` marks a spent Geyser; cleared when a wave starts
  (`waves.js`) and in raids when the raid starts. Burst puff `fx_geyser` (art). Works at home (vs waves) and in raids
  (raid base geysers hit the player's minions).
- **Poison** (status on minions, enemy-engineer): `EL.Minions.poison(scene, e, dps, ms, miss)`: refreshes the timer,
  keeps the higher dps and miss. While poisoned the minion takes `dps` damage over time (through `damage()`), and each
  of its attacks (on structures, blocks, allies) misses with chance `miss` (a miss does nothing; small "miss" float text).
  Green tint while poisoned (after the other tints, like filtered). Tower hits apply it (combat-engineer, like filter).
- **Dodge** (minion field `dodge` 0–0.9): Steam Naiad dodges tower hits (projectile, splash, chain, beam ticks are
  skipped per hit with that chance; DoTs and auras still work) — combat-engineer in `Combat.apply`; and dodges attacks
  from other minions (home allies vs waves) — enemy-engineer. A dodge shows "dodge" float text (throttled).
- **Flowing River discount** (base-builder, `elements.js` cost): River and Boiling River tiles give water elements
  (towers and tiles, `discountFor: 'water'`, `discountTiles: false`) placed or infused within `discountRadius` 1 a
  `discount` of 0.15, **only while the River is flowing** (new tile flag `discountNeedsFlow: true`). Best single discount
  wins as today (a Water Spring's 30% beats it).

### Steam Naiad (Hot Spring minion, base-builder data)
`hotspring.minion`: id `steamnaiad`, name "Steam Naiad", target core, hp ~150, speed ~48, damage ~14, rate ~900,
size 15, score 30, summonCost 30, group 1, **`dodge` 0.3**. Texture `enemy_steamnaiad` (art-director). Lodge use follows
the lineage rules (Hot Spring L4 Cores). Limits: `EL.TECH_MINION_LIMITS.dodge` 0–0.9 step 0.05 (balance-designer).

### Hot Spring research (balance-designer `EL.RESEARCH.hotspring`)
- `life` **Abundant Life** (250 EM): `summonEnergyMult` 1.2 (existing effect).
- `healing` **Healing Springs** (250 EM): `allyRegen` 0.02 (existing effect: 2% max HP per second while alive).
- `renewed` **Renewed energies** (250 EM): **`allySpeedMult` 1.2** — new: summoner.js `spawnAlly` and raid `deploy`
  multiply the minion's speed (enemy-engineer), like `allyHpMult`.

### Alternate recipes (same Tier 1 sum; report only, not added unless the user asks)
Hot Spring = Water + Aether + Fire. Sulfur Lake (+Fire): none. Boiling River (+Water): **River + Fire**, **Mist + Aether**.
Sulfur (+Earth): **Clay + Aether**, **Moss + Fire**, **Cactus + Water**. Geyser (+Air): **Shimmerpool + Fire**.

## v42: Hot Spring alternate recipe, Electricity has no recipe
- **Hot Spring** (`hotspring`): recipe Spring + Fire (unchanged); alternate recipe **Steam + Aether** (was Steam + Fire).
- **Electricity** (`electricity`): its recipe (Steam + Aether) is removed (user, 2026-12-18). The element stays defined, so
  old saves and base codes with Electricity towers or an Electricity Core keep loading, but it can't be made any more:
  `recipe: null`, `alt: []`; no combine, infuse or Core upgrade produces it, and the recipe book doesn't list a recipe for it.
  Code must treat a recipe-less compound safely (tier from a stored `tier` field, 3, when there is no recipe). The user may
  give it a new recipe later in Dev Mode.

## v41: golem pathing fix, Core 3 raid bases get economy buildings, 3 Cisterns at Core 4, moving aura towers
- **Rock Golem retreat bug** (enemy-engineer, `minions.js`): slow walkers (golem speed 25, worse when slowed) fail the
  stuck check (`< TILE*0.5` progress per `repathMs`), drop the path and re-path; a new path can aim at a cell centre
  behind them, so they back away from the tower. Fix: a walker whose cell already touches the target, or that is within
  ~1 tile of reach, closes in straight (no waypoint); the stuck threshold scales with the walker's effective speed.
- **Raid bases r3a, r3b** (balance-designer, `config.js` `EL.RAID_BASES`): add economy buildings to each: one
  Elemental Cistern (2x2) and one Elemental Generator, level 1, placed so they don't overlap anything, don't wall the Core.
  The bases must stay **Easy** (win = enemy Core destroyed); lead re-runs the sims.
- **Cistern limit** (balance-designer): Core 4 holds 3 Cisterns: `limit: [1, 2, 2, 3]`.
- **Aura towers after a move** (combat-engineer, `towers.js`): the aura ring (and any other per-tower effect, e.g. beam
  origin) follows the tower's current `b.x, b.y` every frame, so moving a tower moves its effect.

## v40: Gravel Core, Gravel recipes, Pebble Swarm, Gravel research (user's requests, 2026-12-17)
- **Gravel Core**: already a level 4 type (Sand Core + Earth; Gravel = Sand + Earth). Tier 4 recipes below need it.

### Recipes (base-builder data in custom-elements.js; numbers below, base-builder may tune within ±15% after
comparing with the other tier 4 towers/tiles — say so)
| id | Recipe | Tower | Tile |
|---|---|---|---|
| `coal` Coal | Gravel + Fire | ~average tier 4 tower: solid hits + a **small** burn (burn ≈ 20–25% of its damage per second), ground + air | none (tower only) |
| `stone` Stone | Gravel + Earth | heavy: damage ~70, rate ~2400 ms, range ~170, ground only | block, hp 350, **`shield` 60** |
| `regolith` Regolith | Gravel + Aether | a permanent dust cloud: `aura` ~6 dps, range ~150 (wider than Sand's 95), hits ground and air, tiny/no projectile | terrain, **dust burst** (see below) |
| `purifier` Water Purifier | Gravel + Water | weak water shots (damage ~6, rate ~700, range ~160, hits air) that **filter** the target: `filter` 0.25, `filterTime` 3000 | terrain "Water Purifier": walkers crossing it are **filtered** (`filter` 0.25, `filterTime` 4000), tile power ~18 |

### Filtered minions (user chose "Filter that strips armour", 2026-12-17)
- A filtered minion takes **+`filter`** extra damage from everything (towers, burn, bleed, auras, beams, tiles,
  thorns, bursts) while `filterT > 0`: `EL.Minions.damage` multiplies the amount by `1 + e.filterAmt`
  (enemy-engineer). New applications refresh the timer and keep the higher amount. Filtered minions get a light
  cyan tint while it lasts (enemy-engineer).
- Tile fields `filter` (0–1, step 0.05) and `filterTime` (ms): applied to walkers each time they enter the tile
  (enemy-engineer). Tower fields `filter`, `filterTime`: applied on every hit, chain/splash targets included
  (combat-engineer, `combat.js`). Limits in `EL.TECH_TILE_LIMITS` and `EL.TECH_LIMITS` (balance-designer:
  filter 0–1 step 0.05 default 0; filterTime 0–8000 step 250 default 0). Dev Mode fields (ui-engineer), techtree
  keeps them (base-builder). HUD tower stats show "Filters +25% for 3 s" (ui-engineer).
- Art (art-director): `tower_purifier`, `proj_purifier`, `tile_purifier`.

### Shields (new; base-builder `structures.js`; lead draws the bar)
- Tile field **`shield`** (block tiles): every living Stone grants `shield` to each **structure** whose footprint
  touches it edge-to-edge (4-neighbour), the Core included; blocks and terrain don't get shields.
  A structure's `maxShield` = sum over its touching Stones; recomputed when tiles/structures are placed, moved,
  removed, wrecked or destroyed (`EL.Structures.refreshShields(scene)`). Works at home and in raid bases.
- `EL.Structures.damage(scene, b, amount)`: if `b.shield > 0`, the shield takes the hit first
  (× `EL.Research.value(scene,'shieldDamageMult',1)`), the rest goes to HP.
- Shields refill to `maxShield` at the start of every build phase and when a Stone is placed in the build phase.
  `shield` is clipped when `maxShield` drops.
- Bars: a light-blue shield bar above the HP bar when `maxShield > 0` (lead, GameScene/RaidScene drawBars).
  Info panel shows "Shield 60/60" (ui-engineer).

### Regolith dust burst (new tile fields; enemy-engineer `minions.js`)
- `burst` (radius in cells, 0 = off), `burstDamage`, `burstBleed` (HP/s), `burstBleedTime` (ms),
  `burstCooldown` (ms, per tile). When a walker steps onto the tile and the tile is off cooldown, every walker
  (enemy minion) within `burst` cells of the tile takes `burstDamage` and bleeds (`burstBleed` for
  `burstBleedTime`, one stack, refreshed). Flyers are not hit. A small dust puff fx (art-director `fx_dust`).
- Regolith tile: terrain, burst 1, burstDamage 4, burstBleed 4, burstBleedTime 3000, burstCooldown 1200,
  tile power ~18.
- Limits in `EL.TECH_TILE_LIMITS` (balance-designer): shield 0–300 step 5; burst 0–3; burstDamage 0–50;
  burstBleed 0–20; burstBleedTime 0–8000 step 250; burstCooldown 250–5000 step 250. Dev Mode fields (ui-engineer),
  techtree keeps them (base-builder).

### Pebble Swarm (Gravel's minion; base-builder data, art-director `enemy_pebbles`)
- `gravel.minion` = id `pebbles`, name "Pebble Swarm", ground, target 'defense', **group 4**, per pebble: hp 24,
  speed 34, damage 6, rate 800, size 9, score 5; summonCost 20 for the group. Available to Gravel Cores
  (level 4 lineage). Sturdy and slow: the opposite of Field Mice.

### Gravel research (`EL.RESEARCH.gravel`, balance-designer; effects as below)
- `strong` **Strong materials** (300 EM): "+20% health for your structures and barriers" — `structureHpMult 1.2`.
  base-builder: `hpFor` and block tiles' maxHp use it; on research, existing structures and blocks gain the extra
  max HP and the same amount of current HP. Includes the Core (it is a structure).
- `sturdy` **Sturdy defenses** (250 EM): "Shields take 30% less damage" — `shieldDamageMult 0.7`.
- `robust` **Robust minions** (250 EM): "+20% health for your minions" — `allyHpMult 1.2` (enemy-engineer:
  summoned allies at home and the player's raid minions spawn with ×1.2 max HP).

## v39: Field Mice, the Wheat minion (user's request, 2026-12-17)
- Air Cores and their Gust Wisp stay as they are (user), even though a level 2 Air Core can't win raids.
- **Wheat gets a minion**: `wheat.minion` = **Field Mice** (id `mice`), ground, target 'any', no steal (stealing
  only matters for enemy thieves). Available to Wheat Cores through the existing level 4 lineage rule
  (`EL.Summoner.lineage` already lists the whole line, so `wheat` is in it).
  Stats per mouse: hp 14, speed 85, damage 4, rate 500, size 9, score 4, **`group: 3`**, `summonCost` 15 for the
  whole group (an Imp costs 15: 52 HP, ~20 dps; three Mice: 42 HP spread over three bodies, ~24 dps, weak to splash).
- **New minion field `group`** (1–5, default 1): how many minions one summon creates, for one `summonCost`, placed
  in a small cluster around the summon point (spread ~10 px, never outside the grid).
  - Limits `EL.TECH_MINION_LIMITS.group { min 1, max 5, step 1, default 1 }` (balance-designer).
  - Summoning (enemy-engineer, `summoner.js`): raid deploys, home-defence Lodge summons, and Gateway/Illusion
    summons all create `group` minions per summon. Enemy waves keep spawning one per count (a wave entry
    `['mice', 6]` = 6 mice).
  - Dev Mode / techtree keep the field (base-builder `techtree.js`; ui-engineer `DevScene` minion editor field
    "Group (minions per summon)").
  - Lodge army rows and buttons show "Field Mice ×3" (ui-engineer).
  - Art: `enemy_mice` (art-director): a small brown mouse with a wheat-ear tail tuft, readable at size 9.

## v38: new raid bases with locks, Cactus Mage Tower (user's requests, 2026-12-17)

### Raid base difficulty scale (use these words when balancing any base the player attacks)
- **Easy**: the player can fully destroy it with as few as 70% of their available minions, placed fully at random,
  with no upgrades.
- **Moderate**: destroyable with nearly any placement and no upgrades, but only by using all available minions.
- **Hard**: needs well-thought placement of minions, even if no upgrades are needed.
- **Very Hard**: needs fully upgraded minions and well-thought placement.
"Available minions" = the raid energy pool from the Lodges the Core level allows (Core 2: one Lodge level 1 = 100;
Core 3: two Lodges level 1 = 150), without tile energy or research. "No upgrades" = level 1 Lodges, base minions.

### Raid bases (replace all of `EL.RAID_BASES`; balance-designer)
- Every base gets **`core`** (minimum home Core level) and **`needs`** (raid base ids that must be **won** first),
  like waves. Locked bases are listed greyed with the reason and can't be raided.
  | id | Name | core | needs | Difficulty | Enemy Core | Reward |
  |---|---|---|---|---|---|---|
  | `r2a` Sprout Hamlet | 2 | — | Easy | level 1 | 90 Matter |
  | `r3a` Cinder Farmstead | 3 | r2a | Easy | level 2 | 140 Matter |
  | `r3b` Brook Watch | 3 | r2a | Easy | level 2 | 150 Matter |
  **Final (lead sims, 2026-12-17):** each base has one *un-infused* Mage Tower (el null) plus its tiles. Any infused
  tower failed Easy for some home Core types (each Core allows only its own minions). Wins at 70% random:
  r2a 20/20, r3a 24/25, r3b 25/25 over every home Core type that has a fighting minion. A level 2 Air Core (Gust
  Wisps only: 2 damage, Cistern thieves) can't win any raid; that is a minion-roster issue, not a base issue.
  Layouts use only what the enemy Core's level allows (tower count, limits, compound tiers). Easy bases: 1–2 Mage
  Towers, a few tiles, no traps that need placement skill. Remove mossy/ember/tidewall. No other bases for now.
- **`EL.Summoner.raidLockReason(state, id)`** → '' or reason ("Needs Core level 3", "Win Sprout Hamlet first"), plus
  `raidUnlocked(state, id)` (enemy-engineer, summoner.js). Won bases are `state.raidsWon[id]` (lead already records it).
- LodgeScene (ui-engineer): locked targets shown grey with the reason instead of the reward, skipped by Raid! with the
  reason in the flash text; imported bases are never locked. GameScene.startRaid (lead) refuses a locked base.

### Cactus Mage Tower (base-builder data in custom-elements.js; art-director texture)
- Cactus (Grass + Fire, tier 3) gets a tower form: damages minions and makes them **bleed** (existing tower bleed
  fields). Strength: **slightly below the average tier 3 tower** (compare damage per second incl. burn/bleed with the
  other tier 3 towers; aim ~90% of their average). Hits ground; flyers like its parents' usual rule.
- Texture `tower_cactus` (art-director): a Mage Tower with a cactus crown and spines.
- Tier gate unchanged (existing `allowed` rule): needs a level 3+ Core whose level 3 type is Grass.

## v37: adversary-test fixes (user's decisions, 2026-12-16)
- **Tile energy cap** `EL.SUMMON.tileEnergyCap` 30 → **90** (user: raise or remove; 90 lets Farms matter:
  15 Farms or 30 Wheat Fields). Balance-designer.
- **Research is permanent for the game**: selling (or losing) the Library affects only the structure; completed
  research keeps working. Needing a living Library applies only to *buying* research. (Already so; keep it.)
- **Same-ingredient recipes (Water + Water) are intended**: keep allowing them.
- base-builder fixes:
  1. `EL.Tech.tier` / `ancestry` memoised (cache cleared whenever the defs change), so deep or doubled chains load fast.
  3. Removing, combining or moving a terrain tile re-runs the River flow for its neighbours (a River stops flowing
     when its Spring/flowing neighbour is gone).
  4. A wrecked Mage Tower can't be infused and a wrecked block can't be combined: "Repair it first".
  5. Base code import: a tile is kept only if its element is allowed for the imported Core (same tier/type rules as
     `Elements.allowed`, judged against the imported Core's level and line); a Core line is kept only if each step
     is a real recipe step (line[i] made from line[i-1] + a base element), else it is inferred.
  7. A stored base-stat value that is not a valid number falls back to that element's built-in value, not the
     generic default.
  8. `EL.Research`: own-property lookups only; research refuses if Matter is not a finite number ≥ cost.
- ui-engineer 9: at most 10 imported bases; importing the same layout again selects the existing entry.
- lead 10: in a raid, R (or the Retreat button) asks first: "Press R again to retreat"; a second press within 3 s
  retreats.

## v36: Wheat Core, Wheat recipes, first research (user's requests)
- **Wheat Core**: already a level 4 type (Grass Core + Aether). Nothing new except what follows.

### Four tier 4 recipes (base-builder: `custom-elements.js` data; tiles only, no tower form, no minion)
Gate (existing rule): tier 4 needs a level 4 Core whose type is an ingredient → a **Wheat Core**.
| id | Recipe | Tile | Numbers (balance-checked by base-builder, keep in data) |
|---|---|---|---|
| `farm` Farm | Wheat + Earth | terrain "Farm", +6 Summoner energy per tile | colour #d9b54a, tile power 20 |
| `thornbush` Thorn Bush | Wheat + Fire | block, hp 260, thorns 16 | colour #6b8e23, tile power 18 |
| `overgrowth` Overgrowth | Wheat + Water | terrain, slow 0.35, `blindChance` 0.3 with blind 1500 ms | colour #2e8b57, tile power 18 |
| `tree` Tree | Wheat + Air | block, hp 900, **`blocksFlyers: true`** | colour #3f7d3a, tile power 30 |
Element `power` is derived from the recipe as usual. Each gets a short desc in the user's words.
- **New tile fields** (limits in `EL.TILE_LIMITS` or the tile-limits table config.js already uses — balance-designer;
  techtree/Dev Mode must keep them — base-builder `techtree.js`, ui-engineer `DevScene` fields):
  - `blindChance` 0–1 (step 0.05, default 0): if > 0, the tile's `blind` is applied only with this chance, rolled once
    each time a walker enters the tile (enemy-engineer). 0 keeps today's behaviour (always blinds).
  - `blocksFlyers` bool (default false): flyers can't fly over this block; they treat it like a wall for walkers
    (attack it to get through, or path around it if their movement allows) (enemy-engineer).

### Research (Wizard's Library)
- `EL.RESEARCH` (balance-designer): `{ <coreType>: [ { id, name, desc, matter, effect: {...} } ] }`. Wheat:
  - `abundant` **Abundant food**: "+20% energy for your Summoners" — `effect.summonEnergyMult 1.2`, 250 EM.
  - `apple` **An apple a day**: "Your minions regain 2% of their health every second" — `effect.allyRegen 0.02`, 250 EM.
  - `natural` **Natural materials**: "Your structures and barriers regain 1% of their health every second, even
    during waves" — `effect.structureRegen 0.01`, 300 EM (not the Core, not wrecks).
- **`EL.Research`** (base-builder, new file `src/research.js`, loaded after techtree): `list(scene)` (options for the
  home Core's type, `[]` if none), `status(scene, id)` → `true` (done) / `'ready'` / reason ("Build a Wizard's Library",
  "Repair the Library first", "Not during a wave", "Needs 250 Matter", "Needs a level 4 Wheat Core"),
  `research(scene, id)` (pays Matter, sets `state.research[id] = true`, float text), `value(scene, key, dflt)` → combined
  effect value (multiplies `*Mult` keys, adds others). Research lasts for the current game (state only, not saved).
  In a raid, `scene.home.state` is used.
- Effects: `summonEnergyMult` on defence energy, raid energy and tile energy (enemy-engineer, `summoner.js`);
  `allyRegen` on summoned allies at home and in raids (enemy-engineer); `structureRegen` in `Structures.update`
  every frame for living, non-wrecked, non-Core structures and blocks (base-builder).
- **Research screen** (ui-engineer, new `src/scenes/ResearchScene.js`, key `'Research'`, overlay like Lodge/Recipes):
  title "Wizard's Library — <type> Core research", one row per option (name, desc, cost, Researched / Research
  button / reason), keys **1–9** research, **R** or the Close button closes. Never Escape. Empty list: "No research for
  <type> Cores yet". Library info panel lists completed research.
- Lead: `index.html` script tags, `main.js` scene list, `GameScene.openResearch()` launches the screen (pausing like the
  Lodge), RaidScene untouched unless needed.
- art-director: tile art `tile_farm`, `tile_thornbush`, `tile_overgrowth`, `tile_tree` (Tree visibly tall).

## v35: Level 4 Core waves (user's request)
- Four waves with `core: 4` in `EL.WAVE_LIST` (balance-designer), judged with the v31 **Wave difficulty scale**:
  - **w4a, w4b — moderate**: need towers *and* Lodges, but only what a level 4 Core can build. w4a needs w3c, w4b
    needs w3d.
  - **w4c, w4d — hard**: using everything a level 4 Core allows, most base layouts win. Both need w4a and w4b.
- Raiders may be any existing minions, bosses included; use `hpScale`/`interval`. Matter rewards sized for Core 4
  costs (cap 800). Each wave gets a one-line comment saying why it is that difficulty.
- Lead play-tests each with simulated waves on a fresh base each time: moderate on a typical Core 4 base (4 infused
  towers, 2 Lodges at level 2, a few tiles), checked against a base with no Lodges (should usually lose or nearly);
  hard on the same full base (should win, with real losses).

## v34: Level 4 Cores and the Wizard's Library (user's requests)

### Core level 4 (combine a third element)
- A level 3 Core + a **base element** whose `EL.Tech.combine(coreType, el)` gives a type in **`EL.CORE_TYPES_L4`**
  becomes level 4 of that type, paid in Matter only (`core.levels[3].matter`). Map-only pairs (`tileOnlyPair`) don't
  count. Example: Steam + Water = Mist Core, Steam + Earth = Clay, Steam + Aether = Electricity; Grass + Air = Pollen…
- `EL.CORE_TYPES_L4` (balance-designer) = every tier 3 compound reachable that way: pollen, moss, cactus, wheat,
  hotspring, river, gateway, gravel, glass, clay, electricity, mist, illusion, vertigo, shimmerpool (only ids that exist).
- `core.levels[3]` = `{ hp: 4800, towers: 4, matterCap: 800, matter: 320 }` (balance-designer may tune hp/cap/cost).
- **Core line**: the Core keeps `core.line = [L2 type, L3 type, L4 type]` (base-builder sets it on every level-up;
  basecode exports/imports it and infers it for old codes from the recipes). Helper **`EL.Elements.coreLine(core)`**
  returns it (inferring when missing).
- **Recipe gate** (`Elements.allowed`): a tier T ≥ 3 recipe opens when `core.level >= T` and one of its ingredients is
  the Core's type *at level T-1* (`line[T-2]`). So a Mist Core (line water, steam, mist) keeps Clay / Electricity / Mist
  open exactly as the Steam Core did. Refusal texts stay as now ("Needs a level 3 Steam or Sand Core").
- **Lodge armies** (`Summoner.lineage`): a level 4 Core allows its whole line plus every recipe ingredient in it (Mist:
  mist, steam, water, fire). `canUse` refusal lists include level 4 types ("Needs a level 4 Mist Core").
- `upgradeInfo` at level 3 → `{ element: true, matter, choices, upgrades }` like level 2; `coreUpgrades`/`coreUpgradeHint`
  work for level 3 → 4 ("Steam Core: add Water (Mist), Earth (Clay) or Aether (Electricity)").
- Core texture `core_<type>_4` looks grander than level 3 (art-director).

### Structure limits and levels by Core level (balance-designer, `limit` / `maxLevelByCore`, index = Core level − 1)
| Structure | limit | maxLevelByCore |
|---|---|---|
| Mage Tower | via `core.levels[].towers`: 1, 2, 3, **4** | (single level) |
| Cistern | [1, 2, 2, **2**] | [1, 1, 2, **2**] |
| Conduit | [0, 2, 5, **6**] | **[1, 1, 1, 2]** (user: no Conduit upgrades below Core 4; level 3 stays locked) |
| Generator | [1, 2, 3, **4**] | [1, 1, 2, **3**] |
| Lodge | [0, 1, 2, **2**] | [1, 1, 1, **2**] (Lodge 2 uses the existing `EL.SUMMON` level-2 energies) |
| **Wizard's Library** | [0, 0, 0, **1**] | [1, 1, 1, 1] |

### Wizard's Library (placeholder)
- `EL.STRUCTURES.library` (balance-designer): `name "Wizard's Library"`, `kind 'library'`, `texture 'library'`, size 2,
  matter 150, hp 450, `upgradeMatter []`, desc "Researches techs for your Core type (coming soon)". Appended to
  `EL.STRUCTURE_ORDER`. It does nothing yet; it can be wrecked/sold/moved like any structure.
- **Keys**: `EL.PICK_KEYS = '1234567890k'` (lead; '-' and '=' already zoom the map). `scene.picks` = the first five structures (keys 1–5), the five
  elements (6–0), then any further structures (Library = **K**). The HUD build bar shows each pick's key from
  `scene.picks` / `EL.PICK_KEYS` and keeps the Library in the structures group (ui-engineer).
- Selecting the Library: info panel says "Research for <Core type> Cores: coming soon" and has a **Research [R]**
  button → `scene.openResearch()` (lead: a banner saying research for that Core type is coming soon). Key **R**.
- Texture `library` 2x2 (art-director): a stone tower/hall with books, a dome and an arcane glow.

## v33: Dev Mode tech tree pan and zoom (user's request)
ui-engineer, `DevScene.js` only. The tree will grow, so it stops shrinking to fit the left panel:
- **Layout at natural size**: fixed column spacing (~170 px per tier) and row spacing (~78 px), labels under nodes
  (or to the right), no squeezing. The tree may be larger than the panel.
- **Tree camera**: a second camera whose viewport is the tree panel between the header and the preview strip
  (about x 0..TREE_W-2, y 70..700). Tree graphics, labels and hit zones live only in that camera (main camera ignores
  them); the title, help text, preview, zoom buttons stay in the main camera (tree camera ignores them). Hit zones keep
  working through the camera.
- **Pan**: drag with mouse/finger on the tree (a press that moves < 6 px is still a click on a node); keyboard: the
  arrow keys keep moving the node cursor and the camera follows it (scrolls just enough to keep it in view);
  **W A S D** also pan the view freely.
- **Zoom**: mouse wheel zooms toward the pointer; on-screen buttons **+**, **−**, **Fit** in the tree panel's corner
  (taps); keys **+/=** in, **−** out, **F** fit. Zoom range 0.4–2; Fit shows the whole tree centred (capped at 1).
  Two-finger pinch is a nice-to-have.
- Keep the view (scroll + zoom) when the tree redraws (select, save, new); open Dev Mode on Fit. Update the help line.
  No new key may collide with existing ones (B N S G E I R P Delete, arrows, Enter, Space); never bind Escape.

## v32: Area markers, cheaper Aether, tougher Cactus (user's requests)
- **Area markers** (lead, `GameScene` drawing): every placed tile whose def has an effect area (`tile.area`, in
  cells, Chebyshev: Pollen 1, Hot Spring 2, Mist 2) shows a faint square in its element colour over the
  `(2·area+1)²` cells it affects (fill alpha ~0.08, outline ~0.35). Tiles with area 0 (Dust, Vertigo Field, …) affect
  only their own cell: selecting one, or hovering a cell with an element picked to place, outlines exactly the cells it
  would affect (its own cell for area 0). Wrecked tiles show no marker.
- **Aether** base price 22 → **16** EP (balance-designer, `EL.ELEMENT_DEFS.aether.power`). Compound prices derive from
  their recipe, so every Aether compound drops by 6 per Aether in its family tree (Sunbeam 33 → 27, Wheat 56 → 44).
- **Cactus** tile HP 50 → **150** (base-builder, `custom-elements.js` data), still below Sand (160) and Gravel (280).

## v31: Sunbeam is a laser, wrecked buildings (user's requests)

### Wave difficulty scale (use these words when balancing any wave)
- **Very easy**: the Core alone beats the wave without taking much damage.
- **Easy**: the Core alone beats the wave but is heavily damaged.
- **Moderate**: towers and Lodges are needed, but nothing beyond the towers and Lodges the current Core can build.
- **Hard**: using every available resource, most base layouts beat the wave.
- **Very hard**: only very precise placement of the available resources beats the wave.

### 1. Beam towers (Sunbeam)
- New tower field **`beam`** = damage per second (0 = off). Limits `EL.TOWER_LIMITS.beam = { min 0, max 200, step 1,
  default 0 }` (balance-designer). Dev Mode tower editor gets a "Beam damage per second (0 = shoots)" field next to
  Aura (ui-engineer, same pattern as `aura`).
- combat-engineer (`towers.js`): a tower with `beam > 0` fires no projectiles. It **locks onto one minion** (picked
  with `findTarget`) and keeps it until that minion dies or leaves range (or `minRange`); then it picks again. Every
  frame it deals `beam * dt/1000 * matchup(element, minion.element)` (times `airBonus` on flyers), and draws a
  straight line from the tower top (`b.x, b.y - 22`) to the target in the element's colour (a thick soft line under a
  thin bright core, flickering slightly); hide it when there is no target. damage/rate/projSpeed/burn/slow/bleed/
  chain/splash/push are ignored for beam towers. Clean the line up when the tower is sold or wrecked (like `auraFx`).
  `EL.Towers.stats(b)` reports `beam`.
- **Sunbeam** (base-builder, `custom-elements.js` data): tower `beam: 30`, `burn: 0`; every other field kept.

### 2. Wrecked buildings
- At home (not in raids), a structure whose HP reaches 0 is **wrecked**, not deleted: `b.hp = 0`, `b.wrecked = true`,
  burst + small shake as now, sprite tinted `0x555555` at alpha 0.6. It stays in `state.structures` and the grid,
  keeps its level, element, spent Matter/Power, Conduit grant and Cistern capacity. **Blocks no longer refund Power
  when broken** (they come back instead). The **Core** is unchanged (0 HP = game over). In **raids** nothing changes
  (enemy buildings are removed as now).
- New helper **`EL.Structures.isUp(b)`** = `b && !b.dead && !b.wrecked`. Every module uses it wherever a structure
  must *work* or *be a target*.
- A wreck does nothing: towers don't fire/aura/beam, Lodges don't summon, Generators give no Matter, tiles/blocks have
  no effect (no lure, confuse, slow, damage, illusion summons). Minions **never target** a wreck and **walk through** its
  cells (pathing treats them as empty); projectiles/splash don't hurt it.
- **Repair**: in the build phase wrecks heal at `EL.WRECK_REGEN` (fraction of max HP per second, **0.1** = 10 s from 0;
  balance-designer) instead of `STRUCTURE_REGEN`. When HP reaches max, `wrecked = false`, tint and alpha clear.
- Wrecks can be sold (normal refund) and moved if moving is allowed; **upgrading** one is refused: "Repair it first".
- HUD info panel (ui-engineer): a wreck shows "Wrecked: repairs between waves (NN%)" and its HP bar; the build bar
  counts are unchanged (a wreck still counts against limits).

## v30: Level 3 Core waves, 5th Conduit (user's requests)
- **Four waves for a level 3 Core** (balance-designer: `EL.WAVE_LIST`, `core: 3`): two **easy** ones (need either
  Core 2 wave cleared, like w2a/w2b need w1) and two **moderate** ones (need both easy ones). They may use compound
  minions (Steam Phantom, Sand Golem, Grasshopper, Spring Naiad, Mirage Djinn) as raiders; Matter rewards sized for
  Core 3 costs (first clear only, as now). enemy-engineer checks waves.js handles `core: 3`, compound minion types as
  raiders and the wave picker.
- **Conduits** limit `[0, 2, 5]` (was [0,2,4]) → +90 EP possible at Core 3 (balance-designer comments).

## v29: Structure level caps by Core level, Splash nerf, Flame tower-only (user's requests)
1. **Upgrade caps by Core level** (balance-designer: config; base-builder: `upgradeInfo`): new structure field
   `maxLevelByCore: [L1, L2, L3]` = highest level that structure may reach at each Core level (missing → EL.MAX_LEVEL).
   - Summoner's Lodge `[1,1,1]` (no upgrades for now; `upgradeMatter` can stay for later).
   - Elemental Generator `[1,1,2]`, limit `[1,2,3]` (was [1,2,4]).
   - Elemental Cistern `[1,1,2]`, limit `[1,2,2]` (was [1,2,3]).
   - Conduit and Core unchanged.
   `upgradeInfo`: at the cap → `{ max: true }` if no Core level raises it, else `{ blocked: 'Needs a level 3 Core' }`
   (the lowest Core level whose cap is higher). Base codes / raid bases clamp structure levels to the cap for the
   layout's Core level (base-builder, basecode.js). HUD shows the reason, never "undefined" (ui-engineer).
2. **Splash nerf** (combat-engineer: a tower's `push` shoves only the **aimed** target — not splash victims or
   chain jumps; balance-designer: Splash tower numbers). Pushing tiles (Gust Field etc.) unchanged.
3. **Flame is tower-only** (base-builder, custom-elements.js: `tile: null`). The Recipe book then shows "Tower".

## v28: Core-gated tier 3, Recipe tiers, block regen, no Matter in waves, Core-typed armies, tower refunds, single-level towers (user's requests)
1. **Tier 3 needs its Core** (base-builder, `EL.Elements.allowed`): tier = 1 for base elements, else 1 + max tier of
   its recipe ingredients (`EL.Tech.tier(id)`, new helper; Dev Mode compounds included). Tier 2 keeps today's rule
   (level 2+ Core whose ancestry shares a base element). **Tier 3+** is allowed only if the Core is **level 3** and its
   type is a direct ingredient of one of the element's recipes (main or alt). Examples: Mist → Steam Core; Pollen →
   Grass or Mirage Core; Clay → Steam or Sand Core; Cactus → Grass or Sand Core; Hot Spring → Spring or Steam.
   Refusal text: "Needs a level 3 Steam Core" (list the options with "or"). Applies to towers, tiles and the Recipe book.
2. **Recipe book by tier** (ui-engineer, RecipeScene): sections "Tier 2 — two base elements" and "Tier 3 — needs a
   level 3 Core" (more if Dev Mode adds deeper tiers), each with a heading; locked recipes show the reason.
3. **Blocks regenerate between waves** like structures (base-builder, structures.js regen loop): `kind:'block'`
   included (same `EL.STRUCTURE_REGEN`); terrain tiles have no HP loss, so they are skipped.
4. **No Matter during waves** (base-builder): Generators produce only in the build phase, like the Core trickle.
   balance-designer reviews the build-phase economy (generators were the only in-wave income).
5. **Lodge armies follow the Core type** (enemy-engineer, `EL.Summoner.canUse`): a minion is usable only if its
   `element` is in the Core's **lineage**: level 2 Core of element E → [E]; level 3 type T → [T, ...T's recipe]
   (Sand → sand, fire, earth: Sand Golem? (sand minion), Imp, Rock Golem). No Core element → nothing.
   Refusal: "Needs a Water, Steam or Water Spring Core" style text from the lineages that contain it.
   `cleanArmy` fallback: if the default army is empty after filtering, use the cheapest usable minion ×3.
   Home defence, raids and the Lodge screen use the same rule; summonOnly tiles (Illusion Pool) ignore it.
6. **Selling a tower refunds 100% of its Power** (base-builder, structures.js sellValue): `power: spentPower`
   for towers (Matter stays × SELL_REFUND). Conduit grant take-back unchanged.
7. **Towers have one level** (balance-designer: mage `upgradeMatter: []` or equivalent; base-builder: canUpgrade
   refuses towers "Towers grow through elements, not levels"; ui-engineer: no Upgrade button/key text and no
   "Level" line for towers). Old saves: towers above level 1 drop to level 1 (HP rescaled) and the Matter spent on
   their upgrades is refunded once on load.

## v27: Cheaper tiles, full refund for broken blocks (user's request)
- `EL.TILE_COST_MULT = 0.6` (balance-designer). Everything a player pays for a **tile** (placing an element on a
  cell, or adding one to an existing tile) is the stored price × this multiplier, rounded, minimum 1, before any
  discount aura. Towers and the Core are unchanged. Stored prices (base tile `power` in Dev Mode, derived compound
  tile totals) are NOT changed: the multiplier is applied only where the player pays (`EL.Elements.cost`).
- `EL.Elements.tilePrice(n)` → `Math.max(1, Math.round(n * EL.TILE_COST_MULT))`, used by every player-facing tile
  price (build bar, info panel title, Recipe screen). Dev Mode keeps showing stored prices and adds a note
  "Players pay × 0.6 for tiles".
- **Broken blocks refund 100%**: when minions destroy a `kind: 'block'` structure at home, the player gets back its
  `spentPower` (float text "+N EP"), the same as removing it. Not in raids (the base there isn't the player's).

## v26: Vertigo (Mirage + Air), Shimmerpool (Mirage + Water), Mirage tower step
### Mirage tower step
- Mirage gets a tower form: **Mirage Mage Tower**, `inert: true` (no attack, no range ring), like the old Sand step.
  Air tower + Aether (or Aether tower + Air) makes it; + Air → **Vertigo** tower. Its panel's "Can become" line
  lists only tower results (Earth → Pollen, Aether → Illusion, Water → Shimmerpool are map-only and refused).

### Confusion (new effect; enemy-engineer owns the state, combat-engineer applies it from towers)
- `EL.Minions.confuse(scene, e, ms)`: if not already confused and not immune, the minion **turns around**: for `ms`
  it walks back toward where it spawned (`e.spawnX/spawnY`, recorded at spawn), does not attack, and drops its
  target; then it re-targets and gets `EL.CONFUSE.immune` ms of immunity. Bosses × `EL.CONFUSE.bossMult`.
  Flyers fly back the same way. A dizzy icon (`fx_confused`, art-director) floats above it; fall back to a tint.
- **Tower fields** `confuse` (chance per hit, 0–1) and `confuseTime` (ms, 0–4000). Rolled in `EL.Combat.apply` on
  a hit that lands (an evaded hit does nothing).
- **Tile field** `confuseTime` (ms): a walker that enters the tile is turned around once per tile (remember the tile
  on the minion); flyers unaffected.

### Shimmerpool — a decoy (tile only)
- Tile kind **block** (it has hp, can be attacked and destroyed, blocks movement like other blocks).
- New tile field **`lure`** (cells, 0–4): walkers whose position is within `lure` cells (Chebyshev) of a living lure
  tile take it as their target instead of their usual one (`findTarget` checks lure tiles first, nearest wins) and
  attack it until it breaks; thieves carrying loot ignore it. Flyers ignore lures. Works in raids the same way.

### Starting numbers (balance-designer reviews; costs are derived from recipes)
| | Tower | Tile |
|---|---|---|
| Mirage (step) | inert, hp 250 | Mirage Field unchanged |
| Vertigo | dmg 5, rate 450, range 170, hitsAir, confuse 0.2, confuseTime 1500, hp 220 | **Vertigo Field** (terrain): confuseTime 2000, walkers only, hp 80 |
| Shimmerpool | — | **Shimmerpool** (block): lure 2, hp 300, no damage |
- `EL.CONFUSE = { immune: 2000, bossMult: 0.4 }`.

## v25: Illusion (Mirage + Aether)
- Mirage is tile-only, so **Illusion** (`illusion`, recipe `['mirage','aether']`) is a **tile only** (terrain): a
  Mirage Field + Aether. Core gate as usual (Air or Aether level 2+ Core allows Mirage's family).
- It works like a Spiritual Gateway, home defence only (never in raids), but it does not use the Lodge army: new tile
  field **`summonOnly`** (a minion id, default `''`). A summoning tile with `summonOnly` set spends its own `summon`
  energy per home wave on that minion only, ignoring the army and `canUse`.
- **Shade Illusion** (`illusion.minion`, id `illusion`): a translucent copy of the Aether Shade — much weaker and
  cheaper. Never offered in the Lodge (canUse needs a level 3 Illusion Core, which doesn't exist; cleanArmy drops it).
  Starting numbers (balance-designer): like Shade (target core, speed 40, size 16) but hp 40, damage 6, rate 1000,
  summonCost **10**, score 0. Tile "Illusion Pool": summon **20** per home wave (2 illusions), summonOnly 'illusion'.
  (balance-designer: at cost 10 an illusion is ~15% worse per energy than a Shade; illusionMax 2.)
- Caps: `EL.SUMMON.gatewayMax` counts only summoning tiles **without** `summonOnly`; new `EL.SUMMON.illusionMax`
  (balance-designer, e.g. 2) caps tiles **with** `summonOnly`.
- UI: panel "Summons Shade Illusions: N energy per home wave (each costs C)"; Dev Mode tile field summonOnly (select
  of minion ids + none); Lodge line counts illusion energy separately.

## v24: Mirage Core replaces the Dust Core (user's request)
- `EL.CORE_TYPES_L3` = grass, spring, sand, steam, **mirage** (dust removed). A level 2 **Air** Core + Aether or a
  level 2 **Aether** Core + Air becomes a level 3 Mirage Core. Earth + Air no longer upgrades a Core (refused with the
  usual "no level 3 type" text); Dust stays an element for tiles (Dust tile unchanged).
- **Dust Devil** leaves the game: `dust.minion` = null, so the Lodge never offers it. Armies that still list `dust`
  drop it on load / when the Lodge opens (enemy-engineer: summoner sanitizes `state.army` against valid minions).
- **Legacy:** a base code (or anything) holding a level 3 Dust Core still loads as a level 3 Dust Core (works as a
  Core; no minion); it just can't be made any more. basecode.js accepts `dust` as a legacy L3 type.
- **New minion — Mirage Djinn** (`mirage.minion`, id `mirage`), unlocked by the Mirage Core like the other L3 minions:
  a flyer shrouded in illusions. New minion field **`evade`** (0–0.6): chance that a projectile or chain jump aimed at
  it passes through harmlessly (shows a brief "miss" shimmer). Splash still hurts it (it's not the target); auras,
  tiles, burn and bleed ticks are unaffected. Works for raiders and for the player's summoned allies.
  Starting numbers (balance-designer decides): flying, target any, hp 70, speed 60, damage 12, rate 800, evade 0.35,
  size 14, score 20, summonCost 20.
- Minion tech limit `evade` {0, 0.6, 0.05, 0} in config; techtree minion field; Dev Mode field; Lodge shows
  "Evades 35% of shots"; enemy info text likewise.

## v23: Sand recipes — Gravel, Glass, and the unfinished Sand tower
### Sand as a tower stepping stone (user's choice)
- Sand gets a tower form: **Unfinished Sand Tower** — `inert: true` (new boolean tower field, default false). An inert
  tower never targets or fires and shows no range ring; it keeps its hp and can be attacked, sold, moved, upgraded.
  Earth + Fire (either order) on a Mage Tower makes it; adding **Earth → Gravel**, **Fire → Glass**.
  Its info panel says what it can become (from recipes that contain `sand` and whose result has a tower).
- Sand tiles are unchanged (Sandstone Block).
- Only Gravel and Glass use the step; Clay's Sand + Water stays tile-only (Clay tower comes from Steam/Mud).

### v23.1: the Sand tower is a sandstorm aura (replaces "unfinished")
- Sand's tower becomes **Sand Mage Tower**: `inert` false. It fires no projectiles; instead an **aura** of radius
  `range` around it: every minion inside takes `aura` damage/s (tiny, constant, as dot like burn) and is blinded for
  `auraBlind` ms, using the same blind rules as tiles (not while already blind or immune; immunity
  `EL.BLIND.immune` afterwards; bosses × `EL.BLIND.bossMult`). Flyers only if `hitsAir`.
- New tower fields `aura` (0–20 dmg/s) and `auraBlind` (0–6000 ms); limits in EL.TECH_LIMITS. A tower with
  `aura` > 0 never fires projectiles. Elemental matchup applies to the aura damage.
- `EL.Minions.blind(scene, e, ms)` (enemy-engineer) applies blindness with the tile rules; tiles and the aura use it.
- Combat-engineer: towers with aura tick in `Towers.update`; a faint swirling sand ring shows the aura while
  minions are in it (texture by art-director, `fx_sandstorm`, drawn under the tower; draw a circle if missing).
- Still: Sand + Earth → Gravel, Sand + Fire → Glass on that tower; Sand + Water refused on towers.
- The Sand map tile keeps its name, Sandstone Block. `inert` stays as a Dev Mode option (no element uses it).
- Numbers: range 95, aura 3, auraBlind 1500, hp 300, **hitsAir true** (user: the tower's sandstorm hits flyers too).

### Recipes (base-builder data; numbers reviewed by balance-designer)
| Recipe | Result | Tower | Tile |
|---|---|---|---|
| Sand + Earth | Gravel (`gravel`) | stronger Earth: lobbed splash, ground only — dmg 38, splash 72, rate 1700, range 210, minRange 55, hp 400 | **Gravel Block** (block): hp 280, resist water 0.5 / air 0.75, no passBy (Air can't pass) |
| Sand + Fire | Glass (`glass`) | like Clay, lower hit, harder bleed — dmg 5, rate 650, range 160, bleed 5 per stack, 5 stacks, 3000 ms, ground only, hp 220 | **Glass Shards** (terrain): no slow, walkers gain a stack every 1000 ms, bleed 4 per stack, up to 3, 3000 ms; hp 80 |
| Earth + Fire (tower) | Sand | **Unfinished Sand Tower**: inert, hp 300 | unchanged |

## v22: Steam recipes, Clay, two Lodges, Generators 1-2-4
### Recipes (base-builder data; numbers by balance-designer)
| Recipe | Result (id) | Where | Effect |
|---|---|---|---|
| Steam + Fire | Hot Spring (existing) | — | new `alt` `['steam','fire']` |
| Fire + Water + Earth: Steam + Earth, Mud + Fire, Sand + Water | Clay (`clay`) | tower, and tile since v22.1 | projectile that makes minions **bleed** |
| Steam + Water | Mist (`mist`) | **tile only** (terrain) | blinds walkers **and flyers** within `area` 2 (Dust: own tile; Pollen: 1) |
| Steam + Aether | Electricity (`electricity`) | **tower only** | high damage, fast attacks, short range |

- Clay's main recipe is `['steam','earth']` with `alt: [['mud','fire'],['sand','water']]` (Sand + Water works on the map: see v22.1). Final numbers: custom-elements.js; Electricity raised to 18 dmg / 500 ms / range 115 by the lead.
- Tower-only compounds have `tile: null`; tile-only ones `tower: null` (as today).

### Clay tile: Sand + Water (v22.1)
- Clay gets a tile form so Sand (tile-only) + Water makes Clay on the map; the tower form keeps Steam + Earth and
  Mud + Fire. `alt` adds `['sand','water']` again. Tile "Clay Pit" (terrain, area 0): sticky (`slow` 0.25, walkers only)
  and sharp — a walker standing on it gains one bleed stack every `bleedEvery` ms (1000), up to `bleedStacks` 3, each
  `bleed` 2 HP/s, lasting `bleedTime` 3000 ms after the last stack (so bleeding continues after it walks off).
  Flyers unaffected. hp 100. Uses the same minion bleed fields (bleedT, bleedStacks, bleedDps, bleedMul = 1).
- New tile fields `bleed` 0–20, `bleedTime` 0–8000, `bleedStacks` 1–10, `bleedEvery` 250–4000 (EL.TECH_TILE_LIMITS).
- The tile's stacks and the tower's stack together on one minion (cap = the larger cap; dps = the larger).

### Bleeding (new tower fields; combat-engineer applies on hit, enemy-engineer ticks it)
- (2026-12-15, user) Tower level changes nothing in combat (damage, range, rate, aura, burn, bleed): a tower's strength comes from its elements. Upgrades only raise HP (structures.js hpFor).
- Water Spring + Air has no recipe, by the user's decision.
- `bleed` (damage/s per stack, 0–20), `bleedTime` (ms, 0–8000), `bleedStacks` (max stacks, 1–10).
- Each hit adds one stack (up to `bleedStacks`) and refreshes the duration; while bleeding a minion takes
  `bleed × stacks` damage/s, then all stacks end together. Unlike burn (one source, no stacks), bleeding grows with
  sustained fire. Hits flyers too if the tower hits air. Tint: dark red while bleeding.
- Minion fields: `bleedT`, `bleedStacks`, `bleedDps`. Ticks in minions.js next to burn. Elemental matchup applies
  as for the tower's element (use `EL.matchup(towerElement, e.element)` captured at hit time, or 1 if simpler).

### Two Summoner's Lodges at Core level 3 (balance-designer limit; enemy-engineer + ui-engineer)
- `EL.STRUCTURES.lodge.limit` = `[0, 1, 2]`.
- **Home defence:** each living Lodge has its own pool (`defenceEnergy[its level]`, tile energy is added once, to the
  first Lodge) and summons next to itself from the shared army list.
- **Raids:** raid energy = the best Lodge's `attackEnergy` + `EL.SUMMON.secondLodgeRaidShare` (0–1, balance-designer)
  × the second Lodge's `attackEnergy` + tile energy. The Lodge screen [L] opens from any Lodge and shows the total.

### Elemental Generators 1-2-4 and the Core trickle (balance-designer; base-builder if code needs it)
- `EL.STRUCTURES.generator.limit` = `[1, 2, 4]` (now buildable at Core level 1).
- `EL.MATTER_RATE` may become an array by Core level (`[l1, l2, l3]`, EM/s, build phase); base-builder makes the
  Core trickle read `EL.MATTER_RATE[coreLevel-1]` when it is an array, a number otherwise. Rebalance it so a player
  who builds the Generators ends up roughly where the old economy was at each Core level (old: Core 6/s flat in
  the build phase, Generators 0/1/2 × 1.5/2.5/3.5 EM/s in both phases), and one who doesn't is a bit poorer.
  Chosen: `EL.MATTER_RATE = [4.5, 4, 4]` → 6 / 7 / 10 EM/s with all level 1 Generators; 4.5 / 4 / 4 without. Second-Lodge raid share 0.5.

## v21: Water Spring recipes (Hot Spring, River, Spiritual Gateway, Moss alt)
All three new compounds are **tile-only** (`tower: null`, `kind: 'terrain'`), like Water Spring. Their costs are
derived from the recipe as usual. Water Spring + Air is not defined yet (left out on purpose).

| Recipe | Result (id) | Effect |
|---|---|---|
| Water Spring + Fire | Hot Spring (`hotspring`) | heals friendly minions (allies) within `area` cells by `heal` HP/s |
| Water Spring + Earth | Moss (existing) | new `alt` recipe `['spring','earth']` |
| Water Spring + Water | River (`river`) | slows walkers; when flowing, pushes them along its flow direction |
| Water Spring + Aether | Spiritual Gateway (`gateway`) | summons allies from the army during home waves, `summon` energy per wave |

### Discount auras count the result of a combine (v21.1)
- A combine (an element added onto a tile, or onto an infused tower) still costs the **added** element's price at
  the target, but a discount aura applies if the added element **or the result** is in the aura's `discountFor`
  family (lineage). So next to a Water Spring, Spring + Fire → Hot Spring, Spring + Aether → Gateway and
  Spring + Earth → Moss are 30% cheaper, like Spring + Water → River already was. Same rule for Moss's aura.
- `EL.Elements.cost(scene, el, target, resultId)` — optional `resultId` widens the family check; the HUD's
  combine previews pass the result so the shown price matches what is charged.

### New tile fields (Dev Mode limits in `EL.TECH_TILE_LIMITS`, numbers by balance-designer)
- `heal` 0–30: HP/s restored to living **allies** (state.allies) within `area` cells (Chebyshev, 0 = on the tile),
  never above maxHp. Several Hot Springs don't stack: an ally gets the highest `heal` in reach. Never heals raiders.
- `flow` true/false: the tile can flow (River). `pushDir: 'flow'` pushes along the tile instance's `flowDir`.
- `summon` 0–60: energy per home wave (Spiritual Gateway). Not added to raids, not added to the Lodge's pool.

### River flow (base-builder: decides `tile.flowDir`; enemy-engineer: applies it)
- A River tile instance has `flowDir: {dx, dy}` (one of the 4 directions) or `null` (still water: slow only).
- Decided when the River is made (combine / Save / move), from its 4 neighbours, first match wins:
  1. a neighbouring **Water Spring** tile → flow away from it (`dir = river - spring`);
  2. a neighbouring River whose `flowDir` points into this cell → continue that flow;
  3. any other neighbouring **flowing** River → flow away from it. (A still River never starts a flow: a row of
     Rivers laid first stays still until a Water Spring touches it, then the current runs down the row.)
  A direction that would point into a Water Spring tile is skipped. No match → `null`.
- When a Water Spring or River appears next to a **still** River (null), that River is re-decided (and the chain
  downstream of it, once). A River that already flows keeps its direction, also if its source is removed.
- Pushes walkers only (flyers fly over), `push` px per tile pulse along `flowDir`, plus `slow`.
- Art: one texture with the current pointing right; the sprite is rotated by `flowDir` (still water: no arrow
  overlay, or a calm variant `tile_river_still`).

### Spiritual Gateway (enemy-engineer, summoner.js)
- At the start of each home wave every living Gateway gets `summon` energy (its own pool, separate from the
  Lodge's). Every `EL.SUMMON.interval` ms it summons the next affordable type from `state.army` (same order and
  `canUse` rules as the Lodge; a Gateway works without a Lodge) next to itself. Never in raids.
- Balance (balance-designer): energy per EP spent should be in line with the Lodge
  (Lodge 90 EM → 20/30/40 energy per wave) and Grass/Wheat; consider a per-base limit if stacking Gateways is too
  strong (e.g. `EL.SUMMON.gatewayMax`).

## v20: Dev Mode "Save to game" and change-only storage
Goal: Dev Mode is the user's editor; edits should reach the game's code without exporting or asking the lead.

### 1. Change-only storage (base-builder, src/techtree.js)
- A built-in compound edited in Dev Mode is stored as a **patch**: only the fields (deep: tower.*, tile.*, minion.*;
  recipe/alt/strongVs/weakVs as whole arrays) that differ from the built-in at save time, as
  `{ id, patch: {...}, edited: true }`. On load the patch is laid over the **current** built-in, so later built-in
  changes to fields the user never touched still arrive. A patch that ends up empty is not stored.
- Compounds the user created (no built-in) and user deletions are stored as today.
- Legacy entries (whole copies with `edited: true`) are converted once on load into a patch against the current
  built-in, and the store is rewritten.
- Base-element overrides already store only fields that differ from config.js; keep that, and make sure a stored
  override is merged field-by-field over the shipped `EL.BASE_ELEMENT_OVERRIDES` entry rather than replacing it.
- `EL.Tech.changedIds()` → ids with stored (browser-only) changes; `EL.Tech.gameData()` → `{ elements: [...],
  baseOverrides: {...} }`, exactly what `exportText()` prints (the full effective set).
- `EL.Tech.clearLocalChanges()` clears both stores (after "Save to game" succeeds the files hold the same values).

### 2. Save endpoint (qa-tester, tools/serve.mjs)
- `GET /__dev/ping` → `{ ok: true, save: true }`.
- `POST /__dev/save` with JSON `{ elements: [...], baseOverrides: {...} }` (max 2 MB). Only from a loopback client
  (`127.0.0.1` / `::1`) and with an `Origin`/`Host` of `localhost`/`127.0.0.1` on this port; otherwise 403.
- The server never writes text it received as code: it checks the shapes (array of objects with string `id`; plain
  object of objects), then writes `src/custom-elements.js` itself with the same header/format as `exportText()`
  (JSON.stringify with 2-space indent). Writes to a temp file then renames. Replies `{ ok: true, file, bytes }` or
  `{ ok: false, error }`.

### 3. Dev Mode button (ui-engineer, src/scenes/DevScene.js)
- On start, Dev Mode calls `/__dev/ping` (only when `location.hostname` is localhost/127.0.0.1). If it answers, the
  bar shows **Save to game [G]**; elsewhere (GitHub Pages, artifact) the button is absent and Export stays.
- G / the button: POST `EL.Tech.gameData()`; on success "Saved to src/custom-elements.js — Commit and push to
  publish", then `EL.Tech.clearLocalChanges()`; on failure show the error.
- Show a small "Changed in this browser: Grass, Steam" line from `changedIds()` (or "No browser-only changes").

## v19: Level 3 Core minions
- Every level 3 Core type gets a minion, stored as `minion` on its compound in `src/custom-elements.js` (the Dev Mode
  format; `EL.Tech` registers it into `EL.MINIONS` with `element` = the compound id). Roles (ids are fixed):

  | Compound | id | Name | Role | target | flying | size |
  |---|---|---|---|---|---|---|
  | Grass | `grass` | Grasshopper (user-made) | cheap, fast swarmer | any | no | 8 |
  | Water Spring | `spring` | Spring Naiad | sturdy walker that heads for the Core | core | no | 15 |
  | Sand | `sand` | Sand Golem | cheaper, faster, weaker Rock Golem that hits towers | defense | no | 17 |
  | Steam | `steam` | Steam Phantom | flyer that attacks towers (flies over blocks) | defense | yes | 14 |
  | Dust | `dust` | Dust Devil | flying thief, sturdier than the Gust Wisp, steals less | resource | yes | 13 |

- Numbers (balance-designer): every minion's value per Summoner energy (hp x dps / summonCost, adjusted for speed,
  flying and targeting) sits near the base minions'; level 3 minions may be ~10–20% better than base ones (they need
  a level 3 Core). `reward: 0` always.
- **Summoning rule:** a compound's minion can be put in the army only while the Core is level 3 **of that type**
  (`EL.Summoner.canUse(scene, type)` → true | reason; base minions always true). The Lodge lists only usable types;
  `setArmy` drops others; if the Core changes, unusable entries are skipped when summoning.
- Art: hand-drawn textures `enemy_<id>` for the five (art-director), never replaced by the generic
  `EL.makeMinionTexture` (add the five ids to its skip list).
- Waves are unchanged (they still use the base minions only).

## v18.1: Level 3 Core by combining (fix)
- Bug: the build bar only offers base elements, so a player could never "drop Grass on the Core".
- Rule now: dropping a **base element** on a level 2 Core combines it with the Core's element through the tech tree
  (`EL.Tech.combine(core.element, el)`), exactly like infusing an already-infused tower. If the result is in
  `coreChoices(core)` the Core becomes that level 3 type for levels[2].matter Matter and no Power
  (Earth Core + Aether → Grass, + Fire → Sand, + Air → Dust; Water + Aether → Water Spring, + Fire → Steam;
  Fire + Water → Steam, + Earth → Sand; Air + Earth → Dust; Aether + Earth → Grass, + Water → Water Spring).
  Otherwise the reason names the elements that work: "Earth Core: add Aether (Grass), Fire (Sand) or Air (Dust)".
  Dropping one of the compounds directly (if it can ever be picked) still works.
- HUD: Core panel "Level 3: add Aether (Grass), Fire (Sand) or Air (Dust) — 180 EM"; [U] / the button explains the
  same; the element ring on the cursor marks the Core for the elements that work.

## v18: Waves are an auto-battle; moving structures and tiles

### Commands are frozen during a wave (lead + ui-engineer)
- While `state.phase === 'wave'` the player only watches. Allowed: camera pan/zoom (keys and mouse), pause [P],
  menu [M], recipe book [B], selecting something to read its info (tap/Enter with nothing picked). Blocked: picking
  structures/elements (keys 1–0, build bar), placing, infusing, combining, upgrading [U], selling/removing [X],
  moving [V], the Lodge [L]. A blocked action shows "Auto-battle: wait for the wave to end" (once per press).
- `GameScene.locked()` → true during a wave; GameScene gates its keys, taps, `tryUpgrade`, `trySell`, `openLodge`,
  `startMove`. When a wave starts, `state.pick` and `state.moving` are cleared.
- HUD (ui-engineer): `EL.Hud.pick` refuses while `scene.locked && scene.locked()`; during a wave the build bar and
  the Upgrade/Sell/Move buttons look disabled, and a small "Auto-battle" label shows. Any HUD button that acts on the
  base goes through GameScene methods (or checks `locked()`).

### Moving structures and element tiles (base-builder + lead)
- Build phase only, free, keeps everything (level, hp, element/infusion, spentPower/spentMatter, grants, upgrades).
  Works for every structure including the Core and the Lodge (any size) and for element tiles (terrain and blocks).
- API (base-builder):
  - `EL.Structures.canMove(scene, obj, c, r)` → true | reason. `c, r` = new top-left cell. The footprint must be in
    the grid and free (ignoring `obj` itself; terrain tiles block structures as for placing; a terrain tile may move
    onto any cell where a tile could be placed).
  - `EL.Structures.move(scene, obj, c, r)` → true | reason. Updates the grid/terrain registry, `c/r/x/y`, the sprite
    and anything attached (hp bar, infusion visuals, effects), and invalidates whatever placing/selling invalidates
    (pathing caches, Spring/Moss aura lookups). Handles terrain tiles too (so GameScene calls one function).
- Input (lead): select an object, press **V** (or the HUD Move button) → `state.moving = obj`; the cursor shows the
  object's ghost over its whole footprint (white = can move, red = blocked, red-filled cells = occupied); tap/Enter
  drops it there; **Q** cancels; picking something from the build bar cancels the move.
- HUD (ui-engineer): "Move [V]" button in the info panel for structures and tiles; while moving, the panel says
  "Moving <name>: tap a free spot (Q cancels)".

## Other structures
- Elemental Cistern `cistern` (kind `'cistern'`, +`store` x level Matter cap, minions with `steal` rob it) and
  Elemental Conduit `conduit` (kind `'conduit'`, gives `income` EP/s per level during waves) — see v9.
  Both cost EM, upgrade with `upgradeMatter`, do **not** count toward the tower limit.
- Structures and elements both have `unlock: N` = waves cleared needed (`state.cleared`).

## Structure object (`state.structures[]`)
`{ type, def, category:'structure', kind, c, r, size, x, y, hp, maxHp, level, cd,
   element: null|'fire'..., form: null|MAGE_FORMS entry, spentMatter, spentPower, dead, flashT, sprite }`

## Game state (GameScene creates it)
```
power, matter, score, wave, kills, cleared, phase: 'build'|'wave',
grid, structures, minions, projectiles, beams, rings,
spawnQueue, spawnTimer, spawnInterval, hpScale, wellTimer,
pick: null | { cat: 'structure'|'element', type },   // what the player has picked in the bar
selected: structure|null, cursor: {c,r}, core, over
```

## Module APIs
**EL.Structures** (structures.js): `def(type)`, `tileAt`, `inGrid`, `at`, `canPlace`,
`isUnlocked(scene,type)`, `towerCount(scene)`, `towerLimit(scene)`, `matterCap(scene)`,
`coreLevel(scene)`, `place(scene,type,c,r,free)` → structure | string,
`canUpgrade(b)`, `upgradeInfo(scene,b)` → `{ matter }` | `{ element: true }` | `{ max: true }` | `{ blocked: '<reason>' }`,
`upgrade(scene,b)` → true | string, `sellValue(b)` → `{ matter, power }`, `sell(scene,b)` → true | string,
`damage`, `destroy`, `remove`, `update(scene,dt)` (flash, well EP income during waves, EM trickle during build phase, capped).

**EL.Elements** (elements.js): `def(el)`, `isUnlocked(scene,el)`, `canInfuse(scene,el,b)` → true | string,
`infuse(scene,el,b)` → true | string (pays EP, transforms Mage Tower / raises Core to level 2, effect burst).

**EL.Towers / EL.Combat** (towers.js, combat.js): only towers with `b.form` act; stats come from `b.form` scaled by level.

**EL.Minions** (minions.js): `spawn`, `findTarget` (targets: `'any'`, `'defense'` = towers (prefer attuned),
`'resource'` = wells, `'core'`), `update`, `damage`, `kill` (adds `reward` to `state.power`).

**EL.Waves** (waves.js): `compose(n)`, `call(scene)` (only in build phase), `update(scene,dt)`
(no timer in build phase; on clear: EP bonus, score, `cleared++`, banner naming unlocked structures and elements).

**EL.Hud** (hud.js): `create`, `update`, `banner(scene,msg)`, `pick(scene, cat, type)`
(toggles `state.pick`, refuses locked with a message, clears `selected`), `matchText(el)`.

## Controls
Keys 1-3 (or more, one per entry of `EL.STRUCTURE_ORDER`) pick structures, the following keys pick
elements in `EL.ELEMENT_ORDER` order (default 4-8). Click/Enter on an empty tile with a structure
picked places it; on a structure with an element picked infuses it; otherwise selects it.
U upgrade, X sell, Space call wave, P pause, Q/0 clear pick. Never Escape.

## Texture keys
`core` (192x192), `tower_mage`, `tower_water|air|earth|fire|aether` (elemental Mage Towers, 48x48),
`wall`, `well`, `enemy_<minion>`, `proj_<element>`, `el_<element>` (40x40 element icons for the bar and cursor),
`icon_power`, `icon_matter` (20x20 HUD icons), `lock`, `btn`, `btnSel`, `btnSmall`, `btnWave`, `spark`, `shadow`, `tile0`, `tile1`.
