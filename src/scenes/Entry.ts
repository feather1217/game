import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom } from '../systems/room';
import { check } from '../systems/verify';
import { markDone, setCheckpoint, setFlag } from '../systems/flags';
import { input, askText } from '../ui/controls';
import {
  entryOpen, namePrompt, nameEmpty, nameTooLong, NAME_MAX, entryLines, checkinAsk, checkinTouch, checkinPrompt, checkinWrong, checkinCancel, checkinRight, consoleEgg,
} from '../data/story';

let eggShown = false;

// 序幕・入境大廳
export class Entry extends Phaser.Scene {
  dlg!: Dialogue;
  constructor() { super('Entry'); }

  create() {
    this.cameras.main.setBackgroundColor('#141620');
    makeRoom(this, true);
    this.add.image(W / 2, 64, 'counter').setOrigin(0.5);
    this.add.text(W / 2, 30, '退伍輔導局', { fontFamily: '"DotGothic16"', fontSize: '20px', color: '#dfe4f0' }).setOrigin(0.5);
    this.add.text(W / 2, 48, '第七櫃台　受理中', { fontFamily: '"Noto Sans TC"', fontSize: '10px', color: '#7f8699' }).setOrigin(0.5);
    this.add.rectangle(0, 0, W, H, 0x3a5a8c, 0.08).setOrigin(0).setDepth(40);

    this.dlg = new Dialogue(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.input.keyboard!.on('keydown-SPACE', () => this.dlg.advance());
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });

    printConsoleEgg();
    this.start();
  }

  async start() {
    await this.dlg.run(entryOpen);
    await this.askName();
    await this.dlg.run(entryLines);
    await this.checkin();
    markDone('prologue');
    setCheckpoint('Home');
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Transition', {
        to: 'Home', step: 1, total: 5, title: '受理完成',
        line: '第一科：居家自理能力', nextLabel: '你家・客廳',
      });
    });
  }

  // 玩家自己填名字，存進旗標 name，台詞的 {name} 會換成它
  async askName() {
    for (;;) {
      const v = (await askText(namePrompt, '姓名'))?.trim() ?? '';
      if (!v) { await this.dlg.run(nameEmpty); continue; }
      if ([...v].length > NAME_MAX) { await this.dlg.run(nameTooLong); continue; }
      setFlag('name', v);
      return;
    }
  }

  // 報到口令：答對才放行
  async checkin() {
    await this.dlg.run(checkinAsk);
    if ('ontouchstart' in window) await this.dlg.run(checkinTouch);
    let wrong = 0;
    for (;;) {
      const v = await askText(checkinPrompt, '口令');
      if (v === null) { await this.dlg.run(checkinCancel); continue; }
      if (await check('checkin', v)) break;
      await this.dlg.run(checkinWrong[Math.min(wrong, checkinWrong.length - 1)]);
      wrong++;
    }
    await this.dlg.run(checkinRight);
  }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }
}

function printConsoleEgg() {
  if (eggShown) return;
  eggShown = true;
  console.log(
    '%c' + consoleEgg.title,
    'font: 700 16px "DotGothic16", monospace; color: #fff; background: #d6334b; padding: 4px 10px; border-radius: 4px;',
  );
  consoleEgg.lines.forEach(l => console.log('%c' + l, 'color: #8a90a3; font-size: 12px;'));
}
