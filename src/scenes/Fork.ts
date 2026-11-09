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
    playMusic('alley');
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

  // 巷口：底圖是 art/fork.ts 畫的（天空、樓群、店面、人行道、柏油路），這裡只加會動的東西
  private drawStreet() {
    this.add.image(0, 0, 'bg-fork').setOrigin(0).setScale(0.5).setDepth(0);
    // 星星偶爾閃
    for (let i = 0; i < 14; i++) {
      const s = this.add.rectangle(10 + ((i * 71) % (W - 20)), 4 + ((i * 37) % 70), 1, 1, 0xffffff, 0.9).setDepth(0.5);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 600 + (i % 5) * 350, yoyo: true, repeat: -1, delay: i * 130 });
    }
    // 路燈的光暈（會輕輕呼吸，偶爾閃一下）
    const lg = this.add.image(209, 80, 'glow').setScale(6).setAlpha(0.5).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: lg, alpha: 0.4, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: lg, alpha: 0.18, duration: 70, yoyo: true, repeat: -1, repeatDelay: 3200 });
    // 麵店紅燈籠、便利店的白光、麵店的熱氣
    const warm = this.add.image(60, 150, 'glow').setTint(0xf2c46a).setScale(7).setAlpha(0.28).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    const cool = this.add.image(440, 150, 'glow').setTint(0xcfe8ff).setScale(6).setAlpha(0.22).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: [warm, cool], alpha: '-=0.05', duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (let i = 0; i < 6; i++) {
      const st = this.add.rectangle(46 + i * 9, 144, 2, 2, 0xffffff, 0.3).setDepth(2);
      this.tweens.add({ targets: st, y: 120 - (i % 3) * 8, x: st.x + ((i % 2) ? 6 : -6), alpha: 0, duration: 2200 + i * 260, repeat: -1, delay: i * 380 });
    }
    // 霓虹直牌「退伍輔導局」：掛在中間大樓旁，偶爾閃壞
    const sx = 124, sy = 92;
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x0b0c14).fillRect(sx - 14, sy - 2, 28, 68).fillRect(sx - 1, sy + 66, 3, 12);
    g.fillStyle(0x1a2036).fillRect(sx - 12, sy, 24, 64);
    g.lineStyle(1, 0xe7bf55, 1).strokeRect(sx - 12, sy, 24, 64);
    const sign = this.add.text(sx, sy + 32, '退\n伍\n輔\n導\n局', { fontFamily: '"DotGothic16"', fontSize: '11px', color: '#ff8a9a', align: 'center', lineSpacing: -1 }).setOrigin(0.5).setDepth(3);
    const signGlow = this.add.image(sx, sy + 32, 'glow').setTint(0xff4d6a).setScale(5).setAlpha(0.45).setDepth(2).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: [sign, signGlow], alpha: { from: 1, to: 0.3 }, duration: 70, yoyo: true, repeat: -1, repeatDelay: 2100 });
    // 地面薄霧
    ([[0.05, 26000, 206], [0.035, 38000, 236]] as const).forEach(([a, dur, y], i) => {
      const fog = this.add.rectangle(-W, y, W * 3, 22, 0xc8d4ff, a).setOrigin(0).setDepth(3);
      this.tweens.add({ targets: fog, x: { from: -W * (1 + i * 0.3), to: -W * (0.1 + i * 0.3) }, duration: dur, repeat: -1 });
    });
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.95, 0.22);
  }
}
