// waves.js — OWNER: enemy-engineer
// The build / wave cycle: a fixed wave list (EL.WAVE_LIST) gated by Core level and cleared waves.
window.EL = window.EL || {};

EL.Waves = {
  list() { return EL.WAVE_LIST || []; },

  def(id) { return this.list().find(w => w.id === id) || null; },

  coreLevel(scene) {
    return (EL.Structures && EL.Structures.coreLevel) ? EL.Structures.coreLevel(scene) : 1;
  },

  done(scene, id) { return ((scene.state.wavesDone || {})[id]) || 0; },

  // '' when unlocked, else the reason.
  lockReason(scene, id) {
    const w = this.def(id);
    if (!w) return 'Unknown wave';
    if (this.coreLevel(scene) < (w.core || 1)) return 'Needs Core level ' + w.core;
    for (const n of (w.needs || [])) {
      if (!this.done(scene, n)) {
        const nw = this.def(n);
        return 'Clear ' + (nw ? nw.name : n) + ' first';
      }
    }
    return '';
  },

  isUnlocked(scene, id) { return !!this.def(id) && this.lockReason(scene, id) === ''; },

  available(scene) { return this.list().filter(w => this.isUnlocked(scene, w.id)); },

  select(scene, id) {
    if (this.isUnlocked(scene, id)) scene.state.waveId = id;
  },

  // Cycle the selected wave through the available ones.
  next(scene) {
    const av = this.available(scene);
    if (!av.length) return;
    const i = av.findIndex(w => w.id === scene.state.waveId);
    scene.state.waveId = av[(i + 1) % av.length].id;
  },

  // Keep waveId valid; when new waves unlock, jump to the first uncleared one.
  refresh(scene) {
    const s = scene.state, av = this.available(scene);
    if (!av.length) return;
    const key = av.map(w => w.id).join(',');
    if (s._availKey !== key) {
      const old = s._availKey === undefined ? null : s._availKey.split(',');
      s._availKey = key;
      if (old) {
        const fresh = av.filter(w => !old.includes(w.id) && !this.done(scene, w.id));
        if (fresh.length) { s.waveId = fresh[0].id; return; }
      }
    }
    if (!av.some(w => w.id === s.waveId)) {
      const un = av.find(w => !this.done(scene, w.id));
      s.waveId = (un || av[0]).id;
    }
  },

  // Expand a wave def to a queue of minion types.
  buildQueue(w) {
    const q = [];
    for (const [type, n] of (w.minions || [])) {
      if (!EL.MINIONS[type]) continue;   // deleted in Dev Mode: skip
      for (let i = 0; i < n; i++) q.push(type);
    }
    return q;
  },

  start(scene) {
    const s = scene.state;
    if (s.phase !== 'build') return;
    this.refresh(scene);
    const w = this.def(s.waveId) && this.isUnlocked(scene, s.waveId) ? this.def(s.waveId) : this.available(scene)[0];
    if (!w) return;
    s.waveId = w.id;
    s.wave += 1;
    s.curWave = w.id;
    s.curReplay = this.done(scene, w.id) > 0;
    s.phase = 'wave';
    s.spawnQueue = this.buildQueue(w);
    s.spawnInterval = w.interval || 1500;
    s.hpScale = w.hpScale || 1;
    s.spawnTimer = 0;
    s.wellTimer = 0;
    s.conduitTimer = 0;
    if (EL.Minions && EL.Minions.resetTraps) EL.Minions.resetTraps(scene);
    let msg = w.name + ' — ' + s.spawnQueue.length + ' minions';
    if (s.curReplay) msg += '\nReplay — no reward';
    EL.Hud.banner(scene, msg);
    if (EL.Summoner) EL.Summoner.startDefence(scene);
  },

  call(scene) {
    if (scene.state.phase !== 'build') return;
    this.start(scene);
  },

  startEarly(scene) { this.call(scene); },

  update(scene, dt) {
    const s = scene.state;
    if (s.phase === 'build') { this.refresh(scene); return; }
    s.spawnTimer -= dt;
    if (s.spawnQueue.length && s.spawnTimer <= 0) {
      EL.Minions.spawn(scene, s.spawnQueue.shift(), s.hpScale);
      s.spawnTimer = s.spawnInterval;
    }
    if (!s.spawnQueue.length && !s.minions.length) {
      const w = this.def(s.curWave);
      s.wavesDone = s.wavesDone || {};
      const first = !this.done(scene, s.curWave);
      s.wavesDone[s.curWave] = this.done(scene, s.curWave) + 1;
      s.phase = 'build';
      let msg = (w ? w.name : 'Wave') + ' cleared!';
      if (first) {
        const r = (w && w.reward) || { matter: 0, score: 0 };
        let gain;
        if (EL.Structures.gainMatter) gain = EL.Structures.gainMatter(scene, r.matter || 0);
        else {
          const cap = EL.Structures.matterCap ? EL.Structures.matterCap(scene) : Infinity;
          gain = Math.max(0, Math.min(r.matter || 0, cap - s.matter));
          s.matter += gain;
        }
        s.score += r.score || 0;
        s.cleared = (s.cleared || 0) + 1;
        msg += ' +' + gain + ' Matter';
        const names = (EL.STRUCTURE_ORDER || [])
          .filter(t => EL.STRUCTURES[t] && EL.STRUCTURES[t].unlock === s.cleared)
          .map(t => EL.STRUCTURES[t].name || t)
          .concat((EL.ELEMENT_ORDER || [])
            .filter(t => EL.ELEMENT_DEFS[t] && EL.ELEMENT_DEFS[t].unlock === s.cleared)
            .map(t => EL.ELEMENT_DEFS[t].name || t));
        if (names.length) msg += '\nUnlocked: ' + names.join(', ');
      } else {
        msg += '\nReplay — no reward';
      }
      EL.Hud.banner(scene, msg);
      this.refresh(scene);
      // after a first clear, move to the first uncleared available wave
      if (first) {
        const un = this.available(scene).find(x => !this.done(scene, x.id));
        if (un) s.waveId = un.id;
      }
    }
  }
};
