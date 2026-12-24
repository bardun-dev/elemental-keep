// view.js — OWNER: lead (integrator)
// The big-map camera shared by GameScene and RaidScene (docs/DESIGN.md "v12: Big map").
//   cameras.main  = the world: zoom (wheel, pinch, +/-, buttons) and pan (drag, keyboard cursor follow).
//   scene.uiCam   = the HUD: zoom 1, never scrolls.
// Every object created while scene.uiMode is true (EL.Hud.create / EL.RaidHud.create) is HUD; anything created
// later is world unless passed through scene.ui(obj).
// Clicks on the map fire on pointer UP when the pointer did not drag (scene.onMapTap(cell)).
window.EL = window.EL || {};

EL.View = {
  ADDED: (Phaser.Scenes && Phaser.Scenes.Events && Phaser.Scenes.Events.ADDED_TO_SCENE) || 'addedtoscene',

  // Call first thing in create(), before any other object is made.
  install(scene) {
    const V = EL.VIEW || {}, T = EL.TILE;
    const WW = EL.COLS * T, WH = EL.ROWS * T;
    const cam = scene.cameras.main;
    scene.uiMode = false;
    scene.uiCam = scene.cameras.add(0, 0, EL.W, EL.H).setName('ui');
    cam.setBounds(EL.GRID_X - 400, EL.GRID_Y - 400, WW + 800, WH + 800);
    cam.setZoom(V.start || 1);

    // Route every new object to exactly one camera.
    const route = obj => {
      if (!obj || obj.cameraFilter === undefined) return;
      if (scene.uiMode || obj.__ui) cam.ignore(obj); else scene.uiCam.ignore(obj);
    };
    scene.sys.events.on(this.ADDED, route);
    scene.events.once('shutdown', () => scene.sys.events.off(this.ADDED, route));

    scene.ui = obj => {
      if (!obj) return obj;
      obj.__ui = true;
      obj.cameraFilter = (obj.cameraFilter & ~scene.uiCam.id) | cam.id;
      if (obj.list && Array.isArray(obj.list)) obj.list.forEach(o => scene.ui(o));   // containers
      return obj;
    };
    scene.worldPoint = p => cam.getWorldPoint(p.x, p.y);
    scene.zoomTo = (z, sx, sy) => {
      const nz = Phaser.Math.Clamp(z, V.zoomMin || 0.2, V.zoomMax || 2);
      const w = cam.width, h = cam.height;
      sx = sx === undefined ? w / 2 : sx; sy = sy === undefined ? h / 2 : sy;
      // Keep the world point under (sx, sy) fixed: world = (screen - w/2) / zoom + scroll + w/2.
      const wx = (sx - w / 2) / cam.zoom + cam.scrollX + w / 2;
      const wy = (sy - h / 2) / cam.zoom + cam.scrollY + h / 2;
      cam.setZoom(nz);
      cam.setScroll(wx - (sx - w / 2) / nz - w / 2, wy - (sy - h / 2) / nz - h / 2);
    };
    scene.zoomBy = (f, sx, sy) => scene.zoomTo(cam.zoom * f, sx, sy);
    scene.centerOn = (x, y) => cam.centerOn(x, y);
    scene.centerOnCore = () => {
      const c = scene.state && scene.state.core;
      if (c) cam.centerOn(c.x, c.y);
      else cam.centerOn(EL.GRID_X + WW / 2, EL.GRID_Y + WH / 2);
    };

    // Ground: one tiling sprite for the whole world, plus a border.
    const own = scene.groundTex && scene.textures.exists(scene.groundTex) ? scene.groundTex : null;   // v63: secondary base ground
    const tex = own || (scene.textures.exists('ground') ? 'ground' : 'tile0');
    scene.add.tileSprite(EL.GRID_X, EL.GRID_Y, WW, WH, tex).setOrigin(0).setDepth(-10);
    scene.add.graphics().setDepth(-9).lineStyle(6, 0x5a4a8a, 1).strokeRect(EL.GRID_X - 3, EL.GRID_Y - 3, WW + 6, WH + 6);

    this.setupPointer(scene);
    this.setupKeys(scene);
  },

  // Mark everything made inside fn as HUD.
  hud(scene, fn) {
    scene.uiMode = true;
    try { fn(); } finally { scene.uiMode = false; }
  },

  setupPointer(scene) {
    const V = EL.VIEW || {}, cam = scene.cameras.main, input = scene.input;
    const thr = V.dragThreshold || 8;
    input.addPointer(1);                     // two fingers for pinch
    let drag = null, pinch = null;

    input.on('pointerdown', (p, over) => {
      if (over && over.length) { drag = null; return; }     // a HUD button took it
      const ps = this.downPointers(scene);
      if (ps.length >= 2) {
        const [a, b] = ps;
        pinch = { d: Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y), z: cam.zoom };
        drag = null;
        return;
      }
      drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false, id: p.id };
    });
    input.on('pointermove', p => {
      if (pinch) {
        const ps = this.downPointers(scene);
        if (ps.length >= 2) {
          const [a, b] = ps, d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
          if (pinch.d > 0) scene.zoomTo(pinch.z * d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
        }
        return;
      }
      if (drag && p.isDown && p.id === drag.id) {
        const dx = p.x - drag.x, dy = p.y - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > thr) drag.moved = true;
        if (drag.moved) { cam.setScroll(drag.sx - dx / cam.zoom, drag.sy - dy / cam.zoom); return; }
      }
      const w = scene.worldPoint(p), t = EL.Structures.tileAt(w.x, w.y);
      if (EL.Structures.inGrid(t.c, t.r) && scene.state) scene.state.cursor = t;
    });
    input.on('pointerup', (p, over) => {
      if (pinch) { if (this.downPointers(scene).length < 2) pinch = null; drag = null; return; }
      const d = drag; drag = null;
      if (!d || d.moved || d.id !== p.id) return;
      if (over && over.length) return;
      const w = scene.worldPoint(p), t = EL.Structures.tileAt(w.x, w.y);
      if (!EL.Structures.inGrid(t.c, t.r)) return;
      if (scene.onMapTap) scene.onMapTap(t);
    });
    input.on('wheel', (p, over, dx, dy) => {
      if (!dy) return;
      const step = V.zoomStep || 1.2;
      scene.zoomBy(dy > 0 ? 1 / step : step, p.x, p.y);
    });
    scene.events.once('shutdown', () => {
      input.off('pointerdown'); input.off('pointermove'); input.off('pointerup'); input.off('wheel');
    });
  },

  downPointers(scene) {
    const m = scene.input.manager;
    return (m.pointers || []).filter(q => q && q.isDown);
  },

  // Zoom keys and Home. Movement keys stay in the scenes (they move the cursor; follow() keeps it in view).
  setupKeys(scene) {
    const V = EL.VIEW || {}, kb = scene.input.keyboard;
    const onKey = ev => {
      if (scene.state && scene.state.over && !scene.isRaid) return;
      const k = ev.key;
      const step = V.zoomStep || 1.2;
      if (k === '+' || k === '=') scene.zoomBy(step);
      else if (k === '-' || k === '_') scene.zoomBy(1 / step);
      else if (k === 'h' || k === 'H') scene.centerOnCore();
    };
    kb.on('keydown', onKey);
    scene.events.once('shutdown', () => kb.off('keydown', onKey));
  },

  // Keep the cursor cell inside the view (keyboard play). Call after the cursor moves by key.
  follow(scene) {
    const V = EL.VIEW || {}, cam = scene.cameras.main, T = EL.TILE;
    const { c, r } = scene.state.cursor;
    const x = EL.GRID_X + (c + 0.5) * T, y = EL.GRID_Y + (r + 0.5) * T;
    const vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
    const left = cam.scrollX + cam.width / 2 - vw / 2, top = cam.scrollY + cam.height / 2 - vh / 2;
    const mx = vw * (V.follow || 0.18), my = vh * (V.follow || 0.18);
    let dx = 0, dy = 0;
    if (x < left + mx) dx = x - (left + mx); else if (x > left + vw - mx) dx = x - (left + vw - mx);
    if (y < top + my) dy = y - (top + my); else if (y > top + vh - my) dy = y - (top + vh - my);
    if (dx || dy) cam.setScroll(cam.scrollX + dx, cam.scrollY + dy);
  }
};
