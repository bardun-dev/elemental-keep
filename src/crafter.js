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

  // v70: a level 2 Crafter takes a third element. b.craft = { el, locked, el2, locked2 }.
  canThird(scene) { const b = this.get(scene); return !!b && (b.level || 1) >= 2; },
  // The level 1 recipe of the picked second element, or null.
  first(scene) {
    const b = this.get(scene), el = b && b.craft && b.craft.el;
    return (el && this.recipes(scene).find(r => r.with === el)) || null;
  },
  // The picked third element (id), or null.
  third(scene) { const b = this.get(scene); return (b && b.craft && b.craft.el && b.craft.el2) || null; },
  // What the picked elements make (locked or not); null when nothing is picked or they make nothing.
  choice(scene) {
    const f = this.first(scene), r = this.withThird(scene);
    return f && this.third(scene) ? (r && this.allowed(scene, r) ? r : null) : f;
  },
  // v94: `only` recipes belong to one level 5 Core type. withThird = the picked three-element recipe, allowed or not.
  allowed(scene, r) {
    const s = this.homeState(scene), c = s && s.core;
    return !r.only || (!!c && c.level >= 5 && c.element === r.only);
  },
  withThird(scene) {
    const f = this.first(scene), el2 = this.third(scene);
    return (f && el2 && (f.plus || []).find(r => r.with === el2)) || null;
  },
  // The picked three-element recipe when another Core type has it to itself, else null.
  barred(scene) { const r = this.withThird(scene); return r && !this.allowed(scene, r) ? r : null; },
  // The third element is locked for good. A save whose locked result now belongs to another Core falls back to the
  // two-element result with the third slot free again.
  locked2(scene) { const b = this.get(scene); return !!(b && b.craft && b.craft.locked2 && this.choice(scene)); },
  // Does a locked result work now? And is there nothing left to lock?
  isLocked(scene) { const b = this.get(scene); return !!(b && b.craft && b.craft.locked); },
  isFull(scene) { return this.isLocked(scene) && (!this.canThird(scene) || this.locked2(scene)); },
  // The working recipe, or null.
  active(scene) {
    if (!this.isLocked(scene)) return null;
    return this.locked2(scene) ? this.choice(scene) : this.first(scene);
  },

  // Second element: true or a reason. Picking the same element again empties the slot; a change empties the third one.
  pick(scene, el) {
    const b = this.get(scene);
    if (!b) return 'Build a Crafter first';
    if (this.isLocked(scene)) return 'The result is locked';
    if (!this.recipes(scene).some(r => r.with === el)) return 'Nothing can be made with that';
    b.craft = { el: b.craft && b.craft.el === el ? null : el, locked: false, el2: null, locked2: false };
    return true;
  },

  // Third element: true or a reason. Any base element can be tried; choice() is null when it makes nothing.
  pickThird(scene, el) {
    const b = this.get(scene);
    if (!b) return 'Build a Crafter first';
    if (!this.canThird(scene)) return 'Needs a level 2 Crafter';
    if (this.isFull(scene)) return 'The result is locked';
    if (!this.first(scene)) return 'Pick the second element first';
    if (EL.ELEMENTS.indexOf(el) < 0) return 'Only base elements';
    b.craft.el2 = b.craft.el2 === el ? null : el;
    b.craft.locked2 = false;   // v94: a barred lock from an old save doesn't carry over to the new pick
    return true;
  },

  lock(scene) {
    const b = this.get(scene);
    if (!b) return 'Build a Crafter first';
    if (this.isFull(scene)) return 'Already locked';
    if (!this.first(scene)) return 'Pick an element first';
    if (!this.choice(scene)) return 'These elements make nothing together';
    if (this.isLocked(scene) && !this.third(scene)) return 'Pick a third element first';
    if (b.wrecked) return 'Repair the Crafter first';
    if (this.homeState(scene).phase !== 'build') return 'Not during a wave';
    b.craft.locked = true;
    b.craft.locked2 = !!this.third(scene);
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
