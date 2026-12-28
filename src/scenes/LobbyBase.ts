import Phaser from 'phaser';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, prop, Interactable } from '../systems/room';
import { WALL_BOTTOM } from '../art/lobby';
import { setupCamera } from '../systems/display';
import { playMusic, stopMusic } from '../systems/audio';
import { ThemeId } from '../data/music';
import { runPick, PickMenu } from '../systems/pick';
import type { Line } from '../systems/dialogue';
import type { Dir } from '../data/sprites';
import type { Chase } from '../systems/chase';

// 第五科三個大廳場景（HallA 公文地獄、HallB 夜間潛入、Finale 真結局）共用的骨架：
// 鋪大廳底圖、擺物件（沿用序幕的程式美術）、玩家移動、互動箭頭、對話。
// 子類別在 create() 裡：super.initLobby() → put(...) 擺東西 → startPlayer() → 自己的流程。
export abstract class LobbyBase extends Phaser.Scene {
  dlg!: Dialogue;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  solids: Phaser.GameObjects.Zone[] = [];
  walls!: Phaser.Physics.Arcade.StaticGroup;
  busy = false;
  speed = 80;
  chase: Chase | null = null;               // 追逐戰進行中（空白＝推倒文件櫃／掙脫，不能互動）
  leaving = false;                          // 正在淡出換場景，不能再動
  immuneUntil = 0;                          // 偽裝成功後幾秒內不會再被抓
  mashHook: (() => void) | null = null;   // 連按小遊戲（伏地挺身）期間，按鍵交給它

  init(_data?: unknown) { this.busy = false; this.chase = null; this.leaving = false; this.immuneUntil = 0; }

  protected initLobby(music: ThemeId | null) {
    setupCamera(this);
    if (music) playMusic(music); else stopMusic();
    this.cameras.main.setBackgroundColor('#141620');
    this.interactables = [];
    this.solids = [];
    this.walls = makeRoom(this, true, 'bg-entry', { top: WALL_BOTTOM + 2, side: 10, bottom: 8 });
  }

  // 沒有底圖的房間（夜間潛入的辦公區等）：佔位地磚＋四周的牆
  protected setupBare(music: ThemeId | null, bgKey?: string, walls?: { top: number; side: number; bottom: number }) {
    setupCamera(this);
    if (music) playMusic(music); else stopMusic();
    this.cameras.main.setBackgroundColor('#0b0c11');
    this.interactables = [];
    this.solids = [];
    this.walls = makeRoom(this, true, bgKey, walls);
  }

  // 擺一個物件；有 fn 就登記成互動點（和 Entry.ts 的 put 一樣）
  protected put(x: number, y: number, key: string, base: number, label?: string, fn?: () => void) {
    const { img, zone } = prop(this, x, y, key, base);
    if (zone) this.solids.push(zone);
    if (fn) this.interactables.push({
      x, y: zone ? zone.y + zone.height / 2 + 2 : y + img.displayHeight / 2 + 6,
      label: label ?? key, fn, ay: y - img.displayHeight / 2 - 8,
    });
    return img;
  }

  protected startPlayer(x: number, y: number, dir: Dir = 'up') {
    this.player = addPlayer(this, x, y, dir);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.solids);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);
    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setOrigin(0.5, 1).setDepth(35).setVisible(false);
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  // 包一層：互動期間鎖住，避免連按重複觸發
  protected async guarded(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }
  protected pick(m: PickMenu) { return runPick(this.dlg, m); }
  protected menu(m: PickMenu) { return this.guarded(async () => { await this.pick(m); }); }
  protected look(lines: Line[]) { return this.guarded(() => this.dlg.run(lines)); }

  // 頭上冒一小句話（小記的碎念、地板的吱吱聲）
  protected bubble(x: number, y: number, text: string, color = '#ffd36b') {
    const tx = this.add.text(x, y, text, { fontFamily: '"DotGothic16"', fontSize: '10px', color, stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: tx, y: y - 12, alpha: 0, duration: 1300, delay: 300, onComplete: () => tx.destroy() });
  }

  protected sleep(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, r)); }
  protected fadeTo(key: string, data?: object) {
    this.busy = true;
    this.leaving = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }

  // 子類別在自己的 update() 最前面呼叫
  protected tickLobby() {
    if (this.chase) {
      movePlayer(this, this.player, this.busy ? 0 : this.chase.playerSpeed(this.speed));
      this.hintArrow.setVisible(false);
      if (actionPressed(this)) { if (this.dlg.active) this.dlg.advance(); else this.chase.act(); }
      if (!this.busy) this.chase.update();
      return;
    }
    movePlayer(this, this.player, this.busy || this.leaving ? 0 : this.speed);
    const near = nearest(this.player, this.interactables, 26);
    if (near && !this.dlg.active && !this.busy)
      this.hintArrow.setVisible(true).setPosition(near.x, (near.ay ?? near.y - 24) + Math.round(Math.sin(this.time.now / 160)));
    else this.hintArrow.setVisible(false);
    if (actionPressed(this)) {
      if (this.mashHook) this.mashHook();
      else if (this.dlg.active) this.dlg.advance();
      else if (near && !this.busy) near.fn();
    }
  }
}
