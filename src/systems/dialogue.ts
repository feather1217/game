import Phaser from 'phaser';
import { W, H } from '../config';
import { input } from '../ui/controls';
import { playerName } from './flags';
import { sfx } from './audio';

// 台詞裡的 {name} 換成玩家填的名字
const fill = (s: string) => s.replace(/\{name\}/g, playerName());

// 中文斷行。Phaser 內建只在空白處換行，中文整句沒空白就會爆出框外，所以自己斷：
// 逐字斷、英數單字（Wii、commit、0.5mm）不拆開、標點不放行首（避頭）、開括號不留行尾（避尾）。
const NO_START = '，。、！？；：」』）〕】…—～,.!?;:)]}%';
const NO_END = '「『（〔【([{';
const HANG = 14; // 避頭標點允許超出的寬度，wrap 寬度要先扣掉
let measureCtx: CanvasRenderingContext2D | null = null;

function wrapText(text: string, maxW: number, font: string) {
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = font;
  const width = (s: string) => measureCtx!.measureText(s).width;
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const tokens = para.match(/[A-Za-z0-9_\-/.@#'’]+|\s+|./gu) ?? [];
    let line = '';
    for (const tk of tokens) {
      if (!line || width(line + tk) <= maxW || /^\s+$/.test(tk) || NO_START.includes(tk[0])) { line += tk; continue; }
      let carry = '';
      while (line.length > 1 && NO_END.includes(line[line.length - 1])) { carry = line.slice(-1) + carry; line = line.slice(0, -1); }
      out.push(line.trimEnd());
      line = carry + tk;
    }
    out.push(line.trimEnd());
  }
  return out.join('\n');
}

export interface Line { who?: string; text: string; }
export interface Choice { label: string; }

// 底部對話框：打字機、點擊／空白鍵前進、支援選擇題
export class Dialogue {
  s: Phaser.Scene;
  active = false;
  typing = false;
  private choosing = false;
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
    this.body = scene.add.text(0, 0, '', { fontFamily: '"Noto Sans TC"', fontSize: '12px', color: '#e8eaf0', lineSpacing: 4 }).setDepth(51).setScrollFactor(0);
    this.tip = scene.add.text(0, 0, '▸ 空白／A 繼續', { fontFamily: '"Noto Sans TC"', fontSize: '9px', color: '#8a90a3' }).setDepth(51).setScrollFactor(0);
    this.hideAll();
  }

  private hideAll() {
    this.g.clear();
    this.name.setVisible(false); this.body.setVisible(false); this.tip.setVisible(false);
    this.clearChoices();
  }
  private clearChoices() { this.choiceTexts.forEach(t => t.destroy()); this.choiceTexts = []; }

  private panel(h = 72) {
    const x = 16, y = H - 14 - h, w = W - 32;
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

  // 依框內可用寬度預先斷好行；打字機逐字顯示時才不會中途跳行
  private wrap(s: string) {
    return wrapText(fill(s), W - 32 - 24 - HANG, (this.body.style as any)._font);
  }

  private show(line: Line) {
    this.fullText = this.wrap(line.text);
    const top = line.who ? 26 : 14;
    const bodyH = this.body.setText(this.fullText).height;  // 先量全文高度，框跟著長高
    const p = this.panel(Math.max(72, top + bodyH + 18));
    this.name.setText(fill(line.who || '')).setPosition(p.x + 12, p.y + 8).setVisible(!!line.who);
    this.body.setText('').setPosition(p.x + 12, p.y + top).setVisible(true);
    this.tip.setPosition(p.x + p.w - 96, p.y + p.h - 16).setVisible(false);
    let n = 0; this.typing = true;
    this.tw?.remove();
    this.tw = this.s.time.addEvent({
      delay: 18, loop: true, callback: () => {
        n++; this.body.setText(this.fullText.slice(0, n));
        if (n % 2 === 0 && !/[\s，。、！？…—〔〕（）「」]/.test(this.fullText[n - 1])) sfx('blip');
        if (n >= this.fullText.length) { this.tw?.remove(); this.typing = false; this.tip.setVisible(true); }
      },
    });
  }

  advance() {
    if (!this.active) return;
    if (this.typing) { this.tw?.remove(); this.typing = false; this.body.setText(this.fullText); this.tip.setVisible(true); return; }
    this.advanceCb?.();
  }

  // 點畫面空白處：選擇題時不算數（避免誤觸選到），其餘同 advance
  tap() { if (!this.choosing) this.advance(); }

  // 選擇題：回傳所選 index。滑鼠／觸控點選、數字鍵、↑↓（或虛擬方向鍵）＋空白／A
  choose(prompt: string, options: Choice[], who = '小記'): Promise<number> {
    return new Promise(res => {
      this.active = true; this.choosing = true;
      this.tw?.remove(); this.typing = false;
      this.clearChoices();
      this.body.setText(this.wrap(prompt));
      const optTop = 26 + this.body.height + 6;
      const p = this.panel(optTop + options.length * 15 + 4);
      this.name.setText(fill(who)).setPosition(p.x + 12, p.y + 8).setVisible(!!who);
      this.body.setPosition(p.x + 12, p.y + 26).setVisible(true);
      this.tip.setVisible(false);

      let sel = 0;
      const n = options.length;
      const paint = () => this.choiceTexts.forEach((t, i) =>
        t.setText((i === sel ? '▸ ' : '   ') + (i + 1) + '. ' + fill(options[i].label)).setColor(i === sel ? '#ffd36b' : '#cfd3e0'));
      const move = (d: number) => { sel = (sel + d + n) % n; sfx('select'); paint(); };

      const kb = this.s.input.keyboard!;
      const onKey = (e: KeyboardEvent) => {
        const k = parseInt(e.key, 10);
        if (k >= 1 && k <= n) pick(k - 1);
        else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') move(-1);
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') move(1);
      };
      let prevUp = input.up, prevDown = input.down;
      const onUpdate = () => {
        if (input.up && !prevUp) move(-1);
        if (input.down && !prevDown) move(1);
        prevUp = input.up; prevDown = input.down;
      };
      const pick = (i: number) => {
        kb.off('keydown', onKey); this.s.events.off('update', onUpdate);
        this.choosing = false; this.advanceCb = undefined;
        this.hideAll(); this.active = false;
        sfx('confirm');
        res(i);
      };
      this.advanceCb = () => pick(sel);
      kb.on('keydown', onKey);
      this.s.events.on('update', onUpdate);

      options.forEach((_, idx) => {
        const t = this.s.add.text(p.x + 12, p.y + optTop + idx * 15, '',
          { fontFamily: '"Noto Sans TC"', fontSize: '11px', color: '#cfd3e0' })
          .setDepth(52).setScrollFactor(0).setInteractive({ useHandCursor: true });
        t.on('pointerover', () => { sel = idx; paint(); });
        t.on('pointerdown', () => pick(idx));
        this.choiceTexts.push(t);
      });
      paint();
    });
  }
}
