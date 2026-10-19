import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom } from '../systems/room';
import { input } from '../ui/controls';
import { entryLines } from '../data/story';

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
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.advance(); });

    this.start();
  }

  async start() {
    await this.dlg.run(entryLines);
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Transition', {
        to: 'Home', step: 1, total: 5, title: '受理完成',
        line: '第一科：居家自理能力', nextLabel: '你家・客廳',
      });
    });
  }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }
}
