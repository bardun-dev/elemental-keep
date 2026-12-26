# Elemental Keep — rules for every agent

A base-building tower defense game in Phaser 4. Plain JavaScript, no bundler, no npm packages.
Everything is one of three categories — read **docs/DESIGN.md** (the contract) before coding:
- **Elements** (water, air, earth, fire, aether) cost **Elemental Power** and are infused into structures.
- **Compound elements** are made from a two-element recipe; developers create them in Dev Mode (no code needed).
- **Structures** (Elemental Core, Mage Tower, Power Well) cost **Elemental Matter**,
  which trickles in between waves. Mage Towers do nothing until infused; the Core level caps the tower count.
- **Minions** are the raiders; waves come only when the player calls them.

## How the code is split (one owner per file)

Every module attaches to the global `window.EL` namespace and receives `scene` as its first
argument. Modules talk only through `EL.*` functions and `scene.state`.

| File | Owner agent | What lives there |
|---|---|---|
| `src/config.js` | balance-designer | All numbers: ELEMENTS, STRUCTURES, MAGE_FORMS, MINIONS, waves, currencies |
| `src/textures.js` | art-director | Every graphic, drawn with Graphics + `generateTexture` |
| `src/structures.js`, `src/elements.js`, `src/save.js`, `src/techtree.js`, `src/custom-elements.js` | base-builder | Structures (place/upgrade/sell/destroy, tower limit, Matter trickle, wells), element infusion, save |
| `src/towers.js`, `src/combat.js` | combat-engineer | Targeting, projectiles, damage, slow/burn, effects (infused towers only) |
| `src/minions.js`, `src/waves.js` | enemy-engineer | Minion AI and targeting, wave composition, player-called waves |
| `src/hud.js`, `src/scenes/MenuScenes.js`, `src/scenes/DevScene.js`, `src/scenes/CrafterScene.js`, `src/scenes/CoreScene.js` | ui-engineer | HUD, build bar, info panel, Title and Game Over screens |
| `src/scenes/GameScene.js`, `src/scenes/PortalScene.js` (secondary base), `src/crafter.js`, `src/main.js`, `index.html` | lead | Wiring, input, update loop, script order |
| `tools/*` | qa-tester | Check, build and serve scripts |

**Edit only the files your role owns.** If you need a change in someone else's file, add a
request to `docs/TASKS.md` under "Requests" naming the owner, and work around it meanwhile.
New files are fine inside your area; tell the lead to add the `<script>` tag to `index.html`
(load order: config, save, textures, structures, elements, custom-elements, techtree, towers, combat, minions, waves, hud, scenes, main).

## Hard rules

- **Phaser 4, not Phaser 3.** Never use `preFX`, `postFX`, pipelines, `setPipeline`, `setMask`,
  `BitmapMask`, `Geom.Point` or `setTintFill`. Use `setTint` / `clearTint`, Graphics, tweens.
- Phaser loads only from `https://cdnjs.cloudflare.com/ajax/libs/phaser/4.3.0/phaser.min.js`.
  Nothing else from the web: no images, sounds, fonts or other scripts.
- Every graphic is made in code (Graphics then `generateTexture`) in `textures.js`.
- Canvas is 1024 x 768, `Phaser.Scale.FIT`, centred.
- Every action must work with the keyboard **and** with taps/clicks. Never bind the Escape key.
- Balance numbers go in `config.js`, not in logic files.
- Keep the `EL.Save.KEY` and existing save fields: players' saves must keep loading.

## Before you finish a task

```
node tools/check.mjs      # syntax, banned APIs, external URLs, Escape key, index.html wiring
node tools/build.mjs      # builds dist/elemental-keep.html (single file)
node tools/serve.mjs      # play at http://localhost:8080/
```

`check.mjs` must print `OK`. Then tick your task in `docs/TASKS.md` with a one-line note.
