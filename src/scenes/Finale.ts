import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { openBook } from '../ui/book';
import { getFlag, markDone, setCheckpoint, resetProgress } from '../systems/flags';
import { award, bookEvent } from '../systems/book';
import { sfx } from '../systems/audio';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import type { Line } from '../systems/dialogue';
import { finaleOpen, finalePunish, finaleAttitude, finaleWrote, finaleBook, finaleClose, CREDITS, creditsEnd } from '../data/story';

// 中文自動換行：Phaser 內建只在空白處斷行，中文整句沒空白會被切掉，所以自己量字寬逐字斷（英數單字不拆、標點不放行首）
let measureCtx: CanvasRenderingContext2D | null = null;
function wrapCjk(text: string, font: string, maxW: number): string[] {
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = font;
  const w = (t: string) => measureCtx!.measureText(t).width;
  const out: string[] = [];
  let line = '';
  for (const m of text.matchAll(/[A-Za-z0-9_\-/.@#'’]+|\s+|./gu)) {
    const tk = m[0];
    if (line && w(line + tk) > maxW && !/^\s+$/.test(tk) && !'，。、！？；：」』）〕】…—～,.!?;:)'.includes(tk[0])) { out.push(line.trimEnd()); line = tk; } else line += tk;
  }
  out.push(line.trimEnd());
  return out;
}

// 真結局（兩個結局都看過）：只有第七櫃台亮著，小記宣布合格 → 冊子翻到最後一頁 → 燈熄。
// 台詞會引用前面的選擇：懲處次數（punishNo）、序幕的態度（c0）、意見箱的信（wroteHer）。
// 實體的手作小書由她親手交給他，遊戲裡只負責最後一頁浮現最後一頁（scripts/book.json 的 final：句子＋日期）。
export class Finale extends LobbyBase {
  constructor() { super('Finale'); }

  create() {
    this.initLobby('finale');
    setCheckpoint('Finale');
    const clerk = this.add.sprite(W / 2, 56, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, clerk);
    ysort(clerk);
    this.put(W / 2, 63, 'counter', 0.52);
    [150, 330].forEach(x => [190, 220].forEach(y => this.put(x, y, 'bench', 0.7)));
    this.put(W / 2, 264, 'door', 0);

    // 只留第七櫃台的光：兩層疊起來的暗幕，各自挖一個圓洞，邊緣有階梯感
    [[0.55, 120], [0.4, 74]].forEach(([alpha, r]) => {
      const dark = this.add.rectangle(0, 0, W, H, 0x05070d, alpha).setOrigin(0).setDepth(40);
      const hole = this.make.graphics({ x: 0, y: 0 }, false).fillStyle(0xffffff).fillCircle(W / 2, 70, r);
      const mask = hole.createGeometryMask();
      mask.invertAlpha = true;
      dark.setMask(mask);
    });
    this.add.image(W / 2, 66, 'glow').setScale(6).setAlpha(0.12).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);

    this.startPlayer(W / 2, 150, 'up');
    this.busy = true;   // 只有對話，不能走動
    this.finale();
  }

  private async finale() {
    await this.sleep(900);
    const c0 = getFlag<string>('c0');
    const lines: Line[] = [...finaleOpen, ...finalePunish(getFlag<number>('punishNo') ?? 0)];
    if (c0 && finaleAttitude[c0]) lines.push({ who: '小記', text: finaleAttitude[c0] });
    if (getFlag<boolean>('wroteHer')) lines.push(...finaleWrote);
    lines.push(...finaleBook);
    await this.dlg.run(lines);

    // 冊子翻到最後一頁，看完關掉
    markDone('end.true');
    award('trueEnd');
    bookEvent('trueEnding');
    await openBook(true);
    await this.sleep(300);
    await this.dlg.run(finaleClose);

    sfx('switch');
    this.cameras.main.fadeOut(1400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.cameras.main.setBackgroundColor('#000000');
      this.cameras.main.fadeIn(800, 0, 0, 0);
      this.credits();
    });
  }

  // 片尾字幕：黑底、由下往上捲，空白鍵／點擊加速，捲完停住並出現「重新開始」
  private credits() {
    const font = '"DotGothic16"';
    this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setDepth(90).setScrollFactor(0);
    const box = this.add.container(0, H + 10).setDepth(100).setScrollFactor(0);
    let y = 0;
    CREDITS.forEach(r => {
      if (r.t === 's') { y += 14; return; }
      // 兩欄：左邊名稱靠右對齊、右邊說明自動換行（寬度＝畫面剩下的空間），一行都不會被切掉
      if (r.t === 'r') {
        const LX = 150, RX = 172, maxW = W - 20 - RX;
        const label = wrapCjk(r.a ?? '', '10px ' + font, LX - 12), desc = wrapCjk(r.b ?? '', '10px ' + font, maxW);
        const n = Math.max(label.length, desc.length);
        box.add(this.add.text(LX, y, label.join('\n'), { fontFamily: font, fontSize: '10px', color: '#e6e9f2', align: 'right', lineSpacing: 3 }).setOrigin(1, 0));
        box.add(this.add.text(LX + 6, y, '——', { fontFamily: font, fontSize: '10px', color: '#5a6178' }).setOrigin(0, 0));
        box.add(this.add.text(RX, y, desc.join('\n'), { fontFamily: font, fontSize: '10px', color: '#aab0c4', lineSpacing: 3 }).setOrigin(0, 0));
        y += n * 13 + 5; return;
      }
      const size = r.t === 'title' ? 22 : r.t === 'h' ? 14 : 10;
      const color = r.t === 'title' ? '#f5e6b0' : r.t === 'h' ? '#9fb4e8' : '#8a90a3';
      const rows = wrapCjk(r.a ?? '', size + 'px ' + font, W - 40);
      box.add(this.add.text(W / 2, y, rows.join('\n'), { fontFamily: font, fontSize: size + 'px', color, align: 'center', lineSpacing: 3 }).setOrigin(0.5, 0));
      y += rows.length * (size + 3) + 5;
    });
    const total = y;
    let fast = false, finished = false;
    this.input.keyboard?.on('keydown-SPACE', () => { fast = true; });
    this.input.keyboard?.on('keyup-SPACE', () => { fast = false; });
    this.input.on('pointerdown', () => { fast = true; });
    this.input.on('pointerup', () => { fast = false; });
    this.events.on('update', (_t: number, dt: number) => {
      if (finished) return;
      box.y -= (fast ? 150 : 22) * dt / 1000;   // 世界像素／秒
      if (box.y + total < H / 2 - 20) { finished = true; this.creditsEndMenu(); }
    });
  }

  private creditsEndMenu() {
    const font = '"DotGothic16"';
    const hint = this.add.text(W / 2, H / 2 + 30, creditsEnd.prompt, { fontFamily: font, fontSize: '10px', color: '#6c7388' }).setOrigin(0.5).setDepth(110).setAlpha(0);
    const btn = this.add.text(W / 2, H / 2 + 56, '▶ ' + creditsEnd.again, { fontFamily: font, fontSize: '14px', color: '#f5e6b0', backgroundColor: '#1a1f2e', padding: { x: 10, y: 5 } })
      .setOrigin(0.5).setDepth(110).setAlpha(0).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: [hint, btn], alpha: 1, duration: 900 });
    let go = false;
    const restart = () => {
      if (go) return;
      go = true;
      sfx('stamp');
      resetProgress();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Entry'));
    };
    // 剛放開加速鍵／點擊時不要立刻觸發：延遲一下再開放
    this.time.delayedCall(700, () => {
      btn.on('pointerdown', restart);
      this.input.keyboard?.on('keydown-ENTER', restart);
      this.input.keyboard?.on('keydown-SPACE', restart);
    });
  }

  update() { this.tickLobby(); }
}
