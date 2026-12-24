// crafter.js — OWNER: lead (integrator)
// The Crafter (docs/DESIGN.md v65): what the run's Core can craft, what the Crafter is making and the effect of the locked
// result. The choice lives on the Crafter structure itself (b.craft = { el, locked }), so it goes away with it.
window.EL = window.EL || {};

EL.Crafter = {
  // State of the run's main base, from any scene of the run (or a plain { state } of the main base).
  homeState(scene) {
    if (!scene) return null;
    const home = (scene.isRaid || scene.isPortal) && scene.home ? scene.home : scene;
    return home.state || null;
  },

  // The Portal kind of the run's Core (EL.PORTAL_KINDS entry) or null.
  kind(scene) {
    const s = this.homeState(scene), c = s && s.core, k = EL.PORTAL_KINDS || {};
    return (c && c.level >= 5 && Object.prototype.hasOwnProperty.call(k, c.element) && k[c.element]) || null;
  },

  // The EL.CRAFTS entry of the run's Core (a level 5 Core keeps that of its level 4 type) or null.
  craft(scene) {
    const s = this.homeState(scene), c = s && s.core, k = EL.CRAFTS || {};
    if (!c || !(c.level >= 4)) return null;
    const type = EL.Elements.coreLine(c)[2];
    return (Object.prototype.hasOwnProperty.call(k, type) && k[type]) || null;
  },

  base(scene) { const k = this.craft(scene); return (k && k.base) || null; },
  recipes(scene) { const k = this.craft(scene); return (k && k.results) || []; },

  // The Crafter of the run (standing or wrecked), or null.
  get(scene) {
    const s = this.homeState(scene);
    return (s && s.structures.find(b => b.kind === 'crafter' && !b.dead)) || null;
  },

  // The recipe picked now (locked or not), or null.
  choice(scene) {
    const b = this.get(scene), el = b && b.craft && b.craft.el;
    return (el && this.recipes(scene).find(r => r.with === el)) || null;
  },
  isLocked(scene) { const b = this.get(scene); return !!(b && b.craft && b.craft.locked); },
  active(scene) { return this.isLocked(scene) ? this.choice(scene) : null; },

  // true or a reason. Picking the same element again empties the slot.
  pick(scene, el) {
    const b = this.get(scene);
    if (!b) return 'Build a Crafter first';
    if (this.isLocked(scene)) return 'The result is locked';
    if (!this.recipes(scene).some(r => r.with === el)) return 'Nothing can be made with that';
    b.craft = { el: b.craft && b.craft.el === el ? null : el, locked: false };
    return true;
  },

  lock(scene) {
    const b = this.get(scene);
    if (!b) return 'Build a Crafter first';
    if (this.isLocked(scene)) return 'Already locked';
    if (!this.choice(scene)) return 'Pick an element first';
    if (b.wrecked) return 'Repair the Crafter first';
    if (this.homeState(scene).phase !== 'build') return 'Not during a wave';
    b.craft.locked = true;
    this.changed(scene);
    return true;
  },

  // Effect value of the active result, e.g. value(scene, 'energyMult', 1).
  value(scene, key, fallback) {
    const r = this.active(scene), v = r && r.effect && r.effect[key];
    return v === undefined || v === null ? fallback : v;
  },

  // After a result starts or stops: building and block HP in both bases (scene = either base's scene).
  changed(scene) {
    const home = scene.isPortal || scene.isRaid ? scene.home : scene, other = home && home.portalBase;
    for (const sc of [home, other]) if (sc && sc.state && EL.Structures.applyHpResearch) EL.Structures.applyHpResearch(sc);
  }
};
