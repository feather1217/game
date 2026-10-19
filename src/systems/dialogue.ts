import Phaser from 'phaser';
import { W, H } from '../config';

export interface Line { who?: string; text: string; }
export interface Choice { label: string; }

// 底部對話框：打字機、點擊／空白鍵前進、支援選擇題
export class Dialogue {
  s: Phaser.Scene;
  active = false;
  typing = false;
  private g: Phaser.GameObjects.Graphics;
  private name: Phaser.GameObjects.Text;
  private body: Phaser.GameObjects.Text;
  private tip: Phaser.GameObjects.Text;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private tw?: Phaser.Time.TimerEvent;
  private fullText = '';
  private advanceCb?: () => void;

  constructor(scene: Phaser.Scene) {
    this.s = scene;
    this.g = scene.add.graphics().setDepth(50).setScrollFactor(0);
    this.name = scene.add.text(0, 0, '', { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#ffd36b' }).setDepth(51).setScrollFactor(0);
    this.body = scene.add.text(0, 0, '', { fontFamily: '"Noto Sans TC"', fontSize: '12px', color: '#e8eaf0', wordWrap: { width: W - 48 }, lineSpacing: 4 }).setDepth(51).setScrollFactor(0);
    this.tip = scene.add.text(0, 0, '▸ 空白／A 繼續', { fontFamily: '"Noto Sans TC"', fontSize: '9px', color: '#8a90a3' }).setDepth(51).setScrollFactor(0);
    this.hideAll();
  }

  private hideAll() {
    this.g.clear();
    this.name.setVisible(false); this.body.setVisible(false); this.tip.setVisible(false);
    this.clearChoices();
  }
  private clearChoices() { this.choiceTexts.forEach(t => t.destroy()); this.choiceTexts = []; }

  private panel() {
    const x = 16, y = H - 86, w = W - 32, h = 72;
    this.g.clear();
    this.g.fillStyle(0x15171f, 0.96).fillRoundedRect(x, y, w, h, 6);
    this.g.lineStyle(1, 0x2a2e3b, 1).strokeRoundedRect(x, y, w, h, 6);
    return { x, y, w, h };
  }

  run(lines: Line[]): Promise<void> {
    return new Promise(res => {
      this.active = true;
      let i = -1;
      const next = () => {
        i++;
        if (i >= lines.length) { this.hideAll(); this.active = false; res(); return; }
        this.show(lines[i]);
      };
      this.advanceCb = next;
      next();
    });
  }

  private show(line: Line) {
    const p = this.panel();
    this.fullText = line.text;
    this.name.setText(line.who || '').setPosition(p.x + 12, p.y + 8).setVisible(!!line.who);
    this.body.setText('').setPosition(p.x + 12, p.y + (line.who ? 26 : 14)).setVisible(true);
    this.tip.setPosition(p.x + p.w - 96, p.y + p.h - 16).setVisible(false);
    let n = 0; this.typing = true;
    this.tw?.remove();
    this.tw = this.s.time.addEvent({
      delay: 18, loop: true, callback: () => {
        n++; this.body.setText(this.fullText.slice(0, n));
        if (n >= this.fullText.length) { this.tw?.remove(); this.typing = false; this.tip.setVisible(true); }
      },
    });
  }

  advance() {
    if (!this.active) return;
    if (this.typing) { this.tw?.remove(); this.typing = false; this.body.setText(this.fullText); this.tip.setVisible(true); return; }
    this.advanceCb?.();
  }

  // 選擇題：回傳所選 index
  choose(prompt: string, options: Choice[]): Promise<number> {
    return new Promise(res => {
      this.active = true;
      const p = this.panel();
      this.name.setText('小記').setPosition(p.x + 12, p.y + 8).setVisible(true);
      this.body.setText(prompt).setPosition(p.x + 12, p.y + 26).setVisible(true);
      this.tip.setVisible(false);
      this.clearChoices();
      options.forEach((o, idx) => {
        const ty = p.y + 40 + idx * 14;
        const t = this.s.add.text(p.x + 16, ty, (idx + 1) + '. ' + o.label,
          { fontFamily: '"Noto Sans TC"', fontSize: '11px', color: '#cfd3e0' })
          .setDepth(52).setScrollFactor(0).setInteractive({ useHandCursor: true });
        t.on('pointerover', () => t.setColor('#ffd36b'));
        t.on('pointerout', () => t.setColor('#cfd3e0'));
        t.on('pointerdown', () => { this.clearChoices(); this.hideAll(); this.active = false; res(idx); });
        this.choiceTexts.push(t);
      });
    });
  }
}
