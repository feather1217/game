import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { setupCamera } from '../systems/display';
import { input, setPadVisible } from '../ui/controls';
import { playMusic, sfx } from '../systems/audio';
import { markDone, setCheckpoint } from '../systems/flags';
import { award, bookEvent } from '../systems/book';
import { punish } from '../ui/punishWheel';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { QUIZ, PASS_SCORE, QUIZ_TIME_MS } from '../data/quiz';
import { quizIntro, quizPass, quizPerfect, quizFail, quizFailAfter, quizAsk, quizTimeout, quizReviewAsk, quizReviewOptions, quizReviewUi, ch4End, FORK_TRANSITION } from '../data/story';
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
    playMusic('quiz');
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
    const picks: number[] = [];   // 每題的作答（-1＝超時），回顧用
    for (let i = 0; i < QUIZ.length; i++) {
      const q = QUIZ[i];
      // 附圖直接畫在視訊畫面裡、小記右邊（Boot 已預先載入），選項在下方，兩邊同時看得到
      const pic = q.img ? this.showPic(i, q.img) : undefined;
      const pick = await this.dlg.choose(quizAsk(i + 1, QUIZ.length, q.q), q.options.map(label => ({ label })), '小記（視訊）', QUIZ_TIME_MS);
      pic?.forEach(o => o.destroy());
      picks.push(pick);
      if (pick === q.answer) score++;
      if (pick === -1) { sfx('wrong'); await this.dlg.run(quizTimeout); continue; }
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
    setCheckpoint('Fork');   // 第四科已完成：此後重新整理直接回第五科分岔（不留在 Home 卡住）
    award('ch4');
    bookEvent('ch4');
    await this.dlg.run(ch4End);
    // 電視關掉前：可選的答題回顧（唯讀，不影響成績、成就、轉盤）
    const want = await this.dlg.choose(quizReviewAsk, quizReviewOptions.map(label => ({ label })), '小記（視訊）');
    if (want === 0) await this.review(picks, score);
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Transition', FORK_TRANSITION));
  }

  // 題目附圖：小記右邊的框（x 184～434、y 32～136；下方留給對話框的選項），依比例縮放
  private showPic(i: number, url: string) {
    const key = 'quiz-' + url;
    if (!this.textures.exists(key)) return undefined;
    const bx = 184, by = 32, bw = 250, bh = 104;
    const frame = this.add.rectangle(bx + bw / 2, by + bh / 2, bw + 4, bh + 4, 0x0b1422).setStrokeStyle(1, 0x3a4256).setDepth(6);
    const img = this.add.image(bx + bw / 2, by + bh / 2, key).setDepth(7);
    img.setScale(Math.min(bw / img.width, bh / img.height));
    return [frame, img];
  }

  // 答題回顧：在電視螢幕內（x 44～436、y 28～184）一題一頁，最後一頁總結。← → ／ 點按鈕翻頁，最後「繼續」離開。
  private review(picks: number[], score: number): Promise<void> {
    return new Promise(resolve => {
      const SX = 44, SY = 28, SW = 392, SH = 156, PAD = 8;
      const U = quizReviewUi, total = QUIZ.length, pages = total + 1;
      const dot = '"DotGothic16"', body = '"Noto Sans TC"';
      const layer = this.add.container(0, 0).setDepth(20);
      const bg = this.add.rectangle(SX, SY, SW, SH, 0x0e1a2c).setOrigin(0, 0);
      const bar = this.add.rectangle(SX, SY, SW, 16, 0x16283f).setOrigin(0, 0);
      layer.add([bg, bar]);
      const dyn: Phaser.GameObjects.GameObject[] = [];   // 換頁時清掉的內容
      const txt = (x: number, y: number, s: string, size: number, color: string, w = 0, font = body, ox = 0) => {
        const t = this.add.text(x, y, s, { fontFamily: font, fontSize: size + 'px', color, lineSpacing: 2,
          wordWrap: w ? { width: w, useAdvancedWrap: true } : undefined }).setOrigin(ox, 0);
        layer.add(t); return t;
      };
      const btn = (x: number, ox: number, label: string, fn: () => void) => {
        const b = this.add.text(x, SY + SH - 4, label, { fontFamily: dot, fontSize: '9px', color: '#f5e6b0', backgroundColor: '#1f2a42', padding: { x: 6, y: 3 } })
          .setOrigin(ox, 1).setInteractive({ useHandCursor: true });
        b.on('pointerdown', fn); layer.add(b); return b;
      };
      let page = 0, finished = false;
      const prevB = btn(SX + PAD, 0, U.prev, () => go(-1));
      const nextB = btn(SX + SW - PAD, 1, U.next, () => go(1));
      txt(SX + SW / 2, SY + SH - 16, U.hint, 7, '#5a6a88', 0, dot, 0.5);

      const render = () => {
        dyn.forEach(o => o.destroy()); dyn.length = 0;
        const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { dyn.push(o); return o; };
        prevB.setVisible(page > 0);
        nextB.setText(page === pages - 1 ? U.done : U.next);
        if (page < total) {
          const q = QUIZ[page], pick = picks[page] ?? -1, ok = pick === q.answer;
          add(txt(SX + PAD, SY + 3, U.head(page + 1, total), 9, '#aed4ff', 0, dot));
          add(txt(SX + SW - PAD, SY + 3, pick === -1 ? U.timeout : ok ? U.ok : U.bad, 9, ok ? '#7be495' : '#ff6b7a', 0, dot, 1));
          const pic = q.img ? `quiz-${q.img}` : '';
          const hasPic = !!pic && this.textures.exists(pic);
          const IW = 132, IH = 84, tw = hasPic ? SW - PAD * 3 - IW : SW - PAD * 2;   // 有圖：文字欄縮窄，圖放右側，不互蓋
          const tx = SX + PAD;
          if (hasPic) {
            const ix = SX + SW - PAD - IW, iy = SY + 22;
            // 注意：Container.add() 回傳的是容器本身，不能包在 add() 裡（否則換頁時整個 layer 會被一起銷毀）
            const frame = add(this.add.rectangle(ix, iy, IW, IH, 0x0b1422).setOrigin(0, 0).setStrokeStyle(1, 0x3a4256));
            const img = add(this.add.image(ix + IW / 2, iy + IH / 2, pic));
            img.setScale(Math.min((IW - 4) / img.width, (IH - 4) / img.height));
            layer.add([frame, img]);
          }
          let y = SY + 22;
          const qt = add(txt(tx, y, q.q, 9, '#e8ecf8', tw)) as Phaser.GameObjects.Text; y += qt.height + 6;
          const mine = add(txt(tx, y, U.yours + (pick === -1 ? U.none : q.options[pick]), 9, ok ? '#7be495' : '#ff6b7a', tw)) as Phaser.GameObjects.Text; y += mine.height + 4;
          if (!ok) add(txt(tx, y, U.answer + q.options[q.answer], 9, '#7be495', tw));
        } else {
          const pass = score >= PASS_SCORE;
          add(txt(SX + PAD, SY + 3, U.summary, 9, '#aed4ff', 0, dot));
          add(txt(SX + SW / 2, SY + 40, U.score(score, total), 28, pass ? '#7be495' : '#ff6b7a', 0, dot, 0.5));
          add(txt(SX + SW / 2, SY + 82, pass ? U.pass(PASS_SCORE) : U.fail(PASS_SCORE), 11, '#e8ecf8', 0, dot, 0.5));
        }
      };
      const go = (d: number) => {
        if (finished) return;
        if (d > 0 && page === pages - 1) { finish(); return; }
        const n = Math.max(0, Math.min(pages - 1, page + d));
        if (n !== page) { page = n; sfx('select'); render(); }
      };
      const kb = this.input.keyboard!;
      const onLeft = () => go(-1), onRight = () => go(1), onEnter = () => { if (page === pages - 1) finish(); else go(1); };
      kb.on('keydown-LEFT', onLeft); kb.on('keydown-RIGHT', onRight);
      kb.on('keydown-ENTER', onEnter); kb.on('keydown-SPACE', onEnter);
      const finish = () => {
        if (finished) return;
        finished = true;
        kb.off('keydown-LEFT', onLeft); kb.off('keydown-RIGHT', onRight);
        kb.off('keydown-ENTER', onEnter); kb.off('keydown-SPACE', onEnter);
        sfx('stamp');
        layer.destroy();
        resolve();
      };
      render();
    });
  }

  private sleep(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, r)); }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }
}
