import Phaser from 'phaser';
import { W, H } from '../config';
import { input } from '../ui/controls';
import { playerName } from './flags';
import { sfx } from './audio';

// 台詞裡的 {name} 換成玩家填的名字
const fill = (s: string) => s.replace(/\{name\}/g, playerName());

// ── 彩色字 ──
// 台詞裡寫 [綠]綠色[/]，中間的字就會變成綠色。可用的顏色在這裡加。
export const TEXT_COLORS: Record<string, string> = {
  綠: '#6fdc8c', 紅: '#ff6b78', 藍: '#6fb0ff', 黃: '#ffd84d', 金: '#ffd36b', 灰: '#8a90a3', 粉: '#ff9ad5',
};
const DEFAULT_COLOR = '#e8eaf0';

// 把 [綠]…[/] 拆成純文字＋每個字的顏色
function parseColors(src: string) {
  let plain = '';
  const colors: string[] = [];
  let cur = DEFAULT_COLOR;
  const re = /\[([^\]/]+)\]|\[\/\]/g;
  let last = 0, m: RegExpExecArray | null;
  const push = (s: string) => { plain += s; for (let i = 0; i < s.length; i++) colors.push(cur); };
  while ((m = re.exec(src))) {
    if (m[1] && !TEXT_COLORS[m[1]]) continue; // 不是顏色標籤（例如【】以外的方括號）就當一般文字
    push(src.slice(last, m.index));
    cur = m[1] ? TEXT_COLORS[m[1]] : DEFAULT_COLOR;
    last = m.index + m[0].length;
  }
  push(src.slice(last));
  return { plain, colors };
}

// 中文斷行。Phaser 內建只在空白處換行，中文整句沒空白就會爆出框外，所以自己斷：
// 逐字斷、英數單字（Wii、commit、0.5mm）不拆開、標點不放行首（避頭）、開括號不留行尾（避尾）。
// 回傳每一行包含的字（純文字裡的位置），彩色字才能跟著換行。
const NO_START = '，。、！？；：」』）〕】…—～,.!?;:)]}%';
const NO_END = '「『（〔【([{';
const HANG = 14; // 避頭標點允許超出的寬度，wrap 寬度要先扣掉
let measureCtx: CanvasRenderingContext2D | null = null;
const measure = (font: string) => {
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = font;
  return (s: string) => measureCtx!.measureText(s).width;
};

function wrapIdx(plain: string, maxW: number, font: string): number[][] {
  const width = measure(font);
  const lines: number[][] = [];
  const isSpace = (i: number) => /\s/.test(plain[i]);
  const trimEnd = (l: number[]) => { while (l.length && isSpace(l[l.length - 1])) l.pop(); return l; };
  let offset = 0;
  for (const para of plain.split('\n')) {
    let line: number[] = [], str = '';
    for (const m of para.matchAll(/[A-Za-z0-9_\-/.@#'’]+|\s+|./gu)) {
      const tk = m[0], idx = Array.from({ length: tk.length }, (_, k) => offset + m.index! + k);
      if (!str || width(str + tk) <= maxW || /^\s+$/.test(tk) || NO_START.includes(tk[0])) { line.push(...idx); str += tk; continue; }
      const carry: number[] = [];
      while (line.length > 1 && NO_END.includes(plain[line[line.length - 1]])) carry.unshift(line.pop()!);
      lines.push(trimEnd(line));
      line = [...carry, ...idx];
      str = carry.map(i => plain[i]).join('') + tk;
    }
    lines.push(trimEnd(line));
    offset += para.length + 1;
  }
  return lines;
}

// 一段彩色、已斷行的文字：每一行裡同顏色的連續字是一個 Text。reveal(n) 只顯示前 n 個字（打字機用）
class RichText {
  private segs: { t: Phaser.GameObjects.Text; str: string; start: number }[] = [];
  private order: string[] = []; // 依顯示順序的每個字（給打字音判斷標點）
  height = 0;

  constructor(s: Phaser.Scene, x: number, y: number, src: string, style: Phaser.Types.GameObjects.Text.TextStyle,
    font: string, maxW: number, lineH: number, depth: number) {
    const { plain, colors } = parseColors(fill(src));
    const width = measure(font);
    wrapIdx(plain, maxW, font).forEach((line, li) => {
      let cx = x, i = 0;
      while (i < line.length) {
        const col = colors[line[i]];
        let str = '';
        while (i < line.length && colors[line[i]] === col) str += plain[line[i++]];
        const t = s.add.text(cx, y + li * lineH, '', { ...style, color: col }).setDepth(depth).setScrollFactor(0);
        this.segs.push({ t, str, start: this.order.length });
        this.order.push(...str);
        cx += width(str);
      }
      this.height = (li + 1) * lineH;
    });
  }

  get total() { return this.order.length; }
  charAt(n: number) { return this.order[n] ?? ''; }
  reveal(n: number) { this.segs.forEach(g => g.t.setText(g.str.slice(0, Math.max(0, n - g.start)))); }
  destroy() { this.segs.forEach(g => g.t.destroy()); this.segs = []; }
}

export interface Line { who?: string; text: string; }
export interface Choice { label: string; }

const BODY_STYLE = { fontFamily: '"Noto Sans TC"', fontSize: '12px' };
const BODY_FONT = '12px "Noto Sans TC"';
const LINE_H = 18;
const TEXT_W = W - 32 - 24 - HANG;

// 底部對話框：打字機、點擊／空白鍵前進、支援選擇題、彩色字
export class Dialogue {
  s: Phaser.Scene;
  active = false;
  typing = false;
  private choosing = false;
  private g: Phaser.GameObjects.Graphics;
  private name: Phaser.GameObjects.Text;
  private body: RichText | null = null;
  private tip: Phaser.GameObjects.Text;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private tw?: Phaser.Time.TimerEvent;
  private advanceCb?: () => void;

  constructor(scene: Phaser.Scene) {
    this.s = scene;
    this.g = scene.add.graphics().setDepth(50).setScrollFactor(0);
    this.name = scene.add.text(0, 0, '', { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#ffd36b' }).setDepth(51).setScrollFactor(0);
    this.tip = scene.add.text(0, 0, '▸ 空白／A 繼續', { fontFamily: '"Noto Sans TC"', fontSize: '9px', color: '#8a90a3' }).setDepth(51).setScrollFactor(0);
    this.hideAll();
  }

  private hideAll() {
    this.g.clear();
    this.name.setVisible(false); this.tip.setVisible(false);
    this.body?.destroy(); this.body = null;
    this.clearChoices();
  }
  private clearChoices() { this.choiceTexts.forEach(t => t.destroy()); this.choiceTexts = []; }

  // 像素風外框：黑、白、黑三層方框＋右下硬陰影
  private panel(h = 72) {
    const x = 16, y = H - 14 - h, w = W - 32;
    const g = this.g;
    g.clear();
    g.fillStyle(0x000000, 0.4).fillRect(x + 1, y + 1, w + 4, h + 4);
    g.fillStyle(0x0b0c11, 1).fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle(0xe8eaf0, 1).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0x0b0c11, 1).fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0x15171f, 0.97).fillRect(x, y, w, h);
    return { x, y, w, h };
  }

  private rich(x: number, y: number, text: string) {
    return new RichText(this.s, x, y, text, BODY_STYLE, BODY_FONT, TEXT_W, LINE_H, 51);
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
    this.body?.destroy();
    const top = line.who ? 26 : 14;
    // 先排好整段（量出高度讓框跟著長高），再用打字機一個字一個字顯示；斷行事先決定，打字中不會跳行
    const probe = this.rich(0, 0, line.text);
    const h = probe.height; probe.destroy();
    const p = this.panel(Math.max(72, top + h + 18));
    this.name.setText(fill(line.who || '')).setPosition(p.x + 12, p.y + 8).setVisible(!!line.who);
    const body = this.body = this.rich(p.x + 12, p.y + top, line.text);
    this.tip.setPosition(p.x + p.w - 96, p.y + p.h - 16).setVisible(false);
    let n = 0; this.typing = true;
    this.tw?.remove();
    this.tw = this.s.time.addEvent({
      delay: 18, loop: true, callback: () => {
        n++; body.reveal(n);
        if (n % 2 === 0 && !/[\s，。、！？…—〔〕（）「」]/.test(body.charAt(n - 1))) sfx('blip');
        if (n >= body.total) { this.tw?.remove(); this.typing = false; this.tip.setVisible(true); }
      },
    });
  }

  advance() {
    if (!this.active) return;
    if (this.typing) { this.tw?.remove(); this.typing = false; this.body?.reveal(Infinity); this.tip.setVisible(true); return; }
    this.advanceCb?.();
  }

  // 點畫面空白處：選擇題時不算數（避免誤觸選到），其餘同 advance
  tap() { if (!this.choosing) this.advance(); }

  // 選擇題：回傳所選 index。滑鼠／觸控點選、數字鍵、↑↓（或虛擬方向鍵）＋空白／A
  // timeoutMs：限時作答（面板上方出現倒數條和秒數），超時回傳 -1
  choose(prompt: string, options: Choice[], who = '小記', timeoutMs = 0): Promise<number> {
    return new Promise(res => {
      this.active = true; this.choosing = true;
      this.tw?.remove(); this.typing = false;
      this.clearChoices();
      this.body?.destroy();
      const probe = this.rich(0, 0, prompt);
      const optTop = 26 + probe.height + 6; probe.destroy();
      const p = this.panel(optTop + options.length * 15 + 4);
      this.name.setText(fill(who)).setPosition(p.x + 12, p.y + 8).setVisible(!!who);
      this.body = this.rich(p.x + 12, p.y + 26, prompt);
      this.body.reveal(Infinity);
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
      // 限時倒數：面板上緣一條會縮短的色條＋右上角剩餘秒數
      let timer: Phaser.Time.TimerEvent | undefined;
      let bar: Phaser.GameObjects.Graphics | undefined, secs: Phaser.GameObjects.Text | undefined;
      if (timeoutMs > 0) {
        bar = this.s.add.graphics().setDepth(52).setScrollFactor(0);
        secs = this.s.add.text(p.x + p.w - 8, p.y + 8, '', { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#ffd36b' })
          .setOrigin(1, 0).setDepth(52).setScrollFactor(0);
        const t0 = this.s.time.now;
        const tick = () => {
          const left = Math.max(0, timeoutMs - (this.s.time.now - t0)), f = left / timeoutMs;
          bar!.clear().fillStyle(0x000000, 0.5).fillRect(p.x, p.y - 8, p.w, 4)
            .fillStyle(f > 0.4 ? 0x6fdc8c : f > 0.2 ? 0xffd36b : 0xff6b78, 1).fillRect(p.x, p.y - 8, p.w * f, 4);
          secs!.setText(Math.ceil(left / 1000) + ' 秒').setColor(f > 0.4 ? '#6fdc8c' : f > 0.2 ? '#ffd36b' : '#ff6b78');
          if (left <= 0) pick(-1);
        };
        timer = this.s.time.addEvent({ delay: 40, loop: true, callback: tick });
        tick();
      }
      const pick = (i: number) => {
        timer?.remove(); bar?.destroy(); secs?.destroy();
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
