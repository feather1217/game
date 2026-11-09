import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom } from '../systems/room';
import { resetSave } from '../systems/flags';
import { input, setPadVisible } from '../ui/controls';
import { setupCamera } from '../systems/display';
import { playMusic } from '../systems/audio';
import { wipLines, wipRestartPrompt, wipRestartOptions } from '../data/story';

// 暫時的終點：第三科做好之前，第二科過關出門會停在這裡
export class Wip extends Phaser.Scene {
  dlg!: Dialogue;
  constructor() { super('Wip'); }

  create() {
    setupCamera(this);
    setPadVisible(false);
    playMusic('bureau');
    this.cameras.main.setBackgroundColor('#141620');
    makeRoom(this, true);
    this.add.text(W / 2, H / 2 - 40, '施工中', { fontFamily: '"DotGothic16"', fontSize: '24px', color: '#dfe4f0' }).setOrigin(0.5);
    this.dlg = new Dialogue(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.input.keyboard!.on('keydown-SPACE', () => this.dlg.advance());
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });
    this.start();
  }

  async start() {
    await this.dlg.run(wipLines);
    for (;;) {
      // 開發用：第三、四科還沒做，先從這裡直接跳到第五科分岔（正式版沒有這個選項）
      const opts = import.meta.env.DEV ? [...wipRestartOptions, { label: '（開發）跳到第五科分岔' }] : wipRestartOptions;
      const i = await this.dlg.choose(wipRestartPrompt, opts);
      if (i === 0) { resetSave(); this.scene.start('Entry'); return; }
      if (i === 2) { this.scene.start('Fork'); return; }
      await this.dlg.run(wipLines.slice(-1));
    }
  }

  update() {
    if (input.actOnce) { input.actOnce = false; if (this.dlg.active) this.dlg.advance(); }
  }
}
