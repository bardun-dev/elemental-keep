// textures.js — OWNER: art-director
// Every graphic in the game is drawn here with Phaser Graphics and baked with
// generateTexture. No image files. Keep texture keys stable: other modules use them.
window.EL = window.EL || {};

(function () {
  const T = 48;
  let coreDraw = null;

  // Minions with a hand-drawn picture: EL.makeMinionTexture and the previews leave these alone.
  const drawnMinions = new Set();
  EL.hasDrawnMinion = id => drawnMinions.has(id);

  function make(scene, key, w, h, draw) {
    if (key.startsWith('enemy_')) drawnMinions.add(key.slice(6));
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    draw(g, w, h);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // Element colours may be 0xRRGGBB numbers or '#rrggbb' strings.
  const colorNum = c => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c) || 0xffffff;
  // Colour c moved the fraction a of the way to colour t.
  const mixColor = (c, t, a) => [16, 8, 0].reduce((out, sh) => {
    const from = (c >> sh) & 255;
    return out | (Math.round(from + (((t >> sh) & 255) - from) * a) << sh);
  }, 0);

  // The five element symbols, drawn around (20, 20): the el_<id> icons and the v73 Portal Core.
  const ELEMENT_MOTIFS = {
    water: g => {
      g.fillStyle(0xffffff, 1); g.fillCircle(20, 24, 6.5); g.fillTriangle(14, 22.5, 26, 22.5, 20, 10);
      g.fillStyle(0x3fa9f5, 1); g.fillCircle(18, 24, 2);
    },
    air: g => {
      g.lineStyle(3, 0xffffff, 1);
      g.beginPath(); g.arc(20, 20, 8, 0.4, 5.0); g.strokePath();
      g.beginPath(); g.arc(20, 20, 3.5, 3.6, 8.4); g.strokePath();
      g.fillStyle(0xffffff, 1); g.fillTriangle(27, 24, 33, 21, 28, 30);
    },
    earth: g => {
      g.fillStyle(0x5a3d22, 1); g.fillTriangle(9, 29, 18, 13, 27, 29);
      g.fillStyle(0xe6b982, 1); g.fillTriangle(18, 13, 27, 29, 19, 29);
      g.fillStyle(0xffffff, 1); g.fillTriangle(22, 29, 27, 17, 32, 29);
    },
    fire: g => {
      g.fillStyle(0xffffff, 1); g.fillCircle(20, 25, 7); g.fillTriangle(13.5, 23, 26.5, 23, 20, 8);
      g.fillStyle(0xffa62a, 1); g.fillCircle(20, 26, 4.5); g.fillTriangle(16, 25, 24, 25, 20, 16);
      g.fillStyle(0xff5a2a, 1); g.fillCircle(20, 27, 2);
    },
    aether: g => {
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(20, 8, 23, 20, 17, 20); g.fillTriangle(20, 32, 23, 20, 17, 20);
      g.fillTriangle(8, 20, 20, 17, 20, 23); g.fillTriangle(32, 20, 20, 17, 20, 23);
      g.fillStyle(0x5d2a91, 1); g.fillCircle(20, 20, 2.5);
    }
  };
  let portalKeepDraw = null; // set by makeTextures; used again by makePortalCoreTexture

  // --- v64: Core-specific Portals. One drawer per building, one palette per kind. ---
  const PORTAL_STYLE = {
    base: [0x4a4f5e, 0x6c7287, 0x8a90a3, 0xb9bfd2], wall: [0x4a4e5c, 0x7b8195, 0x646a7d, 0x9aa1b6],
    spire: [0x6c3fc0, 0xc99bff], rune: 0x5fe0c8, arm: [0xbffff2, 0x8fd8ff, 0xd9b8ff],
    vortex: [0x3a1870, 0x6c2fc0, 0x7a5ae0, 0x3f8fd0, 0x2fd0c0], crystal: [0xeafffa, 0x8fd8ff]
  };
  const FARM_STYLE = {
    base: [0x4a2c14, 0x7a4c26, 0xa8743c, 0xd09a58], wall: [0x5a3a22, 0xa07a4e, 0x7e5c38, 0xc49c68],
    spire: [0xb8861c, 0xffd85a], rune: 0x8ee04a, arm: [0xfffbd0, 0xffe25a, 0xb8f06a],
    vortex: [0x1f4a1c, 0x3f8a2a, 0x8ab82c, 0xd8a820, 0xffd84a], crystal: [0xfffbe0, 0xf0c648],
    wheat: true
  };
  // v77: Stone Portal: warm grey rock, amber runes, menhirs in place of pointed obelisks
  const STONE_STYLE = {
    base: [0x34332f, 0x62605a, 0x8c8a82, 0xc6c3b8], wall: [0x45433e, 0x8a877e, 0x67645d, 0xb0ada3],
    spire: [0x5c5952, 0xc9c6bb], rune: 0xffb347, arm: [0xfff6e0, 0xffd08a, 0xd8d4c8],
    vortex: [0x1f1e1c, 0x45423c, 0x6e6a60, 0x989284, 0xd8c8a0], crystal: [0xfff6e0, 0xe0b060],
    stones: true
  };

  // v83: Fumarole Portal: yellow-ochre sulphur crust, steam vents in place of obelisks
  const SULFUR_STYLE = {
    base: [0x46360f, 0x80621c, 0xb08c2a, 0xe6c84e], wall: [0x55441a, 0x9c8034, 0x7a6428, 0xc4a64c],
    spire: [0x6e5612, 0xf2de3a], rune: 0xd8f05a, arm: [0xffffe4, 0xf6e862, 0xc4da3a],
    vortex: [0x26260a, 0x52520e, 0x848016, 0xb8a426, 0xe6dc5a], crystal: [0xfffff0, 0xe6cc34],
    vents: true
  };

  // v87: Wisp Portal: blue-violet slate, wisp lanterns in place of obelisks, mint runes
  const WISP_STYLE = {
    base: [0x22254a, 0x454c7c, 0x6c75a8, 0xaab6e2], wall: [0x2c3058, 0x666e9e, 0x4c5482, 0x8c96c6],
    spire: [0x3a6c72, 0x9ff0d0], rune: 0x9ff0d0, arm: [0xf4fffc, 0xa8f4d8, 0xb9a8ff],
    vortex: [0x141238, 0x2e2a6a, 0x4a58a0, 0x4aa8a4, 0x9ff0d0], crystal: [0xf0fff9, 0x9ff0d0],
    wisps: true
  };

  // v90: Electric Portal: storm-blue steel, Tesla coils in place of obelisks, cyan runes
  const ELECTRIC_STYLE = {
    base: [0x141a30, 0x2e3a60, 0x50608c, 0x8c9cc8], wall: [0x1a2240, 0x54648e, 0x394870, 0x7a8ab6],
    spire: [0xb8860c, 0xfff36a], rune: 0x7df9ff, arm: [0xffffff, 0xfff36a, 0x7df9ff],
    vortex: [0x070c24, 0x101e54, 0x1c3c96, 0x2a86d0, 0x7df9ff], crystal: [0xfffff0, 0xffe23a],
    coils: true
  };

  // v95: Helium Portal: white and lilac-pink stone with warm gold trim, balloons tugging at the corners.
  // `ring` recolours the grey stonework that the other Portals share (shadow, dark, mid, light).
  const HELIUM_STYLE = {
    base: [0x8a6a9a, 0xc9a6d4, 0xf6d8ff, 0xfff8ff], wall: [0x8f6e9e, 0xf7e6fa, 0xd3b4dc, 0xfffaff],
    spire: [0xd99a2e, 0xffe6a0], rune: 0xf0b63c, arm: [0xffffff, 0xfff0d0, 0xffd978],
    vortex: [0x7a3f74, 0xb0619f, 0xdc8cc6, 0xf4bce4, 0xfff0fb], crystal: [0xffffff, 0xf6d8ff],
    ring: [0x8a6a9a, 0xbd9cc8, 0xe9d6ee, 0xfff8ff],
    balloons: true
  };

  // v105: Mantle Portal: black cracked basalt split by magma, jagged crags in place of obelisks, lava at the foot
  const MANTLE_STYLE = {
    base: [0x0e090b, 0x2a2023, 0x43333a, 0x6a5258], wall: [0x120c0e, 0x342a2e, 0x1a1214, 0x54424a],
    spire: [0x241a1e, 0x58464e], rune: 0xff8a1e, arm: [0xfff0b0, 0xff9a2a, 0xe0582e],
    vortex: [0x1a0503, 0x4a0e08, 0x8a2614, 0xb5482a, 0xff8a1e], crystal: [0xffd090, 0xb5482a],
    ring: [0x0e090b, 0x2a2023, 0x46363c, 0x6e565c],
    magma: true
  };

  // Filled or outlined polygon from [x, y] pairs.
  const polyFill = (g, pts, col, a) => { g.fillStyle(col, a === undefined ? 1 : a); g.fillPoints(pts.map(p => ({ x: p[0], y: p[1] })), true); };
  const polyLine = (g, pts, col, w, a) => { g.lineStyle(w, col, a === undefined ? 1 : a); g.strokePoints(pts.map(p => ({ x: p[0], y: p[1] })), true, true); };

  // A rough standing stone: foot centre (x, y), half width w, height h.
  function menhir(g, x, y, w, h, dark, light) {
    const body = [[x - w, y], [x - w * 0.9, y - h * 0.7], [x - w * 0.35, y - h], [x + w * 0.55, y - h * 0.9], [x + w, y - h * 0.55], [x + w * 0.85, y]];
    polyFill(g, body, dark);
    polyFill(g, [body[0], body[1], body[2], [x - w * 0.05, y - h * 0.8], [x - w * 0.2, y]], light);
    polyLine(g, body, 0x23221f, 1.5);
  }
  // A lumpy rock of radius r.
  function rock(g, x, y, r, dark, mid, light) {
    const pts = [[-1, 0.15], [-0.7, -0.65], [0, -1], [0.75, -0.6], [1, 0.2], [0.6, 0.85], [-0.55, 0.85]];
    const at = k => pts.map(p => [x + p[0] * r * k, y + p[1] * r * k]);
    polyFill(g, at(1.18), dark); polyFill(g, at(1), mid);
    polyFill(g, [[x - r * 0.75, y], [x - r * 0.5, y - r * 0.55], [x, y - r * 0.8], [x + r * 0.15, y - r * 0.2]], light);
  }

  // --- v77: Limestone, Magma, Metal Ore, Meteorite ----------------------------
  // Limestone Mage Tower: cream strata, a domed chalk cap and a chalk lump on top.
  function drawLimestoneTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x5e5238, 1); g.fillRoundedRect(11, 14, 26, 16, 4);
    g.fillStyle(0xf0e8d0, 1); g.fillRoundedRect(12, 15, 24, 14, 3);
    g.fillStyle(0xc9bb94, 1); g.fillRect(12, 19, 24, 2.5); g.fillRect(12, 25, 24, 2.5);   // strata
    g.fillStyle(0x3a3222, 1); g.fillRoundedRect(21, 21, 6, 8, 3);                         // door
    g.fillStyle(0x5e5238, 1); g.slice(24, 16, 14.5, Math.PI, 0, false); g.fillPath();     // chalk dome
    g.fillStyle(0xe4d9b8, 1); g.slice(24, 15.5, 13, Math.PI, 0, false); g.fillPath();
    g.fillStyle(0xfffaea, 1); g.slice(24, 15.5, 13, Math.PI, Math.PI * 1.5, false); g.fillPath();
    rock(g, 24, 4.6, 3.6, 0x5e5238, 0xf0e8d0, 0xffffff);
    g.fillStyle(0xfffdf4, 0.85); g.fillCircle(8, 12, 3.4); g.fillCircle(5, 17, 2.2); g.fillCircle(40, 9, 3); g.fillCircle(43, 16, 2.4);   // chalk dust
  }
  function drawLimestoneProj(g) {
    g.fillStyle(0xfffdf4, 0.45); g.fillCircle(3, 9, 3); g.fillCircle(5, 12, 2);
    rock(g, 8, 6.5, 4.8, 0x6e6042, 0xe8dfc2, 0xffffff);
  }
  // Barrier block: round-shouldered cream stone in strata, with a fossil and a healing plus.
  function drawLimestoneTile(g) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 44, 44, 7);
    g.fillStyle(0x5e5238, 1); g.fillRoundedRect(1, 2, 46, 43, 11);
    g.fillStyle(0xc9bb94, 1); g.fillRoundedRect(3, 4, 42, 39, 9);
    g.fillStyle(0xf0e8d0, 1); g.fillRoundedRect(4, 5, 40, 30, 8);
    g.fillStyle(0xfffaea, 1); g.fillRoundedRect(7, 6, 34, 5, 2.5);
    g.lineStyle(1.5, 0xb4a47c, 1);                                                      // strata
    [[15, 1], [27, -1], [36, 1]].forEach(([y, d]) => {
      g.beginPath(); g.moveTo(4, y); g.lineTo(14, y + d); g.lineTo(26, y - d); g.lineTo(36, y + d); g.lineTo(44, y); g.strokePath();
    });
    spiral(g, 14, 25, 0.6, 6.5, 2.1, 1.5, 0x8a7a54, 1, 0);                              // ammonite
    g.fillStyle(0x2f7a3a, 1); g.fillRect(28.5, 18, 13, 7); g.fillRect(31.5, 15, 7, 13);
    g.fillStyle(0x8ff0a0, 1); g.fillRect(30, 19.5, 10, 4); g.fillRect(33, 16.5, 4, 10);
    g.fillStyle(0x8a7a54, 1); [[24, 39], [10, 40], [39, 39]].forEach(p => g.fillCircle(p[0], p[1], 1.3));
  }
  // Magma Mage Tower: a basalt cone with a white-hot crater and lava running down it.
  function drawLavaTower(g, col) {
    plinth(g, col);
    g.fillStyle(0xff7a1a, 0.3); g.fillCircle(24, 9, 15);
    const cone = [[7, 30], [16, 9], [20, 11], [28, 11], [32, 9], [41, 30]];
    polyFill(g, cone, 0x2a1c1c);
    polyFill(g, [[7, 30], [16, 9], [20, 11], [15, 30]], 0x4a3432);
    polyLine(g, cone, 0x120a0a, 1.5);
    [[0xd8340a, 0], [0xffb020, 1]].forEach(([c, k]) => {                                 // lava streams
      g.lineStyle(k ? 1.8 : 4, c, 1);
      g.beginPath(); g.moveTo(21, 11); g.lineTo(18, 18); g.lineTo(19, 23); g.lineTo(14, 30); g.strokePath();
      g.beginPath(); g.moveTo(27, 11); g.lineTo(30, 17); g.lineTo(28, 23); g.lineTo(31, 30); g.strokePath();
    });
    g.fillStyle(0xd8340a, 1); g.fillEllipse(24, 10, 17, 7);                              // crater
    g.fillStyle(0xffa018, 1); g.fillEllipse(24, 10, 13, 5);
    g.fillStyle(0xfff08a, 1); g.fillEllipse(24, 10, 8, 3);
    g.fillStyle(0xffb020, 1); g.fillCircle(24, 4, 3.2); g.fillCircle(17, 3, 1.8); g.fillCircle(31, 2.5, 2.2);   // spatter
    g.fillStyle(0xfff6c0, 1); g.fillCircle(24, 4, 1.5);
  }
  function drawLavaProj(g) {
    g.fillStyle(0xff7a1a, 0.4); g.fillCircle(7, 7, 7);
    g.fillStyle(0x2a1410, 1); g.fillCircle(7, 7, 5.6);
    g.fillStyle(0xff5a10, 1); g.fillCircle(7, 7, 4.4);
    g.fillStyle(0xffd040, 1); g.fillCircle(6.4, 6.4, 2.6);
    g.fillStyle(0x2a1410, 1); g.fillTriangle(8, 3, 12, 6, 8.5, 7); g.fillTriangle(3, 9, 6, 9, 5, 12);
  }
  // Magma Pool: an irregular basalt rim, white-yellow heat in the middle, crust plates and bubbles.
  function drawLavaTile(g) {
    const rim = [[2, 14], [9, 4], [20, 6], [31, 1], [42, 7], [46, 19], [43, 29], [47, 39], [37, 46], [25, 43], [12, 47], [3, 38], [5, 27]];
    const inner = k => rim.map(p => [24 + (p[0] - 24) * k, 24 + (p[1] - 24) * k]);
    g.fillStyle(0xff6a14, 0.22); g.fillCircle(24, 24, 24);
    polyFill(g, rim, 0x1c0e0c);
    polyFill(g, inner(0.86), 0xc8280a);
    polyFill(g, inner(0.73), 0xff6a0c);
    polyFill(g, inner(0.55), 0xffa814);
    g.fillStyle(0xffd83a, 1); g.fillEllipse(23, 24, 20, 17);
    g.fillStyle(0xfff6b0, 1); g.fillEllipse(22, 23, 11, 8);
    [[[10, 14], [17, 11], [19, 16], [13, 19]], [[31, 12], [37, 15], [35, 20], [30, 17]], [[32, 32], [39, 30], [38, 37], [32, 39]], [[11, 32], [16, 29], [19, 36], [13, 38]]]
      .forEach(p => { polyFill(g, p, 0x3a1a12); polyLine(g, p, 0xff8a1a, 1); });          // cooled crust
    [[27, 28, 3.6], [18, 19, 2.4], [28, 17, 1.8], [23, 35, 2.2]].forEach(b => {
      g.fillStyle(0xfffbe0, 1); g.fillCircle(b[0], b[1], b[2]);
      g.lineStyle(1.2, 0xe84a0a, 1); g.strokeCircle(b[0], b[1], b[2]);
    });
    g.fillStyle(0xfff08a, 1); g.fillRect(7, 8, 2, 2); g.fillRect(40, 25, 2, 2); g.fillRect(24, 4, 2, 2);
  }
  // Barrier block: a faceted lump of dark rock shot with bright metal veins, under a shield glint.
  function drawMetalOreTile(g) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 44, 44, 7);
    const body = [[2, 16], [12, 3], [30, 2], [44, 10], [46, 34], [37, 45], [10, 45], [1, 34]];
    polyFill(g, body, 0x3a3f4c);
    polyFill(g, [[2, 16], [12, 3], [30, 2], [26, 17], [12, 21]], 0x6c7488);
    polyFill(g, [[30, 2], [44, 10], [46, 34], [30, 28], [26, 17]], 0x545b6c);
    polyFill(g, [[1, 34], [2, 16], [12, 21], [15, 34], [10, 45]], 0x474d5c);
    polyLine(g, body, 0x15171e, 2.5);
    const veins = [[[3, 30], [13, 27], [19, 31], [27, 24], [35, 26], [45, 19]], [[13, 27], [11, 17], [18, 11], [17, 4]], [[27, 24], [32, 14], [41, 11]], [[19, 31], [23, 38], [20, 44]], [[35, 26], [36, 36], [42, 40]]];
    [[5, 0x1c1f28], [3, 0xaebbd4], [1.2, 0xffffff]].forEach(([w, c]) => {
      g.lineStyle(w, c, 1);
      veins.forEach(v => { g.beginPath(); g.moveTo(v[0][0], v[0][1]); v.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.strokePath(); });
    });
    [[13, 27, 3.6], [27, 24, 4.2], [35, 26, 3]].forEach(([x, y, r]) => {                  // nuggets
      polyFill(g, [[x - r, y], [x, y - r], [x + r, y], [x, y + r]], 0xdfe6f6);
      polyFill(g, [[x, y], [x + r, y], [x, y + r]], 0x8a94a6);
    });
    g.lineStyle(1.5, 0x9fd8ff, 0.6); g.strokeRoundedRect(1, 1, 46, 45, 12);               // its own shield
    g.fillStyle(0xffffff, 1); g.fillRect(38, 6, 1.4, 7); g.fillRect(35.2, 8.8, 7, 1.4);
  }
  // Trap: a flat impact crater with a violet-veined rock sunk in it.
  function drawMeteoriteTile(g) {
    g.lineStyle(1.5, 0x2a1c24, 0.85);                                                    // cracks in the ground
    [[[24, 24], [8, 9], [3, 9]], [[24, 24], [40, 8], [41, 2]], [[24, 24], [44, 33], [47, 40]], [[24, 24], [9, 39], [8, 46]], [[24, 24], [3, 25], [1, 21]]]
      .forEach(v => { g.beginPath(); g.moveTo(v[0][0], v[0][1]); g.lineTo(v[1][0], v[1][1]); g.lineTo(v[2][0], v[2][1]); g.strokePath(); });
    g.fillStyle(0x5a4636, 1); g.fillEllipse(24, 25, 42, 34);                              // thrown-up rim
    g.fillStyle(0xa88c70, 1); g.fillEllipse(24, 23, 38, 29);
    g.fillStyle(0x3a2a30, 1); g.fillEllipse(24, 25, 30, 22);                              // bowl
    g.fillStyle(0x6f5a86, 0.55); g.fillEllipse(24, 27, 26, 16);
    rock(g, 24, 24, 9.5, 0x150e1e, 0x4a3a60, 0x8a72a8);
    g.lineStyle(1.6, 0xe0a0ff, 1); g.lineBetween(19, 27, 24, 24); g.lineBetween(24, 24, 27, 28); g.lineBetween(24, 24, 29, 20);
    g.fillStyle(0xffb347, 1); g.fillRect(12, 22, 2, 2); g.fillRect(35, 29, 2, 2); g.fillRect(30, 13, 1.5, 1.5);
    g.fillStyle(0x8c7460, 1); [[5, 31], [42, 17], [33, 43], [13, 6]].forEach(p => g.fillCircle(p[0], p[1], 2));
  }
  // Icons inside the round element badge (40x40).
  function drawLimestoneIcon(g) {
    rock(g, 20, 21, 11, 0x4a3e28, 0xf0e8d0, 0xfffdf4);
    g.lineStyle(1.6, 0xa89870, 1); g.lineBetween(11, 23, 30, 22); g.lineBetween(13, 28, 27, 28);
    g.fillStyle(0x2f8a3a, 1); g.fillRect(23, 11, 4, 11); g.fillRect(19.5, 14.5, 11, 4);
  }
  function drawLavaIcon(g) {
    polyFill(g, [[7, 30], [14, 16], [26, 16], [33, 30]], 0x2a1410);
    g.lineStyle(3, 0xffa018, 1); g.lineBetween(19, 17, 15, 30); g.lineBetween(22, 17, 26, 30);
    g.fillStyle(0xffa018, 1); g.fillEllipse(20, 16, 13, 6);
    g.fillStyle(0xfff6b0, 1); g.fillEllipse(20, 16, 8, 3);
    g.fillStyle(0xfff08a, 1); g.fillCircle(20, 9, 2.8); g.fillCircle(13, 10, 1.8); g.fillCircle(27, 7, 2);
  }
  function drawMetalOreIcon(g) {
    rock(g, 20, 21, 11.5, 0x15171e, 0x454b5a, 0x6c7488);
    g.lineStyle(2.4, 0xdfe6f6, 1);
    g.beginPath(); g.moveTo(9, 24); g.lineTo(16, 19); g.lineTo(21, 24); g.lineTo(31, 17); g.strokePath();
    g.beginPath(); g.moveTo(16, 19); g.lineTo(19, 11); g.strokePath();
    g.fillStyle(0xffffff, 1); g.fillCircle(16, 19, 2.4); g.fillCircle(21, 24, 2);
  }
  function drawMeteoriteIcon(g) {
    polyFill(g, [[6, 7], [24, 17], [17, 26]], 0xffb347);
    polyFill(g, [[11, 11], [23, 19], [19, 23]], 0xfff0c0);
    rock(g, 23, 23, 8.5, 0x150e1e, 0x4a3a60, 0x9a80b8);
    g.lineStyle(1.5, 0xe0a0ff, 1); g.lineBetween(20, 27, 24, 23); g.lineBetween(24, 23, 28, 25);
  }

  // v77 minions. Stone Golem: huge square shoulders, tiny head, pillar legs, fists to the ground.
  function drawStoneGolem(g) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(31, 55, 58, 7);
    const block = (pts, col, hi) => { polyFill(g, pts, col); if (hi) polyFill(g, hi, 0xbfc2c4); polyLine(g, pts, 0x1e1f24, 2); };
    block([[17, 40], [28, 40], [27, 56], [15, 56]], 0x6e7176);                             // legs
    block([[34, 40], [45, 40], [47, 56], [35, 56]], 0x6e7176);
    block([[11, 14], [51, 14], [46, 43], [16, 43]], 0x8c8f92, [[13, 16], [49, 16], [47, 21], [15, 21]]);   // chest
    block([[1, 9], [17, 6], [19, 24], [3, 27]], 0x9a9da0, [[3, 11], [15, 8], [15, 13], [4, 15]]);          // shoulders
    block([[45, 6], [61, 9], [59, 27], [43, 24]], 0x9a9da0, [[47, 8], [59, 11], [58, 15], [47, 13]]);
    block([[0, 30], [14, 28], [15, 52], [1, 53]], 0x7a7d82, [[2, 32], [12, 30], [12, 35], [2, 37]]);       // fists
    block([[48, 28], [62, 30], [61, 53], [47, 52]], 0x7a7d82, [[50, 30], [60, 32], [60, 37], [50, 35]]);
    block([[23, 2], [39, 2], [40, 17], [22, 17]], 0x9a9da0, [[25, 4], [37, 4], [37, 7], [25, 7]]);         // head
    g.fillStyle(0x23252b, 1); g.fillRect(24, 8, 14, 5);
    g.fillStyle(0xffb347, 1); g.fillRect(25.5, 9, 4, 3); g.fillRect(32.5, 9, 4, 3);
    g.lineStyle(1.5, 0x45474e, 1);
    g.lineBetween(31, 22, 26, 31); g.lineBetween(26, 31, 33, 39); g.lineBetween(26, 31, 19, 33); g.lineBetween(40, 24, 37, 30);
    g.lineBetween(5, 44, 11, 42); g.lineBetween(52, 43, 57, 46);
  }
  // Sand Golem: a legless, ragged pile with a loose head and hands; grains fall off it. Also drawn at 60%.
  function drawSandGolem(g) {
    g.fillStyle(0x000000, 0.18); g.fillEllipse(20, 37, 32, 5);
    const out = 0x6e5424;
    const body = [[4, 37], [11, 31], [13, 24], [17, 27], [15, 17], [25, 17], [24, 24], [28, 22], [29, 31], [37, 37], [28, 35], [23, 39], [18, 35], [11, 39]];
    polyFill(g, body, 0xf0d690);
    polyFill(g, [[22, 18], [24, 24], [28, 22], [29, 31], [37, 37], [28, 35], [23, 39], [23, 28]], 0xd4b266);
    polyLine(g, body, out, 2);
    const clump = (x, y, r) => { g.fillStyle(out, 1); g.fillCircle(x, y, r + 1.6); g.fillStyle(0xf0d690, 1); g.fillCircle(x, y, r); };
    clump(20, 11, 8); clump(5, 19, 4); clump(35, 17, 4.4);                               // head and loose hands
    g.fillStyle(0xfff0c0, 1); g.fillCircle(17, 8, 2.8);
    g.fillStyle(0x3a2a10, 1); g.fillRect(15, 10, 4, 4); g.fillRect(22, 10, 4, 4);
    [[8, 26, 1.8], [6, 31, 1.2], [33, 25, 2], [36, 30, 1.3], [30, 6, 1.6], [34, 8, 1], [9, 9, 1.3]].forEach(p => {
      g.fillStyle(out, 1); g.fillCircle(p[0], p[1], p[2] + 0.8); g.fillStyle(0xf0d690, 1); g.fillCircle(p[0], p[1], p[2]);
    });
  }
  // Earth Golem: one small round boulder with stubby feet and hands.
  function drawEarthGolem(g) {
    g.fillStyle(0x000000, 0.22); g.fillEllipse(17, 31, 24, 4);
    const out = 0x2e1e10;
    const nub = (x, y, r) => { g.fillStyle(out, 1); g.fillCircle(x, y, r + 1.4); g.fillStyle(0x6b4a2a, 1); g.fillCircle(x, y, r); };
    nub(11, 29, 3.2); nub(23, 29, 3.2);
    g.fillStyle(out, 1); g.fillCircle(17, 17, 13.5);
    g.fillStyle(0x8a6239, 1); g.fillCircle(17, 17, 12);
    g.fillStyle(0xb08a5a, 1); g.fillCircle(13.5, 11.5, 5);
    nub(3.8, 21, 2.6); nub(30.2, 21, 2.6);
    g.fillStyle(0x9b9488, 1); g.fillCircle(23, 24, 2.4); g.fillCircle(21, 8, 1.6);
    g.fillStyle(out, 1); g.fillCircle(13, 17, 3); g.fillCircle(22, 17, 3);
    g.fillStyle(0x7dff8a, 1); g.fillCircle(13, 17, 1.8); g.fillCircle(22, 17, 1.8);
    g.fillStyle(0x5aa04a, 1); g.fillTriangle(15, 5, 17, 0, 19, 5); g.fillTriangle(17, 5, 21, 2, 21, 6);   // sprout
  }

  // Meteorite fx, natural size 200x200 = radius 100: scale by radius / 100, centred on the landing spot.
  function drawMeteorMark(g) {
    g.fillStyle(0x2a0e30, 0.14); g.fillCircle(100, 100, 98);
    g.fillStyle(0x1a0a18, 0.22); g.fillCircle(100, 100, 56);
    g.fillStyle(0x1a0a18, 0.35); g.fillCircle(100, 100, 24);                              // growing shadow
    [[7, 0x2a0e18, 0.8], [4, 0xff8a3a, 1]].forEach(([w, c, a]) => {
      g.lineStyle(w, c, a);
      for (let k = 0; k < 16; k++) { const t = k * Math.PI / 8; g.beginPath(); g.arc(100, 100, 95, t, t + 0.25); g.strokePath(); }
      g.strokeCircle(100, 100, 30);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => g.lineBetween(100 + x * 18, 100 + y * 18, 100 + x * 52, 100 + y * 52));
    });
    for (let k = 0; k < 4; k++) {                                                         // chevrons pointing in
      const a = k * Math.PI / 2 + Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a);
      polyFill(g, [[100 + ux * 62, 100 + uy * 62], [100 + ux * 82 - uy * 11, 100 + uy * 82 + ux * 11], [100 + ux * 82 + uy * 11, 100 + uy * 82 - ux * 11]], 0xff8a3a);
    }
    g.fillStyle(0xfff0c0, 1); g.fillCircle(100, 100, 6);
  }
  function drawMeteorImpact(g) {
    [[98, 0xff6a14, 0.16], [74, 0xff8a24, 0.22], [50, 0xffb02e, 0.4]].forEach(([r, c, a]) => { g.fillStyle(c, a); g.fillCircle(100, 100, r); });
    g.lineStyle(5, 0xe0a0ff, 0.9); g.strokeCircle(100, 100, 92);
    for (let k = 0; k < 12; k++) {                                                        // flying streaks
      const a = k * Math.PI / 6 + 0.15, ux = Math.cos(a), uy = Math.sin(a), r = k % 2 ? 68 : 94;
      polyFill(g, [[100 + ux * r, 100 + uy * r], [100 + ux * 26 - uy * 11, 100 + uy * 26 + ux * 11], [100 + ux * 26 + uy * 11, 100 + uy * 26 - ux * 11]], k % 2 ? 0xffd040 : 0xff6a14, 0.95);
    }
    g.fillStyle(0xffd83a, 1); g.fillCircle(100, 100, 40);
    g.fillStyle(0xfff6b0, 1); g.fillCircle(100, 100, 30);
    rock(g, 100, 102, 22, 0x150e1e, 0x4a3a60, 0x8a72a8);
    g.lineStyle(3, 0xe0a0ff, 1); g.lineBetween(88, 108, 100, 102); g.lineBetween(100, 102, 108, 112); g.lineBetween(100, 102, 112, 92);
    for (let k = 0; k < 9; k++) {                                                         // thrown rubble
      const a = k * 0.7 + 0.5, r = 52 + (k * 17) % 34;
      rock(g, 100 + Math.cos(a) * r, 100 + Math.sin(a) * r, 5 + (k % 3), 0x1c1018, 0x6a5460, 0x9a8490);
    }
  }


  // A wheat kernel: a pointed diamond of length len along angle a.
  function kernel(g, x, y, a, len, wid, col) {
    const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, px = -Math.sin(a) * wid / 2, py = Math.cos(a) * wid / 2;
    g.fillStyle(col, 1);
    g.fillTriangle(x - dx, y - dy, x + px, y + py, x + dx, y + dy);
    g.fillTriangle(x - dx, y - dy, x - px, y - py, x + dx, y + dy);
  }

  // Two wheat stems climbing a ring from its foot, ears all the way up, open at the top.
  function wheatWreath(g, cx, cy, r, n, k) {
    [-1, 1].forEach(side => {
      const at = t => Math.PI / 2 + side * (0.45 + t * 2.35);       // screen angle, 0 = right
      g.lineStyle(3 * k, 0x9a7422, 1); g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = at(i / 16), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokePath();
      for (let i = 0; i <= n; i++) {
        const a = at(i / n), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const dir = a + side * Math.PI / 2;                           // along the stem, upwards
        [-1, 1].forEach(o => {
          const gx = x + Math.cos(a) * 3.5 * k * o, gy = y + Math.sin(a) * 3.5 * k * o, ga = dir - side * o * 0.5;
          kernel(g, gx, gy, ga, 13 * k, 7.5 * k, 0x7a5510);
          kernel(g, gx, gy, ga, 10 * k, 5 * k, i % 2 ? 0xf0c648 : 0xffe070);
        });
      }
    });
  }

  // A small standing sheaf: foot centre (x, y), scale k.
  function wheatSheaf(g, x, y, k) {
    [-1, -0.5, 0, 0.5, 1].forEach(d => {
      g.lineStyle(2 * k, 0xb8902c, 1); g.lineBetween(x - d * 2 * k, y, x + d * 6 * k, y - 15 * k);
      kernel(g, x + d * 7 * k, y - (d ? 18 : 20) * k, -Math.PI / 2 + d * 0.4, 10 * k, 5 * k, 0xffe070);
    });
    g.fillStyle(0x8a4a2a, 1); g.fillRect(x - 4 * k, y - 8 * k, 8 * k, 3 * k);
  }

  // Stone plinth shared by all towers, with a band of the element colour.
  function plinth(g, col) {
    g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 42, 40, 10);
    g.fillStyle(0x4a4e5c, 1);    g.fillRoundedRect(6, 22, 36, 22, 6);
    g.fillStyle(0x6d7284, 1);    g.fillRoundedRect(7, 18, 34, 18, 6);
    g.fillStyle(0x8a90a3, 1);    g.fillRoundedRect(10, 18, 28, 6, 3);
    g.fillStyle(col, 1);         g.fillRect(8, 32, 32, 4);
  }

  // --- v21 Water Spring tiles (drawers shared with makeElementTextures) ------
  function riverBase(g) {
    // full-bleed left/right so it tiles along the flow; banks only on the sides
    g.fillStyle(0x1d5fa8, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(0x2f86d8, 1); g.fillRect(0, 4, T, T - 8);
    g.fillStyle(0x4aa8ff, 1); g.fillRect(0, 7, T, T - 14);
    g.fillStyle(0x7cc4ff, 0.5); g.fillRect(0, 9, T, 5);
    g.fillStyle(0x16497f, 0.6); g.fillRect(0, 0, T, 2); g.fillRect(0, T - 2, T, 2);
  }
  function drawRiver(g) {
    riverBase(g);
    // current lines, period 24 so the tile repeats seamlessly
    g.lineStyle(1.5, 0xd6f0ff, 0.8);
    [[15, 0], [33, 12]].forEach(r => {
      for (let x = r[1]; x < T; x += 24) { g.beginPath(); g.moveTo(x + 1, r[0]); g.lineTo(x + 11, r[0]); g.strokePath(); }
    });
    g.lineStyle(1, 0xffffff, 0.5);
    g.beginPath(); g.moveTo(0, 24); g.lineTo(6, 24); g.strokePath();
    g.beginPath(); g.moveTo(24, 24); g.lineTo(30, 24); g.strokePath();
    // chevrons pointing right (+x)
    g.lineStyle(3, 0xffffff, 0.95);
    [[12, 24], [36, 24]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 4, c[1] - 7); g.lineTo(c[0] + 3, c[1]); g.lineTo(c[0] - 4, c[1] + 7); g.strokePath();
    });
    g.lineStyle(1.5, 0x9fd8ff, 0.9);
    [[24, 13], [24, 35]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 3, c[1] - 4); g.lineTo(c[0] + 2, c[1]); g.lineTo(c[0] - 3, c[1] + 4); g.strokePath();
    });
  }
  function drawRiverStill(g) {
    riverBase(g);
    g.lineStyle(1.5, 0xd6f0ff, 0.75);
    g.strokeEllipse(14, 18, 12, 6); g.strokeEllipse(34, 31, 14, 7);
    g.lineStyle(1, 0xffffff, 0.55);
    g.strokeEllipse(14, 18, 5, 2.5); g.strokeEllipse(34, 31, 7, 3.5);
    g.fillStyle(0xffffff, 0.85); g.fillCircle(26, 14, 1.2); g.fillCircle(8, 33, 1); g.fillCircle(40, 20, 1);
  }
  // --- v48 river bends: water enters on the left edge, leaves through the bottom edge,
  // a quarter-circle channel around the bottom-left corner (0, T). A point at radius r from
  // that corner matches the straight tile's row y = T - r (left edge) and column x = r (bottom
  // edge), so the bank / blue / light / highlight bands line up with drawRiver's cross-section.
  const BEND_RIVER = {
    bank: 0x16497f, bankSolid: 0x19528f, c1: 0x1d5fa8, c2: 0x2f86d8, c3: 0x4aa8ff, hi: 0x7cc4ff,
    dash: 0xd6f0ff, minor: 0x9fd8ff, foam: 0xffffff, bubbles: false
  };
  const BEND_BOILING = {
    bank: 0x5a2208, bankSolid: 0x6d2c0d, c1: 0x8a3a14, c2: 0xd8601e, c3: 0xff8c3a, hi: 0xffc27a,
    dash: 0xffe6c4, minor: 0xffd2a0, foam: 0xfff0d0, bubbles: true
  };
  // v83: the Anoxic River: purple-magenta dead water between pale sulphur banks.
  const BEND_ANOXIC = {
    bank: 0x8a7420, bankSolid: 0xe6da86, c1: 0xe6da86, c2: 0x3e1248, c3: 0x8e2f7e, hi: 0xc856a8,
    dash: 0xeeb0e0, minor: 0xe89ad4, foam: 0xf4ecb0, bubbles: false, crust: true
  };
  // One lump of sulphur crust on a bank.
  function sulphurLump(g, x, y, r) {
    g.fillStyle(0xb8982a, 1); g.fillCircle(x, y + 0.5, r);
    g.fillStyle(0xfff6a8, 1); g.fillCircle(x - 0.3, y - 0.3, r * 0.7);
  }
  function drawRiverBend(g, p) {
    const cx = 0, cy = T, A0 = -Math.PI / 2, A1 = 0;
    const slice = (r, col, a) => { g.fillStyle(col, a === undefined ? 1 : a); g.slice(cx, cy, r, A0, A1, false); g.fillPath(); };
    const arc = (r, a0, a1) => { g.beginPath(); g.arc(cx, cy, r, a0, a1, false); g.strokePath(); };
    // outside the channel: bank / dark water so the tile stays full
    g.fillStyle(p.bankSolid, 1); g.fillRect(0, 0, T, T);
    if (p.crust) {
      [[30, 6, 3], [42, 8, 4], [40, 20, 2.4], [22, 3, 2], [45, 30, 2.2]].forEach(b => sulphurLump(g, b[0], b[1], b[2]));
    } else {
      g.fillStyle(p.bank, 1);
      [[30, 10, 9], [42, 22, 7], [20, 4, 6], [44, 4, 5]].forEach(b => g.fillCircle(b[0], b[1], b[2]));
      g.fillStyle(p.c1, 0.35);
      [[40, 12, 3], [26, 7, 2.5], [45, 27, 2]].forEach(b => g.fillCircle(b[0], b[1], b[2]));
    }
    // channel bands by radius (same bands as the straight tile)
    slice(48, p.c1);
    slice(44, p.c2); slice(4, p.c1);
    slice(41, p.c3); slice(7, p.c2);
    g.lineStyle(5, p.hi, 0.5); arc(36.5, A0, A1);                 // highlight band (y 9..14 -> r 34..39)
    g.lineStyle(2, p.bank, 0.6); arc(47, A0, A1);                 // outer bank edge
    slice(2, p.bank, 0.6);                                        // inner-corner bank
    g.fillStyle(p.bankSolid, 1); g.fillCircle(cx, cy, 2.2);
    // curved current lines (straight tile: rows y 15 and 33 -> r 33 and 15), dashed
    g.lineStyle(1.5, p.dash, 0.8);
    [33, 15].forEach(r => {
      [[0.10, 0.50], [0.85, 1.30]].forEach(s => arc(r, A0 + s[0], A0 + s[1]));
    });
    g.lineStyle(1, 0xffffff, 0.5); arc(24, A0 + 0.05, A0 + 0.30); arc(24, A0 + 0.95, A0 + 1.2);
    // chevrons following the turn (tip along the tangent)
    const chevron = (r, phi, back, side, col, lw, a) => {
      const nx = Math.sin(phi), ny = -Math.cos(phi);               // outward normal (away from the corner)
      const tx = Math.cos(phi), ty = Math.sin(phi);                // flow direction
      const px = cx + r * nx, py = cy + r * ny;
      g.lineStyle(lw, col, a); g.beginPath();
      g.moveTo(px - tx * back + nx * side, py - ty * back + ny * side);
      g.lineTo(px + tx * 3, py + ty * 3);
      g.lineTo(px - tx * back - nx * side, py - ty * back - ny * side);
      g.strokePath();
    };
    chevron(24, 12 / 24, 4, 7, 0xffffff, 3, 0.95);
    chevron(24, 34 / 24, 4, 7, 0xffffff, 3, 0.95);
    chevron(35, Math.PI / 4, 3, 4, p.minor, 1.5, 0.9);
    chevron(13, Math.PI / 4, 3, 4, p.minor, 1.5, 0.9);
    // the water hits the outer bank: foam and a swirl
    g.lineStyle(2, p.foam, 0.75); arc(46.5, A0 + 0.45, A0 + 1.15);
    g.lineStyle(1.5, p.foam, 0.6); arc(43.5, A0 + 0.55, A0 + 1.0);
    g.fillStyle(p.foam, 0.8);
    [[34, 12, 2], [40, 20, 1.6], [28, 8, 1.4], [43, 14, 1.2]].forEach(b => g.fillCircle(b[0], b[1], b[2]));
    g.lineStyle(1.2, p.foam, 0.8); g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = i * 0.55, rr = 1 + i * 0.45;
      const x = 37 + Math.cos(a) * rr, y = 11 + Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
    if (p.crust) {
      [[46, [6, 18, 30, 42], 2.4], [2, [12, 36], 2]].forEach(([r, xs, rad]) => xs.forEach(x => {
        const a = A0 + x / T * Math.PI / 2;
        sulphurLump(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, rad);
      }));
    }
    if (p.bubbles) {
      [[12, 22, 2.2], [26, 32, 2.4], [18, 12, 1.6]].forEach(b => { g.lineStyle(1, p.foam, 0.9); g.strokeCircle(b[0], b[1], b[2]); });
      g.fillStyle(0xffffff, 0.45); g.fillCircle(30, 22, 3); g.fillCircle(8, 30, 2.5);
    }
  }
  function drawRiverBendBlue(g) { drawRiverBend(g, BEND_RIVER); }
  function drawRiverBendBoiling(g) { drawRiverBend(g, BEND_BOILING); }
  function drawRiverBendAnoxic(g) { drawRiverBend(g, BEND_ANOXIC); }

  // --- v83: Anoxic River, Caldera, Primordial Lake, Symbiont Spring -------------
  function anoxicBase(g) {
    g.fillStyle(0xe6da86, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(0x3e1248, 1); g.fillRect(0, 4, T, T - 8);
    g.fillStyle(0x8e2f7e, 1); g.fillRect(0, 7, T, T - 14);
    g.fillStyle(0xc856a8, 0.5); g.fillRect(0, 9, T, 5);
    g.fillStyle(0x8a7420, 0.6); g.fillRect(0, 0, T, 2); g.fillRect(0, T - 2, T, 2);
    // crust, period 24 along the flow (lumps at x 0 and 48 are the two halves of one)
    [6, 18, 30, 42].forEach(x => { sulphurLump(g, x, 2, 2.4); sulphurLump(g, x, T - 2, 2.4); });
    [12, 36].forEach(x => { sulphurLump(g, x, 46, 2); sulphurLump(g, x, 2, 2); });
  }
  function drawAnoxicRiver(g) {
    anoxicBase(g);
    g.lineStyle(1.5, 0xeeb0e0, 0.8);
    [[15, 0], [33, 12]].forEach(r => {
      for (let x = r[1]; x < T; x += 24) { g.beginPath(); g.moveTo(x + 1, r[0]); g.lineTo(x + 11, r[0]); g.strokePath(); }
    });
    g.lineStyle(3, 0xffe8fa, 0.95);
    [[12, 24], [36, 24]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 4, c[1] - 7); g.lineTo(c[0] + 3, c[1]); g.lineTo(c[0] - 4, c[1] + 7); g.strokePath();
    });
    g.lineStyle(1.5, 0xe89ad4, 0.9);
    [[24, 13], [24, 35]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 3, c[1] - 4); g.lineTo(c[0] + 2, c[1]); g.lineTo(c[0] - 3, c[1] + 4); g.strokePath();
    });
    // black dead mats, away from the left and right edges
    g.fillStyle(0x1c0622, 0.75);
    [[20, 30, 7, 3], [42, 17, 6, 3], [6, 16, 5, 2.5]].forEach(m => g.fillEllipse(m[0], m[1], m[2], m[3]));
  }
  function drawAnoxicRiverStill(g) {
    anoxicBase(g);
    g.lineStyle(1.5, 0xeeb0e0, 0.75);
    g.strokeEllipse(14, 18, 12, 6); g.strokeEllipse(34, 31, 14, 7);
    g.lineStyle(1, 0xffe8fa, 0.55);
    g.strokeEllipse(14, 18, 5, 2.5); g.strokeEllipse(34, 31, 7, 3.5);
    g.fillStyle(0x1c0622, 0.75); g.fillEllipse(29, 16, 11, 6); g.fillEllipse(14, 33, 10, 5); g.fillEllipse(40, 22, 5, 3);
    g.fillStyle(0xf4ecb0, 0.9); g.fillCircle(24, 25, 1.3); g.fillCircle(8, 27, 1); g.fillCircle(40, 13, 1.1);
  }

  // Points of a lumpy ring round (x, y): radius r, unevenness j, n points.
  const ragged = (x, y, r, j, n) => Array.from({ length: n }, (_, i) => {
    const a = i * Math.PI * 2 / n, k = r + j * Math.sin(i * 2.7 + 1) + (i % 2 ? -j : j) * 0.5;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.94];
  });

  // A volcanic crater seen from above: ridged cone, shadowed inner wall, a small lake round a glowing vent.
  function drawCaldera(g) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 43, 44, 8);
    const foot = ragged(24, 25, 22, 1.8, 18);
    polyFill(g, foot, 0x3c2a26); polyLine(g, foot, 0x170e0c, 1.5);
    for (let i = 0; i < 9; i++) {                                              // ridges and gullies down the flanks
      const a = i * Math.PI * 2 / 9 + 0.3, at = (b, r) => [24 + Math.cos(b) * r, 25 + Math.sin(b) * r * 0.94];
      polyFill(g, [at(a - 0.12, 15), at(a + 0.12, 15), at(a + 0.06, 21.5)], 0x8a6a56);
      g.lineStyle(1.2, 0x170e0c, 0.9); g.beginPath(); g.moveTo(...at(a + 0.35, 16)); g.lineTo(...at(a + 0.42, 20.5)); g.strokePath();
    }
    polyFill(g, ragged(24, 24, 16.5, 1.3, 14), 0xb08a6c);                      // sharp crater rim
    polyFill(g, ragged(24, 25, 14, 1, 14), 0x241412);                          // inner wall
    g.fillStyle(0xff6a1a, 0.35); g.fillEllipse(24, 27, 24, 20);
    g.fillStyle(0x7a1c0c, 1); g.fillEllipse(24, 27, 21, 17);                   // vent lake
    g.fillStyle(0xe2571f, 1); g.fillEllipse(24, 27.5, 17, 13);
    g.fillStyle(0xffa832, 1); g.fillEllipse(23, 28, 10, 7);
    g.fillStyle(0xfff0a0, 1); g.fillEllipse(23, 28, 5, 3.5);
    g.lineStyle(1.2, 0x3a140c, 1);                                             // dark crust on the lake
    g.lineBetween(16, 26, 20, 24); g.lineBetween(28, 31, 31, 28); g.lineBetween(27, 23, 31, 25);
    g.fillStyle(0xd8d0cc, 0.8); g.fillCircle(31, 16, 4); g.fillCircle(35, 10, 4.6); g.fillCircle(39, 5, 3.6);  // vent smoke
    g.fillStyle(0xffffff, 0.6); g.fillCircle(34, 8.5, 2.2); g.fillCircle(30, 15, 1.8);
    g.fillStyle(0xffd040, 1); g.fillRect(16, 16, 2, 2); g.fillRect(21, 13, 1.5, 1.5); g.fillRect(9, 26, 1.5, 1.5);
  }

  // A stromatolite: a layered dome of microbial mats, foot centre (x, y), half width w.
  function stromatolite(g, x, y, w) {
    g.fillStyle(0x17261a, 0.6); g.fillEllipse(x, y + 1, w * 2.5, w * 0.9);
    [[1, 0, 0x5a4a2c], [0.82, 0.28, 0x8e7a48], [0.62, 0.52, 0x6a5a34], [0.42, 0.74, 0xbca66a], [0.2, 0.9, 0x86b060]]
      .forEach(([k, up, c]) => { g.fillStyle(c, 1); g.fillEllipse(x, y - w * up, w * 2 * k, w * 1.1 * k); });
    g.lineStyle(1, 0x2e2414, 0.9); g.strokeEllipse(x, y, w * 2, w * 1.1);
  }
  // A first cell of radius r with its nucleus.
  function cell(g, x, y, r) {
    g.fillStyle(0xd8ffb8, 0.85); g.fillCircle(x, y, r);
    g.lineStyle(1, 0x2a5a30, 1); g.strokeCircle(x, y, r);
    g.fillStyle(0x2a6a50, 1); g.fillCircle(x + r * 0.25, y - r * 0.1, r * 0.4);
  }
  function drawPrimordialLake(g) {
    const shore = ragged(24, 24, 22.5, 1.4, 16);
    polyFill(g, shore, 0x4a3c26); polyLine(g, shore, 0x1e170c, 1.5);
    polyFill(g, ragged(24, 24, 19.5, 1.2, 16), 0x274a30);
    polyFill(g, ragged(24, 24, 17, 1.5, 14), 0x477c50);
    g.fillStyle(0x5f9e6a, 1); g.fillEllipse(22, 22, 27, 21);
    g.fillStyle(0x86a83c, 0.55); g.fillEllipse(17, 29, 15, 7); g.fillEllipse(31, 15, 12, 5);   // murk
    stromatolite(g, 14, 16, 7.5);
    stromatolite(g, 35, 33, 8.5);
    stromatolite(g, 37, 17, 4.5);
    cell(g, 25, 24, 4); cell(g, 17, 34, 2.8); cell(g, 27, 10, 2);
    g.lineStyle(1.6, 0xe8ffd0, 1);                                             // a first swimmer
    g.beginPath(); g.moveTo(31, 24); g.lineTo(34, 22); g.lineTo(36, 24.5); g.lineTo(39, 23); g.strokePath();
    g.fillStyle(0xe8ffd0, 1); g.fillCircle(31, 24, 2);
    [[9, 28, 2.2], [23, 38, 1.6], [21, 15, 1.4], [28, 34, 1.2]].forEach(([x, y, r]) => {
      g.lineStyle(1, 0xf0fff0, 0.95); g.strokeCircle(x, y, r); g.fillStyle(0xffffff, 0.8); g.fillCircle(x - r * 0.3, y - r * 0.3, 0.6);
    });
  }

  // A heart centred on (x, y), half width about r.
  function heart(g, x, y, r, col) {
    g.fillStyle(col, 1);
    g.fillCircle(x - r * 0.48, y - r * 0.25, r * 0.56); g.fillCircle(x + r * 0.48, y - r * 0.25, r * 0.56);
    g.fillTriangle(x - r, y - r * 0.05, x + r, y - r * 0.05, x, y + r);
  }
  // A tapering tendril through pts, ending in a glowing polyp.
  function tendril(g, pts, w) {
    [[0x0c4a3c, 1.8], [0x35c9a5, 0]].forEach(([c, extra]) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const lw = w * (1 - i / pts.length) + extra;
        g.lineStyle(lw, c, 1); g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        g.fillStyle(c, 1); g.fillCircle(pts[i + 1][0], pts[i + 1][1], lw / 2);
      }
    });
    const tip = pts[pts.length - 1];
    g.fillStyle(0xff7ad0, 1); g.fillCircle(tip[0], tip[1], 2.2);
    g.fillStyle(0xffffff, 0.95); g.fillCircle(tip[0] - 0.6, tip[1] - 0.6, 0.8);
  }
  function drawSymbiontTile(g) {
    g.fillStyle(0x35c9a5, 0.2); g.fillCircle(24, 24, 24);
    for (let i = 0; i < 12; i++) {                                             // living rim of polyps
      const a = i * Math.PI / 6, x = 24 + Math.cos(a) * 18.5, y = 24 + Math.sin(a) * 18.5;
      g.fillStyle(0x0c4a3c, 1); g.fillCircle(x, y, 5.5);
      g.fillStyle(i % 2 ? 0x1f8a70 : 0x6a4a9a, 1); g.fillCircle(x, y, 4.2);
      g.fillStyle(i % 2 ? 0xa8fce4 : 0xff9ade, 1); g.fillCircle(x, y, 1.5);
    }
    g.fillStyle(0x0e6a58, 1); g.fillCircle(24, 24, 17);
    g.fillStyle(0x1a9c84, 1); g.fillCircle(24, 24, 14.5);
    g.lineStyle(1.2, 0xc8fff0, 0.55); g.strokeCircle(24, 24, 12);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      tendril(g, [0, 1, 2, 3].map(i => {
        const b = a + i * 0.4, r = 19 - i * 3.3;
        return [24 + Math.cos(b) * r, 24 + Math.sin(b) * r];
      }), 3.6);
    }
    g.fillStyle(0xff5ac0, 0.3); g.fillCircle(24, 24, 10);
    heart(g, 24, 24, 8.5, 0x5a0e48); heart(g, 24, 23.8, 7, 0xff4ab4); heart(g, 24, 23.6, 4.4, 0xffc0ea); heart(g, 24, 23.5, 2, 0xc02088);
  }
  // Symbiont Mage Tower: a living spring creature on the plinth, a toothed maw on top, tendrils reaching out.
  function drawSymbiontTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x6d7284, 1); g.fillRoundedRect(12, 24, 24, 6, 3);             // spring basin
    g.fillStyle(0x9ff4de, 1); g.fillEllipse(24, 25, 21, 4);
    tendril(g, [[17, 24], [9, 23], [5, 17], [7, 11], [11, 9]], 4.2);
    tendril(g, [[31, 24], [39, 23], [43, 17], [41, 11], [37, 9]], 4.2);
    tendril(g, [[16, 26], [10, 30], [5, 29]], 3);
    tendril(g, [[32, 26], [38, 30], [43, 29]], 3);
    g.fillStyle(0x0c4a3c, 1); g.fillEllipse(24, 16, 25, 22);                   // bulb body
    g.fillStyle(0x2aae8e, 1); g.fillEllipse(24, 16, 22, 19);
    g.fillStyle(0x7af0d0, 0.8); g.fillEllipse(17, 15, 4, 8);
    g.fillStyle(0x0c4a3c, 1); g.fillEllipse(24, 9, 21, 12);                    // lip
    g.fillStyle(0xd85aa8, 1); g.fillEllipse(24, 9, 19, 10);
    g.fillStyle(0x2a0620, 1); g.fillEllipse(24, 9, 14, 7);                     // maw
    g.fillStyle(0xfffbe0, 1);
    [[18, 6.6, 1], [22, 5.6, 1], [26, 5.6, 1], [30, 6.6, 1], [20, 12, -1], [24, 12.5, -1], [28, 12, -1]]
      .forEach(([x, y, d]) => g.fillTriangle(x - 1.7, y, x + 1.7, y, x, y + d * 3.6));
    g.fillStyle(0xff5ac0, 0.35); g.fillCircle(24, 20, 6.5);
    heart(g, 24, 19.6, 5, 0x5a0e48); heart(g, 24, 19.4, 3.8, 0xff4ab4); heart(g, 24, 19.2, 1.6, 0xffd8f4);
  }

  function drawCalderaIcon(g) {
    polyFill(g, [[6, 31], [13, 18], [27, 18], [34, 31]], 0x3c2a26);
    polyFill(g, [[6, 31], [13, 18], [18, 18], [14, 31]], 0x8a6a56);
    g.fillStyle(0xb08a6c, 1); g.fillEllipse(20, 18, 17, 8);
    g.fillStyle(0xe2571f, 1); g.fillEllipse(20, 18, 13, 5.5);
    g.fillStyle(0xfff0a0, 1); g.fillEllipse(20, 18, 6, 2.4);
    g.fillStyle(0xe8e0dc, 0.95); g.fillCircle(21, 13, 3); g.fillCircle(25, 9, 3.6);
    g.lineStyle(2, 0xffa832, 1); g.lineBetween(23, 21, 26, 31);
  }
  function drawPrimordialIcon(g) {
    g.fillStyle(0x274a30, 1); g.fillCircle(20, 20, 13);
    stromatolite(g, 18, 27, 8);
    cell(g, 25, 15, 4.5); cell(g, 14, 15, 2.6);
    g.lineStyle(1, 0xf0fff0, 0.95); g.strokeCircle(29, 24, 1.8); g.strokeCircle(21, 10, 1.3);
  }
  function drawAnoxicIcon(g) {
    // a stretch of the river: sulphur banks, purple water, the current
    [[8, 24, 0xe6da86], [10.5, 19, 0x3e1248], [13, 14, 0x8e2f7e]].forEach(([y, h, c]) => { g.fillStyle(c, 1); g.fillRect(7, y, 26, h); });
    [9, 17, 25, 31].forEach((x, k) => sulphurLump(g, x, k % 2 ? 31 : 9, 2));
    g.lineStyle(2.4, 0xffe8fa, 1);
    [14, 23].forEach(x => { g.lineBetween(x, 15, x + 5, 20); g.lineBetween(x + 5, 20, x, 25); });
  }
  function drawSymbiontIcon(g) {
    g.fillStyle(0x0e6a58, 1); g.fillCircle(20, 20, 13);
    tendril(g, [[13, 30], [9, 22], [10, 15], [15, 11]], 3.4);
    tendril(g, [[27, 30], [31, 22], [30, 15], [25, 11]], 3.4);
    heart(g, 20, 22, 7.5, 0x5a0e48); heart(g, 20, 21.8, 6, 0xff4ab4); heart(g, 20, 21.6, 2.8, 0xffd8f4);
  }

  // v83: a fumarole chimney (foot centre (x, y), half width w, height h) breathing steam.
  function fumarole(g, x, y, w, h) {
    const cone = [[x - w, y], [x - w * 0.45, y - h], [x + w * 0.45, y - h], [x + w, y]];
    polyFill(g, cone, 0x6e5612);
    polyFill(g, [cone[0], cone[1], [x - w * 0.05, y - h], [x - w * 0.25, y]], 0xc49c2a);
    polyLine(g, cone, 0x2e2408, 1.5);
    g.fillStyle(0xf2de3a, 1); g.fillEllipse(x, y - h, w * 1.25, w * 0.55);      // sulphur lip
    [[-0.3, 0.75, 0.2], [0.35, 0.6, 0.16], [0, 0.45, 0.13]].forEach(p => g.fillCircle(x + p[0] * w, y - h * p[1], w * p[2]));
    g.fillStyle(0x221a06, 1); g.fillEllipse(x, y - h, w * 0.7, w * 0.28);
    [[0, 0.3, 0.3, 0.9], [0.25, 0.75, 0.42, 0.75], [-0.1, 1.3, 0.5, 0.55]].forEach(([dx, dy, r, a]) => {
      g.fillStyle(0xf4f4e4, a); g.fillCircle(x + dx * w, y - h - dy * w, r * w);
    });
  }
  // Heap of sulphur crust, radius r.
  function crust(g, x, y, r) {
    rock(g, x, y, r, 0x6e5612, 0xd4b42c, 0xf6e65a);
    g.fillStyle(0xfffbc0, 1); g.fillCircle(x + r * 0.35, y - r * 0.1, r * 0.22); g.fillCircle(x - r * 0.1, y + r * 0.35, r * 0.18);
  }

  // --- v43 Hot Spring Core art ------------------------------------------------
  function drawSulfurLake(g) {
    g.fillStyle(0x5a5a14, 1); g.fillRoundedRect(1, 2, 46, 44, 12);              // crusty rim
    g.fillStyle(0xd8c83a, 1); g.fillRoundedRect(3, 4, 42, 40, 11);
    [[6, 10], [40, 8], [43, 30], [8, 38], [30, 42], [14, 5]].forEach(p => { g.fillStyle(0xf2e660, 1); g.fillCircle(p[0], p[1], 3); });
    g.fillStyle(0x7a8a1c, 1); g.fillEllipse(24, 24, 36, 32);                    // pool
    g.fillStyle(0xa8c42a, 1); g.fillEllipse(24, 24, 32, 28);
    g.fillStyle(0xd4e85a, 0.7); g.fillEllipse(21, 19, 18, 8);
    [[16, 26, 3], [30, 20, 2.5], [26, 31, 2], [20, 17, 1.6], [33, 29, 1.8]].forEach(b => {
      g.lineStyle(1, 0xf4ffb0, 0.9); g.strokeCircle(b[0], b[1], b[2]);
      g.fillStyle(0xffffff, 0.5); g.fillCircle(b[0] - b[2] * 0.3, b[1] - b[2] * 0.3, 0.8);
    });
    g.lineStyle(1.5, 0xffffff, 0.45);
    [[14, 12], [34, 14]].forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 2, p[1] - 3); g.lineTo(p[0] + 1, p[1] - 6); g.strokePath(); });
  }
  function boilingBase(g) {
    g.fillStyle(0x8a3a14, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(0xd8601e, 1); g.fillRect(0, 4, T, T - 8);
    g.fillStyle(0xff8c3a, 1); g.fillRect(0, 7, T, T - 14);
    g.fillStyle(0xffc27a, 0.5); g.fillRect(0, 9, T, 5);
    g.fillStyle(0x5a2208, 0.6); g.fillRect(0, 0, T, 2); g.fillRect(0, T - 2, T, 2);
  }
  function boilingBubbles(g) {
    [[10, 20, 2.2], [31, 30, 2.6], [41, 16, 1.6], [20, 34, 1.5]].forEach(b => {
      g.lineStyle(1, 0xfff0d0, 0.9); g.strokeCircle(b[0], b[1], b[2]);
    });
    g.fillStyle(0xffffff, 0.45); g.fillCircle(24, 17, 4); g.fillCircle(6, 31, 3); g.fillCircle(38, 38, 3);
  }
  function drawBoilingRiver(g) {
    boilingBase(g);
    g.lineStyle(1.5, 0xffe6c4, 0.8);
    [[15, 0], [33, 12]].forEach(r => {
      for (let x = r[1]; x < T; x += 24) { g.beginPath(); g.moveTo(x + 1, r[0]); g.lineTo(x + 11, r[0]); g.strokePath(); }
    });
    g.lineStyle(3, 0xffffff, 0.95);
    [[12, 24], [36, 24]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 4, c[1] - 7); g.lineTo(c[0] + 3, c[1]); g.lineTo(c[0] - 4, c[1] + 7); g.strokePath();
    });
    g.lineStyle(1.5, 0xffd2a0, 0.9);
    [[24, 13], [24, 35]].forEach(c => {
      g.beginPath(); g.moveTo(c[0] - 3, c[1] - 4); g.lineTo(c[0] + 2, c[1]); g.lineTo(c[0] - 3, c[1] + 4); g.strokePath();
    });
    boilingBubbles(g);
  }
  function drawBoilingRiverStill(g) {
    boilingBase(g);
    g.lineStyle(1.5, 0xffe6c4, 0.75);
    g.strokeEllipse(14, 18, 12, 6); g.strokeEllipse(34, 31, 14, 7);
    boilingBubbles(g);
  }
  function drawGeyser(g) {
    g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 41, 42, 8);
    g.fillStyle(0x4a4f5e, 1); g.fillCircle(24, 25, 21);                         // stone vent ring
    g.fillStyle(0x7d8498, 1); g.fillCircle(24, 24, 20);
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => {
      const a = i * Math.PI / 4 + 0.2; g.fillStyle(i % 2 ? 0x9aa1b4 : 0x646b7e, 1);
      g.fillCircle(24 + Math.cos(a) * 15.5, 24 + Math.sin(a) * 15.5, 4.5);
    });
    g.fillStyle(0xc9b04a, 0.8); g.fillCircle(24, 24, 11);                       // mineral crust
    g.fillStyle(0x15151c, 1); g.fillCircle(24, 24, 8);                          // dark hole
    g.fillStyle(0x2c2c3a, 1); g.fillEllipse(23, 22, 9, 5);
    g.fillStyle(0xe8f6ff, 0.7); g.fillCircle(20, 14, 4); g.fillCircle(27, 9, 3.2); g.fillCircle(23, 4, 2.4);
    g.fillStyle(0xffffff, 0.5); g.fillCircle(30, 15, 2.6);
  }
  function drawSulfurTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x6a6a30, 1); g.fillRoundedRect(14, 14, 20, 14, 2);
    g.fillStyle(0x8e8e44, 1); g.fillRect(14, 14, 20, 3);
    g.fillStyle(0x3a3a18, 1); g.fillRoundedRect(21, 22, 6, 6, 2);
    const cr = (x, y, w, h, l) => {
      g.fillStyle(0x8a7a10, 1); g.fillTriangle(x - w, y, x + w, y, x + l, y - h);
      g.fillStyle(0xf2e23a, 1); g.fillTriangle(x - w + 1, y, x, y, x + l, y - h + 1);
      g.fillStyle(0xfff9a0, 0.8); g.fillTriangle(x, y, x + w - 1, y, x + l, y - h + 1);
    };
    cr(17, 15, 3, 9, -1); cr(31, 15, 3, 10, 1); cr(24, 15, 4, 14, 0);
    g.fillStyle(0x7ae04a, 0.35); g.fillCircle(24, 6, 8);                        // green vapour
    g.fillStyle(0x9af06a, 0.5); g.fillCircle(21, 4, 4); g.fillCircle(28, 3, 3); g.fillCircle(25, 8, 3);
  }
  function drawSteamNaiad(g) {
    g.fillStyle(0xe8fbff, 0.22); g.fillCircle(17, 20, 17);
    g.fillStyle(0xdff6ff, 0.35); g.fillCircle(6, 30, 6); g.fillCircle(28, 30, 6); g.fillCircle(17, 37, 5);
    g.fillStyle(0x9fd8e6, 0.8); g.fillTriangle(5, 38, 29, 38, 17, 14); g.fillEllipse(17, 36, 26, 8);
    g.fillStyle(0xcff4ff, 0.85); g.fillTriangle(8, 35, 26, 35, 17, 12); g.fillCircle(17, 13, 8);
    g.fillStyle(0xf2fdff, 0.9); g.fillTriangle(9, 7, 14, 5, 12, 0); g.fillTriangle(25, 7, 20, 5, 22, 0);
    g.fillStyle(0xffffff, 0.6); g.fillEllipse(13, 28, 4, 8); g.fillCircle(21, 24, 2);
    g.fillStyle(0xffffff, 0.45); g.fillCircle(8, 12, 4); g.fillCircle(27, 8, 3.5); g.fillCircle(30, 22, 3);
    g.fillStyle(0x2a6c80, 1); g.fillCircle(14, 13, 1.8); g.fillCircle(20, 13, 1.8);
  }
  // v84 Fumarole Naiad: sister of the Spring and Steam Naiads (soft, no outline), in the colours
  // of a toxic lake, with sulphur crystals for horns and lime poison drops.
  function drawFumaroleNaiad(g) {
    g.fillStyle(0xd8e24a, 0.22); g.fillCircle(17, 19, 16);                      // pale halo
    g.fillStyle(0xf0f2c0, 0.45); g.fillCircle(6, 11, 4); g.fillCircle(28, 7, 3.5); g.fillCircle(29, 20, 3);   // steam
    g.fillStyle(0x4f6e1c, 1); g.fillTriangle(5, 38, 29, 38, 17, 14); g.fillEllipse(17, 36, 28, 8);            // dark pool
    g.fillStyle(0xc9a524, 1); g.fillTriangle(8, 35, 26, 35, 17, 12);            // ochre gown
    g.fillStyle(0xbfcc36, 1); g.fillTriangle(11.5, 26, 22.5, 26, 17, 12); g.fillCircle(17, 13, 8);            // yellow-green top
    g.fillStyle(0xf6dc2a, 1); g.fillTriangle(8.5, 9, 14, 5.5, 9.5, 0); g.fillTriangle(25.5, 9, 20, 5.5, 24.5, 0);   // sulphur crystals
    g.fillTriangle(14.5, 6.5, 19.5, 6.5, 17, 1.5);
    g.fillStyle(0xfffbc0, 1); g.fillTriangle(10, 2, 12.5, 6, 11, 7); g.fillTriangle(24, 2, 21.5, 6, 23, 7);
    g.fillStyle(0xfff6a0, 0.7); g.fillEllipse(13, 28, 4, 8);
    [[25, 27, 2.4], [6, 24, 1.9], [21, 23, 1.4]].forEach(([x, y, r]) => {       // poison drops
      g.fillStyle(0xb6ff28, 1); g.fillCircle(x, y, r); g.fillTriangle(x - r, y - r * 0.2, x + r, y - r * 0.2, x, y - r * 2.4);
      g.fillStyle(0xf4ffc8, 1); g.fillCircle(x - r * 0.3, y - r * 0.2, r * 0.35);
    });
    g.fillStyle(0x2e4208, 1); g.fillCircle(14, 13, 1.8); g.fillCircle(20, 13, 1.8);
  }
  function drawHotspring(g) {
    g.fillStyle(0xff6a3a, 0.22); g.fillCircle(24, 25, 23);                    // warm glow
    g.fillStyle(0x6b3a30, 1);    g.fillCircle(24, 26, 20);                    // scorched stone rim
    g.fillStyle(0xff9a7a, 1);    g.fillCircle(24, 25, 19);
    g.fillStyle(0xd8482a, 1);
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { const a = i * Math.PI / 4 + 0.3; g.fillCircle(24 + Math.cos(a) * 17.5, 25 + Math.sin(a) * 17.5, 3); });
    g.fillStyle(0x2a8ad6, 1);    g.fillCircle(24, 25, 15);
    g.fillStyle(0x4aa8ff, 1);    g.fillCircle(24, 25, 13);
    g.fillStyle(0x9fd8ff, 0.6);  g.fillEllipse(21, 20, 16, 7);
    g.lineStyle(1.5, 0xffd2c0, 0.8); g.strokeCircle(24, 25, 9);
    g.lineStyle(1, 0xffffff, 0.6);   g.strokeCircle(24, 25, 5);
    // steam wisps
    g.lineStyle(2, 0xffffff, 0.7);
    [[15, 14], [24, 11], [33, 14]].forEach((s, i) => {
      g.beginPath(); g.arc(s[0] + 2, s[1] + 3, 3, -1.2, 1.6); g.strokePath();
      g.beginPath(); g.arc(s[0] - 1, s[1] - 2 - i % 2, 3, 1.6, 4.2); g.strokePath();
    });
    // healing sparkles (green/white plus)
    [[17, 28, 0x9bffb0], [31, 23, 0xffffff], [27, 31, 0x9bffb0]].forEach(s => {
      g.fillStyle(s[2], 0.95); g.fillRect(s[0] - 3, s[1] - 0.75, 6, 1.5); g.fillRect(s[0] - 0.75, s[1] - 3, 1.5, 6);
    });
  }
  function drawGateway(g) {
    g.fillStyle(0x1f6fb5, 1);   g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x2a8ad6, 1);   g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0x3fa9f5, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
    g.fillStyle(0xc77dff, 0.18); g.fillCircle(24, 24, 23);
    g.fillStyle(0x3a1f6a, 1);   g.fillCircle(24, 24, 18);
    g.fillStyle(0xc77dff, 1);   g.fillCircle(24, 24, 17);
    g.fillStyle(0x4a2690, 1);   g.fillCircle(24, 24, 13);
    g.fillStyle(0x9b5de5, 0.8); g.fillCircle(24, 24, 11);
    g.fillStyle(0xd9b8ff, 0.9); g.fillCircle(24, 24, 7);
    g.fillStyle(0xffffff, 1);   g.fillCircle(24, 24, 3.5);
    g.lineStyle(1.5, 0xf0dcff, 0.9); g.strokeCircle(24, 24, 15);
    g.lineStyle(1.5, 0xffffff, 0.8);
    g.beginPath(); g.arc(24, 24, 9, 0.5, 2.6); g.strokePath();
    g.beginPath(); g.arc(24, 24, 9, 3.6, 5.7); g.strokePath();
    for (let k = 0; k < 8; k++) {                                              // rune studs on the ring
      const a = k * Math.PI / 4 + 0.39;
      g.fillStyle(0xffffff, 1); g.fillCircle(24 + Math.cos(a) * 17, 24 + Math.sin(a) * 17, 1.3);
    }
    g.fillStyle(0xffffff, 1); g.fillRect(40, 8, 2, 2); g.fillRect(6, 38, 2, 2); g.fillRect(8, 10, 1.5, 1.5);
  }

  // --- v25 Illusion: mirror pool tile, ghost shade, icon ---
  function drawIllusionTile(g) {
    g.fillStyle(0x5b4a8a, 1);   g.fillCircle(24, 24, 23);
    g.fillStyle(0xcdb8ff, 1);   g.fillCircle(24, 24, 21);
    g.fillStyle(0x8f6fe0, 1);   g.fillCircle(24, 24, 18);
    g.fillStyle(0x3b2a78, 1);   g.fillEllipse(24, 24, 28, 34);
    g.fillStyle(0xb9a0ff, 0.9); g.fillEllipse(24, 24, 24, 30);
    g.fillStyle(0xe9deff, 0.85); g.fillEllipse(24, 24, 16, 22);
    g.lineStyle(1, 0xffffff, 0.7); g.strokeEllipse(24, 24, 26, 32);
    // faint shade silhouettes inside the mirror
    g.fillStyle(0x4a3590, 0.45);
    g.fillCircle(17, 20, 4); g.fillRect(13, 20, 8, 8); g.fillTriangle(13, 27, 17, 27, 14, 32); g.fillTriangle(17, 27, 21, 27, 19, 32);
    g.fillStyle(0x4a3590, 0.3);
    g.fillCircle(31, 25, 4); g.fillRect(27, 25, 8, 8); g.fillTriangle(27, 32, 31, 32, 28, 37); g.fillTriangle(31, 32, 35, 32, 33, 37);
    // shimmer streaks and sparkles
    g.lineStyle(1.5, 0xffffff, 0.75);
    g.beginPath(); g.moveTo(14, 12); g.lineTo(22, 8); g.strokePath();
    g.beginPath(); g.moveTo(30, 40); g.lineTo(36, 34); g.strokePath();
    g.fillStyle(0xffffff, 1); g.fillRect(38, 10, 2, 2); g.fillRect(8, 36, 2, 2); g.fillRect(24, 14, 1.5, 1.5);
  }
  function drawIllusionMinion(g) {
    g.fillStyle(0xe6d4ff, 0.15); g.fillCircle(17, 15, 16);
    g.fillStyle(0xcdb2f2, 0.6); g.fillCircle(17, 12, 10); g.fillRect(7, 12, 20, 15);
    g.fillTriangle(7, 26, 14, 26, 8, 35); g.fillTriangle(13, 26, 22, 26, 17, 35); g.fillTriangle(21, 26, 27, 26, 26, 35);
    g.fillStyle(0xeadbff, 0.65); g.fillCircle(17, 13, 7);
    g.fillStyle(0x7a5cb0, 0.8); g.fillEllipse(17, 14, 11, 9);
    g.fillStyle(0xffffff, 0.95); g.fillCircle(14, 14, 1.8); g.fillCircle(20, 14, 1.8);
    // dashed flickering outline
    g.lineStyle(1.5, 0xffffff, 0.85);
    for (let a = 0; a < 6.28; a += 0.9) { g.beginPath(); g.arc(17, 12, 10.5, a, a + 0.5); g.strokePath(); }
    g.lineBetween(6.5, 14, 6.5, 18); g.lineBetween(6.5, 22, 6.5, 26); g.lineBetween(27.5, 14, 27.5, 18); g.lineBetween(27.5, 22, 27.5, 26);
    g.lineBetween(7, 30, 8.5, 34); g.lineBetween(15, 31, 17, 34); g.lineBetween(25, 30, 26, 34);
  }
  function drawIllusionIcon(g, col) {
    g.fillStyle(0xe9deff, 1); g.fillEllipse(20, 19, 15, 21);
    g.fillStyle(0x6b4fc0, 1); g.fillEllipse(20, 19, 12, 18);
    g.fillStyle(0xcdb8ff, 0.9); g.fillCircle(20, 16, 3.5); g.fillRect(16.5, 16, 7, 6);
    g.fillTriangle(16.5, 21, 20, 21, 17, 25); g.fillTriangle(20, 21, 23.5, 21, 22.5, 25);
    g.lineStyle(1.5, 0xffffff, 0.9); g.beginPath(); g.moveTo(12, 13); g.lineTo(16, 8); g.strokePath();
    g.fillStyle(0xffffff, 1); g.fillRect(28, 26, 2, 2); g.fillRect(10, 27, 1.5, 1.5);
  }

  // --- v22 Mist tile and bleed icon ------------------------------------------
  function drawMist(g) {
    g.fillStyle(0xc8d8e6, 0.14); g.fillCircle(24, 24, 24);
    const puffs = [[14, 30, 11, 0.5], [32, 29, 12, 0.5], [24, 20, 13, 0.55], [10, 17, 8, 0.4], [38, 16, 8, 0.4], [24, 36, 10, 0.4]];
    puffs.forEach(p => { g.fillStyle(0xaabccc, p[3] * 0.7); g.fillCircle(p[0], p[1] + 2, p[2]); });
    puffs.forEach(p => { g.fillStyle(0xe6eef6, p[3]); g.fillCircle(p[0], p[1], p[2] - 1); });
    g.fillStyle(0xffffff, 0.4); g.fillCircle(20, 16, 7); g.fillCircle(31, 24, 5);
    g.lineStyle(1.5, 0xffffff, 0.55);
    g.beginPath(); g.arc(18, 28, 6, 3.4, 5.9); g.strokePath();
    g.beginPath(); g.arc(32, 18, 5, 0.3, 2.8); g.strokePath();
  }
  function drawClay(g) {
    g.fillStyle(0x5a2c1a, 1);    g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x9a4e2e, 1);    g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0xc4693f, 1);    g.fillRoundedRect(5, 6, 38, 34, 11);
    g.fillStyle(0xe6a074, 0.55); g.fillRoundedRect(9, 8, 28, 9, 5);
    g.fillStyle(0x7a3f26, 0.8);                                                // sticky puddles
    g.fillCircle(15, 30, 5); g.fillCircle(31, 31, 6); g.fillCircle(24, 22, 4);
    g.fillStyle(0xb85c36, 1);    g.fillCircle(14, 29, 3); g.fillCircle(30, 30, 4);
    g.fillStyle(0xf0b088, 0.8);  g.fillCircle(12.5, 27.5, 1.2); g.fillCircle(28.5, 28.5, 1.5);
    const shard = (x, y, w, h, l) => {                                         // sharp shards
      g.fillStyle(0x4a2214, 1);  g.fillTriangle(x - w, y, x + w, y, x + l, y - h);
      g.fillStyle(0xd98a5c, 1);  g.fillTriangle(x - w + 1, y, x, y, x + l, y - h + 1);
    };
    shard(12, 20, 4, 13, -2); shard(35, 22, 4, 15, 2); shard(24, 38, 4, 11, 1); shard(21, 18, 3, 9, -1);
  }
  function drawGgravel(g) {
        g.fillStyle(0x33353b, 1); g.fillRoundedRect(1, 2, 46, 44, 8);
        g.fillStyle(0x6d717c, 1); g.fillRoundedRect(3, 4, 42, 40, 6);
        g.fillStyle(0x8f939e, 1); g.fillRoundedRect(5, 6, 38, 34, 5);
        const st = [[11, 12, 6], [24, 11, 6.5], [36, 13, 5.5], [14, 25, 7], [29, 24, 6], [39, 28, 5], [10, 37, 5], [22, 36, 6.5], [34, 37, 5.5]];
        st.forEach((s, i) => {
          g.fillStyle(0x2f3138, 1); g.fillCircle(s[0], s[1] + 0.8, s[2]);
          g.fillStyle(i % 2 ? 0xa7abb6 : 0x9296a1, 1); g.fillCircle(s[0], s[1], s[2] - 1);
          g.fillStyle(0xdde0e8, 0.7); g.fillCircle(s[0] - s[2] * 0.3, s[1] - s[2] * 0.3, s[2] * 0.28);
        });
  }
  function drawGglass(g) {
        g.fillStyle(0x9ae6f6, 0.16); g.fillRoundedRect(4, 6, 40, 36, 14);       // faint pane on the ground
        const sh = (x, y, w, h, l) => {
          g.fillStyle(0x2e6f86, 1); g.fillTriangle(x - w, y, x + w, y, x + l, y - h);
          g.fillStyle(0xbdeefa, 1); g.fillTriangle(x - w + 1, y, x, y, x + l, y - h + 1.5);
        };
        sh(10, 20, 4, 13, -1); sh(22, 14, 3, 9, 1); sh(36, 22, 4, 15, 2); sh(16, 38, 4, 11, -2); sh(30, 40, 3, 9, 1); sh(25, 30, 3, 8, -1);
        g.fillStyle(0xffffff, 1);
        [[9, 10], [34, 7], [41, 31], [14, 30], [26, 22], [21, 43]].forEach(p => {
          g.fillRect(p[0] - 0.7, p[1] - 3, 1.4, 6); g.fillRect(p[0] - 3, p[1] - 0.7, 6, 1.4);   // glints
        });
  }
  function drawBleed(g) {
    g.fillStyle(0x3a0508, 1); g.fillCircle(8, 10, 5.5); g.fillTriangle(2.9, 8.5, 13.1, 8.5, 8, 0.5);
    g.fillStyle(0xc4121e, 1); g.fillCircle(8, 10, 4.3); g.fillTriangle(3.8, 8.5, 12.2, 8.5, 8, 2);
    g.fillStyle(0xff8a8a, 0.9); g.fillCircle(6.3, 9, 1.3);
  }

  // --- v26 Vertigo / Shimmerpool / Mirage tower / confused icon ---
  function spiral(g, cx, cy, r0, r1, turns, w, col, a, rot) {
    g.lineStyle(w, col, a);
    g.beginPath();
    const n = Math.max(12, Math.round(turns * 18));
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = (rot || 0) + t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t;
      const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
  }
  function drawVertigoTile(g) {
    g.fillStyle(0x5a5a96, 1);    g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x9aa6e0, 1);    g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0xc4d4fa, 1);    g.fillRoundedRect(5, 6, 38, 34, 11);
    g.fillStyle(0xe6ecff, 0.5);  g.fillRoundedRect(9, 8, 28, 9, 5);
    spiral(g, 24, 24, 1.5, 17, 2.6, 3, 0x7a78c8, 0.9, 0.3);
    spiral(g, 24, 24, 2, 16, 2.6, 1.5, 0xffffff, 0.9, 0.55);
    g.fillStyle(0x6a68b8, 1);    g.fillCircle(24, 24, 2.4);
    g.fillStyle(0xffffff, 0.9);  g.fillRect(9, 36, 2, 2); g.fillRect(37, 10, 2, 2);
  }
  function drawShimmerpoolTile(g) {
    g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 42, 40, 8);
    g.fillStyle(0x5d6a7a, 1);    g.fillRoundedRect(5, 20, 38, 22, 8);          // stone basin (solid block)
    g.fillStyle(0x8e9db0, 1);    g.fillRoundedRect(6, 12, 36, 24, 10);
    g.fillStyle(0xb9c8da, 1);    g.fillRoundedRect(8, 11, 32, 8, 4);
    g.fillStyle(0x2f9ad8, 1);    g.fillRoundedRect(10, 14, 28, 18, 8);          // water surface
    g.fillStyle(0x62c8f2, 1);    g.fillRoundedRect(11, 15, 26, 14, 7);
    g.fillStyle(0xbdf0ff, 0.7);  g.fillEllipse(20, 20, 14, 5);
    g.lineStyle(1.2, 0xffffff, 0.8); g.strokeEllipse(25, 24, 14, 6); g.strokeEllipse(25, 24, 6, 2.6);
    g.fillStyle(0xffffff, 1);                                                     // glitter
    [[16, 18], [31, 20], [22, 27], [34, 27]].forEach(p => {
      g.fillRect(p[0] - 0.7, p[1] - 2.5, 1.4, 5); g.fillRect(p[0] - 2.5, p[1] - 0.7, 5, 1.4);
    });
    g.lineStyle(1.5, 0xfff0c8, 0.55);                                             // heat haze wobble
    for (let k = 0; k < 3; k++) {
      const x = 15 + k * 9;
      g.beginPath(); g.moveTo(x, 12);
      g.lineTo(x + 2.5, 8); g.lineTo(x - 2, 4); g.lineTo(x + 2, 0.5); g.strokePath();
    }
    g.fillStyle(0xfff0c8, 0.18); g.fillEllipse(24, 7, 34, 12);
  }
  function drawConfused(g) {
    spiral(g, 8, 9, 0.8, 5.5, 1.8, 1.6, 0xffffff, 1, 0);
    g.fillStyle(0xffe34a, 1);
    [[3, 3], [13, 4], [12, 13]].forEach(p => { g.fillRect(p[0] - 0.5, p[1] - 1.8, 1, 3.6); g.fillRect(p[0] - 1.8, p[1] - 0.5, 3.6, 1); });
  }
  function drawMirageTower(g, col) {
    g.fillStyle(0x000000, 0.12); g.fillEllipse(24, 42, 40, 10);
    g.fillStyle(0x8a90a3, 0.35); g.fillRoundedRect(6, 26, 36, 18, 6);            // ghostly half-built base
    g.fillStyle(0xd6c8a0, 0.45); g.fillRoundedRect(7, 22, 34, 6, 3);
    g.lineStyle(1.5, 0xffffff, 0.6); g.strokeRoundedRect(6, 26, 36, 18, 6);
    g.fillStyle(0xcdbc90, 0.4);  g.fillRoundedRect(14, 13, 20, 13, 2);           // unfinished walls
    g.fillStyle(0xcdbc90, 0.4);  g.fillRect(14, 8, 5, 5); g.fillRect(29, 10, 5, 3);
    g.lineStyle(1, 0xffffff, 0.55);
    g.strokeRoundedRect(14, 13, 20, 13, 2); g.strokeRect(14, 8, 5, 5);
    g.lineBetween(14, 3, 14, 8); g.lineBetween(19, 1, 19, 8);                   // dashed scaffolding
    for (let y = 17; y < 26; y += 3) g.lineBetween(15, y, 33, y);
    g.fillStyle(0xffffff, 0.35);                                                // shimmer streaks
    g.fillRect(8, 31, 12, 1.5); g.fillRect(26, 36, 12, 1.5); g.fillRect(16, 19, 10, 1.5);
    g.fillStyle(0xfff0c8, 0.6); g.fillRect(36, 5, 2, 2); g.fillRect(9, 12, 1.5, 1.5);
  }
  function drawVertigoTower(g, col) {
    plinth(g, 0xb4aef0);
    g.fillStyle(0x8f95c0, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
    g.fillStyle(0xc4cbf0, 1); g.fillRect(16, 12, 6, 16);
    g.fillStyle(0x7a74c0, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
    g.fillStyle(0xb8d8ff, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
    g.fillStyle(0xb8d8ff, 1); g.fillRect(10, 13, 28, 2);
    g.fillStyle(0xe6e0ff, 0.5); g.fillCircle(24, 3, 5);
    g.fillStyle(0xffffff, 1); g.fillCircle(24, 3, 2.4);
    g.fillStyle(0x4a4890, 1); g.fillCircle(24, 21, 6.5);                         // spiral orb
    g.fillStyle(0xcfe0ff, 1); g.fillCircle(24, 21, 5);
    spiral(g, 24, 21, 0.8, 4.4, 1.6, 1.3, 0x5a58b0, 1, 0);
  }
  function drawVertigoProj(g) {
    g.fillStyle(0xc4d4fa, 0.35); g.fillCircle(7, 7, 7);
    g.fillStyle(0xe6ecff, 1);    g.fillCircle(7, 7, 5);
    spiral(g, 7, 7, 0.6, 4.2, 1.6, 1.3, 0x6a68b8, 1, 0.5);
  }
  function drawVertigoIcon(g) {
    spiral(g, 20, 20, 1.5, 11, 2.2, 3.5, 0x4a4890, 1, 0.2);
    spiral(g, 20, 20, 1.5, 11, 2.2, 2, 0xffffff, 1, 0.2);
  }

  function drawMossTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 16, 20, 13, 3);
    g.fillStyle(0x8a90a3, 1); g.fillRect(16, 16, 6, 13);
    g.fillStyle(0x2f6a2c, 1); g.fillRoundedRect(11, 22, 8, 7, 3); g.fillRoundedRect(30, 24, 8, 6, 3);   // moss on the walls
    g.fillStyle(0x5aa04a, 1); g.fillCircle(14, 23, 2.5); g.fillCircle(34, 25, 2.5);
    g.fillStyle(0x2f6a2c, 1); g.fillEllipse(24, 11, 36, 16);                  // moss cushion
    g.fillStyle(0x4f9a44, 1); g.fillEllipse(24, 9.5, 32, 13);
    g.fillStyle(0x86c868, 1); g.fillCircle(15, 9, 4); g.fillCircle(24, 6, 5); g.fillCircle(33, 9, 4); g.fillCircle(20, 11, 3.5); g.fillCircle(29, 11, 3.5);
    g.fillStyle(0xb8e890, 1); g.fillCircle(23, 4.5, 2); g.fillCircle(14, 7.5, 1.4); g.fillCircle(33, 7.5, 1.4);
    g.fillStyle(0xd8ffb0, 0.35); g.fillCircle(24, 2, 6);                      // spore glow
    g.fillStyle(0xeaffc8, 0.9); g.fillCircle(24, 1.5, 1.6); g.fillCircle(11, 3, 1.2); g.fillCircle(38, 4, 1.2); g.fillCircle(31, 0.8, 1);
    g.fillStyle(0x7ad4ff, 1); g.fillTriangle(18, 18, 16, 22, 20, 22); g.fillCircle(18, 22.5, 2);    // water drips
    g.fillTriangle(31, 19, 29.5, 22.5, 32.5, 22.5); g.fillCircle(31, 23, 1.7);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(17.4, 22, 0.7);
  }
  function drawMossProj(g) {
    g.fillStyle(0xd8ffb0, 0.3); g.fillCircle(8, 8, 8);
    g.fillStyle(0x6aa85a, 1);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.fillCircle(8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 1.5); }   // fuzz
    g.fillStyle(0xb4e49a, 1); g.fillCircle(8, 8, 4.8);
    g.fillStyle(0xeaffd0, 1); g.fillCircle(6.6, 6.6, 1.6);
  }

  // --- v47 Gas art -------------------------------------------------------------
  function drawGasTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x4a4f3a, 1); g.fillRoundedRect(13, 21, 22, 8, 3);              // iron base collar
    g.fillStyle(0x6a7050, 1); g.fillRect(15, 21, 5, 8);
    g.fillStyle(0x2c3a24, 1); g.fillCircle(24, 17, 12);                         // flask rim
    g.fillStyle(0xc8d8a8, 0.9); g.fillCircle(24, 17, 10.5);                     // glass
    g.fillStyle(0x7a9a2a, 1); g.fillCircle(24, 18, 9);                          // murky gas inside
    g.fillStyle(0xa8c86a, 1); g.fillCircle(21, 16, 6); g.fillCircle(27, 19, 4.5);
    g.fillStyle(0xd8e898, 0.9); g.fillCircle(20, 14, 2.4);
    g.lineStyle(1, 0xeaf6c8, 0.8); g.strokeCircle(26, 15, 1.6); g.strokeCircle(22, 21, 1.2);   // bubbles
    g.fillStyle(0xffffff, 0.7); g.fillRect(16, 11, 2, 5);                       // glass glint
    g.fillStyle(0x4a4f3a, 1); g.fillRoundedRect(20, 3, 8, 6, 2);                // neck and valve
    g.fillStyle(0xb8a040, 1); g.fillCircle(24, 2.5, 3); g.fillRect(23.2, 2.5, 1.6, 4);
    g.fillStyle(0x8a9a3a, 0.5); g.fillCircle(9, 12, 5); g.fillCircle(6, 19, 3.6); g.fillCircle(40, 10, 5.5); g.fillCircle(43, 18, 3.4);   // venting puffs
    g.fillStyle(0xc4d878, 0.45); g.fillCircle(11, 8, 3.2); g.fillCircle(38, 5, 3); g.fillCircle(13, 15, 2.4);
    g.fillStyle(0x4a4f3a, 1); g.fillRect(9, 22, 5, 2); g.fillRect(34, 22, 5, 2);   // side vents
  }
  function drawGasTile(g) {
    g.fillStyle(0x3e3a2a, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x6a6448, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x857e5a, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    g.lineStyle(1.5, 0x2c2a1c, 1);                                              // cracks
    g.beginPath(); g.moveTo(24, 24); g.lineTo(13, 15); g.lineTo(8, 16); g.strokePath();
    g.beginPath(); g.moveTo(24, 24); g.lineTo(36, 12); g.lineTo(40, 14); g.strokePath();
    g.beginPath(); g.moveTo(24, 24); g.lineTo(37, 35); g.lineTo(42, 34); g.strokePath();
    g.beginPath(); g.moveTo(24, 24); g.lineTo(12, 36); g.lineTo(9, 40); g.strokePath();
    g.fillStyle(0x4a4630, 1); g.fillCircle(24, 25, 10);                         // vent mound
    g.fillStyle(0xa8a070, 1); g.fillCircle(24, 24, 9);
    g.fillStyle(0x16180e, 1); g.fillCircle(24, 25, 6.5);                        // hole
    g.fillStyle(0x7a9a2a, 0.9); g.fillCircle(24, 26, 4);
    g.fillStyle(0xa8c86a, 0.55); g.fillCircle(17, 14, 5); g.fillCircle(31, 11, 4.5); g.fillCircle(24, 12, 6); g.fillCircle(35, 20, 3.5);   // fumes
    g.fillStyle(0xd0e48c, 0.5); g.fillCircle(22, 10, 3); g.fillCircle(29, 15, 2.5); g.fillCircle(14, 20, 2.5);
  }
  function drawGasIcon(g) {
    g.fillStyle(0xeaf6c8, 0.95); g.fillCircle(14, 22, 6); g.fillCircle(21, 17, 7.5); g.fillCircle(28, 22, 6); g.fillRoundedRect(10, 21, 23, 7, 3);
    g.fillStyle(0x7a9a2a, 0.9); g.fillCircle(17, 24, 3); g.fillCircle(24, 21, 3.5); g.fillCircle(29, 25, 2);
    g.lineStyle(1.5, 0x4a5a14, 0.9); g.beginPath(); g.arc(20, 19, 2.6, 0.4, 4.4); g.strokePath();
    g.fillStyle(0x4a5a14, 0.9); g.fillCircle(15, 11, 1.4); g.fillCircle(25, 9, 1.2); g.fillCircle(30, 12, 1);
    g.fillStyle(0x4a5a14, 1); g.fillRoundedRect(10, 30, 23, 3, 1.5);
  }

  // --- v49 Shimmerpool tier 4 art ----------------------------------------------
  function wisp(g, x, y, r, a, c1, c2) {
    g.fillStyle(c1, 0.22 * a); g.fillCircle(x, y, r * 2.2);
    g.fillStyle(c1, 0.55 * a); g.fillCircle(x, y, r * 1.4);
    g.fillStyle(c2, a); g.fillCircle(x, y, r);
    g.fillStyle(0xffffff, a); g.fillCircle(x - r * 0.25, y - r * 0.25, r * 0.45);
  }
  function drawWillowispTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x2a4a4a, 1); g.fillRoundedRect(15, 20, 18, 8, 3);               // dark lantern base
    g.fillStyle(0x4a7a74, 1); g.fillRect(17, 20, 4, 8);
    g.fillStyle(0x7ae8d0, 0.5); g.fillTriangle(15, 20, 33, 20, 24, 6);           // pale glow cone
    wisp(g, 24, 13, 4.2, 1, 0x40e0c0, 0xbffff0);
    g.fillStyle(0x40e0c0, 0.9); g.fillTriangle(21, 11, 27, 11, 24, 1);            // flame tip
    g.fillStyle(0xffb040, 0.9); g.fillTriangle(22.5, 10, 25.5, 10, 24, 4);
    wisp(g, 9, 14, 2.4, 0.9, 0x40e0c0, 0x9af0e0);
    wisp(g, 39, 10, 2.6, 0.9, 0xffa040, 0xffe0a0);
    wisp(g, 41, 24, 1.8, 0.8, 0x40e0c0, 0xbffff0);
    wisp(g, 7, 26, 1.6, 0.8, 0xffa040, 0xffe0a0);
  }
  function drawHypnosisTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x2a1a44, 1); g.fillRoundedRect(12, 21, 24, 8, 3);               // dark pedestal
    g.fillStyle(0x4a2e7a, 1); g.fillRect(14, 21, 5, 8);
    g.fillStyle(0x1c1030, 1); g.fillEllipse(24, 14, 30, 20);                     // eye socket
    g.fillStyle(0xe8d8ff, 1); g.fillEllipse(24, 14, 26, 16);                     // eye white
    g.fillStyle(0x9a50e0, 1); g.fillCircle(24, 14, 7.5);
    spiral(g, 24, 14, 0.8, 6.5, 1.8, 1.3, 0x2a1050, 1, 0);
    g.fillStyle(0x10061e, 1); g.fillCircle(24, 14, 1.4);
    g.fillStyle(0xffffff, 0.85); g.fillCircle(20.5, 10.5, 1.4);
    g.lineStyle(1.5, 0xc89aff, 0.9); g.strokeEllipse(24, 14, 26, 16);
    g.fillStyle(0xc89aff, 0.9); g.fillTriangle(24, 0, 22.5, 3.5, 25.5, 3.5);     // lash rays
    g.fillTriangle(8, 6, 11, 7, 10, 9.5); g.fillTriangle(40, 6, 37, 7, 38, 9.5);
  }
  // v71: a Mage Tower overgrown by a big flytrap, its toothed trap gaping upward.
  function drawCarnivorousTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 20, 20, 9, 3);               // stone tower
    g.fillStyle(0x8a90a3, 1); g.fillRect(16, 20, 6, 9);
    g.lineStyle(4, 0x1f5a1c, 1); g.lineBetween(24, 29, 24, 21);                  // stalk
    const lobes = [-1, 1].map(d => [[0, 23], [8, 22], [16, 18], [21, 11], [20, 2], [13, 4], [6, 9], [1, 16]]
      .map(p => ({ x: 24 + d * p[0], y: p[1] })));
    g.fillStyle(0x4a0e1c, 1); g.fillPoints([[4, 4], [11, 6], [18, 8], [24, 9], [30, 8], [37, 6], [44, 4], [36, 17], [24, 23], [12, 17]]
      .map(p => ({ x: p[0], y: p[1] })), true);                                   // gaping throat
    lobes.forEach((lobe, i) => {
      const d = i ? 1 : -1, at = (x, y) => ({ x: 24 + d * x, y });
      g.fillStyle(0x7cc434, 1); g.fillPoints(lobe, true);
      g.lineStyle(1.6, 0x14300c, 1); g.strokePoints(lobe, true, true);
      g.fillStyle(0xd8243c, 1); g.fillPoints([at(1, 20), at(8, 19), at(15, 15), at(18, 9), at(17, 5), at(12, 7), at(6, 12), at(2, 17)], true);   // mouth
      g.fillStyle(0xff6a90, 1); g.fillPoints([at(3, 19), at(9, 17), at(14, 12), at(14, 9), at(8, 13)], true);
      g.fillStyle(0xfffbe0, 1);                                                  // teeth along the rim, into the gap
      [[[18.5, 3], [14, 4.5], [13.5, -0.5]], [[13, 5], [8.5, 8], [7, 3]], [[7.5, 9], [4, 12.5], [1, 8]], [[3.5, 13.5], [1.5, 17], [-1.5, 13]]]
        .forEach(t => { const p = t.map(q => at(q[0], q[1])); g.fillTriangle(p[0].x, p[0].y, p[1].x, p[1].y, p[2].x, p[2].y); });
    });
    // vines wound around the stone, with leaves and a small second mouth
    [[[9, 31], [15, 25], [24, 27], [33, 23], [37, 19]], [[39, 32], [31, 29], [21, 22], [13, 23], [10, 19]]].forEach(v => {
      [[3.2, 0x14300c], [1.8, 0x4f9a2c]].forEach(st => {
        g.lineStyle(st[0], st[1], 1); g.beginPath(); g.moveTo(v[0][0], v[0][1]);
        v.slice(1).forEach(p => g.lineTo(p[0], p[1]));
        g.strokePath();
      });
    });
    g.fillStyle(0x7cc434, 1);
    g.fillTriangle(15, 25, 10, 24, 14, 29); g.fillTriangle(33, 23, 38, 26, 33, 28); g.fillTriangle(13, 23, 15, 18, 18, 22);
    g.fillStyle(0xb03060, 1); g.fillCircle(39, 23, 2.6); g.fillCircle(9, 27, 2.2);      // buds
    g.fillStyle(0xfffbe0, 1); g.fillTriangle(37, 22, 39, 22, 38, 24.5); g.fillTriangle(39.5, 22, 41.5, 22, 40.5, 24.5);
  }
  function drawShimmerpoolTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x1f5f8a, 1); g.fillEllipse(24, 22, 34, 14);                     // pool basin
    g.fillStyle(0x62c8f2, 1); g.fillEllipse(24, 21, 30, 11);
    g.fillStyle(0xbfeaff, 1); g.fillEllipse(24, 20, 20, 6);
    g.lineStyle(1.2, 0xffffff, 0.8); g.strokeEllipse(24, 21, 22, 7); g.strokeEllipse(24, 21, 10, 3);
    g.fillStyle(0xffffff, 0.9); g.fillTriangle(24, 2, 21, 13, 27, 13); g.fillCircle(24, 14, 4.5);   // rising drop
    g.fillStyle(0x62c8f2, 1); g.fillCircle(24, 14.5, 3.4); g.fillTriangle(22, 13, 26, 13, 24, 6);
    g.fillStyle(0xfff0c8, 0.9);
    [[8, 10], [40, 8], [6, 24], [42, 22]].forEach(p => { g.fillRect(p[0] - 0.7, p[1] - 3, 1.4, 6); g.fillRect(p[0] - 3, p[1] - 0.7, 6, 1.4); });
    g.fillStyle(0xffffff, 0.6); g.fillRect(12, 33, 10, 1.5); g.fillRect(28, 37, 9, 1.5);
  }
  function drawMirrorTile(g) {
    // Mage Tower look-alike (fallback), one cell, faint glass glint
    g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 42, 40, 10);
    g.fillStyle(0x4a4e5c, 1); g.fillRoundedRect(6, 22, 36, 22, 6);
    g.fillStyle(0x6d7284, 1); g.fillRoundedRect(7, 18, 34, 18, 6);
    g.fillStyle(0x8a90a3, 1); g.fillRoundedRect(10, 18, 28, 6, 3);
    g.fillStyle(0x9aa1b6, 1); g.fillRect(8, 32, 32, 4);
    g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 10, 20, 16, 3);
    g.fillStyle(0x8a90a3, 1); g.fillRect(16, 10, 6, 16);
    g.fillStyle(0x3a3e4e, 1); g.fillTriangle(10, 12, 38, 12, 24, 0);
    g.fillStyle(0x5a6076, 1); g.fillTriangle(10, 12, 24, 12, 24, 0);
    g.fillStyle(0xa8c8e8, 1); g.fillCircle(24, 19, 4.5);
    g.fillStyle(0xe8f6ff, 1); g.fillCircle(23, 18, 1.8);
    g.fillStyle(0xd8f0ff, 0.5); g.fillTriangle(4, 4, 12, 4, 4, 14);              // glass glint
    g.fillStyle(0xd8f0ff, 0.8); g.fillRect(37, 6, 1.4, 6); g.fillRect(34.8, 8.2, 5.8, 1.4);
    g.lineStyle(1, 0xd8f0ff, 0.35); g.strokeRoundedRect(5, 16, 38, 28, 6);
  }
  function drawFataMorganaTile(g) {
    // small Cistern look-alike, shimmering outline
    g.fillStyle(0x000000, 0.22); g.fillEllipse(24, 43, 40, 7);
    g.fillStyle(0x4a4f5e, 1); g.fillRoundedRect(5, 17, 38, 27, 5);
    g.fillStyle(0x6c7287, 1); g.fillRoundedRect(5, 17, 38, 24, 5);
    g.fillStyle(0x4a4f5e, 1); g.fillRect(6, 26, 36, 1); g.fillRect(6, 34, 36, 1); g.fillRect(16, 19, 1, 7); g.fillRect(31, 19, 1, 7); g.fillRect(24, 27, 1, 7);
    g.fillStyle(0x2a2e3a, 1); g.fillRoundedRect(5, 6, 38, 16, 7);
    g.fillStyle(0x9aa1b8, 1); g.fillRoundedRect(5, 5, 38, 15, 7);
    g.fillStyle(0x14463f, 1); g.fillRoundedRect(9, 8, 30, 9, 4);
    g.fillStyle(0x5fe0c8, 1); g.fillRoundedRect(10, 9, 28, 6, 3);
    g.fillStyle(0xbffff2, 1); g.fillRect(14, 10, 8, 1.5);
    g.fillStyle(0x5fe0c8, 1); g.fillTriangle(24, 2, 28, 9, 20, 9);               // crystal
    g.fillStyle(0xbffff2, 1); g.fillTriangle(24, 2, 24, 9, 20, 9);
    g.fillStyle(0x30343f, 1); g.fillRect(5, 22, 38, 2); g.fillRect(5, 38, 38, 2);
    g.fillStyle(0x2a9c88, 1); g.fillRoundedRect(19, 28, 10, 8, 3);
    g.fillStyle(0xffffff, 0.12); g.fillRoundedRect(5, 5, 38, 39, 6);             // haze
    g.lineStyle(1.5, 0xfff0c8, 0.6);                                             // heat shimmer outline
    g.beginPath(); g.moveTo(3, 44); g.lineTo(5, 38); g.lineTo(3, 32); g.lineTo(5, 26); g.lineTo(3, 20); g.lineTo(5, 14); g.lineTo(3, 8); g.strokePath();
    g.beginPath(); g.moveTo(45, 44); g.lineTo(43, 38); g.lineTo(45, 32); g.lineTo(43, 26); g.lineTo(45, 20); g.lineTo(43, 14); g.lineTo(45, 8); g.strokePath();
    g.lineStyle(1.5, 0xd8c8ff, 0.5);
    g.beginPath(); g.moveTo(8, 3); g.lineTo(14, 1); g.lineTo(20, 3); g.lineTo(28, 1); g.lineTo(34, 3); g.lineTo(40, 1); g.strokePath();
  }
  function drawWillowispTile(g) {
    g.fillStyle(0x1a2a2c, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x24403f, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x305a56, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    g.fillStyle(0x1a2a2c, 0.8);
    [[12, 34, 3], [34, 32, 2.5], [24, 38, 2], [38, 14, 2]].forEach(p => g.fillCircle(p[0], p[1], p[2]));
    wisp(g, 15, 16, 3, 1, 0x40e0c0, 0xbffff0);
    wisp(g, 31, 12, 2.4, 0.95, 0xffa040, 0xffe0a0);
    wisp(g, 27, 27, 3.4, 1, 0x40e0c0, 0xbffff0);
    wisp(g, 10, 29, 1.8, 0.85, 0xffa040, 0xffe0a0);
    wisp(g, 38, 31, 1.8, 0.85, 0x40e0c0, 0x9af0e0);
  }
  function drawHypnosisTile(g) {
    g.fillStyle(0x1c1230, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x2e1e50, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x3e2a6a, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    g.lineStyle(1.5, 0x9a70e0, 0.6); g.strokeCircle(24, 24, 17);
    g.fillStyle(0xc89aff, 0.18); g.fillCircle(24, 24, 15);
    spiral(g, 24, 24, 1.5, 14, 2.4, 3, 0xe0c8ff, 0.95, 0.4);
    spiral(g, 24, 24, 1.5, 14, 2.4, 1.2, 0xffffff, 0.8, 0.4);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(24, 24, 1.6);
    g.fillStyle(0xe0c8ff, 0.8); g.fillRect(8, 9, 1.5, 1.5); g.fillRect(38, 12, 1.5, 1.5); g.fillRect(36, 37, 1.5, 1.5); g.fillRect(10, 36, 1.5, 1.5);
  }
  function drawFireGhost(g) {
    g.fillStyle(0xff6a1a, 0.2); g.fillCircle(17, 19, 17);
    g.fillStyle(0xc83a10, 0.9); g.fillTriangle(3, 40, 31, 40, 17, 10); g.fillEllipse(17, 31, 28, 14);   // ragged tail
    g.fillStyle(0xc83a10, 0.9); g.fillTriangle(3, 40, 8, 33, 11, 40); g.fillTriangle(12, 40, 17, 33, 21, 40); g.fillTriangle(22, 40, 26, 33, 31, 40);
    g.fillStyle(0xff7a1a, 1); g.fillTriangle(6, 36, 28, 36, 17, 8); g.fillCircle(17, 15, 9.5);
    g.fillStyle(0xff7a1a, 1); g.fillTriangle(9, 9, 13, 8, 10, 0); g.fillTriangle(25, 9, 21, 8, 24, 0);   // flame wisps
    g.fillStyle(0xffc040, 1); g.fillTriangle(10, 34, 24, 34, 17, 14); g.fillCircle(17, 16, 7);
    g.fillStyle(0xfff0a0, 0.9); g.fillEllipse(17, 26, 7, 12);
    g.fillStyle(0x3a0c04, 1); g.fillCircle(13.5, 15, 2.2); g.fillCircle(20.5, 15, 2.2);                 // eyes
    g.fillStyle(0x3a0c04, 1); g.fillEllipse(17, 21, 3.5, 4.5);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(14, 14.4, 0.8); g.fillCircle(21, 14.4, 0.8);
    g.fillStyle(0xffe080, 0.9); g.fillCircle(4, 20, 2); g.fillCircle(31, 14, 1.8); g.fillCircle(30, 27, 1.5);   // sparks
  }
  function drawFxFireGhost(g) {
    g.fillStyle(0xff5a10, 0.35); g.fillCircle(8, 9, 7);
    g.fillStyle(0xff8a20, 0.85); g.fillTriangle(3, 12, 13, 12, 8, 1); g.fillCircle(8, 10, 4.5);
    g.fillStyle(0xffd060, 1); g.fillTriangle(5.5, 12, 10.5, 12, 8, 5); g.fillCircle(8, 11, 2.6);
  }
  function drawFxHypno(g) {
    g.fillStyle(0x2a1050, 0.85); g.fillCircle(8, 8, 7.5);
    spiral(g, 8, 8, 0.6, 5.8, 1.7, 1.6, 0xe0c8ff, 1, 0);
    g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 1);
  }
  function drawMirrorIcon(g) {
    g.fillStyle(0x6a7288, 1); g.fillRoundedRect(12, 6, 16, 24, 8);                 // frame
    g.fillStyle(0xd8f0ff, 1); g.fillRoundedRect(14, 8, 12, 20, 6);                 // glass
    g.fillStyle(0xffffff, 0.9); g.fillTriangle(15, 20, 22, 9, 25, 9); g.fillTriangle(15, 26, 25, 9, 25, 15);
    g.fillStyle(0x6a7288, 1); g.fillRect(18, 30, 4, 4); g.fillRoundedRect(13, 33, 14, 3, 1.5);
    g.fillStyle(0xfff0c8, 0.9); g.fillRect(30, 9, 1.4, 6); g.fillRect(27.8, 11.2, 5.8, 1.4);
  }
  function drawFataMorganaIcon(g) {
    g.fillStyle(0xfff0c8, 0.9); g.fillCircle(20, 11, 3.4);                         // sun
    g.fillStyle(0xe8f2ff, 0.95); g.fillRoundedRect(11, 20, 18, 9, 2); g.fillRoundedRect(9, 17, 22, 4, 2);   // cistern
    g.fillStyle(0x2a9c88, 1); g.fillRect(14, 18, 12, 1.5);
    g.lineStyle(1.5, 0xfff0c8, 0.85);
    g.beginPath(); g.moveTo(8, 31); g.lineTo(12, 29.5); g.lineTo(16, 31); g.lineTo(20, 29.5); g.lineTo(24, 31); g.lineTo(28, 29.5); g.lineTo(32, 31); g.strokePath();
    g.lineStyle(1.2, 0xffffff, 0.5);
    g.beginPath(); g.moveTo(8, 34); g.lineTo(13, 32.8); g.lineTo(18, 34); g.lineTo(23, 32.8); g.lineTo(28, 34); g.strokePath();
  }
  function drawWillowispIcon(g) {
    wisp(g, 20, 21, 5, 1, 0x40e0c0, 0xbffff0);
    g.fillStyle(0x40e0c0, 0.9); g.fillTriangle(16, 19, 24, 19, 20, 7);
    g.fillStyle(0xffb040, 0.9); g.fillTriangle(18, 18, 22, 18, 20, 10);
    wisp(g, 10, 27, 2, 0.9, 0xffa040, 0xffe0a0);
    wisp(g, 31, 26, 2.2, 0.9, 0x40e0c0, 0x9af0e0);
  }
  function drawHypnosisIcon(g) {
    g.fillStyle(0x2a1050, 1); g.fillEllipse(20, 20, 26, 16);
    g.fillStyle(0xf0e4ff, 1); g.fillEllipse(20, 20, 23, 13);
    g.fillStyle(0x9a50e0, 1); g.fillCircle(20, 20, 6);
    spiral(g, 20, 20, 0.6, 5.2, 1.7, 1.2, 0x2a1050, 1, 0);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(17.5, 17.5, 1.2);
  }

  // --- v87 Will-o'-the-wisp Core: its four recipes, the Phantom and the Skeleton --------------
  // A small pale ghost, centre (x, y), body half width r. Neutral greys so it keeps no colour cast.
  function ghost(g, x, y, r, a) {
    const k = a === undefined ? 1 : a;
    const body = (grow, col, al) => {
      const R = r + grow;
      g.fillStyle(col, al); g.fillCircle(x, y - r * 0.2, R);
      g.fillRect(x - R, y - r * 0.2, R * 2, r * 0.9 + grow);
      [-2 / 3, 0, 2 / 3].forEach(p => g.fillCircle(x + p * r, y + r * 0.72, r / 3 + grow));
    };
    body(Math.max(0.8, r * 0.13), 0x4a4e58, 0.85 * k);
    body(0, 0xe4e6ea, k);
    g.fillStyle(0xffffff, k); g.fillCircle(x - r * 0.15, y - r * 0.4, r * 0.65);
    g.fillStyle(0x23252c, k);
    g.fillEllipse(x - r * 0.35, y - r * 0.2, r * 0.3, r * 0.45); g.fillEllipse(x + r * 0.35, y - r * 0.2, r * 0.3, r * 0.45);
    g.fillEllipse(x, y + r * 0.28, r * 0.28, r * 0.25);
  }
  // A leaning headstone: foot centre (x, y), half width w, height h.
  function tombstone(g, x, y, w, h, lean) {
    const s = lean || 0;
    const pts = [[x - w, y], [x - w + s * 0.6, y - h + w], [x - w * 0.7 + s * 0.8, y - h + w * 0.3], [x + s, y - h],
      [x + w * 0.7 + s * 0.8, y - h + w * 0.3], [x + w + s * 0.6, y - h + w], [x + w, y]];
    polyFill(g, pts, 0x8a90a8);
    polyFill(g, [pts[0], pts[1], pts[2], pts[3], [x - w * 0.1, y]], 0xb4bad0);
    polyLine(g, pts, 0x23263a, 1.3);
    g.lineStyle(1.4, 0x3a3e56, 1);
    g.lineBetween(x + s * 0.5, y - h * 0.75, x + s * 0.3, y - h * 0.3);
    g.lineBetween(x - w * 0.45 + s * 0.5, y - h * 0.6, x + w * 0.45 + s * 0.5, y - h * 0.6);
  }
  function drawGhostFieldTile(g) {
    g.fillStyle(0x262c40, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x414a66, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x56627f, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    tombstone(g, 13, 24, 5.5, 15, -1.5);
    tombstone(g, 35, 21, 5, 13, 1.5);
    tombstone(g, 24, 39, 5, 12, 0.5);
    [[10, 30, 20, 7], [34, 31, 22, 8], [22, 17, 16, 5], [28, 41, 28, 6]].forEach(p => {   // mist
      g.fillStyle(0xdfe6ff, 0.28); g.fillEllipse(p[0], p[1], p[2], p[3]);
    });
    [[24, 11, 2.6], [39, 34, 2.2], [8, 37, 1.9]].forEach(p => wisp(g, p[0], p[1], p[2], 1, 0xb9c8ff, 0xf0f4ff));
  }
  // A ghostly tongue of flame: foot centre (x, y), half width w, height h, tip leaning by s.
  function ghostFlame(g, x, y, w, h, s) {
    const tongue = (k, col, a) => {
      const W = w * k, H = h * k;
      polyFill(g, [[x - W, y - W * 0.6], [x - W * 0.75, y - H * 0.5], [x - W * 0.15, y - H * 0.55], [x + s * k, y - H],
        [x + W * 0.45, y - H * 0.55], [x + W * 0.95, y - H * 0.62], [x + W, y - W * 0.6]], col, a);
      g.fillStyle(col, a); g.fillEllipse(x, y - W * 0.6, W * 2, W * 1.4);
    };
    tongue(1.18, 0x2a1670, 0.9); tongue(1, 0x7a5cff, 1); tongue(0.66, 0x8ab4ff, 1); tongue(0.36, 0xeef6ff, 1);
  }
  function drawPhantomFireTile(g) {
    g.fillStyle(0x140e26, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x241a44, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x302258, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    g.fillStyle(0x7a5cff, 0.22); g.fillEllipse(24, 31, 38, 22);
    ghostFlame(g, 13, 25, 6, 19, -3);
    ghostFlame(g, 35, 24, 5.5, 17, 3);
    ghostFlame(g, 24, 39, 8.5, 31, 2);
    ghostFlame(g, 10, 41, 4, 11, -1);
    ghostFlame(g, 38, 40, 4.5, 12, 1);
    g.fillStyle(0xbcd0ff, 0.95);
    [[8, 10, 1.4], [28, 6, 1.2], [42, 27, 1.3], [17, 8, 0.9]].forEach(p => g.fillCircle(p[0], p[1], p[2]));
  }
  // A pair of glowing eyes, centre (x, y).
  function bogEyes(g, x, y, r) {
    g.fillStyle(0x0c140a, 0.9); g.fillEllipse(x, y, r * 7, r * 3.6);
    g.fillStyle(0xe8ff4a, 0.3); g.fillCircle(x - r * 1.6, y, r * 1.9); g.fillCircle(x + r * 1.6, y, r * 1.9);
    g.fillStyle(0xf2ff60, 1); g.fillCircle(x - r * 1.6, y, r); g.fillCircle(x + r * 1.6, y, r);
    g.fillStyle(0x16200a, 1); g.fillRect(x - r * 1.6 - 0.4, y - r * 0.7, 0.8, r * 1.4); g.fillRect(x + r * 1.6 - 0.4, y - r * 0.7, 0.8, r * 1.4);
  }
  // Bare dead twig through the given points, with side shoots.
  function twig(g, pts, shoots) {
    const run = (w, col) => {
      g.lineStyle(w, col, 1);
      for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      shoots.forEach(s => g.lineBetween(s[0], s[1], s[2], s[3]));
    };
    run(3.4, 0x10150a); run(1.6, 0x9a8a66);
  }
  function drawHauntedSwampTile(g) {
    g.fillStyle(0x1a2412, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x35472a, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x4c6234, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    [[14, 14, 18, 8], [33, 27, 20, 11], [16, 35, 18, 8]].forEach(p => {
      g.fillStyle(0x24341c, 1); g.fillEllipse(p[0], p[1], p[2], p[3]);
      g.lineStyle(1, 0x8aa85a, 0.7); g.strokeEllipse(p[0], p[1], p[2], p[3]);
    });
    g.fillStyle(0x8cae4a, 0.9);
    [[27, 10, 2.5], [8, 24, 2], [25, 41, 2.2], [42, 40, 1.6]].forEach(p => g.fillCircle(p[0], p[1], p[2]));
    twig(g, [[11, 30], [9, 21], [12, 16], [9, 7]], [[10, 22, 4, 18], [11, 17, 17, 13], [10, 11, 15, 6]]);
    twig(g, [[37, 21], [39, 13], [36, 7]], [[39, 13, 44, 9], [38, 16, 33, 13]]);
    bogEyes(g, 31, 27, 2.1);
    bogEyes(g, 16, 36, 1.5);
    g.lineStyle(1, 0xd6f08a, 0.9); g.strokeCircle(24, 18, 2.2); g.strokeCircle(40, 33, 1.6); g.strokeCircle(21, 22, 1.2);
    g.fillStyle(0xd8e8c0, 0.16); g.fillEllipse(26, 33, 36, 7);
  }
  // A small skull, centre (x, y), radius r.
  function skull(g, x, y, r) {
    g.fillStyle(0x23221c, 1); g.fillCircle(x, y, r + 1); g.fillRect(x - r * 0.65 - 1, y, r * 1.3 + 2, r * 1.25 + 1);
    g.fillStyle(0xece8d6, 1); g.fillCircle(x, y, r); g.fillRect(x - r * 0.65, y, r * 1.3, r * 1.25);
    g.fillStyle(0x23221c, 1); g.fillCircle(x - r * 0.42, y + r * 0.1, r * 0.3); g.fillCircle(x + r * 0.42, y + r * 0.1, r * 0.3);
    g.fillRect(x - 0.5, y + r * 0.7, 1, r * 0.55);
  }
  function drawUnderworldTile(g) {
    g.fillStyle(0x17141e, 1); g.fillRoundedRect(1, 2, 46, 44, 10);
    g.fillStyle(0x332e3e, 1); g.fillRoundedRect(3, 4, 42, 40, 8);
    const oct = k => [[-9, -20], [9, -20], [20, -9], [20, 9], [9, 20], [-9, 20], [-20, 9], [-20, -9]].map(p => [24 + p[0] * k, 24 + p[1] * k]);
    polyFill(g, oct(1), 0x6e687c);
    polyFill(g, [oct(1)[6], oct(1)[7], oct(1)[0], oct(1)[1], oct(1)[2], oct(0.7)[2], oct(0.7)[1], oct(0.7)[0], oct(0.7)[7], oct(0.7)[6]], 0x928ca2);
    polyLine(g, oct(1), 0x0c0a12, 1.5);
    g.lineStyle(1.2, 0x2c2836, 1);
    oct(1).forEach((p, i) => g.lineBetween(p[0], p[1], oct(0.7)[i][0], oct(0.7)[i][1]));
    polyFill(g, oct(0.7), 0x06030c);
    g.fillStyle(0x6b3fa0, 0.65); g.fillEllipse(24, 28, 22, 17);
    g.fillStyle(0xa868ee, 0.85); g.fillEllipse(24, 30, 15, 10);
    g.fillStyle(0xe8c8ff, 1); g.fillEllipse(24, 31, 7, 4);
    [[17, 15, 14], [19, 20, 10]].forEach(([x, y, w]) => {                      // steps going down
      g.fillStyle(0x57516a, 1); g.fillRect(x, y, w, 2.5); g.fillStyle(0x0c0a12, 1); g.fillRect(x, y + 2.5, w, 1.5);
    });
    g.lineStyle(1.5, 0xd8a8ff, 0.95); g.strokePoints(oct(0.7).map(p => ({ x: p[0], y: p[1] })), true, true);
    skull(g, 24, 6.5, 4.2);
    wisp(g, 9, 39, 1.6, 0.9, 0x9a5ee0, 0xe0c0ff); wisp(g, 40, 38, 1.4, 0.9, 0x9a5ee0, 0xe0c0ff);
  }
  // Ghost Field Mage Tower: a slate belfry with an arched window, a ghost rising out of its top.
  function drawGhostFieldTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x4a5270, 1); g.fillRoundedRect(14, 14, 20, 15, 2);
    g.fillStyle(0x707a9c, 1); g.fillRect(16, 14, 6, 15);
    g.fillStyle(0x2e3452, 1); g.fillRect(12, 12, 24, 4);
    g.fillStyle(col, 1); g.fillRect(12, 12, 24, 1.5);
    g.fillStyle(0x10142a, 1); g.fillCircle(24, 21, 4); g.fillRect(20, 21, 8, 7);
    g.fillStyle(col, 0.95); g.fillCircle(22.3, 22.5, 1.1); g.fillCircle(25.7, 22.5, 1.1);
    tombstone(g, 9, 31, 3.5, 10, -1); tombstone(g, 39, 31, 3.5, 10, 1);
    g.fillStyle(col, 0.3); g.fillCircle(24, 8, 9);
    ghost(g, 24, 8.2, 5.8);
    wisp(g, 8, 11, 1.8, 0.9, col, 0xf0f4ff); wisp(g, 40, 14, 1.6, 0.9, col, 0xf0f4ff);
  }
  // Phantom Fire Mage Tower: a black iron brazier holding a tall ghost flame with a face.
  function drawPhantomFireTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x2a2440, 1); g.fillRoundedRect(17, 20, 14, 10, 2);
    g.fillStyle(0x4a4270, 1); g.fillRect(19, 20, 4, 10);
    ghostFlame(g, 24, 21, 9, 21, 3);
    g.fillStyle(0x1c0f4a, 1); g.fillEllipse(21, 12, 2.4, 3.6); g.fillEllipse(27, 12, 2.4, 3.6);
    polyFill(g, [[10, 17], [38, 17], [33, 24], [15, 24]], 0x171228);
    g.fillStyle(0x6a5ea0, 1); g.fillRect(10, 16.5, 28, 2);
    [[11, 17, -1], [37, 17, 1]].forEach(([x, y, s]) => { polyFill(g, [[x, y], [x + s * 5, y - 7], [x - s * 2, y - 1]], 0x171228); });
    g.fillStyle(col, 1); g.fillCircle(18, 21, 1.3); g.fillCircle(24, 21, 1.3); g.fillCircle(30, 21, 1.3);
    wisp(g, 7, 9, 1.6, 0.9, col, 0xdce8ff); wisp(g, 41, 11, 1.8, 0.9, col, 0xdce8ff);
  }
  function drawPhantomFireProj(g) {
    g.fillStyle(0x7a5cff, 0.35); g.fillCircle(7, 7, 7);
    g.fillStyle(0x2a1670, 1); g.fillCircle(7, 8, 5.2); g.fillTriangle(2.2, 6.5, 11.8, 6.5, 9, 0);
    g.fillStyle(0x8a6cff, 1); g.fillCircle(7, 8, 4.2); g.fillTriangle(3.2, 7, 10.8, 7, 8.6, 1.5);
    g.fillStyle(0xbcd4ff, 1); g.fillCircle(7, 8.6, 2.8);
    g.fillStyle(0xffffff, 1); g.fillCircle(7, 9, 1.5);
  }
  // Bone arrow, head to the right (+x).
  function drawBoneProj(g) {
    const parts = (grow, col) => {
      g.fillStyle(col, 1);
      g.fillRect(3, 4 - grow, 10, 2 + grow * 2);
      g.fillCircle(3, 3, 1.8 + grow); g.fillCircle(3, 7, 1.8 + grow);
      g.fillTriangle(11 - grow, 1 - grow, 17 + grow, 5, 11 - grow, 9 + grow);
    };
    parts(1, 0x1c1a14); parts(0, 0xf2eedc);
  }
  function drawFxGhost(g) {
    g.fillStyle(0xffffff, 0.14); g.fillCircle(13, 13, 13);
    ghost(g, 13, 12.5, 9);
  }
  // Stunned: three fat gold stars circling on a ring (no swirl, unlike blind and confused).
  function drawFxStun(g) {
    const star = (cx, cy, ro) => {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ro * 0.48 : ro;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      polyFill(g, pts, 0xffe032); polyLine(g, pts, 0x5a3a00, 1);
    };
    g.lineStyle(2.6, 0x5a3a00, 0.55); g.strokeEllipse(12, 9, 19, 8);
    g.lineStyle(1.2, 0xfff6c0, 1); g.strokeEllipse(12, 9, 19, 8);
    star(12, 4.8, 4.6); star(4.6, 10.5, 4.4); star(19.4, 10.5, 4.4);
  }
  // Shiver: icy zigzags trembling on both sides of a small snow crystal.
  function drawFxShiver(g) {
    const zig = [[[4.5, 1.5], [2, 5], [5, 8], [2.5, 12.5]], [[17.5, 1.5], [20, 5], [17, 8], [19.5, 12.5]]];
    [[3.4, 0x123a5c], [1.5, 0xc8f4ff]].forEach(([w, c]) => {
      g.lineStyle(w, c, 1);
      zig.forEach(p => { for (let i = 1; i < p.length; i++) g.lineBetween(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); });
    });
    [[3.2, 0x123a5c], [1.3, 0xffffff]].forEach(([w, c]) => {
      g.lineStyle(w, c, 1);
      for (let k = 0; k < 3; k++) {
        const a = Math.PI / 2 + k * Math.PI / 3, dx = Math.cos(a) * 4.5, dy = Math.sin(a) * 4.5;
        g.lineBetween(11 - dx, 7 - dy, 11 + dx, 7 + dy);
      }
    });
  }
  // Phantom: a striding hooded wraith, faces right. Ink robe, wisp-green eyes, one boot forward.
  function drawPhantomMinion(g) {
    const O = 0x0a0c18;
    g.fillStyle(0x9ff0d0, 0.14); g.fillCircle(19, 18, 16);
    g.fillStyle(0x000000, 0.28); g.fillEllipse(19, 38.5, 22, 4);
    g.fillStyle(O, 1); g.fillEllipse(14, 36.5, 7, 4); g.fillEllipse(25, 37, 8, 4.5);   // boots
    const robe = [[14, 15], [9, 21], [2, 24], [7, 26], [1, 32], [9, 31], [8, 37], [14, 32], [18, 37], [21, 32], [28, 35], [27, 25], [26, 15]];
    polyFill(g, robe, 0x262a4a); polyLine(g, robe, O, 1.6);
    polyFill(g, [[19, 19], [26, 17], [26, 30], [22, 32]], 0x3e4672);
    g.lineStyle(1.3, 0x8a96d8, 0.9); g.lineBetween(9, 22, 3, 24.5); g.lineBetween(8.5, 27, 3.5, 31);
    const hood = [[10, 18], [12, 9], [7, 3], [17, 3], [25, 5], [30, 11], [30, 18], [25, 23], [15, 23]];
    polyFill(g, hood, 0x30365c); polyLine(g, hood, O, 1.6);
    g.lineStyle(1.5, 0x9aa8ec, 1); g.lineBetween(10, 4.5, 17, 4.2); g.lineBetween(17, 4.2, 24.5, 6); g.lineBetween(24.5, 6, 28.5, 11);
    g.fillStyle(0x04050a, 1); g.fillEllipse(22.5, 15, 13, 13);
    g.fillStyle(0x9ff0d0, 0.4); g.fillCircle(20, 14, 3.2); g.fillCircle(26, 14, 3.2);
    g.fillStyle(0xb4ffe0, 1); g.fillTriangle(17.5, 12.5, 22, 14, 19, 16); g.fillTriangle(28.5, 12.5, 24, 14, 27, 16);
    g.fillStyle(0xb9c8ff, 1);                                                   // reaching claw
    g.fillCircle(29, 26, 2.4); g.fillTriangle(29, 24, 33.5, 24.5, 30, 26); g.fillTriangle(30, 26, 33.5, 28.5, 29, 28.5);
  }
  // Skeleton archer, faces right: skull, ribs, thin legs, a drawn bow with an arrow.
  function drawSkeletonMinion(g) {
    const O = 0x1c1a16, B = 0xece8d6;
    const bone = (x1, y1, x2, y2) => {
      g.lineStyle(3.8, O, 1); g.lineBetween(x1, y1, x2, y2);
    };
    const core = (x1, y1, x2, y2) => { g.lineStyle(1.9, B, 1); g.lineBetween(x1, y1, x2, y2); };
    g.fillStyle(0x000000, 0.25); g.fillEllipse(15, 35.5, 20, 4);
    const legs = [[13, 25, 10, 30], [10, 30, 10, 35], [16, 25, 19, 30], [19, 30, 19, 35], [10, 35, 13, 35], [19, 35, 22, 35]];
    legs.forEach(l => bone(...l)); legs.forEach(l => core(...l));
    const trunk = [[14, 16, 14, 25], [10, 25, 18, 25]];
    const ribs = [[10, 18, 19, 18], [10.5, 21.5, 18.5, 21.5]];
    trunk.concat(ribs).forEach(l => bone(...l)); trunk.concat(ribs).forEach(l => core(...l));
    // bow, limbs curving forward, string drawn back to the pulling hand
    const bow = [[24, 8], [28, 12], [29.5, 20], [28, 28], [24, 32]];
    [[3.8, O], [2, 0xb07a43]].forEach(([w, c]) => {
      g.lineStyle(w, c, 1);
      for (let i = 1; i < bow.length; i++) g.lineBetween(bow[i - 1][0], bow[i - 1][1], bow[i][0], bow[i][1]);
    });
    g.lineStyle(1, 0xffffff, 0.9); g.lineBetween(24, 8, 18, 20); g.lineBetween(18, 20, 24, 32);
    g.lineStyle(1.6, 0x8a6a40, 1); g.lineBetween(18, 20, 31, 20);
    g.fillStyle(B, 1); g.fillTriangle(30, 17.5, 33.5, 20, 30, 22.5);
    bone(14, 17, 29, 19); core(14, 17, 29, 19);                                 // bow arm
    bone(13, 17, 9, 22); bone(9, 22, 18, 20); core(13, 17, 9, 22); core(9, 22, 18, 20);   // drawing arm
    skull(g, 14.5, 7.5, 6.5);
    g.fillStyle(0xb06cff, 1); g.fillCircle(11.8, 8.2, 1.2); g.fillCircle(17.2, 8.2, 1.2);
  }
  // Wisp lantern post: foot centre (x, y), half width w, height h, a wisp burning on top.
  function wispPost(g, x, y, w, h) {
    const post = [[x - w * 0.75, y], [x - w * 0.3, y - h * 0.6], [x + w * 0.3, y - h * 0.6], [x + w * 0.75, y]];
    polyFill(g, post, 0x2a2e4c);
    polyFill(g, [post[0], post[1], [x, y - h * 0.6], [x - w * 0.1, y]], 0x5a6292);
    polyLine(g, post, 0x10121f, 1.5);
    g.lineStyle(2.5, 0x10121f, 1);
    g.beginPath(); g.arc(x, y - h * 0.78, w * 0.72, 0.15, Math.PI - 0.15); g.strokePath();
    wisp(g, x, y - h * 0.82, w * 0.42, 1, 0x9ff0d0, 0xdcfff0);
    g.fillStyle(0x9ff0d0, 0.95); g.fillTriangle(x - w * 0.36, y - h * 0.86, x + w * 0.36, y - h * 0.86, x, y - h * 1.2);
    g.fillStyle(0xffffff, 0.9); g.fillTriangle(x - w * 0.16, y - h * 0.84, x + w * 0.16, y - h * 0.84, x, y - h);
  }
  // Loose wisps at [x, y, radius], mint and blue-violet by turns.
  function wispSwarm(g, list) {
    list.forEach((p, i) => wisp(g, p[0], p[1], p[2], 1, i % 2 ? 0xb9a8ff : 0x9ff0d0, i % 2 ? 0xe8e2ff : 0xdcfff0));
  }
  function drawGhostFieldIcon(g) {
    g.fillStyle(0x1f2540, 1); g.fillCircle(20, 20, 13);
    tombstone(g, 14, 30, 5, 15, -1);
    g.fillStyle(0xdfe6ff, 0.4); g.fillEllipse(20, 30, 24, 5);
    ghost(g, 25, 18, 6.5);
  }
  function drawPhantomFireIcon(g) {
    g.fillStyle(0x140e2c, 1); g.fillCircle(20, 20, 13);
    ghostFlame(g, 20, 31, 9, 22.5, 3);
    g.fillStyle(0x1c0f4a, 1); g.fillEllipse(17, 24, 2.6, 4); g.fillEllipse(23, 24, 2.6, 4);
  }
  function drawHauntedSwampIcon(g) {
    g.fillStyle(0x2c3e20, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0x5f7d4a, 1); g.fillEllipse(20, 28, 24, 9);
    twig(g, [[14, 27], [13, 17], [16, 12], [14, 7]], [[13, 18, 8, 14], [15, 13, 21, 9]]);
    bogEyes(g, 23, 23, 2.3);
    g.lineStyle(1, 0xd6f08a, 1); g.strokeCircle(27, 14, 2); g.strokeCircle(13, 31, 1.5);
  }
  function drawUnderworldIcon(g) {
    g.fillStyle(0x17121f, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0x928ca2, 1); g.fillCircle(20, 18, 10); g.fillRect(10, 18, 20, 14);
    g.fillStyle(0x06030c, 1); g.fillCircle(20, 19, 6.5); g.fillRect(13.5, 19, 13, 13);
    g.fillStyle(0x6b3fa0, 0.9); g.fillEllipse(20, 29, 12, 9);
    g.fillStyle(0xc890ff, 1); g.fillEllipse(20, 30.5, 8, 4);
    g.lineStyle(1.4, 0x17121f, 1); g.lineBetween(11, 25, 13.5, 25); g.lineBetween(26.5, 25, 29, 25);
    skull(g, 20, 9.5, 3.8);
  }

  // --- v52 Gas Core art: Helium Mine, Hydrogen Well, Fireball, Hot Air Balloon, Sky Cistern ---
  function drawHeliumMine(g) {
    g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 42, 40, 7);
    g.fillStyle(0x6a4a7a, 1);   g.fillRoundedRect(1, 3, 46, 42, 14);
    g.fillStyle(0xb894cc, 1);   g.fillRoundedRect(3, 5, 42, 38, 12);
    g.fillStyle(0xf6d8ff, 1);   g.fillRoundedRect(5, 7, 38, 32, 10);
    g.fillStyle(0xffffff, 0.35); g.fillRoundedRect(9, 9, 28, 8, 4);
    g.fillStyle(0x2a1a34, 1);   g.fillRoundedRect(12, 20, 18, 14, 3);           // mine shaft
    g.fillStyle(0x4a2e5a, 1);   g.fillRect(14, 22, 14, 3);
    g.fillStyle(0x7a5a3a, 1);   g.fillRect(10, 17, 3, 18); g.fillRect(29, 17, 3, 18); g.fillRect(9, 16, 24, 3);   // timber frame
    g.fillStyle(0x9a7a52, 1);   g.fillRect(10, 17, 1.5, 17); g.fillRect(9, 16, 24, 1.2);
    g.fillStyle(0x6a6f80, 1);   g.fillRoundedRect(33, 25, 6, 12, 2);            // pump tank
    g.fillStyle(0xa8aec0, 1);   g.fillRect(34, 26, 2, 10);
    g.fillStyle(0x6a6f80, 1);   g.fillRect(30, 29, 4, 3);                       // pipe
    g.fillStyle(0xfff0ff, 0.9); g.fillCircle(36, 15, 3.6); g.fillCircle(28, 10, 2.6); g.fillCircle(40, 8, 2);   // balloons
    g.fillStyle(0xe8a8ff, 0.9); g.fillCircle(36, 15, 2.6); g.fillCircle(28, 10, 1.8);
    g.fillStyle(0xffffff, 1);   g.fillCircle(35, 14, 0.9);
    g.lineStyle(1, 0x8a6a9a, 0.9); g.lineBetween(36, 18, 36, 25); g.lineBetween(28, 12.5, 30, 20);
  }
  function drawHydrogenWell(g) {
    g.fillStyle(0xcfe9ff, 0.28); g.fillCircle(24, 25, 23);                      // warning glow
    g.fillStyle(0xffe05a, 0.18); g.fillCircle(24, 25, 20);
    g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 42, 38, 7);
    g.fillStyle(0x4f5a70, 1);   g.fillCircle(24, 25, 20);                       // stone ring
    g.fillStyle(0x8a96ae, 1);   g.fillCircle(24, 24, 19);
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => {
      const a = i * Math.PI / 4 + 0.2;
      g.fillStyle(i % 2 ? 0xffd23a : 0x2a2e3a, 1); g.fillCircle(24 + Math.cos(a) * 16, 24 + Math.sin(a) * 16, 3.2);   // hazard studs
    });
    g.fillStyle(0x6a86a8, 1);   g.fillCircle(24, 24, 12.5);
    g.fillStyle(0xcfe9ff, 1);   g.fillCircle(24, 24, 11);
    g.fillStyle(0xe8f6ff, 1);   g.fillCircle(24, 23, 7.5);
    g.lineStyle(1.2, 0xffffff, 0.9); g.strokeCircle(24, 24, 8.5);
    g.fillStyle(0xffffff, 1);   g.fillCircle(21, 20, 2); g.fillCircle(28, 26, 1.5); g.fillCircle(25, 17, 1.2);
    g.fillStyle(0xffd23a, 1);   g.fillTriangle(24, 4, 29, 13, 19, 13);          // warning triangle
    g.fillStyle(0x2a2e3a, 1);   g.fillRect(23.2, 7, 1.6, 3.4); g.fillCircle(24, 11.6, 0.9);
  }
  function drawFireballTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x3a2a26, 1);   g.fillRoundedRect(12, 22, 24, 7, 2);            // brazier bowl
    g.fillStyle(0x5a423a, 1);   g.fillRect(14, 22, 20, 2);
    g.fillStyle(0x3a2a26, 1);   g.fillRect(16, 28, 3, 4); g.fillRect(29, 28, 3, 4);
    g.fillStyle(0xff7a2a, 0.3); g.fillCircle(24, 12, 14);                       // glow
    g.fillStyle(0xc02a10, 1);   g.fillTriangle(15, 18, 33, 18, 24, 0);          // flame crown
    g.fillStyle(0xff7a2a, 1);   g.fillTriangle(10, 20, 20, 11, 20, 20); g.fillTriangle(38, 20, 28, 11, 28, 20);
    g.fillStyle(0xff4a14, 1);   g.fillCircle(24, 14, 9.5);                      // big fire orb
    g.fillStyle(0xff9a2a, 1);   g.fillCircle(24, 14, 7.5);
    g.fillStyle(0xffd060, 1);   g.fillCircle(23, 13, 4.8);
    g.fillStyle(0xfff6c0, 1);   g.fillCircle(22, 12, 2.4);
    g.fillStyle(0xffa030, 1);   g.fillRect(9, 6, 1.6, 1.6); g.fillRect(39, 8, 1.6, 1.6); g.fillRect(36, 1, 1.6, 1.6);   // embers
  }
  function drawFireballProj(g) {
    g.fillStyle(0xff5a10, 0.35); g.fillCircle(7, 7, 7);
    g.fillStyle(0xc02a10, 1);    g.fillCircle(7, 7, 5.6);
    g.fillStyle(0xff7a2a, 1);    g.fillCircle(7, 7, 4.6);
    g.fillStyle(0xffd060, 1);    g.fillCircle(7, 7, 3);
    g.fillStyle(0xffffff, 0.9);  g.fillCircle(6, 6, 1.2);
  }
  function drawFxFireball(g) {
    g.fillStyle(0xff5a10, 0.22); g.fillCircle(32, 32, 31);
    g.fillStyle(0xff7a2a, 0.5);  g.fillCircle(32, 32, 24);
    g.lineStyle(4, 0xffb040, 0.9); g.strokeCircle(32, 32, 27);
    g.fillStyle(0xffa030, 0.8);  g.fillCircle(32, 32, 17);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      g.fillStyle(0xff4a14, 0.9);
      g.fillTriangle(32 + Math.cos(a - 0.3) * 18, 32 + Math.sin(a - 0.3) * 18, 32 + Math.cos(a + 0.3) * 18, 32 + Math.sin(a + 0.3) * 18,
        32 + Math.cos(a) * 31, 32 + Math.sin(a) * 31);
    }
    g.fillStyle(0xffe080, 1);    g.fillCircle(32, 32, 10);
    g.fillStyle(0xffffff, 0.95); g.fillCircle(32, 32, 5);
  }
  function drawFxHydrogen(g) {
    g.fillStyle(0xcfe9ff, 0.2);  g.fillCircle(32, 32, 31);
    g.fillStyle(0xe8f6ff, 0.45); g.fillCircle(32, 32, 24);
    g.lineStyle(3.5, 0xffffff, 0.9); g.strokeCircle(32, 32, 27);
    g.lineStyle(1.5, 0x9fd0ff, 0.9); g.strokeCircle(32, 32, 20);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      g.fillStyle(0xffffff, 0.85);
      g.fillTriangle(32 + Math.cos(a - 0.22) * 14, 32 + Math.sin(a - 0.22) * 14, 32 + Math.cos(a + 0.22) * 14, 32 + Math.sin(a + 0.22) * 14,
        32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29);
    }
    g.fillStyle(0xffffff, 1);    g.fillCircle(32, 32, 11);
    g.fillStyle(0xcfe9ff, 1);    g.fillCircle(32, 32, 6);
  }
  function drawBalloon(g) {
    g.fillStyle(0xffa060, 0.18); g.fillCircle(17, 16, 17);
    g.fillStyle(0x7a2a1a, 1);    g.fillEllipse(17, 16, 31, 31);                 // envelope
    g.fillStyle(0xd8503a, 1);    g.fillEllipse(17, 15, 29, 29);
    g.fillStyle(0xf2c04a, 1);    g.fillEllipse(17, 15, 12, 29);                 // centre stripe
    g.fillStyle(0xd8503a, 1);    g.fillEllipse(17, 15, 3, 29);
    g.fillStyle(0xfff0d0, 1);    g.fillRect(8, 11, 5, 5); g.fillRect(22, 18, 5, 4);   // patches
    g.lineStyle(1, 0x7a2a1a, 1); g.strokeRect(8, 11, 5, 5); g.strokeRect(22, 18, 5, 4);
    g.fillStyle(0xffffff, 0.35); g.fillEllipse(10, 8, 6, 9);
    g.fillStyle(0x7a2a1a, 1);    g.fillTriangle(12, 28, 22, 28, 17, 31);        // skirt
    g.lineStyle(1.2, 0x4a3018, 1);
    g.lineBetween(12, 29, 13, 37); g.lineBetween(22, 29, 21, 37);               // ropes
    g.fillStyle(0xff9a20, 1);    g.fillTriangle(15, 31, 19, 31, 17, 26);        // flame
    g.fillStyle(0xfff0a0, 1);    g.fillTriangle(16, 31, 18, 31, 17, 28);
    g.fillStyle(0x4a3018, 1);    g.fillRoundedRect(11, 37, 12, 7, 2);           // basket
    g.fillStyle(0x8a5a2c, 1);    g.fillRect(12, 38, 10, 2); g.fillRect(12, 41, 10, 1);
    g.fillStyle(0x3a0c04, 1);    g.fillCircle(14, 16, 1.8); g.fillCircle(21, 16, 1.8);   // eyes
    g.lineStyle(1.4, 0x3a0c04, 1); g.lineBetween(11, 12, 16, 14); g.lineBetween(23, 12, 18, 14);
  }
  // The Elemental Cistern without its ground shadow (96x96), shared with the Sky Cistern.
  function drawCisternTank(g) {
    // stone tank body
    g.fillStyle(0x4a4f5e, 1); g.fillRoundedRect(8, 32, 80, 54, 8);
    g.fillStyle(0x6c7287, 1); g.fillRoundedRect(8, 32, 80, 48, 8);
    g.fillStyle(0x7d849b, 1); g.fillRect(12, 36, 72, 3);
    // stone courses
    g.fillStyle(0x4a4f5e, 1);
    g.fillRect(10, 50, 76, 1.5); g.fillRect(10, 66, 76, 1.5);
    g.fillRect(30, 39, 1.5, 11); g.fillRect(62, 39, 1.5, 11); g.fillRect(46, 51, 1.5, 15); g.fillRect(22, 67, 1.5, 12); g.fillRect(70, 67, 1.5, 12);
    // top rim with open basin of Matter
    g.fillStyle(0x2a2e3a, 1); g.fillRoundedRect(10, 12, 76, 30, 12);
    g.fillStyle(0x9aa1b8, 1); g.fillRoundedRect(10, 10, 76, 28, 12);
    g.fillStyle(0x14463f, 1); g.fillRoundedRect(17, 15, 62, 17, 8);
    g.fillStyle(0x2a9c88, 1); g.fillRoundedRect(18, 16, 60, 14, 7);
    g.fillStyle(0x5fe0c8, 1); g.fillRoundedRect(20, 17, 56, 9, 5);
    g.fillStyle(0xbffff2, 1); g.fillRect(26, 19, 16, 2); g.fillRect(52, 22, 10, 1.5);
    // crystals floating in basin
    g.fillStyle(0x2a9c88, 1); g.fillTriangle(48, 8, 56, 18, 40, 18); g.fillTriangle(40, 18, 56, 18, 48, 27);
    g.fillStyle(0x5fe0c8, 1); g.fillTriangle(48, 8, 56, 18, 48, 18); g.fillTriangle(48, 18, 56, 18, 48, 27);
    g.fillStyle(0xbffff2, 1); g.fillTriangle(48, 8, 48, 18, 40, 18);
    // gem-glass window
    g.fillStyle(0x14463f, 1); g.fillRoundedRect(34, 48, 28, 26, 6);
    g.fillStyle(0x2a9c88, 1); g.fillTriangle(48, 50, 59, 60, 37, 60); g.fillTriangle(37, 60, 59, 60, 48, 72);
    g.fillStyle(0x5fe0c8, 1); g.fillTriangle(48, 50, 59, 60, 48, 60); g.fillTriangle(48, 60, 59, 60, 48, 72);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(42, 58, 2);
    // metal bands and rivets
    g.fillStyle(0x30343f, 1); g.fillRect(8, 42, 80, 3); g.fillRect(8, 76, 80, 3);
    g.fillStyle(0xc4cada, 1);
    g.fillCircle(16, 60, 2); g.fillCircle(80, 60, 2); g.fillCircle(16, 44, 1.5); g.fillCircle(80, 44, 1.5); g.fillCircle(16, 77, 1.5); g.fillCircle(80, 77, 1.5);
  }
  // v69: Aerosol. The same tank, smaller, hung from three gas balloons above its own shadow.
  function drawSkyCistern(g) {
    g.fillStyle(0x000000, 0.14); g.fillEllipse(48, 91, 62, 9);                  // shadow on the ground, well below
    g.fillStyle(0x000000, 0.2);  g.fillEllipse(48, 91, 42, 6);
    const k = 0.64, dx = 48 - 48 * k, dy = 27;                                  // where the tank hangs
    g.save(); g.translateCanvas(dx, dy); g.scaleCanvas(k, k);
    drawCisternTank(g);
    g.restore();
    // ropes from each balloon down to the metal bands
    g.lineStyle(1.3, 0x3a2a18, 1);
    [[9, 33, 24, 55], [23, 34, 30, 40], [87, 33, 72, 55], [73, 34, 66, 40], [41, 25, 37, 36], [55, 25, 59, 36]]
      .forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
    // gas balloons: cream envelopes with a gas-green stripe and a knotted neck
    [[16, 20, 29, 30], [80, 20, 29, 30], [48, 14.5, 31, 27]].forEach(([x, y, w, h]) => {
      g.fillStyle(0x3a2a18, 1); g.fillEllipse(x, y, w + 2, h + 1.5);
      g.fillTriangle(x - 4.5, y + h / 2 + 3, x + 4.5, y + h / 2 + 3, x, y + h / 2 - 3);
      g.fillStyle(0xd8c9a0, 1); g.fillEllipse(x, y, w - 1, h - 1.5);
      g.fillStyle(0xfff2cc, 1); g.fillEllipse(x - 2, y - 2, w - 7, h - 7);
      g.fillStyle(0x7fa84a, 1); g.fillEllipse(x, y, w * 0.34, h - 1.5);
      g.fillStyle(0xa8c86a, 1); g.fillEllipse(x - 1, y - 1, w * 0.2, h - 5);
      g.fillStyle(0xffffff, 0.8); g.fillEllipse(x - w * 0.27, y - h * 0.22, 4.5, 7);
    });
  }

  // --- v70: Farm's own elements (tiles and icons), baked by makeElementTextures ---
  function drawLatifundTile(g) {
    // hedged estate: four large ordered fields around a small manor
    g.fillStyle(0x24461c, 1); g.fillRoundedRect(1, 2, 46, 44, 7);
    g.fillStyle(0x3f7028, 1); g.fillRoundedRect(2, 3, 44, 42, 6);
    const field = (x, y, base, stripe, upright) => {
      g.fillStyle(base, 1); g.fillRect(x, y, 20, 19);
      g.fillStyle(stripe, 1);
      for (let k = 2; k < 19; k += 4) { if (upright) g.fillRect(x + k, y + 1, 2, 17); else g.fillRect(x + 1, y + k, 18, 2); }
    };
    field(3, 4, 0xf0c648, 0xb08a26, true);
    field(25, 4, 0x8ac846, 0x4f8a2a, false);
    field(3, 25, 0xa06c3a, 0x6a4420, false);
    field(25, 25, 0xf6e27a, 0xc89a30, true);
    g.fillStyle(0xd8c49a, 1); g.fillRect(23, 3, 2, 42); g.fillRect(3, 23, 42, 2);   // roads
    // manor: cream walls, red hip roof, two chimneys
    g.fillStyle(0x000000, 0.35); g.fillEllipse(25, 32, 24, 6);
    g.fillStyle(0x2a1c10, 1); g.fillRect(14, 20, 20, 13);
    g.fillStyle(0xf4e6c4, 1); g.fillRect(15, 21, 18, 11);
    g.fillStyle(0x2a1c10, 1); g.fillRect(17, 10, 4, 7); g.fillRect(28, 10, 4, 7);
    g.fillTriangle(11, 23, 37, 23, 31, 12); g.fillTriangle(11, 23, 31, 12, 17, 12);
    g.fillStyle(0xc0432e, 1); g.fillTriangle(14, 21.5, 34, 21.5, 30, 14); g.fillTriangle(14, 21.5, 30, 14, 18, 14);
    g.fillStyle(0xe2684a, 1); g.fillRect(18, 14, 12, 2);
    g.fillStyle(0x6a3a1e, 1); g.fillRect(22, 26, 4, 6);
    g.fillStyle(0x7ab8e8, 1); g.fillRect(17, 24, 3, 3); g.fillRect(28, 24, 3, 3);
  }
  function blossom(g, x, y, r, petal, heart) {
    g.fillStyle(petal, 1);
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4 - Math.PI / 2; g.fillCircle(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.78); }
    g.fillStyle(heart, 1); g.fillCircle(x, y, r * 0.7);
  }
  // v71: a blossom with a violet spiral heart (Flower Field hypnotises).
  function hypnoBloom(g, x, y, r, petal) {
    blossom(g, x, y, r, petal, 0xf4e8ff);
    g.fillStyle(0xf4e8ff, 1); g.fillCircle(x, y, r * 0.85);
    spiral(g, x, y, r * 0.08, r * 0.8, 1.7, r * 0.27, 0x5a1aa8, 1, 0);
  }
  function drawFlowerFieldTile(g) {
    g.fillStyle(0x2c5a2a, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x4a8a36, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
    [[10, 11, 0xff5aa0], [22, 9, 0xfff6ff], [35, 11, 0xb060e8], [15, 21, 0xffa62a], [29, 20, 0xff4a5a], [40, 23, 0xff8ac8],
      [8, 31, 0x9a70ff], [21, 32, 0xff6ab4], [34, 32, 0xfff6ff], [14, 40, 0xff4a5a], [28, 40, 0xb060e8], [39, 39, 0xffa62a]]
      .forEach(f => blossom(g, f[0], f[1], 3.8, f[2], 0xffe23a));
    // v71: a few blooms have hypnotic violet spiral hearts
    [[10, 11, 0xff5aa0], [29, 20, 0xff4a5a], [21, 32, 0xff6ab4], [39, 39, 0xffa62a]].forEach(f => hypnoBloom(g, f[0], f[1], 4.6, f[2]));
    // drifting pollen
    [[16, 5], [29, 14], [5, 20], [22, 26], [44, 16], [30, 27], [4, 39], [21, 44], [43, 31], [35, 4], [11, 27], [27, 3]].forEach((p, i) => {
      g.fillStyle(0xfff6a0, 0.45); g.fillCircle(p[0], p[1], 2.2);
      g.fillStyle(i % 2 ? 0xffee40 : 0xffffff, 1); g.fillCircle(p[0], p[1], 1);
    });
  }
  // A wavy kelp stem going up from (x, y), with leaves on alternate sides.
  function kelp(g, x, y, h, k) {
    const at = t => [x + Math.sin(t * Math.PI * 2.4) * 2.2 * k, y - h * t];
    g.lineStyle(2.4 * k, 0x163c22, 1); g.beginPath(); g.moveTo(x, y);
    for (let i = 1; i <= 10; i++) { const p = at(i / 10); g.lineTo(p[0], p[1]); }
    g.strokePath();
    for (let i = 1; i <= 5; i++) {
      const p = at(i / 5.4), d = i % 2 ? 1 : -1;
      g.fillStyle(0x163c22, 1); g.fillTriangle(p[0], p[1] + 2.5 * k, p[0], p[1] - 2.5 * k, p[0] + d * 6 * k, p[1] - 4 * k);
      g.fillStyle(0x3f7a2c, 1); g.fillTriangle(p[0], p[1] + 1 * k, p[0], p[1] - 1.8 * k, p[0] + d * 4.5 * k, p[1] - 3.2 * k);
    }
  }
  function drawKelpFarmTile(g) {
    g.fillStyle(0x145a68, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x23808c, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0x38a4a6, 1); g.fillRoundedRect(5, 6, 38, 34, 11);
    // planting ropes between stakes, then three ordered rows of kelp
    [17, 29, 41].forEach(y => {
      g.lineStyle(1.5, 0xd8c08a, 1); g.lineBetween(5, y, 43, y);
      g.fillStyle(0x6a4a24, 1); g.fillRect(4, y - 3, 3, 6); g.fillRect(41, y - 3, 3, 6);
      [11, 20, 29, 38].forEach(x => kelp(g, x, y + 1, 11, 0.8));
    });
    g.lineStyle(1, 0xd8fbff, 0.8);
    [[9, 8], [31, 8], [20, 21], [33, 33], [10, 33]].forEach(p => g.lineBetween(p[0], p[1], p[0] + 6, p[1]));
  }
  // A snapping plant mouth, gaping to one side (dir 1 right, -1 left), centre (x, y), size r, on a stalk.
  function flytrap(g, x, y, r, dir) {
    const d = dir || 1, hx = x - d * r;                               // hinge
    g.lineStyle(3, 0x1f5a1c, 1); g.lineBetween(hx, y, x - d * r * 0.5, y + r * 1.2);
    // point of a jaw: u along the jaw from the hinge, v away from the bite line
    const at = (side, u, v) => {
      const c = Math.cos(0.42), n = Math.sin(0.42);
      return { x: hx + d * (u * c - v * n) * r, y: y + side * (u * n + v * c) * r };
    };
    [-1, 1].forEach(side => {
      const lobe = [at(side, 0, 0), at(side, 0.35, 0.5), at(side, 1, 0.68), at(side, 1.65, 0.45), at(side, 2, 0)];
      g.fillStyle(0x7cc434, 1); g.fillPoints(lobe, true);
      g.lineStyle(1.4, 0x14300c, 1); g.strokePoints(lobe, true, true);
      g.fillStyle(0xd8243c, 1); g.fillPoints([at(side, 0.15, 0), at(side, 0.6, 0.32), at(side, 1.2, 0.38), at(side, 1.85, 0)], true);
      g.fillStyle(0xfffbe0, 1);                                       // teeth into the gap
      [0.65, 1.1, 1.55, 1.95].forEach(u => {
        const p = at(side, u - 0.17, 0.04), q = at(side, u + 0.14, 0.04), t = at(side, u + 0.08, -0.36);
        g.fillTriangle(p.x, p.y, q.x, q.y, t.x, t.y);
      });
    });
  }
  // --- v90: Electricity Core, Thunder, Electrified Pond, Lightning, Magnetism ---
  // Jagged arc from (x1, y1) to (x2, y2): a dark-blue or glow underlay, then the bright core.
  function zapPts(x1, y1, x2, y2, n, amp) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, pts = [[x1, y1]];
    for (let i = 1; i < n; i++) {
      const t = i / n, o = (i % 2 ? amp : -amp) * (i % 3 ? 1 : 0.55);
      pts.push([x1 + dx * t - dy / len * o, y1 + dy * t + dx / len * o]);
    }
    pts.push([x2, y2]);
    return pts;
  }
  function strokeRun(g, pts, w, col, a) {
    g.lineStyle(w, col, a === undefined ? 1 : a);
    for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    g.fillStyle(col, a === undefined ? 1 : a);
    for (let i = 1; i < pts.length - 1; i++) g.fillCircle(pts[i][0], pts[i][1], w / 2);
  }
  function zap(g, x1, y1, x2, y2, n, amp, w, outer, inner) {
    const pts = zapPts(x1, y1, x2, y2, n, amp);
    strokeRun(g, pts, w * 2.4, outer === undefined ? 0x14306a : outer);
    strokeRun(g, pts, w, inner === undefined ? 0xfff36a : inner);
  }
  // Fat lightning bolt: centre (x, y), height h.
  function bolt(g, x, y, h, fill, edge) {
    const k = h / 20;
    const pts = [[2, -10], [-6, 2], [-1, 2], [-3, 10], [6, -2], [1, -2], [5, -10]].map(p => [x + p[0] * k, y + p[1] * k]);
    polyFill(g, pts, fill === undefined ? 0xffe23a : fill);
    polyLine(g, pts, edge === undefined ? 0x3a2600 : edge, Math.max(1, k * 1.2));
  }
  // Four-pointed spark.
  function spark(g, x, y, r, col) {
    g.fillStyle(col === undefined ? 0xffffff : col, 1);
    g.fillTriangle(x - r, y, x + r, y, x, y - r * 0.32); g.fillTriangle(x - r, y, x + r, y, x, y + r * 0.32);
    g.fillTriangle(x, y - r, x, y + r, x - r * 0.32, y); g.fillTriangle(x, y - r, x, y + r, x + r * 0.32, y);
  }
  // Storm cloud centred on (x, y), about 24k wide.
  function stormCloud(g, x, y, k) {
    const puffs = [[-7, 1, 5.5], [-1, -3, 7], [6, -1, 6], [9, 2, 4], [1, 2, 6]];
    g.fillStyle(0x0e1228, 1); puffs.forEach(p => g.fillCircle(x + p[0] * k, y + p[1] * k, (p[2] + 1.4) * k));
    g.fillStyle(0x4a5282, 1); puffs.forEach(p => g.fillCircle(x + p[0] * k, y + p[1] * k, p[2] * k));
    g.fillStyle(0x7882b4, 1); [[-2, -5, 3.6], [-8, -0.5, 2.6], [5, -3, 2.8]].forEach(p => g.fillCircle(x + p[0] * k, y + p[1] * k, p[2] * k));
  }
  // Tesla coil post: foot centre (x, y), half width w, height h, a charged ball on top.
  function teslaPost(g, x, y, w, h) {
    const top = y - h * 0.82, r = w * 0.52;
    polyFill(g, [[x - w * 0.8, y], [x - w * 0.5, y - h * 0.18], [x + w * 0.5, y - h * 0.18], [x + w * 0.8, y]], 0x1c2036);
    g.fillStyle(0x10121f, 1); g.fillRect(x - w * 0.28 - 1, top, w * 0.56 + 2, h * 0.66);
    g.fillStyle(0x6a7296, 1); g.fillRect(x - w * 0.28, top, w * 0.56, h * 0.64);
    for (let i = 0; i < 4; i++) {
      const cy = y - h * (0.26 + i * 0.13);
      g.fillStyle(0x5a3008, 1); g.fillEllipse(x, cy, w * 1.18, h * 0.1);
      g.fillStyle(0xe89a3a, 1); g.fillEllipse(x, cy - h * 0.012, w * 1.02, h * 0.062);
    }
    g.fillStyle(0x7df9ff, 0.3); g.fillCircle(x, top - r * 0.5, r * 1.9);
    g.fillStyle(0x10121f, 1); g.fillCircle(x, top - r * 0.5, r + 1);
    g.fillStyle(0x9adcf0, 1); g.fillCircle(x, top - r * 0.5, r);
    g.fillStyle(0xffffff, 1); g.fillCircle(x - r * 0.3, top - r * 0.8, r * 0.4);
    spark(g, x + r * 1.15, top - r * 1.35, r * 0.9, 0xfff36a);
  }
  // v95: Helium art. A round shiny balloon of radius r centred on (x, y), its string running down to (ax, ay).
  const BALLOON_COLS = [0xee7ed8, 0xf6d8ff, 0xffffff];
  function balloon(g, x, y, r, col, ax, ay) {
    const ky = y + r * 1.08, mx = (x + ax) / 2 + (ax >= x ? -1 : 1) * r * 0.25, my = (ky + ay) / 2;
    g.lineStyle(Math.max(1, r * 0.13), 0x6a4a7a, 0.95);
    g.lineBetween(x, ky, mx, my); g.lineBetween(mx, my, ax, ay);
    const o = Math.max(1, r * 0.13);
    g.fillStyle(0x6a4a7a, 1); g.fillEllipse(x, y, r * 2 + o * 2, r * 2.16 + o * 2);
    g.fillTriangle(x, y + r * 0.9, x - r * 0.34 - o, ky + r * 0.22 + o * 0.5, x + r * 0.34 + o, ky + r * 0.22 + o * 0.5);   // knot
    g.fillStyle(col, 1); g.fillEllipse(x, y, r * 2, r * 2.16);
    g.fillTriangle(x, y + r * 0.9, x - r * 0.28, ky + r * 0.2, x + r * 0.28, ky + r * 0.2);
    g.lineStyle(Math.max(1, r * 0.2), col === 0xffffff ? 0xe6b8ee : 0xffffff, col === 0xffffff ? 1 : 0.55);
    g.beginPath(); g.arc(x, y, r * 0.7, Math.PI * 0.08, Math.PI * 0.44, false); g.strokePath();      // bounce light
    g.fillStyle(0xffffff, 1); g.fillEllipse(x - r * 0.36, y - r * 0.44, r * 0.5, r * 0.66);
    g.fillCircle(x - r * 0.52, y + r * 0.04, r * 0.11);
  }
  // A gold mooring ring on (x, y) holding three balloons; s is about half the width of the bunch.
  function balloonBunch(g, x, y, s) {
    [[-0.52, -1.3, 0.46, 2], [0.52, -1.5, 0.46, 1], [0, -2.15, 0.68, 0]]
      .forEach(b => balloon(g, x + b[0] * s, y + b[1] * s, b[2] * s, BALLOON_COLS[b[3]], x, y));
    g.fillStyle(0x8a5a1e, 1); g.fillCircle(x, y, s * 0.24 + 1);
    g.fillStyle(0xf0b63c, 1); g.fillCircle(x, y, s * 0.24);
    g.fillStyle(0xffeaa8, 1); g.fillCircle(x - s * 0.07, y - s * 0.07, s * 0.1);
  }
  // A small balloon adrift: [x, y, radius, colour index], its loose string trailing below.
  function drifter(g, b) { balloon(g, b[0], b[1], b[2], BALLOON_COLS[b[3]], b[0] + b[2] * 0.4, b[1] + b[2] * 2.5); }

  // Live Wire: bare earth with two sagging black cables, their broken insulation arcing cyan.
  function drawLiveWireTile(g) {
    g.fillStyle(0x3a2c1c, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x8a7048, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x75603e, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
    g.fillStyle(0x5c4a30, 1); [[10, 24, 2], [38, 22, 2.4], [25, 9, 1.6], [22, 39, 2], [8, 11, 1.2], [41, 41, 1.3]].forEach(p => g.fillCircle(p[0], p[1], p[2]));
    const wires = [
      [[3, 11], [11, 17], [18, 23], [24, 26], [31, 31], [38, 38], [45, 40]],
      [[44, 9], [36, 13], [30, 20], [24, 26], [16, 30], [11, 37], [3, 40]]
    ];
    wires.forEach(w => {
      strokeRun(g, w, 6, 0x0c1020);
      strokeRun(g, w, 3.4, 0x2a3048);
      strokeRun(g, w, 1.2, 0x7df9ff);
    });
    g.fillStyle(0x7df9ff, 0.35); g.fillCircle(24, 26, 10);
    zap(g, 24, 26, 25, 7, 4, 2.6, 1.2, 0x1a7a9a, 0x7df9ff);
    zap(g, 24, 26, 41, 26, 4, 2.4, 1.2, 0x1a7a9a, 0x7df9ff);
    zap(g, 24, 26, 25, 42, 3, 2.2, 1.1, 0x1a7a9a, 0x7df9ff);
    zap(g, 24, 26, 7, 25, 4, 2.4, 1.2, 0x1a7a9a, 0x7df9ff);
    spark(g, 24, 26, 8, 0x7df9ff); spark(g, 24, 26, 5);
    spark(g, 11, 17, 3.5); spark(g, 36, 13, 3, 0x7df9ff); spark(g, 38, 38, 3.5); spark(g, 11, 37, 3, 0x7df9ff);
  }
  // Thunder trap: riveted steel plate, four electrodes charging a low storm cloud.
  function drawThunderTile(g) {
    g.fillStyle(0x12152a, 1); g.fillRoundedRect(1, 2, 46, 44, 9);
    g.fillStyle(0x5c6486, 1); g.fillRoundedRect(3, 4, 42, 40, 7);
    g.fillStyle(0x333a5c, 1); g.fillRoundedRect(6, 7, 36, 33, 5);
    g.lineStyle(1.5, 0xffd84a, 0.9); g.strokeCircle(24, 25, 15.5);
    [[9, 10], [39, 10], [9, 37], [39, 37]].forEach(p => {
      zap(g, p[0], p[1], 24 + (p[0] - 24) * 0.3, 24 + (p[1] - 24) * 0.3, 4, 2.4, 1.3);
      g.fillStyle(0x10121f, 1); g.fillCircle(p[0], p[1], 3.6);
      g.fillStyle(0xffd84a, 1); g.fillCircle(p[0], p[1], 2.4);
      g.fillStyle(0xffffff, 1); g.fillCircle(p[0] - 0.7, p[1] - 0.7, 0.9);
    });
    stormCloud(g, 23, 22, 1.15);
    bolt(g, 25, 31, 17);
    spark(g, 13, 24, 3, 0xfff36a); spark(g, 37, 27, 3.4, 0xfff36a);
  }
  // Electrified Pond: dark water in a rocky bank, crackling with cyan arcs.
  function drawPondTile(g) {
    const rim = [[3, 15], [10, 5], [21, 6], [31, 2], [42, 8], [46, 20], [43, 30], [46, 39], [36, 45], [25, 42], [12, 46], [3, 37], [5, 26]];
    const inner = k => rim.map(p => [24 + (p[0] - 24) * k, 24 + (p[1] - 24) * k]);
    polyFill(g, rim, 0x23262f);
    polyFill(g, inner(0.92), 0x6e7080);
    polyFill(g, inner(0.8), 0x0a1a4a);
    polyFill(g, inner(0.68), 0x14367e);
    g.fillStyle(0x1e52b0, 1); g.fillEllipse(23, 25, 24, 19);
    g.lineStyle(1, 0x3fb8ff, 0.8); g.strokeEllipse(23, 25, 24, 17); g.strokeEllipse(23, 25, 12, 8);
    zap(g, 10, 17, 37, 33, 7, 3.4, 1.4, 0x3fb8ff, 0xf0ffff);
    zap(g, 35, 12, 14, 36, 6, 2.8, 1.1, 0x3fb8ff, 0xf0ffff);
    zap(g, 23, 24, 40, 22, 4, 2.4, 0.9, 0x3fb8ff, 0xf0ffff);
    spark(g, 10, 17, 4.5); spark(g, 37, 33, 4.5); spark(g, 35, 12, 3.5, 0xfff36a); spark(g, 14, 36, 3.5, 0xfff36a); spark(g, 40, 22, 2.8);
  }
  // Lightning trap: scorched earth, glowing cracks, a copper rod taking a bolt.
  function drawLightningTile(g) {
    g.fillStyle(0x2a1a10, 1); g.fillRoundedRect(1, 2, 46, 44, 13);
    g.fillStyle(0x6a4a2c, 1); g.fillRoundedRect(3, 4, 42, 40, 11);
    g.fillStyle(0x3a281a, 1); g.fillEllipse(24, 27, 39, 33);
    g.fillStyle(0x170f0a, 1); g.fillEllipse(24, 32, 29, 21);
    [[5, 24], [11, 42], [24, 44], [40, 40], [44, 25], [38, 14], [8, 12]].forEach(p => {
      zap(g, 24, 33, p[0], p[1], 4, 2, 1, 0x1a0c04, 0xff8a1a);
    });
    g.fillStyle(0x10121f, 1); g.fillEllipse(24, 37, 17, 8);
    g.fillStyle(0x8a8ea0, 1); g.fillEllipse(24, 36, 14, 5);
    g.fillStyle(0x10121f, 1); g.fillRect(21.5, 17, 5, 19);
    g.fillStyle(0xd8842a, 1); g.fillRect(22.5, 17, 3, 18);
    g.fillStyle(0xfff27a, 0.35); g.fillCircle(24, 18, 9);
    bolt(g, 24, 10, 19, 0xfff27a, 0x1a0c04);
    g.fillStyle(0xffffff, 1); g.fillCircle(23.5, 19, 3);
    spark(g, 14, 20, 4, 0xfff27a); spark(g, 35, 22, 3.5, 0xfff27a);
  }
  // Red horseshoe magnet, arms pointing down, centre (x, y), outer radius r.
  function horseshoe(g, x, y, r) {
    const shape = (e) => {
      const o = r + e, i = r * 0.46 - e, leg = r * 0.95 + e, pts = [];
      for (let k = 0; k <= 12; k++) { const a = Math.PI + k * Math.PI / 12; pts.push([x + Math.cos(a) * o, y + Math.sin(a) * o]); }
      pts.push([x + o, y + leg], [x + i, y + leg]);
      for (let k = 12; k >= 0; k--) { const a = Math.PI + k * Math.PI / 12; pts.push([x + Math.cos(a) * i, y + Math.sin(a) * i]); }
      pts.push([x - i, y + leg], [x - o, y + leg]);
      return pts;
    };
    polyFill(g, shape(1.4), 0x2a060c);
    polyFill(g, shape(0), 0xe0283c);
    g.lineStyle(Math.max(1, r * 0.16), 0xff8a94, 1);
    g.beginPath(); g.arc(x, y, r * 0.8, Math.PI * 1.02, Math.PI * 1.55); g.strokePath();
    [-1, 1].forEach(s => {
      const lx = s < 0 ? x - r : x + r * 0.46;
      g.fillStyle(0x3a3e4b, 1); g.fillRect(lx, y + r * 0.52, r * 0.54, r * 0.43);
      g.fillStyle(0xe8ecf6, 1); g.fillRect(lx + 0.5, y + r * 0.52, r * 0.54 - 1, r * 0.34);
    });
  }
  function drawMagnetismTile(g) {
    g.fillStyle(0x1c0a16, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x4a1e34, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x321426, 1); g.fillRoundedRect(6, 7, 36, 33, 8);
    // field lines looping from pole to pole
    g.lineStyle(1.3, 0xff9aa8, 0.95);
    [[12, 11], [18, 17], [21.5, 21]].forEach(([rx, ry]) => {
      [-1, 1].forEach(s => {
        const pts = [];
        for (let k = 0; k <= 16; k++) {
          const a = -Math.PI / 2 + k * Math.PI / 16;
          pts.push([24 + s * (6 + Math.cos(a) * (rx - 4)), 26 + Math.sin(a) * ry]);
        }
        strokeRun(g, pts.filter(p => p[1] > 5 && p[1] < 42 && p[0] > 4 && p[0] < 44), 1.2, 0xff8a9a, 0.85);
      });
    });
    horseshoe(g, 24, 22, 12);
    // iron filings being dragged in
    g.fillStyle(0xe8ecf6, 1);
    [[10, 41, 6, -4], [24, 43, 0, -5], [38, 41, -6, -4]].forEach(([x, y, dx, dy]) => {
      g.lineStyle(1.6, 0xe8ecf6, 1); g.lineBetween(x, y, x + dx * 0.7, y + dy * 0.7);
      g.fillCircle(x + dx * 0.7, y + dy * 0.7, 1.5);
    });
  }
  // Thunder Mage Tower: a storm drum wound in copper, a thundercloud above.
  function drawThunderTower(g, col) {
    plinth(g, col);
    g.fillStyle(0x10121f, 1); g.fillRoundedRect(11, 16, 26, 15, 4);
    g.fillStyle(0x4a5282, 1); g.fillRoundedRect(12, 17, 24, 13, 3);
    g.lineStyle(1.2, 0xe89a3a, 1);
    for (let x = 13; x < 35; x += 5.5) { g.lineBetween(x, 18, x + 2.7, 29); g.lineBetween(x + 2.7, 29, x + 5.5, 18); }
    g.fillStyle(0x10121f, 1); g.fillEllipse(24, 17, 27, 7);
    g.fillStyle(0xf0e6c0, 1); g.fillEllipse(24, 16.5, 23, 5);
    g.fillStyle(col, 1); g.fillRect(12, 28.5, 24, 2);
    bolt(g, 9, 19, 12); bolt(g, 39, 19, 12);
    g.fillStyle(col, 0.28); g.fillCircle(24, 9, 14);
    stormCloud(g, 23.5, 9, 1.05);
    bolt(g, 24.5, 13, 11);
    spark(g, 8, 6, 3.5, 0xfff36a); spark(g, 40, 7, 3, 0xfff36a);
  }
  // Lightning Mage Tower: a tall copper-ringed rod struck by a great bolt.
  function drawLightningTower(g, col) {
    plinth(g, col);
    polyFill(g, [[13, 31], [20, 18], [28, 18], [35, 31]], 0x1c2036);
    polyFill(g, [[15, 30], [21, 19], [24, 19], [22, 30]], 0x8a90a3);
    polyFill(g, [[22, 30], [24, 19], [27, 19], [33, 30]], 0x5a6080);
    [[28, 16], [24, 12], [20.5, 9]].forEach(([y, w]) => {
      g.fillStyle(0x4a2406, 1); g.fillEllipse(24, y, w + 2, 4.4);
      g.fillStyle(0xf0a040, 1); g.fillEllipse(24, y - 0.5, w, 2.6);
    });
    g.fillStyle(0x10121f, 1); g.fillRect(22, 14, 4, 6);
    g.fillStyle(0xd8dcea, 1); g.fillRect(23, 14, 2, 6);
    g.fillStyle(col, 0.35); g.fillCircle(24, 15, 10);
    zap(g, 23, 15, 7, 23, 4, 2.2, 1.1);
    zap(g, 25, 15, 41, 23, 4, 2.2, 1.1);
    g.fillStyle(0x10121f, 1); g.fillCircle(24, 15, 4.5);
    g.fillStyle(0xfffbd0, 1); g.fillCircle(24, 15, 3.3);
    bolt(g, 25, 7, 15, 0xfff27a);
    spark(g, 12, 9, 4, 0xfff27a); spark(g, 37, 10, 3.5, 0xfff27a);
  }
  function drawThunderProj(g) {
    g.fillStyle(0xffd84a, 0.4); g.fillCircle(7, 7, 7);
    g.fillStyle(0x3a2e00, 1); g.fillCircle(7, 7, 4.6);
    g.fillStyle(0xffd84a, 1); g.fillCircle(7, 7, 3.6);
    spark(g, 7, 7, 6, 0xffffff);
  }
  function drawLightningProj(g) {
    g.fillStyle(0xfff27a, 0.35); g.fillCircle(7, 7, 7);
    bolt(g, 7, 7, 13, 0xfffbd0);
  }
  function drawThunderIcon(g) {
    g.fillStyle(0x2a2408, 1); g.fillCircle(20, 20, 13);
    g.lineStyle(1.5, 0xffd84a, 1); g.strokeCircle(20, 20, 11.5);
    stormCloud(g, 19.5, 17, 0.9);
    bolt(g, 21, 26, 14);
  }
  function drawPondIcon(g) {
    g.fillStyle(0x0a1a4a, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0x1e62c8, 1); g.fillEllipse(20, 27, 23, 11);
    g.lineStyle(1.2, 0xbff0ff, 1); g.strokeEllipse(20, 27, 15, 6);
    bolt(g, 20, 17, 19, 0xbff6ff, 0x0a1a4a);
    spark(g, 11, 24, 3.5); spark(g, 29, 25, 3.5, 0xfff36a);
  }
  function drawLightningIcon(g) {
    g.fillStyle(0x2a1a10, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0xff8a1a, 1); g.fillEllipse(20, 30, 17, 5);
    g.fillStyle(0xfff27a, 1); g.fillEllipse(20, 30, 9, 3);
    bolt(g, 20, 19, 24, 0xfff27a);
  }
  function drawMagnetismIcon(g) {
    g.fillStyle(0x321426, 1); g.fillCircle(20, 20, 13);
    horseshoe(g, 20, 18, 10);
    spark(g, 11, 30, 3, 0xffc0c8); spark(g, 29, 30, 3, 0xffc0c8);
  }
  // Thunder's shock ring, natural radius 100: clear in the middle, jagged arcs on the rim.
  function drawFxThunder(g) {
    g.fillStyle(0xffd84a, 0.05); g.fillCircle(100, 100, 98);
    g.lineStyle(14, 0xffd84a, 0.2); g.strokeCircle(100, 100, 91);
    g.lineStyle(6, 0xffd84a, 0.65); g.strokeCircle(100, 100, 93);
    g.lineStyle(2, 0xfffbe0, 1); g.strokeCircle(100, 100, 93);
    const at = (a, r) => [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, p = at(a, 91), q = at(a + Math.PI / 6, 91);
      zap(g, p[0], p[1], q[0], q[1], 5, 5, 2, 0xc88a10, 0xfff36a);
    }
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + 0.26, p = at(a, 90), q = at(a + 0.1, 58 + (k % 2) * 14);
      zap(g, p[0], p[1], q[0], q[1], 4, 4.5, 1.6, 0xc88a10, 0xfffbd0);
      spark(g, q[0], q[1], 5, 0xffffff);
    }
  }
  // Lightning strike from the sky, 48x160; the bottom centre is the impact point.
  function drawFxLightning(g) {
    const main = [[29, 0], [18, 24], [31, 46], [15, 72], [30, 96], [17, 118], [29, 136], [24, 156]];
    zap(g, 31, 46, 45, 80, 4, 4, 1.6, 0xc8a018, 0xfffbd0);
    zap(g, 15, 72, 3, 108, 4, 4, 1.6, 0xc8a018, 0xfffbd0);
    zap(g, 30, 96, 42, 122, 3, 3, 1.2, 0xc8a018, 0xfffbd0);
    g.fillStyle(0xfff27a, 0.35); g.fillEllipse(24, 153, 46, 14);
    strokeRun(g, main, 13, 0xfff27a, 0.25);
    strokeRun(g, main, 7.5, 0xe8b818);
    strokeRun(g, main, 4.5, 0xfff27a);
    strokeRun(g, main, 2, 0xffffff);
    g.fillStyle(0xfff27a, 1); g.fillEllipse(24, 155, 22, 8);
    g.fillStyle(0xffffff, 1); g.fillEllipse(24, 155, 12, 5);
    spark(g, 24, 149, 11, 0xffffff);
  }
  // Spark: a tiny crackling ball of charge on two quick legs, faces right.
  function drawSparkMinion(g) {
    const O = 0x0e1a48;
    g.fillStyle(0x000000, 0.22); g.fillEllipse(13, 22, 13, 3);
    g.fillStyle(0x7df9ff, 0.22); g.fillCircle(13, 12, 11);
    const spikes = (grow) => {
      const tips = [[21, 12], [19, 6], [14, 1], [11, 6], [3, 4], [6, 10], [0, 13], [6, 15], [4, 21], [11, 18], [15, 21], [18, 17]];
      return tips.map(p => [13 + (p[0] - 13) * grow, 12 + (p[1] - 12) * grow]);
    };
    g.lineStyle(2.6, O, 1); g.lineBetween(11, 17, 8, 22); g.lineBetween(16, 17, 19, 22);
    polyFill(g, spikes(1.12), O);
    polyFill(g, spikes(0.98), 0x3ad8ff);
    g.fillStyle(0xfff36a, 1); g.fillCircle(14, 12, 6.5);
    g.fillStyle(0xfffce0, 1); g.fillCircle(13, 10.5, 3.4);
    g.fillStyle(O, 1); g.fillEllipse(14.5, 11.5, 3.4, 4.4); g.fillEllipse(19, 11.5, 3, 4);
    g.fillStyle(0xffffff, 1); g.fillCircle(15.2, 10.4, 0.9); g.fillCircle(19.5, 10.5, 0.8);
    g.lineStyle(1.1, O, 1); g.lineBetween(14.5, 15.5, 18, 15.2);
    spark(g, 23, 4, 2.8, 0xffffff); spark(g, 2, 8, 2, 0xfff36a);
  }
  // v96: Liquid Helium, Neon, Solar Flare and the Zeppelin.
  // Soft puffs of cold vapour: [x, y, r].
  function coldMist(g, puffs, a) {
    g.fillStyle(0xbfe6ff, a * 0.55); puffs.forEach(p => g.fillCircle(p[0], p[1], p[2] * 1.35));
    g.fillStyle(0xf4fcff, a); puffs.forEach(p => g.fillCircle(p[0], p[1], p[2]));
  }
  function icicle(g, x, y, w, h) {
    g.fillStyle(0x5a9ac8, 1); g.fillTriangle(x - w - 0.8, y, x + w + 0.8, y, x, y + h + 1.2);
    g.fillStyle(0xeefaff, 1); g.fillTriangle(x - w, y, x + w, y, x, y + h);
  }
  // Liquid Helium Mage Tower: a silver cryo flask, its cold vapour pouring down over the plinth.
  function drawLiquidHeliumTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.25); g.fillCircle(24, 17, 19);
    g.fillStyle(0x1c3a54, 1); g.fillRoundedRect(12, 10, 24, 22, 9); g.fillRoundedRect(19, 4, 10, 9, 2);   // flask and neck
    g.fillStyle(0x9ab2c8, 1); g.fillRoundedRect(13.5, 11.5, 21, 19, 8); g.fillRect(20.5, 7, 7, 5);
    g.fillStyle(0xe4eef8, 1); g.fillRoundedRect(15.5, 12.5, 6, 16, 3);
    g.fillStyle(0x12304c, 1); g.fillRoundedRect(20, 15, 11, 13, 4);                  // gauge window
    g.fillStyle(col, 1); g.fillRoundedRect(21, 20, 9, 7, 3);
    g.fillStyle(0xffffff, 1); g.fillRect(22, 20, 7, 1.4); g.fillCircle(24, 23.5, 1); g.fillCircle(27.5, 25, 0.8);
    g.fillStyle(0x1c3a54, 1); g.fillRoundedRect(16, 1, 16, 5, 2);                    // lid
    g.fillStyle(0xc8d8e8, 1); g.fillRoundedRect(17, 2, 14, 2.6, 1);
    icicle(g, 14.5, 28, 2, 7); icicle(g, 33.5, 28, 2, 8); icicle(g, 18, 5.5, 1.4, 4.5);
    // vapour pouring from under the lid, down both sides and pooling at the foot
    [-1, 1].forEach(d => {
      const run = [[6, 5], [11, 8], [15, 14], [16, 22], [18, 30], [17, 36]].map(q => [24 + d * q[0], q[1]]);
      strokeRun(g, run, 7, col, 0.3);
      strokeRun(g, run, 3.6, 0xf4fcff, 0.75);
    });
    coldMist(g, [[7, 37, 3.2], [12, 39, 3.8], [18, 38, 2.6]], 0.6);
    coldMist(g, [[30, 38, 2.6], [36, 39, 3.8], [41, 37, 3]], 0.6);
    spark(g, 40, 6, 3.4, 0xffffff); spark(g, 6, 5, 2.6, col); spark(g, 25, 34, 3, 0xffffff);
  }
  // Freezing Pool: pale blue liquid in a jagged ice rim, cold mist drifting over it.
  function drawLiquidHeliumTile(g) {
    const rim = [[2, 16], [8, 9], [11, 2], [18, 7], [27, 2], [32, 8], [42, 5], [41, 14], [47, 22], [42, 29], [46, 39], [36, 38], [30, 46], [22, 41], [12, 45], [11, 37], [2, 34], [6, 26]];
    const inner = k => rim.map(p => [24 + (p[0] - 24) * k, 24 + (p[1] - 24) * k]);
    polyFill(g, rim, 0x3a6a96);
    polyFill(g, inner(0.92), 0xeefaff);
    g.fillStyle(0x5a8ab8, 1); g.fillEllipse(24, 24.5, 33, 30);
    g.fillStyle(0x8ac8f0, 1); g.fillEllipse(24, 25, 31, 27);
    g.fillStyle(0xbfe6ff, 1); g.fillEllipse(23, 26, 25, 21);
    g.lineStyle(1.1, 0xffffff, 0.95); g.strokeEllipse(20, 29, 13, 7); g.strokeEllipse(29, 20, 10, 5.5);
    g.lineStyle(1, 0x4a86b8, 0.9);
    [[[7, 13], [13, 14], [16, 19]], [[41, 34], [35, 32], [33, 27]], [[39, 11], [35, 15]]].forEach(c => {
      for (let i = 1; i < c.length; i++) g.lineBetween(c[i - 1][0], c[i - 1][1], c[i][0], c[i][1]);
    });
    g.fillStyle(0xffffff, 1); [[17, 21, 1.4], [31, 31, 1.7], [26, 27, 0.9]].forEach(p => g.fillCircle(p[0], p[1], p[2]));   // boiling cold
    coldMist(g, [[9, 31, 3.4], [14, 33, 4], [19, 32, 2.8]], 0.75);
    coldMist(g, [[29, 13, 2.8], [34, 12, 4], [39, 15, 3]], 0.75);
    spark(g, 12, 10, 4.5, 0xffffff); spark(g, 38, 40, 4, 0xffffff); spark(g, 24, 17, 3, 0xffffff);
  }
  function drawLiquidHeliumProj(g) {
    g.fillStyle(0xbfe6ff, 0.4); g.fillCircle(7, 7, 7);
    polyFill(g, [[7, 0], [11.5, 7], [7, 14], [2.5, 7]], 0x2a5a8a);
    polyFill(g, [[7, 1.5], [10.3, 7], [7, 12.5], [3.7, 7]], 0xbfe6ff);
    polyFill(g, [[7, 1.5], [7, 12.5], [3.7, 7]], 0xf4fcff);
    spark(g, 7, 7, 5, 0xffffff);
  }
  function drawLiquidHeliumIcon(g) {
    g.fillStyle(0x12304c, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0xbfe6ff, 1); g.fillCircle(20, 22, 6.5); g.fillTriangle(14, 20, 26, 20, 20, 8);
    g.fillStyle(0xffffff, 1); g.fillCircle(18, 21, 2.2);
    coldMist(g, [[11, 28, 2.8], [16, 30, 3.4], [22, 29, 3], [27, 31, 2.8]], 0.9);
    spark(g, 29, 13, 3.5, 0xffffff);
  }
  // A lit glass tube along pts: halo, coloured glass and a white-hot core.
  function neonTube(g, pts, col, w) {
    strokeRun(g, pts, w * 2.8, col, 0.22);
    strokeRun(g, pts, w, col);
    strokeRun(g, pts, w * 0.36, mixColor(col, 0xffffff, 0.8));
  }
  const NEON_CYAN = 0x46f0ff;
  const starRun = (cx, cy, ro, ri) => {
    const p = [];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return p;
  };
  // Neon Sign block: a lit board standing on two iron legs in a heavy footing.
  function drawNeonTile(g, col) {
    g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 43, 42, 8);
    g.fillStyle(0x2a2238, 1); g.fillRoundedRect(6, 35, 36, 11, 3);                 // footing
    g.fillStyle(0x6a6284, 1); g.fillRoundedRect(7, 35, 34, 7, 3);
    g.fillStyle(col, 0.35); g.fillEllipse(24, 37, 28, 4);                          // light spilled on it
    g.fillStyle(0x15101f, 1); g.fillRect(11, 28, 5, 9); g.fillRect(32, 28, 5, 9);  // legs
    g.fillStyle(0x8a82a4, 1); g.fillRect(12.5, 28, 1.6, 8); g.fillRect(33.5, 28, 1.6, 8);
    g.fillStyle(col, 0.18); g.fillRoundedRect(0, 0, 48, 35, 10);                   // glow round the board
    g.fillStyle(0x15101f, 1); g.fillRoundedRect(3, 2, 42, 30, 6);
    g.fillStyle(0x34204a, 1); g.fillRoundedRect(5, 4, 38, 26, 5);
    neonTube(g, [[8, 7], [40, 7], [40, 27], [8, 27], [8, 7]], NEON_CYAN, 1.8);
    neonTube(g, starRun(24, 17.8, 10.5, 4.6), col, 2.4);
    neonTube(g, [[11, 13], [15, 17], [11, 21]], col, 1.5);
    neonTube(g, [[37, 13], [33, 17], [37, 21]], col, 1.5);
    g.fillStyle(0xc4bcdc, 1); [[4.8, 3.8], [43.2, 3.8], [4.8, 30.2], [43.2, 30.2]].forEach(p => g.fillCircle(p[0], p[1], 1.2));
    spark(g, 40, 7, 4, 0xffffff); spark(g, 13, 27, 2.6, 0xffffff);
  }
  function drawNeonIcon(g, col) {
    g.fillStyle(0x22123a, 1); g.fillCircle(20, 20, 13);
    neonTube(g, [[12, 29], [16, 32], [24, 32], [28, 29]], NEON_CYAN, 1.8);
    neonTube(g, starRun(20, 19, 10.5, 4.6), col, 2.4);
  }
  const SUN = 0xffb02e;
  // Tapered tongue of flame from radius r0 to r1 at angle a, its tip leaning by lean radians.
  function tongue(g, x, y, a, r0, r1, half, lean, col, alpha) {
    const at = (t, r) => [x + Math.cos(t) * r, y + Math.sin(t) * r];
    const mid = r0 + (r1 - r0) * 0.5;
    polyFill(g, [at(a - half, r0), at(a - half * 0.35 + lean * 0.3, mid), at(a + lean, r1), at(a + half * 0.55 + lean * 0.35, mid), at(a + half, r0)], col, alpha);
  }
  // A small burning sun of radius r, ringed with flames.
  function sunBall(g, x, y, r, col) {
    for (let k = 0; k < 9; k++) tongue(g, x, y, k * Math.PI * 2 / 9 - 0.2, r * 0.8, r * (k % 2 ? 1.5 : 1.75), 0.34, 0.3, 0xe8501a);
    for (let k = 0; k < 9; k++) tongue(g, x, y, k * Math.PI * 2 / 9 - 0.16, r * 0.8, r * (k % 2 ? 1.22 : 1.42), 0.24, 0.22, col);
    g.fillStyle(0xc8400e, 1); g.fillCircle(x, y, r + 1);
    g.fillStyle(col, 1); g.fillCircle(x, y, r);
    g.fillStyle(0xffd860, 1); g.fillCircle(x - r * 0.1, y - r * 0.1, r * 0.72);
    g.fillStyle(0xfff6c8, 1); g.fillCircle(x - r * 0.22, y - r * 0.22, r * 0.36);
    g.fillStyle(0xe8701a, 1); g.fillCircle(x + r * 0.4, y + r * 0.34, r * 0.14); g.fillCircle(x - r * 0.45, y + r * 0.38, r * 0.1);
  }
  // Solar Flare Mage Tower: a sun caged between two black iron horns.
  function drawSolarFlareTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.22); g.fillCircle(24, 15, 20);
    sunBall(g, 24, 15, 8.5, col);
    const horn = [[17, 32], [7, 25], [6, 15], [12, 5], [11, 14], [13, 22], [21, 27]];
    const other = horn.map(p => [48 - p[0], p[1]]);
    [horn, other].forEach(h => { polyFill(g, h, 0x2a2030); polyLine(g, h, 0x0e0a14, 1.4); });
    g.lineStyle(1.4, 0x8a7a90, 1); g.lineBetween(8, 22, 8, 15); g.lineBetween(40, 22, 40, 15);
    g.fillStyle(0x0e0a14, 1); g.fillRoundedRect(15, 25, 18, 8, 3);                 // cradle
    g.fillStyle(0x4a3c52, 1); g.fillRoundedRect(16, 26, 16, 5, 2);
    g.fillStyle(0xffd860, 1); g.fillRect(19, 28, 10, 1.6);
    // a prominence looping off the sun
    g.lineStyle(2, 0xff7a1a, 1); g.beginPath(); g.arc(32, 7, 5, Math.PI * 1.05, Math.PI * 2.3); g.strokePath();
    g.lineStyle(0.9, 0xffe8a0, 1); g.beginPath(); g.arc(32, 7, 5, Math.PI * 1.05, Math.PI * 2.3); g.strokePath();
    g.fillStyle(0xffd860, 1); g.fillRect(7, 2, 1.8, 1.8); g.fillRect(43, 8, 1.6, 1.6); g.fillRect(16, 1, 1.4, 1.4);
  }
  // Solar Flare trap: a smouldering sun disc bolted into scorched ground.
  function drawSolarFlareTile(g) {
    g.fillStyle(0x24140c, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x5a3a24, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0x24160f, 1); g.fillEllipse(24, 25, 42, 39);
    [[4, 10], [6, 41], [25, 45], [43, 38], [44, 11], [24, 3]].forEach(p => zap(g, 24, 25, p[0], p[1], 4, 1.8, 0.9, 0x180c04, 0xff7a1a));
    g.fillStyle(0x0e0a10, 1); g.fillCircle(24, 25, 18);                           // iron rim
    g.fillStyle(0x62505c, 1); g.fillCircle(24, 24.5, 17);
    g.fillStyle(0x180c08, 1); g.fillCircle(24, 25, 13.5);
    for (let k = 0; k < 8; k++) tongue(g, 24, 25, k * Math.PI / 4, 6, 13, 0.32, 0.35, 0xe8601a);
    g.fillStyle(0xc8400e, 1); g.fillCircle(24, 25, 8.5);
    g.fillStyle(SUN, 1); g.fillCircle(24, 25, 7.2);
    g.fillStyle(0xffe070, 1); g.fillCircle(23, 24, 4.4);
    g.fillStyle(0xfffbe0, 1); g.fillCircle(22.4, 23.4, 2);
    [0, 1, 2, 3].forEach(i => {                                                     // clamps holding it down
      const a = Math.PI / 4 + i * Math.PI / 2, x = 24 + Math.cos(a) * 16, y = 24.5 + Math.sin(a) * 16;
      g.fillStyle(0x0e0a10, 1); g.fillCircle(x, y, 4.4);
      g.fillStyle(0xffd23a, 1); g.fillCircle(x, y, 3.1);
      g.fillStyle(0x2a2030, 1); g.fillCircle(x, y, 1.2);
    });
    g.fillStyle(0x8a7a80, 0.5); [[11, 13, 2.6], [14, 8, 2], [37, 7, 2.4]].forEach(p => g.fillCircle(p[0], p[1], p[2]));   // smoke
    g.fillStyle(0xffd860, 1); g.fillRect(34, 12, 1.8, 1.8); g.fillRect(9, 31, 1.6, 1.6); g.fillRect(39, 29, 1.4, 1.4);
  }
  function drawSolarFlareProj(g) {
    g.fillStyle(0xff7a1a, 0.4); g.fillCircle(7, 7, 7);
    for (let k = 0; k < 6; k++) tongue(g, 7, 7, k * Math.PI / 3, 3, 7, 0.45, 0.3, 0xe8601a);
    g.fillStyle(SUN, 1); g.fillCircle(7, 7, 4.2);
    g.fillStyle(0xffe070, 1); g.fillCircle(6.5, 6.5, 2.8);
    g.fillStyle(0xffffff, 1); g.fillCircle(6, 6, 1.3);
  }
  function drawSolarFlareIcon(g) {
    g.fillStyle(0x2a1408, 1); g.fillCircle(20, 20, 13);
    sunBall(g, 20, 20, 7.5, SUN);
  }
  // Solar Flare's burst, natural radius 100: clear in the middle, tongues of flame on a fiery rim.
  function drawFxSolarFlare(g) {
    g.fillStyle(0xff7a1a, 0.07); g.fillCircle(100, 100, 98);
    g.lineStyle(18, 0xff5a10, 0.22); g.strokeCircle(100, 100, 87);
    g.lineStyle(9, 0xff7a1a, 0.6); g.strokeCircle(100, 100, 85);
    g.lineStyle(4, SUN, 0.95); g.strokeCircle(100, 100, 85);
    g.lineStyle(1.8, 0xfff6c8, 1); g.strokeCircle(100, 100, 84);
    for (let k = 0; k < 18; k++) {
      const a = k * Math.PI / 9, out = k % 2 ? 96 : 99.5;
      tongue(g, 100, 100, a, 84, out, 0.14, 0.16, 0xff5a10, 0.95);
      tongue(g, 100, 100, a + 0.01, 84, out - 4, 0.08, 0.11, 0xffd860);
    }
    for (let k = 0; k < 9; k++) {
      const a = k * Math.PI * 2 / 9 + 0.15;
      tongue(g, 100, 100, a, 84, k % 2 ? 46 : 60, 0.12, 0.3, 0xff7a1a, 0.75);
      tongue(g, 100, 100, a, 84, k % 2 ? 60 : 70, 0.06, 0.18, 0xffe070, 0.9);
      spark(g, 100 + Math.cos(a + 0.35) * 70, 100 + Math.sin(a + 0.35) * 70, 5, 0xfff6c8);
    }
  }
  // Zeppelin: a long armoured airship, faces right. Lilac hull, gold bands, gondola and a tail propeller.
  function drawZeppelin(g) {
    const O = 0x3a1e4a, GOLD = 0xf0b63c, GOLD_DK = 0x8a5a1e;
    const cx = 39, cy = 22, rx = 32, ry = 17;
    g.fillStyle(0xf6d8ff, 0.16); g.fillEllipse(cx, cy, 74, 43);
    const fin = pts => { polyFill(g, pts, 0xa868b8); polyLine(g, pts, O, 2); };
    fin([[18, 14], [2, 1], [9, 1], [29, 8]]); fin([[18, 30], [2, 43], [9, 43], [29, 36]]);
    g.lineStyle(2, GOLD, 1); g.lineBetween(5, 3, 20, 12); g.lineBetween(5, 41, 20, 32);
    g.fillStyle(O, 1); g.fillEllipse(cx, cy, rx * 2 + 4, ry * 2 + 4);
    g.fillStyle(0xc898dc, 1); g.fillEllipse(cx, cy, rx * 2, ry * 2);
    g.fillStyle(0xe6c4f4, 1); g.fillEllipse(cx + 1, cy - 2.5, rx * 2 - 6, ry * 2 - 8);
    g.fillStyle(0xf8e8ff, 1); g.fillEllipse(cx + 3, cy - 8, 40, 9);
    // gold bands bent round the hull
    [-19, -5, 9].forEach(dx => {
      const pts = [], h = ry * Math.sqrt(1 - (dx * dx) / (rx * rx));
      for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 10; pts.push([cx + dx + Math.cos(t) * 3.5, cy + Math.sin(t) * (h - 0.5)]); }
      strokeRun(g, pts, 3.6, GOLD_DK); strokeRun(g, pts, 2.2, GOLD);
    });
    g.fillStyle(0xffffff, 0.85); g.fillEllipse(28, 11, 13, 3.6);
    // small tail plane in front of the hull
    const mid = [[14, 22], [2, 19], [2, 26]];
    polyFill(g, mid, 0x8a4a9a); polyLine(g, mid, O, 1.6);
    // face: gold brow plate, fierce eyes and a grin at the nose
    g.fillStyle(0xffffff, 1); g.fillEllipse(55.5, 20, 7.5, 8.5); g.fillEllipse(65.5, 20, 6, 8);
    g.fillStyle(0x2a0c3a, 1); g.fillCircle(57, 21, 2.4); g.fillCircle(66.5, 21, 2.1);
    g.fillStyle(0xffffff, 1); g.fillCircle(57.8, 20, 0.8); g.fillCircle(67.2, 20, 0.7);
    g.lineStyle(2.4, O, 1); g.lineBetween(51, 13.5, 59.5, 17); g.lineBetween(69.5, 14, 62.5, 17);
    const mouth = [[54, 28], [59, 26], [69, 26.5], [66, 32], [58, 33]];               // gritted teeth
    polyFill(g, mouth, 0xffffff); polyLine(g, mouth, O, 1.6);
    g.lineStyle(1.1, O, 1); g.lineBetween(55, 29.6, 68, 29); [59, 63].forEach(x => g.lineBetween(x, 26.5, x, 32.5));
    // gondola
    g.lineStyle(2, O, 1); g.lineBetween(27, 36, 29, 44); g.lineBetween(51, 36, 49, 44); g.lineBetween(39, 39, 39, 44);
    const car = [[22, 42], [56, 42], [51, 52], [27, 52]];
    polyFill(g, car, 0x7a3e6a); polyLine(g, car, O, 2);
    g.fillStyle(GOLD, 1); g.fillRect(23, 42, 32, 2.4); g.fillRect(28, 49.5, 22, 1.8);
    [30, 37, 44].forEach(x => { g.fillStyle(O, 1); g.fillRect(x - 0.8, 44.8, 5.6, 4.4); g.fillStyle(0xffe890, 1); g.fillRect(x, 45.6, 4, 2.8); });
    // propeller on the gondola's stern
    g.lineStyle(2.4, O, 1); g.lineBetween(23, 47, 17, 47);
    g.fillStyle(0xffffff, 0.3); g.fillEllipse(16, 47, 5, 15);
    g.fillStyle(O, 1); g.fillEllipse(16, 43, 4.4, 8); g.fillEllipse(16, 51, 4.4, 8);
    g.fillStyle(0xf6e4c0, 1); g.fillEllipse(16, 43, 2.4, 6); g.fillEllipse(16, 51, 2.4, 6);
    g.fillStyle(GOLD, 1); g.fillCircle(16.5, 47, 2);
  }

  // A Conduit turned wind turbine: same footing, white mast, three blades and a teal power light.
  function drawWindTurbine(g) {
    g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 42, 36, 9);
    g.fillStyle(0x4a4f5e, 1); g.fillRoundedRect(9, 35, 30, 9, 3);
    g.fillStyle(0x8a90a3, 1); g.fillRoundedRect(9, 34, 30, 8, 3);
    polyFill(g, [[19, 36], [22.5, 16], [25.5, 16], [29, 36]], 0xe8ecf6);
    polyFill(g, [[24.5, 16], [25.5, 16], [29, 36], [25, 36]], 0xa8b0c4);
    polyLine(g, [[19, 36], [22.5, 16], [25.5, 16], [29, 36]], 0x2a2e3c, 1.2);
    const hx = 24, hy = 17;
    [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].forEach(a => {
      const at = (r, s) => [hx + Math.cos(a) * r - Math.sin(a) * s, hy + Math.sin(a) * r + Math.cos(a) * s];
      const blade = [at(1, -2), at(7, -1.6), at(16.5, 0), at(15, 2.6), at(6, 4.2), at(1, 2)];
      polyFill(g, blade, 0xf6f8ff); polyLine(g, blade, 0x2a2e3c, 1.2);
      polyFill(g, [at(12.5, 0), at(16.2, 0.1), at(15, 2.3), at(12.5, 2.8)], 0x2fc0a8);
    });
    g.fillStyle(0x2a2e3c, 1); g.fillCircle(hx, hy, 3.8);
    g.fillStyle(0xc4cada, 1); g.fillCircle(hx, hy, 2.6);
    g.fillStyle(0x5fe0c8, 0.4); g.fillCircle(24, 37.5, 6);
    g.fillStyle(0x14463f, 1); g.fillCircle(24, 37.5, 3.8);
    g.fillStyle(0x5fe0c8, 1); g.fillCircle(24, 37.5, 2.8);
    g.fillStyle(0xeafffa, 1); g.fillCircle(23.2, 36.7, 1.1);
    g.fillStyle(0x5fe0c8, 1); g.fillRect(12, 37, 4, 2); g.fillRect(32, 37, 4, 2);
  }

  // Level 2 Crafter results (64x64)
  function drawCraftPropellant(g) {
    const O = 0x2a1c10;
    g.fillStyle(0x000000, 0.3); g.fillEllipse(27, 59, 40, 8);
    // rocket flame out of the nozzle, up and to the right
    const flame = [[31, 12], [38, 3], [46, 8], [63, 2], [55, 13], [62, 20], [48, 20], [44, 27], [36, 19]];
    polyFill(g, flame, 0xe8461a); polyLine(g, flame, O, 1.5);
    polyFill(g, [[32, 12], [40, 7], [46, 11], [56, 7], [50, 15], [54, 18], [44, 18], [39, 17]], 0xffa62a);
    polyFill(g, [[32, 12], [40, 10], [48, 11], [42, 14], [40, 16]], 0xfff6b0);
    // can
    g.fillStyle(O, 1); g.fillRoundedRect(11, 19, 32, 41, 8);
    g.fillStyle(0xd8344a, 1); g.fillRoundedRect(13, 21, 28, 37, 6);
    g.fillStyle(0xff6a74, 1); g.fillRoundedRect(16, 23, 7, 33, 3.5);
    g.fillStyle(0xa81c34, 1); g.fillRect(35, 23, 6, 33);
    g.fillStyle(0xfff4dc, 1); g.fillRect(13, 32, 28, 16);
    polyFill(g, [[27, 34], [33, 42], [29, 41], [29, 46], [25, 46], [25, 41], [21, 42]], 0xe8721a);
    g.fillStyle(O, 1); g.fillRoundedRect(16, 14, 22, 9, 4);
    g.fillStyle(0xc4cada, 1); g.fillRoundedRect(18, 16, 18, 6, 3);
    g.fillStyle(O, 1); g.fillRoundedRect(22, 7, 12, 10, 2);
    g.fillStyle(0x8a90a3, 1); g.fillRect(24, 9, 8, 7);
    g.fillStyle(O, 1); g.fillRect(31, 9, 4, 5);
  }
  function drawCraftTurbines(g) {
    const O = 0x1c2030;
    g.fillStyle(0x000000, 0.3); g.fillEllipse(30, 60, 48, 7);
    const mill = (hx, hy, len, turn, foot) => {
      const mast = [[hx - len * 0.17, foot], [hx - 1.5, hy], [hx + 1.5, hy], [hx + len * 0.17, foot]];
      polyFill(g, mast, 0xd8dce8); polyLine(g, mast, O, 1.5);
      for (let k = 0; k < 3; k++) {
        const a = turn + k * Math.PI * 2 / 3;
        const at = (r, s) => [hx + (Math.cos(a) * r - Math.sin(a) * s) * len, hy + (Math.sin(a) * r + Math.cos(a) * s) * len];
        const blade = [at(0.05, -0.11), at(0.45, -0.1), at(1, 0), at(0.9, 0.16), at(0.35, 0.25), at(0.05, 0.12)];
        polyFill(g, blade, 0xf8faff); polyLine(g, blade, O, 1.5);
        polyFill(g, [at(0.74, 0), at(0.97, 0.01), at(0.9, 0.14), at(0.74, 0.17)], 0x2fc0a8);
      }
      g.fillStyle(O, 1); g.fillCircle(hx, hy, len * 0.18 + 1);
      g.fillStyle(0x5fe0c8, 1); g.fillCircle(hx, hy, len * 0.14);
    };
    mill(47, 30, 15, -0.9, 57);
    mill(23, 24, 22, -Math.PI / 2, 59);
    g.lineStyle(2.5, 0xbfeee0, 1);
    [[40, 8, 58], [45, 13, 61], [3, 48, 14]].forEach(([x, y, x2]) => g.lineBetween(x, y, x2, y));
  }
  function drawCraftExtinguisher(g) {
    const O = 0x2a0e10;
    g.fillStyle(0x000000, 0.3); g.fillEllipse(28, 59, 40, 8);
    // foam jet
    [[47, 19, 4], [52, 23, 5.5], [57, 29, 6], [54, 36, 5], [60, 40, 3.5]].forEach(p => {
      g.fillStyle(0x3a8ac8, 1); g.fillCircle(p[0], p[1], p[2] + 1.3);
    });
    [[47, 19, 4], [52, 23, 5.5], [57, 29, 6], [54, 36, 5], [60, 40, 3.5]].forEach(p => {
      g.fillStyle(0xe8f8ff, 1); g.fillCircle(p[0], p[1], p[2]);
    });
    // cylinder
    g.fillStyle(O, 1); g.fillRoundedRect(12, 17, 30, 43, 11);
    g.fillStyle(0xe0242c, 1); g.fillRoundedRect(14, 19, 26, 39, 9);
    g.fillStyle(0xff6a5a, 1); g.fillRoundedRect(17, 23, 6, 31, 3);
    g.fillStyle(0xa8101c, 1); g.fillRect(34, 26, 6, 27);
    g.fillStyle(0xfff4dc, 1); g.fillRoundedRect(17, 33, 20, 15, 2);
    g.fillStyle(0x2a7ad8, 1); g.fillCircle(27, 42, 4); g.fillTriangle(23.3, 40.5, 30.7, 40.5, 27, 34.5);
    // valve, handle and hose
    g.fillStyle(O, 1); g.fillRect(21, 9, 12, 10);
    g.fillStyle(0xc4cada, 1); g.fillRect(23, 11, 8, 8);
    g.lineStyle(5, O, 1); g.lineBetween(17, 6, 34, 9); g.lineBetween(31, 12, 45, 18);
    g.lineStyle(2.5, 0x6c7287, 1); g.lineBetween(18, 6, 33, 9); g.lineBetween(31, 12, 44, 17);
    g.fillStyle(O, 1); g.fillCircle(19, 15, 4);
    g.fillStyle(0xffd34d, 1); g.fillCircle(19, 15, 2.6);
  }
  function drawCraftOvercharge(g) {
    const O = 0x10121f;
    g.fillStyle(0xffd84a, 0.16); g.fillCircle(32, 30, 30);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 44, 7);
    const base = [[14, 60], [20, 48], [44, 48], [50, 60]];
    polyFill(g, base, 0x6d7284); polyLine(g, base, O, 2);
    g.fillStyle(O, 1); g.fillRect(27, 26, 10, 23);
    g.fillStyle(0x8a90a3, 1); g.fillRect(29, 26, 6, 22);
    [[45, 24], [38, 21], [31, 18]].forEach(([y, w]) => {
      g.fillStyle(O, 1); g.fillEllipse(32, y, w + 3, 8);
      g.fillStyle(0xe8721a, 1); g.fillEllipse(32, y, w, 5.5);
      g.fillStyle(0xffd060, 1); g.fillEllipse(32, y - 1, w * 0.75, 2.2);
    });
    [[5, 12], [59, 12], [4, 40], [60, 40]].forEach(p => zap(g, 32, 17, p[0], p[1], 5, 4, 1.6));
    g.fillStyle(O, 1); g.fillCircle(32, 17, 12);
    g.fillStyle(0xffd84a, 1); g.fillCircle(32, 17, 10.5);
    g.fillStyle(0xfffce0, 1); g.fillCircle(32, 17, 6.5);
    bolt(g, 32, 17, 17, 0xff7a1a);
    spark(g, 14, 27, 6, 0xffffff); spark(g, 51, 27, 6, 0xffffff); spark(g, 32, 3, 4, 0xfff36a);
  }
  function drawCraftStarCore(g) {
    g.fillStyle(0x8a6cff, 0.16); g.fillCircle(32, 32, 31);
    const star = (col, long, short, inner) => {
      const pts = [];
      for (let k = 0; k < 16; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 8, r = k % 2 ? inner : (k % 4 ? short : long);
        pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]);
      }
      polyFill(g, pts, col);
    };
    star(0x2a1660, 31, 23, 13); star(0x8a5cf0, 28.5, 20, 11.5);
    // dense core with a tilted ring
    const ring = (from, to) => {
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const a = from + (to - from) * k / 24, x = Math.cos(a) * 25, y = Math.sin(a) * 8.5, t = -0.38;
        pts.push([32 + x * Math.cos(t) - y * Math.sin(t), 32 + x * Math.sin(t) + y * Math.cos(t)]);
      }
      strokeRun(g, pts, 4.6, 0x3a2408); strokeRun(g, pts, 2.4, 0xffd860);
    };
    ring(Math.PI, Math.PI * 2);
    g.fillStyle(0x2a1660, 1); g.fillCircle(32, 32, 15);
    g.fillStyle(0xff9a3a, 1); g.fillCircle(32, 32, 13.5);
    g.fillStyle(0xffd860, 1); g.fillCircle(31, 31, 11);
    g.fillStyle(0xfffbe6, 1); g.fillCircle(29.5, 29.5, 7);
    g.fillStyle(0xffffff, 1); g.fillCircle(28.5, 28.5, 3.5);
    ring(0, Math.PI);
    spark(g, 54, 11, 6); spark(g, 10, 51, 5, 0xbfe4ff); spark(g, 11, 12, 3.5, 0xffd8ff);
  }

  function drawCarnivorousTile(g) {
    g.fillStyle(0x2a1420, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x4a2030, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0x2f5a24, 1); g.fillRoundedRect(5, 6, 38, 34, 11);
    for (let i = 0; i < 18; i++) {
      const x = 7 + (i * 13) % 35, y = 13 + (i * 11) % 30;
      g.fillStyle(i % 3 ? 0x63a032 : 0xa8324a, 1); g.fillTriangle(x - 2, y, x + 2, y, x + (i % 3 - 1) * 3, y - 7);
    }
    flytrap(g, 14, 13, 9, 1); flytrap(g, 33, 21, 10, -1); flytrap(g, 16, 34, 10, 1); flytrap(g, 36, 38, 7, -1);
  }

  // --- v99: Flame, Swelter, Blaze, Scorched Earth, Radiation and the Flicker ------
  // A slim S-shaped lick of flame: foot centre (x, y), half width w, height h, tip swaying by s.
  function lick(g, x, y, w, h, s, col, a) {
    polyFill(g, [[x - w * 0.4, y + w * 0.5], [x - w, y - h * 0.16], [x - w * 0.75, y - h * 0.4], [x - w * 0.1 + s * 0.2, y - h * 0.62],
      [x - w * 0.15 + s * 0.5, y - h * 0.82], [x + s, y - h], [x + w * 0.35 + s * 0.45, y - h * 0.72], [x + w * 0.4 + s * 0.15, y - h * 0.55],
      [x + w, y - h * 0.28], [x + w * 0.85, y], [x + w * 0.4, y + w * 0.5]], col, a);
  }
  // Flame's own three tones: deep orange, Flame gold-orange and a pale heart.
  function flameTuft(g, x, y, w, h, s) {
    lick(g, x, y, w, h, s, 0xe0600e);
    lick(g, x, y, w * 0.68, h * 0.72, s * 0.65, 0xff9f1c);
    lick(g, x, y, w * 0.34, h * 0.4, s * 0.3, 0xfff0a0);
  }
  function drawFlameTile(g) {
    g.fillStyle(0x1a120a, 0.45); g.fillEllipse(24, 27, 46, 40);                  // scorched ground
    g.fillStyle(0x34241a, 0.95); g.fillEllipse(24, 27, 39, 32);
    [[10, 22, 6], [37, 20, 5], [14, 38, 5], [35, 37, 6], [25, 14, 5]].forEach(p => { g.fillStyle(0x34241a, 0.85); g.fillCircle(p[0], p[1], p[2]); });
    g.fillStyle(0xff9f1c, 0.16); g.fillEllipse(24, 29, 32, 22);
    flameTuft(g, 16, 21, 3.6, 13, -3);
    flameTuft(g, 33, 20, 3.4, 12, 3);
    flameTuft(g, 10, 33, 3.2, 11, 2.5);
    flameTuft(g, 25, 31, 4.2, 15, 3.5);
    flameTuft(g, 38, 34, 3.4, 12, -3);
    flameTuft(g, 18, 40, 3, 9, -2);
    flameTuft(g, 31, 41, 2.8, 8, 2);
    g.fillStyle(0xffd060, 1); g.fillRect(9, 15, 1.6, 1.6); g.fillRect(40, 13, 1.6, 1.6); g.fillRect(23, 8, 1.4, 1.4); g.fillRect(42, 25, 1.4, 1.4);
  }
  // Loose licks with no ground, laid over a neighbouring grass cell that is burning.
  function drawFxFlameLick(g) {
    [[13, 24, 3.4, 13, 3], [34, 20, 2.8, 11, -3], [24, 39, 4, 16, -3.5], [38, 40, 2.8, 10, 2.5], [9, 42, 2.4, 8, -2]]
      .forEach(p => {
        g.fillStyle(0xff9f1c, 0.22); g.fillEllipse(p[0], p[1], p[2] * 3.6, p[2] * 1.6);
        flameTuft(g, p[0], p[1], p[2], p[3], p[4]);
      });
    g.fillStyle(0xffd060, 1); g.fillRect(22, 10, 1.6, 1.6); g.fillRect(42, 27, 1.5, 1.5); g.fillRect(5, 30, 1.4, 1.4); g.fillRect(28, 21, 1.3, 1.3);
  }

  // Blaze: a deeper crimson fire with a white-hot heart.
  function blazeTuft(g, x, y, w, h, s) {
    lick(g, x, y, w * 1.16, h * 1.08, s, 0x5a0a04);
    lick(g, x, y, w, h, s, 0xd8200c);
    lick(g, x, y, w * 0.76, h * 0.76, s * 0.7, 0xff3d14);
    lick(g, x, y, w * 0.52, h * 0.54, s * 0.4, 0xffb02e);
    lick(g, x, y, w * 0.26, h * 0.3, s * 0.2, 0xfff6c8);
  }
  function drawBlazeTile(g) {
    g.fillStyle(0xff3d14, 0.22); g.fillCircle(24, 25, 24);
    g.fillStyle(0x140a08, 0.95); g.fillRoundedRect(1, 10, 46, 37, 16);
    g.fillStyle(0x3a120a, 1); g.fillRoundedRect(4, 15, 40, 29, 13);
    g.fillStyle(0xd8200c, 0.9); g.fillEllipse(24, 36, 40, 17);
    blazeTuft(g, 10, 32, 6, 24, -4);
    blazeTuft(g, 38, 31, 6, 25, 4);
    blazeTuft(g, 24, 34, 11, 34, 2);
    blazeTuft(g, 13, 41, 5, 15, -2);
    blazeTuft(g, 35, 41, 5, 16, 2);
    g.fillStyle(0xffb02e, 1); g.fillEllipse(24, 40, 20, 7);
    g.fillStyle(0xfff6c8, 1); g.fillEllipse(24, 40, 10, 4);
    g.fillStyle(0xffd060, 1); g.fillRect(6, 7, 2, 2); g.fillRect(41, 5, 2, 2); g.fillRect(17, 3, 1.8, 1.8); g.fillRect(44, 20, 1.6, 1.6); g.fillRect(2, 24, 1.6, 1.6);
  }
  // Blaze Mage Tower: a black iron furnace keep, twin braziers and a roaring crown of fire.
  function drawBlazeTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.22); g.fillCircle(24, 13, 20);
    blazeTuft(g, 24, 17, 10, 17, 2.5);
    blazeTuft(g, 15, 18, 5, 13, -4);
    blazeTuft(g, 33, 18, 5, 13, 4);
    g.fillStyle(0x140a0a, 1); g.fillRoundedRect(12, 16, 24, 16, 3);
    g.fillStyle(0x3a2628, 1); g.fillRect(13, 18, 22, 12);
    g.fillStyle(0x140a0a, 1); g.fillRect(10, 15, 28, 4);
    g.fillStyle(0x6a484a, 1); g.fillRect(11, 16, 26, 1.5);
    [10, 16, 22.5, 29, 35].forEach(x => { g.fillStyle(0x140a0a, 1); g.fillTriangle(x, 16, x + 3, 16, x + 1.5, 12); });
    g.fillStyle(0x140a0a, 1); g.fillCircle(24, 24, 6.5); g.fillRect(17.5, 24, 13, 8);       // furnace mouth
    g.fillStyle(col, 1); g.fillCircle(24, 24, 4.8); g.fillRect(19.2, 24, 9.6, 7);
    g.fillStyle(0xffb02e, 1); g.fillCircle(24, 26, 3.2);
    g.fillStyle(0xfff6c8, 1); g.fillCircle(24, 28, 2);
    g.lineStyle(1.2, 0x140a0a, 1); g.lineBetween(21.5, 19, 21.5, 31); g.lineBetween(26.5, 19, 26.5, 31);
    [7, 41].forEach((x, i) => {                                                     // side braziers
      blazeTuft(g, x, 24, 3.6, 13, i ? 2.5 : -2.5);
      g.fillStyle(0x140a0a, 1); g.fillTriangle(x - 6, 22, x + 6, 22, x, 31); g.fillRect(x - 1.5, 26, 3, 9);
      g.fillStyle(0x6a484a, 1); g.fillRect(x - 5, 22, 10, 1.6);
    });
  }
  function drawBlazeProj(g) {
    g.fillStyle(0xff3d14, 0.4); g.fillCircle(7, 7, 7);
    for (let k = 0; k < 7; k++) tongue(g, 7, 7, k * Math.PI * 2 / 7, 3, 7, 0.4, 0.4, 0xd8200c);
    g.fillStyle(0xff3d14, 1); g.fillCircle(7, 7, 4.6);
    g.fillStyle(0xffb02e, 1); g.fillCircle(6.6, 6.6, 3);
    g.fillStyle(0xfff6c8, 1); g.fillCircle(6, 6, 1.6);
  }
  function drawBlazeIcon(g) {
    g.fillStyle(0x2a0804, 1); g.fillCircle(20, 20, 13);
    blazeTuft(g, 13.5, 27, 3.6, 13, -3);
    blazeTuft(g, 26.5, 27, 3.6, 13, 3);
    blazeTuft(g, 20, 28, 7, 22, 1.5);
  }

  // Scorched Earth: black cracked ground, the seams between the slabs still glowing.
  function glowSeam(g, pts) {
    [[4.6, 0xb0340c, 0.55], [2.4, 0xff7a1a, 1], [0.9, 0xffe08a, 1]].forEach(s => {
      g.lineStyle(s[0], s[1], s[2]);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokePath();
    });
  }
  function drawScorchedTile(g) {
    g.fillStyle(0x3a2418, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x7a4a32, 1); g.fillRoundedRect(2, 3, 44, 41, 11);
    g.fillStyle(0x1c1410, 1); g.fillRoundedRect(4, 5, 40, 36, 9);
    [[[6, 7], [18, 6], [20, 15], [8, 19]], [[25, 7], [40, 8], [41, 17], [28, 20]], [[7, 25], [17, 22], [21, 33], [9, 38]],
      [[26, 26], [39, 23], [42, 36], [31, 39]]].forEach(p => {
      polyFill(g, p, 0x342620);
      g.lineStyle(1, 0x5a4438, 0.9); g.lineBetween(p[0][0], p[0][1] + 1, p[1][0], p[1][1] + 1);
    });
    glowSeam(g, [[22, 4], [23, 11], [21, 17], [25, 23], [22, 29], [25, 35], [23, 42]]);
    glowSeam(g, [[4, 23], [11, 21], [16, 20], [21, 17]]);
    glowSeam(g, [[25, 23], [31, 21], [37, 20], [44, 21]]);
    glowSeam(g, [[22, 29], [16, 37], [12, 42]]);
    glowSeam(g, [[25, 35], [30, 40]]);
    g.fillStyle(0xffb040, 1); g.fillRect(33, 13, 1.6, 1.6); g.fillRect(12, 31, 1.4, 1.4); g.fillRect(36, 32, 1.4, 1.4);
    g.fillStyle(0x9a8a80, 0.6); g.fillCircle(14, 12, 1.4); g.fillCircle(34, 29, 1.2);
  }
  function drawScorchedIcon(g) {
    g.fillStyle(0x1c1410, 1); g.fillCircle(20, 20, 13);
    glowSeam(g, [[20, 7], [22, 14], [18, 19], [22, 25], [19, 33]]);
    glowSeam(g, [[8, 17], [13, 20], [18, 19]]);
    glowSeam(g, [[22, 25], [27, 22], [32, 24]]);
    glowSeam(g, [[22, 14], [29, 11]]);
  }

  // Radiation: our own three-bladed warning mark, blades of radius r around a dot.
  function trefoil(g, x, y, r, col) {
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + k * Math.PI * 2 / 3, pts = [];
      for (let i = 0; i <= 4; i++) { const t = a - 0.52 + i * 0.26; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
      for (let i = 4; i >= 0; i--) { const t = a - 0.52 + i * 0.26; pts.push([x + Math.cos(t) * r * 0.34, y + Math.sin(t) * r * 0.34]); }
      polyFill(g, pts, col);
    }
    g.fillStyle(col, 1); g.fillCircle(x, y, r * 0.2);
  }
  function drawRadiationTile(g) {
    g.fillStyle(0x1e2a10, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
    g.fillStyle(0x3a4a1a, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
    g.fillStyle(0xa6ff3d, 0.25); g.fillEllipse(24, 25, 40, 36);
    g.fillStyle(0xa6ff3d, 0.35); g.fillEllipse(24, 25, 32, 29);
    g.fillStyle(0x6ac41e, 1); g.fillCircle(24, 25, 13.5);
    g.fillStyle(0xa6ff3d, 1); g.fillCircle(24, 25, 12);
    trefoil(g, 24, 25, 10.5, 0x16200a);
    [[8, 11, 2.6], [39, 10, 2], [10, 37, 2], [39, 38, 2.8], [41, 24, 1.4], [25, 7, 1.5]].forEach(p => {
      g.fillStyle(0xa6ff3d, 0.4); g.fillCircle(p[0], p[1], p[2] * 1.8);
      g.fillStyle(0xe4ffa8, 1); g.fillCircle(p[0], p[1], p[2] * 0.7);
    });
  }
  // Radiation Mage Tower: a glowing rod standing in an open lead frame.
  function drawRadiationTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.16); g.fillCircle(24, 15, 20);
    g.fillStyle(col, 0.22); g.fillCircle(24, 15, 13);
    g.fillStyle(0x2c323c, 1); g.fillRect(9, 7, 6, 23); g.fillRect(33, 7, 6, 23);        // lead posts
    g.fillStyle(0x66707e, 1); g.fillRect(10, 8, 2, 21); g.fillRect(34, 8, 2, 21);
    g.fillStyle(0x16300a, 1); g.fillRoundedRect(18, 2, 12, 27, 6);                      // rod
    g.fillStyle(0x6ac41e, 1); g.fillRoundedRect(19, 3, 10, 25, 5);
    g.fillStyle(col, 1); g.fillRoundedRect(20.5, 4, 7, 23, 3.5);
    g.fillStyle(0xf0ffd0, 1); g.fillRoundedRect(22.5, 6, 3, 19, 1.5);
    [9, 20].forEach(y => {                                                             // clamping rings
      g.fillStyle(0x2c323c, 1); g.fillRect(9, y - 1, 30, 4.5);
      g.fillStyle(0x808a98, 1); g.fillRect(10, y, 28, 1.6);
    });
    g.fillStyle(0x2c323c, 1); g.fillRoundedRect(12, 26, 24, 8, 2);                      // lead base with the mark
    g.fillStyle(0x66707e, 1); g.fillRect(13, 27, 22, 1.6);
    g.fillStyle(col, 1); g.fillCircle(24, 31, 5.2);
    trefoil(g, 24, 31, 4.8, 0x16200a);
    g.fillStyle(0xe4ffa8, 1); g.fillCircle(5, 10, 1.4); g.fillCircle(43, 5, 1.6); g.fillCircle(42, 18, 1); g.fillCircle(15, 2, 1);
  }
  function drawRadiationIcon(g) {
    g.fillStyle(0x16200a, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0xa6ff3d, 1); g.fillCircle(20, 20, 11.5);
    trefoil(g, 20, 20, 10, 0x16200a);
  }
  // Sickly green-yellow haze with drifting particle tracks, faint in the middle.
  function drawFxRadiation(g) {
    g.fillStyle(0xa6ff3d, 0.09); g.fillCircle(64, 64, 62);
    g.fillStyle(0xd8f040, 0.08); g.fillCircle(64, 64, 48);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + 0.15, r = 40 + (i % 3) * 5, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
      g.fillStyle(0x8ad820, 0.13); g.fillCircle(x, y, 14 + (i % 2) * 5);
      g.fillStyle(0xd8f040, 0.14); g.fillCircle(x, y, 8 + (i % 3) * 2);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.5;
      g.lineStyle(2, 0xe4ff80, 0.55);
      g.lineBetween(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30, 64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42);
      g.fillStyle(0xf4ffc0, 0.75); g.fillCircle(64 + Math.cos(a + 0.1) * (50 + i % 2 * 6), 64 + Math.sin(a + 0.1) * (50 + i % 2 * 6), 2.4);
    }
    g.lineStyle(1.5, 0xa6ff3d, 0.4); g.strokeCircle(64, 64, 59);
  }

  // A wavering vertical line of hot air, from (x, y) up by h.
  function heatWave(g, x, y, h, amp, w, col, a) {
    g.lineStyle(w, col, a);
    g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, px = x + Math.sin(t * Math.PI * 3) * amp, py = y - h * t;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.strokePath();
  }
  // Swelter Mage Tower: a fat bronze furnace with a glowing grille, hot air rippling off it.
  function drawSwelterTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.2); g.fillCircle(24, 16, 21);
    [[15, 13, 12], [24, 11, 11], [33, 13, 12]].forEach(p => {
      heatWave(g, p[0], p[1], p[2], 2.6, 3.4, 0xd8702a, 0.55);
      heatWave(g, p[0], p[1], p[2], 2.6, 1.6, 0xfff0c8, 1);
    });
    g.fillStyle(0x4a2410, 1); g.fillCircle(24, 23, 12.5); g.fillRect(11.5, 23, 25, 9);     // domed furnace
    g.fillStyle(0xa8622c, 1); g.fillCircle(24, 23, 11); g.fillRect(13, 23, 22, 7);
    g.fillStyle(0xd8924a, 1); g.fillEllipse(20, 16, 9, 4);
    g.fillStyle(0x4a2410, 1); g.fillCircle(24, 23, 8);                                     // round grille
    g.fillStyle(0xff8a2a, 1); g.fillCircle(24, 23, 6.6);
    g.fillStyle(col, 1); g.fillCircle(24, 23, 5);
    g.fillStyle(0xfff0c8, 1); g.fillCircle(24, 23, 2.6);
    g.lineStyle(1.3, 0x4a2410, 1);
    [-3.4, 0, 3.4].forEach(d => g.lineBetween(17.5, 23 + d, 30.5, 23 + d));
    g.fillStyle(0x4a2410, 1); g.fillRect(9, 29, 30, 4);
    g.fillStyle(0xd8924a, 1); g.fillRect(10, 30, 28, 1.4);
    [8, 40].forEach(x => {                                                               // glowing side pipes
      g.fillStyle(0x4a2410, 1); g.fillRoundedRect(x - 3, 17, 6, 14, 2);
      g.fillStyle(col, 1); g.fillRect(x - 2, 18, 4, 2.4);
    });
  }
  function drawSwelterIcon(g) {
    g.fillStyle(0x3a1c08, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0xffb45a, 1); g.slice(20, 30, 9, Math.PI, Math.PI * 2, false); g.fillPath();
    g.fillStyle(0xfff0c8, 1); g.slice(20, 30, 5, Math.PI, Math.PI * 2, false); g.fillPath();
    [13, 20, 27].forEach((x, i) => heatWave(g, x, 20, i === 1 ? 12 : 10, 2, 2, 0xffd8a0, 1));
  }
  // The heat around a Swelter tower: wavering rings, mostly clear.
  function drawFxSwelter(g) {
    g.fillStyle(0xffb45a, 0.08); g.fillCircle(64, 64, 62);
    const ring = (r, amp, n, ph, w, col, a, from, len) => {
      g.lineStyle(w, col, a);
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const t = from + len * i / 60, rr = r + Math.sin(t * n + ph) * amp;
        const x = 64 + Math.cos(t) * rr, y = 64 + Math.sin(t) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokePath();
    };
    [[58, 2.4, 16, 0, 0.5], [44, 2.6, 12, 1.6, 0.42], [29, 2.2, 9, 3, 0.32]].forEach((s, k) => {
      for (let i = 0; i < 3; i++) {
        const from = k * 0.9 + i * Math.PI * 2 / 3;
        ring(s[0], s[1], s[2], s[3], 6, 0xff8a2a, s[4] * 0.4, from, 1.6);
        ring(s[0], s[1], s[2], s[3], 2.4, 0xffd8a0, s[4] + 0.2, from, 1.6);
      }
    });
  }

  // --- v102: the Blaze Core's four: Firestorm, Mantle Rock, Hellfire, Plasma ----
  // A fire whirlwind: stacked bands from the narrow foot (x, y) up by h, half width w at the top.
  function twister(g, x, y, w, h) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), cx = x + Math.sin(t * 5.2) * w * 0.2, cy = y - h * t, rw = w * (0.24 + 0.76 * t), rh = h * 0.1 + rw * 0.18;
      g.fillStyle(0x6a1604, 1); g.fillEllipse(cx, cy, rw * 2 + 2.4, rh * 2 + 2);
      g.fillStyle(i % 2 ? 0xe8501a : 0xff8c2e, 1); g.fillEllipse(cx, cy, rw * 2, rh * 2);
      g.lineStyle(1.5, 0xffe070, 1); g.beginPath(); g.arc(cx, cy - rh * 1.1, rw * 0.78, 0.5 + (i % 3) * 0.45, 1.9 + (i % 3) * 0.45); g.strokePath();
    }
    const tx = x + Math.sin(5.2) * w * 0.2, ty = y - h;                            // open mouth of the funnel
    g.fillStyle(0x8a2208, 1); g.fillEllipse(tx, ty, w * 1.4, w * 0.46);
    g.fillStyle(0xffd060, 1); g.fillEllipse(tx + 1, ty + 0.8, w * 0.8, w * 0.22);
    tongue(g, tx, ty, Math.PI + 0.25, w * 0.6, w * 1.4, 0.32, 0.55, 0xff8c2e);
    tongue(g, tx, ty, -0.3, w * 0.6, w * 1.4, 0.32, 0.55, 0xff8c2e);
  }
  // Sparks thrown off a whirl: short streaks, each [x, y, dx, dy].
  function flung(g, list) {
    list.forEach(p => {
      g.lineStyle(2.6, 0x8a2208, 0.9); g.lineBetween(p[0] - p[2], p[1] - p[3], p[0], p[1]);
      g.lineStyle(1.3, 0xff9f1c, 1); g.lineBetween(p[0] - p[2], p[1] - p[3], p[0], p[1]);
      g.fillStyle(0xfff0a0, 1); g.fillCircle(p[0], p[1], 1.2);
    });
  }
  function drawFirestormTile(g) {
    g.fillStyle(0x2a140a, 0.5); g.fillEllipse(24, 38, 42, 18);                    // swept, scorched ground
    spiral(g, 24, 38, 20, 5, 0.9, 2.4, 0x3a1a0a, 0.9, 0.4);
    spiral(g, 24, 38, 19, 6, 0.8, 1.4, 0xff8c2e, 0.9, 3.4);
    twister(g, 23, 40, 14, 30);
    flung(g, [[3, 15, -4, 2], [45, 20, 4, 1], [5, 31, -3, -2], [43, 35, 4, -2], [44, 4, 4, -3], [4, 4, -3, -2], [10, 45, -4, 0], [39, 44, 4, 1]]);
  }
  // Firestorm Mage Tower: a squat keep with a fire whirlwind spinning up off its roof.
  function drawFirestormTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.2); g.fillCircle(24, 12, 21);
    g.fillStyle(0x3a2018, 1); g.fillRoundedRect(13, 22, 22, 11, 2);                // hearth keep
    g.fillStyle(0x8a4a34, 1); g.fillRect(14, 23, 20, 8);
    g.fillStyle(0x3a2018, 1); g.fillRoundedRect(21, 25, 6, 8, 3);
    g.fillStyle(0xffd060, 1); g.fillRect(23, 27, 2, 4);
    g.fillStyle(0x3a2018, 1); g.fillRect(10, 20, 28, 4);
    [10, 17.5, 26.5, 34].forEach(x => g.fillRect(x, 17, 4, 4));
    twister(g, 24, 20, 13, 15);
    [1, -1].forEach(d => {                                                         // winds wrapping the keep
      g.lineStyle(2.4, 0x8a2208, 0.9); g.beginPath(); g.arc(24, 24, 18, d > 0 ? -0.5 : 2.4, d > 0 ? 0.75 : 3.65); g.strokePath();
      g.lineStyle(1.2, 0xffb02e, 1); g.beginPath(); g.arc(24, 24, 18, d > 0 ? -0.5 : 2.4, d > 0 ? 0.75 : 3.65); g.strokePath();
    });
    flung(g, [[4, 12, -2, 3], [45, 13, 2, -3], [6, 4, -3, -1], [43, 3, 3, -1]]);
  }
  function drawFirestormIcon(g) {
    g.fillStyle(0x2a0e04, 1); g.fillCircle(20, 20, 13);
    twister(g, 20, 31, 9, 18);
    flung(g, [[8, 23, -2, -3], [32, 25, 2, 3]]);
  }
  // Burning winds: spiral arms of flame wheeling round the tower, clear between them.
  function drawFxFirestorm(g) {
    g.fillStyle(0xff1e00, 0.1); g.fillCircle(64, 64, 62);
    const at = (rot, t, r0, r1) => { const a = rot + t * 1.9, r = r0 + (r1 - r0) * Math.sin(t * Math.PI / 2); return [64 + Math.cos(a) * r, 64 + Math.sin(a) * r]; };
    const arm = (rot, r0, r1, w, col, a) => {                                      // tapers towards its tail
      for (let i = 0; i < 16; i++) {
        const p = at(rot, i / 16, r0, r1), q = at(rot, (i + 1) / 16, r0, r1);
        g.lineStyle(w * (0.2 + 0.8 * i / 16), col, a); g.lineBetween(p[0], p[1], q[0], q[1]);
      }
    };
    for (let k = 0; k < 5; k++) {
      const rot = k * Math.PI * 2 / 5;
      [[0.35, 7], [0.55, 10], [0.75, 12], [0.93, 13]].forEach(f => {              // flames licking back off the arm
        const p = at(rot, f[0], 18, 54), dir = rot + f[0] * 1.9 + 0.45;
        tongue(g, p[0], p[1], dir - 0.9, 0, f[1], 1.2, -0.7, 0xff1e00, 1);
        tongue(g, p[0], p[1], dir - 0.9, 0, f[1] * 0.55, 1.1, -0.6, 0xff8a10, 1);
      });
      arm(rot, 18, 54, 10, 0xff1e00, 0.9);
      arm(rot + 0.03, 18.5, 54.5, 4.5, 0xff7a08, 1);
      arm(rot + 0.08, 30, 55, 1.2, 0xffe070, 1);
      const h = at(rot, 1, 18, 54);
      g.fillStyle(0xfff6c8, 1); g.fillCircle(h[0], h[1], 3);
      const b = rot + 0.75;                                                        // sparks flung off the rim
      g.lineStyle(1.8, 0xffd060, 1);
      g.lineBetween(64 + Math.cos(b) * 52, 64 + Math.sin(b) * 52, 64 + Math.cos(b + 0.13) * 60, 64 + Math.sin(b + 0.13) * 60);
      g.fillStyle(0xfff6c8, 1); g.fillCircle(64 + Math.cos(b + 0.13) * 60, 64 + Math.sin(b + 0.13) * 60, 1.8);
    }
  }

  // Mantle Rock: thick slabs of deep rock riding in a bed of tacky, slow molten stone.
  function drawMantleSlabs(g, slabs) {
    slabs.forEach(s => {
      const lift = d => s.map(p => [p[0], p[1] + d]);
      polyLine(g, lift(2), 0xffb02e, 3);                                           // glow hugging the slab
      polyFill(g, lift(4), 0x1a0c0a); polyFill(g, s, 0x5c4440); polyLine(g, s, 0x1a0c0a, 1.4);
      polyFill(g, [s[0], s[1], s[2], [(s[0][0] + s[2][0]) / 2, (s[0][1] + s[2][1]) / 2 - 1]], 0x8a6a60);
    });
  }
  function drawMantleRockTile(g) {
    const bed = ragged(24, 25, 22, 1.6, 16);
    polyFill(g, bed, 0x3a100a); polyLine(g, bed, 0x1a0c0a, 2);
    polyFill(g, ragged(24, 25, 20, 1.4, 16), 0xb5482a);
    g.fillStyle(0xe8601a, 1); g.fillEllipse(24, 25, 34, 32);
    g.fillStyle(0xff8a1a, 1); g.fillEllipse(24, 25, 20, 18);
    drawMantleSlabs(g, [
      [[7, 12], [15, 5], [25, 7], [26, 15], [18, 22], [8, 21]],                   // one big plate, three smaller
      [[32, 10], [39, 13], [39, 19], [31, 18]],
      [[6, 29], [13, 27], [16, 33], [11, 37]],
      [[24, 27], [34, 24], [42, 29], [37, 38], [27, 39], [22, 34]]]);
    [[[23, 12], [33, 14]], [[12, 20], [11, 29]], [[36, 17], [35, 26]], [[14, 32], [24, 33]]].forEach(s => {   // sticky strands
      const mx = (s[0][0] + s[1][0]) / 2, my = (s[0][1] + s[1][1]) / 2 + 2;
      polyFill(g, [[s[0][0], s[0][1] - 1.5], [mx, my - 1], [s[1][0], s[1][1] - 1.5], [s[1][0], s[1][1] + 1.5], [mx, my + 1], [s[0][0], s[0][1] + 1.5]], 0xffa030);
    });
    [[21.5, 25.5, 4], [19, 40.5, 2.4], [29, 7, 1.8]].forEach(b => {                 // heavy bubbles
      g.fillStyle(0x8a2410, 1); g.fillCircle(b[0], b[1], b[2] + 1);
      g.fillStyle(0xff8a1a, 1); g.fillCircle(b[0], b[1], b[2]);
      g.fillStyle(0xffe08a, 1); g.fillCircle(b[0] - b[2] * 0.3, b[1] - b[2] * 0.3, b[2] * 0.4);
    });
  }
  function drawMantleRockIcon(g) {
    g.fillStyle(0x2a0c08, 1); g.fillCircle(20, 20, 13);
    g.fillStyle(0xe8601a, 1); g.fillCircle(20, 20, 11);
    drawMantleSlabs(g, [[[10, 13], [18, 8], [21, 14], [17, 19], [10, 19]], [[23, 11], [30, 13], [31, 20], [24, 20]], [[13, 22], [24, 22], [28, 27], [21, 30], [13, 27]]]);
  }

  // Hellfire: crimson flame with a black heart, curling like horns.
  function hellTongue(g, x, y, w, h, s) {
    lick(g, x, y, w * 1.25, h * 1.1, s, 0x0c0003);
    lick(g, x, y, w, h, s, 0xd4142e);
    lick(g, x, y, w * 0.66, h * 0.7, s * 0.7, 0xff4a5a);
    lick(g, x, y, w * 0.44, h * 0.56, s * 0.5, 0x1a0006);
  }
  // A curved horn of black iron or obsidian from (x, y), bowing outwards in direction d.
  function horn(g, x, y, d, k) {
    const pts = [[x, y], [x + 7 * d * k, y - 3 * k], [x + 9 * d * k, y - 10 * k], [x + 6 * d * k, y - 17 * k], [x + 5 * d * k, y - 9 * k], [x + 2 * d * k, y - 6 * k], [x - 3 * d * k, y - 5 * k]];
    polyFill(g, pts, 0x12040a); polyLine(g, pts, 0xff4a5a, 1);
  }
  // Two slanted burning eyes round (x, y).
  function hellEyes(g, x, y, k) {
    [-1, 1].forEach(d => {
      polyFill(g, [[x + d * 1.4 * k, y + 1 * k], [x + d * 6.4 * k, y - 2.6 * k], [x + d * 5 * k, y + 1.8 * k]], 0xffe070);
    });
  }
  function drawHellfireTile(g) {
    const pit = ragged(24, 31, 21, 2.2, 14).map(p => [p[0], 31 + (p[1] - 31) * 0.72]);
    g.fillStyle(0xd4142e, 0.25); g.fillCircle(24, 25, 23);
    polyFill(g, pit, 0x0c0003); polyLine(g, pit, 0x8a0a1e, 2);
    g.fillStyle(0x8a0a1e, 1); g.fillEllipse(24, 35, 34, 16);
    horn(g, 11, 30, -1, 1.15); horn(g, 37, 30, 1, 1.15);
    hellTongue(g, 12, 38, 5, 22, -4);
    hellTongue(g, 36, 38, 5, 22, 4);
    hellTongue(g, 24, 39, 11.5, 34, 0);
    hellEyes(g, 24, 30, 1.15);
    polyFill(g, [[18, 35], [21, 37], [24, 35], [27, 37], [30, 35], [27, 40], [21, 40]], 0xff4a5a);
    [6, 14, 34, 42].forEach((x, i) => {                                           // obsidian spikes in front
      polyFill(g, [[x - 3.4, 43], [x + (i < 2 ? -2 : 2), 34 + (i % 3 ? 2 : 0)], [x + 3.4, 43]], 0x12040a);
      g.lineStyle(1, 0xd4142e, 1); g.lineBetween(x - 3, 43, x + (i < 2 ? -2 : 2), 34 + (i % 3 ? 2 : 0));
    });
    g.fillStyle(0xff4a5a, 1); g.fillRect(4, 9, 2, 2); g.fillRect(43, 8, 2, 2); g.fillRect(15, 3, 1.6, 1.6); g.fillRect(34, 2, 1.6, 1.6);
  }
  // Hellfire Mage Tower: a black spire whose horns cradle one great ball of infernal fire.
  function drawHellfireTower(g, col) {
    plinth(g, col);
    g.fillStyle(col, 0.22); g.fillCircle(24, 12, 20);
    polyFill(g, [[13, 33], [17, 19], [31, 19], [35, 33]], 0x12040a);
    polyFill(g, [[17, 31], [19, 21], [23, 21], [22, 31]], 0x3a1420);
    g.lineStyle(1.6, col, 1); g.beginPath(); g.moveTo(27, 20); g.lineTo(25, 25); g.lineTo(29, 28); g.lineTo(27, 33); g.strokePath();
    [1, -1].forEach(d => horn(g, 24 + d * 9, 24, d, 1.25));
    hellTongue(g, 24, 16, 8.5, 14, 0);
    g.fillStyle(0x0c0003, 1); g.fillCircle(24, 15, 8.4);
    g.fillStyle(col, 1); g.fillCircle(24, 15, 7.2);
    g.fillStyle(0x1a0006, 1); g.fillCircle(24, 15, 4.6);
    hellEyes(g, 24, 15, 0.72);
    g.fillStyle(0x12040a, 1); g.fillRect(14, 20, 20, 3.4);
    g.fillStyle(col, 1); g.fillRect(16, 21, 16, 1.2);
    [9, 39].forEach(x => { g.fillStyle(0x12040a, 1); g.fillTriangle(x - 3, 34, x, 20, x + 3, 34); g.fillStyle(col, 1); g.fillCircle(x, 20, 2.2); g.fillStyle(0xffb0b8, 1); g.fillCircle(x, 20, 0.9); });
  }
  function drawHellfireProj(g) {
    g.fillStyle(0xd4142e, 0.4); g.fillCircle(7, 7, 7);
    for (let k = 0; k < 5; k++) tongue(g, 7, 7, k * Math.PI * 2 / 5 - 0.5, 3, 7, 0.55, 0.7, 0x0c0003);
    g.fillStyle(0x0c0003, 1); g.fillCircle(7, 7, 5.2);
    g.fillStyle(0xd4142e, 1); g.fillCircle(7, 7, 4.2);
    g.fillStyle(0xff4a5a, 1); g.fillCircle(6.5, 6.5, 2.8);
    g.fillStyle(0x1a0006, 1); g.fillCircle(7, 7, 1.5);
  }
  function drawHellfireIcon(g) {
    g.fillStyle(0x12000a, 1); g.fillCircle(20, 20, 13);
    horn(g, 13, 27, -1, 0.75); horn(g, 27, 27, 1, 0.75);
    hellTongue(g, 20, 29, 8, 23, 0);
    hellEyes(g, 20, 23, 0.85);
  }

  // Plasma: a ball of magenta-violet charged gas, arcs leaping out of it.
  function plasmaBall(g, x, y, r, ends) {
    g.fillStyle(0xff4df0, 0.28); g.fillCircle(x, y, r * 1.6);
    ends.forEach((e, i) => zap(g, x, y, e[0], e[1], 4, i % 2 ? 2.6 : -2.6, 1.3, 0xff4df0, 0xffe8ff));
    g.fillStyle(0x4a0e7a, 1); g.fillCircle(x, y, r + 1.4);
    g.fillStyle(0x9a2ae0, 1); g.fillCircle(x, y, r);
    g.fillStyle(0xff4df0, 1); g.fillEllipse(x - r * 0.1, y, r * 1.5, r * 1.3);
    spiral(g, x, y, r * 0.85, r * 0.2, 1.1, 1.4, 0xffb8fa, 1, 0.6);
    g.fillStyle(0xffffff, 1); g.fillCircle(x, y, r * 0.3);
  }
  function drawPlasmaTile(g) {
    g.fillStyle(0x1a0830, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
    g.fillStyle(0x3a1260, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
    g.fillStyle(0x9a2ae0, 0.45); g.fillEllipse(24, 24, 38, 36);
    const ends = [[7, 8], [41, 8], [42, 40], [6, 40]];
    plasmaBall(g, 24, 24, 11, ends);
    ends.forEach(e => {                                                           // the electrodes the arcs land on
      g.fillStyle(0x12041e, 1); g.fillCircle(e[0], e[1], 4);
      g.fillStyle(0xc8a8e8, 1); g.fillCircle(e[0], e[1], 2.6);
      g.fillStyle(0xff4df0, 1); g.fillCircle(e[0], e[1], 1.3);
    });
    g.fillStyle(0xffe8ff, 1); g.fillRect(23, 6, 1.6, 1.6); g.fillRect(40, 24, 1.6, 1.6); g.fillRect(22, 40, 1.6, 1.6); g.fillRect(7, 23, 1.6, 1.6);
  }
  function drawPlasmaIcon(g) {
    g.fillStyle(0x1a0830, 1); g.fillCircle(20, 20, 13);
    plasmaBall(g, 20, 20, 7.5, [[9, 13], [31, 12], [29, 31], [10, 29]]);
  }

  // Flicker (Flame minion): a lean, sprinting flame with blade arms and a streaming fire mane, faces right.
  function drawFlickerMinion(g) {
    const O = 0x4a1402;
    g.fillStyle(0x000000, 0.22); g.fillEllipse(17, 28, 18, 3);
    const limb = pts => [[4, O], [2, 0xff9f1c]].forEach(s => polyOpen(g, pts, s[1], s[0]));
    limb([[16, 20], [12, 23], [6, 24]]);                                       // back leg kicked out
    limb([[18, 20], [23, 23], [22, 28]]);                                      // front leg planted
    limb([[17, 15], [12, 18], [9, 16]]);                                       // back arm
    // mane and narrow torso, everything streaming back
    const body = [[17, 23], [14, 19], [16, 14], [11, 13], [3, 15], [10, 10], [1, 8], [11, 7], [6, 1], [16, 4], [20, 1], [25, 4], [29, 10], [26, 15], [21, 16], [20, 21]];
    polyFill(g, body, 0xff8a10); polyLine(g, body, O, 1.5);
    polyFill(g, [[17, 20], [17, 13], [12, 11], [7, 9], [13, 8], [11, 4], [18, 6], [21, 3], [25, 6], [27, 10], [24, 14], [20, 14], [19, 19]], 0xffc030);
    polyFill(g, [[18, 13], [17, 7], [22, 6], [26, 10], [23, 13]], 0xfff0a0);
    // one sharp slit of an eye and the hint of the far one
    polyFill(g, [[18.5, 6.5], [25, 9.5], [20.5, 11]], O);
    polyFill(g, [[25.5, 9], [28, 8], [27, 10.8]], O);
    g.fillStyle(0xffffff, 1); g.fillCircle(21.8, 9.4, 0.9);
    g.lineStyle(1.1, O, 1); g.lineBetween(22, 13.5, 26, 12.5);
    limb([[19, 16], [24, 19], [26, 17]]);                                      // front arm
    polyFill(g, [[25, 18], [25, 14], [31.5, 13]], 0xfff0a0); polyLine(g, [[25, 18], [25, 14], [31.5, 13]], O, 1);
  }
  function polyOpen(g, pts, col, w) {
    g.lineStyle(w, col, 1);
    g.strokePoints(pts.map(p => ({ x: p[0], y: p[1] })), false, false);
  }

  // --- v103: Cinder Demon, Thermal Generator, Wildfire's jumping flame ---------
  // The Cinder Imp's big kin (50x52): same horns, yellow eyes and grin, on a hulk of charred rock.
  function drawCinderDemon(g) {
    const O = 0x160605, ROCK = 0x3a2626, LIT = 0x5c3c38;
    g.fillStyle(0x000000, 0.3); g.fillEllipse(25, 49, 40, 6);
    const slab = (pts, col) => { polyFill(g, pts, col); polyLine(g, pts, O, 2); };
    // ember flames off both shoulders, behind the body
    [[8, 20, -4], [42, 20, 4]].forEach(p => {
      lick(g, p[0], p[1], 5.5, 17, p[2], 0x7a1e10);
      lick(g, p[0], p[1], 4, 13, p[2] * 0.8, 0xff5a2a);
      lick(g, p[0], p[1], 2, 8, p[2] * 0.5, 0xffa62a);
    });
    slab([[14, 36], [23, 38], [21, 45], [22, 50], [10, 50], [12, 44]], ROCK);      // legs on hooves
    slab([[36, 36], [27, 38], [29, 45], [28, 50], [40, 50], [38, 44]], ROCK);
    slab([[5, 20], [13, 14], [25, 17], [37, 14], [45, 20], [39, 33], [34, 42], [25, 44], [16, 42], [11, 33]], ROCK);   // hunched chest
    polyFill(g, [[7, 20], [13, 16], [19, 18], [14, 27]], LIT);
    polyFill(g, [[43, 20], [37, 16], [31, 18], [36, 27]], LIT);
    slab([[6, 21], [13, 27], [10, 34], [11, 40], [7, 44], [1, 41], [1, 28]], LIT);  // heavy arms and fists
    slab([[44, 21], [37, 27], [40, 34], [39, 40], [43, 44], [49, 41], [49, 28]], LIT);
    g.fillStyle(0xffa62a, 1);                                                      // claws
    [[1.5, 41], [5, 43], [48.5, 41], [45, 43]].forEach(p => g.fillTriangle(p[0] - 1.8, p[1], p[0] + 1.8, p[1], p[0], p[1] + 5));
    // glowing cracks: chest, arms, legs
    const cracks = [[25, 34, 25, 42], [25, 36, 18, 33], [18, 33, 15, 37], [25, 36, 32, 33], [32, 33, 35, 37], [18, 33, 14, 27],
      [32, 33, 37, 25], [6, 27, 5, 33], [5, 33, 8, 37], [44, 27, 45, 33], [45, 33, 42, 37], [16, 42, 17, 46], [34, 42, 33, 46]];
    [[3.4, 0xd8300c], [1.6, 0xff9f1c]].forEach(([w, c]) => {
      g.lineStyle(w, c, 1);
      cracks.forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
    });
    g.fillStyle(0xfff07a, 1); g.fillCircle(25, 36, 1.8);
    // great curved horns, the imp's amber
    [1, -1].forEach(d => {
      const m = pts => pts.map(p => [25 + d * p[0], p[1]]);
      const horn = m([[6, 12], [12, 11], [15, 7], [14, 1], [19, 5], [20, 11], [17, 16], [9, 19]]);
      polyFill(g, horn, 0xffa62a); polyLine(g, horn, O, 1.6);
      polyFill(g, m([[15, 6], [14.4, 1.8], [17.8, 5], [18.4, 8]]), 0xfff07a);
    });
    // head: the imp's ember face, set low between the shoulders
    slab([[17, 9], [25, 6], [33, 9], [36, 18], [33, 27], [25, 31], [17, 27], [14, 18]], 0x7a1e10);
    polyFill(g, [[18, 11], [25, 8.5], [32, 11], [34, 18], [31, 26], [25, 29], [19, 26], [16, 18]], 0xd8401c);
    polyFill(g, [[15.5, 14], [25, 18], [34.5, 14], [33, 11], [25, 14], [17, 11]], 0x3a1410);   // heavy brow
    polyFill(g, [[17.5, 16], [23.5, 18.5], [22, 21], [18.5, 20]], 0xfff07a);
    polyFill(g, [[32.5, 16], [26.5, 18.5], [28, 21], [31.5, 20]], 0xfff07a);
    g.fillStyle(0x3a0d06, 1); g.fillRect(20.5, 18.5, 1.8, 1.8); g.fillRect(27.7, 18.5, 1.8, 1.8);
    polyFill(g, [[18.5, 23], [31.5, 23], [29, 27.5], [21, 27.5]], 0x3a0d06);       // grin with fangs
    g.fillStyle(0xfff6c8, 1);
    g.fillTriangle(20, 23, 23.4, 23, 21.7, 26.4); g.fillTriangle(30, 23, 26.6, 23, 28.3, 26.4);
  }

  // Thermal Generator: the Generator's stone forge and teal crystal, its furnace lit, piped, with a steam stack.
  function drawThermalGenerator(g) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 42, 40, 8);
    // the same stone forge body
    g.fillStyle(0x3a3e4c, 1); g.fillRoundedRect(6, 20, 36, 22, 4);
    g.fillStyle(0x6c7287, 1); g.fillRoundedRect(6, 19, 36, 19, 4);
    g.fillStyle(0x8a90a3, 1); g.fillRect(9, 21, 30, 2);
    g.fillStyle(0x4a4f5e, 1); g.fillRect(8, 29, 32, 1.5);
    // big furnace mouth, roaring
    g.fillStyle(0xff8a24, 0.3); g.fillEllipse(24, 35, 30, 19);
    g.fillStyle(0x2a1008, 1); g.fillRoundedRect(13, 27, 22, 15, 6);
    g.fillStyle(0xd8300c, 1); g.fillRoundedRect(15, 29, 18, 12, 5);
    flameTuft(g, 19, 38, 3, 8, -1.5);
    flameTuft(g, 29, 38, 3, 8, 1.5);
    flameTuft(g, 24, 38, 4.2, 11, 1);
    g.fillStyle(0x30343f, 1); g.fillRect(15, 39, 18, 2); [19, 24, 29].forEach(x => g.fillRect(x - 0.7, 35, 1.4, 5));   // grate
    // copper pipe from the furnace up to the press
    const pipe = [[13, 35], [5, 35], [5, 18], [13, 18]];
    [[6, 0x3a1a0a], [3.6, 0xc8742a], [1, 0xffc070]].forEach(([w, c]) => {
      g.fillStyle(c, 1); g.lineStyle(w, c, 1);
      for (let i = 1; i < pipe.length; i++) g.lineBetween(pipe[i - 1][0], pipe[i - 1][1], pipe[i][0], pipe[i][1]);
      pipe.forEach(p => g.fillCircle(p[0], p[1], w / 2));
    });
    // steam stack on the right
    g.fillStyle(0x3a1a0a, 1); g.fillRect(37, 11, 9, 13); g.fillRect(36, 9, 11, 4);
    g.fillStyle(0xc8742a, 1); g.fillRect(38, 12, 7, 11); g.fillRect(37, 10, 9, 2);
    g.fillStyle(0xffc070, 1); g.fillRect(39, 12, 2, 11);
    g.fillStyle(0x3a1a0a, 1); g.fillRect(38, 17, 7, 1.6);
    [[41.5, 6.5, 2.8], [44, 3.8, 3], [39.5, 2.8, 2.2]].forEach(p => {
      g.fillStyle(0x9aa4b4, 1); g.fillCircle(p[0], p[1], p[2]);
      g.fillStyle(0xf4f8ff, 1); g.fillCircle(p[0] - 0.4, p[1] - 0.5, p[2] * 0.72);
    });
    // press plate and the teal crystal cluster, as on the Generator
    g.fillStyle(0x30343f, 1); g.fillRect(12, 15, 24, 5);
    g.fillStyle(0xc4cada, 1); g.fillRect(12, 14, 24, 2);
    g.fillStyle(0x5fe0c8, 0.25); g.fillCircle(24, 8, 9);
    g.fillStyle(0x2a9c88, 1); g.fillTriangle(24, 0, 30, 14, 18, 14);
    g.fillStyle(0x5fe0c8, 1); g.fillTriangle(24, 0, 30, 14, 24, 14);
    g.fillStyle(0xbffff2, 1); g.fillTriangle(24, 0, 24, 14, 18, 14);
    g.fillStyle(0x5fe0c8, 1); g.fillTriangle(14, 6, 18, 14, 10, 14); g.fillTriangle(34, 7, 38, 14, 30, 14);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(22, 7, 1.2);
  }

  // A flame hopping up and to the right, its tail still bent back where it came from (24x24).
  function drawFxWildfire(g) {
    const body = [[3, 22], [5, 15], [9, 10], [10, 5], [14, 8], [19, 1], [20, 7], [23, 11], [22, 17], [17, 21], [11, 20], [8, 17]];
    polyFill(g, body, 0xe8501a); polyLine(g, body, 0x5a0a04, 1.6);
    polyFill(g, [[8, 15], [12, 10], [15, 11], [18, 5], [18.5, 10], [21, 13], [20, 17], [16, 19], [11, 18], [10, 14]], 0xff9f1c);
    g.fillStyle(0xfff0a0, 1); g.fillEllipse(16, 15, 7, 7); g.fillTriangle(13, 14, 18, 8, 19.5, 14);
    g.fillStyle(0xffd060, 1); g.fillRect(2, 9, 2, 2); g.fillRect(14, 22, 2, 2); g.fillRect(5, 4, 1.6, 1.6);
  }

  // --- v105: Mantle Rock Core and Portal ---------------------------------------
  // A jagged crown of basalt standing on (x, y), half width w, height h, a magma seam up its middle.
  function crag(g, x, y, w, h) {
    const pts = [[x - w, y], [x - w * 1.05, y - h * 0.5], [x - w * 0.72, y - h * 0.78], [x - w * 0.42, y - h * 0.46],
      [x - w * 0.08, y - h], [x + w * 0.26, y - h * 0.54], [x + w * 0.66, y - h * 0.86], [x + w * 1.05, y - h * 0.42], [x + w, y]];
    polyFill(g, pts, 0x241a1e);
    polyFill(g, [pts[0], pts[1], pts[2], pts[3], [x - w * 0.35, y]], 0x58464e);
    polyFill(g, [pts[3], pts[4], [x - w * 0.05, y - h * 0.42]], 0x58464e);
    polyFill(g, [pts[5], pts[6], [x + w * 0.52, y - h * 0.4]], 0x58464e);
    polyLine(g, pts, 0x080405, 2);
    glowSeam(g, [[x + w * 0.1, y - 1], [x - w * 0.14, y - h * 0.26], [x + w * 0.2, y - h * 0.42], [x - w * 0.04, y - h * 0.68]]);
  }
  // A run of lava down the stone from (x, y), ending in a fat drop.
  function lavaDrip(g, x, y, len, r) {
    const by = y + len, run = (k, col) => {                          // a wet streak, thin at the source, swelling into the drop
      polyFill(g, [[x - r * 1.3 * k, y], [x + r * 1.5 * k, y], [x + r * 0.45 * k, y + len * 0.35], [x + r * 0.3 * k, y + len * 0.65], [x + r * k, by],
        [x - r * k, by], [x - r * 0.35 * k, y + len * 0.6], [x - r * 0.4 * k, y + len * 0.3]], col);
      g.fillStyle(col, 1); g.fillCircle(x, by, r * k);
    };
    run(1.32, 0x8a2408); run(1, 0xff6a14);
    g.fillStyle(0xffe08a, 1); g.fillCircle(x - r * 0.2, by - r * 0.1, r * 0.45);
  }
  // A molten pool on the ground, half width rx, with a rim of broken basalt.
  function lavaPool(g, x, y, rx) {
    g.fillStyle(0xff6a14, 0.22); g.fillEllipse(x, y, rx * 2.9, rx * 1.15);
    g.fillStyle(0x0e090b, 1); g.fillEllipse(x, y, rx * 2.3, rx * 0.86);
    g.fillStyle(0xc03a10, 1); g.fillEllipse(x, y, rx * 2, rx * 0.68);
    g.fillStyle(0xff8a1e, 1); g.fillEllipse(x, y, rx * 1.45, rx * 0.46);
    g.fillStyle(0xffe08a, 1); g.fillEllipse(x - rx * 0.2, y, rx * 0.62, rx * 0.2);
    rock(g, x - rx * 1.08, y + rx * 0.06, rx * 0.28, 0x080405, 0x342a2e, 0x6a5258);
    rock(g, x + rx * 1.08, y + rx * 0.06, rx * 0.24, 0x080405, 0x342a2e, 0x6a5258);
  }
  // The keep's grey stone turned to basalt (on the 192 Core, after coreDraw): wash and magma seams.
  function mantleCoreBack(g) {
    g.fillStyle(0x140a0c, 0.76); g.fillRoundedRect(14, 20, 164, 154, 14);
    [[[34, 52], [44, 66], [36, 78], [46, 92]], [[158, 50], [150, 68], [160, 82], [148, 96]],
      [[20, 96], [36, 104], [32, 118], [50, 128], [46, 146], [62, 156]], [[172, 98], [158, 108], [162, 122], [142, 130], [148, 148], [130, 158]],
      [[50, 128], [68, 122]], [[142, 130], [126, 120]], [[62, 156], [58, 172]], [[130, 158], [136, 172]]]
      .forEach(c => glowSeam(g, c));
  }
  // Jagged rock crown, crags on the four turrets and lava running down to pools at the foot.
  function mantleCoreFront(g) {
    g.lineStyle(7, 0x0e090b, 1); g.strokeCircle(96, 84, 49);                        // basalt collar round the crystal
    g.lineStyle(2.5, 0xff8a1e, 1); g.strokeCircle(96, 84, 49);
    polyFill(g, [[96, 33], [123, 84], [96, 129], [69, 84]], 0x0e090b);            // the crystal, molten under a black outline
    polyFill(g, [[96, 38], [96, 84], [73, 84]], 0xff9a4a);
    polyFill(g, [[96, 38], [119, 84], [96, 84]], 0xd0582e);
    polyFill(g, [[73, 84], [96, 84], [96, 124]], 0xb5482a);
    polyFill(g, [[96, 84], [119, 84], [96, 124]], 0x7a2814);
    glowSeam(g, [[96, 50], [91, 68], [100, 82], [93, 96], [96, 114]]);
    glowSeam(g, [[100, 82], [110, 86]]); glowSeam(g, [[91, 68], [83, 76]]);
    g.fillStyle(0xffffff, 0.85); g.fillTriangle(86, 72, 92, 52, 91, 72);
    [[50, 12, 20], [73, 10, 14], [119, 10, 14], [142, 12, 20]].forEach(p => crag(g, p[0], 40, p[1], p[2]));
    crag(g, 30, 50, 19, 42); crag(g, 162, 50, 19, 42);
    lavaDrip(g, 22, 50, 20, 4); lavaDrip(g, 170, 50, 26, 4); lavaDrip(g, 40, 49, 9, 3); lavaDrip(g, 152, 49, 12, 3);
    lavaDrip(g, 76, 40, 13, 3); lavaDrip(g, 118, 40, 8, 2.6);
    crag(g, 30, 162, 19, 34); crag(g, 162, 162, 19, 34);
    lavaDrip(g, 25, 160, 14, 3.5); lavaDrip(g, 167, 160, 16, 3.5);
    lavaPool(g, 44, 178, 22); lavaPool(g, 148, 178, 22);
    [[[84, 177], [92, 184], [104, 183], [112, 188]]].forEach(c => glowSeam(g, c));
  }

  // Flame Core (level 3): gold-orange fire fanned by winds, behind and around the keep's crystal.
  function flameCoreBack(g) {
    g.fillStyle(0xff9f1c, 0.25); g.fillCircle(96, 84, 56);
    for (let k = 0; k < 10; k++) tongue(g, 96, 84, k * Math.PI / 5 - 0.3, 34, k % 2 ? 60 : 70, 0.3, 0.42, 0xe0600e);
    for (let k = 0; k < 10; k++) tongue(g, 96, 84, k * Math.PI / 5 - 0.24, 34, k % 2 ? 52 : 60, 0.22, 0.34, 0xff9f1c);
    for (let k = 0; k < 10; k++) tongue(g, 96, 84, k * Math.PI / 5 - 0.16, 32, k % 2 ? 44 : 50, 0.16, 0.24, 0xffe070);
  }
  function flameCoreFront(g) {
    for (let k = 0; k < 3; k++) {                                                   // air swirls
      const rot = k * Math.PI * 2 / 3 + 0.4;
      spiral(g, 96, 84, 66, 38, 0.48, 6, 0x8a5a20, 0.6, rot);
      spiral(g, 96, 84, 66, 38, 0.48, 3, 0xfff6e0, 1, rot);
    }
    const bowl = (x, y, w, h) => {
      flameTuft(g, x, y - 4, w * 0.6, h, x < 96 ? -w * 0.4 : w * 0.4);
      flameTuft(g, x - w * 0.55, y - 3, w * 0.35, h * 0.55, -w * 0.3);
      flameTuft(g, x + w * 0.55, y - 3, w * 0.35, h * 0.55, w * 0.3);
      g.fillStyle(0x3a2410, 1); g.fillTriangle(x - w - 2, y - 5, x + w + 2, y - 5, x, y + 11);
      g.fillStyle(0xc9892a, 1); g.fillRect(x - w, y - 5, w * 2, 4);
    };
    bowl(30, 46, 13, 34); bowl(162, 46, 13, 34);
    bowl(57, 176, 10, 26); bowl(135, 176, 10, 26);
    [[22, 116], [170, 116], [76, 26], [116, 26]].forEach(p => {                     // little gusts
      spiral(g, p[0], p[1], 8, 1.5, 1.2, 2, 0xfff6e0, 0.95, p[0] < 96 ? 2 : 0.5);
    });
    g.fillStyle(0xffd060, 1); [[14, 88], [178, 92], [46, 128], [146, 128], [62, 10], [132, 8]].forEach(p => g.fillCircle(p[0], p[1], 2.4));
  }

  // Blaze Core (level 4): Flame plus Fire, a deep red inferno with burning turrets and split stone.
  function blazeCoreBack(g) {
    g.fillStyle(0x3a0804, 0.5); g.fillCircle(96, 84, 74);
    g.fillStyle(0xd8200c, 0.35); g.fillCircle(96, 84, 68);
    // heavy upright fire rising behind the crystal, no wind in it
    [[44, 114, 11, 54, -8], [148, 114, 11, 54, 8], [60, 122, 15, 94, -8], [132, 122, 15, 94, 8],
      [76, 114, 14, 88, 5], [116, 114, 14, 88, -5], [96, 120, 23, 104, 3]]
      .forEach(p => blazeTuft(g, p[0], p[1], p[2], p[3], p[4]));
    g.fillStyle(0x1c0403, 0.9); g.fillCircle(96, 84, 41);                         // black heart, so the crystal stands out
    g.lineStyle(3, 0xffb02e, 1); g.strokeCircle(96, 84, 42);
  }
  function blazeCoreFront(g) {
    // glowing cracks split the stone at the foot
    [[[72, 140], [62, 148], [66, 156], [52, 166], [40, 168]], [[62, 148], [46, 146], [34, 152], [22, 148]], [[66, 156], [72, 170]],
      [[120, 140], [130, 149], [126, 157], [141, 165], [154, 170]], [[130, 149], [146, 145], [158, 153], [170, 149]], [[126, 157], [119, 171]]]
      .forEach(c => glowSeam(g, c));
    // burning turrets: black iron furnace braziers, fire roaring out of each
    const brazier = (x, y, w, h) => {
      const s = x < 96 ? -1 : 1;
      g.fillStyle(0xff3d14, 0.28); g.fillCircle(x, y - h * 0.35, w * 1.5);
      blazeTuft(g, x, y - 5, w * 0.72, h, s * w * 0.3);
      blazeTuft(g, x - w * 0.62, y - 4, w * 0.4, h * 0.6, -w * 0.35);
      blazeTuft(g, x + w * 0.62, y - 4, w * 0.4, h * 0.6, w * 0.35);
      polyFill(g, [[x - w - 3, y - 6], [x + w + 3, y - 6], [x + w * 0.55, y + 10], [x - w * 0.55, y + 10]], 0x140a0a);
      g.fillStyle(0x6a484a, 1); g.fillRect(x - w - 1, y - 5, w * 2 + 2, 3);
      [-0.5, 0, 0.5].forEach(d => {
        g.fillStyle(0xff3d14, 1); g.fillRect(x + d * w - 2, y, 4, 7);
        g.fillStyle(0xffd060, 1); g.fillRect(x + d * w - 1, y + 2, 2, 4);
      });
      [-1, 0, 1].forEach(d => { g.fillStyle(0x140a0a, 1); g.fillTriangle(x + d * w - 3, y - 5, x + d * w + 3, y - 5, x + d * w, y - 12); });
    };
    brazier(30, 60, 15, 32); brazier(162, 60, 15, 32);
    brazier(36, 176, 12, 28); brazier(156, 176, 12, 28);
    // embers
    [[11, 92, 2.6], [181, 98, 2.6], [17, 122, 2], [175, 74, 2], [64, 22, 2.6], [128, 20, 2.6], [74, 8, 1.8], [121, 6, 1.8], [10, 66, 1.8], [183, 126, 2], [80, 180, 2.4], [113, 184, 2]]
      .forEach(p => {
        g.fillStyle(0xff3d14, 0.7); g.fillCircle(p[0], p[1], p[2] * 1.7);
        g.fillStyle(0xffd060, 1); g.fillCircle(p[0], p[1], p[2] * 0.8);
      });
  }
  EL.makeTextures = function (scene) {
    make(scene, 'tile_helium', T, T, drawHeliumMine);
    make(scene, 'tile_hydrogen', T, T, drawHydrogenWell);
    make(scene, 'tower_fireball', T, T, g => drawFireballTower(g, 0xff7a2a));
    make(scene, 'proj_fireball', 14, 14, drawFireballProj);
    make(scene, 'fx_fireball', 64, 64, drawFxFireball);
    make(scene, 'fx_hydrogen', 64, 64, drawFxHydrogen);
    make(scene, 'enemy_balloon', 34, 44, drawBalloon);
    make(scene, 'skycistern', T * 2, T * 2, drawSkyCistern);
    make(scene, 'tower_willowisp', T, T, g => drawWillowispTower(g, 0x40e0c0));
    make(scene, 'tower_hypnosis', T, T, g => drawHypnosisTower(g, 0x9a50e0));
    make(scene, 'tower_shimmerpool', T, T, g => drawShimmerpoolTower(g, 0x62c8f2));
    make(scene, 'tower_carnivorous', T, T, g => drawCarnivorousTower(g, 0xb03060));
    make(scene, 'tile_mirror', T, T, drawMirrorTile);
    make(scene, 'tile_fatamorgana', T, T, drawFataMorganaTile);
    make(scene, 'tile_willowisp', T, T, drawWillowispTile);
    make(scene, 'tile_hypnosis', T, T, drawHypnosisTile);
    // v87 Will-o'-the-wisp Core
    make(scene, 'tile_ghostfield', T, T, drawGhostFieldTile);
    make(scene, 'tile_phantomfire', T, T, drawPhantomFireTile);
    make(scene, 'tile_hauntedswamp', T, T, drawHauntedSwampTile);
    make(scene, 'tile_underworld', T, T, drawUnderworldTile);
    make(scene, 'tower_ghostfield', T, T, g => drawGhostFieldTower(g, 0xb9c8ff));
    make(scene, 'tower_phantomfire', T, T, g => drawPhantomFireTower(g, 0x7a5cff));
    make(scene, 'proj_phantomfire', 14, 14, drawPhantomFireProj);
    make(scene, 'proj_bone', 18, 10, drawBoneProj);
    // v90 Electricity Core
    make(scene, 'tile_electricity', T, T, drawLiveWireTile);
    make(scene, 'tile_thunder', T, T, drawThunderTile);
    make(scene, 'tile_electrifiedpond', T, T, drawPondTile);
    make(scene, 'tile_lightning', T, T, drawLightningTile);
    make(scene, 'tile_magnetism', T, T, drawMagnetismTile);
    make(scene, 'tower_thunder', T, T, g => drawThunderTower(g, 0xffd84a));
    make(scene, 'tower_lightning', T, T, g => drawLightningTower(g, 0xfff27a));
    make(scene, 'proj_thunder', 14, 14, drawThunderProj);
    make(scene, 'proj_lightning', 14, 14, drawLightningProj);
    make(scene, 'fx_thunder', 200, 200, drawFxThunder);
    make(scene, 'fx_lightning', 48, 160, drawFxLightning);
    make(scene, 'enemy_spark', 26, 24, drawSparkMinion);
    // v96 Helium Core
    make(scene, 'tile_liquidhelium', T, T, drawLiquidHeliumTile);
    make(scene, 'tile_neon', T, T, g => drawNeonTile(g, 0xff4fd8));
    make(scene, 'tile_solarflare', T, T, drawSolarFlareTile);
    make(scene, 'tower_liquidhelium', T, T, g => drawLiquidHeliumTower(g, 0xbfe6ff));
    make(scene, 'tower_solarflare', T, T, g => drawSolarFlareTower(g, 0xffb02e));
    make(scene, 'proj_liquidhelium', 14, 14, drawLiquidHeliumProj);
    make(scene, 'proj_solarflare', 14, 14, drawSolarFlareProj);
    make(scene, 'fx_solarflare', 200, 200, drawFxSolarFlare);
    make(scene, 'enemy_zeppelin', 74, 58, drawZeppelin);
    make(scene, 'windturbine', T, T, drawWindTurbine);
    make(scene, 'craft_propellant', 64, 64, drawCraftPropellant);
    make(scene, 'craft_turbines', 64, 64, drawCraftTurbines);
    make(scene, 'craft_fireextinguisher', 64, 64, drawCraftExtinguisher);
    make(scene, 'craft_overcharge', 64, 64, drawCraftOvercharge);
    make(scene, 'craft_starcore', 64, 64, drawCraftStarCore);
    make(scene, 'fx_ghost', 26, 26, drawFxGhost);
    make(scene, 'fx_stun', 24, 15, drawFxStun);
    make(scene, 'fx_shiver', 22, 14, drawFxShiver);
    make(scene, 'enemy_phantom', 34, 41, drawPhantomMinion);
    make(scene, 'enemy_skeleton', 34, 38, drawSkeletonMinion);
    make(scene, 'enemy_fireghost', 34, 40, drawFireGhost);
    make(scene, 'fx_fireghost', 16, 16, drawFxFireGhost);
    make(scene, 'fx_hypno', 16, 16, drawFxHypno);
    // v50 UI: star rating and trophy
    const starPts = (cx, cy, ro, ri) => {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro;
        p.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return p;
    };
    make(scene, 'ui_star', 28, 28, g => {
      const p = starPts(14, 15, 12.5, 5.5);
      g.fillStyle(0xf5c518, 1); g.fillPoints(p, true);
      g.fillStyle(0xfff0a0, 0.85); g.fillPoints(starPts(14, 14, 7, 3), true);
      g.lineStyle(2, 0x6b4a00, 1); g.strokePoints(p, true);
    });
    make(scene, 'ui_star_empty', 28, 28, g => {
      const p = starPts(14, 15, 12.5, 5.5);
      g.fillStyle(0x2a2d38, 0.55); g.fillPoints(p, true);
      g.lineStyle(2, 0x555a6a, 0.9); g.strokePoints(p, true);
    });
    // ui_combine: two gold orbs merging into a sparkle, shown when a move would combine tiles
    make(scene, 'ui_combine', 20, 20, g => {
      const dark = 0x3a2800;
      // dark outline pass (slightly larger shapes)
      g.fillStyle(dark, 1);
      g.fillCircle(5, 6, 5); g.fillCircle(15, 14, 5); g.fillCircle(10, 10, 5);
      g.fillRect(8, 1, 4, 18); g.fillRect(1, 8, 18, 4);
      // gold bodies
      g.fillStyle(0xffd34d, 1);
      g.fillCircle(5, 6, 3.6); g.fillCircle(15, 14, 3.6);
      g.fillStyle(0xffe58a, 1);
      g.fillCircle(10, 10, 3.6);
      g.fillStyle(0xffd34d, 1);
      g.fillRect(9, 2, 2, 16); g.fillRect(2, 9, 16, 2);
      // highlights
      g.fillStyle(0xfff6c8, 1);
      g.fillCircle(4, 5, 1.2); g.fillCircle(14, 13, 1.2); g.fillCircle(9.3, 9.3, 1.3);
    });
    make(scene, 'ui_trophy', 24, 24, g => {
      g.lineStyle(2, 0xc99a10, 1);
      g.strokeCircle(5, 8, 3.5); g.strokeCircle(19, 8, 3.5);
      g.fillStyle(0xf5c518, 1);
      g.fillRoundedRect(6, 2, 12, 11, { tl: 1, tr: 1, bl: 6, br: 6 });
      g.fillRect(10, 13, 4, 4);
      g.fillStyle(0xc99a10, 1); g.fillRoundedRect(6, 18, 12, 4, 1);
      g.fillRect(9, 16, 6, 3);
      g.fillStyle(0xfff0a0, 0.8); g.fillRect(8, 4, 2, 6);
      g.lineStyle(1, 0x6b4a00, 1); g.strokeRoundedRect(6, 2, 12, 11, 2);
    });
    // fx_gas: soft murky poison cloud, ring of puffs with a thinner centre so minions stay visible
    make(scene, 'fx_gas', 128, 128, g => {
      g.fillStyle(0x8ab03a, 0.1); g.fillCircle(64, 64, 62);
      g.fillStyle(0x9ac04a, 0.1); g.fillCircle(64, 64, 52);
      for (let i = 0; i < 11; i++) {
        const a = i * Math.PI * 2 / 11 + 0.3, r = 38 + (i % 3) * 6, rad = 16 + (i % 4) * 3;
        const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
        g.fillStyle(0x7a9a2a, 0.16); g.fillCircle(x, y, rad + 3);
        g.fillStyle(0xa8c86a, 0.2);  g.fillCircle(x, y, rad);
        g.fillStyle(0xd0e48c, 0.16); g.fillCircle(x - 3, y - 3, rad * 0.5);
      }
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5 + 1, x = 64 + Math.cos(a) * 18, y = 64 + Math.sin(a) * 18;
        g.fillStyle(0xa8c86a, 0.1); g.fillCircle(x, y, 13);
      }
      g.fillStyle(0xe0f0a8, 0.3);
      [[30, 40], [98, 34], [108, 80], [24, 92], [64, 14], [70, 114]].forEach(p => g.fillCircle(p[0], p[1], 3));
    });
    make(scene, 'tower_gas', T, T, g => drawGasTower(g, 0xa8c86a));
    make(scene, 'tile_gas', T, T, drawGasTile);
    make(scene, 'tower_moss', T, T, g => drawMossTower(g, EL.ELEMENT_COLORS && EL.ELEMENT_COLORS.earth || 0x6aa84f));
    make(scene, 'proj_moss', 16, 16, drawMossProj);
    make(scene, 'fx_bleed', 16, 16, drawBleed);
    make(scene, 'fx_confused', 16, 16, drawConfused);
    make(scene, 'tile_vertigo', T, T, drawVertigoTile);
    make(scene, 'tile_shimmerpool', T, T, drawShimmerpoolTile);
    // v99: Flame, Swelter, Blaze, Scorched Earth, Radiation
    make(scene, 'tile_flame', T, T, drawFlameTile);
    make(scene, 'fx_flamelick', T, T, drawFxFlameLick);
    make(scene, 'tower_swelter', T, T, g => drawSwelterTower(g, 0xffb45a));
    make(scene, 'fx_swelter', 128, 128, drawFxSwelter);
    make(scene, 'tower_blaze', T, T, g => drawBlazeTower(g, 0xff3d14));
    make(scene, 'tile_blaze', T, T, drawBlazeTile);
    make(scene, 'proj_blaze', 14, 14, drawBlazeProj);
    make(scene, 'tile_scorchedearth', T, T, drawScorchedTile);
    make(scene, 'tower_radiation', T, T, g => drawRadiationTower(g, 0xa6ff3d));
    make(scene, 'tile_radiation', T, T, drawRadiationTile);
    make(scene, 'fx_radiation', 128, 128, drawFxRadiation);
    // v102: Firestorm, Mantle Rock, Hellfire, Plasma
    make(scene, 'tower_firestorm', T, T, g => drawFirestormTower(g, 0xff8c2e));
    make(scene, 'tile_firestorm', T, T, drawFirestormTile);
    make(scene, 'fx_firestorm', 128, 128, drawFxFirestorm);
    make(scene, 'tile_mantlerock', T, T, drawMantleRockTile);
    make(scene, 'tower_hellfire', T, T, g => drawHellfireTower(g, 0xd4142e));
    make(scene, 'tile_hellfire', T, T, drawHellfireTile);
    make(scene, 'proj_hellfire', 14, 14, drawHellfireProj);
    make(scene, 'tile_plasma', T, T, drawPlasmaTile);
    // v103: Cinder Demon, Thermal Generator, Wildfire
    make(scene, 'enemy_cinderdemon', 50, 52, drawCinderDemon);
    make(scene, 'thermalgenerator', T, T, drawThermalGenerator);
    make(scene, 'fx_wildfire', 24, 24, drawFxWildfire);
    make(scene, 'fx_sandstorm', 128, 128, g => {
      for (let r = 0; r < 3; r++) {
        const rad = 54 - r * 8;
        for (let i = 0; i < 4; i++) {
          const a0 = r * 0.7 + i * Math.PI / 2;
          g.lineStyle(3 - r * 0.5, r === 1 ? 0xe8d29a : 0xf2e2b4, 0.55 - r * 0.1);
          g.beginPath(); g.arc(64, 64, rad, a0, a0 + 1.0); g.strokePath();
          g.fillStyle(0xf2e2b4, 0.6);
          g.fillCircle(64 + Math.cos(a0 + 1.1) * rad, 64 + Math.sin(a0 + 1.1) * rad, 2);
        }
      }
    });
    make(scene, 'tile_mist', T, T, drawMist);
    make(scene, 'tile_hotspring', T, T, drawHotspring);
    make(scene, 'tile_clay', T, T, drawClay);
    make(scene, 'tile_gravel', T, T, drawGgravel);
    make(scene, 'tile_glass', T, T, drawGglass);
    make(scene, 'tile_river', T, T, drawRiver);
    make(scene, 'tile_river_still', T, T, drawRiverStill);
    make(scene, 'tile_sulfurlake', T, T, drawSulfurLake);
    make(scene, 'tile_boilingriver', T, T, drawBoilingRiver);
    make(scene, 'tile_boilingriver_still', T, T, drawBoilingRiverStill);
    make(scene, 'tile_river_bend', T, T, drawRiverBendBlue);
    make(scene, 'tile_boilingriver_bend', T, T, drawRiverBendBoiling);
    make(scene, 'tile_geyser', T, T, drawGeyser);
    make(scene, 'tile_caldera', T, T, drawCaldera);
    make(scene, 'tile_primordiallake', T, T, drawPrimordialLake);
    make(scene, 'tile_anoxicriver', T, T, drawAnoxicRiver);
    make(scene, 'tile_anoxicriver_still', T, T, drawAnoxicRiverStill);
    make(scene, 'tile_anoxicriver_bend', T, T, drawRiverBendAnoxic);
    make(scene, 'tile_symbiont', T, T, drawSymbiontTile);
    make(scene, 'tower_symbiont', T, T, g => drawSymbiontTower(g, 0x35c9a5));
    make(scene, 'tower_sulfur', T, T, g => drawSulfurTower(g, 0xd8c83a));
    make(scene, 'proj_sulfur', 16, 16, g => {
      g.fillStyle(0xa8c42a, 0.35); g.fillCircle(8, 8, 8);
      g.fillStyle(0x7a8a1c, 1); g.fillCircle(8, 8, 6);
      g.fillStyle(0xd4e83a, 1); g.fillCircle(8, 8, 4.8);
      g.fillStyle(0xf8ffa0, 1); g.fillCircle(6.5, 6.5, 1.6);
    });
    make(scene, 'fx_geyser', 144, 144, g => {
      g.fillStyle(0xcfeaff, 0.18); g.fillCircle(72, 72, 70);
      g.fillStyle(0xe8f6ff, 0.3); g.fillEllipse(72, 100, 100, 40);
      g.fillStyle(0xbfe0ff, 0.55); g.fillTriangle(60, 112, 84, 112, 72, 8);       // water column
      g.fillStyle(0xffffff, 0.75); g.fillTriangle(65, 112, 79, 112, 72, 18);
      [[72, 20, 15], [58, 34, 13], [88, 36, 13], [50, 62, 17], [96, 60, 17], [72, 48, 16], [40, 92, 14], [104, 90, 14]].forEach(p => {
        g.fillStyle(0xf4fbff, 0.5); g.fillCircle(p[0], p[1], p[2]);
      });
      g.fillStyle(0xffffff, 0.8);
      [[44, 44], [102, 40], [30, 72], [114, 74], [60, 10], [86, 14]].forEach(p => g.fillCircle(p[0], p[1], 3));
    });
    make(scene, 'enemy_steamnaiad', 34, 40, drawSteamNaiad);
    make(scene, 'enemy_fumarolenaiad', 34, 40, drawFumaroleNaiad);
    make(scene, 'tile_gateway', T, T, drawGateway);
    make(scene, 'tile_illusion', T, T, drawIllusionTile);

    // --- ground tiles -----------------------------------------------------
    const grass = [[0x3b6b38, 0x44793f, 0x528a4a], [0x386634, 0x40743b, 0x4c8445]];
    grass.forEach((p, i) => make(scene, 'tile' + i, T, T, g => {
      g.fillStyle(p[0], 1); g.fillRect(0, 0, T, T);
      g.fillStyle(p[1], 1); g.fillRect(1, 1, T - 2, T - 2);
      g.fillStyle(p[2], 1);
      for (let k = 0; k < 6; k++) {
        const x = (k * 17 + i * 9) % 40 + 4, y = (k * 29 + i * 13) % 40 + 4;
        g.fillRect(x, y, 2, 4); g.fillRect(x + 3, y + 1, 2, 3);
      }
    }));

    // 2x2 checker of tile0/tile1 for a repeating TileSprite (big map).
    make(scene, 'ground', T * 2, T * 2, g => {
      for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
        const i = (cx + cy) % 2, p = grass[i], ox = cx * T, oy = cy * T;
        g.fillStyle(p[0], 1); g.fillRect(ox, oy, T, T);
        g.fillStyle(p[1], 1); g.fillRect(ox + 1, oy + 1, T - 2, T - 2);
        g.fillStyle(p[2], 1);
        for (let k = 0; k < 6; k++) {
          const x = (k * 17 + i * 9) % 40 + 4, y = (k * 29 + i * 13) % 40 + 4;
          g.fillRect(ox + x, oy + y, 2, 4); g.fillRect(ox + x + 3, oy + y + 1, 2, 3);
        }
      }
    });

    // v63: ground of a secondary base: the same checker in dusky violet and teal
    const dusk = [[0x39334f, 0x423b5b, 0x524a6e], [0x2f3d4d, 0x374859, 0x46596b]];
    make(scene, 'ground_portal', T * 2, T * 2, g => {
      for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
        const i = (cx + cy) % 2, p = dusk[i], ox = cx * T, oy = cy * T;
        g.fillStyle(p[0], 1); g.fillRect(ox, oy, T, T);
        g.fillStyle(p[1], 1); g.fillRect(ox + 1, oy + 1, T - 2, T - 2);
        g.fillStyle(p[2], 1);
        for (let k = 0; k < 6; k++) {                                   // pebbles instead of grass blades
          const x = (k * 17 + i * 9) % 40 + 4, y = (k * 29 + i * 13) % 40 + 4;
          g.fillRect(ox + x, oy + y + 1, 4, 2); g.fillRect(ox + x + 1, oy + y, 2, 4);
        }
      }
    });

    // --- HUD icons (white, 24x24) ---
    const lens = g => { g.lineStyle(3, 0xffffff, 1); g.strokeCircle(10, 10, 7); g.lineBetween(15, 15, 21, 21); };
    make(scene, 'icon_zoom_in', 24, 24, g => {
      lens(g); g.lineStyle(2, 0xffffff, 1); g.lineBetween(6, 10, 14, 10); g.lineBetween(10, 6, 10, 14);
    });
    make(scene, 'icon_zoom_out', 24, 24, g => {
      lens(g); g.lineStyle(2, 0xffffff, 1); g.lineBetween(6, 10, 14, 10);
    });
    make(scene, 'icon_home', 24, 24, g => {
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(12, 3, 2, 12, 22, 12);
      g.fillRect(5, 12, 14, 9);
      g.fillStyle(0x000000, 0.6); g.fillRect(10, 15, 4, 6);
    });

    // --- towers -----------------------------------------------------------
    // Elemental Mage Towers: same silhouette as 'tower_mage' (turret, pointed roof, orb)
    // recoloured per element, each with one motif on the turret face.
    const mageTower = (key, band, roofDark, roofLight, orbCol, motif) => make(scene, key, T, T, g => {
      plinth(g, band);
      g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
      g.fillStyle(0x8a90a3, 1); g.fillRect(16, 12, 6, 16);
      g.fillStyle(roofDark, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
      g.fillStyle(roofLight, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
      g.fillStyle(band, 1); g.fillRect(10, 13, 28, 2);
      g.fillStyle(orbCol, 0.35); g.fillCircle(24, 3, 5);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(24, 3, 3);
      g.fillStyle(orbCol, 1); g.fillCircle(24, 3, 2.2);
      motif(g);
    });
    mageTower('tower_water', 0x3fa9f5, 0x1f6fb5, 0x3fa9f5, 0x9fd8ff, g => {
      // droplet
      g.fillStyle(0x1f6fb5, 1); g.fillCircle(27, 23, 4.5); g.fillTriangle(22.6, 22, 31.4, 22, 27, 14);
      g.fillStyle(0x7fcbff, 1); g.fillCircle(27, 22.5, 3.4); g.fillTriangle(23.6, 21.8, 30.4, 21.8, 27, 15.5);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(25.8, 22, 1.1);
    });
    mageTower('tower_air', 0xd8f3ff, 0x6fa8c8, 0xb4e4fa, 0xffffff, g => {
      // swirl with little wings
      g.fillStyle(0xe8f8ff, 1);
      g.fillTriangle(14, 20, 6, 14, 8, 24); g.fillTriangle(34, 20, 42, 14, 40, 24);
      g.lineStyle(2, 0xffffff, 1); g.beginPath(); g.arc(24, 20, 5, 0.2, 5.2); g.strokePath();
      g.lineStyle(1.5, 0xffffff, 1); g.beginPath(); g.arc(24, 20, 2.2, 3.4, 8.2); g.strokePath();
    });
    mageTower('tower_earth', 0xb07a43, 0x5a3d22, 0x8a6239, 0xffb35a, g => {
      // rock + crystal shard
      g.fillStyle(0x9b9488, 1); g.fillTriangle(17, 27, 21, 19, 26, 27);
      g.fillStyle(0x6e675c, 1); g.fillTriangle(21, 19, 26, 27, 23, 27);
      g.fillStyle(0xd9a05a, 1); g.fillTriangle(25, 27, 29, 15, 33, 27);
      g.fillStyle(0xffd9a0, 1); g.fillTriangle(29, 15, 29, 27, 33, 27);
    });
    mageTower('tower_fire', 0xff5a2a, 0x9c2a10, 0xff5a2a, 0xfff07a, g => {
      // flame
      g.fillStyle(0xff5a2a, 1); g.fillCircle(24, 23, 4.5); g.fillTriangle(19.5, 22, 28.5, 22, 24, 12);
      g.fillStyle(0xffa62a, 1); g.fillCircle(24, 24, 3); g.fillTriangle(21, 23, 27, 23, 24, 16);
      g.fillStyle(0xfff07a, 1); g.fillCircle(24, 25, 1.6);
    });
    mageTower('tower_aether', 0xc77dff, 0x4a1f80, 0x8a46c9, 0xf3dcff, g => {
      // violet star / rune
      g.fillStyle(0x2a1048, 1); g.fillCircle(24, 21, 6.5);
      g.fillStyle(0xf3dcff, 1);
      g.fillTriangle(24, 14, 26, 21, 22, 21); g.fillTriangle(24, 28, 26, 21, 22, 21);
      g.fillTriangle(17, 21, 24, 19, 24, 23); g.fillTriangle(31, 21, 24, 19, 24, 23);
      g.fillStyle(0xc77dff, 1); g.fillCircle(24, 21, 2);
    });

    // --- element icons (40x40) and HUD icons (20x20) ---------------------------
    const emblem = (el, motif) => make(scene, 'el_' + el, 40, 40, g => {
      const c = EL.ELEMENT_COLORS[el];
      g.fillStyle(c, 0.25); g.fillCircle(20, 20, 20);
      g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 17);
      g.fillStyle(c, 1); g.fillCircle(20, 20, 15);
      g.fillStyle(0x000000, 0.22); g.fillCircle(20, 22, 12);
      g.fillStyle(c, 0.55); g.fillCircle(20, 20, 12);
      g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(20, 20, 16);
      motif(g, c);
    });
    Object.keys(ELEMENT_MOTIFS).forEach(el => emblem(el, ELEMENT_MOTIFS[el]));

    make(scene, 'icon_power', 20, 20, g => {
      g.fillStyle(0xffd34d, 0.3); g.fillCircle(10, 10, 10);
      g.fillStyle(0xffd34d, 1); g.fillCircle(10, 13, 5.5); g.fillTriangle(4.5, 12, 15.5, 12, 10, 1);
      g.fillStyle(0xfff3b0, 1); g.fillCircle(10, 14, 3); g.fillTriangle(7.5, 13, 12.5, 13, 10, 7);
      g.fillStyle(0xffffff, 1); g.fillCircle(10, 14.5, 1.3);
    });
    make(scene, 'icon_matter', 20, 20, g => {
      g.fillStyle(0x5fe0c8, 0.25); g.fillCircle(10, 10, 10);
      g.fillStyle(0x2a9c88, 1); g.fillTriangle(10, 1, 17, 7, 3, 7); g.fillTriangle(3, 7, 17, 7, 10, 19);
      g.fillStyle(0x5fe0c8, 1); g.fillTriangle(10, 1, 17, 7, 10, 7); g.fillTriangle(10, 7, 17, 7, 10, 19);
      g.fillStyle(0xbffff2, 1); g.fillTriangle(10, 1, 10, 7, 3, 7);
      g.fillStyle(0xffffff, 0.8); g.fillTriangle(6, 7, 9, 7, 8, 12);
    });

    // v8 blindness marker: dust swirl with two stars
    make(scene, 'fx_blind', 18, 12, g => {
      g.lineStyle(3, 0x3b3226, 0.6); g.beginPath(); g.arc(9, 7, 4, 0.3, 5.0); g.strokePath();
      g.lineStyle(1.6, 0xd8c79a, 1); g.beginPath(); g.arc(9, 7, 4, 0.3, 5.0); g.strokePath();
      g.fillStyle(0xb9a77c, 1); g.fillCircle(9, 7, 1.6);
      g.fillStyle(0x3b3226, 0.6); g.fillTriangle(3, 0, 5, 3, 1, 3); g.fillTriangle(15, 0, 17, 3, 13, 3);
      g.fillStyle(0xfff3b0, 1);
      g.fillTriangle(3, 0.5, 4.5, 3, 1.5, 3); g.fillTriangle(15, 0.5, 16.5, 3, 13.5, 3);
      g.fillTriangle(3, 5, 4.5, 2.5, 1.5, 2.5); g.fillTriangle(15, 5, 16.5, 2.5, 13.5, 2.5);
    });

    // v11 raid/summon effects and icons
    make(scene, 'fx_ally', 16, 10, g => {
      g.fillStyle(0x7dffb0, 0.3); g.fillEllipse(8, 5, 16, 10);
      g.fillStyle(0x1d6b3a, 1); g.fillTriangle(1, 7, 8, 0, 15, 7); g.fillTriangle(4, 7, 8, 3, 12, 7);
      g.fillStyle(0x7dffb0, 1); g.fillTriangle(2, 6, 8, 1, 14, 6); g.fillStyle(0x1d6b3a, 1); g.fillTriangle(5, 7, 8, 3.5, 11, 7);
      g.fillStyle(0xeafff2, 1); g.fillRect(7, 8, 2, 2);
    });
    make(scene, 'fx_summon', T, T, g => {
      g.lineStyle(5, 0x9b5de5, 0.35); g.strokeCircle(24, 24, 20);
      g.lineStyle(3, 0xd9b8ff, 0.9); g.strokeCircle(24, 24, 18);
      g.lineStyle(2, 0xffffff, 1); g.strokeCircle(24, 24, 14);
      g.fillStyle(0xffffff, 0.35); g.fillCircle(24, 24, 10);
      g.fillStyle(0xffffff, 1); g.fillTriangle(24, 8, 26, 24, 22, 24); g.fillTriangle(24, 40, 26, 24, 22, 24);
      g.fillTriangle(8, 24, 24, 22, 24, 26); g.fillTriangle(40, 24, 24, 22, 24, 26);
    });
    make(scene, 'deploy_zone', T, T, g => {
      g.fillStyle(0x9b5de5, 0.22); g.fillRect(0, 0, T, T);
      g.fillStyle(0xc77dff, 0.12); g.fillRect(4, 4, T - 8, T - 8);
      g.lineStyle(2, 0xc77dff, 0.7); g.strokeRect(1, 1, T - 2, T - 2);
      g.fillStyle(0xe6ccff, 0.8);
      g.fillRect(0, 0, 5, 2); g.fillRect(0, 0, 2, 5); g.fillRect(43, 0, 5, 2); g.fillRect(46, 0, 2, 5);
      g.fillRect(0, 46, 5, 2); g.fillRect(0, 43, 2, 5); g.fillRect(43, 46, 5, 2); g.fillRect(46, 43, 2, 5);
    });
    make(scene, 'icon_summoner', 24, 24, g => {
      g.fillStyle(0x9b5de5, 0.3); g.fillCircle(12, 12, 12);
      g.lineStyle(2, 0xd9b8ff, 1); g.strokeCircle(12, 12, 9);
      g.fillStyle(0x7dffb0, 1);
      g.fillTriangle(12, 4, 15, 12, 9, 12); g.fillTriangle(12, 20, 15, 12, 9, 12);
      g.fillStyle(0xffffff, 1); g.fillCircle(12, 12, 2);
    });

    // --- element tiles (v3): placed straight on the grass ----------------------
    make(scene, 'tile_water', T, T, g => {
      g.fillStyle(0x1f6fb5, 1);   g.fillRoundedRect(1, 2, 46, 44, 14);   // wet bank
      g.fillStyle(0x2a8ad6, 1);   g.fillRoundedRect(3, 4, 42, 40, 12);
      g.fillStyle(0x3fa9f5, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
      g.fillStyle(0x6cc4ff, 0.8); g.fillRoundedRect(8, 8, 32, 12, 6);
      g.lineStyle(1.5, 0xcdeeff, 0.85);
      g.beginPath(); g.arc(17, 24, 6, 3.4, 6.0); g.strokePath();
      g.beginPath(); g.arc(32, 31, 7, 0.2, 2.9); g.strokePath();
      g.lineStyle(1, 0xffffff, 0.6);
      g.beginPath(); g.arc(30, 16, 3.5, 3.5, 6.1); g.strokePath();
      g.fillStyle(0xffffff, 0.85);
      g.fillRect(11, 11, 6, 2); g.fillRect(34, 24, 4, 2); g.fillCircle(21, 34, 1.3);
    });

    make(scene, 'tile_fire', T, T, g => {
      g.fillStyle(0x1a1410, 0.55); g.fillRoundedRect(1, 3, 46, 42, 16);  // scorch halo
      g.fillStyle(0x2a211b, 1);    g.fillRoundedRect(4, 6, 40, 36, 13);
      g.fillStyle(0x3a2a20, 1);    g.fillRoundedRect(8, 10, 32, 28, 10);
      g.fillStyle(0xb02a10, 0.8);  g.fillRect(12, 34, 6, 1.5); g.fillRect(28, 36, 7, 1.5);
      const flame = (cx, by, w, h, c) => { g.fillStyle(c, 1); g.fillCircle(cx, by - w / 3, w / 2); g.fillTriangle(cx - w / 2, by - w / 3, cx + w / 2, by - w / 3, cx, by - h); };
      flame(15, 34, 10, 18, 0xd8321a);
      flame(33, 33, 10, 16, 0xd8321a);
      flame(24, 36, 16, 26, 0xff5a2a);
      flame(24, 36, 10, 18, 0xffa62a);
      flame(24, 36, 5, 10, 0xfff07a);
      g.fillStyle(0xffa62a, 1);
      g.fillRect(8, 20, 2, 2); g.fillRect(39, 24, 2, 2); g.fillRect(12, 8, 2, 2);
      g.fillStyle(0xfff07a, 1); g.fillRect(36, 12, 2, 2); g.fillRect(19, 7, 1.5, 1.5);
    });

    make(scene, 'tile_earth', T, T, g => {
      g.fillStyle(0x000000, 0.3);  g.fillEllipse(24, 41, 38, 8);          // bottom shadow
      g.fillStyle(0x4a3220, 1);    g.fillRoundedRect(7, 22, 34, 19, 6);   // packed earth mound
      g.fillStyle(0x6b4a2b, 1);    g.fillRoundedRect(8, 16, 32, 20, 8);
      g.fillStyle(0x8a6239, 1);    g.fillRoundedRect(11, 15, 26, 9, 5);
      g.fillStyle(0x5a3d22, 1);
      g.fillRect(12, 30, 5, 2); g.fillRect(28, 32, 6, 2); g.fillRect(20, 26, 4, 2);
      // rocks
      g.fillStyle(0x6e675c, 1); g.fillCircle(17, 27, 4.5);
      g.fillStyle(0x9b9488, 1); g.fillCircle(16.5, 26, 3);
      g.fillStyle(0x6e675c, 1); g.fillCircle(32, 24, 3.5);
      g.fillStyle(0x9b9488, 1); g.fillCircle(31.5, 23.2, 2.2);
      // moss
      g.fillStyle(0x5f9a3c, 1);
      g.fillRoundedRect(20, 16, 10, 4, 2); g.fillCircle(13, 22, 2.5);
      g.fillStyle(0x86c25a, 1); g.fillRect(22, 16, 4, 1.5);
    });

    // Air "Gust Field": pale windswept ground patch with gust streaks
    make(scene, 'tile_air', T, T, g => {
      g.fillStyle(0x7f9bb0, 0.5);  g.fillRoundedRect(1, 3, 46, 42, 15);   // soft shadow rim
      g.fillStyle(0xaec4d4, 1);    g.fillRoundedRect(3, 4, 42, 40, 13);
      g.fillStyle(0xd8e6f0, 1);    g.fillRoundedRect(5, 6, 38, 34, 11);
      g.fillStyle(0xf2f8fc, 0.9);  g.fillRoundedRect(8, 8, 32, 11, 6);
      g.lineStyle(2, 0xffffff, 0.95);
      g.beginPath(); g.moveTo(9, 17); g.lineTo(26, 17); g.strokePath();
      g.beginPath(); g.arc(28, 21, 4, -1.57, 1.8); g.strokePath();
      g.beginPath(); g.moveTo(12, 28); g.lineTo(31, 28); g.strokePath();
      g.beginPath(); g.arc(33, 32, 4.5, -1.57, 1.8); g.strokePath();
      g.lineStyle(1.5, 0x8fd0f0, 0.9);
      g.beginPath(); g.moveTo(14, 23); g.lineTo(34, 23); g.strokePath();
      g.beginPath(); g.moveTo(10, 35); g.lineTo(26, 35); g.strokePath();
      g.beginPath(); g.arc(14, 12, 3, 3.1, 6.0); g.strokePath();
      g.fillStyle(0xffffff, 1);
      g.fillRect(36, 12, 3, 1.5); g.fillRect(8, 31, 2, 1.5); g.fillCircle(38, 37, 1.2);
    });

    // --- other buildings ----------------------------------------------------
    make(scene, 'well', T, T, g => {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 40, 40, 10);
      g.fillStyle(0x5f6474, 1); g.fillCircle(24, 26, 17);
      g.fillStyle(0x8a90a3, 1); g.fillCircle(24, 24, 16);
      g.fillStyle(0x16535a, 1); g.fillCircle(24, 24, 11);
      g.fillStyle(0x2fe0d0, 1); g.fillCircle(24, 24, 8);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(21, 21, 2.5); g.fillCircle(27, 26, 1.5);
    });
    // v11: Summoner's Lodge (2x2): stone hut with glowing runes and a summoning circle
    make(scene, 'lodge', T * 2, T * 2, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(48, 87, 86, 12);
      // summoning circle on the ground
      g.lineStyle(2, 0x9b5de5, 0.8); g.strokeEllipse(48, 80, 76, 14);
      g.lineStyle(1, 0x7dffb0, 0.8); g.strokeEllipse(48, 80, 56, 9);
      g.fillStyle(0x7dffb0, 1); g.fillRect(11, 79, 3, 3); g.fillRect(82, 79, 3, 3); g.fillRect(46, 85, 4, 2);
      // hut walls
      g.fillStyle(0x4a3a5c, 1); g.fillRoundedRect(16, 40, 64, 38, 5);
      g.fillStyle(0x6a5580, 1); g.fillRoundedRect(16, 40, 64, 32, 5);
      g.fillStyle(0x3a2d4a, 1); g.fillRect(18, 56, 60, 1.5); g.fillRect(36, 42, 1.5, 14); g.fillRect(60, 42, 1.5, 14);
      // roof
      g.fillStyle(0x2d1f45, 1); g.fillTriangle(8, 44, 88, 44, 48, 8);
      g.fillStyle(0x5b2f9a, 1); g.fillTriangle(8, 44, 48, 44, 48, 8);
      g.fillStyle(0x7d4fc4, 1); g.fillTriangle(48, 8, 48, 20, 28, 30);
      g.fillStyle(0x3a2266, 1); g.fillRect(8, 43, 80, 3);
      // roof rune and tip crystal
      g.fillStyle(0x7dffb0, 1); g.fillTriangle(48, 20, 53, 28, 43, 28); g.fillTriangle(43, 28, 53, 28, 48, 36);
      g.fillStyle(0xd9b8ff, 1); g.fillTriangle(48, 0, 52, 8, 44, 8);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(48, 5, 1.5);
      // door with green glow
      g.fillStyle(0x7dffb0, 0.35); g.fillRoundedRect(35, 51, 26, 27, 8);
      g.fillStyle(0x1c1530, 1); g.fillRoundedRect(38, 54, 20, 24, 7);
      g.fillStyle(0x7dffb0, 0.9); g.fillRoundedRect(42, 60, 12, 18, 5);
      // glowing runes on walls
      g.fillStyle(0xc77dff, 1);
      g.fillRect(22, 48, 2, 7); g.fillRect(25, 50, 4, 2); g.fillRect(68, 48, 2, 7); g.fillRect(66, 52, 4, 2);
      g.fillStyle(0x7dffb0, 1); g.fillCircle(24, 64, 2); g.fillCircle(72, 64, 2);
    });
    // v70: Homestead (2x2): the Lodge as a farmhouse. Same outline, circle, door and crystal.
    make(scene, 'homestead', T * 2, T * 2, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(48, 88, 92, 12);
      g.fillStyle(0x7a5430, 1); g.fillEllipse(48, 81, 90, 22);        // yard
      g.lineStyle(2, 0x9b5de5, 0.9); g.strokeEllipse(48, 80, 76, 14);
      // chimney
      g.fillStyle(0x2a1c10, 1); g.fillRect(65, 8, 13, 24);
      g.fillStyle(0xb8673a, 1); g.fillRect(67, 12, 9, 20);
      g.fillStyle(0xe29a62, 1); g.fillRect(66, 9, 11, 4);
      // thick adobe walls with a stone footing
      g.fillStyle(0x2a1c10, 1); g.fillRoundedRect(12, 39, 72, 42, 5);
      g.fillStyle(0xc9824a, 1); g.fillRoundedRect(14, 40, 68, 39, 4);
      g.fillStyle(0xe29a62, 1); g.fillRect(16, 45, 64, 8);
      g.fillStyle(0x8a4424, 1);
      [[18, 56], [24, 65], [66, 58], [72, 67], [20, 47], [70, 47]].forEach(p => g.fillRect(p[0], p[1], 8, 2));
      g.fillStyle(0x8a90a3, 1); g.fillRect(14, 74, 68, 5);
      // thatched roof
      g.fillStyle(0x2a1c10, 1); g.fillTriangle(2, 47, 94, 47, 48, 6);
      g.fillStyle(0xb8862c, 1); g.fillTriangle(6, 45, 90, 45, 48, 8);
      g.fillStyle(0xe8bc4a, 1); g.fillTriangle(6, 45, 48, 45, 48, 8);
      g.lineStyle(1.5, 0x8a6418, 1);
      [-36, -27, -18, -9, 9, 18, 27, 36].forEach(d => g.lineBetween(48 + d * 0.25, 18, 48 + d, 44));
      g.fillStyle(0x8a6418, 1);
      for (let x = 7; x < 89; x += 7) g.fillTriangle(x, 45, x + 7, 45, x + 3.5, 50);   // ragged eaves
      g.lineStyle(4, 0x5b2f9a, 1); g.lineBetween(26, 27, 48, 8); g.lineBetween(48, 8, 70, 27);   // violet ridge
      // roof rune and tip crystal, as on the Lodge
      g.fillStyle(0x3a2266, 1); g.fillCircle(48, 29, 10);
      g.fillStyle(0x7dffb0, 1); g.fillTriangle(48, 21, 53, 29, 43, 29); g.fillTriangle(43, 29, 53, 29, 48, 37);
      g.fillStyle(0x9b5de5, 0.4); g.fillCircle(48, 5, 6);
      g.fillStyle(0xd9b8ff, 1); g.fillTriangle(48, 0, 52, 8, 44, 8);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(48, 5, 1.5);
      // door with green glow, two violet-lit windows
      g.fillStyle(0x7dffb0, 0.35); g.fillRoundedRect(35, 50, 26, 30, 8);
      g.fillStyle(0x1c1530, 1); g.fillRoundedRect(38, 53, 20, 26, 7);
      g.fillStyle(0x7dffb0, 0.9); g.fillRoundedRect(42, 57, 12, 18, 5);
      [20, 65].forEach(x => {
        g.fillStyle(0x5a3a22, 1); g.fillRect(x, 54, 11, 12);
        g.fillStyle(0xc77dff, 1); g.fillRect(x + 2, 56, 7, 8);
        g.fillStyle(0x5a3a22, 1); g.fillRect(x + 5, 56, 1, 8); g.fillRect(x + 2, 59.5, 7, 1);
      });
      // barrier fence: close pointed stakes on two rails across the whole front
      g.fillStyle(0x2a1c10, 1); g.fillRect(2, 75, 92, 6); g.fillRect(2, 84, 92, 6);
      g.fillStyle(0x8a5a2a, 1); g.fillRect(3, 76, 90, 4); g.fillRect(3, 85, 90, 4);
      for (let x = 2; x <= 86; x += 12) {
        g.fillStyle(0x2a1c10, 1); g.fillRect(x, 71, 8, 22); g.fillTriangle(x, 72, x + 8, 72, x + 4, 64);
        g.fillStyle(0xc49c68, 1); g.fillRect(x + 1.5, 71.5, 5, 20); g.fillTriangle(x + 1.5, 72, x + 6.5, 72, x + 4, 67);
        g.fillStyle(0x8a5a2a, 1); g.fillRect(x + 4.5, 72, 2, 19);
      }
    });
    // v70: kelp wrapped round a held minion's feet (centre it on the feet)
    make(scene, 'fx_stick', 32, 32, g => {
      const loop = (y, w, h) => {
        g.lineStyle(5, 0x102a18, 1); g.strokeEllipse(16, y, w, h);
        g.lineStyle(2.6, 0x3f7a2c, 1); g.strokeEllipse(16, y, w, h);
      };
      kelp(g, 7.5, 27, 20, 0.9); kelp(g, 24.5, 27, 17, 0.9);
      loop(19, 19, 6); loop(25, 24, 8);
      g.lineStyle(2, 0x6fae3c, 1); g.lineBetween(8, 17, 23, 27);
      g.fillStyle(0xbfeeff, 0.95); g.fillCircle(3, 30, 1.3); g.fillCircle(29, 30, 1.6); g.fillCircle(16, 31, 1);
    });
    // v56: Elemental Portal (3x3): stone ring gate on a stepped base, violet-to-teal vortex
    const portalGate = (key, st) => make(scene, key, T * 3, T * 3, g => {
      const cx = 72, cy = 66;
      const ec = EL.ELEMENT_COLORS || {};
      g.fillStyle(0x000000, 0.3); g.fillEllipse(72, 132, 142, 22);
      // stepped base (stone, or earth)
      [[4, 122, 136, 18], [13, 111, 118, 17], [24, 101, 96, 15]].forEach(s => {
        g.fillStyle(st.base[0], 1); g.fillRoundedRect(s[0], s[1], s[2], s[3], 5);
        g.fillStyle(st.base[1], 1); g.fillRoundedRect(s[0], s[1], s[2], s[3] - 6, 4);
        g.fillStyle(st.base[2], 1); g.fillRect(s[0] + 4, s[1] + 1, s[2] - 8, 2);
      });
      // side obelisks with coloured tips
      const stone = st.ring || [0x30343f, 0x4a4f5e, 0x6c7287, 0x8a90a3];
      [13, 131].forEach(x => {
        g.fillStyle(stone[1], 1); g.fillRect(x - 9, 58, 18, 62);
        g.fillStyle(stone[2], 1); g.fillRect(x - 9, 58, 11, 62);
        g.fillStyle(stone[3], 1); g.fillRect(x - 10, 56, 20, 5);
        if (st.stones) menhir(g, x, 57, 11, 28, st.spire[0], st.spire[1]);
        else if (st.vents) fumarole(g, x, 57, 12, 24);
        else if (st.wisps) wispPost(g, x, 57, 11, 30);
        else if (st.coils) teslaPost(g, x, 57, 11, 32);
        else if (st.balloons) balloonBunch(g, x < cx ? 15 : 129, 57, 14);
        else if (st.magma) crag(g, x, 58, 12, 32);
        else {
          g.fillStyle(st.spire[0], 1); g.fillTriangle(x - 8, 56, x + 8, 56, x, 32);
          g.fillStyle(st.spire[1], 1); g.fillTriangle(x - 8, 56, x, 56, x, 32);
        }
        g.fillStyle(st.rune, 1); g.fillRect(x - 2, 72, 4, 12); g.fillRect(x - 2, 92, 4, 12);
      });
      // ring gate
      g.fillStyle(stone[0], 1); g.fillCircle(cx, cy + 4, 58);
      g.fillStyle(stone[1], 1); g.fillCircle(cx, cy + 1, 58);
      g.fillStyle(stone[2], 1); g.fillCircle(cx, cy, 56);
      g.lineStyle(3, stone[3], 1); g.strokeCircle(cx, cy, 54);
      g.lineStyle(2, stone[1], 1);
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8 + Math.PI / 16;
        g.lineBetween(cx + Math.cos(a) * 41, cy + Math.sin(a) * 41, cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
      }
      // energy vortex
      g.fillStyle(stone[0], 1); g.fillCircle(cx, cy, 43);
      g.fillStyle(st.vortex[0], 1); g.fillCircle(cx, cy, 40);
      g.fillStyle(st.vortex[1], 0.75); g.fillEllipse(cx - 2, cy + 1, 70, 66);
      g.fillStyle(st.vortex[2], 0.6); g.fillEllipse(cx + 3, cy - 2, 54, 50);
      g.fillStyle(st.vortex[3], 0.6); g.fillEllipse(cx - 1, cy + 1, 40, 36);
      g.fillStyle(st.vortex[4], 0.7); g.fillEllipse(cx, cy, 26, 24);
      for (let arm = 0; arm < 4; arm++) {
        const pt = i => {
          const t = i / 16, a = arm * Math.PI / 2 + t * 3.4, r = 5 + 32 * t;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        };
        for (let i = 0; i < 16; i++) {
          const p = pt(i), q = pt(i + 1);
          g.lineStyle(5 - i * 0.22, i < 6 ? st.arm[0] : i < 11 ? st.arm[1] : st.arm[2], 0.95 - i * 0.025);
          g.lineBetween(p[0], p[1], q[0], q[1]);
        }
      }
      g.fillStyle(st.rune, 0.5); g.fillCircle(cx, cy, 11);
      g.fillStyle(st.arm[0], 1); g.fillCircle(cx, cy, 6);
      g.fillStyle(0xffffff, 1); g.fillCircle(cx, cy, 3);
      [[52, 50, 2], [95, 57, 1.5], [85, 92, 2], [53, 84, 1.5], [80, 37, 1.5], [44, 67, 1]].forEach(p => {
        g.fillStyle(0xffffff, 0.95); g.fillCircle(p[0], p[1], p[2]);
        g.fillRect(p[0] - p[2] * 2.5, p[1] - 0.5, p[2] * 5, 1); g.fillRect(p[0] - 0.5, p[1] - p[2] * 2.5, 1, p[2] * 5);
      });
      // element gems around the ring: the five base ones, plus the Portal kind's own
      const gemList = [['water', 0x3fa9f5], ['air', 0xe8f8ff], ['earth', 0x8a6239], ['fire', 0xff5a2a], ['aether', 0xc77dff]];
      if (st.wheat) gemList.push(['wheat', 0xf0c648]);
      if (st.stones) gemList.push(['stone', 0x9a9a96]);
      if (st.vents) gemList.push(['sulfurlake', 0xd8c43a]);
      if (st.wisps) gemList.push(['willowisp', 0x9ff0d0]);
      if (st.coils) gemList.push(['electricity', 0x7df9ff]);
      if (st.balloons) gemList.push(['helium', 0xf6d8ff]);
      if (st.magma) gemList.push(['mantlerock', 0xb5482a]);
      gemList.forEach((e, k) => {
        const a = -Math.PI / 2 + k * Math.PI * 2 / gemList.length;
        const x = cx + Math.cos(a) * 50, y = cy + Math.sin(a) * 50;
        let col = ec[e[0]] || e[1];
        if (typeof col === 'string') col = parseInt(col.replace('#', ''), 16) || e[1];
        g.fillStyle(0x23262f, 1); g.fillCircle(x, y, 10);
        g.fillStyle(col, 1); g.fillCircle(x, y, 7.5);
        g.fillStyle(0xffffff, 0.45); g.fillTriangle(x - 6, y, x, y - 6, x, y);
        g.fillStyle(0xffffff, 0.95); g.fillCircle(x - 2, y - 2.5, 1.6);
      });
      // front lip of the top step, over the foot of the ring
      g.fillStyle(stone[3], 1); g.fillRoundedRect(52, 115, 40, 9, 3);
      g.fillStyle(st.rune, 1); g.fillRect(60, 118, 24, 2);
      if (st.wheat) {
        wheatWreath(g, cx, cy, 57, 6, 1);
        [[9, 137], [135, 137], [27, 139], [117, 139]].forEach(p => wheatSheaf(g, p[0], p[1], 0.9));
      }
      if (st.stones) {
        // rough boulders crowning the ring and heaped at the foot
        [-2.75, -2.2, -0.94, -0.39, 0.3, 2.84].forEach((a, i) => rock(g, cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, 8 + (i % 2) * 2, st.base[0], st.base[2], st.base[3]));
        [[12, 134, 9], [27, 138, 6], [132, 134, 9], [117, 138, 6]].forEach(p => rock(g, p[0], p[1], p[2], st.base[0], st.base[2], st.base[3]));
      }
      if (st.vents) {
        // sulphur crust round the ring, two small vents and yellow heaps at the foot
        [-2.75, -2.2, -0.94, -0.39, 0.3, 2.84].forEach((a, i) => crust(g, cx + Math.cos(a) * 57, cy + Math.sin(a) * 57, 6 + (i % 2) * 2));
        fumarole(g, 30, 138, 9, 16); fumarole(g, 114, 138, 9, 16);
        [[11, 136, 8], [133, 136, 8], [45, 138, 5], [99, 138, 5]].forEach(p => crust(g, p[0], p[1], p[2]));
      }
      if (st.wisps) {
        // wisps drifting round the ring, two small lanterns at the foot
        wispPost(g, 29, 139, 7, 20); wispPost(g, 115, 139, 7, 20);
        wispSwarm(g, [-2.75, -2.2, -0.94, -0.39, 0.3, 2.84].map((a, i) => [cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, 3 + (i % 2)]));
        wispSwarm(g, [[10, 132, 3.5], [133, 132, 3.5], [47, 136, 2.5], [97, 136, 2.5]]);
      }
      if (st.coils) {
        // arcs leaping round the ring, two small coils at the foot
        const at = a => [cx + Math.cos(a) * 60, cy + Math.sin(a) * 60];
        [[-2.8, -2.25], [-2.2, -1.75], [-1.39, -0.94], [-0.89, -0.34], [0.05, 0.5], [2.64, 3.09]].forEach(([a, b]) => {
          const p = at(a), q = at(b);
          zap(g, p[0], p[1], q[0], q[1], 5, 4, 1.6);
          spark(g, p[0], p[1], 4); spark(g, q[0], q[1], 4);
        });
        teslaPost(g, 29, 141, 8, 24); teslaPost(g, 115, 141, 8, 24);
      }
      if (st.balloons) {
        // gold rims on the ring, balloons moored at the foot and small ones adrift
        g.lineStyle(2, 0xf0b63c, 1); g.strokeCircle(cx, cy, 57.5); g.strokeCircle(cx, cy, 42);
        balloonBunch(g, 30, 138, 11); balloonBunch(g, 114, 138, 11);
        [[36, 16, 5.5, 1], [108, 14, 6, 0]].forEach(b => drifter(g, b));
      }
      if (st.magma) {
        // crags crowning the ring, magma in its seams, lava running off it to pools at the foot
        g.lineStyle(2, 0xff8a1e, 1); g.strokeCircle(cx, cy, 42);
        [[[34, 44], [40, 54], [32, 66], [38, 76]], [[110, 44], [104, 54], [112, 66], [106, 76]],
          [[40, 92], [30, 98], [34, 106]], [[104, 92], [114, 98], [110, 106]],
          [[14, 127], [34, 131], [46, 126]], [[98, 126], [112, 132], [132, 128]]].forEach(c => glowSeam(g, c));
        [[-2.62, 9, 17], [-2.05, 8, 13], [-1.09, 8, 13], [-0.52, 9, 17]].forEach(([a, w, h]) => crag(g, cx + Math.cos(a) * 56, cy + Math.sin(a) * 56 + h * 0.35, w, h));
        lavaDrip(g, 40, 103, 13, 3.5); lavaDrip(g, 104, 104, 15, 3.5); lavaDrip(g, 7, 61, 12, 3); lavaDrip(g, 137, 61, 16, 3);
        lavaPool(g, 30, 136, 17); lavaPool(g, 114, 136, 17);
      }
    });
    portalGate('portal', PORTAL_STYLE);
    portalGate('portal_farm', FARM_STYLE);
    portalGate('portal_stone', STONE_STYLE);
    portalGate('portal_sulfurlake', SULFUR_STYLE);
    portalGate('portal_willowisp', WISP_STYLE);
    portalGate('portal_electricity', ELECTRIC_STYLE);
    portalGate('portal_helium', HELIUM_STYLE);
    portalGate('portal_mantlerock', MANTLE_STYLE);
    // v63: Crafter (2x2): open forge under a copper roof, big crucible, five element basins
    make(scene, 'crafter', T * 2, T * 2, g => {
      const ec = EL.ELEMENT_COLORS || {};
      const cols = [['water', 0x3fa9f5], ['air', 0xe8f8ff], ['earth', 0xb07a43], ['fire', 0xff5a2a], ['aether', 0xc77dff]].map(e => {
        const c = ec[e[0]] || e[1];
        return typeof c === 'string' ? parseInt(c.replace('#', ''), 16) || e[1] : c;
      });
      g.fillStyle(0x000000, 0.3); g.fillEllipse(48, 87, 86, 12);
      // chimney behind the roof, with smoke
      g.fillStyle(0x4a4f5e, 1); g.fillRect(66, 8, 18, 34);
      g.fillStyle(0x6c7287, 1); g.fillRect(66, 8, 12, 34);
      g.fillStyle(0x30343f, 1); g.fillRect(63, 5, 24, 6);
      g.fillStyle(cols[4], 0.8); g.fillCircle(62, 6, 4);
      g.fillStyle(cols[0], 0.6); g.fillCircle(55, 4, 3);
      // dark workshop interior and stone floor
      g.fillStyle(0x241a1c, 1); g.fillRect(14, 36, 68, 38);
      g.fillStyle(0xff8a2a, 0.18); g.fillEllipse(48, 58, 58, 36);
      g.fillStyle(0x4a4f5e, 1); g.fillRoundedRect(5, 68, 86, 20, 5);
      g.fillStyle(0x6c7287, 1); g.fillRoundedRect(5, 68, 86, 15, 5);
      // timber posts
      [10, 76].forEach(x => {
        g.fillStyle(0x4a2c18, 1); g.fillRect(x, 36, 10, 38);
        g.fillStyle(0x8a5a32, 1); g.fillRect(x + 1, 36, 5, 37);
        g.fillStyle(0x30343f, 1); g.fillRect(x - 1, 46, 12, 3); g.fillRect(x - 1, 65, 12, 3);
      });
      // copper roof, lit from the upper left
      g.fillStyle(0x6a3018, 1); g.fillTriangle(2, 42, 18, 14, 18, 42); g.fillTriangle(94, 42, 78, 14, 78, 42); g.fillRect(18, 14, 60, 28);
      g.fillStyle(0xc0703a, 1); g.fillTriangle(5, 39, 19, 16, 19, 39); g.fillTriangle(91, 39, 77, 16, 77, 39); g.fillRect(19, 16, 58, 23);
      g.fillStyle(0xe89a58, 1); g.fillTriangle(5, 39, 19, 16, 19, 39); g.fillRect(19, 16, 29, 23);
      g.fillStyle(0xf8c088, 1); g.fillRect(19, 16, 58, 3);
      g.lineStyle(1.5, 0x8a4424, 1);
      [28, 38, 48, 58, 68].forEach(x => g.lineBetween(x, 19, x, 39));
      g.fillStyle(0x4a2010, 1); g.fillRect(2, 39, 92, 4);
      // crucible on iron legs over a fire
      g.fillStyle(0xff5a2a, 1); g.fillTriangle(34, 76, 62, 76, 48, 62);
      g.fillStyle(0xffd060, 1); g.fillTriangle(40, 76, 56, 76, 48, 67);
      g.fillStyle(0x15161c, 1); g.fillTriangle(30, 62, 40, 66, 30, 78); g.fillTriangle(66, 62, 56, 66, 66, 78);
      g.fillStyle(0x23262f, 1); g.fillEllipse(48, 60, 42, 26);
      g.fillStyle(0x4a4f5e, 1); g.fillEllipse(43, 59, 22, 16);
      g.fillStyle(0x9aa1b8, 1); g.fillEllipse(48, 52, 44, 13);
      g.fillStyle(0x23262f, 1); g.fillEllipse(48, 52, 36, 9);
      g.fillStyle(0xffd966, 1); g.fillEllipse(48, 52.5, 32, 7);
      g.fillStyle(0xffffff, 0.95); g.fillEllipse(44, 51.5, 12, 3);
      g.fillStyle(0xfff3b0, 1); g.fillCircle(40, 44, 2); g.fillCircle(54, 41, 2.5); g.fillCircle(48, 47, 1.5);
      // five element basins along the front, fed by a copper pipe
      g.fillStyle(0x6a3018, 1); g.fillRect(14, 74, 68, 4);
      g.fillStyle(0xe89a58, 1); g.fillRect(14, 74, 68, 1.5);
      cols.forEach((c, i) => {
        const x = 16 + i * 16;
        g.fillStyle(0x23262f, 1); g.fillCircle(x, 80, 7.5);
        g.fillStyle(c, 1); g.fillCircle(x, 80, 5.5);
        g.fillStyle(0xffffff, 0.7); g.fillCircle(x - 2, 78, 1.6);
      });
    });
    // v9: Elemental Cistern (stores Matter)
    make(scene, 'cistern', T * 2, T * 2, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(48, 86, 88, 14);
      drawCisternTank(g);
    });
    // v9: Elemental Conduit (channels Power)
    make(scene, 'conduit', T, T, g => {
      g.fillStyle(0x000000, 0.28); g.fillEllipse(24, 41, 36, 9);
      g.fillStyle(0x4a4f5e, 1); g.fillRoundedRect(9, 33, 30, 9, 3);
      g.fillStyle(0x8a90a3, 1); g.fillRoundedRect(9, 32, 30, 8, 3);
      g.fillStyle(0x5f6474, 1); g.fillTriangle(15, 33, 33, 33, 28, 12); g.fillTriangle(15, 33, 28, 12, 20, 12);
      g.fillStyle(0x8a90a3, 1); g.fillTriangle(15, 33, 24, 33, 22, 12); g.fillTriangle(15, 33, 22, 12, 20, 12);
      g.fillStyle(0xc99a1c, 1); g.fillRect(18, 27, 12, 2.5); g.fillRect(20, 21, 8, 2.5);
      g.fillStyle(0xffd34d, 0.3); g.fillCircle(24, 8, 8);
      g.fillStyle(0xffd34d, 1); g.fillCircle(24, 9, 4.5); g.fillTriangle(19.5, 8, 28.5, 8, 24, 0);
      g.fillStyle(0xfff3b0, 1); g.fillCircle(24, 10, 2.6);
      g.fillStyle(0xffffff, 1); g.fillCircle(24, 10.5, 1.2);
      g.fillStyle(0xffd34d, 1); g.fillRect(10, 35, 3, 2); g.fillRect(35, 35, 3, 2);
    });
    // v14: Elemental Generator - squat stone forge with a teal crystal press
    make(scene, 'generator', T, T, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 42, 40, 8);
      // stone forge body
      g.fillStyle(0x3a3e4c, 1); g.fillRoundedRect(6, 20, 36, 22, 4);
      g.fillStyle(0x6c7287, 1); g.fillRoundedRect(6, 19, 36, 19, 4);
      g.fillStyle(0x8a90a3, 1); g.fillRect(9, 21, 30, 2);
      g.fillStyle(0x4a4f5e, 1); g.fillRect(8, 29, 32, 1.5); g.fillRect(16, 22, 1.5, 7); g.fillRect(30, 22, 1.5, 7);
      // glowing furnace mouth
      g.fillStyle(0x14463f, 1); g.fillRoundedRect(15, 29, 18, 11, 4);
      g.fillStyle(0x2a9c88, 1); g.fillRoundedRect(17, 31, 14, 8, 3);
      g.fillStyle(0x5fe0c8, 1); g.fillRoundedRect(19, 33, 10, 5, 2);
      g.fillStyle(0xbffff2, 1); g.fillRect(21, 34, 6, 1.5);
      // press plate on top
      g.fillStyle(0x30343f, 1); g.fillRect(12, 15, 24, 5);
      g.fillStyle(0xc4cada, 1); g.fillRect(12, 14, 24, 2);
      // teal crystal cluster
      g.fillStyle(0x5fe0c8, 0.25); g.fillCircle(24, 8, 9);
      g.fillStyle(0x2a9c88, 1); g.fillTriangle(24, 0, 30, 14, 18, 14);
      g.fillStyle(0x5fe0c8, 1); g.fillTriangle(24, 0, 30, 14, 24, 14);
      g.fillStyle(0xbffff2, 1); g.fillTriangle(24, 0, 24, 14, 18, 14);
      g.fillStyle(0x5fe0c8, 1); g.fillTriangle(14, 6, 18, 14, 10, 14); g.fillTriangle(34, 7, 38, 14, 30, 14);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(22, 7, 1.2);
    });
    // v9: Matter carried by a thief minion
    make(scene, 'fx_carry', 14, 12, g => {
      g.fillStyle(0x5fe0c8, 0.3); g.fillCircle(7, 6, 6);
      g.fillStyle(0x2a9c88, 1); g.fillTriangle(7, 0, 13, 5, 1, 5); g.fillTriangle(1, 5, 13, 5, 7, 12);
      g.fillStyle(0x5fe0c8, 1); g.fillTriangle(7, 0, 13, 5, 7, 5); g.fillTriangle(7, 5, 13, 5, 7, 12);
      g.fillStyle(0xbffff2, 1); g.fillTriangle(7, 0, 7, 5, 1, 5);
    });
    coreDraw = g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(96, 176, 184, 28);
      // main keep body
      g.fillStyle(0x4a4e5c, 1); g.fillRoundedRect(14, 44, 164, 130, 14);
      g.fillStyle(0x7b8195, 1); g.fillRoundedRect(18, 32, 156, 122, 14);
      // stone courses
      g.lineStyle(1, 0x646a7d, 0.8);
      for (let row = 0; row < 8; row++) {
        const y = 52 + row * 14;
        g.lineBetween(26, y, 166, y);
        for (let x = 26 + (row % 2) * 14; x < 166; x += 28) g.lineBetween(x, y, x, y + 14);
      }
      // top parapet with battlements
      g.fillStyle(0x9aa1b6, 1); g.fillRoundedRect(28, 36, 136, 14, 5);
      for (let x = 30; x < 160; x += 20) {
        g.fillStyle(0x4a4e5c, 1); g.fillRect(x, 22, 14, 18);
        g.fillStyle(0x9aa1b6, 1); g.fillRect(x, 20, 14, 16);
        g.fillStyle(0xb9bfd2, 1); g.fillRect(x, 20, 14, 4);
      }
      // corner turrets
      [[26, 40], [166, 40], [26, 142], [166, 142]].forEach(([x, y]) => {
        g.fillStyle(0x3a3e4b, 1); g.fillCircle(x, y + 6, 22);
        g.fillStyle(0x6d7284, 1); g.fillCircle(x, y, 21);
        g.fillStyle(0x8a90a3, 1); g.fillCircle(x - 2, y - 2, 15);
        g.fillStyle(0x6d7284, 1);
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3;
          g.fillRect(x + Math.cos(a) * 13 - 3, y + Math.sin(a) * 13 - 3, 6, 6);
        }
        g.fillStyle(0x1c1e26, 1); g.fillRect(x - 2, y - 4, 4, 9);
      });
      // gate
      g.fillStyle(0x2a2d38, 1); g.fillRoundedRect(76, 128, 40, 46, 4);
      g.fillCircle(96, 130, 20);
      g.fillStyle(0x4a3220, 1); g.fillRect(80, 132, 32, 42); g.fillCircle(96, 132, 16);
      g.lineStyle(2, 0x2a1a0e, 1); g.lineBetween(96, 118, 96, 174);
      g.lineBetween(80, 146, 112, 146); g.lineBetween(80, 160, 112, 160);
      g.fillStyle(0xc9a24a, 1); g.fillCircle(92, 152, 2); g.fillCircle(100, 152, 2);
      // central crystal ringed by the five element gems
      g.fillStyle(0xffffff, 0.25); g.fillCircle(96, 84, 42);
      g.fillStyle(0xffffff, 0.15); g.fillCircle(96, 84, 50);
      g.fillStyle(0xeaf6ff, 1); g.fillTriangle(72, 84, 120, 84, 96, 36); g.fillTriangle(72, 84, 120, 84, 96, 126);
      g.fillStyle(0xbfd9ff, 1); g.fillTriangle(96, 84, 120, 84, 96, 36); g.fillTriangle(96, 84, 120, 84, 96, 126);
      g.fillStyle(0xffffff, 0.8); g.fillTriangle(86, 70, 92, 50, 94, 70);
      EL.ELEMENTS.forEach((el, i) => {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        const gx = 96 + Math.cos(a) * 56, gy = 84 + Math.sin(a) * 50;
        g.fillStyle(0x2a2d38, 1); g.fillCircle(gx, gy, 10);
        g.fillStyle(EL.ELEMENT_COLORS[el], 1); g.fillCircle(gx, gy, 7.5);
        g.fillStyle(0xffffff, 0.6); g.fillCircle(gx - 2, gy - 2, 2);
      });
    };
    make(scene, 'core', 192, 192, coreDraw);
    // v63: Portal Core (4x4): the Core's square fortress built around the Portal's ring and vortex
    // v73: with `el` the vortex, runes and crystal take that element's colour and carry its symbol
    portalKeepDraw = (g, base, el) => {
      const col = el ? colorNum(EL.ELEMENT_COLORS[el]) : 0;
      const st = !el ? base : Object.assign({}, base, {
        rune: mixColor(col, 0xffffff, 0.2),
        arm: [mixColor(col, 0xffffff, 0.85), mixColor(col, 0xffffff, 0.55), mixColor(col, 0xffffff, 0.25)],
        vortex: [0.65, 0.48, 0.32, 0.16, 0].map(a => mixColor(col, 0x000000, a)),
        crystal: [mixColor(col, 0xffffff, 0.8), col]
      });
      g.fillStyle(0x000000, 0.3); g.fillEllipse(96, 176, 184, 28);
      // keep body, stone courses and battlements, as on the Core
      g.fillStyle(st.wall[0], 1); g.fillRoundedRect(14, 44, 164, 130, 14);
      g.fillStyle(st.wall[1], 1); g.fillRoundedRect(18, 32, 156, 122, 14);
      g.lineStyle(1, st.wall[2], 0.8);
      for (let row = 0; row < 8; row++) {
        const y = 52 + row * 14;
        g.lineBetween(26, y, 166, y);
        for (let x = 26 + (row % 2) * 14; x < 166; x += 28) g.lineBetween(x, y, x, y + 14);
      }
      g.fillStyle(st.wall[3], 1); g.fillRoundedRect(28, 36, 136, 14, 5);
      for (let x = 30; x < 160; x += 20) {
        g.fillStyle(st.wall[0], 1); g.fillRect(x, 22, 14, 18);
        g.fillStyle(st.wall[3], 1); g.fillRect(x, 20, 14, 16);
        g.fillStyle(st.spire[1], 1); g.fillRect(x, 20, 14, 4);
      }
      g.lineStyle(3, st.spire[0], 0.9); g.strokeRoundedRect(18, 32, 156, 122, 14);
      // ring gate
      const cx = 96, cy = 88;
      const stone = st.ring || [0x30343f, 0x4a4f5e, 0x6c7287, 0x9aa1b6];
      g.fillStyle(stone[0], 1); g.fillCircle(cx, cy + 4, 60);
      g.fillStyle(stone[1], 1); g.fillCircle(cx, cy + 1, 60);
      g.fillStyle(stone[2], 1); g.fillCircle(cx, cy, 58);
      g.lineStyle(3, stone[3], 1); g.strokeCircle(cx, cy, 56);
      g.lineStyle(2, stone[1], 1);
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8 + Math.PI / 16;
        g.lineBetween(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, cx + Math.cos(a) * 57, cy + Math.sin(a) * 57);
      }
      // energy vortex
      g.fillStyle(stone[0], 1); g.fillCircle(cx, cy, 45);
      g.fillStyle(st.vortex[0], 1); g.fillCircle(cx, cy, 42);
      g.fillStyle(st.vortex[1], 0.75); g.fillEllipse(cx - 2, cy + 1, 74, 70);
      g.fillStyle(st.vortex[2], 0.6); g.fillEllipse(cx + 3, cy - 2, 58, 54);
      g.fillStyle(st.vortex[3], 0.6); g.fillEllipse(cx - 1, cy + 1, 44, 40);
      g.fillStyle(st.vortex[4], 0.7); g.fillEllipse(cx, cy, 30, 28);
      for (let arm = 0; arm < 4; arm++) {
        const pt = i => {
          const t = i / 16, a = arm * Math.PI / 2 + t * 3.4, r = 6 + 33 * t;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        };
        for (let i = 0; i < 16; i++) {
          const p = pt(i), q = pt(i + 1);
          g.lineStyle(5 - i * 0.22, i < 6 ? st.arm[0] : i < 11 ? st.arm[1] : st.arm[2], 0.95 - i * 0.025);
          g.lineBetween(p[0], p[1], q[0], q[1]);
        }
      }
      // the Core's crystal floating in the vortex
      g.fillStyle(st.arm[0], 0.35); g.fillCircle(cx, cy, 20);
      g.fillStyle(0x30343f, 1); g.fillTriangle(cx - 15, cy, cx + 15, cy, cx, cy - 29); g.fillTriangle(cx - 15, cy, cx + 15, cy, cx, cy + 29);
      g.fillStyle(st.crystal[0], 1); g.fillTriangle(cx - 12, cy, cx + 12, cy, cx, cy - 25); g.fillTriangle(cx - 12, cy, cx + 12, cy, cx, cy + 25);
      g.fillStyle(st.crystal[1], 1); g.fillTriangle(cx, cy, cx + 12, cy, cx, cy - 25); g.fillTriangle(cx, cy, cx + 12, cy, cx, cy + 25);
      g.fillStyle(0xffffff, 0.9); g.fillTriangle(cx - 6, cy - 6, cx - 2, cy - 17, cx - 1, cy - 6);
      if (el) { g.lineStyle(4, col, 1); g.strokeCircle(cx, cy, 44); }
      if (st.wheat) wheatWreath(g, cx, cy, 60, 7, 1.1);
      if (st.stones) [-2.75, -2.2, -0.94, -0.39, 0.39, 2.75].forEach((a, i) => rock(g, cx + Math.cos(a) * 61, cy + Math.sin(a) * 61, 8 + (i % 2) * 2, st.base[0], st.base[2], st.base[3]));
      if (el) {
        // medallion with the element's symbol, over the crystal (its tips still show)
        g.fillStyle(col, 0.3); g.fillCircle(cx, cy, 28);
        g.fillStyle(0x23262f, 1); g.fillCircle(cx, cy, 23);
        g.fillStyle(col, 1); g.fillCircle(cx, cy, 21);
        g.fillStyle(mixColor(col, 0x000000, 0.55), 1); g.fillCircle(cx, cy, 17.5);
        g.save(); g.translateCanvas(cx - 24, cy - 24); g.scaleCanvas(1.2, 1.2); ELEMENT_MOTIFS[el](g); g.restore();
      }
      // element gems on the ring: the five base ones, plus the Portal kind's own
      const gems = EL.ELEMENTS.map(el => EL.ELEMENT_COLORS[el]);
      if (st.wheat) gems.push(EL.ELEMENT_COLORS.wheat || 0xf0c648);
      if (st.stones) gems.push(colorNum(EL.ELEMENT_COLORS.stone || 0x9a9a96));
      if (st.vents) gems.push(colorNum(EL.ELEMENT_COLORS.sulfurlake || 0xd8c43a));
      if (st.wisps) gems.push(colorNum(EL.ELEMENT_COLORS.willowisp || 0x9ff0d0));
      if (st.coils) gems.push(colorNum(EL.ELEMENT_COLORS.electricity || 0x7df9ff));
      if (st.balloons) gems.push(colorNum(EL.ELEMENT_COLORS.helium || 0xf6d8ff));
      if (st.magma) gems.push(colorNum(EL.ELEMENT_COLORS.mantlerock || 0xb5482a));
      if (st.vents) [-2.75, -2.2, -0.94, -0.39, 0.39, 2.75].forEach((a, i) => crust(g, cx + Math.cos(a) * 61, cy + Math.sin(a) * 61, 7 + (i % 2) * 2));
      gems.forEach((col, i) => {
        const a = -Math.PI / 2 + i * Math.PI * 2 / gems.length;
        const x = cx + Math.cos(a) * 51, y = cy + Math.sin(a) * 51;
        const on = el && EL.ELEMENTS[i] === el; // the chosen element's gem is larger, in a white setting
        g.fillStyle(on ? 0xffffff : 0x23262f, 1); g.fillCircle(x, y, on ? 12.5 : 9.5);
        g.fillStyle(col, 1); g.fillCircle(x, y, on ? 9.5 : 7);
        g.fillStyle(0xffffff, 0.8); g.fillCircle(x - 2, y - 2, 1.8);
      });
      // stone steps up to the ring, where the Core has its gate
      [[72, 141, 48], [63, 152, 66], [54, 163, 84]].forEach(s => {
        g.fillStyle(st.base[0], 1); g.fillRoundedRect(s[0], s[1], s[2], 13, 4);
        g.fillStyle(st.base[2], 1); g.fillRoundedRect(s[0], s[1], s[2], 8, 3);
        g.fillStyle(st.base[3], 1); g.fillRect(s[0] + 4, s[1] + 1, s[2] - 8, 2);
      });
      g.fillStyle(st.rune, 1); g.fillRect(84, 146, 24, 2);
      // teal runes on the side walls
      [27, 165].forEach(x => { g.fillStyle(st.rune, 1); g.fillRect(x - 2, 74, 4, 12); g.fillRect(x - 2, 94, 4, 12); });
      // corner turrets with the Portal's spires
      [[26, 40], [166, 40], [26, 142], [166, 142]].forEach(([x, y]) => {
        g.fillStyle(st.ring ? st.ring[0] : 0x3a3e4b, 1); g.fillCircle(x, y + 6, 22);
        g.fillStyle(st.ring ? st.ring[1] : 0x6d7284, 1); g.fillCircle(x, y, 21);
        g.fillStyle(st.ring ? st.ring[2] : 0x8a90a3, 1); g.fillCircle(x - 2, y - 2, 15);
        if (st.stones) menhir(g, x, y + 3, 14, 37, st.spire[0], st.spire[1]);
        else if (st.vents) fumarole(g, x, y + 3, 15, 27);
        else if (st.wisps) wispPost(g, x, y + 3, 13, 36);
        else if (st.coils) teslaPost(g, x, y + 3, 13, 37);
        else if (st.balloons) balloonBunch(g, x, y + 2, y < cy ? 14.5 : 17);
        else if (st.magma) crag(g, x, y + 5, 17, 38);
        else {
          g.fillStyle(st.spire[0], 1); g.fillTriangle(x - 13, y + 2, x + 13, y + 2, x, y - 34);
          g.fillStyle(st.spire[1], 1); g.fillTriangle(x - 13, y + 2, x, y + 2, x, y - 34);
        }
        g.fillStyle(st.rune, 1); g.fillRect(x - 13, y + 1, 26, 3);
        if (!st.stones && !st.vents && !st.wisps && !st.coils && !st.balloons && !st.magma) { g.fillStyle(st.arm[0], 1); g.fillCircle(x, y - 34, 3); }
        g.fillStyle(0x1c1e26, 1); g.fillRect(x - 2, y + 8, 4, 8);
      });
      if (st.wheat) [[55, 182], [72, 184], [120, 184], [137, 182]].forEach(p => wheatSheaf(g, p[0], p[1], 1));
      if (st.stones) [[51, 176, 9], [65, 182, 6], [141, 176, 9], [127, 182, 6]].forEach(p => rock(g, p[0], p[1], p[2], st.base[0], st.base[2], st.base[3]));
      if (st.vents) {
        fumarole(g, 52, 184, 10, 18); fumarole(g, 140, 184, 10, 18);
        [[66, 184, 6], [126, 184, 6]].forEach(p => crust(g, p[0], p[1], p[2]));
      }
      if (st.wisps) {
        wispPost(g, 54, 184, 8, 24); wispPost(g, 138, 184, 8, 24);
        wispSwarm(g, [[68, 180, 4], [124, 180, 4], [24, 92, 5], [168, 92, 5], [33, 112, 3], [159, 70, 3], [62, 30, 4], [130, 30, 4]]);
      }
      if (st.coils) {
        teslaPost(g, 54, 184, 9, 27); teslaPost(g, 138, 184, 9, 27);
        [[30, 44, 22, 132], [162, 44, 170, 132]].forEach(p => zap(g, p[0] + (p[0] < 96 ? -8 : 8), p[1] + 16, p[2], p[3], 9, 5, 1.5));
        zap(g, 56, 164, 30, 148, 5, 4, 1.4); zap(g, 136, 164, 162, 148, 5, 4, 1.4);
        [[40, 24], [152, 24], [68, 178], [124, 178]].forEach(p => spark(g, p[0], p[1], 6, 0xfff36a));
      }
      if (st.balloons) {
        g.lineStyle(2.5, 0xf0b63c, 1); g.strokeCircle(cx, cy, 59); g.strokeCircle(cx, cy, 44);
        balloonBunch(g, 54, 182, 13); balloonBunch(g, 138, 182, 13);
        [[60, 15, 7, 1], [132, 13, 7.5, 0], [14, 92, 7, 0], [178, 92, 7, 0]].forEach(b => drifter(g, b));
      }
      if (st.magma) {
        g.lineStyle(2.5, 0xff8a1e, 1); g.strokeCircle(cx, cy, 45);
        [[[30, 56], [42, 68], [32, 80], [40, 92]], [[162, 56], [150, 70], [160, 82], [152, 94]],
          [[24, 112], [40, 118], [36, 130], [52, 140], [50, 152]], [[168, 112], [152, 120], [156, 130], [140, 140], [142, 152]]].forEach(c => glowSeam(g, c));
        [[54, 11, 18], [77, 10, 13], [115, 10, 13], [138, 11, 18]].forEach(p => crag(g, p[0], 38, p[1], p[2]));
        lavaDrip(g, 68, 36, 10, 3); lavaDrip(g, 124, 36, 14, 3); lavaDrip(g, 15, 44, 20, 4); lavaDrip(g, 177, 44, 26, 4);
        lavaDrip(g, 16, 147, 20, 3.5); lavaDrip(g, 176, 147, 18, 3.5);
        lavaPool(g, 48, 179, 20); lavaPool(g, 144, 179, 20);
      }
    };
    make(scene, 'portalcore', 192, 192, g => portalKeepDraw(g, PORTAL_STYLE));
    make(scene, 'portalcore_farm', 192, 192, g => portalKeepDraw(g, FARM_STYLE));
    make(scene, 'portalcore_stone', 192, 192, g => portalKeepDraw(g, STONE_STYLE));
    make(scene, 'portalcore_sulfurlake', 192, 192, g => portalKeepDraw(g, SULFUR_STYLE));
    make(scene, 'portalcore_willowisp', 192, 192, g => portalKeepDraw(g, WISP_STYLE));
    make(scene, 'portalcore_electricity', 192, 192, g => portalKeepDraw(g, ELECTRIC_STYLE));
    make(scene, 'portalcore_helium', 192, 192, g => portalKeepDraw(g, HELIUM_STYLE));
    make(scene, 'portalcore_mantlerock', 192, 192, g => portalKeepDraw(g, MANTLE_STYLE));
    // v64: Crafter results (64x64). Free-standing objects with a dark outline, no round emblem.
    const O = 0x2a1c10;
    make(scene, 'craft_flour', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 58, 52, 8);
      // cloth sack, tied at the neck
      g.fillStyle(O, 1); g.fillRoundedRect(10, 21, 40, 39, 13); g.fillTriangle(19, 4, 41, 4, 30, 24);
      g.fillStyle(0xd9bd8a, 1); g.fillRoundedRect(12, 23, 36, 35, 11); g.fillTriangle(22, 7, 38, 7, 30, 23);
      g.fillStyle(0xf0dcb0, 1); g.fillRoundedRect(15, 25, 22, 29, 9);
      g.fillStyle(0x8a4a2a, 1); g.fillRoundedRect(20, 18, 20, 6, 3);
      g.lineStyle(2, 0x8a4a2a, 1); g.lineBetween(38, 21, 46, 28); g.lineBetween(38, 21, 43, 31);
      // wheat mark
      g.lineStyle(2, 0x9a6a20, 1); g.lineBetween(29, 50, 29, 33);
      g.fillStyle(0x9a6a20, 1);
      [34, 39, 44].forEach(y => { g.fillTriangle(29, y + 4, 22, y - 1, 28, y - 1); g.fillTriangle(29, y + 4, 36, y - 1, 30, y - 1); });
      // heap of white flour spilled in front
      g.fillStyle(O, 1); g.fillTriangle(32, 61, 48, 41, 63, 61);
      g.fillStyle(0xffffff, 1); g.fillTriangle(35, 59, 48, 44, 61, 59);
      g.fillStyle(0xd8dcea, 1); g.fillTriangle(48, 44, 61, 59, 51, 59);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(52, 33, 2); g.fillCircle(57, 40, 1.5); g.fillCircle(46, 37, 1);
    });
    make(scene, 'craft_straw', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 56, 58, 8);
      // stalks sticking out of both ends of a lying bundle
      [-13, -8, -3, 2, 7, 12].forEach((d, i) => {
        g.lineStyle(3, i % 2 ? 0xf6dc72 : 0xc99a2e, 1);
        g.lineBetween(14, 34 + d * 0.5, 2, 34 + d * 1.5); g.lineBetween(50, 34 + d * 0.5, 62, 34 + d * 1.5);
      });
      g.fillStyle(O, 1); g.fillRoundedRect(8, 20, 48, 30, 8);
      g.fillStyle(0xd9a832, 1); g.fillRoundedRect(10, 22, 44, 26, 6);
      g.fillStyle(0xf6dc72, 1); g.fillRoundedRect(10, 22, 44, 11, 6);
      g.lineStyle(1.5, 0xa87a1e, 1);
      [27, 33, 39, 44].forEach((y, i) => { g.lineBetween(12 + i * 2, y, 30 + i * 3, y); g.lineBetween(36 - i, y + 2, 52 - i * 2, y + 2); });
      g.lineStyle(1.5, 0xfff0a8, 1); g.lineBetween(14, 25, 28, 25); g.lineBetween(34, 29, 50, 29);
      // two twine bands
      [19, 40].forEach(x => {
        g.fillStyle(O, 1); g.fillRect(x - 1, 18, 7, 34);
        g.fillStyle(0xa8432a, 1); g.fillRect(x, 19, 5, 32);
      });
    });
    make(scene, 'craft_adobe', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 57, 60, 8);
      const brick = (x, y) => {
        g.fillStyle(O, 1); g.fillRect(x, y, 29, 17);
        g.fillStyle(0xb8673a, 1); g.fillRect(x + 2, y + 2, 25, 13);
        g.fillStyle(0xe29a62, 1); g.fillRect(x + 2, y + 2, 25, 4);
        g.fillStyle(0x8a4424, 1); g.fillRect(x + 2, y + 13, 25, 2);
        // straw bits
        g.lineStyle(1.5, 0xf6dc72, 1); g.lineBetween(x + 5, y + 11, x + 11, y + 8); g.lineBetween(x + 17, y + 7, x + 20, y + 12); g.lineBetween(x + 20, y + 5, x + 25, y + 7);
      };
      brick(2, 40); brick(33, 40); brick(17, 24); brick(26, 7);
    });
    make(scene, 'craft_malt', 64, 64, g => {
      // warm glow
      g.fillStyle(0xff8a2a, 0.18); g.fillEllipse(32, 30, 60, 52);
      g.fillStyle(0xffb04a, 0.3); g.fillEllipse(32, 30, 46, 34);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 58, 48, 8);
      // wooden bowl
      g.fillStyle(O, 1); g.fillTriangle(3, 34, 61, 34, 32, 62); g.fillRoundedRect(12, 36, 40, 24, 10);
      g.fillStyle(0x9a5a2a, 1); g.fillRoundedRect(14, 36, 36, 21, 9); g.fillTriangle(6, 36, 20, 36, 18, 50); g.fillTriangle(58, 36, 44, 36, 46, 50);
      g.fillStyle(0xc9823e, 1); g.fillRect(6, 34, 52, 5);
      // heap of roasted kernels
      g.fillStyle(O, 1); g.fillTriangle(8, 34, 56, 34, 32, 11);
      g.fillStyle(0x5a2a14, 1); g.fillTriangle(11, 34, 53, 34, 32, 14);
      [[32, 17], [26, 22], [37, 23], [20, 28], [31, 27], [43, 28], [15, 32], [26, 32], [37, 32], [48, 32]].forEach((p, i) => {
        g.fillStyle(i % 3 ? 0x8a4420 : 0xb8662c, 1); g.fillEllipse(p[0], p[1], 9, 6);
        g.fillStyle(0xf0a050, 1); g.fillRect(p[0] - 2, p[1] - 2, 3, 1.5);
      });
      // rising embers
      g.fillStyle(0xffc060, 1); g.fillTriangle(17, 16, 20, 7, 23, 16); g.fillTriangle(43, 14, 46, 4, 49, 14);
      g.fillStyle(0xfff07a, 1); g.fillCircle(20, 14, 2); g.fillCircle(46, 12, 2); g.fillCircle(32, 6, 1.5);
    });
    make(scene, 'craft_manna', 64, 64, g => {
      g.fillStyle(0xfff3b0, 0.08); g.fillEllipse(32, 34, 62, 54);
      // flakes of glowing bread: irregular golden-white shards
      const flake = (pts) => {
        const cx = pts.reduce((n, p) => n + p[0], 0) / pts.length, cy = pts.reduce((n, p) => n + p[1], 0) / pts.length;
        const fan = (col, k) => {
          g.fillStyle(col, 1);
          pts.forEach((p, i) => {
            const q = pts[(i + 1) % pts.length];
            g.fillTriangle(cx, cy, cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, cx + (q[0] - cx) * k, cy + (q[1] - cy) * k);
          });
        };
        fan(0xb8862c, 1.18); fan(0xffe08a, 1); fan(0xfffbe6, 0.62);
      };
      flake([[6, 42], [18, 34], [31, 39], [28, 52], [13, 55]]);
      flake([[33, 42], [47, 35], [58, 44], [52, 56], [37, 54]]);
      flake([[19, 20], [35, 12], [46, 22], [41, 36], [25, 34]]);
      // aether sparkles
      [[12, 17, 8], [53, 19, 9], [32, 52, 6], [48, 7, 4]].forEach(p => {
        const x = p[0], y = p[1], r = p[2], w = r * 0.32;
        g.fillStyle(0xc77dff, 1);
        g.fillTriangle(x - w, y, x + w, y, x, y - r); g.fillTriangle(x - w, y, x + w, y, x, y + r);
        g.fillTriangle(x, y - w, x, y + w, x - r, y); g.fillTriangle(x, y - w, x, y + w, x + r, y);
        g.fillStyle(0xf3dcff, 1); g.fillCircle(x, y, w * 0.8);
      });
    });
    // v70: Level 2 Crafter results
    make(scene, 'craft_bread', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 56, 60, 9);
      // long crusty loaf with three pale score cuts
      g.fillStyle(O, 1); g.fillRoundedRect(2, 24, 60, 32, 15);
      g.fillStyle(0xa85e1e, 1); g.fillRoundedRect(4, 26, 56, 28, 13);
      g.fillStyle(0xd68a30, 1); g.fillRoundedRect(5, 27, 54, 19, 9);
      g.fillStyle(0xf0b050, 1); g.fillRoundedRect(10, 28, 44, 7, 3.5);
      [15, 29, 43].forEach(x => {
        g.lineStyle(8, 0x8a4a14, 1); g.lineBetween(x, 45, x + 9, 29);
        g.lineStyle(4.5, 0xffe6ac, 1); g.lineBetween(x + 0.6, 44, x + 8.4, 30);
      });
      // steam
      g.lineStyle(2.5, 0xffffff, 0.85);
      [18, 32, 46].forEach(x => {
        g.beginPath(); g.moveTo(x, 20); g.lineTo(x - 3, 15); g.lineTo(x + 1, 10); g.lineTo(x - 2, 4); g.strokePath();
      });
    });
    make(scene, 'craft_strawbale', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(34, 58, 58, 9);
      // round bale: side of the drum, then the rolled end facing the player
      g.fillStyle(O, 1); g.fillCircle(42, 30, 22); g.fillCircle(24, 36, 23); g.fillTriangle(13, 16, 36, 9, 40, 40); g.fillTriangle(31, 56, 54, 47, 30, 40);
      g.fillStyle(0xb8862a, 1); g.fillCircle(42, 30, 20); g.fillTriangle(16, 17, 37, 11, 38, 40); g.fillTriangle(31, 54, 52, 46, 30, 40);
      g.lineStyle(1.5, 0x8a6418, 1);
      [[22, 16, 40, 11], [32, 18, 54, 16], [40, 26, 61, 27], [44, 38, 60, 37], [40, 48, 52, 45]].forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      g.fillStyle(O, 1); g.fillCircle(24, 36, 21.5);
      g.fillStyle(0xf0cc55, 1); g.fillCircle(24, 36, 20);
      // spiral of rolled straw
      g.lineStyle(2, 0xa87a1e, 1); g.beginPath();
      for (let i = 0; i <= 70; i++) {
        const t = i / 70, a = t * Math.PI * 6.4, r = 1 + t * 17, x = 24 + Math.cos(a) * r, y = 36 + Math.sin(a) * r;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokePath();
      // two green twine ties round the drum
      [[[31, 14.5], [46, 21], [49, 46]], [[39, 10], [56, 18], [58, 40]]].forEach(p => {
        [[6, O], [3.5, 0x4f9a3a]].forEach(w => {
          g.lineStyle(w[0], w[1], 1); g.lineBetween(p[0][0], p[0][1], p[1][0], p[1][1]); g.lineBetween(p[1][0], p[1][1], p[2][0], p[2][1]);
        });
      });
      // loose stalks
      g.lineStyle(2, 0xf6dc72, 1);
      g.lineBetween(6, 26, 1, 20); g.lineBetween(9, 52, 2, 58); g.lineBetween(30, 56, 38, 62); g.lineBetween(52, 14, 60, 6);
    });
    make(scene, 'craft_homestead', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 62, 8);
      g.fillStyle(O, 1); g.fillRect(43, 7, 10, 18); g.fillRect(9, 27, 46, 31);
      g.fillStyle(0xb8673a, 1); g.fillRect(45, 9, 6, 16);
      g.fillStyle(0xd89058, 1); g.fillRect(11, 29, 42, 27);
      g.fillStyle(O, 1); g.fillTriangle(1, 33, 63, 33, 32, 3);
      g.fillStyle(0xb8862c, 1); g.fillTriangle(5, 31, 59, 31, 32, 6);
      g.fillStyle(0xf0c648, 1); g.fillTriangle(5, 31, 32, 31, 32, 6);
      g.lineStyle(1.2, 0x8a6418, 1);
      [-20, -10, 10, 20].forEach(d => g.lineBetween(32 + d * 0.3, 14, 32 + d, 30));
      g.fillStyle(0xc77dff, 1); g.fillTriangle(32, 14, 36, 20, 28, 20); g.fillTriangle(28, 20, 36, 20, 32, 26);
      g.fillStyle(0x1c1530, 1); g.fillRoundedRect(25, 37, 14, 20, 5);
      g.fillStyle(0x7dffb0, 1); g.fillRoundedRect(28, 40, 8, 14, 3);
      g.fillStyle(0xc77dff, 1); g.fillRect(14, 36, 7, 7); g.fillRect(43, 36, 7, 7);
      // fence
      g.fillStyle(O, 1); g.fillRect(1, 48, 62, 6);
      g.fillStyle(0x8a5a2a, 1); g.fillRect(2, 49, 60, 4);
      for (let x = 1; x <= 56; x += 11) {
        g.fillStyle(O, 1); g.fillRect(x, 45, 7, 16); g.fillTriangle(x, 46, x + 7, 46, x + 3.5, 39);
        g.fillStyle(0xdcb478, 1); g.fillRect(x + 1.5, 45, 4, 14.5); g.fillTriangle(x + 1.5, 46, x + 5.5, 46, x + 3.5, 42);
      }
    });
    make(scene, 'craft_ale', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(30, 59, 52, 8);
      // handle
      g.lineStyle(10, O, 1); g.strokeRoundedRect(38, 27, 20, 23, 8);
      g.lineStyle(5, 0x9a6a34, 1); g.strokeRoundedRect(38, 27, 20, 23, 8);
      // wooden tankard with iron hoops
      g.fillStyle(O, 1); g.fillRoundedRect(8, 18, 38, 42, 5);
      g.fillStyle(0xb8753a, 1); g.fillRect(10, 20, 34, 38);
      g.fillStyle(0xe09c54, 1); g.fillRect(13, 20, 7, 38);
      g.lineStyle(1.5, 0x6a3c18, 1); [21, 32].forEach(x => g.lineBetween(x, 20, x, 58));
      [28, 48].forEach(y => { g.fillStyle(O, 1); g.fillRect(8, y, 38, 7); g.fillStyle(0xaab4c0, 1); g.fillRect(9, y + 1.5, 36, 4); });
      // foam head spilling over the rim
      const foam = [[13, 18, 8], [23, 12, 10], [35, 14, 9], [43, 19, 6], [27, 20, 8], [13, 27, 4], [13, 33, 3]];
      foam.forEach(c => { g.fillStyle(O, 1); g.fillCircle(c[0], c[1], c[2] + 2); });
      foam.forEach(c => { g.fillStyle(0xe8dcc0, 1); g.fillCircle(c[0], c[1], c[2]); });
      foam.forEach(c => { g.fillStyle(0xfffdf2, 1); g.fillCircle(c[0] - 1, c[1] - 1.5, c[2] * 0.75); });
      g.fillStyle(0xfffdf2, 1); g.fillCircle(50, 10, 3); g.fillCircle(55, 17, 2);
    });
    make(scene, 'craft_mannabread', 64, 64, g => {
      g.fillStyle(0xc77dff, 0.16); g.fillCircle(32, 33, 31);
      g.fillStyle(0xd9a0ff, 0.28); g.fillCircle(32, 33, 25);
      g.fillStyle(0x000000, 0.25); g.fillEllipse(32, 59, 36, 7);
      // round floating boule: violet crust, golden top
      g.fillStyle(0x2a1040, 1); g.fillEllipse(32, 36, 48, 40);
      g.fillStyle(0x8a3ec8, 1); g.fillEllipse(32, 36, 44, 36);
      g.fillStyle(0xe8a838, 1); g.fillEllipse(32, 32, 40, 27);
      g.fillStyle(0xffd860, 1); g.fillEllipse(31, 29, 32, 18);
      // glowing cross cut
      [[8, 0x8a3ec8], [5, 0xd9a0ff], [2, 0xffffff]].forEach(w => {
        g.lineStyle(w[0], w[1], 1); g.lineBetween(21, 23, 43, 41); g.lineBetween(43, 23, 21, 41);
      });
      // sparkles
      [[8, 13, 7], [55, 12, 8], [58, 48, 5], [32, 7, 5]].forEach(p => {
        const x = p[0], y = p[1], r = p[2], w = r * 0.3;
        g.fillStyle(0xfff3b0, 1);
        g.fillTriangle(x - w, y, x + w, y, x, y - r); g.fillTriangle(x - w, y, x + w, y, x, y + r);
        g.fillTriangle(x, y - w, x, y + w, x - r, y); g.fillTriangle(x, y - w, x, y + w, x + r, y);
      });
    });
    // v66: Gravel Crafter results. Five stones, told apart by silhouette and colour.
    const poly = (g, pts, col, a) => {
      g.fillStyle(col, a === undefined ? 1 : a);
      g.fillPoints(pts.map(p => ({ x: p[0], y: p[1] })), true);
    };
    const rim = (g, pts, col, w) => {
      g.lineStyle(w, col, 1);
      g.strokePoints(pts.map(p => ({ x: p[0], y: p[1] })), true, true);
    };
    // Concrete: a smooth cast cube with form-tie holes, a trowel standing against it
    make(scene, 'craft_concrete', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(30, 58, 56, 9);
      const body = [[4, 24], [18, 11], [52, 11], [52, 46], [40, 59], [4, 59]];
      poly(g, body, 0x8f959c);
      poly(g, [[4, 24], [18, 11], [52, 11], [40, 24]], 0xd9dde0);
      poly(g, [[40, 24], [52, 11], [52, 46], [40, 59]], 0x71777f);
      g.fillStyle(0xaeb3b8, 1); g.fillRect(4, 24, 36, 35);
      g.lineStyle(1.5, 0x8f959c, 1); g.lineBetween(5, 41, 39, 41);
      [[11, 32], [32, 32], [11, 51], [32, 51]].forEach(p => {
        g.fillStyle(0x565b63, 1); g.fillCircle(p[0], p[1], 2.5);
        g.fillStyle(0xd9dde0, 1); g.fillRect(p[0] - 1, p[1] + 2, 3, 1);
      });
      rim(g, body, O, 2);
      // trowel: steel blade, neck and wooden grip
      const blade = [[36, 50], [51, 25], [61, 53]];
      poly(g, blade, 0xe8f2fa); poly(g, [[51, 25], [61, 53], [50, 48]], 0x9fb4c6);
      rim(g, blade, O, 2);
      g.lineStyle(4, O, 1); g.lineBetween(50, 43, 56, 20);
      g.lineStyle(7, O, 1); g.lineBetween(55, 21, 59, 6);
      g.lineStyle(4, 0xc9823e, 1); g.lineBetween(55.3, 20, 58.7, 7);
    });
    // Pumice: a pale, pitted, rounded stone hovering over its shadow
    make(scene, 'craft_pumice', 64, 64, g => {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(34, 58, 30, 6);
      const lumps = [[24, 27, 15], [40, 22, 15], [47, 33, 12], [34, 35, 15], [20, 35, 11]];
      lumps.forEach(c => { g.fillStyle(O, 1); g.fillCircle(c[0], c[1], c[2] + 2); });
      lumps.forEach(c => { g.fillStyle(0xd8c6a4, 1); g.fillCircle(c[0], c[1], c[2]); });
      lumps.forEach(c => { g.fillStyle(0xf4e9cf, 1); g.fillCircle(c[0] - 2, c[1] - 3, c[2] - 4); });
      [[24, 22, 4], [39, 16, 3], [44, 29, 4.5], [31, 34, 3.5], [19, 36, 3], [38, 43, 2.5], [52, 36, 2], [32, 23, 2]].forEach(p => {
        g.fillStyle(0x9c8462, 1); g.fillCircle(p[0], p[1], p[2]);
        g.fillStyle(0x6e583c, 1); g.fillCircle(p[0] - 0.5, p[1] - 0.8, p[2] * 0.65);
      });
      // air streaks
      g.lineStyle(2.5, 0xbfeaff, 1);
      g.lineBetween(2, 24, 8, 24); g.lineBetween(1, 33, 6, 33); g.lineBetween(4, 50, 20, 50); g.lineBetween(26, 54, 46, 54); g.lineBetween(52, 49, 62, 49);
    });
    // Bedrock: a wide, low, dark slab in heavy layers, pressing into the ground
    make(scene, 'craft_bedrock', 64, 64, g => {
      g.fillStyle(0x000000, 0.45); g.fillEllipse(32, 56, 64, 13);
      const body = [[1, 32], [13, 18], [50, 16], [63, 30], [62, 54], [52, 59], [9, 58], [2, 52]];
      poly(g, body, 0x3b3440);
      poly(g, [[1, 32], [13, 18], [50, 16], [63, 30], [44, 34], [20, 32]], 0x776c80);
      poly(g, [[2, 42], [22, 40], [40, 44], [62, 40], [62, 47], [40, 51], [22, 47], [2, 49]], 0x574d60);
      g.lineStyle(2, 0x17121c, 1);
      [[2, 41, 22, 39], [22, 39, 40, 43], [40, 43, 62, 39], [2, 50, 22, 48], [22, 48, 40, 52], [40, 52, 62, 48]]
        .forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      g.lineBetween(24, 20, 30, 27); g.lineBetween(30, 27, 28, 32);
      g.lineStyle(2, 0xb4a8bc, 1);
      [[1, 32, 20, 32], [20, 32, 44, 34], [44, 34, 63, 30], [13, 18, 50, 16]].forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      rim(g, body, 0x120d16, 2.5);
    });
    // Slag: a jagged black clinker with glowing cracks
    make(scene, 'craft_slag', 64, 64, g => {
      g.fillStyle(0xff6a14, 0.16); g.fillEllipse(32, 36, 62, 54);
      g.fillStyle(0xff8a24, 0.25); g.fillEllipse(32, 54, 58, 14);
      const body = [[3, 52], [10, 37], [7, 26], [19, 27], [22, 8], [33, 20], [44, 11], [46, 27], [60, 24], [54, 40], [62, 53], [46, 59], [30, 56], [15, 60]];
      poly(g, body, 0x231a1c);
      poly(g, [[10, 37], [19, 27], [22, 8], [33, 20], [27, 33]], 0x4a3a3c);
      poly(g, [[33, 20], [44, 11], [46, 27], [38, 31]], 0x3a2c2e);
      rim(g, body, 0x0c0708, 2);
      const cracks = [[12, 50, 23, 42], [23, 42, 27, 33], [27, 33, 38, 31], [38, 31, 46, 27], [27, 33, 33, 20],
        [23, 42, 37, 47], [37, 47, 34, 56], [37, 47, 50, 41], [50, 41, 54, 51], [50, 41, 54, 30]];
      [[6, 0xd8380e], [3.5, 0xff8a1e], [1.2, 0xffe27a]].forEach(([w, c]) => {
        g.lineStyle(w, c, 1);
        cracks.forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
        g.fillStyle(c, 1);
        [[23, 42], [37, 47], [27, 33], [50, 41]].forEach(p => g.fillCircle(p[0], p[1], w * 0.7));
      });
      g.fillStyle(0xffc050, 1); g.fillCircle(11, 15, 2); g.fillCircle(55, 12, 1.5); g.fillCircle(34, 5, 1.5);
    });
    // Runestone: a tall standing stone with a glowing violet rune
    make(scene, 'craft_runestone', 64, 64, g => {
      g.fillStyle(0xc77dff, 0.14); g.fillEllipse(32, 32, 48, 62);
      g.fillStyle(0x000000, 0.35); g.fillEllipse(32, 59, 44, 8);
      const body = [[17, 58], [19, 28], [21, 14], [27, 5], [35, 2], [42, 8], [45, 20], [46, 40], [48, 58]];
      poly(g, body, 0x66737c);
      poly(g, [[17, 58], [19, 28], [21, 14], [27, 5], [35, 2], [31, 10], [27, 20], [25, 58]], 0x93a2aa);
      poly(g, [[42, 8], [45, 20], [46, 40], [48, 58], [40, 58], [39, 18]], 0x485259);
      rim(g, body, O, 2);
      const rune = [[32, 13, 32, 45], [32, 17, 40, 24], [40, 24, 32, 31], [32, 29, 25, 37], [32, 37, 39, 45]];
      [[7, 0xa04ae0, 0.4], [4, 0xc77dff, 1], [1.5, 0xf6e4ff, 1]].forEach(([w, c, a]) => {
        g.lineStyle(w, c, a);
        rune.forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      });
      // grass tufts at the foot
      [[17, 59], [27, 60], [46, 59]].forEach(p => {
        poly(g, [[p[0] - 6, p[1]], [p[0] - 4, p[1] - 6], [p[0] - 1, p[1] - 2], [p[0] + 1, p[1] - 8], [p[0] + 3, p[1] - 2], [p[0] + 6, p[1] - 5], [p[0] + 6, p[1]]], 0x4f8a3a);
      });
    });
    // v66: Slag burst when an element block breaks (192 px = 4 cells); shown once and faded out
    make(scene, 'fx_slag', 192, 192, g => {
      const C = 96;
      [[90, 0.07], [70, 0.08], [48, 0.11], [28, 0.18]].forEach(([r, a]) => { g.fillStyle(0xff6a14, a); g.fillCircle(C, C, r); });
      // flying streaks and molten gobs
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8 + (k % 3) * 0.09, r = [86, 62, 74, 52][k % 4], s = [6, 4.5, 5.5, 4][k % 4];
        const ux = Math.cos(a), uy = Math.sin(a), x = C + ux * r, y = C + uy * r;
        poly(g, [[C + ux * 14, C + uy * 14], [x - uy * s * 0.8, y + ux * s * 0.8], [x + uy * s * 0.8, y - ux * s * 0.8]], 0xff7a1e, 0.55);
        g.fillStyle(0xd8380e, 0.95); g.fillCircle(x, y, s);
        g.fillStyle(0xffb02e, 1); g.fillCircle(x, y, s * 0.65);
        g.fillStyle(0xffee9a, 1); g.fillCircle(x, y, s * 0.3);
      }
      // black crust fragments
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + 0.25, r = 34 + (k * 17) % 33, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
        poly(g, [[x - 5, y + 1], [x, y - 4], [x + 5, y - 1], [x + 1, y + 5]], 0x2a1a18, 0.95);
        g.fillStyle(0xff8a24, 1); g.fillRect(x - 2, y, 4, 1.5);
      }
      // small embers
      for (let k = 0; k < 30; k++) {
        const a = k * 2.4, r = 24 + (k * 29) % 68;
        g.fillStyle(k % 3 ? 0xffc050 : 0xff6a14, 0.9); g.fillCircle(C + Math.cos(a) * r, C + Math.sin(a) * r, 1.2 + (k % 3) * 0.6);
      }
      // hot centre
      g.fillStyle(0xffb02e, 0.45); g.fillCircle(C, C, 17);
      g.fillStyle(0xfff0a0, 0.7); g.fillCircle(C, C, 8);
    });
    // v78: Level 2 Crafter, Stone Core. Plaster: a wooden pail of wet white plaster and a float trowel
    make(scene, 'craft_plaster', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 58, 58, 9);
      // pail handle
      g.lineStyle(5, O, 1); g.beginPath(); g.arc(25, 27, 19, Math.PI, Math.PI * 2); g.strokePath();
      g.lineStyle(2, 0xb9c2cc, 1); g.beginPath(); g.arc(25, 27, 19, Math.PI, Math.PI * 2); g.strokePath();
      const pail = [[4, 28], [46, 28], [41, 58], [9, 58]];
      poly(g, pail, 0xa8692f);
      poly(g, [[36, 28], [46, 28], [41, 58], [34, 58]], 0x7a4a20);
      g.lineStyle(1.5, 0x6a3f1a, 1); g.lineBetween(15, 30, 17, 57); g.lineBetween(26, 30, 26, 57);
      g.fillStyle(0x59626e, 1); g.fillRect(6, 37, 38, 4); g.fillRect(8, 50, 34, 4);
      rim(g, pail, O, 2);
      // heaped plaster and drips
      const heap = [[13, 27, 9], [25, 22, 12], [37, 27, 9]];
      g.fillStyle(O, 1); heap.forEach(c => g.fillCircle(c[0], c[1], c[2] + 2)); g.fillRoundedRect(2, 24, 46, 10, 4);
      g.fillStyle(0xf7f5ee, 1); heap.forEach(c => g.fillCircle(c[0], c[1], c[2])); g.fillRoundedRect(4, 26, 42, 6, 3);
      g.fillRoundedRect(9, 29, 7, 15, 3.5); g.fillRoundedRect(29, 29, 5, 9, 2.5);
      g.fillStyle(0xffffff, 1); g.fillCircle(22, 18, 5);
      g.lineStyle(1.5, 0xc9c4b6, 1); g.beginPath(); g.arc(27, 24, 7, 3.6, 5.6); g.strokePath();
      // float trowel leaning on the right, a smear of plaster on it
      const blade = [[39, 47], [58, 36], [63, 46], [44, 58]];
      poly(g, blade, 0x9fb4c6); rim(g, blade, O, 2);
      poly(g, [[42, 47], [52, 42], [56, 47], [46, 54]], 0xf7f5ee);
      g.lineStyle(7, O, 1); g.lineBetween(51, 44, 47, 33); g.lineBetween(47, 33, 56, 28);
      g.lineStyle(3.5, 0xe0a050, 1); g.lineBetween(51, 43, 47, 33); g.lineBetween(47, 33, 55, 28.5);
    });
    // Slate: thin blue-grey split sheets, loosely stacked, sharp edged
    make(scene, 'craft_slate', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 57, 60, 10);
      // a sheet: top face and a thin front edge
      const sheet = (top, t, face, edge, shine) => {
        const [a, b, c, d] = top;
        const side = [a, d, c, [c[0], c[1] + t], [d[0], d[1] + t], [a[0], a[1] + t]];
        poly(g, side, edge); rim(g, side, O, 2);
        poly(g, top, face); rim(g, top, O, 2);
        g.lineStyle(1.5, shine, 1); g.lineBetween(a[0] + 3, a[1] - 0.5, b[0] + 1, b[1] + 2);
      };
      sheet([[3, 45], [20, 37], [61, 43], [43, 53]], 5, 0x55718c, 0x33465a, 0x93b4d0);
      sheet([[8, 33], [27, 27], [62, 30], [47, 41]], 4, 0x668aa8, 0x3c536a, 0xa9cbe4);
      sheet([[2, 24], [18, 14], [57, 19], [39, 31]], 4, 0x7a9fbd, 0x46607a, 0xd4ecfc);
      g.lineStyle(1.5, 0x4d6a86, 1);
      g.lineBetween(16, 23, 29, 19); g.lineBetween(29, 19, 36, 23); g.lineBetween(36, 23, 45, 21);
      // a split chip
      const chip = [[47, 10], [56, 3], [60, 11]];
      poly(g, chip, 0x7a9fbd); rim(g, chip, O, 1.5);
    });
    // Light Concrete: a pale, bubbly cast block floating on two small wings
    make(scene, 'craft_lightconcrete', 64, 64, g => {
      g.fillStyle(0x000000, 0.2); g.fillEllipse(32, 59, 30, 6);
      // wings behind the block
      [-1, 1].forEach(s => {
        const X = x => 32 + s * x;
        const wing = [[X(11), 30], [X(18), 16], [X(31), 8], [X(28), 18], [X(31), 20], [X(26), 27], [X(29), 31], [X(14), 40]];
        poly(g, wing, 0xffffff); rim(g, wing, O, 2);
        g.lineStyle(1.5, 0x8fc8ee, 1);
        g.lineBetween(X(15), 31, X(27), 19); g.lineBetween(X(16), 35, X(26), 28);
      });
      const body = [[14, 24], [23, 16], [50, 16], [50, 40], [41, 49], [14, 49]];
      poly(g, body, 0xcfdbe4);
      poly(g, [[14, 24], [23, 16], [50, 16], [41, 24]], 0xf6fbff);
      poly(g, [[41, 24], [50, 16], [50, 40], [41, 49]], 0x9fb3c4);
      rim(g, body, O, 2);
      g.lineStyle(1, 0x9fb3c4, 1); g.lineBetween(15, 24, 41, 24); g.lineBetween(41, 24, 41, 48);
      [[20, 30, 3], [32, 29, 2], [27, 39, 4], [37, 43, 2.5], [18, 43, 2], [36, 34, 2], [45, 31, 2], [46, 40, 1.5], [31, 20, 1.8]].forEach(p => {
        g.fillStyle(0x7e95a9, 1); g.fillCircle(p[0], p[1], p[2]);
        g.fillStyle(0xf6fbff, 1); g.fillCircle(p[0] + 0.6, p[1] + 0.8, p[2] * 0.55);
      });
      // lift streaks
      g.lineStyle(2.5, 0xbfeaff, 1); g.lineBetween(20, 53, 20, 57); g.lineBetween(32, 52, 32, 56); g.lineBetween(44, 53, 44, 57);
    });
    // Burning Ash: a heap of grey ash blowing apart, live embers flying out
    make(scene, 'craft_burningash', 64, 64, g => {
      g.fillStyle(0xff6a14, 0.18); g.fillCircle(32, 33, 31);
      const puffs = [[20, 40, 11], [44, 40, 11], [32, 44, 13], [17, 27, 7], [46, 25, 8], [30, 19, 7], [32, 32, 10]];
      g.fillStyle(O, 1); puffs.forEach(c => g.fillCircle(c[0], c[1], c[2] + 2));
      g.fillStyle(0x6d6668, 1); puffs.forEach(c => g.fillCircle(c[0], c[1], c[2]));
      g.fillStyle(0x968e8d, 1); puffs.forEach(c => g.fillCircle(c[0] - 2, c[1] - 2.5, c[2] * 0.6));
      // glowing heart of the heap
      const bed = [[13, 50], [22, 38], [28, 43], [33, 31], [38, 42], [45, 38], [51, 50], [32, 55]];
      poly(g, bed, 0xd8380e); rim(g, bed, O, 1.5);
      poly(g, [[20, 49], [27, 45], [33, 38], [38, 48], [45, 47], [32, 53]], 0xffa424);
      poly(g, [[27, 50], [32, 44], [37, 50], [32, 52]], 0xffee9a);
      // embers with tails, flying outward
      [[8, 12, 3.5], [56, 10, 4], [5, 36, 2.5], [59, 34, 3], [33, 5, 3], [20, 7, 2], [46, 5, 2]].forEach(([x, y, r]) => {
        const dx = 32 - x, dy = 40 - y, d = Math.hypot(dx, dy);
        g.lineStyle(r, 0xd8380e, 0.8); g.lineBetween(x, y, x + dx / d * 8, y + dy / d * 8);
        g.fillStyle(0xff8a1e, 1); g.fillCircle(x, y, r);
        g.fillStyle(0xffee9a, 1); g.fillCircle(x, y, r * 0.5);
      });
    });
    // Earth Runestone: the Runestone's stone cut from brown earth, mossy, with an amber rune
    make(scene, 'craft_earthrunestone', 64, 64, g => {
      g.fillStyle(0xffb02e, 0.16); g.fillEllipse(32, 32, 50, 62);
      g.fillStyle(0x000000, 0.35); g.fillEllipse(32, 59, 52, 9);
      const body = [[15, 56], [16, 28], [19, 14], [26, 6], [36, 3], [44, 9], [47, 20], [49, 40], [50, 56]];
      poly(g, body, 0x86552f);
      poly(g, [[15, 56], [16, 28], [19, 14], [26, 6], [36, 3], [31, 11], [25, 20], [23, 56]], 0xb07a46);
      poly(g, [[44, 9], [47, 20], [49, 40], [50, 56], [42, 56], [41, 19]], 0x5c3920);
      rim(g, body, O, 2);
      // moss cap hanging over the top
      const moss = [[18, 17], [23, 8], [31, 3], [40, 4], [46, 13], [46, 19], [42, 15], [39, 19], [35, 11], [30, 13], [27, 10], [23, 18], [21, 14]];
      poly(g, moss, 0x6fae3c); rim(g, moss, O, 1.5);
      const rune = [[32, 17, 32, 46], [32, 21, 40, 27], [40, 27, 32, 33], [32, 33, 24, 27], [24, 27, 32, 21], [32, 38, 25, 45], [32, 38, 39, 45]];
      [[7, 0xc8720e, 0.55], [4, 0xffc23a, 1], [1.5, 0xfff6c8, 1]].forEach(([w, c, a]) => {
        g.lineStyle(w, c, a);
        rune.forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      });
      // heaped earth and pebbles at the foot
      const mound = [[3, 60], [9, 53], [18, 51], [25, 55], [33, 53], [44, 55], [50, 50], [57, 54], [61, 60]];
      poly(g, mound, 0x6b4324); rim(g, mound, O, 1.5);
      [[13, 56, 3], [29, 57, 2], [49, 55, 3]].forEach(p => { g.fillStyle(0xc49a68, 1); g.fillCircle(p[0], p[1], p[2]); });
    });
    // v78: Burning Ash burst when a structure or block falls (192 px = radius 96); shown once and faded
    make(scene, 'fx_ash', 192, 192, g => {
      const C = 96;
      const at = (a, r) => [C + Math.cos(a) * r, C + Math.sin(a) * r];
      // shock ring
      g.lineStyle(10, 0xff6a14, 0.14); g.strokeCircle(C, C, 82);
      g.lineStyle(2.5, 0xffc050, 0.6); g.strokeCircle(C, C, 86);
      // rolling ring of ash clouds, hollow in the middle: overlapping billows, dark under, pale on top
      const billows = (n, r, size, col, alpha, turn) => {
        for (let k = 0; k < n; k++) {
          const p = at(k * Math.PI * 2 / n + turn, r + [0, 6, -3, 3][k % 4]);
          g.fillStyle(col, alpha); g.fillCircle(p[0], p[1], size - [0, 3, 1, 4][k % 4]);
        }
      };
      billows(22, 55, 17, 0x2e282a, 0.42, 0);
      billows(19, 60, 13, 0x5e5658, 0.5, 0.11);
      billows(17, 65, 9, 0x8d8583, 0.55, 0.27);
      billows(15, 70, 5, 0xbdb5b2, 0.55, 0.05);
      billows(11, 46, 4, 0xff7a1e, 0.6, 0.35);
      // embers flying out on curled tails
      for (let k = 0; k < 18; k++) {
        const a = k * Math.PI / 9 + 0.17, r = [90, 76, 84][k % 3], s = [4, 3, 2.5][k % 3];
        const t = at(a - 0.14, r - 20), m = at(a - 0.05, r - 9), p = at(a, r);
        g.lineStyle(s * 0.8, 0xd8380e, 0.55); g.lineBetween(t[0], t[1], m[0], m[1]);
        g.lineStyle(s * 1.4, 0xff7a1e, 0.9); g.lineBetween(m[0], m[1], p[0], p[1]);
        g.fillStyle(0xffa424, 1); g.fillCircle(p[0], p[1], s);
        g.fillStyle(0xffee9a, 1); g.fillCircle(p[0], p[1], s * 0.5);
      }
      // ash flakes
      for (let k = 0; k < 40; k++) {
        const p = at(k * 2.4, 30 + (k * 29) % 62);
        g.fillStyle(k % 4 ? 0xcfc8c4 : 0xffc050, 0.85); g.fillRect(p[0] - 1.5, p[1] - 1, 3, 2);
      }
    });
    // v67: Hot Spring Crafter results. Water, wood, terraces, cauldron and flask.
    // a rising steam wisp: round dabs along an S curve, thinning upwards
    const wisp = (g, x, y, h, amp, r) => {
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        g.fillStyle(0xf2fbff, 0.8 - t * 0.45);
        g.fillCircle(x + Math.sin(t * Math.PI * 2) * amp, y - t * h, r * (1 - t * 0.45));
      }
    };
    // Thermal Bath: a wide round pool in a ring of stones, steam above
    make(scene, 'craft_thermalbath', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 55, 62, 14);
      g.fillStyle(O, 1); g.fillEllipse(32, 45, 62, 34);
      g.fillStyle(0x59606c, 1); g.fillEllipse(32, 45, 58, 30);
      g.fillStyle(0x17807c, 1); g.fillEllipse(32, 42, 46, 21);
      g.fillStyle(0x34d6c4, 1); g.fillEllipse(32, 43.5, 43, 17);
      g.fillStyle(0x9ff5e6, 1); g.fillEllipse(30, 45, 24, 8);
      g.lineStyle(1.5, 0xe8fffb, 0.9); g.strokeEllipse(40, 40, 10, 3.5); g.strokeEllipse(20, 45, 8, 3);
      // rim stones, back ones first
      for (let k = 0; k < 12; k++) {
        const a = Math.PI + k * Math.PI / 6, x = 32 + Math.cos(a) * 25.5, y = 43 + Math.sin(a) * 12.5;
        g.fillStyle(O, 1); g.fillEllipse(x, y + 1, 13, 10);
        g.fillStyle(k % 2 ? 0x8b929e : 0xa7adb8, 1); g.fillEllipse(x, y, 11, 8);
        g.fillStyle(0xd5d9e0, 1); g.fillEllipse(x - 1, y - 2, 6, 3);
      }
      wisp(g, 20, 34, 24, 3.5, 3.2); wisp(g, 33, 37, 33, -4, 3.8); wisp(g, 46, 33, 23, 3.5, 3);
    });
    // Sauna: a small wooden cabin with a steep roof, warm window, steam from the roof
    make(scene, 'craft_sauna', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 58, 8);
      // stove pipe behind the roof
      g.fillStyle(O, 1); g.fillRect(41, 14, 11, 22);
      g.fillStyle(0x6d7284, 1); g.fillRect(43, 16, 7, 18);
      // log walls
      g.fillStyle(O, 1); g.fillRect(9, 31, 46, 30);
      [33, 40, 47, 54].forEach(y => {
        g.fillStyle(0xa8622c, 1); g.fillRect(11, y, 42, 5);
        g.fillStyle(0xd08a44, 1); g.fillRect(11, y, 42, 2);
      });
      // door with a glowing window
      g.fillStyle(O, 1); g.fillRect(18, 39, 16, 22);
      g.fillStyle(0x6e3c18, 1); g.fillRect(20, 41, 12, 18);
      g.fillStyle(0xffc24a, 1); g.fillRect(22, 43, 8, 7);
      g.fillStyle(0xfff0a8, 1); g.fillRect(23, 44, 3, 3);
      // bucket by the door
      g.fillStyle(O, 1); g.fillRect(39, 47, 15, 14);
      g.fillStyle(0xe0a860, 1); g.fillRect(41, 49, 11, 10);
      g.fillStyle(0x4a4e58, 1); g.fillRect(41, 52, 11, 2);
      // steep roof
      const roof = [[2, 35], [27, 8], [37, 8], [62, 35]];
      poly(g, roof, 0x7a3420);
      poly(g, [[2, 35], [27, 8], [32, 8], [13, 35]], 0xa84c2c);
      g.lineStyle(1.5, 0x4a1c10, 1); g.lineBetween(20, 17, 44, 17); g.lineBetween(12, 26, 52, 26);
      rim(g, roof, O, 2);
      [[47, 11, 5], [52, 7, 5], [57, 10, 4], [43, 6, 3.5]].forEach(c => { g.fillStyle(0xf2fbff, 0.95); g.fillCircle(c[0], c[1], c[2]); });
      wisp(g, 13, 22, 17, 3, 3);
    });
    // Travertine: cream mineral terraces stepping down, each holding a blue pool
    make(scene, 'craft_travertine', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(34, 58, 60, 9);
      // [centre x, lip y, width, height of the wall below]
      [[22, 14, 34, 18], [40, 28, 40, 18], [27, 43, 50, 14]].forEach(([x, y, w, h]) => {
        g.fillStyle(O, 1); g.fillEllipse(x, y + h, w + 4, 13); g.fillRect(x - w / 2 - 2, y, w + 4, h); g.fillEllipse(x, y, w + 4, 15);
        g.fillStyle(0xd9c49a, 1); g.fillEllipse(x, y + h, w, 9); g.fillRect(x - w / 2, y, w, h);
        // drip ridges down the wall
        g.fillStyle(0xfff6e0, 1);
        for (let k = 0; k < 5; k++) {
          const dx = x - w / 2 + 3 + k * (w - 9) / 4;
          g.fillRoundedRect(dx, y + 3, 3.5, h - 4 - (k % 2) * 4, 1.7);
        }
        g.fillStyle(0xfffaec, 1); g.fillEllipse(x, y, w, 11);
        g.fillStyle(0x1f7fc4, 1); g.fillEllipse(x, y + 0.5, w - 7, 7);
        g.fillStyle(0x62cdf2, 1); g.fillEllipse(x, y + 1.5, w - 11, 4.5);
        g.fillStyle(0xe4faff, 1); g.fillRect(x - w / 4, y, 6, 1.5);
      });
    });
    // Boiling Water: a black cauldron brimming with big bubbles over a red-hot base
    make(scene, 'craft_boilingwater', 64, 64, g => {
      g.fillStyle(0xff3a14, 0.22); g.fillEllipse(32, 52, 62, 22);
      // handles
      g.lineStyle(7, O, 1); g.strokeCircle(9, 36, 5); g.strokeCircle(55, 36, 5);
      g.lineStyle(3, 0x7a808e, 1); g.strokeCircle(9, 36, 5); g.strokeCircle(55, 36, 5);
      // round belly, red-hot underneath
      g.fillStyle(O, 1); g.fillEllipse(32, 42, 50, 34);
      g.fillStyle(0x3a3e4a, 1); g.fillEllipse(32, 42, 46, 30);
      g.fillStyle(0x9c2414, 1); g.fillEllipse(32, 50, 36, 13);
      g.fillStyle(0xf0481c, 1); g.fillEllipse(32, 52.5, 26, 8);
      g.fillStyle(0xffa02a, 1); g.fillEllipse(32, 54, 15, 4);
      g.fillStyle(0x6d7284, 1); g.fillEllipse(17, 40, 5, 12);
      // flames licking up
      [[11, 49], [22, 56], [42, 56], [53, 49]].forEach(([x, y]) => {
        g.fillStyle(0xd8380e, 1); g.fillTriangle(x - 6, y + 6, x + 6, y + 6, x, y - 9);
        g.fillStyle(0xffb02e, 1); g.fillTriangle(x - 3.5, y + 6, x + 3.5, y + 6, x, y - 3);
      });
      // rim, water and bursting bubbles
      g.fillStyle(O, 1); g.fillEllipse(32, 30, 50, 15);
      g.fillStyle(0x8a90a3, 1); g.fillEllipse(32, 30, 46, 11);
      g.fillStyle(0x1f7fc4, 1); g.fillEllipse(32, 30, 39, 7);
      [[19, 27, 5], [45, 27, 5.5], [32, 24, 8], [26, 30, 4], [39, 31, 4], [22, 15, 3.5], [43, 12, 4.5], [32, 8, 2.5]].forEach(([x, y, r]) => {
        g.fillStyle(0x1a5a9a, 1); g.fillCircle(x, y, r + 1.2);
        g.fillStyle(0x8fdcff, 1); g.fillCircle(x, y, r);
        g.fillStyle(0xffffff, 1); g.fillCircle(x - r * 0.3, y - r * 0.35, r * 0.35);
      });
      g.lineStyle(2.5, 0xbfeaff, 1);
      g.lineBetween(13, 20, 8, 13); g.lineBetween(52, 19, 57, 12); g.lineBetween(31, 3, 31, 1.5);
    });
    // Elixir: a round glass flask of pink-gold liquid with violet sparkles
    make(scene, 'craft_elixir', 64, 64, g => {
      g.fillStyle(0xff7ac0, 0.14); g.fillCircle(32, 41, 23);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 36, 7);
      // glass: round belly and slim neck
      g.fillStyle(O, 1); g.fillCircle(32, 41, 20); g.fillRect(23, 9, 18, 18);
      g.fillStyle(0xbfe4f4, 1); g.fillCircle(32, 41, 18); g.fillRect(25, 11, 14, 18);
      // liquid: pink, gold towards the bottom
      const pool = (top, col) => {
        const a = Math.asin((top - 41) / 15.5);
        g.fillStyle(col, 1); g.beginPath(); g.arc(32, 41, 15.5, a, Math.PI - a, false); g.closePath(); g.fillPath();
      };
      pool(35, 0xff5aae); pool(43, 0xff8a7a); pool(48, 0xffc23a); pool(52, 0xffe67a);
      g.fillStyle(0xffc0e0, 1); g.fillRect(18, 34, 28, 2.5);
      g.fillStyle(0xfff0a8, 1); [[27, 44, 2], [38, 40, 1.5], [34, 49, 1.2]].forEach(p => g.fillCircle(p[0], p[1], p[2]));
      // glass shine, lip and cork
      g.fillStyle(0xffffff, 0.85); g.fillEllipse(21, 35, 4, 10); g.fillRect(27, 14, 2.5, 13);
      g.fillStyle(O, 1); g.fillRoundedRect(21, 9, 22, 8, 3); g.fillRoundedRect(25, 1, 14, 10, 3);
      g.fillStyle(0xdff2fa, 1); g.fillRoundedRect(23, 11, 18, 4, 2);
      g.fillStyle(0xc9823e, 1); g.fillRoundedRect(27, 3, 10, 7, 2);
      // violet sparkles
      [[10, 19, 9], [54, 24, 8], [49, 7, 6], [56, 49, 5]].forEach(([x, y, r]) => {
        const w = r * 0.32;
        g.fillStyle(0xc77dff, 1);
        g.fillTriangle(x - w, y, x + w, y, x, y - r); g.fillTriangle(x - w, y, x + w, y, x, y + r);
        g.fillTriangle(x, y - w, x, y + w, x - r, y); g.fillTriangle(x, y - w, x, y + w, x + r, y);
        g.fillStyle(0xf6e4ff, 1); g.fillCircle(x, y, w * 0.8);
      });
    });
    // Level 2 Crafter results: each one echoes its level 1 parent.
    // Mud Bath: the stone ring heaped with thick brown mud, glossy domed bubbles, mud slopping over
    make(scene, 'craft_mudbath', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 56, 62, 13);
      g.fillStyle(O, 1); g.fillEllipse(32, 45, 62, 34);
      g.fillStyle(0x8a6a50, 1); g.fillEllipse(32, 45, 58, 30);
      // rim stones, back ones first
      const stone = k => {
        const a = Math.PI + k * Math.PI / 6, x = 32 + Math.cos(a) * 25.5, y = 43 + Math.sin(a) * 12.5;
        g.fillStyle(O, 1); g.fillEllipse(x, y + 1, 13, 10);
        g.fillStyle(k % 2 ? 0xa2805e : 0xbd9a74, 1); g.fillEllipse(x, y, 11, 8);
        g.fillStyle(0xe2c7a0, 1); g.fillEllipse(x - 1, y - 2, 6, 3);
      };
      for (let k = 0; k <= 6; k++) stone(k);
      // a brimming pool of thick mud, heaped in the middle
      g.fillStyle(O, 1); g.fillEllipse(32, 41, 49, 24);
      g.fillStyle(0x4e2c14, 1); g.fillEllipse(32, 41, 46, 21);
      g.fillStyle(0x6e4020, 1); g.fillEllipse(31, 40, 41, 17);
      g.lineStyle(2, 0xa06c3a, 1);
      g.strokeEllipse(23, 40, 17, 7); g.strokeEllipse(42, 43, 15, 6);
      for (let k = 7; k < 12; k++) stone(k);
      // one broad slop over the front rim
      const slop = [[20, 46], [42, 47], [41, 53], [38, 57], [35, 53], [31, 55], [27, 61], [23, 58], [24, 52]];
      poly(g, slop, 0x6e4020); rim(g, slop.slice(1).concat([slop[0]]), O, 1.5);
      g.fillStyle(0x6e4020, 1); g.fillEllipse(31, 47, 22, 7);
      g.fillStyle(0xb47c46, 1); g.fillEllipse(26, 55, 2.5, 4);
      // big glossy bubbles swelling out of the mud, one bursting
      [[25, 36, 8.5], [42, 40, 6.5], [33, 47, 3.5]].forEach(([x, y, r]) => {
        g.fillStyle(0x3a1e0c, 1); g.fillCircle(x, y, r + 1.2);
        g.fillStyle(0x8a5228, 1); g.fillCircle(x, y, r);
        g.fillStyle(0xb47c46, 1); g.fillCircle(x - r * 0.2, y - r * 0.2, r * 0.6);
        g.fillStyle(0xfbe4bc, 1); g.fillEllipse(x - r * 0.38, y - r * 0.42, r * 0.5, r * 0.35);
        g.fillStyle(0x6e4020, 1); g.fillEllipse(x, y + r * 0.9, r * 2.6, r * 0.6);
      });
      g.lineStyle(2, 0xc08a52, 1);
      [[46, 34, 41, 27], [49, 36, 49, 29], [52, 37, 57, 32]].forEach(([a, b, c, d]) => g.lineBetween(a, b, c, d));
      [[37, 27, 2.6], [55, 24, 2], [13, 31, 2]].forEach(([x, y, r]) => {
        g.fillStyle(O, 1); g.fillCircle(x, y, r + 1); g.fillStyle(0x8a5228, 1); g.fillCircle(x, y, r);
      });
      wisp(g, 17, 24, 18, 3, 3); wisp(g, 38, 25, 23, -3.5, 3.6); wisp(g, 52, 17, 12, 2.5, 2.6);
    });
    // Banya: a log-built stove of red-hot stones, a ladle of water, a birch twig bundle, a cloud of steam
    make(scene, 'craft_banya', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 62, 9);
      // the great steam cloud
      const cloud = [[18, 20, 10], [30, 13, 12], [43, 16, 10], [30, 25, 11], [20, 30, 7], [42, 27, 8]];
      g.fillStyle(0x6c8298, 1); cloud.forEach(([x, y, r]) => g.fillCircle(x, y, r + 1.5));
      g.fillStyle(0xd4e6f2, 1); cloud.forEach(([x, y, r]) => g.fillCircle(x, y, r));
      g.fillStyle(0xffffff, 1); cloud.forEach(([x, y, r]) => g.fillCircle(x - 2, y - 2, r * 0.65));
      // hot stones heaped on the stove
      [[20, 37, 7], [31, 34, 8], [42, 37, 7], [15, 43, 6], [26, 43, 7], [37, 43, 7], [47, 43, 6]].forEach(([x, y, r]) => {
        g.fillStyle(O, 1); g.fillCircle(x, y, r + 1.5);
        g.fillStyle(0xd8481c, 1); g.fillCircle(x, y, r);
        g.fillStyle(0x626876, 1); g.fillCircle(x, y - 1.5, r - 0.8);
        g.fillStyle(0xaab0bc, 1); g.fillEllipse(x - 2, y - 3.5, r * 0.8, r * 0.5);
      });
      // log crib holding them: two courses with sawn ends
      [46, 53].forEach(y => {
        g.fillStyle(O, 1); g.fillRect(9, y - 1, 46, 9);
        g.fillStyle(0xa8622c, 1); g.fillRect(11, y, 42, 6);
        g.fillStyle(0xd08a44, 1); g.fillRect(11, y, 42, 2.5);
        [9, 55].forEach(x => {
          g.fillStyle(O, 1); g.fillCircle(x, y + 3.5, 5.5);
          g.fillStyle(0xe8b878, 1); g.fillCircle(x, y + 3.5, 4);
          g.lineStyle(1, 0x8a4a20, 1); g.strokeCircle(x, y + 3.5, 2);
        });
      });
      // wooden ladle tipping water onto the stones
      g.lineStyle(8, O, 1); g.lineBetween(49, 19, 63, 5);
      g.lineStyle(4, 0xd08a44, 1); g.lineBetween(49, 19, 62.5, 5.5);
      // round cup, tipped towards the stones
      const cup = [];
      for (let k = 0; k <= 8; k++) {
        const a = -Math.PI / 5 + k * Math.PI / 8;
        cup.push([46 + Math.cos(a) * 10, 20 + Math.sin(a) * 10]);
      }
      poly(g, cup, 0xb06c30); rim(g, cup, O, 2);
      g.lineStyle(1.5, 0x7a4418, 1); g.lineBetween(44, 29, 54, 21);
      g.fillStyle(0x1a5a9a, 1); g.fillTriangle(38, 24, 44, 29, 33, 37);
      g.fillStyle(0x62cdf2, 1); g.fillTriangle(39, 25, 43, 28, 34, 35);
      [[31, 38, 2.2], [37, 36, 1.5], [28, 35, 1.4]].forEach(([x, y, r]) => { g.fillStyle(0x8fdcff, 1); g.fillCircle(x, y, r); });
      // birch twig whisk leaning on the stove: white stems, a red tie, a fan of pointed leaves
      [[2, 33], [9, 29], [17, 33]].forEach(([x, y]) => {
        g.lineStyle(4.5, O, 1); g.lineBetween(15, 61, x, y);
        g.lineStyle(2, 0xf6f0de, 1); g.lineBetween(15, 61, x, y);
      });
      [[4, 24, -0.5], [12, 23, 0.2], [19, 28, 0.8], [3, 34, -1.1], [10, 32, -0.1], [17, 37, 1], [5, 41, -0.9]].forEach(([x, y, a]) => {
        const ux = Math.sin(a), uy = -Math.cos(a);
        const leaf = [[x + ux * 7, y + uy * 7], [x - uy * 4, y + ux * 4], [x - ux * 5, y - uy * 5], [x + uy * 4, y - ux * 4]];
        poly(g, leaf, 0x63b038); rim(g, leaf, O, 1.5);
        g.lineStyle(1.2, 0xc4ea70, 1); g.lineBetween(x - ux * 3, y - uy * 3, x + ux * 5, y + uy * 5);
      });
      g.lineStyle(6, O, 1); g.lineBetween(7, 49, 16, 45);
      g.lineStyle(3, 0xe0402c, 1); g.lineBetween(7.5, 49, 15.5, 45.3);
    });
    // Marble: a polished, veined white column on a block, with a cold shine
    make(scene, 'craft_marble', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 60, 9);
      const slab = (x, y, w, h) => {
        g.fillStyle(O, 1); g.fillRect(x - 2, y - 2, w + 4, h + 4);
        g.fillStyle(0xf4f5fa, 1); g.fillRect(x, y, w, h);
        g.fillStyle(0xffffff, 1); g.fillRect(x, y, w, 2.5);
        g.fillStyle(0xbcc0d2, 1); g.fillRect(x + w * 0.72, y + 2.5, w * 0.28, h - 2.5);
      };
      // shaft
      slab(19, 17, 26, 32);
      g.fillStyle(0xd4d8e6, 1); [24, 31, 38].forEach(x => g.fillRect(x, 17, 2.5, 30));
      // capital with its two scrolls
      slab(13, 5, 38, 8); slab(17, 14, 30, 4);
      [15, 49].forEach(x => {
        g.fillStyle(O, 1); g.fillCircle(x, 15, 7);
        g.fillStyle(0xf4f5fa, 1); g.fillCircle(x, 15, 5);
        g.lineStyle(1.5, 0x6a7090, 1); g.strokeCircle(x, 15, 2.3);
      });
      // base steps
      slab(14, 47, 36, 5); slab(7, 53, 50, 7);
      // veins
      const vein = (pts, w) => {
        g.lineStyle(w, 0x6a7296, 1);
        g.strokePoints(pts.map(p => ({ x: p[0], y: p[1] })), false, false);
      };
      vein([[43, 19], [36, 25], [37, 30], [28, 36], [27, 42], [20, 46]], 2);
      vein([[37, 30], [44, 37]], 1.3); vein([[28, 36], [21, 31]], 1.3);
      vein([[11, 59], [19, 56], [24, 57], [30, 53]], 1.5); vein([[40, 6], [33, 9], [30, 12]], 1.3);
      // polish shine and glints
      g.fillStyle(0xffffff, 0.95); g.fillRect(21, 20, 2.5, 20);
      [[55, 32, 7, 0xffffff], [9, 39, 5, 0xffffff], [24, 9, 4, 0xaee4ff]].forEach(([x, y, r, col]) => {
        const w = r * 0.28;
        poly(g, [[x, y - r], [x + w, y - w], [x + r, y], [x + w, y + w], [x, y + r], [x - w, y + w], [x - r, y], [x - w, y - w]], col);
      });
    });
    // Vitriol: the cauldron of Boiling Water, now brimming with glowing acid that drips and eats the ground
    make(scene, 'craft_vitriol', 64, 64, g => {
      g.fillStyle(0xb8ff1a, 0.18); g.fillCircle(32, 32, 31);
      // eaten ground: a cracked slab with an acid puddle in the hole
      const ground = [[1, 56], [8, 48], [56, 48], [63, 55], [57, 62], [45, 60], [38, 63], [22, 61], [9, 63]];
      poly(g, ground, 0x6a4a30); rim(g, ground, O, 2);
      g.fillStyle(O, 1); g.fillEllipse(32, 56, 48, 12);
      g.fillStyle(0x5c9a0c, 1); g.fillEllipse(32, 56, 44, 9);
      g.fillStyle(0xc6f22a, 1); g.fillEllipse(32, 57, 34, 6);
      // legs and belly, lifted off the puddle
      [17, 47].forEach(x => { g.fillStyle(O, 1); g.fillTriangle(x - 6, 43, x + 6, 43, x + (x < 32 ? -3 : 3), 57); });
      g.fillStyle(O, 1); g.fillEllipse(32, 38, 48, 30);
      g.fillStyle(0x3a3e4a, 1); g.fillEllipse(32, 38, 44, 26);
      g.fillStyle(0x6d7284, 1); g.fillEllipse(17, 38, 5, 11);
      // rim and acid
      g.fillStyle(O, 1); g.fillEllipse(32, 27, 50, 16);
      g.fillStyle(0x8a90a3, 1); g.fillEllipse(32, 27, 46, 12);
      g.fillStyle(0xa8dc10, 1); g.fillEllipse(32, 27, 39, 9);
      g.fillStyle(0xeaff5a, 1); g.fillEllipse(30, 27, 27, 5);
      // thick drips over the side
      [[20, 30, 7, 19], [33, 32, 5, 11], [46, 30, 6, 23]].forEach(([x, y, w, h]) => {
        g.fillStyle(O, 1); g.fillRoundedRect(x - w / 2 - 1.5, y - 1, w + 3, h + 1.5, (w + 2) / 2);
        g.fillStyle(0xc6f22a, 1); g.fillRoundedRect(x - w / 2, y - 2, w, h + 1, w / 2);
        g.fillStyle(0xf6ffb0, 1); g.fillRect(x - w / 2 + 1, y, 1.5, h - 5);
      });
      // bubbles and fumes
      [[23, 23, 4.5], [37, 22, 6], [47, 25, 3], [31, 13, 3], [44, 10, 2.2]].forEach(([x, y, r]) => {
        g.fillStyle(0x2e5004, 1); g.fillCircle(x, y, r + 1.3);
        g.fillStyle(0xd4fa34, 1); g.fillCircle(x, y, r);
        g.fillStyle(0xfdffd8, 1); g.fillCircle(x - r * 0.3, y - r * 0.35, r * 0.38);
      });
      [[12, 19, 17, 3, 3.6], [53, 18, 16, -3, 3.4], [21, 10, 9, 2.5, 2.6]].forEach(([x, y, h, amp, r]) => {
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          g.fillStyle(0xb4e83c, 0.85 - t * 0.45);
          g.fillCircle(x + Math.sin(t * Math.PI * 2) * amp, y - t * h, r * (1 - t * 0.45));
        }
      });
      // spits eating into the ground
      [[5, 46, 2], [60, 45, 2.2], [57, 37, 1.4]].forEach(([x, y, r]) => {
        g.fillStyle(O, 1); g.fillCircle(x, y, r + 1); g.fillStyle(0xd4fa34, 1); g.fillCircle(x, y, r);
      });
    });
    // Phoenix Elixir: the Elixir flask filled with liquid fire, a flame for a stopper, phoenix wings
    make(scene, 'craft_phoenixelixir', 64, 64, g => {
      g.fillStyle(0xff8a1a, 0.2); g.fillCircle(32, 36, 31);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 61, 34, 6);
      // wings of flame feathers, one side mirrored from the other
      [-1, 1].forEach(s => {
        const at = pts => pts.map(([x, y]) => [32 + s * x, y]);
        const wing = at([[9, 36], [17, 22], [31, 6], [28, 19], [32, 19], [27, 29], [31, 31], [24, 39], [28, 43], [20, 47], [11, 47]]);
        poly(g, wing, 0xe0341a);
        poly(g, at([[10, 37], [18, 25], [27, 13], [23, 27], [27, 25], [21, 36], [25, 36], [17, 44], [11, 44]]), 0xff8a1e);
        poly(g, at([[11, 39], [18, 29], [23, 21], [19, 34], [22, 33], [15, 42]]), 0xffd84a);
        rim(g, wing, O, 2);
      });
      // glass
      g.fillStyle(O, 1); g.fillCircle(32, 43, 17); g.fillRect(24, 19, 16, 14);
      g.fillStyle(0xffe6c0, 1); g.fillCircle(32, 43, 15); g.fillRect(26, 21, 12, 14);
      // liquid fire: red at the top, white-gold at the bottom
      const pool = (top, col) => {
        const a = Math.asin((top - 43) / 13);
        g.fillStyle(col, 1); g.beginPath(); g.arc(32, 43, 13, a, Math.PI - a, false); g.closePath(); g.fillPath();
      };
      pool(36, 0xd8241a); pool(43, 0xff6a14); pool(48, 0xffb01e); pool(52, 0xffec6a);
      [[24, 37, 8], [32, 36, 11], [40, 37, 7]].forEach(([x, y, h]) => { g.fillStyle(0xd8241a, 1); g.fillTriangle(x - 4, y + 1, x + 4, y + 1, x + 1, y - h); });
      g.fillStyle(0xffd84a, 1); g.fillTriangle(27, 49, 37, 49, 33, 38); g.fillCircle(32, 49, 5);
      g.fillStyle(0xfff8c8, 1); g.fillCircle(32, 50, 2.8);
      g.fillStyle(0xffffff, 0.85); g.fillEllipse(22, 40, 3.5, 9);
      // gold lip and the flame rising out of the neck
      g.fillStyle(O, 1); g.fillRoundedRect(22, 18, 20, 7, 3);
      g.fillStyle(0xffc830, 1); g.fillRoundedRect(24, 20, 16, 3, 1.5);
      const flame = [[25, 19], [23, 11], [27, 13], [29, 6], [33, 1], [34, 8], [39, 5], [38, 11], [42, 10], [39, 19]];
      poly(g, flame, 0xe0341a); rim(g, flame, O, 1.5);
      poly(g, [[27, 19], [27, 14], [30, 14], [33, 6], [34, 13], [38, 12], [37, 19]], 0xff8a1e);
      poly(g, [[29, 19], [32, 10], [35, 19]], 0xffe45a);
      [[13, 55, 1.8], [52, 56, 1.5], [17, 8, 1.5], [48, 3, 1.2]].forEach(([x, y, r]) => { g.fillStyle(0xffd84a, 1); g.fillCircle(x, y, r); });
    });
    // v67: golden-violet flash ring when the Elixir keeps a minion alive
    make(scene, 'fx_elixir', 48, 48, g => {
      g.fillStyle(0xffd34d, 0.08); g.fillCircle(24, 24, 20);
      g.lineStyle(5, 0xc77dff, 0.55); g.strokeCircle(24, 24, 19);
      g.lineStyle(3, 0xffd34d, 1); g.strokeCircle(24, 24, 16);
      g.lineStyle(1.2, 0xfffbe6, 1); g.strokeCircle(24, 24, 16);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), r = k % 2 ? 22 : 23.5;
        g.fillStyle(k % 2 ? 0xc77dff : 0xffe27a, 1);
        g.fillTriangle(24 + ux * r, 24 + uy * r, 24 + ux * 16 - uy * 2.6, 24 + uy * 16 + ux * 2.6, 24 + ux * 16 + uy * 2.6, 24 + uy * 16 - ux * 2.6);
      }
    });
    // a four-pointed glint
    const glint = (g, x, y, r, col) => {
      const w = r * 0.28;
      poly(g, [[x, y - r], [x + w, y - w], [x + r, y], [x + w, y + w], [x, y + r], [x - w, y + w], [x - r, y], [x - w, y - w]], col);
    };
    // v94: Lazarus Pit: a violet soul flare round a minion that refuses to die. Spirit tongues rise
    // from a pool ring underfoot and a cross shines overhead; the middle stays clear.
    make(scene, 'fx_lazarus', 48, 48, g => {
      g.fillStyle(0xb28cff, 0.14); g.fillEllipse(24, 27, 38, 40);
      g.lineStyle(5, 0x4a2a8c, 0.7); g.strokeEllipse(24, 40, 38, 12);
      g.lineStyle(2.4, 0xb28cff, 1); g.strokeEllipse(24, 40, 38, 12);
      [[[9, 41], [2, 28], [7, 29], [5, 13], [13, 27], [13, 38]], [[39, 41], [46, 28], [41, 29], [43, 13], [35, 27], [35, 38]],
       [[14, 45], [10, 37], [15, 39], [16, 30], [20, 43]], [[34, 45], [38, 37], [33, 39], [32, 30], [28, 43]]].forEach(p => {
        g.fillStyle(0xb28cff, 1); g.fillPoints(p.map(([x, y]) => ({ x, y })), true);
        g.lineStyle(1.2, 0x4a2a8c, 1); g.strokePoints(p.map(([x, y]) => ({ x, y })), true, true);
      });
      glint(g, 24, 9, 11, 0x4a2a8c); glint(g, 24, 9, 9, 0xe8dcff);
    });
    // v68: Shimmerpool Crafter results. Moon bowl, mist, gem, flash and wisp.
    // Moonwater: a silver footed bowl of night water, a crescent moon above and its reflection in it
    make(scene, 'craft_moonwater', 64, 64, g => {
      // outer circle (radius R) less an inner one (radius r, shifted d), turned by tilt
      const moon = (cx, cy, R, r, d, tilt, sy) => {
        const x = (d * d + R * R - r * r) / (2 * d), y = Math.sqrt(R * R - x * x);
        const a0 = Math.atan2(y, x), b0 = Math.atan2(y, x - d), pts = [];
        const put = (px, py) => pts.push([cx + px * Math.cos(tilt) - py * Math.sin(tilt), cy + (px * Math.sin(tilt) + py * Math.cos(tilt)) * sy]);
        for (let k = 0; k <= 16; k++) { const a = a0 + (Math.PI * 2 - 2 * a0) * k / 16; put(Math.cos(a) * R, Math.sin(a) * R); }
        for (let k = 1; k < 16; k++) { const b = Math.PI * 2 - b0 - (Math.PI * 2 - 2 * b0) * k / 16; put(d + Math.cos(b) * r, Math.sin(b) * r); }
        return pts;
      };
      g.fillStyle(0xcfe8ff, 0.16); g.fillCircle(32, 15, 15);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 40, 8);
      const sky = moon(31, 14, 13, 11, 7, -0.55, 1);
      poly(g, sky, 0xf4faff); rim(g, sky, O, 1.5);
      // foot and stem
      poly(g, [[25, 50], [39, 50], [46, 61], [18, 61]], O);
      poly(g, [[27, 50], [37, 50], [43, 59], [21, 59]], 0x9aa8bc);
      // bowl
      const belly = (col, rx, ry) => {
        g.fillStyle(col, 1); g.beginPath(); g.moveTo(32 - rx, 37);
        for (let k = 0; k <= 16; k++) { const a = Math.PI - k * Math.PI / 16; g.lineTo(32 + Math.cos(a) * rx, 37 + Math.sin(a) * ry); }
        g.closePath(); g.fillPath();
      };
      belly(O, 31, 18); belly(0xb4c2d6, 29, 16);
      g.fillStyle(0xe6eefa, 1); g.fillEllipse(17, 45, 9, 5);
      // rim and water with the reflection
      g.fillStyle(O, 1); g.fillEllipse(32, 37, 62, 21);
      g.fillStyle(0xeef4ff, 1); g.fillEllipse(32, 37, 58, 17);
      g.fillStyle(0x1f4478, 1); g.fillEllipse(32, 37.5, 50, 13);
      poly(g, moon(31, 37.5, 11, 9.5, 6, -0.5, 0.52), 0xdff1ff);
      g.lineStyle(1.5, 0x8fc4f0, 1); g.lineBetween(12, 37, 19, 37); g.lineBetween(43, 40, 52, 40); g.lineBetween(42, 34, 47, 34);
      glint(g, 53, 14, 6, 0xffffff); glint(g, 9, 21, 4.5, 0xcfe8ff);
    });
    // Haze: a dim watchtower behind drifting bands of lilac-grey mist
    make(scene, 'craft_haze', 64, 64, g => {
      const tower = [[18, 60], [21, 22], [16, 22], [16, 6], [24, 6], [24, 12], [28, 12], [28, 6], [36, 6], [36, 12], [40, 12], [40, 6], [48, 6], [48, 22], [43, 22], [46, 60]];
      poly(g, tower, 0x4c4264);
      rim(g, tower, O, 2);
      g.fillStyle(0xffe9a8, 0.9); g.fillRect(29, 16, 6, 7);
      // a mist band: a flat bar with round puffs, dark edge first
      const band = (x0, x1, y, h, col, a) => {
        const draw = (c, al, grow) => {
          g.fillStyle(c, al);
          g.fillRoundedRect(x0 - grow, y - grow, x1 - x0 + grow * 2, h + grow * 2, (h + grow * 2) / 2);
        };
        draw(0x4a3c66, 0.85, 1.5); draw(col, a, 0);
        g.fillStyle(0xf2ecff, 0.85); g.fillRoundedRect(x0 + 4, y + 1.5, (x1 - x0) * 0.55, h * 0.28, h * 0.14);
      };
      band(10, 62, 25, 8, 0xbdaed8, 0.95);
      band(2, 50, 36, 9, 0xd2c6ea, 0.95);
      band(14, 62, 48, 8, 0xab9cc8, 1);
      band(3, 36, 57, 6, 0xc8bce0, 1);
      band(2, 17, 15, 5, 0xc8bce0, 0.9);
      band(49, 62, 12, 5, 0xbdaed8, 0.9);
    });
    // Opal: a brilliant-cut milky stone with patches of rainbow fire
    make(scene, 'craft_opal', 64, 64, g => {
      g.fillStyle(0xffffff, 0.08); g.fillEllipse(32, 30, 62, 50);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 34, 7);
      const body = [[2, 24], [15, 9], [49, 9], [62, 24], [32, 60]];
      poly(g, body, 0xe9e4f2);
      poly(g, [[15, 9], [49, 9], [43, 20], [21, 20]], 0xfffaf4);
      poly(g, [[2, 24], [15, 9], [21, 20], [18, 27]], 0xbfeee0);
      poly(g, [[62, 24], [49, 9], [43, 20], [46, 27]], 0xf6c8e4);
      poly(g, [[21, 20], [43, 20], [46, 27], [18, 27]], 0xf4f0fb);
      poly(g, [[2, 24], [18, 27], [32, 60]], 0xa8d4f4);
      poly(g, [[18, 27], [32, 27], [32, 60]], 0xf8e2ea);
      poly(g, [[32, 27], [46, 27], [32, 60]], 0xd4c8ee);
      poly(g, [[46, 27], [62, 24], [32, 60]], 0x9c94c4);
      // fire inside the stone
      [[[23, 12], [33, 14], [27, 19]], [[8, 25], [16, 30], [18, 37]]].forEach(p => poly(g, p, 0x3fe0a8, 0.9));
      [[[38, 22], [45, 25], [36, 33]], [[27, 40], [32, 36], [31, 50]]].forEach(p => poly(g, p, 0xff9a3a, 0.9));
      [[[24, 29], [31, 31], [25, 39]], [[39, 11], [47, 12], [42, 18]]].forEach(p => poly(g, p, 0xff5aa8, 0.85));
      [[[51, 29], [44, 33], [41, 42]], [[11, 17], [16, 12], [17, 21]]].forEach(p => poly(g, p, 0x3aa8ff, 0.85));
      g.lineStyle(1.2, 0xffffff, 0.9);
      [[2, 24, 18, 27], [18, 27, 46, 27], [46, 27, 62, 24], [15, 9, 21, 20], [21, 20, 18, 27], [49, 9, 43, 20], [43, 20, 46, 27], [21, 20, 43, 20], [18, 27, 32, 60], [46, 27, 32, 60], [32, 27, 32, 60]]
        .forEach(l => g.lineBetween(l[0], l[1], l[2], l[3]));
      rim(g, body, O, 2);
      glint(g, 17, 16, 7, 0xffffff); glint(g, 56, 45, 6, 0xffe6fa); glint(g, 7, 48, 4.5, 0xd8fff2);
    });
    // Nacre (v88): Opal's stone as a pearl in an open mother-of-pearl shell
    make(scene, 'craft_nacre', 64, 64, g => {
      g.fillStyle(0xbfeee0, 0.12); g.fillCircle(32, 32, 31);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 40, 7);
      const fan = [[32, 46], [8, 36], [3, 24], [9, 13], [20, 6], [32, 3], [44, 6], [55, 13], [61, 24], [56, 36]];
      poly(g, fan, 0xd8c8ee);
      const ribs = [[3, 24], [9, 13], [20, 6], [32, 3], [44, 6], [55, 13], [61, 24]], tones = [0xbfeee0, 0xf6c8e4, 0xfff4e8, 0xc4e4fa, 0xf8d8ea, 0xb8e8dc];
      for (let i = 0; i < 6; i++) poly(g, [[32, 46], ribs[i], ribs[i + 1]], tones[i]);
      g.lineStyle(1.4, 0x9c94c4, 0.9);
      ribs.slice(1, 6).forEach(p => g.lineBetween(32, 44, p[0], p[1]));
      rim(g, fan, O, 2);
      const bowl = [[4, 40], [60, 40], [52, 52], [40, 59], [24, 59], [12, 52]];
      poly(g, bowl, 0x8fb8d8);
      poly(g, [[4, 40], [60, 40], [55, 46], [9, 46]], 0xd4ecf8);
      rim(g, bowl, O, 2);
      g.fillStyle(O, 1); g.fillCircle(32, 34, 13.5);
      g.fillStyle(0xe9e4f2, 1); g.fillCircle(32, 34, 11.8);
      g.fillStyle(0xf6c8e4, 0.8); g.fillEllipse(35, 39, 13, 8);
      g.fillStyle(0x9fe8d8, 0.7); g.fillEllipse(27, 35, 7, 10);
      g.fillStyle(0xffffff, 1); g.fillCircle(28, 29, 3.4);
      glint(g, 53, 8, 6, 0xffffff); glint(g, 9, 7, 4.5, 0xd8fff2);
    });
    // Glare: a white-gold sun flash with a squinting eye in its heart
    make(scene, 'craft_glare', 64, 64, g => {
      g.fillStyle(0xffe27a, 0.14); g.fillCircle(32, 32, 30);
      const star = (long, short, inner) => {
        const pts = [];
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, r = k % 2 ? inner : (k % 4 ? short : long);
          pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]);
        }
        return pts;
      };
      const outer = star(31, 25, 14);
      poly(g, outer, 0xffb81e); rim(g, outer, O, 1.5);
      poly(g, star(27, 20, 12), 0xffe24a);
      g.fillStyle(0xfff6b8, 1); g.fillCircle(32, 32, 15);
      // the eye, screwed half shut against the light
      const eye = [[18, 33], [24, 28], [32, 27], [40, 28], [46, 33], [40, 38], [32, 40], [24, 38]];
      poly(g, eye, 0xffffff);
      g.fillStyle(0x8a4a14, 1); g.fillCircle(32, 34, 5);
      g.fillStyle(O, 1); g.fillCircle(32, 34.5, 2.6);
      poly(g, [[18, 33], [24, 28], [32, 27], [40, 28], [46, 33], [32, 32]], 0xe89a2a);
      rim(g, eye, O, 2);
      g.lineStyle(3, O, 1); g.lineBetween(18, 33, 32, 32); g.lineBetween(32, 32, 46, 33);
      g.lineStyle(2.5, O, 1); g.lineBetween(21, 21, 25, 26); g.lineBetween(32, 19, 32, 25); g.lineBetween(43, 21, 39, 26);
    });
    // Phantom Plasma: a hollow-eyed wisp of violet and cyan with a curling tail and sparks
    make(scene, 'craft_phantomplasma', 64, 64, g => {
      g.fillStyle(0x8a5cff, 0.16); g.fillCircle(36, 27, 27);
      // tail: dabs shrinking along a curve down to the left
      const tail = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14, u = 1 - t;
        tail.push([u * u * 34 + 2 * u * t * 34 + t * t * 4, u * u * 32 + 2 * u * t * 62 + t * t * 52, 15 * u + 1.5]);
      }
      tail.forEach(([x, y, r]) => { g.fillStyle(O, 1); g.fillCircle(x, y, r + 2); });
      g.fillStyle(O, 1); g.fillCircle(36, 27, 21);
      tail.forEach(([x, y, r]) => { g.fillStyle(0x8a4ae0, 1); g.fillCircle(x, y, r); });
      g.fillStyle(0x8a4ae0, 1); g.fillCircle(36, 27, 19);
      g.fillStyle(0x5ab4f0, 1); g.fillCircle(36, 26, 15);
      g.fillStyle(0x8ff6ee, 1); g.fillCircle(36, 25, 11.5);
      tail.slice(2, 10).forEach(([x, y, r]) => { g.fillStyle(0x6ad8f0, 0.7); g.fillCircle(x, y - 1, r * 0.4); });
      // face
      g.fillStyle(0x2a1250, 1); g.fillEllipse(30, 23, 6, 9); g.fillEllipse(43, 23, 6, 9); g.fillEllipse(37, 35, 7, 8);
      g.fillStyle(0xffffff, 1); g.fillCircle(29, 21, 1.4); g.fillCircle(42, 21, 1.4);
      // small arcs of charge
      const bolts = [[[9, 18], [15, 15], [11, 11], [18, 6]], [[55, 40], [61, 42], [56, 47], [62, 52]], [[52, 8], [57, 9], [56, 3], [62, 2]], [[11, 32], [4, 31], [8, 26], [2, 22]]];
      [[4, 0x8a4ae0], [1.8, 0xbffcff]].forEach(([w, c]) => {
        g.lineStyle(w, c, 1);
        bolts.forEach(p => { for (let i = 1; i < p.length; i++) g.lineBetween(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); });
      });
    });
    // v87 level 2. Spirit Water: Moonwater's footed bowl, now of violet spirit water, a spirit and its power rising
    make(scene, 'craft_spiritwater', 64, 64, g => {
      g.fillStyle(0xc77dff, 0.18); g.fillCircle(32, 19, 19);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 40, 8);
      poly(g, [[25, 50], [39, 50], [46, 61], [18, 61]], O);
      poly(g, [[27, 50], [37, 50], [43, 59], [21, 59]], 0x8a6ab8);
      const belly = (col, rx, ry) => {
        g.fillStyle(col, 1); g.beginPath(); g.moveTo(32 - rx, 37);
        for (let k = 0; k <= 16; k++) { const a = Math.PI - k * Math.PI / 16; g.lineTo(32 + Math.cos(a) * rx, 37 + Math.sin(a) * ry); }
        g.closePath(); g.fillPath();
      };
      belly(O, 31, 18); belly(0xb49ad8, 29, 16);
      g.fillStyle(0xe8dcfa, 1); g.fillEllipse(17, 45, 9, 5);
      g.fillStyle(O, 1); g.fillEllipse(32, 37, 62, 21);
      g.fillStyle(0xf2e8ff, 1); g.fillEllipse(32, 37, 58, 17);
      g.fillStyle(0x4a2a8a, 1); g.fillEllipse(32, 37.5, 50, 13);
      g.lineStyle(1.5, 0x8ff6e0, 1); g.strokeEllipse(32, 38, 30, 7);
      // the spirit: a water body rising from the bowl on a twisting tail
      const tail = [[32, 39, 5], [35, 34, 4.6], [34, 29, 5.4], [31, 24, 6.6]];
      tail.forEach(([x, y, r]) => { g.fillStyle(O, 1); g.fillCircle(x, y, r + 1.6); });
      g.fillStyle(O, 1); g.fillCircle(31, 16, 12.5);
      tail.forEach(([x, y, r]) => { g.fillStyle(0x8ff6e0, 1); g.fillCircle(x, y, r); });
      g.fillStyle(0x8ff6e0, 1); g.fillCircle(31, 16, 11);
      g.fillStyle(0xe4fffa, 1); g.fillCircle(29, 14, 7);
      g.fillStyle(0x2a1250, 1); g.fillEllipse(27.5, 16, 3.4, 5.4); g.fillEllipse(35.5, 16, 3.4, 5.4);
      // summoner energy
      const bolt = [[53, 4], [45, 18], [51, 18], [46, 31], [60, 13], [53, 13], [59, 4]];
      poly(g, bolt, 0xd896ff); rim(g, bolt, O, 1.5);
      glint(g, 11, 14, 6, 0xf0dcff); glint(g, 8, 28, 3.5, 0xffffff);
    });
    // Ethereal Structures: a see-through keep (Haze's watchtower) with the mist showing through it
    make(scene, 'craft_etherealstructures', 64, 64, g => {
      g.fillStyle(0x9fc8ff, 0.16); g.fillCircle(32, 32, 30);
      const mist = (x, y, w, h) => {
        g.fillStyle(0x4a5c90, 0.85); g.fillRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, (h + 3) / 2);
        g.fillStyle(0xdce8ff, 1); g.fillRoundedRect(x, y, w, h, h / 2);
      };
      mist(2, 28, 40, 7); mist(30, 44, 32, 7);
      const keep = [[14, 60], [17, 24], [12, 24], [12, 8], [20, 8], [20, 14], [28, 14], [28, 3], [36, 3], [36, 14], [44, 14], [44, 8], [52, 8], [52, 24], [47, 24], [50, 60]];
      poly(g, keep, 0x8ab4ff, 0.38);
      rim(g, keep, 0x1c2a5c, 5);
      rim(g, keep, 0xe8f4ff, 2.4);
      g.lineStyle(1.2, 0xdcecff, 0.75);                                   // inner walls seen through the front
      g.lineBetween(17, 24, 47, 24); g.lineBetween(24, 24, 23, 60); g.lineBetween(40, 24, 41, 60);
      const door = [[27, 59], [27, 48], [32, 43], [37, 48], [37, 59]];
      poly(g, door, 0x24346c, 0.55); rim(g, door, 0xe8f4ff, 1.5);
      g.fillStyle(0xfff6c8, 0.95); g.fillRect(29, 29, 6, 8);
      g.fillStyle(0xdce8ff, 0.7); g.fillRoundedRect(2, 52, 24, 5, 2.5); g.fillRoundedRect(40, 33, 22, 4, 2);
      glint(g, 57, 12, 6, 0xffffff); glint(g, 7, 43, 4.5, 0xd0e4ff);
    });
    // Shiver: Glare's sun turned to ice, its wide eye trembling, icicles hanging and tremor lines
    make(scene, 'craft_shiver', 64, 64, g => {
      g.fillStyle(0x8adcff, 0.16); g.fillCircle(32, 29, 29);
      const star = (long, short, inner) => {
        const pts = [];
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, r = k % 2 ? inner : (k % 4 ? short : long);
          pts.push([32 + Math.cos(a) * r, 29 + Math.sin(a) * r]);
        }
        return pts;
      };
      const outer = star(28, 23, 13);
      poly(g, outer, 0x3a9ae8); rim(g, outer, O, 1.5);
      poly(g, star(24, 18, 11), 0x9ae4ff);
      g.fillStyle(0xeafcff, 1); g.fillCircle(32, 29, 14);
      [[17, 38, 16], [25, 41, 22], [33, 42, 17], [41, 40, 21]].forEach(([x, y, h]) => {
        const ice = [[x - 3.5, y], [x + 3.5, y], [x, y + h]];
        poly(g, ice, 0xc8f0ff); rim(g, ice, O, 1.3);
        g.lineStyle(1.2, 0xffffff, 1); g.lineBetween(x - 1.5, y + 2, x, y + h - 5);
      });
      const eye = [[19, 30], [24, 23], [32, 20], [40, 23], [45, 30], [40, 37], [32, 40], [24, 37]];
      poly(g, eye, 0xffffff); rim(g, eye, O, 2);
      g.fillStyle(0x2a7ad8, 1); g.fillCircle(32, 30, 6.5);
      g.fillStyle(O, 1); g.fillCircle(32, 30, 2.6);
      g.fillStyle(0xffffff, 1); g.fillCircle(29.5, 27.5, 1.6);
      const tremor = [[[8, 34], [3, 39], [8, 43], [3, 49]], [[56, 34], [61, 39], [56, 43], [61, 49]]];
      [[5, O], [2.4, 0xd8f8ff]].forEach(([w, c]) => {
        g.lineStyle(w, c, 1);
        tremor.forEach(p => { for (let i = 1; i < p.length; i++) g.lineBetween(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); });
      });
    });
    // Phantom Phlegm: a sagging ghostly slime blob, green with a violet heart, Phantom Plasma's hollow face
    make(scene, 'craft_phantomphlegm', 64, 64, g => {
      g.fillStyle(0x8a5cff, 0.16); g.fillCircle(32, 32, 30);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 58, 56, 9);
      const lumps = [[32, 30, 18], [21, 41, 13], [44, 40, 14], [32, 46, 14], [11, 52, 7], [53, 52, 8], [21, 53, 7], [42, 53, 8], [46, 19, 6]];
      lumps.forEach(([x, y, r]) => { g.fillStyle(O, 1); g.fillCircle(x, y, r + 2); });
      g.fillStyle(O, 1); g.fillRoundedRect(3, 49, 58, 12, 6);
      lumps.forEach(([x, y, r]) => { g.fillStyle(0x6ac83a, 1); g.fillCircle(x, y, r); });
      g.fillStyle(0x6ac83a, 1); g.fillRoundedRect(5, 51, 54, 8, 4);
      g.fillStyle(0x9ae85a, 1); g.fillCircle(31, 29, 15); g.fillCircle(22, 39, 9); g.fillCircle(43, 38, 10);
      g.fillStyle(0x8a4ae0, 0.75); g.fillEllipse(33, 45, 30, 17);
      g.fillStyle(0xc89aff, 0.7); g.fillEllipse(34, 47, 17, 8);
      g.fillStyle(0x2a1250, 1); g.fillEllipse(25, 28, 7, 10); g.fillEllipse(39, 27, 7, 10); g.fillEllipse(33, 41, 10, 7);
      g.fillStyle(0xffffff, 1); g.fillCircle(24, 25.5, 1.6); g.fillCircle(38, 24.5, 1.6);
      g.fillStyle(0xf0ffd8, 0.95); g.fillEllipse(23, 17, 9, 5); g.fillCircle(46, 17, 2); g.fillCircle(50, 37, 2.4);
      // a drip and a floating gob
      g.fillStyle(O, 1); g.fillCircle(10, 24, 5.5); g.fillTriangle(5, 23, 15, 23, 10, 12);
      g.fillStyle(0xb48aff, 1); g.fillCircle(10, 24, 3.6); g.fillTriangle(7, 23, 13, 23, 10, 16);
      glint(g, 55, 12, 6, 0xe8ffd0); glint(g, 6, 39, 4, 0xe0c8ff);
    });
    // v69: Gas Core Crafter results.
    // Aerosol: a mint spray can with a cloud of mist lifting off its nozzle
    make(scene, 'craft_aerosol', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(21, 60, 36, 7);
      // can
      g.fillStyle(O, 1); g.fillRoundedRect(6, 24, 30, 37, 6); g.fillEllipse(21, 25, 30, 16); g.fillRect(14, 11, 14, 10);
      g.fillStyle(0x3fae8a, 1); g.fillRoundedRect(8, 26, 26, 33, 5);
      g.fillStyle(0x7fe0b4, 1); g.fillRect(11, 27, 9, 30);
      g.fillStyle(0xf4ffd8, 1); g.fillRect(8, 36, 26, 13);
      g.fillStyle(0x6a9a2a, 1); g.fillCircle(17, 43, 3.5); g.fillCircle(23, 41, 4); g.fillCircle(27, 44, 3);
      g.fillStyle(0xc4cada, 1); g.fillEllipse(21, 25, 26, 11);
      g.fillStyle(0xffffff, 1); g.fillEllipse(17, 23, 10, 4);
      // valve and red button
      g.fillStyle(0x9aa1b8, 1); g.fillRect(16, 17, 10, 6);
      g.fillStyle(0xe8483a, 1); g.fillRect(16, 12, 10, 6);
      g.fillStyle(O, 1); g.fillRect(25, 13.5, 3, 3);
      // spray and mist puff drifting up
      g.fillStyle(0xe8fff6, 1); g.fillCircle(31, 15, 1.6); g.fillCircle(34, 11, 1.8); g.fillCircle(35, 18, 1.4);
      const puffs = [[43, 15, 8], [52, 11, 9], [54, 22, 7.5], [46, 25, 6], [39, 9, 5]];
      g.fillStyle(O, 1); puffs.forEach(([x, y, r]) => g.fillCircle(x, y, r + 2));
      g.fillStyle(0xbfeedd, 1); puffs.forEach(([x, y, r]) => g.fillCircle(x, y, r));
      g.fillStyle(0xffffff, 1); puffs.forEach(([x, y, r]) => g.fillCircle(x - 1.5, y - 2, r * 0.6));
      g.fillStyle(0xbfeedd, 0.8); g.fillCircle(57, 36, 3); g.fillCircle(49, 39, 2);
    });
    // A stroke of wind along pts ([x, y, half-width]): dark outline, body colour, light core.
    const gust = (g, strokes, body, core) => {
      const runs = strokes.map(pts => {
        const out = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const [p0, p1, p2, p3] = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]];
          for (let k = 0; k <= 12; k++) {
            const t = k / 12;
            out.push([0, 1, 2].map(n => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t)));
          }
        }
        return out;
      });
      g.fillStyle(O, 1); runs.forEach(r => r.forEach(([x, y, w]) => g.fillCircle(x, y, Math.max(w, 0.5) + 2)));
      g.fillStyle(body, 1); runs.forEach(r => r.forEach(([x, y, w]) => g.fillCircle(x, y, Math.max(w, 0.5))));
      g.fillStyle(core, 1); runs.forEach(r => r.forEach(([x, y, w]) => g.fillCircle(x - w * 0.15, y - w * 0.25, Math.max(w, 0.5) * 0.45)));
    };
    // Wind Draft: a gust of three wind strokes, each curling at its end
    make(scene, 'craft_winddraft', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 40, 6);
      gust(g, [
        [[5, 23, 0.8], [18, 22, 2.4], [32, 22, 3.6], [43, 19, 3.8], [45, 11, 3.4], [38, 7, 2.8], [32, 11, 2], [35, 15, 1]],
        [[3, 35, 0.8], [18, 34, 2.8], [36, 34, 4], [50, 33, 4.2], [59, 27, 3.8], [56, 19, 3], [50, 21, 2], [51, 25, 1]],
        [[9, 45, 0.8], [22, 45, 2.4], [34, 46, 3.6], [43, 50, 3.6], [43, 57, 3], [36, 57, 2.2], [35, 53, 1]]
      ], 0x8fd6ff, 0xf2fbff);
    });
    // Tailwind: the winged boot swept along by a great curling gale
    make(scene, 'craft_tailwind', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(41, 60, 42, 7);
      // the gale: a big wave rolling up behind the boot and breaking over it
      gust(g, [
        [[60, 59, 1], [36, 58, 5], [17, 51, 7.5], [8, 38, 8.5], [10, 22, 8.5], [22, 9, 7.5], [40, 6, 6.5], [54, 11, 5.5], [58, 22, 4], [50, 27, 2.8], [44, 22, 1.5]]
      ], 0x35b8e8, 0xd8f6ff);
      gust(g, [
        [[3, 58, 0.8], [13, 60, 2.6], [24, 61, 1]],
        [[54, 3, 0.8], [61, 8, 2], [62, 17, 0.8]]
      ], 0x8fd6ff, 0xf2fbff);
      // winged boot in the crook of the wave, toe to the right
      const at = pts => pts.map(([x, y]) => [x + 1, y]);
      const boot = at([[29, 24], [45, 24], [45, 41], [56, 45], [61, 50], [61, 57], [26, 57], [26, 43], [29, 37]]);
      poly(g, boot, 0xc8742c); rim(g, boot, O, 2.5);
      poly(g, at([[32, 28], [37, 28], [36, 42], [30, 46]]), 0xe89a48);
      poly(g, at([[27, 51], [60, 51], [60, 56], [27, 56]]), 0x5a3418);
      g.fillStyle(O, 1); g.fillRoundedRect(27, 19, 22, 10, 3);
      g.fillStyle(0xffd34d, 1); g.fillRoundedRect(29, 21, 18, 6, 2);
      g.lineStyle(2, 0xffe9a8, 1); [35, 40, 45].forEach(y => g.lineBetween(40, y, 46, y + 2));
      const wing = at([[36, 45], [27, 46], [19, 42], [22, 39], [13, 34], [19, 32], [11, 23], [23, 25], [31, 30], [37, 39]]);
      poly(g, wing, 0xffffff); rim(g, wing, O, 2);
      g.lineStyle(1.6, 0x6ab4e0, 1); g.lineBetween(33, 42, 23, 39); g.lineBetween(32, 37, 20, 32); g.lineBetween(30, 33, 18, 27);
    });
    // Firedamp: a split rock blown open by a yellow-green gas burst inside a shock ring
    make(scene, 'craft_firedamp', 64, 64, g => {
      g.lineStyle(5, O, 1); g.strokeEllipse(32, 40, 58, 34);
      g.lineStyle(2.5, 0xd8ff5a, 1); g.strokeEllipse(32, 40, 58, 34);
      const burst = [[32, 1], [37, 16], [50, 6], [46, 22], [60, 22], [46, 32], [32, 44], [18, 32], [4, 22], [18, 22], [14, 6], [27, 16]];
      poly(g, burst, 0x9ad81e); rim(g, burst, O, 2);
      poly(g, [[32, 9], [36, 22], [46, 15], [40, 29], [32, 40], [24, 29], [18, 15], [28, 22]], 0xe8ff4a);
      g.fillStyle(0xffffd8, 1); g.fillEllipse(32, 30, 11, 16);
      // the two halves of the rock
      [[[4, 36], [15, 29], [27, 36], [23, 45], [31, 52], [28, 62], [10, 60], [2, 49]],
       [[60, 36], [49, 29], [37, 36], [41, 45], [33, 52], [36, 62], [54, 60], [62, 49]]].forEach((p, i) => {
        poly(g, p, i ? 0x6e625c : 0x8a7c72); rim(g, p, O, 2.5);
      });
      poly(g, [[6, 37], [15, 31], [24, 37], [13, 42]], 0xb4a498);
      poly(g, [[58, 37], [49, 31], [40, 37], [51, 42]], 0x94867c);
      g.lineStyle(1.6, O, 1); g.lineBetween(13, 42, 16, 52); g.lineBetween(16, 52, 10, 59); g.lineBetween(51, 42, 47, 51); g.lineBetween(47, 51, 55, 56);
      g.fillStyle(0x8a7c72, 1); g.fillTriangle(30, 58, 35, 55, 34, 61);
    });
    // Blowtorch: a red fuel tank and brass nozzle throwing a blue-white flame
    make(scene, 'craft_blowtorch', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(19, 60, 34, 7);
      // tank
      g.fillStyle(O, 1); g.fillRoundedRect(5, 34, 28, 27, 7);
      g.fillStyle(0xc8382a, 1); g.fillRoundedRect(7, 36, 24, 23, 6);
      g.fillStyle(0xf06a48, 1); g.fillRect(10, 39, 6, 17);
      g.fillStyle(0xffd34d, 1); g.fillRect(7, 49, 24, 4);
      // neck, valve wheel, bent brass pipe
      g.lineStyle(10, O, 1); g.lineBetween(19, 36, 19, 26); g.lineBetween(18, 27, 31, 22);
      g.fillStyle(O, 1); g.fillCircle(19, 27, 5);
      g.lineStyle(6, 0xd8a030, 1); g.lineBetween(19, 36, 19, 26); g.lineBetween(18, 27, 31, 22);
      g.fillStyle(0xd8a030, 1); g.fillCircle(19, 27, 3);
      g.fillStyle(O, 1); g.fillCircle(9, 26, 6); g.fillStyle(0x30343f, 1); g.fillCircle(9, 26, 4);
      g.lineStyle(3, O, 1); g.lineBetween(10, 26, 18, 27);
      // flared nozzle
      const noz = [[26, 18], [35, 13], [41, 26], [31, 28]];
      poly(g, noz, 0xffd870); rim(g, noz, O, 2);
      // flame, up and to the right
      const flame = [[35, 14], [45, 3], [63, 2], [53, 12], [48, 24], [40, 25]];
      poly(g, flame, 0x1e7ae8); rim(g, flame, O, 1.5);
      poly(g, [[36, 15], [46, 7], [58, 5], [48, 14], [45, 22], [40, 23]], 0x6ad0ff);
      poly(g, [[37, 17], [45, 11], [51, 9], [44, 17], [41, 22]], 0xffffff);
      g.fillStyle(0x6ad0ff, 1); g.fillCircle(56, 22, 1.8); g.fillCircle(60, 14, 1.4);
    });
    // Ethereal Flame: the blowtorch, its tank gone pale, throwing a spirit flame with a face
    make(scene, 'craft_etherealflame', 64, 64, g => {
      g.fillStyle(0x9a6aff, 0.22); g.fillCircle(45, 18, 19);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(17, 60, 32, 7);
      // tank
      g.fillStyle(O, 1); g.fillRoundedRect(3, 37, 27, 24, 7);
      g.fillStyle(0x4a3a8c, 1); g.fillRoundedRect(5, 39, 23, 20, 6);
      g.fillStyle(0x7a68c8, 1); g.fillRect(8, 42, 6, 14);
      g.fillStyle(0x6af0e0, 1); g.fillRect(5, 50, 23, 4);
      // neck, valve wheel, bent brass pipe
      g.lineStyle(10, O, 1); g.lineBetween(16, 39, 16, 31); g.lineBetween(15, 32, 26, 28);
      g.fillStyle(O, 1); g.fillCircle(16, 32, 5);
      g.lineStyle(6, 0xd8a030, 1); g.lineBetween(16, 39, 16, 31); g.lineBetween(15, 32, 26, 28);
      g.fillStyle(0xd8a030, 1); g.fillCircle(16, 32, 3);
      g.fillStyle(O, 1); g.fillCircle(7, 31, 5.5); g.fillStyle(0x30343f, 1); g.fillCircle(7, 31, 3.5);
      // flared nozzle
      const noz = [[21, 24], [30, 19], [36, 32], [26, 34]];
      poly(g, noz, 0xffd870); rim(g, noz, O, 2);
      // spirit flame: violet body with trailing tongues, cyan heart, hollow eyes
      const flame = [[28, 20], [26, 11], [32, 14], [35, 2], [42, 9], [51, 1], [52, 10], [62, 7], [57, 16], [62, 24], [52, 33], [41, 34], [34, 29]];
      poly(g, flame, 0x9a4af0); rim(g, flame, O, 2);
      poly(g, [[32, 21], [32, 17], [37, 14], [39, 8], [44, 13], [50, 8], [50, 15], [56, 14], [53, 21], [54, 26], [47, 30], [39, 30], [35, 27]], 0x5ae8f0);
      g.fillStyle(0xeaffff, 1); g.fillEllipse(44, 21, 15, 15);
      g.fillStyle(0x2a1060, 1); g.fillEllipse(40.5, 19, 4, 6); g.fillEllipse(48.5, 19, 4, 6); g.fillEllipse(44.5, 25.5, 4, 3.5);
      glint(g, 58, 42, 5, 0xbff8ff); glint(g, 44, 45, 3.5, 0xd0a8ff); glint(g, 17, 10, 4, 0xd0a8ff);
    });
    // v97 Plasma: the blowtorch, its tank pink, throwing a crackling ball of plasma
    make(scene, 'craft_plasma', 64, 64, g => {
      g.fillStyle(0xff4fd8, 0.22); g.fillCircle(44, 20, 20);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(17, 60, 32, 7);
      // tank
      g.fillStyle(O, 1); g.fillRoundedRect(3, 37, 27, 24, 7);
      g.fillStyle(0xb04a90, 1); g.fillRoundedRect(5, 39, 23, 20, 6);
      g.fillStyle(0xf09ad8, 1); g.fillRect(8, 42, 6, 14);
      g.fillStyle(0xffffff, 1); g.fillRect(5, 50, 23, 4);
      // neck, valve wheel, bent brass pipe
      g.lineStyle(10, O, 1); g.lineBetween(16, 39, 16, 31); g.lineBetween(15, 32, 26, 28);
      g.fillStyle(O, 1); g.fillCircle(16, 32, 5);
      g.lineStyle(6, 0xd8a030, 1); g.lineBetween(16, 39, 16, 31); g.lineBetween(15, 32, 26, 28);
      g.fillStyle(0xd8a030, 1); g.fillCircle(16, 32, 3);
      g.fillStyle(O, 1); g.fillCircle(7, 31, 5.5); g.fillStyle(0x30343f, 1); g.fillCircle(7, 31, 3.5);
      // flared nozzle
      const noz = [[21, 24], [30, 19], [36, 32], [26, 34]];
      poly(g, noz, 0xffd870); rim(g, noz, O, 2);
      // plasma ball: dark globe, bright heart, arcs reaching the rim
      g.fillStyle(O, 1); g.fillCircle(45, 19, 17);
      g.fillStyle(0x5a1a8c, 1); g.fillCircle(45, 19, 15);
      g.fillStyle(0xa03ad0, 1); g.fillCircle(45, 19, 10.5);
      [[[45, 19], [39, 13], [40, 9], [35, 8]], [[45, 19], [51, 13], [50, 9], [55, 9]], [[45, 19], [53, 20], [55, 24], [59, 23]], [[45, 19], [45, 27], [49, 29], [47, 33]], [[45, 19], [37, 22], [35, 19], [31, 21]]].forEach(a => {
        for (const [w, c] of [[4, 0xff6ae0], [1.6, 0xffffff]]) { g.lineStyle(w, c, 1); for (let i = 1; i < a.length; i++) g.lineBetween(a[i - 1][0], a[i - 1][1], a[i][0], a[i][1]); }
      });
      g.fillStyle(0xff9af0, 1); g.fillCircle(45, 19, 5.5); g.fillStyle(0xffffff, 1); g.fillCircle(45, 19, 3.5);
      glint(g, 58, 42, 5, 0xffc0f4); glint(g, 42, 45, 3.5, 0xff9af0); glint(g, 20, 11, 4, 0xffffff);
    });
    // Lazarus Pit: a stone pit of violet-green water, a hand reaching up out of it
    make(scene, 'craft_lazaruspit', 64, 64, g => {
      g.fillStyle(0x8a4ae8, 0.2); g.fillCircle(32, 30, 30);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 57, 62, 13);
      g.fillStyle(O, 1); g.fillEllipse(32, 48, 62, 30);
      g.fillStyle(0x4a4658, 1); g.fillEllipse(32, 48, 58, 26);
      g.fillStyle(0x4a1c8c, 1); g.fillEllipse(32, 45, 48, 20);
      g.fillStyle(0x9a4af0, 1); g.fillEllipse(32, 46, 44, 16);
      g.fillStyle(0x4ae88a, 1); g.fillEllipse(32, 47, 32, 11);
      g.fillStyle(0xd8ffc8, 1); g.fillEllipse(32, 47, 18, 6);
      // rim stones, back ones first; the front ones go over the arm's foot
      const stones = (from, to) => {
        for (let k = from; k < to; k++) {
          const a = Math.PI + k * Math.PI / 6, x = 32 + Math.cos(a) * 25.5, y = 46 + Math.sin(a) * 11;
          g.fillStyle(O, 1); g.fillEllipse(x, y + 1, 13, 10);
          g.fillStyle(k % 2 ? 0x6e6880 : 0x888098, 1); g.fillEllipse(x, y, 11, 8);
          g.fillStyle(0xbcb4cc, 1); g.fillEllipse(x - 1, y - 2, 6, 3);
        }
      };
      stones(0, 7);
      // arm and open hand: outline pass, then skin
      const fingers = [[25, 24, 21, 12], [30, 22, 28, 5], [35, 22, 36, 4], [39, 24, 44, 9], [27, 32, 17, 25]];
      const hand = (grow, col) => {
        g.fillStyle(col, 1);
        fingers.forEach(([x0, y0, x1, y1]) => { for (let k = 0; k <= 10; k++) g.fillCircle(x0 + (x1 - x0) * k / 10, y0 + (y1 - y0) * k / 10, 2.7 + grow); });
        g.fillRoundedRect(23 - grow, 20 - grow, 19 + grow * 2, 17 + grow * 2, 6);
        g.fillRect(27 - grow, 32, 11 + grow * 2, 15);
      };
      hand(2, O); hand(0, 0xc8f8b0);
      g.fillStyle(0xf0ffe4, 1); g.fillEllipse(29, 27, 6, 9);
      g.fillStyle(0x8ac890, 1); g.fillRect(34, 33, 4, 13);
      // water closing round the wrist
      g.fillStyle(0x4ae88a, 1); g.fillEllipse(32.5, 47, 23, 6);
      g.lineStyle(1.5, 0xeaffe0, 1); g.strokeEllipse(32.5, 46.5, 20, 5);
      stones(7, 12);
      wisp(g, 12, 35, 22, 3.5, 3); wisp(g, 52, 35, 24, -3.5, 3.2);
      glint(g, 55, 9, 5, 0xd8b8ff); glint(g, 9, 8, 4, 0xbfffd0);
    });
    // Stardust (id nebula): a two-armed violet and blue star cloud winding round a bright heart
    make(scene, 'craft_nebula', 64, 64, g => {
      g.fillStyle(0x7a4ae0, 0.18); g.fillCircle(32, 32, 30);
      const arms = [];
      [0, Math.PI].forEach((turn, n) => {
        for (let k = 0; k <= 22; k++) {
          const t = k / 22, a = turn - 0.5 + t * 4.4, r = 4 + t * 24;
          arms.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.86, 8.5 * (1 - t) + 1.8, n, t]);
        }
      });
      g.fillStyle(0x1c0c40, 1); arms.forEach(([x, y, r]) => g.fillCircle(x, y, r + 1.8));
      arms.forEach(([x, y, r, n]) => { g.fillStyle(n ? 0x3a6ae8 : 0x9a3ae0, 1); g.fillCircle(x, y, r); });
      arms.forEach(([x, y, r, n, t]) => { if (t < 0.75) { g.fillStyle(n ? 0x6ac0ff : 0xe070f0, 1); g.fillCircle(x, y, r * 0.55); } });
      g.fillStyle(0xe8c8ff, 0.8); g.fillCircle(32, 32, 8);
      g.fillStyle(0xffffff, 1); g.fillCircle(32, 32, 4.5);
      glint(g, 32, 32, 10, 0xffffff);
      glint(g, 53, 11, 6, 0xffffff); glint(g, 10, 52, 5.5, 0xbfe4ff); glint(g, 9, 13, 4, 0xffd8ff); glint(g, 55, 52, 3.5, 0xfff3b0);
      g.fillStyle(0xffffff, 1); g.fillCircle(21, 24, 1.2); g.fillCircle(44, 42, 1.3); g.fillCircle(40, 18, 1); g.fillCircle(24, 45, 1);
    });
    // v103 Oven: a domed brick oven with a chimney, bread-fire glowing in its arch
    make(scene, 'craft_oven', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 60, 8);
      // chimney
      g.fillStyle(O, 1); g.fillRect(40, 5, 13, 22); g.fillRect(38, 3, 17, 7);
      g.fillStyle(0xa8482a, 1); g.fillRect(42, 10, 9, 16);
      g.fillStyle(0xd8d0c0, 1); g.fillRect(40, 5, 13, 3);
      // dome of brick on a stone slab
      const dome = [[6, 52], [6, 32], [11, 22], [20, 16], [32, 14], [44, 16], [53, 22], [58, 32], [58, 52]];
      poly(g, dome, 0xc8603a);
      poly(g, [[8, 32], [13, 23], [21, 18], [32, 16], [32, 22], [20, 25], [13, 33]], 0xe8885a);
      g.lineStyle(1.5, 0x6a2814, 1);
      [[24, 14, 50], [33, 7, 57], [42, 6, 58]].forEach(r => g.lineBetween(r[1], r[0], r[2], r[0]));
      [[32, 15, 24], [20, 24, 33], [44, 24, 33], [12, 33, 42], [52, 33, 42], [8, 42, 52], [56, 42, 52]].forEach(j => g.lineBetween(j[0], j[1], j[0], j[2]));
      rim(g, dome, O, 2.5);
      // arched mouth, stone voussoirs around it
      const arch = (r, col) => { g.fillStyle(col, 1); g.fillCircle(32, 39, r); g.fillRect(32 - r, 39, r * 2, 13); };
      arch(18, O); arch(16.5, 0xd8c8a8);
      g.lineStyle(1.5, O, 1);
      for (let k = 0; k <= 4; k++) { const a = Math.PI + k * Math.PI / 4; g.lineBetween(32 + Math.cos(a) * 11, 39 + Math.sin(a) * 11, 32 + Math.cos(a) * 17, 39 + Math.sin(a) * 17); }
      arch(12, O); arch(10.5, 0x8a1e08);
      flameTuft(g, 26, 47, 4, 13, -2);
      flameTuft(g, 38, 47, 4, 13, 2);
      flameTuft(g, 32, 48, 5.5, 20, 1.5);
      // hearth slab
      g.fillStyle(O, 1); g.fillRoundedRect(2, 50, 60, 10, 3);
      g.fillStyle(0x9a948a, 1); g.fillRoundedRect(4, 52, 56, 6, 2);
      g.fillStyle(0xd8d0c0, 1); g.fillRect(5, 52, 54, 2);
    });
    // v103 Campfire: a tall flame on crossed logs inside a ring of stones, in the open
    make(scene, 'craft_campfire', 64, 64, g => {
      g.fillStyle(0xff9f1c, 0.18); g.fillCircle(32, 30, 27);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 53, 62, 16);
      const stone = (x, y, r) => {
        g.fillStyle(O, 1); g.fillEllipse(x, y, r * 2.5 + 3, r * 1.8 + 3);
        g.fillStyle(0x8c8a82, 1); g.fillEllipse(x, y, r * 2.5, r * 1.8);
        g.fillStyle(0xd0ccc0, 1); g.fillEllipse(x - r * 0.3, y - r * 0.35, r * 1.2, r * 0.65);
      };
      [[12, 44, 4], [23, 41, 4], [41, 41, 4], [52, 44, 4]].forEach(p => stone(p[0], p[1], p[2]));
      flameTuft(g, 22, 45, 7, 24, -6);
      flameTuft(g, 42, 45, 7, 26, 6);
      flameTuft(g, 32, 47, 12, 44, 3);
      // two logs crossed, pale cut ends
      [[9, 42, 49, 55], [55, 42, 15, 55]].forEach(l => {
        g.lineStyle(11, O, 1); g.lineBetween(l[0], l[1], l[2], l[3]);
        g.lineStyle(8, 0x8a5428, 1); g.lineBetween(l[0], l[1], l[2], l[3]);
        g.lineStyle(2, 0xb87a40, 1); g.lineBetween(l[0], l[1] - 2, l[2], l[3] - 2);
        g.fillStyle(O, 1); g.fillCircle(l[0], l[1], 5.5);
        g.fillStyle(0xe8c080, 1); g.fillCircle(l[0], l[1], 4);
        g.lineStyle(1, 0x8a5428, 1); g.strokeCircle(l[0], l[1], 2);
      });
      [[6, 52, 4], [18, 58, 4.5], [32, 59, 4.5], [46, 58, 4.5], [58, 52, 4]].forEach(p => stone(p[0], p[1], p[2]));
      g.fillStyle(0xffd060, 1); g.fillRect(17, 12, 2, 2); g.fillRect(46, 8, 2, 2); g.fillRect(49, 20, 1.6, 1.6);
    });
    // v103 Wildfire: a flame leaping in an arc from one burning grass tuft to the next, which is catching
    make(scene, 'craft_wildfire', 64, 64, g => {
      const grass = (x, y, k) => {
        g.fillStyle(0x000000, 0.3); g.fillEllipse(x, y + 1, 28 * k, 7 * k);
        [[-11, -11, -5], [-7, -17, -2], [0, -19, 0], [7, -16, 3], [11, -10, 6]].forEach(b => {
          const pts = [[x + (b[2] - 3.5) * k, y], [x + b[0] * k, y + b[1] * k], [x + (b[2] + 3.5) * k, y]];
          poly(g, pts, 0x9cc83c); rim(g, pts, O, 1.5);
        });
      };
      // the fire it comes from, tall
      flameTuft(g, 14, 55, 10, 36, -4);
      grass(14, 59, 1);
      flameTuft(g, 10, 58, 4.5, 14, -2); flameTuft(g, 20, 58, 4, 12, 2);
      // the next tuft, just catching
      grass(50, 59, 1);
      flameTuft(g, 50, 56, 5, 17, 2.5);
      // the leap: an arc of flame thinning back to its start, its head diving at the new tuft
      const at = t => [(1 - t) * (1 - t) * 14 + 2 * t * (1 - t) * 34 + t * t * 51, (1 - t) * (1 - t) * 22 + 2 * t * (1 - t) * -1 + t * t * 28];
      [[0.66, 7, -13], [0.82, 11, -11], [0.95, 11, -6]].forEach(([t, dx, dy]) => {   // licks peeling off its back
        const [x, y] = at(t);
        const lickPts = [[x - 5, y], [x - 2 + dx * 0.25, y + dy * 0.6], [x + dx, y + dy], [x + 3 + dx * 0.35, y + dy * 0.45], [x + 6, y + 1]];
        poly(g, lickPts, 0xe8501a); rim(g, lickPts, 0x5a0a04, 2);
      });
      [[3, 0x5a0a04], [0, 0xe8501a], [-2.4, 0xff9f1c], [-4.6, 0xfff0a0]].forEach(([extra, col]) => {
        g.fillStyle(col, 1);
        for (let i = 0; i <= 30; i++) {
          const t = i / 30, r = 1.5 + t * 7 + extra;
          if (r > 0.4) { const p = at(t); g.fillCircle(p[0], p[1], r); }
        }
      });
      const h = at(1); g.fillStyle(0xff9f1c, 1); g.fillCircle(h[0], h[1], 6); g.fillStyle(0xfff0a0, 1); g.fillCircle(h[0], h[1] + 0.5, 3.6);
      g.fillStyle(0xffd060, 1); g.fillCircle(32, 28, 1.6); g.fillCircle(39, 35, 1.2); g.fillCircle(60, 39, 1.5);
    });
    // v104 Quench: a red-hot blade plunged into a water trough, hissing steam and droplets
    make(scene, 'craft_quench', 64, 64, g => {
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 59, 60, 8);
      const puff = (x, y, r) => { g.fillStyle(0x7a90a8, 1); g.fillCircle(x, y, r + 1.4); g.fillStyle(0xf4f8ff, 1); g.fillCircle(x, y, r); };
      // trough and its water
      const tub = [[4, 39], [60, 39], [53, 60], [11, 60]];
      poly(g, tub, 0x8a5428); rim(g, tub, O, 2.5);
      g.fillStyle(0x4a4f5e, 1); g.fillRect(8, 47, 48, 4);
      g.fillStyle(O, 1); g.fillEllipse(32, 39, 60, 17);
      g.fillStyle(0x1e6ab8, 1); g.fillEllipse(32, 39, 54, 13);
      g.fillStyle(0x6ac8f8, 1); g.fillEllipse(32, 40, 40, 8);
      // blade, dull at the top and white hot where it meets the water; hilt up and to the right
      const blade = [[38, 12], [48, 18], [35, 39], [28, 41], [28, 33]];
      poly(g, blade, 0xd8300c); rim(g, blade, O, 2);
      poly(g, [[39, 17], [44, 20], [34, 38], [29, 39], [30, 33]], 0xff8a1e);
      poly(g, [[34, 29], [38, 31], [33, 39], [29, 39], [30, 35]], 0xfff0a0);
      g.lineStyle(7, O, 1); g.lineBetween(36, 9, 52, 19); g.lineBetween(44, 13, 51, 3);
      g.lineStyle(4, 0xd8a030, 1); g.lineBetween(37, 9.6, 51, 18.4);
      g.lineStyle(4, 0x6a3a1a, 1); g.lineBetween(45, 13, 50.5, 4.5);
      g.fillStyle(O, 1); g.fillCircle(52, 3.5, 3.5); g.fillStyle(0xd8a030, 1); g.fillCircle(52, 3.5, 2);
      // hiss: ripple, steam to both sides, flung drops
      g.lineStyle(2, 0xeaffff, 1); g.strokeEllipse(31, 40, 18, 5);
      puff(18, 33, 5); puff(12, 24, 6); puff(20, 16, 5); puff(14, 8, 3.5);
      puff(44, 35, 4); puff(52, 30, 3);
      [[25, 27, 2], [6, 33, 1.8], [56, 42, 1.6], [42, 27, 1.7], [24, 44, 1.5]].forEach(p => {
        g.fillStyle(O, 1); g.fillCircle(p[0], p[1], p[2] + 0.9); g.fillStyle(0xbfeaff, 1); g.fillCircle(p[0], p[1], p[2]);
      });
    });
    // v104 Eternal Flame: one calm upright flame in a golden brazier, ringed by a violet aether halo
    make(scene, 'craft_eternalflame', 64, 64, g => {
      g.fillStyle(0x9a4af0, 0.2); g.fillCircle(32, 24, 27);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 60, 40, 7);
      [[6, O], [3.5, 0xa86af0], [1.2, 0xeadcff]].forEach(([w, c]) => { g.lineStyle(w, c, 1); g.strokeCircle(32, 23, 20); });
      // the flame: a smooth still teardrop
      const drop = (cy, r, h, col) => { g.fillStyle(col, 1); g.fillCircle(32, cy, r); g.fillTriangle(32 - r * 0.93, cy - r * 0.37, 32 + r * 0.93, cy - r * 0.37, 32, cy - h); };
      drop(27, 12.5, 27, O); drop(27, 11, 24, 0xe8501a); drop(29, 8, 18, 0xff9f1c); drop(31, 5, 11, 0xfff0a0); drop(32, 2.4, 5, 0xffffff);
      // golden bowl on a stem and foot
      const stem = [[28, 44], [36, 44], [34, 53], [43, 59], [21, 59], [30, 53]];
      poly(g, stem, 0xc8901e); rim(g, stem, O, 2);
      const bowl = [[13, 36], [51, 36], [44, 45], [36, 48], [28, 48], [20, 45]];
      poly(g, bowl, 0xe8b030); rim(g, bowl, O, 2.5);
      g.fillStyle(O, 1); g.fillRoundedRect(10, 32, 44, 7, 3);
      g.fillStyle(0xffd870, 1); g.fillRoundedRect(12, 33.5, 40, 4, 2);
      g.fillStyle(O, 1); g.fillCircle(32, 43, 3.8); g.fillStyle(0xc77dff, 1); g.fillCircle(32, 43, 2.6);
      // the stars of aether on the ring
      [[12, 23], [52, 23], [32, 3]].forEach(p => glint(g, p[0], p[1], p[1] < 10 ? 3 : 4.5, 0xf0e0ff));
    });
    // v68: white-gold flash when Glare blinds a minion
    make(scene, 'fx_glare', 48, 48, g => {
      g.fillStyle(0xffe27a, 0.22); g.fillCircle(24, 24, 15);
      const star = (col, long, short, inner) => {
        const pts = [];
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, r = k % 2 ? inner : (k % 4 ? short : long);
          pts.push([24 + Math.cos(a) * r, 24 + Math.sin(a) * r]);
        }
        poly(g, pts, col);
      };
      star(0xe8961e, 23.5, 16, 6.5); star(0xffe24a, 21, 13, 5); star(0xfffbe6, 16, 8, 3.5);
      g.fillStyle(0xffffff, 1); g.fillCircle(24, 24, 6);
    });
    // v64: burst on a minion when Malt's boost starts
    make(scene, 'fx_malt', 32, 32, g => {
      const star = (col, r0, r1) => {
        g.fillStyle(col, 1);
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, r = k % 2 ? r1 * 0.75 : r1;
          g.fillTriangle(16 + Math.cos(a - 0.42) * r0, 16 + Math.sin(a - 0.42) * r0,
            16 + Math.cos(a + 0.42) * r0, 16 + Math.sin(a + 0.42) * r0,
            16 + Math.cos(a) * r, 16 + Math.sin(a) * r);
        }
        g.fillCircle(16, 16, r0);
      };
      star(0xc8321a, 8, 16); star(0xff8a2a, 6.5, 13.5);
      g.fillStyle(0xfff07a, 1); g.fillCircle(16, 16, 5.5);
      // two upward chevrons: speed
      g.lineStyle(2, 0xc8321a, 1);
      [15, 19].forEach(y => { g.lineBetween(12.5, y, 16, y - 4); g.lineBetween(16, y - 4, 19.5, y); });
    });
    make(scene, 'tower_mage', T, T, g => {
      plinth(g, 0xffd34d);
      // round turret
      g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
      g.fillStyle(0x8a90a3, 1); g.fillRect(16, 12, 6, 16);
      g.fillStyle(0xffd34d, 1); g.fillRect(22, 17, 4, 6);
      // pointed violet roof
      g.fillStyle(0x3b2f8f, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
      g.fillStyle(0x6a52d6, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
      g.fillStyle(0xffd34d, 1); g.fillRect(10, 13, 28, 2);
      // glowing orb on top
      g.fillStyle(0xffd34d, 0.35); g.fillCircle(24, 3, 5);
      g.fillStyle(0xfff3b0, 1); g.fillCircle(24, 3, 3);
    });
    make(scene, 'lock', 20, 24, g => {
      g.lineStyle(3, 0xc9ced8, 1); g.beginPath(); g.arc(10, 9, 5.5, Math.PI, 0); g.strokePath();
      g.lineBetween(4.5, 9, 4.5, 12); g.lineBetween(15.5, 9, 15.5, 12);
      g.fillStyle(0x8b92a3, 1); g.fillRoundedRect(2, 11, 16, 12, 3);
      g.fillStyle(0xdfe3ea, 1); g.fillRoundedRect(2, 10, 16, 11, 3);
      g.fillStyle(0x3a3e4b, 1); g.fillCircle(10, 15, 2.2); g.fillRect(9, 15, 2, 4);
    });

    // --- enemies ------------------------------------------------------------
    make(scene, 'enemy_slime', 32, 28, g => {
      g.fillStyle(0x1f6fb5, 1); g.fillEllipse(16, 18, 30, 20);
      g.fillStyle(0x3fa9f5, 1); g.fillEllipse(16, 16, 26, 18);
      g.fillStyle(0xffffff, 0.5); g.fillEllipse(10, 11, 8, 4);
      g.fillStyle(0xffffff, 1); g.fillCircle(12, 16, 3.5); g.fillCircle(21, 16, 3.5);
      g.fillStyle(0x0b1a2e, 1); g.fillCircle(13, 17, 1.8); g.fillCircle(22, 17, 1.8);
    });
    make(scene, 'enemy_wisp', 32, 32, g => {
      g.fillStyle(0xd8f3ff, 0.25); g.fillCircle(16, 16, 15);
      g.fillStyle(0xd8f3ff, 0.5); g.fillCircle(16, 16, 11);
      g.fillStyle(0xf4fcff, 1); g.fillCircle(16, 16, 7);
      g.lineStyle(2, 0x9fd4f0, 1); g.beginPath(); g.arc(16, 16, 12, 0.3, 2.2); g.strokePath();
      g.beginPath(); g.arc(16, 16, 12, 3.4, 5.3); g.strokePath();
      g.fillStyle(0x24516b, 1); g.fillCircle(13, 15, 1.8); g.fillCircle(19, 15, 1.8);
      g.fillStyle(0x8a6239, 1); g.fillCircle(25, 24, 4.5);
      g.fillStyle(0xffd34d, 1); g.fillCircle(25, 24, 1.6);
    });
    make(scene, 'enemy_imp', 32, 34, g => {
      g.fillStyle(0x7a1e10, 1); g.fillTriangle(6, 32, 26, 32, 16, 8);
      g.fillStyle(0xff5a2a, 1); g.fillTriangle(8, 30, 24, 30, 16, 10);
      g.fillStyle(0xff5a2a, 1); g.fillCircle(16, 14, 8);
      g.fillStyle(0xffa62a, 1); g.fillTriangle(9, 10, 13, 8, 8, 1); g.fillTriangle(23, 10, 19, 8, 24, 1);
      g.fillStyle(0xfff07a, 1); g.fillCircle(13, 14, 2.4); g.fillCircle(19, 14, 2.4);
      g.fillStyle(0x3a0d06, 1); g.fillRect(12, 19, 8, 2);
    });
    make(scene, 'enemy_golem', 34, 34, drawEarthGolem);
    make(scene, 'enemy_flicker', 32, 30, drawFlickerMinion);
    make(scene, 'enemy_stonegolem', 62, 58, drawStoneGolem);
    make(scene, 'fx_meteormark', 200, 200, drawMeteorMark);
    make(scene, 'fx_meteor', 200, 200, drawMeteorImpact);
    make(scene, 'enemy_illusion', 34, 36, drawIllusionMinion);
    make(scene, 'enemy_shade', 34, 36, g => {
      g.fillStyle(0xc77dff, 0.2); g.fillCircle(17, 15, 16);
      g.fillStyle(0x5d2a91, 1); g.fillCircle(17, 12, 10); g.fillRect(7, 12, 20, 15);
      g.fillTriangle(7, 26, 14, 26, 8, 35); g.fillTriangle(13, 26, 22, 26, 17, 35); g.fillTriangle(21, 26, 27, 26, 26, 35);
      g.fillStyle(0xc77dff, 1); g.fillCircle(17, 13, 7);
      g.fillStyle(0x2a1245, 1); g.fillEllipse(17, 14, 11, 9);
      g.fillStyle(0xf3dcff, 1); g.fillCircle(14, 14, 1.8); g.fillCircle(20, 14, 1.8);
    });

    // v19 level 3 Core minions
    make(scene, 'enemy_grass', 26, 22, g => {
      g.fillStyle(0x2f7a2a, 1); // long bent hind legs
      g.fillTriangle(9, 12, 12, 10, 3, 4); g.fillTriangle(3, 4, 5, 6, 3, 20); g.fillRect(1, 19, 5, 2);
      g.fillTriangle(9, 14, 12, 12, 7, 20);
      g.fillStyle(0x4fbf3f, 1); g.fillEllipse(12, 12, 16, 9);   // body
      g.fillStyle(0x8be070, 1); g.fillEllipse(11, 10, 10, 3);
      g.fillStyle(0x4fbf3f, 1); g.fillCircle(20, 9, 4.5);       // head
      g.lineStyle(1, 0x2f7a2a, 1); g.lineBetween(21, 6, 25, 1); g.lineBetween(19, 6, 20, 1);
      g.fillStyle(0xffffff, 1); g.fillCircle(21.5, 8, 2);
      g.fillStyle(0x10300c, 1); g.fillCircle(22, 8, 1);
      g.fillStyle(0x2f7a2a, 1); g.fillRect(14, 15, 2, 5); g.fillRect(18, 14, 2, 6);
    });
    make(scene, 'enemy_spring', 34, 40, g => {
      g.fillStyle(0x7fe3ff, 0.2); g.fillCircle(17, 18, 16);
      g.fillStyle(0x3a9ec4, 1); g.fillTriangle(5, 38, 29, 38, 17, 14); g.fillEllipse(17, 36, 26, 8);
      g.fillStyle(0x7fe3ff, 1); g.fillTriangle(8, 35, 26, 35, 17, 12); g.fillCircle(17, 13, 8);
      g.fillStyle(0xd9f8ff, 1); g.fillTriangle(9, 7, 14, 5, 12, 0); g.fillTriangle(25, 7, 20, 5, 22, 0);
      g.fillStyle(0xffffff, 0.7); g.fillEllipse(13, 28, 4, 8); g.fillCircle(21, 24, 2);
      g.fillStyle(0x16506b, 1); g.fillCircle(14, 13, 1.8); g.fillCircle(20, 13, 1.8);
    });
    make(scene, 'enemy_sand', 40, 40, drawSandGolem);
    make(scene, 'enemy_steam', 34, 34, g => {
      g.fillStyle(0xd8e8f0, 0.2); g.fillCircle(17, 17, 16);
      g.fillStyle(0xd8e8f0, 0.5); g.fillCircle(9, 20, 7); g.fillCircle(25, 20, 7); g.fillCircle(17, 25, 7);
      g.fillStyle(0xd8e8f0, 0.85); g.fillCircle(17, 15, 11);
      g.fillStyle(0xf4fbff, 1); g.fillCircle(14, 12, 6);
      g.fillStyle(0xff7a2a, 0.5); g.fillCircle(17, 17, 6);
      g.fillStyle(0xff9a3a, 1); g.fillCircle(17, 17, 4);
      g.fillStyle(0xffe08a, 1); g.fillCircle(17, 17, 2);
      g.fillStyle(0x3a4a58, 1); g.fillCircle(13, 12, 1.5); g.fillCircle(21, 12, 1.5);
    });
    make(scene, 'enemy_dust', 32, 34, g => {
      g.fillStyle(0xc8b48a, 0.2); g.fillCircle(16, 16, 15);
      g.fillStyle(0x8f7d57, 1); g.fillTriangle(13, 30, 19, 30, 16, 33);
      g.fillStyle(0xa8946a, 1); g.fillTriangle(10, 25, 22, 25, 16, 31);
      g.fillStyle(0xc8b48a, 1); g.fillTriangle(7, 19, 25, 19, 16, 27);
      g.fillStyle(0xd9c8a0, 1); g.fillTriangle(4, 11, 28, 11, 16, 20);
      g.fillStyle(0xe8dcbc, 1); g.fillTriangle(3, 4, 29, 4, 16, 12);
      g.lineStyle(1.5, 0x8f7d57, 1);
      g.lineBetween(6, 6, 24, 6); g.lineBetween(8, 13, 25, 13); g.lineBetween(11, 21, 22, 21);
      g.fillStyle(0x4a3c22, 1); g.fillCircle(13, 9, 1.5); g.fillCircle(19, 9, 1.5);
    });
    make(scene, 'enemy_mirage', 32, 34, g => {
      // afterimage (offset ghost outline)
      g.lineStyle(1, 0x9fe8ff, 0.4);
      g.strokeCircle(19, 10, 7); g.strokeTriangle(11, 17, 27, 17, 21, 31);
      g.fillStyle(0xc9b6f2, 0.18); g.fillCircle(16, 16, 15);
      // wispy tail
      g.fillStyle(0xb9a4ee, 0.45); g.fillTriangle(9, 17, 23, 17, 16, 33);
      g.fillStyle(0xcfeaff, 0.4); g.fillTriangle(12, 22, 22, 22, 19, 30);
      g.fillStyle(0xb9a4ee, 0.5); g.fillCircle(20, 29, 2); g.fillCircle(12, 31, 1.5);
      // torso and arms
      g.fillStyle(0xc9b6f2, 0.7); g.fillRoundedRect(8, 14, 16, 9, 4);
      g.fillStyle(0xbfe9f5, 0.7); g.fillCircle(6, 19, 3); g.fillCircle(26, 19, 3);
      // head with turban
      g.fillStyle(0xe4dcfb, 0.85); g.fillCircle(16, 9, 7);
      g.fillStyle(0x9fe8ff, 0.8); g.fillTriangle(11, 6, 21, 6, 16, 0);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(16, 3, 1.5);
      g.fillStyle(0x4a3a7a, 1); g.fillCircle(13.5, 9, 1.3); g.fillCircle(18.5, 9, 1.3);
      g.lineStyle(1, 0xffffff, 0.6); g.strokeCircle(16, 9, 7);
    });

    // v39 Field Mice (Wheat minion), small, faces right
    make(scene, 'enemy_mice', 26, 18, g => {
      g.fillStyle(0x000000, 0.2); g.fillEllipse(13, 16, 16, 3);
      g.lineStyle(2, 0xf0a0b0, 1); g.lineBetween(6, 11, 2, 8); g.lineBetween(2, 8, 1, 4);   // pink tail
      g.fillStyle(0xe8b830, 1); g.fillEllipse(1.5, 3, 2.5, 5);                               // wheat tuft
      g.fillStyle(0xf2cf4a, 1); g.fillCircle(1, 1, 1.2); g.fillCircle(3, 2, 1.2);
      g.fillStyle(0x8a5a30, 1); g.fillEllipse(12, 11, 15, 9);                                // body
      g.fillStyle(0xb98550, 1); g.fillEllipse(12, 13, 11, 4);                                // belly
      g.fillStyle(0x8a5a30, 1); g.fillCircle(19, 10, 4.5);                                   // head
      g.fillStyle(0x8a5a30, 1); g.fillTriangle(21, 9, 23, 10, 25, 11);                       // snout
      g.fillStyle(0xf0a0b0, 1); g.fillCircle(25, 11, 1);                                     // nose
      g.fillStyle(0x6a4020, 1); g.fillCircle(17, 5.5, 3.2);                                  // ear
      g.fillStyle(0xf0a0b0, 1); g.fillCircle(17, 5.5, 1.8);
      g.fillStyle(0xffffff, 1); g.fillCircle(21, 8.5, 1.6);
      g.fillStyle(0x1a0a0a, 1); g.fillCircle(21.5, 8.7, 0.9);
      g.fillStyle(0x6a4020, 1); g.fillRect(9, 14, 2, 3); g.fillRect(16, 14, 2, 3);           // feet
    });

    // v62 Peasant (Farm minion): stocky tank with straw hat, barrel-lid shield and pitchfork, faces right
    make(scene, 'enemy_peasant', 34, 40, g => {
      g.fillStyle(0x000000, 0.22); g.fillEllipse(17, 37.5, 28, 4);
      // pitchfork, held behind
      g.lineStyle(4, 0x3a2410, 1); g.lineBetween(5, 9, 5, 38);
      g.lineStyle(2, 0xb87840, 1); g.lineBetween(5, 9, 5, 37);
      g.fillStyle(0x3a2410, 1); g.fillRect(0, 7, 11, 4); g.fillRect(0, 0, 3, 8); g.fillRect(4, 0, 3, 8); g.fillRect(8, 0, 3, 8);
      g.fillStyle(0xdfe3ea, 1); g.fillRect(1, 8, 9, 2); g.fillRect(1, 1, 1, 7); g.fillRect(5, 1, 1, 7); g.fillRect(9, 1, 1, 7);
      // boots
      g.fillStyle(0x3a2410, 1); g.fillRoundedRect(8, 31, 8, 8, 2); g.fillRoundedRect(19, 31, 8, 8, 2);
      g.fillStyle(0x6e3f1f, 1); g.fillRect(9, 33, 6, 4); g.fillRect(20, 33, 6, 4);
      // broad shoulders and tunic
      g.fillStyle(0x3a2410, 1); g.fillRoundedRect(5, 17, 25, 18, 7);
      g.fillStyle(0xd9b54a, 1); g.fillRoundedRect(6, 18, 23, 16, 6);
      g.fillStyle(0xe8c84a, 1); g.fillRoundedRect(8, 18, 19, 5, 2.5);
      g.fillStyle(0x6e3f1f, 1); g.fillRect(6, 29, 23, 3);
      g.fillStyle(0x3a2410, 1); g.fillCircle(6, 23, 3.8);                  // hand on the fork
      g.fillStyle(0xf0c090, 1); g.fillCircle(6, 23, 2.6);
      // head
      g.fillStyle(0x3a2410, 1); g.fillCircle(17, 13.5, 7.5);
      g.fillStyle(0xf0c090, 1); g.fillCircle(17, 13.5, 6.4);
      g.fillStyle(0x2a1808, 1); g.fillCircle(18, 12.8, 1.2); g.fillCircle(22, 12.8, 1.2);
      g.fillStyle(0xe8806a, 0.8); g.fillCircle(15, 15.5, 1.4);
      g.lineStyle(1, 0x6e3f1f, 1); g.beginPath(); g.arc(20, 14.8, 2.2, 0.4, 2.7); g.strokePath();
      // straw hat
      g.fillStyle(0x3a2410, 1); g.fillRoundedRect(9, 0, 16, 10, 5); g.fillEllipse(17, 9, 26, 7);
      g.fillStyle(0xe8c84a, 1); g.fillRoundedRect(10, 1, 14, 9, 4.5); g.fillEllipse(17, 9, 24, 5);
      g.fillStyle(0xf6dc72, 1); g.fillRoundedRect(12, 2, 8, 3, 1.5);
      g.fillStyle(0x8a4a2a, 1); g.fillRect(10, 6, 14, 2);
      // barrel-lid shield in front
      g.fillStyle(0x3a2410, 1); g.fillCircle(23, 28, 10.5);
      g.fillStyle(0x8b92a3, 1); g.fillCircle(23, 28, 9.4);
      g.fillStyle(0xa86c34, 1); g.fillCircle(23, 28, 7.4);
      g.fillStyle(0xc48a48, 1); g.fillRect(20, 21.5, 3, 13);
      g.lineStyle(1, 0x5a3418, 1); g.lineBetween(19.5, 22, 19.5, 34); g.lineBetween(26.5, 22, 26.5, 34);
      g.fillStyle(0x3a2410, 1); g.fillCircle(23, 28, 3);
      g.fillStyle(0xdfe3ea, 1); g.fillCircle(23, 28, 2);
      g.fillStyle(0xffffff, 1); g.fillCircle(22.4, 27.4, 0.8);
    });
    // v62 Peasant damage absorb: soft golden ring and shield pulse, mostly transparent
    make(scene, 'fx_guard', 48, 48, g => {
      g.fillStyle(0xffd34d, 0.12); g.fillCircle(24, 24, 22);
      g.lineStyle(4, 0xffd34d, 0.35); g.strokeCircle(24, 24, 21);
      g.lineStyle(1.5, 0xfff3b0, 0.85); g.strokeCircle(24, 24, 21);
      const shield = () => {
        g.beginPath(); g.moveTo(24, 9); g.lineTo(36, 14); g.lineTo(34, 29); g.lineTo(24, 39);
        g.lineTo(14, 29); g.lineTo(12, 14); g.closePath();
      };
      g.fillStyle(0xffe08a, 0.2); shield(); g.fillPath();
      g.lineStyle(4, 0xffd34d, 0.35); shield(); g.strokePath();
      g.lineStyle(1.5, 0xfff3b0, 0.9); shield(); g.strokePath();
    });

    // v40 Pebble Swarm (Gravel minion): one pebble, the swarm is 4 of them
    make(scene, 'enemy_pebbles', 14, 14, g => {
      g.fillStyle(0x000000, 0.2); g.fillEllipse(7, 12.5, 10, 2.4);
      g.fillStyle(0x4a4038, 1); g.fillCircle(7, 7, 6);
      g.fillStyle(0x8a7a6a, 1); g.fillCircle(7, 6.6, 5);
      g.fillStyle(0xb0a090, 1); g.fillCircle(5, 4.6, 1.8);
      g.fillStyle(0xffffff, 1); g.fillCircle(8.6, 6.4, 1.9);
      g.fillStyle(0x1a1410, 1); g.fillCircle(9, 6.6, 1);
      g.lineStyle(1, 0x4a4038, 1); g.lineBetween(6, 10, 9, 10);
    });
    // v40 Regolith dust puff, about 3 cells wide at scale 1
    make(scene, 'fx_dust', 144, 144, g => {
      g.fillStyle(0x9a8cb4, 0.22); g.fillCircle(72, 72, 70);
      g.fillStyle(0xb8a8d8, 0.3); g.fillCircle(72, 72, 52);
      [[50, 62, 24], [92, 60, 26], [62, 94, 24], [96, 92, 22], [72, 74, 28]].forEach(p => {
        g.fillStyle(0xcfc4e4, 0.35); g.fillCircle(p[0], p[1], p[2]);
      });
      g.fillStyle(0xe8e0f4, 0.5);
      [[40, 48], [102, 44], [112, 86], [34, 94], [72, 28], [74, 118]].forEach(p => g.fillCircle(p[0], p[1], 5));
    });

    // --- projectiles and effects -------------------------------------------
    const orb = (key, col, r) => make(scene, key, r * 2 + 4, r * 2 + 4, g => {
      g.fillStyle(col, 0.35); g.fillCircle(r + 2, r + 2, r + 2);
      g.fillStyle(col, 1); g.fillCircle(r + 2, r + 2, r);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(r, r, r / 3);
    });
    orb('proj_water', 0x3fa9f5, 5);
    orb('proj_air', 0xe8f8ff, 3);
    orb('proj_fire', 0xff7a2a, 5);
    orb('proj_aether', 0xc77dff, 5);
    orb('proj_arcane', 0xffd34d, 4);
    make(scene, 'proj_earth', 16, 16, g => {
      g.fillStyle(0x4a3220, 1); g.fillCircle(8, 8, 7);
      g.fillStyle(0x8a6239, 1); g.fillCircle(7, 7, 5);
    });
    make(scene, 'spark', 8, 8, g => { g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 4); });
    make(scene, 'shadow', 32, 10, g => { g.fillStyle(0x000000, 0.3); g.fillEllipse(16, 5, 32, 10); });

    // --- UI -----------------------------------------------------------------
    const button = (key, w, h, fill, line) => make(scene, key, w, h, g => {
      g.fillStyle(fill, 1); g.fillRoundedRect(1, 1, w - 2, h - 2, 10);
      g.lineStyle(2, line, 1); g.strokeRoundedRect(1, 1, w - 2, h - 2, 10);
    });
    button('btn', 92, 80, 0x1d2235, 0x3a4160);
    button('btnSel', 92, 80, 0x2b3354, 0xffd34d);
    button('btnSmall', 104, 30, 0x2b3354, 0x5a648f);
    button('btnWave', 210, 36, 0x7a3fd0, 0xd9b8ff);
  };

  // Generic minion texture 'enemy_<id>' (never overwrites the hand-drawn built-ins).
  // v73: the Portal Core with its chosen base element. baseKey is 'portalcore', 'portalcore_farm' or 'portalcore_stone';
  // returns '<baseKey>_<el>' (built once, with the element colour of that moment), else baseKey.
  EL.makePortalCoreTexture = function (scene, baseKey, el) {
    const st = baseKey === 'portalcore' ? PORTAL_STYLE : baseKey === 'portalcore_farm' ? FARM_STYLE : baseKey === 'portalcore_stone' ? STONE_STYLE : baseKey === 'portalcore_sulfurlake' ? SULFUR_STYLE : baseKey === 'portalcore_willowisp' ? WISP_STYLE : baseKey === 'portalcore_electricity' ? ELECTRIC_STYLE : baseKey === 'portalcore_helium' ? HELIUM_STYLE : baseKey === 'portalcore_mantlerock' ? MANTLE_STYLE : null;
    if (!st || !portalKeepDraw || !Object.prototype.hasOwnProperty.call(ELEMENT_MOTIFS, el)) return baseKey;
    const key = baseKey + '_' + el;
    make(scene, key, 192, 192, g => portalKeepDraw(g, st, el));
    return key;
  };

  EL.makeMinionTexture = function (scene, id, color, size, flying) {
    if (EL.hasDrawnMinion(id)) return;
    const col = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : (color | 0);
    const mix = (c, t, a) => {
      const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
      const tr = (t >> 16) & 255, tg = (t >> 8) & 255, tb = t & 255;
      return (Math.round(r + (tr - r) * a) << 16) | (Math.round(gg + (tg - gg) * a) << 8) | Math.round(b + (tb - b) * a);
    };
    const dark = mix(col, 0x000000, 0.45), light = mix(col, 0xffffff, 0.5);
    const s = Math.max(8, Math.min(30, +size || 14));
    const R = s * 1.0;                       // body radius
    const W = Math.ceil(R * (flying ? 3.6 : 2.6)) + 6, H = Math.ceil(R * 2.8) + 6;
    const cx = W / 2, cy = flying ? H / 2 : H / 2 - 1;
    const key = 'enemy_' + id;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    if (flying) {
      g.fillStyle(col, 0.22); g.fillCircle(cx, cy, R * 1.25);          // hover glow
      g.fillStyle(dark, 1);                                              // wings
      g.fillTriangle(cx - R * 0.5, cy - R * 0.2, cx - R * 1.7, cy - R * 0.9, cx - R * 1.2, cy + R * 0.6);
      g.fillTriangle(cx + R * 0.5, cy - R * 0.2, cx + R * 1.7, cy - R * 0.9, cx + R * 1.2, cy + R * 0.6);
      g.fillStyle(col, 0.8);
      g.fillTriangle(cx - R * 0.5, cy - R * 0.2, cx - R * 1.45, cy - R * 0.7, cx - R * 1.1, cy + R * 0.3);
      g.fillTriangle(cx + R * 0.5, cy - R * 0.2, cx + R * 1.45, cy - R * 0.7, cx + R * 1.1, cy + R * 0.3);
      g.fillStyle(dark, 1); g.fillCircle(cx, cy, R * 0.85);
      g.fillStyle(col, 1); g.fillCircle(cx, cy - R * 0.05, R * 0.75);
      g.fillStyle(light, 0.6); g.fillEllipse(cx - R * 0.25, cy - R * 0.4, R * 0.5, R * 0.25);
      g.fillStyle(dark, 1); g.fillTriangle(cx - R * 0.3, cy + R * 0.7, cx + R * 0.3, cy + R * 0.7, cx, cy + R * 1.2); // tail
    } else {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(cx, cy + R * 1.05, R * 1.9, R * 0.5);
      g.fillStyle(dark, 1);
      g.fillRoundedRect(cx - R * 0.8, cy + R * 0.6, R * 0.5, R * 0.6, 2);   // feet
      g.fillRoundedRect(cx + R * 0.3, cy + R * 0.6, R * 0.5, R * 0.6, 2);
      g.fillEllipse(cx, cy + R * 0.1, R * 2.1, R * 1.6);
      g.fillStyle(col, 1); g.fillEllipse(cx, cy - R * 0.05, R * 1.85, R * 1.45);
      g.fillStyle(dark, 1);                                                   // horns/spikes
      g.fillTriangle(cx - R * 0.7, cy - R * 0.5, cx - R * 0.3, cy - R * 0.7, cx - R * 0.65, cy - R * 1.1);
      g.fillTriangle(cx + R * 0.7, cy - R * 0.5, cx + R * 0.3, cy - R * 0.7, cx + R * 0.65, cy - R * 1.1);
      g.fillStyle(light, 0.5); g.fillEllipse(cx - R * 0.45, cy - R * 0.5, R * 0.6, R * 0.3);
    }
    // hostile eyes
    const ey = flying ? cy - R * 0.1 : cy - R * 0.1, ex = R * 0.32, er = Math.max(1.6, R * 0.2);
    g.fillStyle(0xffffff, 1); g.fillCircle(cx - ex, ey, er * 1.3); g.fillCircle(cx + ex, ey, er * 1.3);
    g.fillStyle(0x1a0a0a, 1); g.fillCircle(cx - ex + 0.6, ey + 0.6, er * 0.75); g.fillCircle(cx + ex + 0.6, ey + 0.6, er * 0.75);
    g.lineStyle(Math.max(1.5, R * 0.12), 0x1a0a0a, 1);                        // angry brows
    g.lineBetween(cx - ex - er * 1.6, ey - er * 2.1, cx - ex + er * 1.4, ey - er * 1.3);
    g.lineBetween(cx + ex + er * 1.6, ey - er * 2.1, cx + ex - er * 1.4, ey - er * 1.3);
    g.generateTexture(key, W, H);
    g.destroy();
  };

  // v17: Core texture showing its element/compound type. Returns the key
  // 'core_<element>_<level>' (built once; 'core' itself for no element).
  // Level >= 3 adds a halo, rune ring, crown spires and pennants in the type colour.
  // Level 5 adds to level 4 a violet-white outer ring, five element gems and side crystals.
  EL.makeCoreTexture = function (scene, element, level) {
    if (!element || !coreDraw) return 'core';
    const lv = level >= 5 ? 5 : level >= 4 ? 4 : level >= 3 ? 3 : level >= 2 ? 2 : 1;
    const key = 'core_' + element + '_' + lv;
    if (scene.textures.exists(key)) return key;
    let col = (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[element]) || 0xffffff;
    if (typeof col === 'string') col = parseInt(col.replace('#', ''), 16) || 0xffffff;
    const mx = (c, t, a) => {
      const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255, tr = (t >> 16) & 255, tg = (t >> 8) & 255, tb = t & 255;
      return (Math.round(r + (tr - r) * a) << 16) | (Math.round(gg + (tg - gg) * a) << 8) | Math.round(b + (tb - b) * a);
    };
    const dark = mx(col, 0x000000, 0.4), light = mx(col, 0xffffff, 0.6);
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    if (lv >= 3) { g.fillStyle(col, 0.12); g.fillCircle(96, 96, 96); g.fillStyle(col, 0.12); g.fillCircle(96, 96, 84); }
    if (lv >= 4) { g.fillStyle(col, 0.12); g.fillCircle(96, 96, 92); g.fillStyle(0xffffff, 0.06); g.fillCircle(96, 84, 70); }
    if (lv === 5) { g.fillStyle(0x9b5de5, 0.22); g.fillCircle(96, 96, 96); }
    coreDraw(g);
    // v95: Helium: the grey stonework washed lilac-pink and white, so the whole keep reads light
    if (element === 'helium') { g.fillStyle(0xf6d8ff, 0.5); g.fillRoundedRect(14, 20, 164, 154, 14); }
    // v99: Flame: a fan of wind-blown fire behind the crystal
    if (element === 'flame') flameCoreBack(g);
    if (element === 'blaze') blazeCoreBack(g);
    // v105: Mantle Rock: the grey keep turned to cracked basalt
    if (element === 'mantlerock') mantleCoreBack(g);
    // crystal recoloured to the type
    g.fillStyle(col, 0.35); g.fillCircle(96, 84, 46);
    g.fillStyle(light, 1);  g.fillTriangle(72, 84, 120, 84, 96, 36); g.fillTriangle(72, 84, 120, 84, 96, 126);
    g.fillStyle(col, 1);    g.fillTriangle(96, 84, 120, 84, 96, 36); g.fillTriangle(96, 84, 120, 84, 96, 126);
    g.fillStyle(dark, 0.6); g.fillTriangle(96, 84, 120, 84, 96, 126);
    g.fillStyle(0xffffff, 0.8); g.fillTriangle(86, 70, 92, 50, 94, 70);
    if (element === 'stone') {
      // v77: grey on a grey keep: a dark socket, a hard outline and strongly shaded facets
      g.fillStyle(0x23221f, 0.92); g.fillCircle(96, 84, 45);
      polyFill(g, [[96, 41], [125, 84], [96, 127], [67, 84]], 0x0e0e0c);
      polyFill(g, [[96, 46], [96, 84], [71, 84]], 0xf4f2ea);
      polyFill(g, [[96, 46], [121, 84], [96, 84]], 0xbab8ae);
      polyFill(g, [[71, 84], [96, 84], [96, 122]], 0x98968c);
      polyFill(g, [[96, 84], [121, 84], [96, 122]], 0x66645c);
      polyLine(g, [[96, 46], [121, 84], [96, 122], [71, 84]], 0xffffff, 1.5, 0.9);
      g.lineStyle(3, 0xffb347, 1); g.lineBetween(96, 68, 96, 100); g.lineBetween(86, 78, 106, 78); g.lineBetween(89, 93, 96, 86); // rune
      g.lineStyle(2, 0xffb347, 0.9); g.strokeCircle(96, 84, 45);
    }
    // type-coloured banner above the gate
    g.fillStyle(dark, 1); g.fillRoundedRect(86, 134, 20, 6, 3);
    g.fillStyle(col, 1);  g.fillRoundedRect(88, 135, 16, 4, 2);
    if (lv >= 2) {
      g.lineStyle(3, col, 0.9); g.strokeRoundedRect(18, 32, 156, 122, 14);
    }
    if (lv >= 3) {
      g.lineStyle(2, light, 0.8); g.strokeCircle(96, 84, 62);
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5;
        g.fillStyle(light, 0.95); g.fillCircle(96 + Math.cos(a) * 62, 84 + Math.sin(a) * 62, 2.4);
      }
      [[26, 14], [166, 14], [96, 4]].forEach(p => {                            // crown spires and pennants
        g.fillStyle(0x3a3e4b, 1); g.fillRect(p[0] - 2, p[1], 4, 22);
        g.fillStyle(col, 1);      g.fillTriangle(p[0] + 2, p[1], p[0] + 16, p[1] + 5, p[0] + 2, p[1] + 11);
        g.fillStyle(light, 1);    g.fillCircle(p[0], p[1] - 1, 3);
      });
    }
    if (lv >= 4) {
      // grander: gold frame, outer rune ring, tall crystal crown and extra spires
      g.lineStyle(3, 0xffd966, 0.95); g.strokeRoundedRect(12, 26, 168, 134, 16);
      g.lineStyle(2, col, 0.9); g.strokeCircle(96, 84, 78);
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8 + Math.PI / 16, rr = 78;
        const x = 96 + Math.cos(a) * rr, y = 84 + Math.sin(a) * rr;
        g.fillStyle(k % 2 ? light : 0xffd966, 1); g.fillTriangle(x, y - 5, x + 3.5, y, x - 3.5, y); g.fillTriangle(x, y + 5, x + 3.5, y, x - 3.5, y);
      }
      [[56, 8], [136, 8], [8, 30], [184, 30]].forEach(p => {
        g.fillStyle(0x3a3e4b, 1); g.fillRect(p[0] - 2, p[1], 4, 24);
        g.fillStyle(col, 1);      g.fillTriangle(p[0] + 2, p[1], p[0] + 15, p[1] + 5, p[0] + 2, p[1] + 11);
        g.fillStyle(0xffd966, 1); g.fillCircle(p[0], p[1] - 1, 3.2);
      });
      // floating crown crystal above the main one
      g.fillStyle(col, 0.35); g.fillCircle(96, 16, 14);
      g.fillStyle(light, 1);  g.fillTriangle(88, 18, 104, 18, 96, 0); g.fillTriangle(88, 18, 104, 18, 96, 32);
      g.fillStyle(col, 1);    g.fillTriangle(96, 18, 104, 18, 96, 0); g.fillTriangle(96, 18, 104, 18, 96, 32);
      g.fillStyle(0xffd966, 1); g.fillRect(80, 40, 32, 3);
      [82, 96, 110].forEach(x => g.fillTriangle(x - 4, 40, x + 4, 40, x, 32));
      g.fillStyle(0xffffff, 0.9); g.fillCircle(94, 12, 2);
    }
    if (element === 'flame') flameCoreFront(g);
    if (element === 'blaze') blazeCoreFront(g);
    if (element === 'mantlerock') mantleCoreFront(g);
    if (element === 'sulfurlake') {
      // v83: steam vents on the upper turrets and at the foot, sulphur crust heaped round the walls
      fumarole(g, 30, 45, 15, 27); fumarole(g, 162, 45, 15, 27);
      fumarole(g, 57, 178, 12, 22); fumarole(g, 135, 178, 12, 22);
      [[20, 120, 8], [172, 120, 8], [24, 70, 6], [168, 70, 6], [42, 172, 9], [150, 172, 9], [73, 178, 6], [119, 178, 6]].forEach(p => crust(g, p[0], p[1], p[2]));
    }
    if (element === 'willowisp') {
      // v87: wisp lanterns on the upper turrets and at the foot, will-o'-the-wisps drifting round the keep
      g.lineStyle(3, 0xb9a8ff, 0.8); g.strokeCircle(96, 84, 52);
      wispPost(g, 30, 46, 13, 36); wispPost(g, 162, 46, 13, 36);
      wispPost(g, 57, 179, 10, 28); wispPost(g, 135, 179, 10, 28);
      wispSwarm(g, [[22, 116, 6], [170, 116, 6], [26, 72, 4], [166, 72, 4], [42, 172, 5], [150, 172, 5], [78, 178, 3], [114, 178, 3],
        [62, 22, 4], [130, 22, 4]]);
    }
    if (element === 'electricity') {
      // v90: Tesla coils on the upper turrets and at the foot, arcs running round a charged ring
      g.lineStyle(3, 0xffe23a, 0.85); g.strokeCircle(96, 84, 52);
      const at = a => [96 + Math.cos(a) * 55, 84 + Math.sin(a) * 55];
      for (let k = 0; k < 6; k++) {
        const p = at(k * Math.PI / 3 - 0.4), q = at(k * Math.PI / 3 + 0.3);
        zap(g, p[0], p[1], q[0], q[1], 5, 4.5, 1.7);
        spark(g, q[0], q[1], 5);
      }
      teslaPost(g, 30, 46, 13, 38); teslaPost(g, 162, 46, 13, 38);
      teslaPost(g, 57, 180, 10, 30); teslaPost(g, 135, 180, 10, 30);
      zap(g, 26, 34, 20, 118, 9, 5, 1.6); zap(g, 166, 34, 172, 118, 9, 5, 1.6);
      zap(g, 58, 156, 24, 168, 5, 4, 1.4); zap(g, 134, 156, 168, 168, 5, 4, 1.4);
      [[20, 122, 7], [172, 122, 7], [42, 174, 6], [150, 174, 6], [77, 178, 5], [115, 178, 5], [62, 22, 6], [130, 22, 6]]
        .forEach((p, i) => spark(g, p[0], p[1], p[2], i % 2 ? 0x7df9ff : 0xfff36a));
    }
    if (element === 'helium') {
      // v95: a gold ring round the crystal (its balloons are drawn last, over the level 5 trim)
      g.lineStyle(6, 0xb87a24, 0.9); g.strokeCircle(96, 84, 52);
      g.lineStyle(3, 0xffd978, 1); g.strokeCircle(96, 84, 52);
      [0, 1, 2, 3, 4, 5].forEach(k => {
        const a = k * Math.PI / 3;
        g.fillStyle(0xffffff, 1); g.fillCircle(96 + Math.cos(a) * 52, 84 + Math.sin(a) * 52, 4);
        g.fillStyle(0xf29ae0, 1); g.fillCircle(96 + Math.cos(a) * 52, 84 + Math.sin(a) * 52, 2.4);
      });
      polyLine(g, [[96, 36], [120, 84], [96, 126], [72, 84]], 0xb0619f, 2.5);
    }
    if (lv === 5) {
      // violet-white outer ring
      g.lineStyle(7, 0x7d4fc4, 0.95); g.strokeCircle(96, 96, 90);
      g.lineStyle(2.5, 0xf0e4ff, 1); g.strokeCircle(96, 96, 90);
      // large side crystals
      [14, 178].forEach(x => {
        g.fillStyle(0xc99bff, 0.35); g.fillCircle(x, 92, 14);
        g.fillStyle(0x3a3e4b, 1); g.fillRoundedRect(x - 11, 114, 22, 9, 3);
        g.fillStyle(light, 1);  g.fillTriangle(x - 12, 92, x + 12, 92, x, 50); g.fillTriangle(x - 12, 92, x + 12, 92, x, 118);
        g.fillStyle(col, 1);    g.fillTriangle(x, 92, x + 12, 92, x, 50); g.fillTriangle(x, 92, x + 12, 92, x, 118);
        g.fillStyle(dark, 0.6); g.fillTriangle(x, 92, x + 12, 92, x, 118);
        g.lineStyle(2, 0xf0e4ff, 1);
        g.lineBetween(x, 50, x - 12, 92); g.lineBetween(x - 12, 92, x, 118);
        g.lineBetween(x, 118, x + 12, 92); g.lineBetween(x + 12, 92, x, 50);
        g.fillStyle(0xffffff, 0.9); g.fillCircle(x - 4, 80, 2.2);
      });
      // five element gems set on the ring
      [['water', 90], ['air', 145], ['earth', 235], ['fire', 305], ['aether', 35]].forEach(e => {
        const a = e[1] * Math.PI / 180;
        const x = 96 + Math.cos(a) * 85, y = 96 + Math.sin(a) * 85;
        let gc = (EL.ELEMENT_COLORS && EL.ELEMENT_COLORS[e[0]]) || 0xffffff;
        if (typeof gc === 'string') gc = parseInt(gc.replace('#', ''), 16) || 0xffffff;
        g.fillStyle(0xf0e4ff, 1); g.fillCircle(x, y, 11);
        g.fillStyle(0x2d1f45, 1); g.fillCircle(x, y, 9);
        g.fillStyle(gc, 1); g.fillCircle(x, y, 7);
        g.fillStyle(0xffffff, 0.9); g.fillCircle(x - 2.2, y - 2.2, 2);
      });
    }
    if (element === 'helium') {
      // v95: balloons tied to the four corners, clear of the side crystals and the ring's gems
      balloon(g, 22, 25, 17, BALLOON_COLS[0], 30, 66); balloon(g, 170, 25, 17, BALLOON_COLS[0], 162, 66);
      balloon(g, 44, 52, 12, BALLOON_COLS[2], 30, 66); balloon(g, 148, 52, 12, BALLOON_COLS[2], 162, 66);
      balloonBunch(g, 56, 185, 15); balloonBunch(g, 136, 185, 15);
      [[68, 10, 6, 1], [124, 10, 6, 1], [14, 128, 7, 2], [178, 128, 7, 2]].forEach(b => drifter(g, b));
    }
    g.generateTexture(key, 192, 192);
    g.destroy();
    return key;
  };

  // Creates or replaces tower_<id>, proj_<id> and el_<id> for any element (base or
  // compound / Dev Mode recolour). color: 0xRRGGBB number or '#rrggbb' string.
  EL.makeElementTextures = function (scene, id, color, tileKind) {
    const col = typeof color === 'string'
      ? parseInt(color.replace('#', ''), 16) : (color | 0);
    const mix = (c, t, a) => {
      const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
      const tr = (t >> 16) & 255, tg = (t >> 8) & 255, tb = t & 255;
      return (Math.round(r + (tr - r) * a) << 16) | (Math.round(gg + (tg - gg) * a) << 8) | Math.round(b + (tb - b) * a);
    };
    const dark = mix(col, 0x000000, 0.45), light = mix(col, 0xffffff, 0.55);
    const redo = (key, w, h, draw) => {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };

    if (id === 'clay' || id === 'electricity') {
      const isClay = id === 'clay';
      redo('tower_' + id, T, T, g => {
        plinth(g, col);
        g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
        g.fillStyle(0x8a90a3, 1); g.fillRect(16, 12, 6, 16);
        if (isClay) {
          g.fillStyle(0x7a3f26, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
          g.fillStyle(0xc4693f, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
          g.fillStyle(0xc4693f, 1); g.fillRect(10, 13, 28, 2);
          g.fillStyle(0x5a2c1a, 1); g.fillCircle(24, 4, 4);                 // clay pot finial
          g.fillStyle(0xd98a5c, 1); g.fillCircle(24, 4, 3);
          g.fillStyle(0x7a3f26, 1); g.fillRect(21, 0, 6, 2);
          // brick sling-stone orb with crack
          g.fillStyle(0x3a1d12, 1); g.fillCircle(24, 21, 6.5);
          g.fillStyle(0xb85c36, 1); g.fillCircle(24, 21, 5);
          g.fillStyle(0xe6a074, 1); g.fillCircle(22, 19, 2.4);
          g.lineStyle(1.2, 0x5a2c1a, 1); g.beginPath(); g.moveTo(25, 17); g.lineTo(23.5, 21); g.lineTo(26, 24); g.strokePath();
        } else {
          g.fillStyle(0x1c2e5a, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
          g.fillStyle(0x3a78e0, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
          g.fillStyle(0x3a78e0, 1); g.fillRect(10, 13, 28, 2);
          // lightning rod with glowing tip
          g.fillStyle(0xfff6a0, 0.35); g.fillCircle(24, 3, 5.5);
          g.fillStyle(0xffffff, 1); g.fillCircle(24, 3, 3);
          g.fillStyle(0xffe94a, 1); g.fillCircle(24, 3, 2);
          // coil orb with bolt
          g.fillStyle(0x10183a, 1); g.fillCircle(24, 21, 6.5);
          g.fillStyle(0x2a5ad0, 1); g.fillCircle(24, 21, 5);
          g.fillStyle(0xffe94a, 1); g.fillTriangle(26.5, 16.5, 21, 22, 24.5, 22); g.fillTriangle(23, 20.5, 27, 20.5, 22.5, 26.5);
          g.lineStyle(1, 0xfff6a0, 0.9); g.lineBetween(14, 12, 14, 28); g.lineBetween(34, 12, 34, 28);
        }
      });
      redo('proj_' + id, 14, 14, g => {
        if (isClay) {
          g.fillStyle(0x7a3f26, 0.4); g.fillCircle(7, 7, 7);
          g.fillStyle(0x5a2c1a, 1); g.fillTriangle(1, 8, 9, 1, 13, 9); g.fillTriangle(13, 9, 6, 13, 1, 8);
          g.fillStyle(0xc4693f, 1); g.fillTriangle(2.5, 8, 9, 3, 11.5, 9); g.fillTriangle(11.5, 9, 6, 11.5, 2.5, 8);
          g.fillStyle(0xe6a074, 1); g.fillCircle(6, 6, 1.8);
        } else {
          g.fillStyle(0xffe94a, 0.3); g.fillCircle(7, 7, 7);
          g.fillStyle(0x6aa8ff, 1); g.fillTriangle(9.5, 0.5, 2.5, 8, 7, 8); g.fillTriangle(5.5, 6, 11.5, 6, 4.5, 13.5);
          g.fillStyle(0xffffff, 1); g.fillTriangle(9, 2, 4.5, 7.5, 7.5, 7.5); g.fillTriangle(6, 6.5, 10, 6.5, 5, 12);
        }
      });
      redo('el_' + id, 40, 40, g => {
        g.fillStyle(col, 0.25); g.fillCircle(20, 20, 20);
        g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 17);
        g.fillStyle(col, 1); g.fillCircle(20, 20, 15);
        g.fillStyle(0x000000, 0.22); g.fillCircle(20, 22, 12);
        g.fillStyle(col, 0.55); g.fillCircle(20, 20, 12);
        g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(20, 20, 16);
        if (isClay) {
          g.fillStyle(0x5a2c1a, 1); g.fillRoundedRect(11, 14, 18, 14, 5);
          g.fillStyle(0xe6a074, 1); g.fillRoundedRect(12, 14, 16, 11, 5);
          g.fillStyle(0x5a2c1a, 1); g.fillTriangle(24, 8, 30, 14, 25, 15);
          g.fillStyle(0xffffff, 0.7); g.fillCircle(16, 18, 2);
        } else {
          g.fillStyle(0x1d2235, 1); g.fillTriangle(24, 6, 12, 22, 20, 22); g.fillTriangle(17, 19, 29, 19, 15, 35);
          g.fillStyle(0xfff36a, 1); g.fillTriangle(23, 8, 14, 21, 20, 21); g.fillTriangle(18, 20, 27, 20, 16, 33);
        }
      });
      if (isClay) redo('tile_clay', T, T, drawClay);
      else redo('tile_electricity', T, T, drawLiveWireTile);
      return;
    }

    if (id === 'gravel' || id === 'glass') {
      const isGravel = id === 'gravel';
      redo('tower_' + id, T, T, g => {
        plinth(g, col);
        if (isGravel) {
          g.fillStyle(0x4a4d55, 1); g.fillRoundedRect(11, 11, 26, 18, 4);       // heavy stacked stone body
          g.fillStyle(0x7d818c, 1); g.fillRoundedRect(12, 12, 11, 8, 3); g.fillRoundedRect(24, 13, 11, 8, 3); g.fillRoundedRect(15, 21, 16, 7, 3);
          g.fillStyle(0xa9adb8, 1); g.fillRect(14, 13, 5, 2); g.fillRect(26, 14, 5, 2);
          g.fillStyle(0x3a3c43, 1); g.fillTriangle(8, 14, 40, 14, 24, 1);       // squat slate roof
          g.fillStyle(0x6a6e78, 1); g.fillTriangle(8, 14, 24, 14, 24, 1);
          g.fillStyle(0x8e929e, 1); g.fillCircle(19, 5, 2.6); g.fillCircle(27, 6, 2.2); g.fillCircle(23, 2.5, 2.2);   // pebble cairn finial
          g.fillStyle(0xc4c8d2, 1); g.fillCircle(18.3, 4.3, 1);
          g.fillStyle(0x23252b, 1); g.fillCircle(24, 22, 5.5);                    // pebble sling cup
          g.fillStyle(0x9a9ea9, 1); g.fillCircle(22, 21, 2.2); g.fillCircle(26, 22, 2.2); g.fillCircle(24, 24, 1.8);
        } else {
          g.fillStyle(0x6a9fb0, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
          g.fillStyle(0xbdeefa, 0.9); g.fillRect(16, 12, 6, 16);
          g.fillStyle(0x2e6f86, 1); g.fillTriangle(12, 14, 36, 14, 24, 0);       // crystal spire
          g.fillStyle(0xa8ecfa, 1); g.fillTriangle(12, 14, 24, 14, 24, 0);
          g.fillStyle(0xffffff, 0.85); g.fillTriangle(17, 12, 22, 12, 23, 4);
          g.fillStyle(0xd6fbff, 1); g.fillTriangle(8, 15, 14, 15, 9, 7); g.fillTriangle(34, 15, 40, 15, 39, 7);
          g.fillStyle(0x1f4f63, 1); g.fillCircle(24, 21, 6.5);                    // glass lens
          g.fillStyle(0x9ae6f6, 1); g.fillCircle(24, 21, 5);
          g.fillStyle(0xffffff, 1); g.fillTriangle(21, 18, 25, 17, 22, 22);
          g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(10, 4, 12, 7); g.lineBetween(37, 3, 36, 6);
        }
      });
      redo('proj_' + id, 14, 14, g => {
        if (isGravel) {
          g.fillStyle(0x5a5d66, 0.35); g.fillCircle(7, 7, 7);
          g.fillStyle(0x2e3036, 1); g.fillCircle(4.5, 8.5, 3.6); g.fillCircle(9.5, 8, 3.4); g.fillCircle(7, 4, 3.4);
          g.fillStyle(0x8d919c, 1); g.fillCircle(4.5, 8.5, 2.6); g.fillCircle(9.5, 8, 2.4); g.fillCircle(7, 4, 2.4);
          g.fillStyle(0xd0d4de, 1); g.fillCircle(3.7, 7.8, 0.9); g.fillCircle(6.4, 3.3, 0.9);
        } else {
          g.fillStyle(0xbdeefa, 0.3); g.fillCircle(7, 7, 7);
          g.fillStyle(0x2e6f86, 1); g.fillTriangle(7, 0.5, 11.5, 9, 3, 11); g.fillTriangle(3, 11, 11.5, 9, 9, 13.5);
          g.fillStyle(0xa8ecfa, 1); g.fillTriangle(7, 2.5, 9.8, 8.6, 4.5, 9.8);
          g.fillStyle(0xffffff, 1); g.fillCircle(6.5, 5.5, 1.3);
        }
      });
      redo('el_' + id, 40, 40, g => {
        g.fillStyle(col, 0.25); g.fillCircle(20, 20, 20);
        g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 17);
        g.fillStyle(col, 1); g.fillCircle(20, 20, 15);
        g.fillStyle(0x000000, 0.22); g.fillCircle(20, 22, 12);
        g.fillStyle(col, 0.55); g.fillCircle(20, 20, 12);
        g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(20, 20, 16);
        if (isGravel) {
          g.fillStyle(0x2e3036, 1); g.fillCircle(14, 24, 5.5); g.fillCircle(25, 24, 5.5); g.fillCircle(20, 16, 5.5);
          g.fillStyle(0xaeb2bd, 1); g.fillCircle(14, 24, 4.2); g.fillCircle(25, 24, 4.2); g.fillCircle(20, 16, 4.2);
          g.fillStyle(0xffffff, 0.8); g.fillCircle(12.5, 22.5, 1.3); g.fillCircle(18.5, 14.5, 1.3);
        } else {
          g.fillStyle(0x1d2235, 1); g.fillTriangle(20, 6, 31, 22, 9, 22); g.fillTriangle(9, 22, 31, 22, 20, 35);
          g.fillStyle(0xd6fbff, 1); g.fillTriangle(20, 8, 29, 21, 11, 21); g.fillTriangle(11, 23, 29, 23, 20, 33);
          g.fillStyle(0x6ac4dc, 1); g.fillTriangle(20, 8, 29, 21, 20, 21); g.fillTriangle(20, 23, 29, 23, 20, 33);
        }
      });
      if (isGravel) {
        redo('tile_gravel', T, T, drawGgravel);
      } else {
        redo('tile_glass', T, T, drawGglass);
      }
      return;
    }

    if (id === 'sand') {
      redo('tower_sand', T, T, g => {
        plinth(g, col);
        g.fillStyle(0xb09060, 1); g.fillRoundedRect(14, 14, 20, 14, 2);        // sandstone walls
        g.fillStyle(0xd8bc82, 1); g.fillRect(14, 14, 20, 3); g.fillRect(14, 22, 20, 2);
        g.fillStyle(0x8a6c42, 1); g.fillRect(23, 17, 1.5, 5); g.fillRect(18, 24, 1.5, 4); g.fillRect(29, 24, 1.5, 4);
        g.fillStyle(0xd8bc82, 1); g.fillRect(13, 11, 4, 5); g.fillRect(31, 11, 4, 5); // battlements
        g.fillStyle(0x8a6c42, 1); g.fillRect(13, 15, 4, 1); g.fillRect(31, 15, 4, 1);
        g.fillStyle(0x3a2812, 1); g.fillRoundedRect(21, 22, 6, 6, 2);          // door
        g.fillStyle(col, 0.35); g.fillCircle(24, 8, 9);                        // vortex glow
        g.fillStyle(0xe8d29a, 1); g.fillCircle(24, 8, 6);                      // sand orb
        g.fillStyle(0xc4a468, 1); g.fillCircle(25, 9, 4);
        g.lineStyle(1.5, 0xfff0c0, 1);
        g.beginPath(); g.arc(24, 8, 3, 0.5, 4.2); g.strokePath();              // swirl
        g.beginPath(); g.arc(24, 8, 7.5, 3.6, 6.9); g.strokePath();
      });
    }

    if (id === 'mirage') redo('tower_mirage', T, T, g => drawMirageTower(g, col));
    if (id === 'vertigo') redo('tower_vertigo', T, T, g => drawVertigoTower(g, col));
    if (id === 'cactus') redo('tower_cactus', T, T, g => {
      plinth(g, col);
      g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 20, 20, 8, 3);
      g.fillStyle(0x1f6a3a, 1); g.fillRoundedRect(17, 3, 14, 26, 7);           // main cactus crown
      g.fillStyle(0x3a9a4c, 1); g.fillRoundedRect(18, 4, 12, 24, 6);
      g.fillStyle(0x6cc86a, 1); g.fillRect(20, 8, 2, 16);
      g.fillStyle(0x1f6a3a, 1); g.fillRoundedRect(7, 11, 7, 14, 3.5); g.fillRoundedRect(34, 13, 7, 12, 3.5);   // arms
      g.fillStyle(0x3a9a4c, 1); g.fillRoundedRect(8, 12, 5, 12, 2.5); g.fillRoundedRect(35, 14, 5, 10, 2.5);
      g.fillStyle(0x3a9a4c, 1); g.fillRect(13, 22, 6, 4); g.fillRect(29, 22, 6, 4);
      g.fillStyle(0xfff6d0, 1);                                                // spines
      [[24, 10], [20, 16], [28, 15], [24, 22], [10, 14], [38, 16], [10, 20], [38, 21], [21, 26], [27, 26]]
        .forEach(p => { g.fillTriangle(p[0] - 1, p[1], p[0] + 1, p[1], p[0], p[1] - 3.4); });
      g.fillStyle(0xff6aa0, 1); g.fillCircle(24, 3, 3);                        // pink flower
      g.fillStyle(0xffa6c6, 1); g.fillCircle(22.5, 2, 1.2);
      g.fillStyle(0xffe35a, 1); g.fillCircle(24, 3, 1.2);
    });
    if (id === 'moss') redo('tower_moss', T, T, g => drawMossTower(g, col));
    if (id === 'gas') redo('tower_gas', T, T, g => drawGasTower(g, col));
    if (id === 'swelter') redo('tower_swelter', T, T, g => drawSwelterTower(g, col));
    if (id === 'blaze') redo('tower_blaze', T, T, g => drawBlazeTower(g, col));
    if (id === 'radiation') redo('tower_radiation', T, T, g => drawRadiationTower(g, col));
    if (id === 'firestorm') redo('tower_firestorm', T, T, g => drawFirestormTower(g, col));
    if (id === 'hellfire') redo('tower_hellfire', T, T, g => drawHellfireTower(g, col));
    if (id === 'shimmerpool') redo('tower_shimmerpool', T, T, g => drawShimmerpoolTower(g, col));
    if (id === 'fireball') redo('tower_fireball', T, T, g => drawFireballTower(g, col));
    if (id === 'willowisp') redo('tower_willowisp', T, T, g => drawWillowispTower(g, col));
    if (id === 'ghostfield') redo('tower_ghostfield', T, T, g => drawGhostFieldTower(g, col));
    if (id === 'phantomfire') redo('tower_phantomfire', T, T, g => drawPhantomFireTower(g, col));
    if (id === 'thunder') redo('tower_thunder', T, T, g => drawThunderTower(g, col));
    if (id === 'lightning') redo('tower_lightning', T, T, g => drawLightningTower(g, col));
    if (id === 'liquidhelium') redo('tower_liquidhelium', T, T, g => drawLiquidHeliumTower(g, col));
    if (id === 'solarflare') redo('tower_solarflare', T, T, g => drawSolarFlareTower(g, col));
    if (id === 'hypnosis') redo('tower_hypnosis', T, T, g => drawHypnosisTower(g, col));
    if (id === 'carnivorous') redo('tower_carnivorous', T, T, g => drawCarnivorousTower(g, col));
    if (id === 'limestone') redo('tower_limestone', T, T, g => drawLimestoneTower(g, col));
    if (id === 'lava') redo('tower_lava', T, T, g => drawLavaTower(g, col));
    if (id === 'symbiont') redo('tower_symbiont', T, T, g => drawSymbiontTower(g, col));
    if (id === 'coal') redo('tower_coal', T, T, g => {
      plinth(g, col);
      g.fillStyle(0x2a2220, 1); g.fillRoundedRect(13, 13, 22, 16, 3);          // charred body
      g.fillStyle(0x3d2f2a, 1); g.fillRect(15, 13, 6, 16);
      g.fillStyle(0xff7a1a, 1); g.fillRect(17, 25, 14, 2);                     // glowing seam
      g.fillStyle(0xff7a1a, 0.35); g.fillCircle(24, 8, 11);                    // ember glow
      g.fillStyle(0x15110f, 1); g.fillTriangle(10, 16, 38, 16, 24, 0);         // coal crown
      g.fillStyle(0x2f2724, 1); g.fillCircle(17, 8, 5); g.fillCircle(31, 9, 5); g.fillCircle(24, 5, 6);
      g.fillStyle(0x15110f, 1); g.fillCircle(24, 10, 5);
      g.fillStyle(0xff5a10, 1); g.fillCircle(21, 6, 1.6); g.fillCircle(28, 9, 1.8); g.fillCircle(17, 10, 1.3); g.fillCircle(25, 12, 1.4);
      g.fillStyle(0xffc04a, 1); g.fillCircle(21, 6, 0.8); g.fillCircle(28, 9, 0.9);
      g.fillStyle(0xffa030, 1); g.fillRect(8, 3, 1.5, 1.5); g.fillRect(39, 6, 1.5, 1.5); g.fillRect(13, 0, 1.5, 1.5);   // embers
      g.fillStyle(0x15110f, 1); g.fillCircle(24, 21, 5);
      g.fillStyle(0xff7a1a, 1); g.fillCircle(24, 21, 3); g.fillStyle(0xffd070, 1); g.fillCircle(23.5, 20.5, 1.3);
    });
    if (id === 'stone') redo('tower_stone', T, T, g => {
      plinth(g, col);
      g.fillStyle(0x3c3f48, 1); g.fillRoundedRect(9, 11, 30, 19, 2);           // massive carved blocks
      g.fillStyle(0x8c909c, 1); g.fillRect(10, 12, 28, 8); g.fillStyle(0x777b87, 1); g.fillRect(10, 21, 28, 8);
      g.fillStyle(0x3c3f48, 1); g.fillRect(10, 20, 28, 1.5); g.fillRect(22, 12, 1.5, 8); g.fillRect(16, 21, 1.5, 8); g.fillRect(30, 21, 1.5, 8);
      g.fillStyle(0xb4b8c4, 1); g.fillRect(11, 12, 10, 1.5); g.fillRect(24, 12, 13, 1.5);
      g.fillStyle(0x3c3f48, 1); g.fillRect(8, 5, 32, 7);                       // heavy capstone
      g.fillStyle(0xa2a6b2, 1); g.fillRect(9, 6, 30, 4);
      g.fillStyle(0x3c3f48, 1); g.fillRect(9, 1, 8, 5); g.fillRect(20, 1, 8, 5); g.fillRect(31, 1, 8, 5);   // crenels
      g.fillStyle(0x8c909c, 1); g.fillRect(10, 2, 6, 3); g.fillRect(21, 2, 6, 3); g.fillRect(32, 2, 6, 3);
      g.fillStyle(0x23252b, 1); g.fillRoundedRect(20, 14, 8, 8, 2);            // rune slot
      g.fillStyle(0x8ac8f0, 0.9); g.fillRect(23.2, 15, 1.6, 6); g.fillRect(21.5, 17.2, 5, 1.6);
    });
    if (id === 'regolith') redo('tower_regolith', T, T, g => {
      plinth(g, col);
      g.fillStyle(0x4a4658, 1); g.fillRoundedRect(14, 16, 20, 12, 3);
      g.fillStyle(0x6a6578, 1); g.fillRect(16, 16, 6, 12);
      g.fillStyle(0xb8a8d8, 0.2); g.fillCircle(24, 10, 15);                    // dust haze
      for (let r = 0; r < 3; r++) {
        const rad = 4 + r * 3.5;
        g.lineStyle(2 - r * 0.3, r === 1 ? 0xcfc4e4 : 0x9a8cb4, 0.9 - r * 0.15);
        g.beginPath(); g.arc(24, 10, rad, r * 1.1, r * 1.1 + 4.2); g.strokePath();
        g.fillStyle(0xd8cee8, 0.9); g.fillCircle(24 + Math.cos(r * 1.1 + 4.4) * rad, 10 + Math.sin(r * 1.1 + 4.4) * rad, 1.5);
      }
      g.fillStyle(0x7a6e94, 1); g.fillCircle(24, 10, 3); g.fillStyle(0xe8e0f4, 1); g.fillCircle(23, 9, 1.2);
      g.fillStyle(0x9a8cb4, 0.8); g.fillCircle(11, 22, 2); g.fillCircle(38, 24, 2.4); g.fillCircle(8, 12, 1.4);
    });
    if (id === 'purifier') redo('tower_purifier', T, T, g => {
      plinth(g, col);
      g.fillStyle(0x6d717c, 1); g.fillRoundedRect(12, 20, 24, 9, 2);           // gravel bed
      g.fillStyle(0x9a9ea9, 1); [[15, 25], [20, 26], [25, 25], [30, 26], [33, 24]].forEach(p => g.fillCircle(p[0], p[1], 2.4));
      g.fillStyle(0x4a6a80, 1); g.fillRoundedRect(14, 5, 20, 17, 4);           // filter tank
      g.fillStyle(0xbfeaff, 0.9); g.fillRoundedRect(16, 7, 16, 13, 3);
      g.fillStyle(0x3fa9f5, 1); g.fillRoundedRect(16, 11, 16, 9, 3);
      g.fillStyle(0xffffff, 0.8); g.fillRect(18, 8, 3, 10); g.fillCircle(27, 14, 1.2); g.fillCircle(24, 17, 1);
      g.fillStyle(0x4a6a80, 1); g.fillRect(21, 1, 6, 5);                       // spout
      g.fillStyle(0x7ad4ff, 1); g.fillTriangle(24, 28, 21.5, 33, 26.5, 33); g.fillCircle(24, 33, 2.5);   // drip
      g.fillStyle(0xffffff, 0.9); g.fillCircle(23, 32.5, 0.8);
    });
    if (id !== 'sand' && id !== 'mirage' && id !== 'vertigo' && id !== 'cactus' && id !== 'purifier' && id !== 'coal' && id !== 'stone' && id !== 'regolith' && id !== 'moss' && id !== 'gas' && id !== 'willowisp' && id !== 'hypnosis' && id !== 'shimmerpool' && id !== 'fireball' && id !== 'carnivorous' && id !== 'limestone' && id !== 'lava' && id !== 'symbiont' && id !== 'ghostfield' && id !== 'phantomfire' && id !== 'thunder' && id !== 'lightning' && id !== 'liquidhelium' && id !== 'solarflare' && id !== 'swelter' && id !== 'blaze' && id !== 'radiation' && id !== 'firestorm' && id !== 'hellfire') redo('tower_' + id, T, T, g => {
      plinth(g, col);
      g.fillStyle(0x6d7284, 1); g.fillRoundedRect(14, 12, 20, 16, 3);
      g.fillStyle(0x8a90a3, 1); g.fillRect(16, 12, 6, 16);
      g.fillStyle(dark, 1); g.fillTriangle(10, 14, 38, 14, 24, 0);
      g.fillStyle(col, 1); g.fillTriangle(10, 14, 24, 14, 24, 0);
      g.fillStyle(col, 1); g.fillRect(10, 13, 28, 2);
      g.fillStyle(light, 0.35); g.fillCircle(24, 3, 5);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(24, 3, 3);
      g.fillStyle(light, 1); g.fillCircle(24, 3, 2.2);
      // generic motif: two-tone orb with a swirl
      g.fillStyle(0x1d2235, 1); g.fillCircle(24, 21, 6.5);
      g.fillStyle(col, 1); g.fillCircle(24, 21, 5);
      g.fillStyle(light, 1); g.fillCircle(22, 19, 2.6);
      g.lineStyle(1.5, 0xffffff, 0.9); g.beginPath(); g.arc(24, 21, 3.4, 0.5, 4.2); g.strokePath();
    });

    redo('proj_' + id, 14, 14, g => {
      if (id === 'vertigo') { drawVertigoProj(g); return; }
      if (id === 'phantomfire') { drawPhantomFireProj(g); return; }
      if (id === 'thunder') { drawThunderProj(g); return; }
      if (id === 'lightning') { drawLightningProj(g); return; }
      if (id === 'liquidhelium') { drawLiquidHeliumProj(g); return; }
      if (id === 'solarflare') { drawSolarFlareProj(g); return; }
      if (id === 'blaze') { drawBlazeProj(g); return; }
      if (id === 'hellfire') { drawHellfireProj(g); return; }
      if (id === 'moss') { drawMossProj(g); return; }
      if (id === 'fireball') { drawFireballProj(g); return; }
      if (id === 'limestone') { drawLimestoneProj(g); return; }
      if (id === 'lava') { drawLavaProj(g); return; }
      if (id === 'cactus') {                                                   // thorn needle
        g.fillStyle(0x3a9a4c, 0.3); g.fillCircle(7, 7, 7);
        g.fillStyle(0x1f6a3a, 1); g.fillTriangle(1, 13, 5, 7, 7, 9); g.fillTriangle(5, 7, 13, 1, 7, 9);
        g.fillStyle(0xfff6d0, 1); g.fillTriangle(3.5, 10, 6, 7.5, 7, 9); g.fillTriangle(6, 7.5, 12.5, 1.5, 7.2, 8.8);
        g.fillStyle(0x6cc86a, 1); g.fillCircle(3, 11, 1.4);
        return;
      }
      if (id === 'coal') {                                                     // burning lump
        g.fillStyle(0xff7a1a, 0.35); g.fillCircle(7, 7, 7);
        g.fillStyle(0x15110f, 1); g.fillTriangle(2, 8, 6, 1.5, 12, 6); g.fillTriangle(2, 8, 12, 6, 8, 12.5); g.fillCircle(7, 7, 4.5);
        g.fillStyle(0x3d2f2a, 1); g.fillCircle(5.5, 5.5, 2);
        g.fillStyle(0xff5a10, 1); g.fillCircle(8.5, 8, 2); g.fillCircle(4.5, 9, 1.2);
        g.fillStyle(0xffd070, 1); g.fillCircle(8.5, 8, 0.9);
        return;
      }
      if (id === 'stone') {                                                    // boulder
        g.fillStyle(0x8c909c, 0.3); g.fillCircle(7, 7, 7);
        g.fillStyle(0x2e3036, 1); g.fillTriangle(1, 8, 4, 2, 10, 1); g.fillTriangle(10, 1, 13.5, 7, 9, 13); g.fillTriangle(1, 8, 9, 13, 4, 12.5); g.fillCircle(7, 7, 6);
        g.fillStyle(0x8c909c, 1); g.fillCircle(7, 7, 5);
        g.fillStyle(0xb4b8c4, 1); g.fillCircle(5.5, 5.5, 2.2);
        g.lineStyle(1, 0x4a4d55, 1); g.lineBetween(8, 4, 9.5, 9);
        return;
      }
      if (id === 'purifier') {                                                 // clean droplet
        g.fillStyle(0x7ad4ff, 0.3); g.fillCircle(7, 7, 7);
        g.fillStyle(0x3fa9f5, 1); g.fillCircle(7, 8.5, 4.2); g.fillTriangle(3, 7.5, 11, 7.5, 7, 1);
        g.fillStyle(0xbfeaff, 1); g.fillCircle(7, 8.5, 2.8);
        g.fillStyle(0xffffff, 1); g.fillCircle(5.8, 7.5, 1.1);
        g.lineStyle(1, 0xffffff, 0.9); g.strokeCircle(7, 8, 5.8);
        return;
      }
      if (id === 'regolith') {                                                 // tiny dust mote
        g.fillStyle(0xb8a8d8, 0.3); g.fillCircle(7, 7, 4);
        g.fillStyle(0xd8cee8, 0.9); g.fillCircle(7, 7, 1.6);
        return;
      }
      g.fillStyle(col, 0.35); g.fillCircle(7, 7, 7);
      g.fillStyle(col, 1); g.fillCircle(7, 7, 5);
      g.fillStyle(light, 1); g.fillCircle(8, 8, 2.2);
      g.fillStyle(0xffffff, 0.8); g.fillCircle(5, 5, 1.7);
    });

    redo('el_' + id, 40, 40, g => {
      g.fillStyle(col, 0.25); g.fillCircle(20, 20, 20);
      g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 17);
      g.fillStyle(col, 1); g.fillCircle(20, 20, 15);
      g.fillStyle(0x000000, 0.22); g.fillCircle(20, 22, 12);
      g.fillStyle(col, 0.55); g.fillCircle(20, 20, 12);
      g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(20, 20, 16);
      if (id === 'latifund') {                              // manor over three wide fields
        g.fillStyle(0xf0c648, 1); g.fillRect(9, 23, 7, 9); g.fillStyle(0xa06c3a, 1); g.fillRect(24, 23, 7, 9);
        g.fillStyle(0x8ac846, 1); g.fillRect(16.5, 23, 7, 11);
        g.fillStyle(0x1d2235, 1); g.fillRect(12, 15, 16, 9); g.fillTriangle(8, 17, 32, 17, 20, 6);
        g.fillStyle(0xf4e6c4, 1); g.fillRect(13.5, 16, 13, 7);
        g.fillStyle(0xc0432e, 1); g.fillTriangle(11, 16, 29, 16, 20, 8);
        g.fillStyle(0x6a3a1e, 1); g.fillRect(18, 18, 4, 5);
        return;
      }
      if (id === 'flowerfield') {
        g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 12);
        hypnoBloom(g, 20, 19, 6, 0xff5aa0); blossom(g, 11, 28, 2.8, 0xfff6ff, 0xffa62a); blossom(g, 30, 28, 2.8, 0xb060e8, 0xffe23a);
        g.fillStyle(0xffee40, 1); g.fillCircle(31, 11, 1.5); g.fillCircle(9, 13, 1.5); g.fillCircle(20, 33, 1.3);
        return;
      }
      if (id === 'kelpfarm') {
        g.fillStyle(0x38a4a6, 1); g.fillCircle(20, 20, 12.5);
        kelp(g, 13, 31, 20, 0.9); kelp(g, 27, 31, 20, 0.9); kelp(g, 20, 32, 24, 1);
        g.lineStyle(1.5, 0xd8fbff, 1); g.lineBetween(8, 14, 14, 14); g.lineBetween(27, 10, 32, 10);
        return;
      }
      if (id === 'carnivorous') {
        g.fillStyle(0x1d2235, 1); g.fillCircle(20, 20, 13);
        flytrap(g, 20, 19, 11, 1);
        return;
      }
      if (id === 'limestone') { drawLimestoneIcon(g); return; }
      if (id === 'lava') { drawLavaIcon(g); return; }
      if (id === 'metalore') { drawMetalOreIcon(g); return; }
      if (id === 'meteorite') { drawMeteoriteIcon(g); return; }
      if (id === 'caldera') { drawCalderaIcon(g); return; }
      if (id === 'primordiallake') { drawPrimordialIcon(g); return; }
      if (id === 'anoxicriver') { drawAnoxicIcon(g); return; }
      if (id === 'symbiont') { drawSymbiontIcon(g); return; }
      if (id === 'illusion') { drawIllusionIcon(g, col); return; }
      if (id === 'vertigo') { drawVertigoIcon(g); return; }
      if (id === 'gas') { drawGasIcon(g); return; }
      if (id === 'mirror') { drawMirrorIcon(g); return; }
      if (id === 'fatamorgana') { drawFataMorganaIcon(g); return; }
      if (id === 'willowisp') { drawWillowispIcon(g); return; }
      if (id === 'ghostfield') { drawGhostFieldIcon(g); return; }
      if (id === 'phantomfire') { drawPhantomFireIcon(g); return; }
      if (id === 'thunder') { drawThunderIcon(g); return; }
      if (id === 'electrifiedpond') { drawPondIcon(g); return; }
      if (id === 'lightning') { drawLightningIcon(g); return; }
      if (id === 'magnetism') { drawMagnetismIcon(g); return; }
      if (id === 'liquidhelium') { drawLiquidHeliumIcon(g); return; }
      if (id === 'neon') { drawNeonIcon(g, col); return; }
      if (id === 'solarflare') { drawSolarFlareIcon(g); return; }
      if (id === 'swelter') { drawSwelterIcon(g); return; }
      if (id === 'blaze') { drawBlazeIcon(g); return; }
      if (id === 'firestorm') { drawFirestormIcon(g); return; }
      if (id === 'mantlerock') { drawMantleRockIcon(g); return; }
      if (id === 'hellfire') { drawHellfireIcon(g); return; }
      if (id === 'plasma') { drawPlasmaIcon(g); return; }
      if (id === 'scorchedearth') { drawScorchedIcon(g); return; }
      if (id === 'radiation') { drawRadiationIcon(g); return; }
      if (id === 'hauntedswamp') { drawHauntedSwampIcon(g); return; }
      if (id === 'underworld') { drawUnderworldIcon(g); return; }
      if (id === 'hypnosis') { drawHypnosisIcon(g); return; }
      if (id === 'shimmerpool') {
        g.fillStyle(0xffffff, 1); g.fillCircle(20, 23, 6); g.fillTriangle(14.3, 21, 25.7, 21, 20, 10);   // drop
        g.fillStyle(0x62c8f2, 1); g.fillCircle(20, 23, 4.6); g.fillTriangle(15.4, 21.2, 24.6, 21.2, 20, 12.5);
        g.fillStyle(0xfff0c8, 0.9); g.fillRect(28, 11, 1.5, 6); g.fillRect(25.8, 13.2, 6, 1.5);
        g.lineStyle(1.5, 0xfff0c8, 0.8); g.beginPath(); g.moveTo(12, 32); g.lineTo(15, 30); g.lineTo(18, 32); g.lineTo(21, 30); g.lineTo(24, 32); g.lineTo(28, 30); g.strokePath();
        return;
      }
      if (id === 'mist') {
        g.fillStyle(0xe8f2fa, 0.9); g.fillCircle(14, 22, 6); g.fillCircle(21, 17, 7); g.fillCircle(28, 21, 6); g.fillRoundedRect(10, 21, 23, 7, 3);
        g.fillStyle(0xb4c8d8, 0.9); g.fillRoundedRect(8, 29, 24, 3, 1.5); g.fillRoundedRect(14, 34, 20, 3, 1.5);
        return;
      }
      if (id === 'spring') {
        // water drop over ripples, with an aether sparkle
        g.lineStyle(1.5, light, 0.9); g.strokeEllipse(20, 27, 20, 8); g.strokeEllipse(20, 27, 11, 4);
        g.fillStyle(0xffffff, 1); g.fillCircle(20, 19, 5); g.fillTriangle(15.3, 17.5, 24.7, 17.5, 20, 8);
        g.fillStyle(dark, 1); g.fillCircle(18.5, 20, 1.5);
        g.fillStyle(0xd9b8ff, 1); g.fillTriangle(30, 11, 31.5, 15, 28.5, 15); g.fillTriangle(30, 19, 31.5, 15, 28.5, 15);
        return;
      }
      // two-tone orb with swirl
      g.fillStyle(dark, 1); g.fillCircle(20, 20, 8);
      g.fillStyle(light, 1); g.fillCircle(18, 18, 5.5);
      g.lineStyle(2.5, 0xffffff, 1); g.beginPath(); g.arc(20, 20, 5, 0.4, 4.6); g.strokePath();
    });

    // tile_<id>: base tiles (water/earth/fire) are never touched.
    const baseIds = ['water', 'air', 'earth', 'fire', 'aether'];
    const tkey = 'tile_' + id;
    if (id === 'water' || id === 'air' || id === 'earth' || id === 'fire') return;
    const blade = (g, x, y, h, lean, c) => { g.fillStyle(c, 1); g.fillTriangle(x - 1.6, y, x + 1.6, y, x + lean, y - h); };
    if (id === 'grass') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x2f6a2c, 1);   g.fillRoundedRect(1, 2, 46, 44, 14);
        g.fillStyle(0x3f8a38, 1);   g.fillRoundedRect(3, 4, 42, 40, 12);
        g.fillStyle(0x58b04a, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
        g.fillStyle(0x7fd05c, 0.6); g.fillRoundedRect(9, 8, 28, 10, 5);
        const cols = [0x2f7a2c, 0x4a9c3e, 0x6cc450, 0x9be072];
        for (let i = 0; i < 22; i++) {
          const x = 8 + (i * 17) % 33, y = 16 + (i * 11) % 24;
          blade(g, x, y, 7 + (i % 4) * 2, ((i % 3) - 1) * 2.2, cols[i % 4]);
        }
        g.fillStyle(0xfff3a0, 1); g.fillCircle(15, 30, 1.5); g.fillCircle(33, 19, 1.4);
        g.fillStyle(0xffffff, 1); g.fillCircle(30, 34, 1.3); g.fillCircle(19, 20, 1.2);
      });
      return;
    }
    if (id === 'pollen') {
      redo(tkey, T, T, g => {
        g.fillStyle(0xe6e66a, 0.18); g.fillCircle(24, 24, 24);                 // haze past the tile
        g.fillStyle(0xe6e66a, 0.16); g.fillCircle(24, 24, 20);
        g.fillStyle(0x3a7a34, 1);    g.fillRoundedRect(5, 7, 38, 36, 12);
        g.fillStyle(0x5aa646, 1);    g.fillRoundedRect(7, 8, 34, 30, 10);
        for (let i = 0; i < 12; i++) blade(g, 9 + (i * 13) % 30, 36 - (i * 7) % 8, 7 + i % 3 * 2, (i % 3 - 1) * 2, i % 2 ? 0x7fc55a : 0x4a9040);
        g.fillStyle(0xd4e04a, 0.55); g.fillCircle(24, 22, 15);
        const sp = [[10, 12], [18, 8], [30, 10], [38, 16], [12, 24], [24, 18], [34, 26], [40, 36], [8, 38], [20, 34], [28, 40], [14, 3], [36, 4], [44, 26], [4, 22], [26, 28]];
        sp.forEach((p, i) => {
          g.fillStyle(i % 3 ? 0xf2ee5a : 0xc8e04a, 0.95); g.fillCircle(p[0], p[1], i % 4 === 0 ? 2.2 : 1.5);
          g.fillStyle(0xffffff, 0.7); g.fillCircle(p[0] - 0.5, p[1] - 0.5, 0.6);
        });
      });
      return;
    }
    if (id === 'moss') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x1f4a3a, 1);   g.fillRoundedRect(1, 2, 46, 44, 15);
        g.fillStyle(0x2f6e4c, 1);   g.fillRoundedRect(3, 4, 42, 40, 13);
        g.fillStyle(0x4a9a5c, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
        const bumps = [[14, 14, 7], [28, 12, 8], [36, 24, 7], [18, 28, 8], [30, 34, 6], [10, 36, 5], [24, 22, 6]];
        bumps.forEach(b => { g.fillStyle(0x3a8450, 1); g.fillCircle(b[0], b[1] + 1.5, b[2]); g.fillStyle(0x66b86a, 1); g.fillCircle(b[0], b[1], b[2] - 1); });
        bumps.forEach(b => { g.fillStyle(0x9ce08a, 0.8); g.fillCircle(b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, b[2] * 0.3); });
        g.fillStyle(0x5fc8d8, 0.35); g.fillRoundedRect(8, 8, 32, 9, 5);        // damp blue-green sheen
        g.fillStyle(0xbfeeff, 0.85); g.fillCircle(21, 19, 1.2); g.fillCircle(33, 30, 1.2); g.fillCircle(13, 31, 1); g.fillCircle(38, 15, 1);
      });
      return;
    }
    if (id === 'wheat') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x7a5a22, 1);   g.fillRoundedRect(1, 2, 46, 44, 14);
        g.fillStyle(0xb08a36, 1);   g.fillRoundedRect(3, 4, 42, 40, 12);
        g.fillStyle(0xd8b44e, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
        for (let i = 0; i < 7; i++) {
          const x = 9 + i * 5, y = 42 - (i % 2) * 3, h = 22 + (i * 5) % 7, lean = (i - 3) * 0.9;
          g.lineStyle(1.6, 0xa8842a, 1); g.lineBetween(x, y, x + lean, y - h);
          for (let k = 0; k < 4; k++) {
            const ky = y - h + k * 3.2, kx = x + lean * (1 - (h - k * 3.2) / h);
            g.fillStyle(k % 2 ? 0xf0c648 : 0xffdc6a, 1);
            g.fillEllipse(kx - 2, ky + 1, 3.2, 5.2); g.fillEllipse(kx + 2, ky + 1, 3.2, 5.2);
          }
          g.fillStyle(0xffe890, 1); g.fillEllipse(x + lean, y - h - 2, 3, 6);
        }
        g.fillStyle(0xfff0b0, 0.7); g.fillRect(8, 9, 10, 1.5);
      });
      return;
    }
    if (id === 'latifund') { redo(tkey, T, T, drawLatifundTile); return; }
    if (id === 'flowerfield') { redo(tkey, T, T, drawFlowerFieldTile); return; }
    if (id === 'kelpfarm') { redo(tkey, T, T, drawKelpFarmTile); return; }
    if (id === 'carnivorous') { redo(tkey, T, T, drawCarnivorousTile); return; }
    if (id === 'limestone') { redo(tkey, T, T, drawLimestoneTile); return; }
    if (id === 'lava') { redo(tkey, T, T, drawLavaTile); return; }
    if (id === 'metalore') { redo(tkey, T, T, drawMetalOreTile); return; }
    if (id === 'meteorite') { redo(tkey, T, T, drawMeteoriteTile); return; }
    if (id === 'cactus') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 42, 38, 8);
        g.fillStyle(0x7a5a38, 1);   g.fillRoundedRect(8, 34, 32, 8, 4);        // sandy base
        const cact = (cx, by, w, h) => {
          g.fillStyle(0x1f6a3a, 1); g.fillRoundedRect(cx - w / 2 - 1, by - h - 1, w + 2, h + 2, w / 2);
          g.fillStyle(0x3a9a4c, 1); g.fillRoundedRect(cx - w / 2, by - h, w, h, w / 2);
          g.fillStyle(0x6cc86a, 1); g.fillRect(cx - w / 2 + 2, by - h + 3, 2, h - 6);
          g.lineStyle(1, 0x1f6a3a, 0.8); g.lineBetween(cx, by - h + 2, cx, by - 1);
        };
        cact(24, 38, 14, 28);
        cact(12, 38, 9, 15);
        cact(36, 38, 10, 18);
        g.fillStyle(0x3a9a4c, 1); g.fillRoundedRect(28, 22, 9, 6, 3);           // arm
        g.fillStyle(0xfff6d0, 1);                                              // spines
        [[24, 12], [20, 18], [28, 16], [20, 26], [28, 28], [17, 33], [31, 34], [12, 26], [9, 31], [36, 27], [39, 32], [24, 22], [12, 22], [36, 22]]
          .forEach(p => { g.fillTriangle(p[0] - 1, p[1], p[0] + 1, p[1], p[0], p[1] - 3.2); });
        g.fillStyle(0xff6aa0, 1); g.fillCircle(24, 9, 2.6);                    // flower
        g.fillStyle(0xffe35a, 1); g.fillCircle(24, 9, 1.1);
      });
      return;
    }
    if (id === 'stone') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x23252b, 1); g.fillRoundedRect(0, 1, 48, 46, 5);
        g.fillStyle(0x5a5e6a, 1); g.fillRoundedRect(2, 3, 44, 42, 4);
        g.fillStyle(0x9a9eaa, 1); g.fillRoundedRect(4, 5, 40, 17, 3);             // upper course
        g.fillStyle(0x82868f, 1); g.fillRoundedRect(4, 25, 19, 18, 3); g.fillRoundedRect(25, 25, 19, 18, 3);
        g.fillStyle(0xc4c8d4, 0.8); g.fillRect(6, 6, 36, 2); g.fillRect(6, 26, 15, 2); g.fillRect(27, 26, 15, 2);
        g.lineStyle(1, 0x3a3d45, 0.8); g.lineBetween(14, 10, 18, 17); g.lineBetween(33, 31, 36, 38);
        g.lineStyle(2, 0x8ac8f0, 0.45); g.strokeRoundedRect(3, 4, 42, 40, 5);     // faint shield glint
        g.fillStyle(0xd8f0ff, 0.8); g.fillRect(37, 8, 1.4, 6); g.fillRect(34.8, 10.2, 5.8, 1.4);
      });
      return;
    }
    if (id === 'purifier') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x33353b, 1); g.fillRoundedRect(1, 2, 46, 44, 10);
        g.fillStyle(0x6d717c, 1); g.fillRoundedRect(3, 4, 42, 40, 8);
        [[9, 10], [18, 8], [30, 9], [40, 12], [8, 36], [20, 40], [32, 38], [40, 34]].forEach((p, i) => {
          g.fillStyle(i % 2 ? 0xa7abb6 : 0x8f939e, 1); g.fillCircle(p[0], p[1], 4.5);
        });
        g.fillStyle(0x2f8fd8, 1); g.fillRoundedRect(4, 17, 40, 14, 6);          // clean water channel
        g.fillStyle(0x62c8f2, 1); g.fillRoundedRect(5, 18, 38, 10, 5);
        g.lineStyle(1.5, 0xbfeaff, 0.9);
        g.beginPath(); g.moveTo(6, 22); g.lineTo(12, 20); g.lineTo(18, 22); g.lineTo(24, 20); g.lineTo(30, 22); g.lineTo(36, 20); g.lineTo(42, 22); g.strokePath();
        g.fillStyle(0xffffff, 0.9); g.fillCircle(14, 25, 1.6); g.fillCircle(27, 24, 1.3); g.fillCircle(36, 26, 1.7); g.fillCircle(21, 26, 1);
      });
      return;
    }
    if (id === 'regolith') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x4a4658, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
        g.fillStyle(0x6a6578, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
        g.fillStyle(0x8a8498, 1); g.fillRoundedRect(5, 6, 38, 34, 9);
        [[14, 15, 6], [32, 12, 4.5], [34, 30, 7], [16, 33, 5], [24, 24, 3]].forEach(c => {
          g.fillStyle(0x3e3a4c, 1); g.fillCircle(c[0], c[1], c[2]);               // craters
          g.fillStyle(0x6a6578, 1); g.fillCircle(c[0] + 0.8, c[1] + 0.8, c[2] - 1.3);
          g.lineStyle(1, 0xb8b0cc, 0.8); g.beginPath(); g.arc(c[0], c[1], c[2], 3.4, 5.6); g.strokePath();
        });
        for (let i = 0; i < 26; i++) {
          g.fillStyle(i % 3 ? 0xb8b0cc : 0x6a6080, 0.85);
          g.fillRect(7 + (i * 13) % 35, 8 + (i * 17) % 31, 1.4, 1.4);             // fine grains
        }
      });
      return;
    }
    if (id === 'farm') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x4a3418, 1); g.fillRoundedRect(1, 2, 46, 44, 12);
        g.fillStyle(0x7a5430, 1); g.fillRoundedRect(3, 4, 42, 40, 10);
        for (let r = 0; r < 4; r++) {
          const y = 9 + r * 9;
          g.fillStyle(0x5a3c20, 1); g.fillRoundedRect(6, y + 4, 36, 3, 1.5);   // furrow
          g.fillStyle(0x9a7040, 1); g.fillRoundedRect(6, y, 36, 3, 1.5);       // ridge
          for (let k = 0; k < 6; k++) {
            const x = 9 + k * 6;
            g.fillStyle(0x6cae3a, 1); g.fillTriangle(x - 2, y + 3, x + 2, y + 3, x, y - 4);
            g.fillStyle(k % 2 ? 0xf0c648 : 0xffdc6a, 1); g.fillEllipse(x, y - 3, 3, 5);
          }
        }
        g.fillStyle(0xfff0b0, 0.5); g.fillRect(8, 6, 10, 1.5);
      });
      return;
    }
    if (id === 'thornbush') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 42, 38, 8);
        g.fillStyle(0x3a2a14, 1); g.fillRoundedRect(8, 35, 32, 7, 3);
        [[14, 28, 10], [24, 22, 12], [34, 28, 10], [19, 33, 8], [30, 34, 8]].forEach(b => {
          g.fillStyle(0x3d5a14, 1); g.fillCircle(b[0], b[1] + 1, b[2]);
          g.fillStyle(0x6b8e23, 1); g.fillCircle(b[0], b[1], b[2] - 1.5);
        });
        g.fillStyle(0x9ab83a, 0.8); g.fillCircle(21, 18, 3); g.fillCircle(31, 25, 2);
        g.lineStyle(1.5, 0x3a2a14, 1);
        g.lineBetween(10, 36, 22, 20); g.lineBetween(38, 36, 28, 18); g.lineBetween(24, 36, 24, 14);
        g.fillStyle(0xf0e6c8, 1);
        [[10, 22, -1], [6, 30, -1], [38, 22, 1], [42, 30, 1], [24, 10, 0], [16, 14, -1], [32, 14, 1], [24, 36, 0], [14, 36, -1], [34, 37, 1]].forEach(p => {
          g.fillTriangle(p[0] - 2, p[1] + 2, p[0] + 2, p[1] + 2, p[0] + p[2] * 4, p[1] - 4);
        });
        g.fillStyle(0xd0334a, 1); g.fillCircle(18, 26, 1.8); g.fillCircle(30, 20, 1.8); g.fillCircle(26, 31, 1.6);
      });
      return;
    }
    if (id === 'overgrowth') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x1c4a30, 1); g.fillRoundedRect(1, 2, 46, 44, 14);
        g.fillStyle(0x2e8b57, 1); g.fillRoundedRect(3, 4, 42, 40, 12);
        g.fillStyle(0x3fa86a, 1); g.fillRoundedRect(5, 6, 38, 34, 11);
        g.lineStyle(2.5, 0x1c5a34, 1);
        g.beginPath(); g.arc(14, 16, 9, 0.3, 4.4); g.strokePath();
        g.beginPath(); g.arc(34, 28, 10, 3.2, 7.2); g.strokePath();
        g.beginPath(); g.arc(24, 38, 8, 3.6, 6.0); g.strokePath();
        g.lineStyle(1.5, 0x6fd08a, 1);
        g.beginPath(); g.arc(30, 14, 7, 1.0, 5.2); g.strokePath();
        g.beginPath(); g.arc(14, 32, 7, 5.0, 9.2); g.strokePath();
        [[10, 20], [22, 12], [38, 22], [28, 30], [16, 38], [36, 36], [24, 22]].forEach((p, i) => {
          g.fillStyle(i % 2 ? 0x1f7a44 : 0x58c47a, 1);
          g.fillEllipse(p[0], p[1], 8, 5); g.fillTriangle(p[0] - 4, p[1], p[0], p[1] - 4, p[0] + 4, p[1]);
        });
        g.fillStyle(0xfff0f8, 1); g.fillCircle(32, 17, 1.6); g.fillCircle(14, 28, 1.6);
        g.fillStyle(0xffe35a, 1); g.fillCircle(32, 17, 0.7); g.fillCircle(14, 28, 0.7);
      });
      return;
    }
    if (id === 'tree') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 44, 30, 6);
        g.fillStyle(0x4a3018, 1); g.fillRoundedRect(19, 22, 10, 22, 2);        // trunk
        g.fillStyle(0x6e4a28, 1); g.fillRect(21, 24, 4, 19);
        g.fillStyle(0x4a3018, 1); g.fillTriangle(16, 44, 22, 38, 22, 44); g.fillTriangle(32, 44, 26, 38, 26, 44);
        [[24, 11, 11], [14, 18, 9], [34, 18, 9], [24, 22, 10], [17, 26, 6], [31, 26, 6]].forEach(b => {
          g.fillStyle(0x25552a, 1); g.fillCircle(b[0], b[1] + 1.5, b[2]);
        });
        [[24, 11, 11], [14, 18, 9], [34, 18, 9], [24, 22, 10], [17, 26, 6], [31, 26, 6]].forEach(b => {
          g.fillStyle(0x3f7d3a, 1); g.fillCircle(b[0], b[1], b[2] - 1);
        });
        g.fillStyle(0x6cb85a, 0.9); g.fillCircle(20, 8, 4); g.fillCircle(11, 15, 3); g.fillCircle(30, 15, 3);
        g.fillStyle(0xd0334a, 1); g.fillCircle(18, 20, 1.5); g.fillCircle(32, 22, 1.5); g.fillCircle(26, 14, 1.5);
      });
      return;
    }
    if (id === 'mist') { redo(tkey, T, T, drawMist); return; }
    if (id === 'hotspring') { redo(tkey, T, T, drawHotspring); return; }
    if (id === 'river') { redo(tkey, T, T, drawRiver); redo('tile_river_bend', T, T, drawRiverBendBlue); return; }
    if (id === 'boilingriver') { redo(tkey, T, T, drawBoilingRiver); redo('tile_boilingriver_bend', T, T, drawRiverBendBoiling); return; }
    if (id === 'sulfurlake') { redo(tkey, T, T, drawSulfurLake); return; }
    if (id === 'caldera') { redo(tkey, T, T, drawCaldera); return; }
    if (id === 'primordiallake') { redo(tkey, T, T, drawPrimordialLake); return; }
    if (id === 'anoxicriver') {
      redo(tkey, T, T, drawAnoxicRiver); redo('tile_anoxicriver_still', T, T, drawAnoxicRiverStill);
      redo('tile_anoxicriver_bend', T, T, drawRiverBendAnoxic); return;
    }
    if (id === 'symbiont') { redo(tkey, T, T, drawSymbiontTile); return; }
    if (id === 'geyser') { redo(tkey, T, T, drawGeyser); return; }
    if (id === 'gas') { redo(tkey, T, T, drawGasTile); return; }
    if (id === 'mirror') { redo(tkey, T, T, drawMirrorTile); return; }
    if (id === 'fatamorgana') { redo(tkey, T, T, drawFataMorganaTile); return; }
    if (id === 'willowisp') { redo(tkey, T, T, drawWillowispTile); return; }
    if (id === 'ghostfield') { redo(tkey, T, T, drawGhostFieldTile); return; }
    if (id === 'phantomfire') { redo(tkey, T, T, drawPhantomFireTile); return; }
    if (id === 'thunder') { redo(tkey, T, T, drawThunderTile); return; }
    if (id === 'electrifiedpond') { redo(tkey, T, T, drawPondTile); return; }
    if (id === 'lightning') { redo(tkey, T, T, drawLightningTile); return; }
    if (id === 'magnetism') { redo(tkey, T, T, drawMagnetismTile); return; }
    if (id === 'liquidhelium') { redo(tkey, T, T, drawLiquidHeliumTile); return; }
    if (id === 'neon') { redo(tkey, T, T, g => drawNeonTile(g, col)); return; }
    if (id === 'solarflare') { redo(tkey, T, T, drawSolarFlareTile); return; }
    if (id === 'flame') { redo(tkey, T, T, drawFlameTile); return; }
    if (id === 'blaze') { redo(tkey, T, T, drawBlazeTile); return; }
    if (id === 'firestorm') { redo(tkey, T, T, drawFirestormTile); return; }
    if (id === 'mantlerock') { redo(tkey, T, T, drawMantleRockTile); return; }
    if (id === 'hellfire') { redo(tkey, T, T, drawHellfireTile); return; }
    if (id === 'plasma') { redo(tkey, T, T, drawPlasmaTile); return; }
    if (id === 'scorchedearth') { redo(tkey, T, T, drawScorchedTile); return; }
    if (id === 'radiation') { redo(tkey, T, T, drawRadiationTile); return; }
    if (id === 'hauntedswamp') { redo(tkey, T, T, drawHauntedSwampTile); return; }
    if (id === 'underworld') { redo(tkey, T, T, drawUnderworldTile); return; }
    if (id === 'hypnosis') { redo(tkey, T, T, drawHypnosisTile); return; }
    if (id === 'sulfur') { redo('tower_sulfur', T, T, g => drawSulfurTower(g, col)); return; }
    if (id === 'gateway') { redo(tkey, T, T, drawGateway); return; }
    if (id === 'illusion') { redo(tkey, T, T, drawIllusionTile); return; }
    if (id === 'vertigo') { redo(tkey, T, T, drawVertigoTile); return; }
    if (id === 'shimmerpool') { redo(tkey, T, T, drawShimmerpoolTile); return; }
    if (id === 'helium') { redo(tkey, T, T, drawHeliumMine); return; }
    if (id === 'hydrogen') { redo(tkey, T, T, drawHydrogenWell); return; }
    if (id === 'spring') {
      redo(tkey, T, T, g => {
        g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 41, 42, 8);
        // stone ring
        g.fillStyle(0x4f5566, 1); g.fillCircle(24, 24, 22);
        g.fillStyle(0x7b8296, 1); g.fillCircle(24, 23, 21);
        g.fillStyle(0x9aa1b6, 1);
        [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { const a = i * Math.PI / 4 + 0.2; g.fillCircle(24 + Math.cos(a) * 18, 23 + Math.sin(a) * 18, 4); });
        // water
        g.fillStyle(0x2a7fb0, 1); g.fillCircle(24, 24, 15);
        g.fillStyle(col, 1); g.fillCircle(24, 24, 13);
        g.lineStyle(1.5, 0xffffff, 0.85); g.strokeCircle(24, 24, 10); g.strokeCircle(24, 24, 6);
        g.lineStyle(1, 0xd9f6ff, 0.7); g.strokeCircle(24, 24, 12.5);
        // bubbles and central spout
        g.fillStyle(0xffffff, 0.95); g.fillCircle(24, 24, 2.5); g.fillCircle(30, 18, 1.8); g.fillCircle(18, 29, 1.5); g.fillCircle(31, 30, 1.2);
        g.fillStyle(0xd9b8ff, 1); g.fillRect(23, 14, 2, 2); g.fillRect(14, 20, 2, 2);
      });
    } else if (tileKind === 'terrain') {
      const rim = mix(col, 0x000000, 0.4), mid = mix(col, 0x000000, 0.15), hi = mix(col, 0xffffff, 0.4);
      redo(tkey, T, T, g => {
        g.fillStyle(rim, 1);   g.fillRoundedRect(1, 2, 46, 44, 14);
        g.fillStyle(mid, 1);   g.fillRoundedRect(3, 4, 42, 40, 12);
        g.fillStyle(col, 1);   g.fillRoundedRect(5, 6, 38, 34, 11);
        g.fillStyle(hi, 0.5);  g.fillRoundedRect(8, 8, 32, 12, 6);
        g.lineStyle(1.5, hi, 0.85);
        g.beginPath(); g.arc(17, 24, 6, 3.4, 6.0); g.strokePath();
        g.beginPath(); g.arc(32, 31, 7, 0.2, 2.9); g.strokePath();
        g.fillStyle(hi, 0.9);
        g.fillRect(11, 11, 6, 2); g.fillRect(34, 24, 4, 2); g.fillCircle(21, 34, 1.3);
      });
    } else if (tileKind === 'block') {
      const base = mix(col, 0x000000, 0.45), side = mix(col, 0x000000, 0.2), hi = mix(col, 0xffffff, 0.35);
      redo(tkey, T, T, g => {
        g.fillStyle(0x000000, 0.3); g.fillEllipse(24, 41, 38, 8);
        g.fillStyle(base, 1);       g.fillRoundedRect(7, 22, 34, 19, 6);
        g.fillStyle(side, 1);       g.fillRoundedRect(8, 16, 32, 20, 8);
        g.fillStyle(col, 1);        g.fillRoundedRect(11, 15, 26, 9, 5);
        g.fillStyle(base, 1);
        g.fillRect(12, 30, 5, 2); g.fillRect(28, 32, 6, 2); g.fillRect(20, 26, 4, 2);
        g.fillStyle(hi, 0.8);       g.fillRoundedRect(14, 16, 12, 3, 1.5); g.fillCircle(32, 24, 2);
      });
    } else if (baseIds.indexOf(id) < 0 && scene.textures.exists(tkey)) {
      scene.textures.remove(tkey);
    }
  };
})();
