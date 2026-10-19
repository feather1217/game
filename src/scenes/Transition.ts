import Phaser from 'phaser';
import { W } from '../config';
import { input, setPadVisible } from '../ui/controls';
import { setupCamera } from '../systems/display';
import { playMusic, sfx } from '../systems/audio';

export interface TransitionData {
  to: string;
  step: number;
  total: number;
  title: string;      // 蓋章字樣
  line: string;       // 受理科目
  nextLabel: string;  // 下一站
}

// 結算公文轉場：淡入公文 → 蓋章 → 等待 → 淡出到下一幕
export class Transition extends Phaser.Scene {
  private d!: TransitionData;
  constructor() { super('Transition'); }
  init(d: TransitionData) { this.d = d; }

  create() {
    const d = this.d, cx = W / 2;
    setupCamera(this);
    setPadVisible(false);
    playMusic('document');
    this.cameras.main.setBackgroundColor('#0b0c11');

    const panel = this.add.graphics();
    panel.fillStyle(0xf3f0e6, 1).fillRoundedRect(cx - 150, 54, 300, 150, 6);
    panel.lineStyle(2, 0x2a2e3b, 1).strokeRoundedRect(cx - 150, 54, 300, 150, 6);
    this.add.text(cx, 74, '退伍輔導局・評估進度表', { fontFamily: '"DotGothic16"', fontSize: '13px', color: '#20242e' }).setOrigin(0.5);
    this.add.text(cx, 96, '受理科目：' + d.line, { fontFamily: '"Noto Sans TC"', fontSize: '11px', color: '#3a3f4a' }).setOrigin(0.5);

    let blocks = '';
    for (let i = 0; i < d.total; i++) blocks += (i < d.step ? '■' : '□');
    this.add.text(cx, 120, blocks + '  ' + d.step + ' / ' + d.total, { fontFamily: '"DotGothic16"', fontSize: '15px', color: '#20242e' }).setOrigin(0.5);
    this.add.text(cx, 150, '下一站：' + d.nextLabel, { fontFamily: '"Noto Sans TC"', fontSize: '11px', color: '#3a3f4a' }).setOrigin(0.5);

    const stamp = this.add.text(cx + 78, 176, d.title || '受理', { fontFamily: '"DotGothic16"', fontSize: '16px', color: '#d6334b' })
      .setOrigin(0.5).setRotation(-0.18).setAlpha(0).setScale(2.4);
    this.tweens.add({
      targets: stamp, alpha: 1, scale: 1, duration: 220, ease: 'Back.out', delay: 420,
      onComplete: () => { sfx('stamp'); this.cameras.main.shake(90, 0.004); },
    });
    this.add.text(cx, 214, '（空白／A 繼續）', { fontFamily: '"Noto Sans TC"', fontSize: '9px', color: '#8a90a3' }).setOrigin(0.5);

    this.cameras.main.fadeIn(300, 0, 0, 0);

    let leaving = false;
    const go = () => {
      if (leaving) return;
      leaving = true;
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(d.to, d));
    };
    // scene.events 不會在場景重啟時清掉，要自己移除，否則第二次轉場會被上一次的監聽帶回舊目的地
    const onUpdate = () => { if (input.actOnce) { input.actOnce = false; go(); } };
    this.events.once('shutdown', () => this.events.off('update', onUpdate));
    this.time.delayedCall(700, () => {
      this.input.keyboard!.once('keydown-SPACE', go);
      this.input.once('pointerdown', go);
      this.events.on('update', onUpdate);
    });
  }
}
