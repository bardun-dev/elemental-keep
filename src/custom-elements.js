// custom-elements.js — OWNER: base-builder (data exported from Dev Mode)
// Built-in compound elements. Dev Mode > Export produces this whole file's content.
window.EL = window.EL || {};
EL.CUSTOM_ELEMENTS = [
  {
    "id": "steam",
    "name": "Steam",
    "color": "#d8e8f0",
    "recipe": ["fire", "water"],
    "power": 70,
    "unlock": 0,
    "desc": "Scalding splash that slows",
    "strongVs": ["air"],
    "weakVs": ["earth"],
    "tower": {
      "damage": 10, "range": 150, "rate": 900, "projSpeed": 430, "hitsAir": true, "airBonus": 1,
      "splash": 50, "slow": 0.3, "slowTime": 1500, "burn": 0, "burnTime": 0,
      "chain": 0, "chainRange": 0, "lob": false, "minRange": 0, "hp": 240
    },
    "tile": {
      "name": "Steam Cloud", "kind": "terrain", "power": 20,
      "desc": "Hot mist that slows and scalds, even flyers",
      "dps": 4, "dpsMult": { "other": 1 }, "dpsFlyers": true,
      "slow": 0.25, "slowMult": { "other": 1 }, "slowFlyers": true,
      "hp": 80, "resist": {}, "passBy": []
    }
  },
  {
    "id": "magma",
    "name": "Magma",
    "color": "#ff7a1a",
    "recipe": ["earth", "fire"],
    "power": 90,
    "unlock": 2,
    "desc": "Lobbed molten rock that burns",
    "strongVs": ["water"],
    "weakVs": ["air"],
    "tower": {
      "damage": 26, "range": 190, "rate": 1700, "projSpeed": 280, "hitsAir": false, "airBonus": 1,
      "splash": 55, "slow": 0, "slowTime": 0, "burn": 8, "burnTime": 3000,
      "chain": 0, "chainRange": 0, "lob": true, "minRange": 50, "hp": 320
    },
    "tile": {
      "name": "Lava Pool", "kind": "terrain", "power": 28,
      "desc": "Molten ground that burns walkers",
      "dps": 16, "dpsMult": { "water": 0.5, "earth": 0.6, "fire": 0.3, "other": 1 }, "dpsFlyers": false,
      "slow": 0, "slowMult": { "other": 1 }, "slowFlyers": false,
      "hp": 80, "resist": {}, "passBy": []
    }
  },
  {
    "id": "storm",
    "name": "Storm",
    "color": "#7a8cff",
    "recipe": ["air", "water"],
    "power": 85,
    "unlock": 4,
    "desc": "Lightning that arcs and downs flyers",
    "strongVs": ["fire"],
    "weakVs": ["aether"],
    "tower": {
      "damage": 9, "range": 190, "rate": 600, "projSpeed": 600, "hitsAir": true, "airBonus": 2,
      "splash": 0, "slow": 0, "slowTime": 0, "burn": 0, "burnTime": 0,
      "chain": 3, "chainRange": 110, "lob": false, "minRange": 0, "hp": 220
    },
    "tile": null
  }
];
// Edited base elements (only the fields that differ from config.js).
EL.BASE_ELEMENT_OVERRIDES = {};
