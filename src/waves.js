// waves.js — OWNER: enemy-engineer
// The build / wave cycle and what each wave contains.
window.EL = window.EL || {};

EL.Waves = {
  // Build the list of enemy types for wave n.
  compose(n) {
    const W = EL.WAVES;
    const pool = Object.keys(W.unlock).filter(t => n >= W.unlock[t]);
    const count = W.baseCount + n * W.perWave;
    // Every third wave is themed: half its troops share one element.
    const theme = n % 3 === 0 ? Phaser.Utils.Array.GetRandom(pool) : null;
    const queue = [];
    for (let i = 0; i < count; i++) {
      queue.push(theme && i % 2 === 0 ? theme : Phaser.Utils.Array.GetRandom(pool));
    }
    if (n % W.bossEvery === 0) for (let k = 0; k < n / W.bossEvery; k++) queue.push('wraith');
    return {
      queue, theme,
      hpScale: 1 + (n - 1) * W.hpGrowth,
      interval: Math.max(W.intervalMin, W.intervalStart - n * W.intervalStep)
    };
  },

  start(scene) {
    const s = scene.state;
    if (s.phase !== 'build') return;
    s.wave += 1;
    const w = this.compose(s.wave);
    s.phase = 'wave';
    s.spawnQueue = w.queue;
    s.spawnInterval = w.interval;
    s.hpScale = w.hpScale;
    s.spawnTimer = 0;
    s.wellTimer = 0;
    let msg = 'Wave ' + s.wave + ' — ' + w.queue.length + ' minions';
    if (w.theme) msg += ' — ' + EL.ELEMENT_NAMES[EL.MINIONS[w.theme].element] + ' surge!';
    if (w.queue.includes('wraith')) msg += '  An Aether Wraith comes!';
    EL.Hud.banner(scene, msg);
  },

  // Space / "Call wave" button: the build phase lasts until the player calls the wave.
  call(scene) {
    if (scene.state.phase !== 'build') return;
    this.start(scene);
  },

  startEarly(scene) { this.call(scene); },

  update(scene, dt) {
    const s = scene.state;
    if (s.phase === 'build') return;
    s.spawnTimer -= dt;
    if (s.spawnQueue.length && s.spawnTimer <= 0) {
      EL.Minions.spawn(scene, s.spawnQueue.shift(), s.hpScale);
      s.spawnTimer = s.spawnInterval;
    }
    if (!s.spawnQueue.length && !s.minions.length) {
      const bonus = EL.WAVE_BONUS(s.wave);
      s.power += bonus;
      s.score += EL.WAVE_SCORE(s.wave);
      s.phase = 'build';
      s.cleared = (s.cleared || 0) + 1;
      let msg = 'Wave ' + s.wave + ' cleared! +' + bonus + ' Power';
      const names = (EL.STRUCTURE_ORDER || [])
        .filter(t => EL.STRUCTURES[t] && EL.STRUCTURES[t].unlock === s.cleared)
        .map(t => EL.STRUCTURES[t].name || t)
        .concat((EL.ELEMENT_ORDER || [])
          .filter(t => EL.ELEMENT_DEFS[t] && EL.ELEMENT_DEFS[t].unlock === s.cleared)
          .map(t => EL.ELEMENT_DEFS[t].name || t));
      if (names.length) msg += '\nUnlocked: ' + names.join(', ');
      EL.Hud.banner(scene, msg);
    }
  }
};
