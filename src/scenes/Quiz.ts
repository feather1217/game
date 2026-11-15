import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { setupCamera } from '../systems/display';
import { input, setPadVisible } from '../ui/controls';
import { playMusic, sfx } from '../systems/audio';
import { markDone, setCheckpoint } from '../systems/flags';
import { award, bookEvent } from '../systems/book';
import { showViewer } from '../ui/viewer';
import { punish } from '../ui/punishWheel';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { QUIZ, PASS_SCORE } from '../data/quiz';
import { quizIntro, quizPass, quizPerfect, quizFail, quizFailAfter, quizAsk, ch4End, FORK_TRANSITION } from '../data/story';
import type { Line } from '../systems/dialogue';

// 第四科・結訓筆試：客廳電視上，小記視訊出 10 題選擇題（題目在 data/quiz.ts）。答對 7 題及格；
// 不及格不重考：小記宣布贊助者簽了《補考免除同意書》→ 懲罰轉盤一次 → 視同通過（成就「靠關係過關」）。
// 結束後蓋章轉場到第五科（FORK_TRANSITION）。
export class Quiz extends Phaser.Scene {
  dlg!: Dialogue;
  private screen!: Phaser.GameObjects.Graphics;
  private noise: Phaser.GameObjects.Rectangle[] = [];
  private tag!: Phaser.GameObjects.Text;
  constructor() { super('Quiz'); }

  create() {
    setupCamera(this);
    setPadVisible(false);
    playMusic('bureau');
    setCheckpoint('Home');
    this.cameras.main.setBackgroundColor('#0a0805');
    this.drawTv();
    this.dlg = new Dialogue(this);
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.input.keyboard!.on('keydown-SPACE', () => this.dlg.advance());
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });
    this.run();
  }

  // 一台大電視：黑色邊框、螢幕上有掃描線和雜訊，小記在畫面裡
  private drawTv() {
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0x1a1410).fillRect(0, 0, W, H);
    g.fillStyle(0x2a1d14).fillRect(0, 196, W, 74);
    g.fillStyle(0x0d0a08).fillRoundedRect(30, 14, 420, 188, 10);
    g.fillStyle(0x23272f).fillRoundedRect(34, 18, 412, 180, 8);
    g.fillStyle(0x05080e).fillRoundedRect(42, 26, 396, 160, 4);
    g.fillStyle(0x3a4256).fillRect(230, 198, 20, 8).fillRect(210, 206, 60, 4);
    g.fillStyle(0xd6334b).fillRect(428, 192, 4, 3);
    // 螢幕底色：冷藍
    this.screen = this.add.graphics().setDepth(2);
    this.screen.fillStyle(0x0e1a2c).fillRect(44, 28, 392, 156);
    this.screen.fillStyle(0x16283f).fillRect(44, 28, 392, 24);
    this.screen.fillStyle(0x0b1422).fillRect(44, 150, 392, 34);
    // 小記（視訊畫面左側，放大）
    const clerk = this.add.sprite(110, 150, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale((CLERK_SHEET.scale ?? 1) * 2.4).setOrigin(0.5, 1).setDepth(3);
    this.tweens.add({ targets: clerk, scaleY: clerk.scaleY * 1.02, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tag = this.add.text(52, 34, '● 視訊中　小記（結訓筆試）', { fontFamily: '"DotGothic16"', fontSize: '8px', color: '#ff8a9a' }).setDepth(4);
    this.tweens.add({ targets: this.tag, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    // 掃描線
    const lines = this.add.graphics().setDepth(5);
    for (let y = 28; y < 184; y += 3) lines.fillStyle(0x000000, 0.18).fillRect(44, y, 392, 1);
    // 雜訊與螢幕反光
    for (let i = 0; i < 26; i++) {
      const n = this.add.rectangle(46 + Math.random() * 388, 30 + Math.random() * 152, 2 + Math.random() * 6, 1, 0xaed4ff, 0.18).setDepth(5);
      this.noise.push(n);
    }
    this.time.addEvent({ delay: 90, loop: true, callback: () => this.noise.forEach(n => { n.setPosition(46 + Math.random() * 388, 30 + Math.random() * 152).setAlpha(Math.random() * 0.25); }) });
    g.fillStyle(0xffffff, 0.04).fillTriangle(44, 28, 220, 28, 44, 130);
    // 桌上的小東西：遙控器
    g.fillStyle(0xf2f4f8).fillRect(60, 214, 6, 28).fillStyle(0x7fd4ff).fillRect(61, 218, 4, 4);
    this.add.rectangle(W / 2, H / 2, W, H, 0xff9a3c, 0.04).setDepth(40);
  }

  private async run() {
    await this.sleep(800);
    await this.dlg.run(quizIntro);
    let score = 0;
    for (let i = 0; i < QUIZ.length; i++) {
      const q = QUIZ[i];
      if (q.img) await showViewer({ title: q.imgTitle ?? `第 ${i + 1} 題附圖`, image: q.img, placeholder: '【題目附圖】' });
      const pick = await this.dlg.choose(quizAsk(i + 1, QUIZ.length, q.q), q.options.map(label => ({ label })), '小記（視訊）');
      if (pick === q.answer) score++;
      sfx('select');
      const reply = q.reply?.[pick];
      if (reply) await this.dlg.run([{ who: '小記（視訊）', text: reply }]);
    }
    const fill = (ls: Line[]) => ls.map(l => ({ ...l, text: l.text.replace('{score}', String(score)) }));
    if (score >= PASS_SCORE) {
      sfx('correct');
      await this.dlg.run(fill(quizPass));
      if (score === QUIZ.length) { award('perfect'); await this.dlg.run(quizPerfect); }
    } else {
      sfx('wrong');
      await this.dlg.run(fill(quizFail));
      award('borrow');
      await punish();
      await this.dlg.run(quizFailAfter);
    }
    markDone('ch4');
    award('ch4');
    bookEvent('ch4');
    await this.dlg.run(ch4End);
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Transition', FORK_TRANSITION));
  }

  private sleep(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, r)); }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }
}
