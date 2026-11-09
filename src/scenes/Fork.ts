import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { addPlayer, ysort } from '../systems/room';
import { setupCamera } from '../systems/display';
import { input, setPadVisible } from '../ui/controls';
import { playMusic, sfx } from '../systems/audio';
import { isDone, setCheckpoint } from '../systems/flags';
import {
  forkIntro, forkPrompt, forkLabels, forkClosedTag, forkClosed, forkGoA, forkGoB, forkBack,
} from '../data/story';

export interface ForkData { back?: boolean }

// 第五科分岔：巷口遇到鬧事大叔，問「要不要跟我走？」
// 選項看起來只是普通對話：「不用，謝謝」→ A 公文地獄（HallA）、「……哪條路？」→ B 夜間潛入（HallB）。
// 看完一個結局會被送回這裡（data.back），走過的選項會標「（已結案）」；兩個都看過就直接進真結局。
export class Fork extends Phaser.Scene {
  dlg!: Dialogue;
  private back = false;
  constructor() { super('Fork'); }
  init(d: ForkData) { this.back = !!d?.back; }

  create() {
    if (isDone('end.A') && isDone('end.B')) { this.scene.start('Finale'); return; }
    setupCamera(this);
    setPadVisible(false);
    playMusic('home');
    setCheckpoint('Fork');
    this.cameras.main.setBackgroundColor('#2a2f45');
    this.drawStreet();

    const player = addPlayer(this, 150, 142, 'right');
    ysort(player);
    this.add.ellipse(player.x, player.y - 1, 16, 5, 0x1b1f29, 0.28).setDepth(6);
    const uncle = this.add.image(W + 30, 158, 'uncle').setOrigin(0.5, 1)
      .setScale((this.textures.get('uncle').customData as any).scale ?? 1);
    ysort(uncle);

    this.dlg = new Dialogue(this);
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.input.keyboard!.on('keydown-SPACE', () => this.dlg.advance());
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });
    this.run(uncle);
  }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }

  private async run(uncle: Phaser.GameObjects.Image) {
    await new Promise(r => this.time.delayedCall(this.back ? 300 : 700, r));
    if (this.back) await this.dlg.run(forkBack.slice(0, 2));
    // 大叔從右邊晃進來
    sfx('select');
    await new Promise<void>(res => this.tweens.add({
      targets: uncle, x: 214, duration: 1100, ease: 'Sine.out', onUpdate: () => ysort(uncle), onComplete: () => res(),
    }));
    await this.dlg.run(this.back ? forkBack.slice(2) : forkIntro);

    const closed = [isDone('end.A'), isDone('end.B')];
    const labels = forkLabels.map((l, i) => closed[i] ? l + forkClosedTag : l);
    let i = 0;
    for (;;) {
      i = await this.dlg.choose(forkPrompt, labels.map(label => ({ label })), '大叔');
      if (!closed[i]) break;
      await this.dlg.run(forkClosed);
    }
    await this.dlg.run(i === 0 ? forkGoA : forkGoB);
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(i === 0 ? 'HallA' : 'HallB'));
  }

  // 黃昏的巷口：天空色帶、遠處樓房剪影、路燈、柏油路
  private drawStreet() {
    const g = this.add.graphics().setDepth(0);
    const bands = [0x2a2f45, 0x3a3a58, 0x54445f, 0x7a5565, 0xa06a6a];
    bands.forEach((c, i) => g.fillStyle(c).fillRect(0, i * 28, W, 30));
    // 遠景樓房
    const bx = [0, 52, 118, 176, 252, 316, 380, 436];
    bx.forEach((x, i) => {
      const w = 46 + ((i * 17) % 22), h = 70 + ((i * 29) % 46);
      g.fillStyle(0x1d2133).fillRect(x, 150 - h, w, h);
      for (let wy = 150 - h + 8; wy < 142; wy += 14)
        for (let wx = x + 6; wx < x + w - 8; wx += 12)
          if (((wx * 7 + wy * 3 + i) % 5) < 2) g.fillStyle(0xffd88a, 0.85).fillRect(wx, wy, 5, 7);
    });
    // 人行道與路面
    g.fillStyle(0x3b3f4c).fillRect(0, 150, W, 30);
    g.fillStyle(0x4a4f5e).fillRect(0, 150, W, 3);
    g.fillStyle(0x23262f).fillRect(0, 180, W, H - 180);
    for (let x = 10; x < W; x += 56) g.fillStyle(0x8a90a3, 0.55).fillRect(x, 238, 28, 3);
    // 路燈
    const lx = 96;
    g.fillStyle(0x15171f).fillRect(lx, 96, 4, 84).fillRect(lx - 2, 94, 14, 4);
    g.fillStyle(0xffe08a).fillRect(lx + 8, 98, 6, 4);
    this.add.image(lx + 11, 104, 'glow').setScale(5).setAlpha(0.35).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.85, 0.3);
  }
}
