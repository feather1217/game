import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, Interactable } from '../systems/room';
import { askCode } from '../ui/controls';
import { homeIntro, wiiBefore, wiiRight, wiiWrong, shelfLines, WII_ANSWER } from '../data/story';

// 第一科・家
export class Home extends Phaser.Scene {
  dlg!: Dialogue;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  wiiDone = false;

  constructor() { super('Home'); }
  init() { this.wiiDone = false; }

  create() {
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
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.advance(); });

    this.intro();
  }

  async intro() { await this.dlg.run(homeIntro); }

  async wiiPuzzle() {
    if (this.wiiDone) { await this.dlg.run([{ who: '小記', text: '本項目已通過。別再玩了。' }]); return; }
    await this.dlg.run(wiiBefore);
    askCode('輸入她留在遊戲裡的四位數熟練度。（原型密碼：' + WII_ANSWER + '）', async (v) => {
      if (v === WII_ANSWER) {
        this.wiiDone = true;
        await this.dlg.run(wiiRight);
        this.cameras.main.fadeOut(350, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('Transition', {
            to: 'Entry', step: 2, total: 5, title: '通過',
            line: '第二科：失蹤的路線', nextLabel: '中壢・晨跑路線',
          });
        });
      } else {
        await this.dlg.run(wiiWrong);
      }
    });
  }

  async shelf() { await this.dlg.run(shelfLines); }

  update() {
    movePlayer(this, this.player, 80);
    const near = nearest(this.player, this.interactables, 24);
    if (near && !this.dlg.active) this.hintArrow.setVisible(true).setPosition(near.x - 3, near.y - 22);
    else this.hintArrow.setVisible(false);

    if (actionPressed(this)) {
      if (this.dlg.active) this.dlg.advance();
      else if (near) near.fn();
    }
  }
}
