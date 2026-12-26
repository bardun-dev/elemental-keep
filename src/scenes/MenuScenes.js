// MenuScenes.js — OWNER: ui-engineer
// Boot (bakes textures), Title and Game Over screens.
window.EL = window.EL || {};

(function () {
  const txt = (scene, x, y, str, size, color, bold) => scene.add.text(x, y, str, {
    fontFamily: EL.FONT, fontSize: size + 'px', color: color || '#ffffff', align: 'center',
    fontStyle: bold ? 'bold' : 'normal', stroke: '#0b0d16', strokeThickness: bold ? 6 : 3
  }).setOrigin(0.5);

  // Tiled meadow background with a dark veil, shared by the menu screens.
  function backdrop(scene) {
    for (let r = 0; r < 16; r++) for (let c = 0; c < 22; c++) {
      scene.add.image(c * EL.TILE, r * EL.TILE, 'tile' + ((r + c) % 2)).setOrigin(0);
    }
    const g = scene.add.graphics();
    g.fillStyle(0x0b0d1a, 0.72); g.fillRect(0, 0, EL.W, EL.H);
  }

  // Any key or tap calls fn once, after a short delay so a held key doesn't skip the screen.
  function onAnyInput(scene, fn, delay) {
    let done = false;
    const go = () => { if (done) return; done = true; fn(); };
    scene.time.delayedCall(delay, () => {
      scene.input.keyboard.once('keydown', go);
      scene.input.once('pointerdown', go);
    });
  }

  function blink(scene, t) {
    scene.tweens.add({ targets: t, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
  }

  EL.BootScene = class extends Phaser.Scene {
    constructor() { super('Boot'); }
    create() {
      EL.makeTextures(this);
      EL.Tech && EL.Tech.registerAll && EL.Tech.registerAll(this);
      this.scene.start('Title');
    }
  };

  EL.TitleScene = class extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      backdrop(this);
      const save = EL.Save.load();

      // the Core with the five elements orbiting it
      this.add.image(EL.W / 2, 268, 'core').setScale(0.8);
      this.orbs = EL.ELEMENTS.map(el => this.add.image(0, 0, 'tower_' + el).setScale(1.1));
      this.spin = 0;

      txt(this, EL.W / 2, 92, 'ELEMENTAL KEEP', 76, '#ffffff', true);
      txt(this, EL.W / 2, 150, 'Build a base of elemental towers. Hold the Core against the raiders.', 20, '#c9d0ee');

      txt(this, EL.W / 2, 446,
        'Elements cost Elemental Power (EP) and are infused into Mage Towers. Structures cost Elemental Matter (EM).\n' +
        'Level 2 of the Core is bought with Matter: select the Core, press Upgrade and add an element to set its type.\n' +
        'A Mage Tower only fires a weak bolt until you infuse it with an element.\n' +
        'Combine elements on towers or on map tiles (Fire + Water = Steam).\n' +
        'Minions attack only when YOU call a wave (Space). Pick which wave with N or the Next wave button.\n' +
        'Waves are an auto-battle: build between waves. V moves the selected structure or tile.\n' +
        'Build a Summoner\'s Lodge to command your own minions: they defend, and you can raid other bases.', 18, '#e8ecff');
      const nS = (EL.STRUCTURE_ORDER || []).length, nE = (EL.ELEMENT_ORDER || EL.ELEMENTS).length;
      txt(this, EL.W / 2, 556,
        'Keys 1-9, 0, K, O pick a structure or element  •  Q clears the pick  •  Click / Enter: build, infuse or select\n' +
        'U: upgrade  •  X: sell  •  V: move  •  N: next wave  •  Space: call wave  •  B: recipes  •  E: Portal  •  P: pause  •  M: menu\n' +
        'Arrows / WASD: move cursor  •  Wheel or +/- zoom, drag to pan, H centres on the Core  •  C: Crafter', 16, '#9aa3c7');

      // main menu buttons (tap or key)
      const mkBtn = (x, label, fn) => {
        const bg = this.add.image(x, 636, 'btnWave').setDisplaySize(250, 52).setInteractive({ useHandCursor: true });
        const t = txt(this, x, 636, label, 24, '#ffffff', true);
        bg.on('pointerdown', (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); fn(); });
        return bg;
      };
      let started = false;
      const goTo = key => { if (started) return; started = true; this.scene.start(key); };
      mkBtn(EL.W / 2 - 150, 'Play [Enter]', () => goTo('Game'));
      mkBtn(EL.W / 2 + 150, 'Dev Mode [D]', () => goTo('Dev'));
      this.input.keyboard.on('keydown', ev => {
        const k = (ev.key || '').toLowerCase();
        if (k === 'enter' || k === '1') goTo('Game');
        else if (k === 'd' || k === '2') goTo('Dev');
      });
      if (save.best > 0) txt(this, EL.W / 2, 706, 'Best score ' + save.best + '   •   Best wave ' + save.bestWave, 18, '#9aa3c7');
    }
    update(t, dt) {
      this.spin += dt / 2400;
      this.orbs.forEach((o, i) => {
        const a = this.spin + i * Math.PI * 2 / 5;
        o.setPosition(EL.W / 2 + Math.cos(a) * 250, 268 + Math.sin(a) * 62).setDepth(Math.sin(a));
      });
    }
  };

  EL.GameOverScene = class extends Phaser.Scene {
    constructor() { super('GameOver'); }
    create(data) {
      backdrop(this);
      const { data: save, newBest } = EL.Save.recordGame(data.score, data.wave, data.kills);
      txt(this, EL.W / 2, 170, 'THE CORE HAS FALLEN', 64, '#ff7a5a', true);
      txt(this, EL.W / 2, 280, 'Score ' + data.score, 48, '#ffffff', true);
      txt(this, EL.W / 2, 345, 'You held until wave ' + data.wave + '   •   ' + data.kills + ' minions defeated', 22, '#c9d0ee');
      if (newBest) {
        const nb = txt(this, EL.W / 2, 410, 'New best score!', 30, '#ffd34d', true);
        this.tweens.add({ targets: nb, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
      } else {
        txt(this, EL.W / 2, 410, 'Best score ' + save.best, 24, '#9aa3c7');
      }
      txt(this, EL.W / 2, 470, 'Games played ' + save.games + '   •   Best wave ' + save.bestWave, 18, '#9aa3c7');
      const again = txt(this, EL.W / 2, 590, 'Press any key or tap to play again', 30, '#ffd34d', true);
      blink(this, again);
      onAnyInput(this, () => this.scene.start('Game'), 700);
    }
  };
})();
