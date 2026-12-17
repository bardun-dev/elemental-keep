// custom-elements.js — OWNER: base-builder (data exported from Dev Mode)
// Built-in compound elements. Dev Mode > Export produces this whole file's content.
window.EL = window.EL || {};
EL.CUSTOM_ELEMENTS = [
  {
    "id": "steam",
    "name": "Steam",
    "color": "#d8e8f0",
    "recipe": [
      "fire",
      "water"
    ],
    "alt": [],
    "power": 45,
    "unlock": 0,
    "desc": "Scalding splash that slows",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": {
      "damage": 10,
      "range": 150,
      "rate": 900,
      "projSpeed": 430,
      "airBonus": 1,
      "splash": 50,
      "slow": 0.3,
      "slowTime": 1500,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 240,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Steam Cloud",
      "kind": "terrain",
      "power": 20,
      "desc": "Hot mist that slows and scalds, even flyers",
      "dps": 4,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": true,
      "slow": 0.25,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": true,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    },
    "minion": {
      "id": "steam",
      "name": "Steam Phantom",
      "target": "defense",
      "flying": true,
      "boss": false,
      "hp": 60,
      "speed": 58,
      "damage": 12,
      "rate": 750,
      "size": 14,
      "score": 16,
      "steal": 0,
      "summonCost": 14
    }
  },
  {
    "id": "splash",
    "name": "Splash",
    "color": "#9fd8ff",
    "recipe": [
      "air",
      "water"
    ],
    "alt": [],
    "power": 35,
    "unlock": 0,
    "desc": "Bursting spray that slows and shoves",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": {
      "damage": 6,
      "range": 150,
      "rate": 1100,
      "projSpeed": 440,
      "airBonus": 1,
      "splash": 50,
      "slow": 0.2,
      "slowTime": 1000,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 220,
      "push": 12,
      "hitsAir": true,
      "lob": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Splash Puddle",
      "kind": "terrain",
      "power": 12,
      "desc": "Wet ground that slows and shoves walkers",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.25,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 20,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    }
  },
  {
    "id": "mud",
    "name": "Mud",
    "color": "#6b4f2a",
    "recipe": [
      "water",
      "earth"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Sticky mud that bogs walkers down",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "air"
    ],
    "tower": {
      "damage": 12,
      "range": 160,
      "rate": 1100,
      "projSpeed": 420,
      "airBonus": 1,
      "splash": 50,
      "slow": 0.5,
      "slowTime": 2000,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 260,
      "push": 0,
      "hitsAir": false,
      "lob": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Mud Pit",
      "kind": "terrain",
      "power": 16,
      "desc": "Thick mud that slows walkers",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.55,
      "slowMult": {
        "earth": 0.5,
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    }
  },
  {
    "id": "flame",
    "name": "Flame",
    "color": "#ff9f1c",
    "recipe": [
      "air",
      "fire"
    ],
    "alt": [],
    "power": 45,
    "unlock": 0,
    "desc": "Rapid flickers that scorch, even flyers",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "damage": 8,
      "range": 170,
      "rate": 450,
      "projSpeed": 480,
      "airBonus": 1.5,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 6,
      "burnTime": 2500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 220,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "pushDir": "away"
    },
    "tile": null
  },
  {
    "id": "dust",
    "name": "Dust",
    "color": "#c8b48a",
    "recipe": [
      "air",
      "earth"
    ],
    "alt": [],
    "power": 38,
    "unlock": 0,
    "desc": "Choking cloud that slows and shoves",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "water"
    ],
    "tower": null,
    "tile": {
      "name": "Dust Cloud",
      "kind": "terrain",
      "power": 14,
      "desc": "Choking dust that slows and blinds walkers",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.3,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": true,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 2500,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    },
    "minion": null
  },
  {
    "id": "sunbeam",
    "name": "Sunbeam",
    "color": "#ffe066",
    "recipe": [
      "fire",
      "aether"
    ],
    "alt": [],
    "power": 50,
    "unlock": 0,
    "desc": "Long-range searing beam",
    "strongVs": [
      "aether"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "beam": 30,
      "damage": 40,
      "range": 260,
      "rate": 1600,
      "projSpeed": 800,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 2000,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 240,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Sunspot",
      "kind": "terrain",
      "power": 30,
      "desc": "Scorching ground, even for flyers",
      "dps": 14,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": true,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    }
  },
  {
    "id": "sand",
    "name": "Sand",
    "color": "#e3c27a",
    "recipe": [
      "fire",
      "earth"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Sandstorm tower; tough Sandstone Block on the map",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "damage": 1,
      "range": 95,
      "rate": 1000,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "aura": 3,
      "auraBlind": 1500,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 300,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "inert": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Sandstone Block",
      "kind": "block",
      "power": 14,
      "desc": "Sturdy block, weak to water",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 160,
      "resist": {
        "water": 1.5,
        "air": 0.75
      },
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    },
    "minion": {
      "id": "sand",
      "name": "Sand Golem",
      "target": "defense",
      "flying": false,
      "boss": false,
      "hp": 130,
      "speed": 38,
      "damage": 20,
      "rate": 1000,
      "size": 17,
      "score": 24,
      "steal": 0,
      "summonCost": 20
    }
  },
  {
    "id": "grass",
    "name": "Grass",
    "color": "#5cbf4a",
    "recipe": [
      "earth",
      "aether"
    ],
    "alt": [],
    "power": 34,
    "unlock": 0,
    "desc": "Living ground that feeds the Summoner",
    "strongVs": [],
    "weakVs": [],
    "tower": null,
    "tile": {
      "name": "Grass",
      "kind": "terrain",
      "power": 30,
      "desc": "Grows +1 Summoner energy per tile",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 1
    },
    "minion": {
      "id": "grass",
      "name": "Grasshopper",
      "target": "any",
      "flying": false,
      "boss": false,
      "hp": 30,
      "speed": 72,
      "damage": 4,
      "rate": 750,
      "size": 8,
      "score": 6,
      "steal": 0,
      "summonCost": 5
    }
  },
  {
    "id": "pollen",
    "name": "Pollen",
    "color": "#f2e04a",
    "recipe": [
      "grass",
      "air"
    ],
    "alt": [
      [
        "dust",
        "aether"
      ],
      [
        "mirage",
        "earth"
      ]
    ],
    "power": 10,
    "unlock": 0,
    "desc": "Drifting spores that slow and blind nearby walkers",
    "strongVs": [
      "earth"
    ],
    "weakVs": [
      "fire"
    ],
    "tower": null,
    "tile": {
      "name": "Pollen Cloud",
      "kind": "terrain",
      "power": 14,
      "desc": "Slows and blinds walkers within 1 cell",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.25,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": true,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 1500,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 1,
      "thorns": 0,
      "energy": 0
    }
  },
  {
    "id": "moss",
    "name": "Moss",
    "color": "#3f8f5a",
    "recipe": [
      "grass",
      "water"
    ],
    "alt": [
      [
        "spring",
        "earth"
      ]
    ],
    "power": 10,
    "unlock": 0,
    "desc": "Damp growth that makes nearby tiles cheaper",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": null,
    "tile": {
      "name": "Moss",
      "kind": "terrain",
      "power": 14,
      "desc": "Water and Grass tiles within 2 cells cost 30% less",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0.3,
      "discountRadius": 2,
      "discountFor": [
        "water",
        "grass"
      ],
      "discountTiles": true,
      "area": 0,
      "thorns": 0,
      "energy": 0
    }
  },
  {
    "id": "cactus",
    "name": "Cactus",
    "color": "#2f8f4a",
    "recipe": [
      "grass",
      "fire"
    ],
    "alt": [
      [
        "sand",
        "aether"
      ],
      [
        "sunbeam",
        "earth"
      ]
    ],
    "power": 10,
    "unlock": 0,
    "desc": "Thorny barrier that hurts whatever hits it",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "fire"
    ],
    "tower": {
      "name": "Cactus Mage Tower",
      "desc": "Fires thorns that hurt and make minions bleed; ground only",
      "damage": 8,
      "range": 140,
      "rate": 800,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 3,
      "bleedTime": 3200,
      "bleedStacks": 4,
      "aura": 0,
      "auraBlind": 0,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 300,
      "push": 0,
      "hitsAir": false,
      "lob": false,
      "inert": false,
      "pushDir": "away",
      "texture": "tower_cactus"
    },
    "tile": {
      "name": "Cactus",
      "kind": "block",
      "power": 14,
      "desc": "Fragile block; hitters take 8 thorn damage",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 150,
      "resist": {
        "fire": 1.5
      },
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 8,
      "energy": 0
    }
  },
  {
    "id": "wheat",
    "name": "Wheat",
    "color": "#e8c84a",
    "recipe": [
      "grass",
      "aether"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Golden crop that feeds the Summoner",
    "strongVs": [],
    "weakVs": [],
    "tower": null,
    "tile": {
      "name": "Wheat Field",
      "kind": "terrain",
      "power": 14,
      "desc": "Grows +3 Summoner energy per tile",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 3
    },
    "minion": {
      "id": "mice",
      "name": "Field Mice",
      "target": "any",
      "flying": false,
      "boss": false,
      "hp": 14,
      "speed": 85,
      "damage": 4,
      "rate": 500,
      "size": 9,
      "score": 4,
      "steal": 0,
      "summonCost": 15,
      "evade": 0,
      "group": 3
    }
  },
  {
    "id": "spring",
    "name": "Water Spring",
    "color": "#7fe3ff",
    "recipe": [
      "water",
      "aether"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Cheaper water magic nearby",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": null,
    "tile": {
      "name": "Water Spring",
      "kind": "terrain",
      "power": 15,
      "desc": "Water elements nearby cost 30% less Power",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0.3,
      "discountRadius": 2,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    },
    "minion": {
      "id": "spring",
      "name": "Spring Naiad",
      "target": "core",
      "flying": false,
      "boss": false,
      "hp": 190,
      "speed": 36,
      "damage": 15,
      "rate": 1000,
      "size": 15,
      "score": 32,
      "steal": 0,
      "summonCost": 28
    }
  },
  {
    "id": "hotspring",
    "name": "Hot Spring",
    "color": "#ff9a7a",
    "recipe": [
      "spring",
      "fire"
    ],
    "alt": [
      [
        "steam",
        "fire"
      ]
    ],
    "power": 40,
    "unlock": 0,
    "desc": "Soothing steam that heals nearby allies",
    "strongVs": [
      "earth"
    ],
    "weakVs": [
      "water"
    ],
    "tower": null,
    "tile": {
      "name": "Hot Spring",
      "kind": "terrain",
      "power": 15,
      "desc": "Heals allies within 2 cells, 4 HP/s",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 2,
      "thorns": 0,
      "energy": 0,
      "heal": 4,
      "summon": 0,
      "flow": false
    },
    "minion": null
  },
  {
    "id": "river",
    "name": "River",
    "color": "#4aa8ff",
    "recipe": [
      "spring",
      "water"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Rushing water that slows and sweeps foes along",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": null,
    "tile": {
      "name": "River",
      "kind": "terrain",
      "power": 15,
      "desc": "Slows walkers; flowing water carries them",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.4,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 30,
      "pushDir": "flow",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": true
    },
    "minion": null
  },
  {
    "id": "gateway",
    "name": "Spiritual Gateway",
    "color": "#b77dff",
    "recipe": [
      "spring",
      "aether"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "A portal that calls your army to defend",
    "strongVs": [
      "aether"
    ],
    "weakVs": [],
    "tower": null,
    "tile": {
      "name": "Spiritual Gateway",
      "kind": "terrain",
      "power": 15,
      "desc": "+15 summon energy per home wave (2 work at most)",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 15,
      "summonOnly": "",
      "flow": false
    },
    "minion": null
  },
  {
    "id": "mirage",
    "name": "Mirage",
    "color": "#e8d5ff",
    "recipe": [
      "air",
      "aether"
    ],
    "alt": [],
    "power": 38,
    "unlock": 0,
    "desc": "Shimmering air that confuses",
    "strongVs": [],
    "weakVs": [],
    "tower": {
      "name": "Mirage Mage Tower",
      "damage": 1,
      "range": 80,
      "rate": 1000,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 250,
      "push": 0,
      "confuse": 0,
      "confuseTime": 0,
      "hitsAir": true,
      "lob": false,
      "inert": true,
      "pushDir": "away"
    },
    "tile": {
      "name": "Mirage Field",
      "kind": "terrain",
      "power": 12,
      "desc": "Long blindness for walkers; no damage",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 4000,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0
    },
    "minion": {
      "id": "mirage",
      "name": "Mirage Djinn",
      "target": "any",
      "flying": true,
      "boss": false,
      "hp": 60,
      "speed": 60,
      "damage": 12,
      "rate": 850,
      "size": 14,
      "score": 20,
      "steal": 0,
      "summonCost": 22,
      "evade": 0.35
    }
  },
  {
    "id": "illusion",
    "name": "Illusion",
    "color": "#b9a3ff",
    "recipe": [
      "mirage",
      "aether"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Shimmering copies of shades that defend your base",
    "strongVs": [
      "aether"
    ],
    "weakVs": [
      "air"
    ],
    "tower": null,
    "tile": {
      "name": "Illusion Pool",
      "kind": "terrain",
      "power": 0,
      "desc": "Summons 2 Shade Illusions each home wave",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 20,
      "summonOnly": "illusion",
      "flow": false
    },
    "minion": {
      "id": "illusion",
      "name": "Shade Illusion",
      "target": "core",
      "flying": false,
      "boss": false,
      "hp": 40,
      "speed": 40,
      "damage": 6,
      "rate": 1000,
      "size": 16,
      "score": 0,
      "steal": 0,
      "summonCost": 10,
      "evade": 0
    }
  },
  {
    "id": "clay",
    "name": "Clay",
    "color": "#b5651d",
    "recipe": [
      "steam",
      "earth"
    ],
    "alt": [
      ["mud", "fire"],
      ["sand", "water"]
    ],
    "power": 48,
    "unlock": 0,
    "desc": "Wet clay that wounds; bleeding stacks with every hit",
    "strongVs": [
      "water"
    ],
    "weakVs": [
      "air"
    ],
    "tower": {
      "damage": 9,
      "range": 160,
      "rate": 650,
      "projSpeed": 420,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 3,
      "bleedTime": 3000,
      "bleedStacks": 5,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 260,
      "push": 0,
      "hitsAir": false,
      "lob": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Clay Pit",
      "kind": "terrain",
      "power": 20,
      "desc": "Sticky clay full of shards: walkers slow down and bleed",
      "dps": 0,
      "dpsMult": {},
      "dpsFlyers": false,
      "slow": 0.25,
      "slowMult": {},
      "slowFlyers": false,
      "hp": 100,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 2,
      "bleedTime": 3000,
      "bleedStacks": 3,
      "bleedEvery": 1000
    },
    "minion": null
  },
  {
    "id": "electricity",
    "name": "Electricity",
    "color": "#7df9ff",
    "recipe": [
      "steam",
      "aether"
    ],
    "alt": [],
    "power": 55,
    "unlock": 0,
    "desc": "Crackling bolts: hard and fast, but only up close",
    "strongVs": [
      "aether"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": {
      "damage": 18,
      "range": 115,
      "rate": 500,
      "projSpeed": 750,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 200,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "pushDir": "away"
    },
    "tile": null,
    "minion": null
  },
  {
    "id": "mist",
    "name": "Mist",
    "color": "#b8d4e3",
    "recipe": [
      "steam",
      "water"
    ],
    "alt": [],
    "power": 24,
    "unlock": 0,
    "desc": "Thick fog that blinds walkers and flyers",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "air"
    ],
    "tower": null,
    "tile": {
      "name": "Mist Bank",
      "kind": "terrain",
      "power": 24,
      "desc": "Blinds everything within 2 cells, even flyers",
      "dps": 0,
      "dpsMult": {
        "other": 1
      },
      "dpsFlyers": false,
      "slow": 0.15,
      "slowMult": {
        "other": 1
      },
      "slowFlyers": false,
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": false,
      "blind": 2000,
      "blindFlyers": true,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 2,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false
    },
    "minion": null
  },
  {
    "id": "gravel",
    "name": "Gravel",
    "color": "#8a8580",
    "recipe": [
      "sand",
      "earth"
    ],
    "alt": [],
    "power": 50,
    "unlock": 0,
    "desc": "Packed stones: a heavier Earth",
    "strongVs": [
      "water"
    ],
    "weakVs": [
      "air"
    ],
    "tower": {
      "damage": 38,
      "range": 210,
      "rate": 1700,
      "projSpeed": 380,
      "airBonus": 1,
      "splash": 72,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 55,
      "hp": 400,
      "push": 0,
      "hitsAir": false,
      "lob": true,
      "inert": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Gravel Block",
      "kind": "block",
      "power": 18,
      "desc": "Packed stones: tough against water and air",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 280,
      "resist": {
        "water": 0.5,
        "air": 0.75
      },
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000
    },
    "minion": {
      "id": "pebbles",
      "name": "Pebble Swarm",
      "target": "defense",
      "flying": false,
      "boss": false,
      "hp": 24,
      "speed": 34,
      "damage": 6,
      "rate": 800,
      "size": 9,
      "score": 5,
      "steal": 0,
      "summonCost": 20,
      "evade": 0,
      "group": 4
    }
  },
  {
    "id": "glass",
    "name": "Glass",
    "color": "#a8e6e0",
    "recipe": [
      "sand",
      "fire"
    ],
    "alt": [],
    "power": 50,
    "unlock": 0,
    "desc": "Sharp glass: light hits, deep cuts",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "damage": 5,
      "range": 160,
      "rate": 650,
      "projSpeed": 420,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 5,
      "bleedTime": 3000,
      "bleedStacks": 5,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 220,
      "push": 0,
      "hitsAir": false,
      "lob": false,
      "inert": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Glass Shards",
      "kind": "terrain",
      "power": 20,
      "desc": "Sharp shards: walkers bleed as they cross",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 4,
      "bleedTime": 3000,
      "bleedStacks": 3,
      "bleedEvery": 1000
    },
    "minion": null
  },
  {
    "id": "vertigo",
    "name": "Vertigo",
    "color": "#a9c8ff",
    "recipe": [
      "mirage",
      "air"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "Dizzying winds that turn foes around",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": {
      "name": "Vertigo Mage Tower",
      "damage": 5,
      "range": 170,
      "rate": 450,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 220,
      "push": 0,
      "confuse": 0.2,
      "confuseTime": 1500,
      "hitsAir": true,
      "lob": false,
      "inert": false,
      "pushDir": "away"
    },
    "tile": {
      "name": "Vertigo Field",
      "kind": "terrain",
      "power": 14,
      "desc": "Walkers are turned around as they enter",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 2000,
      "lure": 0
    },
    "minion": null
  },
  {
    "id": "shimmerpool",
    "name": "Shimmerpool",
    "color": "#9fe3ff",
    "recipe": [
      "mirage",
      "water"
    ],
    "alt": [],
    "power": 40,
    "unlock": 0,
    "desc": "A glittering decoy that draws attackers",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "air"
    ],
    "tower": null,
    "tile": {
      "name": "Shimmerpool",
      "kind": "block",
      "power": 18,
      "desc": "A glittering decoy: nearby walkers attack it instead",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 300,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 2
    },
    "minion": null
  },
  {
    "id": "farm",
    "name": "Farm",
    "color": "#d9b54a",
    "recipe": [
      "wheat",
      "earth"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "A richer field: a stronger Wheat",
    "strongVs": [],
    "weakVs": [],
    "tower": null,
    "tile": {
      "name": "Farm",
      "kind": "terrain",
      "power": 20,
      "desc": "Grows +6 Summoner energy per tile",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 100,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 6,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0
    },
    "minion": null
  },
  {
    "id": "thornbush",
    "name": "Thorn Bush",
    "color": "#6b8e23",
    "recipe": [
      "wheat",
      "fire"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Barrier that damages attackers",
    "strongVs": [],
    "weakVs": [
      "fire"
    ],
    "tower": null,
    "tile": {
      "name": "Thorn Bush",
      "kind": "block",
      "power": 18,
      "desc": "Block; hitters take 16 thorn damage",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 260,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 16,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0
    },
    "minion": null
  },
  {
    "id": "overgrowth",
    "name": "Overgrowth",
    "color": "#2e8b57",
    "recipe": [
      "wheat",
      "water"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Slows minions, sometimes blinding them",
    "strongVs": [],
    "weakVs": [],
    "tower": null,
    "tile": {
      "name": "Overgrowth",
      "kind": "terrain",
      "power": 18,
      "desc": "Slows walkers; 30% chance to blind them",
      "dps": 0,
      "dpsMult": {},
      "slow": 0.35,
      "slowMult": {},
      "hp": 100,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 1500,
      "blindChance": 0.3,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0
    },
    "minion": null
  },
  {
    "id": "tree",
    "name": "Tree",
    "color": "#3f7d3a",
    "recipe": [
      "wheat",
      "air"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Tall barrier with lots of health that also blocks flyers",
    "strongVs": [],
    "weakVs": [
      "fire"
    ],
    "tower": null,
    "tile": {
      "name": "Tree",
      "kind": "block",
      "power": 30,
      "desc": "Tough block; flyers cannot pass over it",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 900,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": true,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0
    },
    "minion": null
  },
  {
    "id": "coal",
    "name": "Coal",
    "color": "#3a3a40",
    "recipe": [
      "gravel",
      "fire"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Burning lumps: solid hits that leave a small burn",
    "strongVs": [
      "earth"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "name": "Coal Mage Tower",
      "damage": 16,
      "range": 160,
      "rate": 700,
      "projSpeed": 430,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 5,
      "burnTime": 2000,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "aura": 0,
      "auraBlind": 0,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 260,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "inert": false,
      "pushDir": "away",
      "texture": "tower_coal"
    },
    "tile": null,
    "minion": null
  },
  {
    "id": "stone",
    "name": "Stone",
    "color": "#9a9a96",
    "recipe": [
      "gravel",
      "earth"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Heavy rock: shields the structures beside it",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "air"
    ],
    "tower": {
      "name": "Stone Mage Tower",
      "damage": 70,
      "range": 170,
      "rate": 2400,
      "projSpeed": 380,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "aura": 0,
      "auraBlind": 0,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 340,
      "push": 0,
      "hitsAir": false,
      "lob": false,
      "inert": false,
      "pushDir": "away",
      "texture": "tower_stone"
    },
    "tile": {
      "name": "Stone",
      "kind": "block",
      "power": 20,
      "desc": "Barrier block; gives 60 shield to each structure beside it",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 350,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0,
      "shield": 60
    },
    "minion": null
  },
  {
    "id": "regolith",
    "name": "Regolith",
    "color": "#b09a82",
    "recipe": [
      "gravel",
      "aether"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Dust that rises when stepped on and cuts nearby foes",
    "strongVs": [
      "air"
    ],
    "weakVs": [
      "water"
    ],
    "tower": {
      "name": "Regolith Mage Tower",
      "damage": 1,
      "range": 150,
      "rate": 1000,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "aura": 6,
      "auraBlind": 0,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 300,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "inert": false,
      "pushDir": "away",
      "texture": "tower_regolith"
    },
    "tile": {
      "name": "Regolith",
      "kind": "terrain",
      "power": 18,
      "desc": "Walkers kick up a dust cloud that cuts nearby foes",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0,
      "burst": 1,
      "burstDamage": 4,
      "burstBleed": 4,
      "burstBleedTime": 3000,
      "burstCooldown": 1200
    },
    "minion": null
  },
  {
    "id": "purifier",
    "name": "Water Purifier",
    "color": "#6fd0c8",
    "recipe": [
      "gravel",
      "water"
    ],
    "alt": [],
    "power": 10,
    "unlock": 0,
    "desc": "Filters foes: they take extra damage from everything",
    "strongVs": [
      "fire"
    ],
    "weakVs": [
      "earth"
    ],
    "tower": {
      "name": "Water Purifier Mage Tower",
      "damage": 6,
      "range": 160,
      "rate": 700,
      "projSpeed": 450,
      "airBonus": 1,
      "splash": 0,
      "slow": 0,
      "slowTime": 200,
      "burn": 0,
      "burnTime": 500,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "aura": 0,
      "auraBlind": 0,
      "chain": 0,
      "chainRange": 40,
      "minRange": 0,
      "hp": 240,
      "push": 0,
      "hitsAir": true,
      "lob": false,
      "inert": false,
      "pushDir": "away",
      "filter": 0.25,
      "filterTime": 3000,
      "texture": "tower_purifier"
    },
    "tile": {
      "name": "Water Purifier",
      "kind": "terrain",
      "power": 18,
      "desc": "Walkers crossing it are filtered: +25% damage taken",
      "dps": 0,
      "dpsMult": {},
      "slow": 0,
      "slowMult": {},
      "hp": 80,
      "resist": {},
      "passBy": [],
      "push": 0,
      "pushDir": "away",
      "pushFlyers": true,
      "dpsFlyers": false,
      "slowFlyers": false,
      "blind": 0,
      "blindChance": 0,
      "blindFlyers": false,
      "blocksFlyers": false,
      "discount": 0,
      "discountRadius": 0,
      "discountFor": "water",
      "discountTiles": false,
      "area": 0,
      "thorns": 0,
      "energy": 0,
      "heal": 0,
      "summon": 0,
      "flow": false,
      "bleed": 0,
      "bleedTime": 0,
      "bleedStacks": 1,
      "bleedEvery": 1000,
      "confuseTime": 0,
      "lure": 0,
      "filter": 0.25,
      "filterTime": 4000
    },
    "minion": null
  }
];
// Edited base elements (only the fields that differ from config.js).
EL.BASE_ELEMENT_OVERRIDES = {};
