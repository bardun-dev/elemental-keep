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
    s.waveStolen = 0;
    const sc = EL.Stars && EL.Stars.count ? EL.Stars.count(scene) : null;
    s.waveBase = typeof sc === 'number' ? sc : this.countedBuildings(scene).length;
    s.spawnQueue = this.buildQueue(w);
    s.spawnInterval = w.interval || 1500;
    s.hpScale = w.hpScale || 1;
    s.spawnTimer = 0;
    s.timeLeft = this.timeLimit();   // v55: 0 = no limit
    s.timeUp = false;
    s.wellTimer = 0;
    s.conduitTimer = 0;
    if (EL.Minions && EL.Minions.resetTraps) EL.Minions.resetTraps(scene);
    let msg = w.name + ' — ' + s.spawnQueue.length + ' minions';
    if (s.curReplay) msg += '\nReplay — no reward';
    EL.Hud.banner(scene, msg);
    if (EL.Summoner) EL.Summoner.startDefence(scene);
  },

  // v50: buildings that count for stars (Barriers and terrain tiles do not).
  countedBuildings(scene) {
    return (scene.state.structures || []).filter(b => b.kind !== 'block' && !b.dead);
  },

  // v55: wave time limit in ms of game time (0 = no limit).
  timeLimit() { return (EL.TIME_LIMITS && EL.TIME_LIMITS.wave) || 0; },

  // v55: every raider leaves at once: no score or kills; carried Matter goes back and is not stolen.
  retreat(scene) {
    const s = scene.state;
    for (const m of s.minions) {
      if (m.dead) continue;
      if (m.carry > 0) EL.Structures.gainMatter(scene, m.carry);
      m.carry = 0;
      m.dead = true;
      EL.Minions.cleanup(m);
    }
    s.minions.length = 0;
    s.spawnQueue = [];
  },

  // v83: nothing left to spawn and every living raider is a Symbiont Spring thrall for good (no boss): they all die (ordinary kills), so
  // the wave can end. A thrall golem's small ones are ordinary raiders: the wave then goes on. Never in a raid.
  releaseThralls(scene) {
    const s = scene.state;
    if (scene.isRaid || s.spawnQueue.length) return;
    const living = s.minions.filter(m => !m.dead);   // a copy: splitting adds to s.minions
    if (!living.length || !living.every(m => EL.Minions.isThrall(m) && m.hypnoT === Infinity)) return;
    for (const m of living) EL.Minions.kill(scene, m);
    s.minions = s.minions.filter(m => !m.dead);
  },

  call(scene) {
    if (scene.state.phase !== 'build') return;
    this.start(scene);
  },

  startEarly(scene) { this.call(scene); },

  update(scene, dt) {
    const s = scene.state;
    if (s.phase === 'build') { this.refresh(scene); return; }
    this.releaseThralls(scene);   // v83: before the clock, so a won wave isn't counted as out of time
    if (this.timeLimit() > 0) {
      s.timeLeft = Math.max(0, s.timeLeft - dt);
      if (s.timeLeft <= 0 && (s.spawnQueue.length || s.minions.some(m => !m.dead))) {
        s.timeUp = true;
        this.retreat(scene);   // the end condition below then runs as usual
      }
    }
    s.spawnTimer -= dt;
    if (s.spawnQueue.length && s.spawnTimer <= 0) {
      EL.Minions.spawn(scene, s.spawnQueue.shift(), s.hpScale);
      s.spawnTimer = s.spawnInterval;
    }
    const counted = this.countedBuildings(scene);
    const wrecked = counted.length > 0 && counted.every(b => b.dead || b.wrecked || b.floating);   // v69: Sky Cisterns alone can't hold a base
    if ((!s.spawnQueue.length && !s.minions.length) || wrecked) {
      const w = this.def(s.curWave);
      if (s.minions.length) {   // base fully wrecked: remove the remaining raiders cleanly
        for (const m of s.minions) { m.dead = true; if (m.carry > 0) m.carry = 0; if (EL.Minions.cleanup) EL.Minions.cleanup(m); }
        s.minions.length = 0;
      }
      s.spawnQueue = [];
      if (EL.Minions.clearMeteors) EL.Minions.clearMeteors(scene);   // v77: nothing lands after the wave
      let stars = 1, res = null;
      if (EL.Stars && EL.Stars.waveStars) {
        stars = EL.Stars.waveStars(scene);
        if (stars && typeof stars === 'object') stars = Array.isArray(stars.stars) ? stars.stars.filter(Boolean).length : (stars.count || 0);
        if (EL.Stars.award) res = EL.Stars.award(scene, 'wave', s.curWave, stars, (w && w.reward) || { matter: 0, score: 0 });
      }
      if (stars <= 0) {
        s.phase = 'build';
        if (scene.endGame) scene.endGame();
        return;
      }
      s.wavesDone = s.wavesDone || {};
      const first = !this.done(scene, s.curWave);
      s.wavesDone[s.curWave] = this.done(scene, s.curWave) + 1;
      s.phase = 'build';
      let msg = (w ? w.name : 'Wave') + ' cleared!';
      if (res) {
        msg = (w ? w.name : 'Wave') + (res.rewardText ? ': ' + res.rewardText : '');   // v50 (lead): the panel draws stars and trophy
        if (first) {
          s.cleared = (s.cleared || 0) + 1;
          const names = (EL.STRUCTURE_ORDER || [])
            .filter(t => EL.STRUCTURES[t] && EL.STRUCTURES[t].unlock === s.cleared)
            .map(t => EL.STRUCTURES[t].name || t)
            .concat((EL.ELEMENT_ORDER || [])
              .filter(t => EL.ELEMENT_DEFS[t] && EL.ELEMENT_DEFS[t].unlock === s.cleared)
              .map(t => EL.ELEMENT_DEFS[t].name || t));
          if (names.length) msg += '\nUnlocked: ' + names.join(', ');
        }
      } else if (first) {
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
      if (s.timeUp) msg += "\nTime's up: the raiders retreat";
      if (res && EL.Hud.waveResult) EL.Hud.waveResult(scene, res.stars, msg); else EL.Hud.banner(scene, msg);   // v50 (lead): stars panel
      this.refresh(scene);
      // after a first clear, move to the first uncleared available wave
      if (first) {
        const un = this.available(scene).find(x => !this.done(scene, x.id));
        if (un) s.waveId = un.id;
      }
    }
  }
};
