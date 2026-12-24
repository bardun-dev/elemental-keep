// research.js — OWNER: base-builder
// EL.Research: Wizard's Library research by Core type (docs/DESIGN.md v36). Lasts for the current game
// (state.research only, not saved). In a raid the home scene's state is used.
window.EL = window.EL || {};

const has = (m, k) => !!m && typeof k === 'string' && Object.prototype.hasOwnProperty.call(m, k);

EL.Research = {
  // The state that holds research: the home state, also from a raid scene or a { state } wrapper.
  st(scene) {
    if (!scene) return null;
    if (scene.isRaid && scene.home && scene.home.state) return scene.home.state;
    return scene.state || (scene.home && scene.home.state) || null;
  },
  coreOf(scene) {
    const s = this.st(scene), c = s && s.core;
    return c && !c.dead ? c : null;
  },
  // Options for the home Core's type ([] if none).
  list(scene) {
    const c = this.coreOf(scene), all = EL.RESEARCH || {};
    if (!c || !c.element || c.level < 4) return [];
    const of = (id) => typeof id === 'string' && has(all, id) && Array.isArray(all[id]) ? all[id] : [];
    if (c.level < 5) return of(c.element);
    // v56: a level 5 Core keeps its level 4 type's research and adds its own.
    const l4 = EL.Elements && EL.Elements.coreLine ? EL.Elements.coreLine(c)[2] : null;
    return (l4 === c.element ? [] : of(l4)).concat(of(c.element));
  },
  find(scene, id) { return this.list(scene).find(o => o.id === id) || null; },
  // Any option by id, whatever the Core is: { o, type } or null.
  lookup(id) {
    const all = EL.RESEARCH || {};
    for (const type in all) {
      const o = Array.isArray(all[type]) ? all[type].find(x => x.id === id) : null;
      if (o) return { o, type };
    }
    return null;
  },
  // true (done) / 'ready' / a short reason.
  status(scene, id) {
    const s = this.st(scene), o = typeof id === 'string' ? this.find(scene, id) : null;
    if (!s) return 'Not available';
    if (s.research && has(s.research, id) && s.research[id]) return true;
    if (!o) {
      // Name the Core the option belongs to (else the current type); level 5 types need level 5.
      const c = this.coreOf(scene), hit = this.lookup(id);
      const type = hit ? hit.type : c && c.element;
      const lv = (EL.CORE_TYPES_L5 || []).indexOf(type) >= 0 ? 5 : 4;
      return 'Needs a level ' + lv + ' ' + ((has(EL.ELEMENT_DEFS, type) && EL.ELEMENT_DEFS[type].name) || 'Wheat') + ' Core';
    }
    const lib = s.structures.find(b => b.kind === 'library' && !b.dead);
    if (!lib) return "Build a Wizard's Library";
    if (lib.wrecked) return 'Repair the Library first';
    if ((lib.level || 1) < (o.library || 1)) return 'Needs a level ' + o.library + ' Library';
    if (o.needs && !(s.research && has(s.research, o.needs) && s.research[o.needs])) {
      const n = this.lookup(o.needs);
      return 'Research ' + (n ? n.o.name : o.needs) + ' first';
    }
    if (s.phase !== 'build') return 'Not during a wave';
    if (!Number.isFinite(s.matter) || !(s.matter >= o.matter)) return 'Needs ' + o.matter + ' Matter';
    return 'ready';
  },
  // Pays Matter and records the research. Returns true or a reason string.
  research(scene, id) {
    const st = this.status(scene, id);
    if (st === true) return 'Already researched';
    if (st !== 'ready') return st;
    const s = this.st(scene), o = this.find(scene, id);
    s.matter -= o.matter;
    if (!s.research) s.research = {};
    s.research[id] = true;
    const home = scene.isRaid && scene.home ? scene.home : scene;
    try { if (EL.Structures.applyHpResearch) EL.Structures.applyHpResearch(home); } catch (e) { /* cosmetic */ }
    try { if (EL.Structures.applyConduitResearch) EL.Structures.applyConduitResearch(home); } catch (e) { /* cosmetic */ }
    try { if (EL.Structures.applyHomestead) EL.Structures.applyHomestead(home); } catch (e) { /* cosmetic */ }
    const lib = s.structures.find(b => b.kind === 'library' && !b.dead);
    try {
      if (lib && EL.Combat && EL.Combat.floatText) EL.Combat.floatText(home, lib.x, lib.y - 30, 'Researched: ' + o.name, '#ffe9a0');
    } catch (e) { /* cosmetic only */ }
    return true;
  },
  // Combined effect value of everything researched: *Mult keys multiply, others add. `dflt` when none apply.
  // An option named by a done option's `replaces` no longer counts.
  value(scene, key, dflt) {
    const s = this.st(scene), done = s && s.research;
    if (!done) return dflt;
    const mult = /Mult$/.test(key);
    let v = mult ? 1 : 0, any = false;
    const all = EL.RESEARCH || {};
    const gone = new Set();
    for (const type in all) for (const o of all[type]) if (o.replaces && has(done, o.id) && done[o.id]) gone.add(o.replaces);
    for (const type in all) for (const o of all[type]) {
      if (gone.has(o.id) || !has(done, o.id) || !done[o.id] || !o.effect || typeof o.effect[key] !== 'number') continue;
      any = true;
      if (mult) v *= o.effect[key]; else v += o.effect[key];
    }
    return any ? v : dflt;
  }
};
