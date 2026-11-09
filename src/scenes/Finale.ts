import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { openBook } from '../ui/book';
import { getFlag, markDone, setCheckpoint } from '../systems/flags';
import { award, bookEvent } from '../systems/book';
import { sfx } from '../systems/audio';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import type { Line } from '../systems/dialogue';
import { finaleOpen, finalePunish, finaleAttitude, finaleWrote, finaleBook, finaleClose } from '../data/story';

// 真結局（兩個結局都看過）：只有第七櫃台亮著，小記宣布合格 → 冊子翻到最後一頁 → 燈熄。
// 台詞會引用前面的選擇：懲處次數（punishNo）、序幕的態度（c0）、意見箱的信（wroteHer）。
// 實體的手作小書由她親手交給他，遊戲裡只負責最後一頁浮現「台中＋日期」（docs/book.json 的 final）。
export class Finale extends LobbyBase {
  constructor() { super('Finale'); }

  create() {
    this.initLobby();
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
      this.add.text(W / 2, H / 2, '退伍輔導局　評估合格', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#8a90a3' }).setOrigin(0.5).setDepth(100).setScrollFactor(0);
      this.cameras.main.setBackgroundColor('#000000');
      this.cameras.main.fadeIn(800, 0, 0, 0);
    });
  }

  update() { this.tickLobby(); }
}
