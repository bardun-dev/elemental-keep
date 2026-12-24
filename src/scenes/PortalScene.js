// PortalScene.js — OWNER: lead (integrator)
// The secondary base behind the Elemental Portal (docs/DESIGN.md v63). It is a GameScene with its own state, its own
// Core (the Portal Core), build bar and limits (EL.PORTAL_BASE), and no waves, raids or research for now.
// GameScene launches it on the first visit; afterwards the two scenes sleep and wake in turn.
window.EL = window.EL || {};

EL.PortalScene = class extends EL.GameScene {
  constructor() { super('Portal'); }

  init(data) { this.home = data.home; }

  coreType() { return EL.PORTAL_BASE.core; }
  structureOrder() { return EL.PORTAL_BASE.structures; }
  elementOrder() { return EL.PORTAL_BASE.elements; }
  welcome() { return EL.PORTAL_BASE.name + '\nPress E to return to your main base'; }

  create() {
    this.groundTex = 'ground_portal';
    this.isPortal = true;
    super.create();
    const s = this.state;
    s.waveId = null;
    s.matter = EL.PORTAL_BASE.startMatter;
    s.power = EL.PORTAL_BASE.startPower;
    this.cameras.main.setBackgroundColor('#120c22');
  }

  portalReason() { return ''; }

  usePortal() {
    if (this.paused) return;
    this.state.pick = null; this.state.moving = null;
    this.scene.sleep();
    this.scene.wake('Game');
  }

  // The main base keeps producing while the player is here (it is always in its build phase then).
  tickOtherBase(dt) { if (this.home && this.home.state) EL.Structures.update(this.home, dt); }
  closePortalBase() { }

  toMenu() {
    this.scene.stop('Game');      // also stops this scene (GameScene.closePortalBase)
    this.scene.start('Title');
  }

  onKey(ev) {
    const k = ev.key.toLowerCase();
    if (!this.paused && (k === ' ' || k === 'n')) { this.say('No waves reach this base yet'); return; }
    super.onKey(ev);
  }

  openLodge() { this.say(this.livingLodge() ? 'Raids start from your main base' : "Build a Summoner's Lodge first"); }
  openResearch() { this.say('Research is done in your main base'); }
};
