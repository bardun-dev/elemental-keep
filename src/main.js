// main.js — OWNER: lead (integrator)
// Creates the Phaser game. Loaded last.
window.EL = window.EL || {};

EL.game = new Phaser.Game({
  type: Phaser.AUTO,
  width: EL.W,
  height: EL.H,
  parent: 'game',
  backgroundColor: '#0d1020',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [EL.BootScene, EL.TitleScene, EL.GameScene, EL.PortalScene, EL.GameOverScene, EL.DevScene, EL.LodgeScene, EL.RecipeScene, EL.RaidScene].concat(EL.ResearchScene ? [EL.ResearchScene] : [])
});
