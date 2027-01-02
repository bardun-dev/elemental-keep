# Elemental Keep

A base-building tower defense game made with Phaser 4. Raise Mage Towers around your
Elemental Core, infuse them with the five elements — water, air, earth, fire and aether — and
hold the Core against waves of elemental minions. Every graphic is drawn in code; no image or sound files.

## The three categories

| | What | Paid with |
|---|---|---|
| **Elements** | Water, Air, Earth, Fire, Aether, plus compound elements made from two of them (Steam, Splash, Mud, Flame, Dust, Sunbeam, Sand, Grass, Water Spring, Mirage, and any you create in Dev Mode). Infused into a structure; Water, Air, Earth and Fire can also be placed as tiles. | **Elemental Power**: a budget, never a reward. You start with 100 and get more only by building/upgrading Elemental Conduits. Removing a placed element tile refunds its full cost |
| **Structures** | Elemental Core, Mage Tower, Elemental Cistern, Elemental Conduit, Elemental Generator, Summoner's Lodge, Crafter. Placed and upgraded. | **Elemental Matter**: trickles in between waves only (no Matter during waves), pays wave and raid rewards, capped by Core level plus Cisterns |
| **Minions** | The raiders. They come only when you call the wave. | — |

- A **Mage Tower** fires only a weak bolt (3 damage per second) until you infuse an element into it. It becomes a Water, Air,
  Earth, Fire or Aether Mage Tower. Towers have a single level: they grow by combining elements, not by upgrades,
  so how hard a tower hits, how far and how fast comes only from its elements. Selling a tower refunds all the Power
  infused into it (and half its Matter).
- **Structures cost Elemental Matter only**, the Core included; elements cost Elemental Power.
- **Tiles are cheaper:** anything placed on the map costs 0.6× the listed EP price (a Water Pool 7 instead of 12; Shimmerpool 26 instead of 44). Removing a tile refunds all of it. Tiles that reach past their own cell (Pollen 1 cell, Hot Spring and Mist 2) show a faint square over the area they affect, and a brighter one while you place them.
- **Traps** (Geyser, Hydrogen, Meteorite, Regolith, Thunder, Lightning, Solar Flare) go off once per wave, minions never plan around them, and someone raiding a base only sees one after it has gone off.
- **Aether costs 16 EP** in a tower and 10 EP added to a tile (it has no tile of its own), so every compound made with it is cheaper too (Sunbeam 27, Wheat 44).
- **Wrecked, not lost:** at home, a building or block that reaches 0 HP becomes a grey **wreck**: it does nothing, minions ignore it and walk through it, and between waves it repairs itself in about 10 s (then works again). Only the Core's fall ends the game.
- The **Core** (4x4) is upgraded on its own screen: select it, then press **Upgrade** in its panel (or **U**). Your Core's element is fixed in the first slot;
  put a base element in the empty one to see which Core the two make, what it costs, and which elements it unlocks with their use in towers and on the map.
  Upgrading asks twice and is final. For level 2 the element becomes the Core's **type** (80 Matter). For level 3 (180 Matter, no Power) add a second base
  element: the two combine into its new type, as in a tower. An Earth Core + Aether becomes a Grass Core, + Fire Sand;
  Water + Aether makes Water Spring, Water + Fire Steam; Air + Aether makes Mirage; Air + Fire makes **Flame**. This adds the new type's own recipes, but no other two-element recipes. For **level 4** (320 Matter) add a third base element: the type becomes a tier 3
  compound. Six level 4 Cores exist so far: **Wheat** (Grass + Aether), **Gravel** (Sand + Earth), **Hot Spring**
  (Water Spring + Fire, or Steam + Aether), **Shimmerpool** (Mirage + Water, or Water Spring + Air), **Gas** (Steam + Air, or Flame + Water) and **Blaze** (Flame + Fire; with the Fireball, Firestorm, Mantle Rock, Hellfire and Plasma, the Cinder Demon and its own Crafter recipes, and the empty Mantle Rock Core at level 5). A level 4 Core keeps every recipe and minion its level 3 type had, but adds no other tier 2 minions: a Gas Core grown from Flame has the Flicker, one grown from Steam the Steam Phantom. In the same way, a Will-o'-the-wisp Core has the Fire Ghost only if it was a Shimmerpool Core.
  Seven level 5 Cores exist (500 Matter each). They keep everything the level 4 Core had, allow more and higher-level buildings, and each opens its own Portal
  and, except Mantle Rock, has recipes of its own (tier 5): **Farm** (a Wheat Core + Earth), with the Peasant and its own level 2 Crafter recipes,
  **Stone** (a Gravel Core + Earth), with the Stone Golem and its own level 2 Crafter recipes, **Fumarole Lake** (a Hot Spring Core + Fire), with the Fumarole Naiad and its own level 2 Crafter recipes,
  **Will-o'-the-wisp** (a Shimmerpool Core + Fire), with the Phantom and its own level 2 Crafter recipes,
  and **Electricity** (a Gas Core + Earth), with the Spark and its own level 2 Crafter recipes. The sixth is **Helium** (a Gas Core + Air), with the Zeppelin;
  it uses Gas's level 2 Crafter recipes, plus one of its own: Plasma Torch. The seventh is **Mantle Rock** (a Blaze Core + Earth): still empty, with no recipes, minion or level 2 Crafter recipes of its own yet.
  The Core's level (1 / 2 / 3 / 4 / 5) sets the limits:
  Mage Towers 1 / 2 / 3 / 4 / 5, Cisterns 1 / 2 / 2 / 3 / 3, Conduits 0 / 2 / 5 / 6 / 8, Generators 1 / 2 / 3 / 4 / 6, Summoner's Lodges 0 / 1 / 2 / 2 / 3,
  Crafter 0 / 0 / 0 / 1 / 1. The Core fires a weak bolt at minions near it.
- **Core type and compounds:** base elements are always available. A compound can only be made if the Core's
  first element is in its recipe (a Core that started as Water allows Steam, Splash, Mud and Water Spring; a level 1 Core allows none). Higher Core levels
  don't add two-element (tier 2) recipes. Bases built before this rule keep what they have.
  **Tier 3** recipes (made from a compound) need a level 3 Core of that compound: Mist and Gas need a Steam Core, Gravel a
  Sand Core, Pollen a Grass or Mirage Core (a level 4 Core of that family keeps them). The Recipe book (B) lists recipes by tier and shows what each locked one needs.
- **Elemental Cistern** (2x2) stores extra Matter (+150 cap per level; it can reach level 2 only with a level 3 Core). Gust Wisps steal Matter from it (from the Core if you have no Cistern) and run
  for the map edge: kill them to get it back.
- **Elemental Generator** (from a level 1 Core) produces a trickle of Matter between waves (+1.5 per second, +2.5 at level 2, which needs a level 3 Core, +3.5 at level 3, which needs a level 4 Core); nothing during waves.
  The Core's own trickle between waves is 4.5 / 4 / 4 Matter per second by Core level, so Generators are now the main
  way to grow your income (all Generators built at level 1: 6 / 7 / 8.5 per second; 11.5 with all three at level 2).
- **Elemental Conduit** gives a fixed lump of Power when built (+30) and on its level 2 upgrade (+25), which needs a level 4 Core. Selling one
  takes that Power back; minions can destroy it.
- **Crafter** (2x2, key **K**, 120 Matter, from a level 4 Core, one per base), for every Core from level 4 (a Farm Core uses the Wheat recipes, a Stone Core the Gravel ones, a Fumarole Lake Core the Hot Spring ones, a Will-o'-the-wisp Core the Shimmerpool ones, an Electricity or Helium Core the Gas ones, a Mantle Rock Core the Blaze ones).
  Select it and press **C**: it starts with your Core's element; add one base element to see what it makes, change it as you like, then lock it between waves.
  Only a locked result works, in your bases and in raids. It can't be changed, only lost by selling the Crafter.
  Wheat +
  - Water: **Flour**, your minions regain 2% of their health every second.
  - Air: **Straw**, your buildings have 20% more health.
  - Earth: **Adobe**, your barrier blocks have 60% more health.
  - Fire: **Malt**, for 10 s from your first summon in a wave or raid your minions are 50% faster and deal 50% more damage; then they are
    blind and poisoned for 5 s.
  - Aether: **Manna**, your Summoners have 25% more energy.

  A **level 2 Crafter** (level 5 Core, 200 Matter) takes a third element. The order matters and not every combination makes something.
  A result you locked before keeps working, and you can add the third element later. Wheat +
  - Water + Fire: **Bread**, your minions regain 4% of their health every second.
  - Air + Earth: **Straw-bale**, your buildings have 20% more health and regain 1% of it every second, also during waves.
  - Earth + Earth: **Homestead**, your Lodges become Homesteads: 20% more energy and 30% more health; walkers can't cross them. Adobe's stronger blocks stay.
  - Fire + Water: **Ale**, Malt for 12 s with 60% more speed and 75% more damage; the price afterwards is the same.
  - Aether + Fire: **Manna Bread**, your Summoners have 40% more energy.

  Gravel +
  - Water: **Plaster**, your structures have 20% more health.
  - Air: **Pumice**, your minions are 30% faster but have 15% less health.
  - Earth: **Slate**, your Core has 40% more health.
  - Fire: **Slag**, when one of your barrier blocks is destroyed, enemies within 2 cells burn for 4 s (10 damage per second).
  - Aether: **Runestone**, your minions have 20% more health.

  Gravel, level 2 Crafter (Stone Core) +
  - Water + Earth: **Concrete**, your structures have 35% more health.
  - Air + Water: **Light Concrete**, your minions are 30% faster and can't be slowed or blinded, but have 15% less health.
  - Earth + Earth: **Bedrock**, your Core has 70% more health.
  - Fire + Air: **Burning Ash**, when one of your structures or barrier blocks is destroyed, enemies within 2 cells are pushed away and burn for 4 s
    (10 damage per second).
  - Aether + Earth: **Earth Runestone**, your minions have 35% more health.

  Hot Spring +
  - Water: **Thermal Bath**, your minions regain 2% of their health every second.
  - Air: **Sauna**, your minions are 20% faster.
  - Earth: **Travertine**, your structures (not the Core) regain 1% of their health every second, even during waves.
  - Fire: **Boiling Water**, enemies that hit your structures burn for 3 s (6 damage per second).
  - Aether: **Elixir**, each of your minions survives its first deadly hit with 1 health, then nothing can hurt it for 2 s.

  Hot Spring, level 2 Crafter (Fumarole Lake or Will-o'-the-wisp Core) +
  - Water + Earth: **Mud Bath**, your minions regain 3% of their health every second, and burning and poison don't hurt them. Fumarole Lake Cores only.
  - Water + Aether: **Lazarus Pit**, a deadly hit doesn't stop your minions: for 3 s nothing can hurt or target them, and they are 50% faster and
    deal double damage. Then they die. Thermal Bath's healing is lost. Will-o'-the-wisp Cores only.
  - Air + Water: **Banya**, your minions move and attack 20% faster.
  - Earth + Fire: **Marble**, your structures regain 2% of their health every second, and your Core 0.5%, even during waves.
  - Fire + Earth: **Vitriol**, enemies that hit your structures burn for 3 s (6 damage per second) and are poisoned for 4 s (4 damage per second, and they miss 25% of attacks).
  - Aether + Fire: **Phoenix Elixir**, each of your minions survives its first deadly hit with 30% of its health, then nothing can hurt it for 2 s.

  Shimmerpool +
  - Water: **Moonwater**, your Conduits give 20% more Power (also the ones already built).
  - Air: **Haze**, enemy minions miss 15% of their attacks on your structures.
  - Earth: **Opal**, your structures start each wave with a shield worth 15% of their health.
  - Fire: **Glare**, enemy minions that hit your structures have a 5% chance to be blinded for 0.5 s.
  - Aether: **Phantom Plasma**, your minions dodge 15% more hits.

  Shimmerpool, level 2 Crafter (Will-o'-the-wisp Core) +
  - Water + Aether: **Spirit Water**, Moonwater's bonus and 20% more Summoner energy.
  - Air + Air: **Ethereal Structures**, enemy minions miss 25% of their attacks on your structures.
  - Earth + Water: **Nacre**, Opal's shield, and on a structure that isn't hit for 5 s it slowly grows back (1.5% of its health per second).
  - Fire + Earth: **Shiver**, Glare's bonus, and enemy minions that hit your structures have a 5% chance to be stunned for 0.5 s.
  - Aether + Air: **Phantom Phlegm**, Phantom Plasma's bonus and 15% more minion health.

  Gas +
  - Water: **Aerosol**, your Cisterns become **Sky Cisterns**: they store 40% less (90 per level), but they float, so only flying
    enemies can attack them or steal from them.
  - Air: **Wind Draft**, your minions are 20% faster.
  - Earth: **Firedamp**, when one of your structures is destroyed or wrecked, it blasts enemy minions within 2 cells away (bosses half as far).
  - Fire: **Blowtorch**, your towers deal 10% more damage (not burns, bleeding or poison).
  - Aether: **Stardust**, your towers have 10% more range.

  Gas, level 2 Crafter (Electricity, Helium or Will-o'-the-wisp Core) +
  - Water + Fire: **Propellant**, Sky Cisterns store only 20% less than normal Cisterns instead of 40% (120 per level).
  - Air + Earth: **Turbines**, your Conduits become **Wind Turbines**, which give 40% more Power. Wind Draft's speed is lost. Electricity Cores only.
  - Air + Air: **Tailwind**, your minions are 35% faster.
  - Earth + Water: **Fire Extinguisher**, Firedamp's bonus, and your structures (not the Core) regain 1% of their health every second, even during waves.
  - Fire + Earth: **Overcharge**, Blowtorch's bonus, and your towers attack 15% faster. Electricity Cores only.
  - Fire + Aether: **Ethereal Flame**, Blowtorch's bonus, and enemies your towers hit are 25% slower for 2 s. Will-o'-the-wisp Cores only.
  - Fire + Air: **Plasma Torch**, your towers deal 25% more damage instead of 10%. Helium Cores only.
  - Aether + Earth: **Star Core**, your towers have 20% more range.

  Blaze +
  - Water: **Quench**, burning enemies are 20% slower.
  - Air: **Oven**, your Generators become **Thermal Generators**, which produce 50% more Matter.
  - Earth: **Campfire**, your minions regain 4% of their health every time they attack.
  - Fire: **Wildfire**, fire spreads: every half second a burning enemy has a 30% chance to set each enemy within 1.5 cells on fire, for as long as it still burns itself.
  - Aether: **Eternal Flame**, enemies you set on fire burn 50% longer and take 50% more damage from it.
- **Elemental Portal** (3x3, key **O**): needs a level 5 Core, 300 Matter. Each Core type has its own Portal: a Farm Core
  builds a **Farm Portal**, a Stone Core a **Stone Portal**, a Fumarole Lake Core a **Fumarole Portal**, a Will-o'-the-wisp Core a **Wisp Portal**, an Electricity Core an **Electric Portal**, a Helium Core a **Helium Portal**, a Mantle Rock Core a **Mantle Portal**. Press **E** (or "Enter") to go through it to your
  **secondary base**. Its **Portal Core** is also the way back: press **E** there too.
  - It starts with its own 120 Matter and 100 Power, separate from the main base. Both bases keep producing Matter while you are in the other one.
  - It stays at level 1 for now and has its own limits: 2 Mage Towers, 2 Cisterns, 2 Generators, 1 Summoner's Lodge and 3 Conduits,
    all at level 1. You can use the five base elements there.
  - **Give the Portal Core an element** (80 of that base's Matter, final): select it, press **Upgrade** and choose on its screen. It must be part of your main Core's full recipe
    (Earth or Aether for a Farm Core, Earth or Fire for a Stone Core, the base elements of its own recipe for a Fumarole Lake, Will-o'-the-wisp, Electricity, Helium or Mantle Rock Core). The two-element (tier 2) recipes with that element can then be made in **both** bases, and that element's own minion can join your army, also if you later sell the Portal.
    No tier 3 or higher elements can be made in the secondary base.
  - A Farm Portal's base can also place **Wheat** on the map, a Stone Portal's base **Stone**, a Fumarole Portal's base **Fumarole Lake**, a Wisp Portal's base **Will-o'-the-wisp**, an Electric Portal's base **Electricity**, a Helium Portal's base **Helium** and a Mantle Portal's base **Mantle Rock** (key **K**); they can't be combined there.
  - No waves or raids there for now. If you sell the Portal, the base is kept: build a new Portal to go back to it.
- Every structure, and every block tile (Earth Block, Gravel Block, Shimmerpool...), repairs itself between waves.
- **Summoner's Lodge** (2x2, from a level 2 Core). Its Summoner calls the minions of your **army**, a list you
  choose in the Lodge screen; each minion type costs energy (slime 10, golem 10, wisp 14, imp 15).
  - **Defence:** when a wave starts, the Summoner gets a little energy (20 per Lodge; Lodges can't be upgraded for now) and
    automatically summons allies next to the Lodge, starting 2.5 s into the wave, who fight the raiders. Towers never hit them.
  - **Raids:** select the Lodge and press **L** (or "Summon / Raid") to edit the army and attack another base
    with much more energy (100). A level 3 Core allows a second Lodge: in defence each Lodge summons
    next to itself with its own energy; raids add both Lodges' energy in full (200 with two). Summon minions in the violet zone at the map edge; destroy the
    enemy Core to win. Computer bases unlock like waves, by Core level and by the bases you've beaten:
    Sprout Hamlet (Core 2), then Cinder Farmstead and Brook Watch (Core 3, after Sprout Hamlet; each also has a Cistern and a Generator). All three are
    easy, and each pays a Matter reward (135, 210, 225), in thirds per star. With a level 4 Core four more open:
    **Quarry Hold** (Gravel Core, moderate, after Cinder Farmstead, 300), **Geyser Baths** (Hot Spring Core, moderate, after Brook Watch, 330),
    **Mirage Citadel** (Shimmerpool Core with Mirror decoys and Hypnosis, hard, after Quarry Hold, 420) and **Gas Refinery** (Gas Core with a
    Fireball tower and a Hydrogen Well, hard, after Geyser Baths, 450). Moderate bases need all your raid energy; hard ones need a plan. Locked bases show what they need in the Lodge. You can also export your own base as a code and import a friend's code to raid it (no reward, but your thieves can steal up to 540 Matter per game from imported bases in total).
    **Thieves** (Gust Wisp, Fire Ghost) rob the raided base: they fly to its Cisterns (80 Matter each, 160 at level 2; the Core's 60 if no Cistern is up),
    take 40 and fly back to the map edge. Matter they escape with is yours even if the raid is lost; a thief shot down drops it. Each base can only be
    robbed of its stock once per game (across all raids); in every raid the base starts full, so the stealing star can always be earned.
- **Stars and Trophies.** Every raid and wave gives up to 3 stars; 1 or more is a victory. Only buildings count for the base (Core, towers,
  Cisterns, Conduits, Generators, Lodges, Crafter), not barriers or element tiles.
  - **Attacking:** 1 star for destroying the Core, 1 for destroying 75% of the base, 1 for stealing all its Matter. The raid goes on after the Core
    falls; it ends when you retreat, run out of time, run out of energy and minions, or the whole base is gone.
  - **Defending:** 1 star if the Core survives, 1 if any building survives, 1 unless thieves took all of your Matter (losing some is fine; a base with nothing standing counts as emptied).
    Your Core can be wrecked like other buildings and repairs between waves; the game is over only when a wave gives 0 stars.
  - **Rewards** are split in thirds: each star earned for the first time on a wave or base pays its third; replays pay only for new stars.
  - **Trophy:** a wave or base with all 3 stars (shown in the top bar; the most in one game is kept as a record).
  - Only Cores that started as Air (or a Portal Core given Air) allow Gust Wisps, the thieves, so only they can earn the stealing star in raids.
- **Time limit:** a wave or raid lasts at most 3 minutes (countdown in the top bar, red for the last 30 s; pausing stops it). When a wave's time
  is up the remaining raiders retreat and drop any stolen Matter they still carry; when a raid's time is up it ends. Either way you get the stars for how
  things stand. A raid's clock starts with your first summon.
- **Waves** are a list unlocked by Core level and by the waves you've cleared. Pick one with N (or the
  Next button) and call it with Space. The reward is paid in thirds per new star (see Stars).

| Wave | Needs | Minions | Reward (3 stars) |
|---|---|---|---|
| First Stirrings | Core level 1 | 3 Tide Slimes | 60 Matter |
| Tide and Gale | Core level 2, First Stirrings | 4 slimes, 3 wisps | 90 Matter |
| Ember Quarry | Core level 2, First Stirrings | 3 imps, 3 golems, 2 slimes | 110 Matter |
| Meadow Swarm (easy) | Core level 3, Tide and Gale | 4 slimes, 8 Grasshoppers, 2 wisps | 130 Matter |
| Steam Vents (easy) | Core level 3, Ember Quarry | 3 imps, 3 Steam Phantoms, 1 Sand Golem | 150 Matter |
| Dune March (moderate) | Core level 3, Meadow Swarm and Steam Vents | 3 Sand Golems, 4 Steam Phantoms, 3 imps, 6 Grasshoppers | 190 Matter |
| Mirage Tide (moderate) | Core level 3, Meadow Swarm and Steam Vents | 1 Spring Naiad, 2 Mirage Djinn, 2 golems, 2 Sand Golems, 6 Grasshoppers | 220 Matter |
| Creeping Rubble (moderate) | Core level 4, Dune March | 12 pebbles, 12 Field Mice, 2 Stone Golems, 3 Sand Golems | 300 Matter |
| Ghostlight Drift (moderate) | Core level 4, Mirage Tide | 4 Fire Ghosts, 3 Hot Air Balloons, 3 Mirage Djinn, 3 Steam Phantoms, 3 Steam Naiads | 340 Matter |
| Boiling Siege (hard) | Core level 4, Creeping Rubble and Ghostlight Drift | 3 Hot Air Balloons, 12 pebbles, 4 Steam Naiads, 4 Fire Ghosts, 2 Stone Golems | 420 Matter |
| Grand Convergence (hard) | Core level 4, Creeping Rubble and Ghostlight Drift | 3 Hot Air Balloons, 3 Steam Naiads, 8 pebbles, 9 Field Mice, 4 Fire Ghosts, 1 Stone Golem, 3 Aether Shades, 2 Mirage Djinn | 480 Matter |
- **Combining:** infuse an already-infused Mage Tower with a second element to turn it into the compound
  of that recipe. It keeps its level.
  The same works on map tiles: drop Water on a Fire Patch for a Steam Cloud, Fire on an Earth Block for a Sandstone Block.
  From Core level 3 on, your **Core's own element** has its own button (key **G**): place it straight on the map, infuse it into an empty Mage Tower,
  or combine it like any other element, for the same Power as making it step by step.
  Each compound can be usable in a tower, on the map, or both (Dust, Sand, Grass, Water Spring, Mirage, Pollen, Moss, Cactus, Wheat, Hot Spring, River and Spiritual Gateway are map-only).

| Recipe | Compound | Tower | Tile |
|---|---|---|---|
| Fire + Water | Steam | Splash that slows | Steam Cloud: slows and scalds, flyers too |
| Steam + Aether | Hot Spring | — | Alternate recipe (see Water Spring + Fire) |
| Steam + Water | Mist | — | Blinds walkers **and flyers** within 2 cells for 1.25 s, light slow |
| Steam + Air, Flame + Water, or Splash + Fire | Gas | Gas Mage Tower: no shots; a large, weak poison cloud (range 200) does 3 HP/s to every minion inside, flyers too. The poison lasts 2 s after leaving, and poisoned minions miss 10% of their attacks | Gas Vent: the same poison within 2 cells (5x5), flyers too. Poison doesn't stack: the strongest source counts |
| Gas + Earth, Clay + Air, Steam + Dust, or Water + Scorched Earth (tier 4, Gas Core) | Electricity | Electricity Mage Tower: 20 damage every 0.5 s (40 per second), hits flyers, short range (130); each bolt jumps to a second foe within 70 px for 75% | Live Wire: 16 damage per second to walkers on it |
| Steam + Earth, Mud + Fire, or Sand + Water | Clay | Clay shards that make minions **bleed**: 3 HP/s per stack, one stack per hit up to 5, 3 s | Clay Pit (from a Sand tile + Water): slows walkers 25%; each second on it adds a bleed stack (2 HP/s, up to 3), which lasts 3 s after they leave |
| Sand + Earth | Gravel | A heavier Earth: lobbed splash 38, splash 72, range 210, 400 HP, ground only | Gravel Block: 280 HP, resists Water and Air, Air minions can't pass |
| Gravel + Fire, or Sand + Sand (tier 4, Gravel Core) | Coal | Coal Mage Tower: 16 damage every 0.7 s, range 160, hits flyers; sets minions burning (5 HP/s for 2 s) | — (tower only) |
| Gravel + Earth (tier 4, Gravel Core) | Stone | Stone Mage Tower: slow heavy hits (70 damage every 2.4 s, range 170, ground only) | Stone Block (350 HP): every structure it touches, the Core included, gets a 60 shield that soaks damage before health and refills between waves |
| Gravel + Aether (tier 4, Gravel Core) | Regolith | Regolith Mage Tower: a permanent dust cloud (range 150) that does 6 damage per second to every minion inside, flyers too | Trap, once per wave: when a minion (flyers too) comes onto its tile, every minion on or right beside it bleeds 4 HP/s until it dies |
| Gravel + Water, or Clay + Earth (tier 4, Gravel Core) | Water Purifier | Purifier Mage Tower: weak shots (6 damage, 0.7 s, range 160, hits flyers) that **filter** the minion: it takes 25% more damage from everything for 3 s | Water Purifier: walkers crossing it are filtered for 4 s |
| Sand + Fire | Glass | Like Clay with lighter hits and deeper cuts: 5 damage, bleed 5 HP/s per stack up to 5, 3 s | Glass Shards: each second on it adds a bleed stack (4 HP/s, up to 3), no slow |
| Air + Water | Splash | Small splash that slows; nudges the target it hits | Splash Puddle: slows and pushes away (ground only) |
| Water + Earth | Mud | Splash with a strong slow (ground only) | Mud Pit: heavy slow |
| Air + Fire | Flame | A flame beam (20 HP/s, range 150) that sets walkers ablaze; can't hit flyers | Burns every minion on it (12 HP/s), and one random neighbouring tile just as hard; every 3 s it moves on to another one. Flyers too |
| Flame + Air | Swelter | Swelter Mage Tower: heats everything in a wide area (range 200) for 4 HP/s and slows it 25%, flyers too | — |
| Flame + Fire | Blaze | A stronger Fire: 20 damage every 0.7 s, range 150, burns (11 HP/s, 3 s), hits flyers | Burns every minion over it (20 HP/s, Fire Patch 12), flyers too |
| Flame + Earth, Air + Sand, or Fire + Dust (Flame Core; Air + Sand also with a Sand Core) | Scorched Earth | — | Adding Fire costs 50% less on the tiles around it (a Fire Patch, or Fire added to another tile) |
| Flame + Aether, Air + Sunbeam, or Fire + Mirage (Flame Core; Fire + Mirage also with a Mirage Core) | Radiation | Radiation Mage Tower: no shots; poisons everything within range 160 (5 HP/s, lasting 4 s after leaving), flyers too | The same poison on it and 1 cell around it |
| Air + Earth | Dust | — | Dust Cloud: slows (flyers too) and **blinds** walkers for 1.5 s |
| Fire + Aether | Sunbeam | Long-range laser: locks onto one minion and burns it for 30 damage per second | Sunspot: burns, flyers too |
| Fire + Earth | Sand | **Sand Mage Tower**: a sandstorm around it (range 95) does 3 damage per second to every minion inside, flyers too, and blinds them for 1 s; no shots. Add Earth for Gravel or Fire for Glass | Sandstone Block: a tough block |
| Earth + Aether | Grass | — | Grass: +1 Summoner energy per tile |
| Aether + Water | Water Spring | — | Water Spring: placing or infusing water elements (water and every compound made with water) within 2 tiles costs 30% less Power (a combine counts when its result is made with water, e.g. Fire added to a Water Spring tile to make a Hot Spring) |
| Air + Aether | Mirage | Mirage Mage Tower: unfinished, does not attack; add Air to make Vertigo | Mirage Field: blinds walkers for 2.5 s, no damage |
| Mirage + Aether | Illusion | — | Illusion Pool: in home defence only, summons 2 Shade Illusions next to itself each wave (20 energy, no Lodge needed; at most 2 pools work). A Shade Illusion is a see-through Aether Shade: 40 HP, 6 damage, costs 10 |
| Mirage + Air | Vertigo | Vertigo Mage Tower: fast weak shots (5 damage, 0.45 s, range 170, hits flyers); each hit has a 20% chance to turn the minion around toward its spawn for 1.5 s | Vertigo Field: turns each walker around once for 2 s |
| Mirage + Water, or Water Spring + Air | Shimmerpool | Unfinished tower (does not attack; add Fire or Aether) | Shimmerpool (block, 120 HP): a decoy; walkers within 2 cells attack it instead of their target |
| Grass + Air (or Dust + Aether, or Mirage + Earth) | Pollen | — | Like Dust, but reaches 1 cell around the tile (3x3) |
| Grass + Water (or Water Spring + Earth, or Mud + Aether) | Moss | **Moss Mage Tower** (Spore shots): 5 damage every 0.7 s, range 160, ground only; each hit slows the minion 30% for 1.5 s and makes it take 20% more damage from everything for 2.5 s. Build it as Water → Earth (Mud) → Aether | Tiles using Water or Grass within 2 cells cost 30% less |
| Grass + Fire (or Sand + Aether, or Sunbeam + Earth) | Cactus | Cactus Mage Tower: thorns (8 damage, 0.8 s, range 140, ground only); each hit adds a bleed stack (3 HP/s per stack, up to 4, 3.2 s) | Barrier (150 HP); minions that hit it take 8 damage |
| Grass + Aether | Wheat | — | +3 Summoner energy per tile. A level 4 Wheat Core unlocks **Field Mice** for the Lodge: one summon (15 energy) brings 3 fast, fragile mice (14 HP, 4 damage each) |
| Wheat + Earth (tier 4, Wheat Core) | Farm | — | A stronger Wheat Field: +6 Summoner energy per tile. A level 5 Farm Core unlocks the **Peasant** for the Lodge (35 energy): a slow, tanky walker (360 HP, 8 damage) that takes all the damage dealt to friendly minions within 2 cells of it, until it falls |
| Farm + Earth (tier 5, Farm Core) | Latifund | — | +8 Summoner energy; other energy tiles within 2 cells give 50% more (several Latifunds don't add up) |
| Farm + Air (or Earth + Tree, Dust + Wheat, or Grass + Pollen) (tier 5, Farm Core) | Flower Field | — | Hypnotises enemies within 3 cells for 2 s, flyers too: they attack each other. The same enemy can be caught again 8 s later |
| Farm + Water (or Mud + Wheat, or Grass + Moss) (tier 5, Farm Core) | Kelp Farm | — | Slows walkers by 50%; 50% chance to hold them in place for 2 s |
| Farm + Aether (or Grass + Wheat, tile only) (tier 5, Farm Core) | Carnivorous Plant Field | **Carnivorous Plant Mage Tower** (move a Farm tile onto an Aether tower): very short range (95), grabs one walking enemy (never flyers) and eats 40 health per second until it is dead; only then it grabs the next | 18 damage per second to walkers and 30% slow. Walkers go around it if there is a gap |
| Stone + Water (or Earth + Water Purifier, or Mud + Gravel) (tier 5, Stone Core) | Limestone | Limestone Mage Tower: chalky splash (16 damage, 1.3 s, range 165, ground only); foes hit take 35% more damage from everything for 4 s | Limestone Block (320 HP): heals every structure and block it touches, the Core included, 4 HP per second (several don't add up) |
| Stone + Fire (or Earth + Coal) (tier 5, Stone Core) | Magma | Magma Mage Tower: slow, heavy hits on one target (95 damage every 2.6 s, range 165, ground only) that burn for 14 HP/s for 4 s | Magma Pool: 36 damage per second, three times Fire, flyers too |
| Stone + Earth (tier 5, Stone Core) | Metal Ore | — | Metal Ore (400 HP) with its own 200 shield, refilled between waves |
| Stone + Aether (or Earth + Regolith) (tier 5, Stone Core) | Meteorite | — | Trap, once per wave: when a walker comes within 1.5 cells a meteorite falls on a random cell up to 1 away from the trap: 300 damage to every walker within about 2 cells. Flyers don't set it off and aren't hit |
| Will-o'-the-wisp + Air, Fire + Fata Morgana, Aether + Helium, Flame + Shimmerpool, or Splash + Radiation (tier 5, Will-o'-the-wisp Core; Aether + Helium and Splash + Radiation with a Helium Core too) | Ghost Field | Ghost Field Mage Tower: sends out a ghost every 0.5 s (range 220) that blinds one enemy for 2.5 s, flyers too, and vanishes; no damage | The same, weaker: a ghost every 4 s, range 120, blinds for 1.5 s |
| Will-o'-the-wisp + Fire, Fumarole Lake + Air, Aether + Fireball, Sunbeam + Gas, or Steam + Radiation (tier 5, Will-o'-the-wisp Core; Fumarole Lake + Air also with a Fumarole Lake Core) | Phantom Fire | Phantom Fire Mage Tower: 90 damage every 2 s, range 190, hits flyers; +50% damage to minions with Aether in their element | Burns walkers on it (30 HP/s) |
| Will-o'-the-wisp + Water, Boiling River + Air, Steam + Shimmerpool, or Water Spring + Gas (tier 5, Will-o'-the-wisp Core) | Haunted Swamp | — | Slows walkers 45%; each walker that steps on it has a 25% chance to be blinded and a 25% chance to be stunned, for 1 s |
| Will-o'-the-wisp + Aether, Air + Geyser, Fire + Hypnosis, Sunbeam + Shimmerpool, Hot Spring + Mirage, Steam + Illusion, or Flame + Spiritual Gateway (tier 5, Will-o'-the-wisp Core) | Underworld Gateway | — | In home defence, summons 1 Skeleton each wave (no Lodge needed; at most 2 gateways work): 90 HP, shoots any raider, flyers too, 8 damage every 0.9 s, range 170 |
| Electricity + Air, Earth + Helium, Dust + Gas, or Splash + Scorched Earth (tier 5, Electricity or Helium Core) | Thunder | Thunder Mage Tower: every 4.7 s it stuns every enemy in range (150) for 1 s, flyers too, with 12 damage | Trap, once per wave: stuns every enemy within 2.5 cells for 2.5 s, flyers too |
| Electricity + Water, Earth + Hydrogen, Mud + Gas, or Dust + Mist (tier 5, Electricity Core) | Electrified Pond | — | Slows walkers 40% and deals 18 damage per second |
| Electricity + Fire, Earth + Fireball, Flame + Clay, Sand + Gas, or Steam + Scorched Earth (tier 5, Electricity Core) | Lightning | Lightning Mage Tower: a bolt from the sky every 3 s, 130 damage in a small blast (44 px), range 185, walkers only | Trap, once per wave: 280 damage to walkers within 84 px. Flyers don't set it off and aren't hit |
| Electricity + Aether, Fire + Mirror, Steam + Pollen, Dust + Hot Spring, Sand + Shimmerpool, Mirage + Clay, or Will-o'-the-wisp + Earth (tier 5, Electricity Core; Will-o'-the-wisp + Earth with a Will-o'-the-wisp Core) | Magnetism | — | Pulls every enemy within 2 cells towards it, flyers too, always at the same speed (40): slower ones can't get away. At most 2 work per base |
| Helium + Water (tier 5, Helium Core) | Liquid Helium | Liquid Helium Mage Tower: 14 damage every 1 s, range 170, flyers too; slows 50% for 2 s, and each hit has a 20% chance to stun for 1 s | Freezing Pool: slows walkers 55%; each walker that steps on it has a 35% chance to be stunned for 1 s |
| Helium + Air (tier 5, Helium Core) | Neon | — | Neon Sign (block, 160 HP): enemies within 3 cells, flyers too, go for it and attack it instead of their target |
| Helium + Fire, Steam + Swelter, or Splash + Blaze (tier 5, Helium Core) | Solar Flare | Solar Flare Mage Tower: every 5 s it hits every enemy in range (160) for 110 damage, flyers too | Trap, once per wave: 260 damage to every enemy within 2.5 cells, flyers too |
| Fumarole Lake + Fire (tier 5, Fumarole Lake Core) | Caldera | — | Burns enemies on it (24 HP/s) and within 1 cell around it (12 HP/s), flyers too; Calderas side by side don't add up around them |
| Fumarole Lake + Earth, or Sand + Hot Spring (tier 5, Fumarole Lake Core) | Primordial Lake | — | +6 Summoner energy per tile, and slows walkers 40% |
| Fumarole Lake + Water, or Boiling River + Fire, Steam + Hot Spring, or Sunbeam + Mist (tier 5, Fumarole Lake Core) | Anoxic River | — | Flows like a River, but out of a **Caldera** or **Primordial Lake** instead of a Water Spring, and carries walkers along; poisons them (10 HP/s, they miss 25% of attacks) until 3 s after they leave. It doesn't slow them or make other tiles cheaper |
| Fumarole Lake + Aether, or Geyser + Fire, or Sunbeam + Hot Spring (tier 5, Fumarole Lake Core) | Symbiont Spring | Symbiont Mage Tower: grabs one walker nearby and devours it (40 HP/s), like the Carnivorous Plant | Hypnotizes one walker that steps on it for good: it fights the other raiders until it dies, then the tile takes the next one. Your towers don't aim at it. When only hypnotized raiders are left, they die and the wave ends |
| Wheat + Fire, or Cactus + Aether (tier 4, Wheat Core) | Thorn Bush | — | Barrier (260 HP); minions that hit it take 16 damage |
| Wheat + Water, or Moss + Aether (tier 4, Wheat Core) | Overgrowth | — | Slows walkers 35%; each time one steps on it, 30% chance to blind it for 1 s |
| Wheat + Air, or Pollen + Aether (tier 4, Wheat Core) | Tree | — | Barrier (900 HP) that also stops flyers: they must break it to pass |
| Water Spring + Fire | Hot Spring | — | Heals your summoned minions within 2 cells by 4 HP/s (several don't add up) |
| Water Spring + Water | River | — | Slows walkers 40%. Next to a Water Spring or a flowing River it flows away from it and carries walkers along constantly (40 px/s), around bends too; walkers going against the current are slowed to a third of their pace; a row of Rivers starts flowing when a Spring touches it. While it flows, water elements placed or infused within 1 cell cost 15% less |
| Hot Spring + Fire, or Steam + Sunbeam (tier 4, Hot Spring Core) | Fumarole Lake | — | Poisons walkers on it (12 HP/s, they miss 25% of attacks) and within 1 cell around it (4 HP/s); the poison lasts 3 s after they leave; not flyers |
| Hot Spring + Water, River + Fire, or Steam + Water Spring (tier 4, Hot Spring Core) | Boiling River | — | A River (flows, slows, carries walkers, gives the flowing discount) that flows out of a **Hot Spring** instead of a Water Spring, and also burns walkers on it for 10 HP/s |
| Hot Spring + Earth, Clay + Aether, or Moss + Fire (tier 4, Hot Spring Core) | Sulfur | Sulfur Mage Tower: 16 damage every 0.8 s, range 160, hits flyers; **poisons**: 4 HP/s for 4 s, and a poisoned minion misses 25% of its attacks. Build it as Fire → Steam → Clay → Aether on a Hot Spring Core from the Steam line, or Water → Mud → Moss → Fire on one from the Water Spring line (or a Moss Core) | — (tower only) |
| Hot Spring + Aether, Spiritual Gateway + Fire, or Sunbeam + Water Spring (tier 4, Hot Spring Core) | Geyser | — | A trap: when a minion (flyers too) steps onto its tile it erupts once for 120 damage to every minion within 2 cells, flyers included; then it's spent until the next wave |
| Water Spring + Aether | Spiritual Gateway | — | Summons your army next to itself during home waves: 15 energy per wave, works without a Lodge; at most 2 Gateways summon |
| Shimmerpool + Earth (tier 4, Shimmerpool Core) | Mirror | — | A fake tower (block): looks like one of your infused Mage Towers, raiders treat it as a tower; shoots 12 damage every 0.7 s, range 160, hits flyers; any hit destroys it |
| Shimmerpool + Air, Vertigo + Water, or Splash + Mirage (tier 4, Shimmerpool Core) | Fata Morgana | — | A phantom Cistern (block, 60 HP): raiders treat it as a Cistern; thieves get no Matter from it |
| Shimmerpool + Fire, Gas + Aether, Hot Spring + Air, Steam + Mirage, Splash + Sunbeam, Flame + Water Spring, or Water + Radiation (tier 4, Shimmerpool, Hot Spring or Gas Core) | Will-o'-the-wisp | Will-o'-the-wisp Mage Tower: 5 damage every 0.3 s, range 130, hits flyers | Shimmerpool elements (and everything made from Shimmerpool) within 1 cell cost 30% less Power |
| Gas + Air (tier 4, Gas Core) | Helium | — | Helium Mine (80 HP): Gas-family elements (Gas, Helium, Electricity, Fireball, Hydrogen) cost 30% less within 2 cells, towers and tiles |
| Gas + Fire, Steam + Flame, or Water + Blaze (tier 4, Gas or Blaze Core) | Fireball | Fireball Mage Tower: a big explosion, 75 damage every 2.4 s in an 80 px area, range 175, burns (4 HP/s, 2 s), hits flyers | — |
| Blaze + Air (tier 4, Blaze Core) | Firestorm | Firestorm Mage Tower: no shots; burns everything within range 150 for 6 HP/s and sets it on fire (4 HP/s, lasting 2 s after leaving), flyers too | Burns everything on it and 1 cell around it for 6 HP/s and sets it on fire (3 HP/s, 2 s after leaving), flyers too |
| Blaze + Earth (tier 4, Blaze Core) | Mantle Rock | — | Slows walkers on it by 35%, burns them for 12 HP/s and sets them on fire (5 HP/s, 3 s after leaving) |
| Blaze + Fire (tier 4, Blaze Core) | Hellfire | Hellfire Mage Tower: 75 damage to one enemy every 2 s, range 170, and a fierce burn (11 HP/s, 4 s), hits flyers | Burns walkers on it for 22 HP/s and sets them on fire (8 HP/s, 3 s after leaving) |
| Blaze + Aether (tier 4, Blaze Core) | Plasma | — | Burns walkers on it for 18 HP/s. Making Plasma (or anything from it) on the tiles around it costs 50% less. |
| Gas + Water, Mist + Air, or Steam + Splash (tier 4, Gas Core) | Hydrogen | — | Hydrogen Well (60 HP): a trap; when a walker steps on it, it explodes once per wave for 200 damage to walkers within 2 cells. Flyers don't set it off and aren't hit |
| Shimmerpool + Aether, Illusion + Water, Spiritual Gateway + Air, or Mirage + Water Spring (tier 4, Shimmerpool Core) | Hypnosis | Hypnosis Mage Tower: 6 damage every 1.1 s, range 150, hits flyers; a hit **hypnotizes** for 2.5 s | Hypnotizes walkers that step on it for 3 s |

**Moving a tile changes its price:** a tile made cheaply next to a Water Spring, Moss, Helium Mine or other discount costs the difference when you move it
out of that discount, and gives Power back when you move it into one. Making, moving, combining or removing the discount tile itself updates the tiles around it
in the same way, and is refused when you can't pay for them. The cursor, info panel and Remove button show the total first.

**Tiles into towers:** select an element tile, press Move (V) and choose a Mage Tower to put that element in it, compounds too.
You pay the element's tower price minus what you paid for the tile, or get the difference back if the tile cost more. A Sand tile
(16 EP) on a Sand tower (23 EP) makes Coal for 7 EP.

**Hypnosis:** a hypnotized raider attacks the nearest other raider (within about 4 cells) instead of your buildings; bosses for half as long; afterwards it can't be hypnotized again for 3 s.

A level 4 Hot Spring Core unlocks the **Steam Naiad** (30 energy): 150 HP, quick, heads for the Core, and dodges 30% of tower hits and minion attacks (burning, bleeding, poison and clouds still hurt it).
A level 4 Gas Core unlocks the **Hot Air Balloon** (30 energy): a very slow (28) but sturdy (260 HP) flyer that goes for towers.
A level 4 Shimmerpool Core unlocks the **Fire Ghost** (20 energy): a fast, fragile flyer (45 HP) that steals Matter from Cisterns like the Gust Wisp (40 per theft, then flees), and burns what it passes: raiders within reach take 4 HP/s for 2 s, and buildings under it 10 HP/s.

A level 4 Gravel Core unlocks the **Pebble Swarm** for the Lodge: one summon (20 energy) brings 4 slow, sturdy pebbles (24 HP, 6 damage each) that attack whatever is closest.

Summoner energy from Grass, Wheat and Farms counts at home and in raids (up to +90, and up to +45 more from Latifunds).

**Blindness:** a blinded minion is disoriented. It stops chasing its target and wanders in random directions
until it wears off, then is immune for a moment. Bosses stay blind for less time.
- No element is locked by waves: all five base elements are available from the start, and compounds are
  locked only by the Core's level and type.
- **Element tiles:** Water, Air, Earth and Fire can also be placed straight onto an empty tile (cheap, paid with Power):

| Tile | Effect |
|---|---|
| Water Pool (12 EP) | Slows ground minions 40%; Earth minions resist (10%); Fire minions take damage |
| Gust Field (10 EP) | Weak random gusts jostle every minion on it, flyers included |
| Earth Block (8 EP, 80 HP) | A cheap wall block; Air minions pass through it; Water minions deal half damage to it |
| Fire Patch (18 EP) | 12 damage/s to every minion over it, flyers included; Water minions take half, Air minions 1.5x |

## How to play

**Waves are an auto-battle:** while a wave runs you can only watch: move the camera, pause, open the recipe book
and select things to read their info. Build, upgrade, sell and move between waves.

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Main menu: Play / Dev Mode | Enter / D | Play / Dev Mode buttons |
| Back to the main menu | M | Menu button (top bar) |
| Pick a structure | 1–5, K (Crafter), O (Elemental Portal) | Tap it under "Structures" |
| Pick an element | 6–9, 0 | Tap it under "Elements" |
| Build / infuse / place element tile / select | Enter (move with arrows or WASD) | Tap a tile or a structure |
| Upgrade / sell | U / X | Upgrade / Sell buttons |
| Move the selected structure or tile | V, then tap the new spot (Q cancels) | Move button, then tap |
| Combine two element tiles | Move one onto the other: a gold cell and "Combine: X" show the result (free apart from the price difference below; the new tile keeps both tiles' Power for refunds). Recipes of two compounds (e.g. Steam + Mirage) need this, or a tile moved onto a Mage Tower | Same, with the Move button |
| Recipe book | B | Recipes button (top left) |
| Lodge screen: army, raid targets, base codes | L (Lodge built) | Summon / Raid button |
| Raid: pick a minion / summon / retreat | 1–n / Enter / R twice | Army buttons / tap the violet zone / Retreat twice |
| Go through the Elemental Portal, both ways | E | Enter / Main base button |
| Core screen: see and buy the next Core | Select the Core, then U; 1–5 and U twice | Tap the Core, then the Upgrade button |
| Open the Crafter | C | Craft button on the Crafter |
| Choose a wave | N | Next button, or tap the wave name |
| Call the chosen wave | Space | Call button |
| Zoom in / out | + / - | Mouse wheel, pinch, or the + / - buttons (top right) |
| Pan the map | Arrow keys/WASD move the cursor and the view follows | Drag the map |
| Centre on the Core | H | Home button (top right) |
| Pause | P | — |
| Clear pick | Q | Tap an empty tile with nothing picked |

The map is **200 x 200 cells**, with the Core in the middle, so bases can grow as Core levels are added.
Minions spawn on a ring a few cells outside your base (it grows with the base), not at the map edge.

**Elemental cycle:** Water beats Fire, Fire beats Air, Air beats Earth, Earth beats Water
(x1.6 damage; x0.6 the other way). Aether is neutral to all and crushes Aether foes, who resist the other four.

Killing minions gives nothing; clearing a wave for the first time pays Matter. Combining an element onto a tower or
tile costs the price of the element you add there (its infusion or tile price), not the compound's price.
Your summoned defenders ignore structures and go straight for the raiders.
A compound element's Power price is the sum of its two ingredients' prices.
Every element has its own minion (Water: Tide Slime, Air: Gust Wisp, Fire: Cinder Imp, Earth: Earth Golem,
Aether: Aether Shade); in Dev Mode you can edit them and give compound elements minions too.
**Your army follows your Core:** a level 2 Core allows only its own element's minion (a Water Core: Tide Slimes);
a level 3 Core adds its own minion (a Sand Core that started as Fire: Cinder Imp and Sand Golem). Of the five base minions, only
the one your Core started with is allowed, plus that of the element you give a Portal Core. Locked minions are greyed in the Lodge with the Cores that allow them. Each level 3 Core type's own minion:

| Core | Minion | Energy | Role |
|---|---|---|---|
| Grass | Grasshopper | 5 | Tiny, fast swarmer |
| Water Spring | Spring Naiad | 28 | Sturdy walker that goes for the Core |
| Sand | Sand Golem | 20 | Goes for towers. Little health (65), but breaks into 3 small golems (23 HP, a third of the damage) when it dies |
| Steam | Steam Phantom | 14 | Flyer that attacks towers, flies over walls |
| Flame | Flicker | 16 | Fighter: fast (speed 95), hits hard (16 damage every 0.6 s) and **dodges 35% of attacks**, but has only 32 HP |
| Blaze | Cinder Demon | 36 | Tank: 230 HP, slow (speed 32), 24 damage every 1.1 s. **Leaves a Cinder Imp when it dies** |
| Mirage | Mirage Djinn | 22 | Flyer that goes for towers; **evades 35% of shots** aimed at it (splash, sandstorms, tiles, burning and bleeding still hit) |

Ground minions find their way around walls and towers when a detour is cheaper than breaking through,
and break the weakest point when it is not. Every minion has a **type**, shown in the Summoner's Lodge, that says what it goes for first:

| Type | Goes for | Minions |
|---|---|---|
| **Grunt** | whatever is closest | Tide Slime, Cinder Imp, Grasshopper, Field Mice, Peasant, Pebble Swarm, Skeleton, Spark |
| **Sieger** | barriers | Earth Golem |
| **Robber** | resource buildings | Gust Wisp, Fire Ghost (both steal Matter) |
| **Fighter** | minions and Summoner's Lodges | Flicker, Phantom, Fumarole Naiad |
| **Tank** | towers | Steam Phantom, Sand Golem, Mirage Djinn, Hot Air Balloon, Stone Golem, Cinder Demon |
| **Core Hunter** | the Core | Aether Shade, Spring Naiad, Steam Naiad, Shade Illusion, Zeppelin |

When there is nothing of that kind, it attacks whatever is closest. An **Earth Golem** regains 8% of its health with every hit on a barrier. The **Stone Golem** (level 5 Stone Core, 40 energy) is the sturdiest walker: 360 HP, slow, 36 damage. The **Fumarole Naiad** (level 5 Fumarole Lake Core, 35 energy) goes for enemy minions and Summoner's Lodges first; her hits poison minions (8 HP/s for 4 s, and they miss 25% of attacks). The **Phantom** (level 5 Will-o'-the-wisp Core, 24 energy) is a fast walker (90 HP) that goes straight through structures and barriers, dodges 30% of attacks and hunts enemy minions and Lodges first. The **Spark** (level 5 Electricity Core, 5 energy) is tiny, very fast and very fragile (14 HP, speed 100); its hits (6 damage) are split between two targets close together. The **Zeppelin** (level 5 Helium Core, 45 energy) is the slowest and toughest minion: it flies, with 440 HP and 26 damage, and goes for the Core.

## Dev Mode: create new elements without agents

Dev Mode has three tabs: **Elements [1]**, described below; **Minions [3]**, a view-only list of every minion with its type and stats (click a column to sort, a row for its abilities and which Cores unlock it); and **Crafting [2]**, a view-only tree of the Crafter recipes
each Core unlocks and how to reach that Core (a level 5 Core shows only its own level 2 Crafter recipes; it also keeps those of its level 4 Core). Click a Core or a recipe for its details.

Main menu → **Dev Mode**. The left side shows the tech tree (base elements, then compounds by tier,
with lines from each ingredient). The tree opens fitted to its panel; **drag** it (or W / A / D, Shift+arrows) to move
around, zoom with the **mouse wheel**, two-finger pinch, **+ / −** keys or buttons, and **F** / **Fit** to see it all again.
The arrow keys move between nodes and the view follows. The right side is the editor:

1. **New**, then fill in id, name, colour, the two ingredients (any base or compound element),
   EP cost, description, strong vs / weak vs. Then switch on **Usable in a Mage Tower**
   (tower stats: damage, range, fire rate, splash, slow, burn, chain, lob, anti-air bonus, HP…) and/or
   **Placeable on the map** (ground tile or block: EP cost, damage per second, slow, HP for blocks,
   per-minion-element multipliers, whether flyers are affected, which minion elements pass through blocks).
   At least one must be on. Every number is limited to a sensible range.
2. **Save**: the element appears in the tree with its own generated tower graphic. Invalid recipes
   (duplicate pair, cycle, unknown ingredient) are refused with the reason.
3. **Play test** starts a game where the new recipe already works.

**Base elements** (Water, Air, Earth, Fire, Aether) can be edited too: click one in the tree, change its
EP cost, description, tower stats and tile stats, then **Save**. Its name, colour, matchups
and tower/tile availability stay fixed. Edited elements show a `*` in the tree. **Reset to default** (Del)
puts one element back.

**Push**: any tower or tile can shove minions. Set a **push strength** (pixels) and a **direction**:
away from the tower/tile, toward it, random, or back the way the minion came. A tower pushes every minion
its shot hits; a tile pushes minions on it (or touching a block) about once a second, and **Flyers pushed**
decides whether it affects flyers. Bosses are pushed 30% as far; a push stops at buildings and the map edge.

**Saving into the game (local copy).** Run `node tools/serve.mjs` and open http://localhost:8080/. Dev Mode then
shows **Save to game [G]**: it writes every element straight into `src/custom-elements.js`, so the edits are part
of the game's code (save the element you are editing first). Commit and push to publish them.

**Anywhere else** (GitHub Pages, the Claude artifact) Dev Mode edits are kept in **that browser only**. The line
under the buttons lists the elements changed in this browser. The browser stores only the values you changed, so
later changes to the game's other values still reach it. **Export** gives the same data as text (paste it over
`src/custom-elements.js`), **Import** loads it back, **Reset to built-in** drops the browser's edits.

## Run it locally

```
node tools/serve.mjs
```
then open http://localhost:8080/. The server only answers this computer, not other devices on your network. (Opening `index.html` straight from disk also works in most browsers.)

## Publish on GitHub Pages

1. Create a repository on GitHub and push this folder to its `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/pages.yml`: it checks the code, builds the
   single-file version and publishes the site at `https://<your-user>.github.io/<repo>/`.
   The single-file build is also served at `.../elemental-keep.html`.

## Saves

Best score, best wave, games played and total kills are saved in the player's browser
(localStorage, see `src/save.js`). GitHub Pages only hosts static files, so there is no
server-side storage; each player's records stay on their own device.

## Project layout

```
index.html              entry page (loads Phaser + src/ scripts in order)
src/config.js           all balance numbers: ELEMENTS, STRUCTURES, MAGE_FORMS, MINIONS
src/textures.js         all graphics, drawn in code
src/structures.js       structures: placing, upgrading, selling, tower limit, Matter trickle, wells
src/elements.js         infusing/combining elements, element tiles
src/custom-elements.js  built-in compound elements (Dev Mode export goes here)
src/techtree.js         recipes, validation, Dev Mode storage/export
src/save.js             localStorage records
src/basecode.js         base codes (export/import) and building raid bases
src/towers.js           tower targeting and firing (infused towers only)
src/combat.js           projectiles, elemental damage, effects
src/pathing.js          minion pathfinding (A* around walls and towers)
src/minions.js          minion AI
src/waves.js            wave composition and build/wave cycle
src/summoner.js         the Summoner: defence allies, raid deploys
src/hud.js              HUD, build bar, info panel
src/scenes/view.js      big-map camera: zoom, pan, HUD camera
src/scenes/             Boot, Title (main menu), Game, Game Over, Dev (tech tree editor), Lodge, Recipes, Crafter, Core, Portal, Raid
tools/check.mjs         quality gate (syntax, banned Phaser 3 APIs, no external assets)
tools/build.mjs         bundles everything into dist/elemental-keep.html
tools/serve.mjs         local web server
tools/recipes.mjs       finds free alternate recipes: node tools/recipes.mjs [element | a+b]
CLAUDE.md               rules every AI agent follows
docs/DESIGN.md          the design contract (categories, currencies, module APIs)
docs/TASKS.md           task board, one lane per agent
docs/CREATING-AGENTS.md how to add a new agent
.claude/agents/         the agent definitions
```
