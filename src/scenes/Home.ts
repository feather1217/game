import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, Interactable } from '../systems/room';
import { check } from '../systems/verify';
import { isDone, markDone, setFlag, setCheckpoint, playerName } from '../systems/flags';
import { askCode } from '../ui/controls';
import { openSqlConsole } from '../ui/sqlConsole';
import {
  homeIntro, wiiBefore, wiiPrompt, wiiRight, wiiWrong, wiiAgain,
  shelfLines, shelfSql, shelfConsole, shelfWrong, shelfCancel, shelfRight, shelfAgain,
  memoryIntro, memoryLines, choice1Prompt, choice1, chapter1End,
} from '../data/story';

// 第一科・家：Wii、書架（順序不拘）→ 收假記憶＋選擇 1 → 結算
export class Home extends Phaser.Scene {
  dlg!: Dialogue;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  busy = false; // 謎題介面開著／等待驗證時，不接受新的互動

  constructor() { super('Home'); }
  init() { this.busy = false; }

  create() {
    setCheckpoint('Home');
    this.cameras.main.setBackgroundColor('#241c17');
    const walls = makeRoom(this, false);
    this.add.rectangle(0, 0, W, H, 0xff9a3c, 0.07).setOrigin(0).setDepth(40);
    this.add.text(16, 22, '第一科・居家自理能力', { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#ffe0b0' }).setDepth(41);

    const wiiGlow = this.add.image(120, 150, 'glow').setDepth(1);
    this.tweens.add({ targets: wiiGlow, alpha: { from: 0.4, to: 1 }, duration: 900, yoyo: true, repeat: -1 });
    const wii = this.physics.add.staticImage(120, 150, 'wii');
    const shelf = this.physics.add.staticImage(360, 120, 'shelf');
    this.add.image(360, 120, 'glow').setDepth(1).setAlpha(0.5);

    this.player = addPlayer(this, W / 2, H - 60);
    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, [wii, shelf]);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);

    this.interactables = [
      { x: 120, y: 150, label: 'Wii', fn: () => this.wiiPuzzle() },
      { x: 360, y: 120, label: '書架', fn: () => this.shelf() },
    ];
    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setDepth(20).setVisible(false);

    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });

    this.intro();
  }

  async intro() {
    // 讀檔回來、已經做過其中一項，就不重播開場
    if (!isDone('ch1.wii') && !isDone('ch1.shelf')) await this.dlg.run(homeIntro);
    await this.maybeFinish();
  }

  // 包一層：互動期間鎖住，避免連按重複觸發
  private async guarded(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }

  wiiPuzzle() {
    return this.guarded(async () => {
      if (isDone('ch1.wii')) { await this.dlg.run(wiiAgain); return; }
      await this.dlg.run(wiiBefore);
      const v = await new Promise<string>(res => askCode(wiiPrompt, res));
      if (await check('wii', v)) {
        markDone('ch1.wii');
        await this.dlg.run(wiiRight);
      } else {
        await this.dlg.run(wiiWrong);
      }
    }).then(() => this.maybeFinish());
  }

  shelf() {
    return this.guarded(async () => {
      if (isDone('ch1.shelf')) { await this.dlg.run(shelfAgain); return; }
      await this.dlg.run(shelfLines);
      let wrong = 0;
      const solved = await openSqlConsole({
        ...shelfConsole,
        setupSql: shelfSql(playerName()),
        onSubmit: async v => {
          if (await check('shelf', v)) return true;
          return shelfWrong[Math.min(wrong++, shelfWrong.length - 1)];
        },
      });
      if (solved) {
        markDone('ch1.shelf');
        await this.dlg.run(shelfRight);
      } else {
        await this.dlg.run(shelfCancel);
      }
    }).then(() => this.maybeFinish());
  }

  // Wii 與書架都過了 → 收假記憶 → 選擇 1 → 結算公文
  async maybeFinish() {
    if (this.busy || !isDone('ch1.wii') || !isDone('ch1.shelf')) return;
    this.busy = true;
    if (!isDone('ch1.memory')) {
      await this.dlg.run(memoryIntro);
      await this.dlg.run(memoryLines);
      const i = await this.dlg.choose(choice1Prompt, choice1);
      setFlag('c1', choice1[i].flag);
      markDone('ch1.memory');
      await this.dlg.run(choice1[i].reply);
    }
    await this.dlg.run(chapter1End);
    markDone('ch1');
    setCheckpoint('Wip');
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Transition', {
        to: 'Wip', step: 2, total: 5, title: '通過',
        line: '第二科：失蹤的路線', nextLabel: '中壢・晨跑路線',
      });
    });
  }

  update() {
    movePlayer(this, this.player, this.busy ? 0 : 80);
    const near = nearest(this.player, this.interactables, 24);
    if (near && !this.dlg.active && !this.busy) this.hintArrow.setVisible(true).setPosition(near.x - 3, near.y - 22);
    else this.hintArrow.setVisible(false);

    if (actionPressed(this)) {
      if (this.dlg.active) this.dlg.advance();
      else if (near && !this.busy) near.fn();
    }
  }
}
