import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, controlsHint, Interactable } from '../systems/room';
import { check } from '../systems/verify';
import { isDone, markDone, setCheckpoint, setFlag, getFlag } from '../systems/flags';
import { placeDeposit, decodeDeposit } from '../systems/vault';
import { askText, isTouch } from '../ui/controls';
import { punish } from '../ui/punishWheel';
import { setupCamera } from '../systems/display';
import { playMusic, sfx } from '../systems/audio';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { runPick, PickMenu } from '../systems/pick';
import type { Line } from '../systems/dialogue';
import {
  entryOpen, clerkNoTicket, ticketTake, ticketAgain, ticketBroken, clerkTicket,
  namePrompt, nameEmpty, nameTooLong, NAME_MAX, entryLines, attitudeMenu, clerkMenu, decoderLockedMenu, benchMenu,
  vendingMenu, boardNotices, suggestionMenu, plantMenu, photoMenu, doorMenu, trashEmpty, trashTicket,
  checkinAsk, checkinTouch, checkinStamped, depositMissing, checkinPrompt, checkinWrong, checkinCancel, checkinRight,
  decoderLocked, decoderNoTicket, decoderUnstamped, decoderOn, decoderPrompt, decoderFail, decoderCancel, decoderResult,
  consoleEgg,
} from '../data/story';

let eggShown = false;

const LED_OFF = 0xd6334b, LED_ON = 0x5fd38a;

// 序幕・入境大廳：抽號機（左上）→ 小記（正中間）→ 解碼器（右上，核章後啟用）→ 回小記報到
// 進度存在 done：pro.ticket（抽過號）、pro.stamp（核過章）、pro.decoded（解過碼）
export class Entry extends Phaser.Scene {
  dlg!: Dialogue;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  led!: Phaser.GameObjects.Rectangle;
  busy = false;
  depositOk = true;

  constructor() { super('Entry'); }
  init() { this.busy = false; }

  create() {
    setupCamera(this);
    playMusic('bureau');
    this.depositOk = placeDeposit();
    this.cameras.main.setBackgroundColor('#141620');
    const walls = makeRoom(this, true, 'bg-entry');
    this.add.text(W / 2, 30, '退伍輔導局', { fontFamily: '"DotGothic16"', fontSize: '20px', color: '#dfe4f0' }).setOrigin(0.5);
    this.add.text(W / 2, 48, '第七櫃台　受理中', { fontFamily: '"Noto Sans TC"', fontSize: '10px', color: '#7f8699' }).setOrigin(0.5);

    // 可互動物件底下的光暈（先畫，壓在物件下面）
    [[56, 66], [W - 56, 64], [W / 2, 110]].forEach(([x, y]) => {
      const g = this.add.image(x, y, 'glow').setScale(1.6);
      this.tweens.add({ targets: g, alpha: { from: 0.35, to: 0.9 }, duration: 1000, yoyo: true, repeat: -1 });
    });

    // 正中間：小記站在櫃台後面（櫃台後畫，蓋住她的腳）
    this.add.sprite(W / 2, 94, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    const counter = this.physics.add.staticImage(W / 2, 110, 'counter');

    // 左上：抽號機；右上：公用解碼器（螢幕燈號：紅＝鎖住、綠＝啟用）
    const ticket = this.physics.add.staticImage(56, 66, 'ticketmachine');
    this.add.text(56, 84, '抽號機', { fontFamily: '"Noto Sans TC"', fontSize: '8px', color: '#7f8699' }).setOrigin(0.5, 0);
    const decoder = this.physics.add.staticImage(W - 56, 64, 'decoder');
    this.add.text(W - 56, 80, '公用解碼器', { fontFamily: '"Noto Sans TC"', fontSize: '8px', color: '#7f8699' }).setOrigin(0.5, 0);
    this.led = this.add.rectangle(W - 56, 61, 16, 5, isDone('pro.stamp') ? LED_ON : LED_OFF, 0.85);

    // 等候椅與其他擺設（都會擋路，大多可以互動）
    const benches = [W / 2 - 110, W / 2 + 110].map(x => this.physics.add.staticImage(x, 184, 'bench'));
    const props = [
      this.physics.add.staticImage(150, 26, 'board'),
      this.physics.add.staticImage(330, 30, 'suggestbox'),
      this.physics.add.staticImage(30, 138, 'vending'),
      this.physics.add.staticImage(W - 30, 136, 'photobooth'),
      this.physics.add.staticImage(30, 232, 'plant'),
      this.physics.add.staticImage(W - 30, 232, 'plant'),
      this.physics.add.staticImage(W / 2, H - 8, 'door'),
      this.physics.add.staticImage(W / 2 + 34, 116, 'trash'),
    ];

    this.add.rectangle(0, 0, W, H, 0x3a5a8c, 0.08).setOrigin(0).setDepth(40);

    this.player = addPlayer(this, W / 2, H - 62, 'up');
    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, [counter, ticket, decoder, ...benches, ...props]);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);

    this.interactables = [
      { x: W / 2, y: 122, label: '小記', fn: () => this.clerk() },
      { x: 56, y: 82, label: '抽號機', fn: () => this.ticketMachine() },
      { x: W - 56, y: 80, label: '解碼器', fn: () => this.decoder() },
      { x: W / 2 - 110, y: 184, label: '等候椅', fn: () => this.menu(benchMenu) },
      { x: W / 2 + 110, y: 184, label: '等候椅', fn: () => this.menu(benchMenu) },
      { x: 150, y: 40, label: '公告欄', fn: () => this.board() },
      { x: 330, y: 44, label: '意見箱', fn: () => this.suggestion() },
      { x: 30, y: 138, label: '販賣機', fn: () => this.menu(vendingMenu) },
      { x: W - 30, y: 136, label: '大頭貼機', fn: () => this.menu(photoMenu) },
      { x: 30, y: 232, label: '盆栽', fn: () => this.menu(plantMenu) },
      { x: W - 30, y: 232, label: '盆栽', fn: () => this.menu(plantMenu) },
      { x: W / 2, y: H - 22, label: '出口', fn: () => this.menu(doorMenu) },
      { x: W / 2 + 34, y: 116, label: '垃圾桶', fn: () => this.look((getFlag<number>('ticketAbuse') ?? 0) > 0 ? trashTicket : trashEmpty) },
    ];
    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setDepth(20).setVisible(false);

    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });

    printConsoleEgg();
    this.intro();
  }

  async intro() {
    this.busy = true;
    if (!isDone('pro.ticket')) await this.dlg.run(entryOpen);
    this.busy = false;
    controlsHint(this, this.player);
  }

  // 包一層：互動期間鎖住，避免連按重複觸發
  private async guarded(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }

  // 跳選單 → 播回應 → 選到 punish 的就轉懲罰轉盤。回傳選了第幾個（systems/pick.ts）
  private pick(m: PickMenu) { return runPick(this.dlg, m); }
  private menu(m: PickMenu) { return this.guarded(async () => { await this.pick(m); }); }
  private look(lines: Line[]) { return this.guarded(() => this.dlg.run(lines)); }

  // 公告欄：每看一次換下一張，看完停在最後一張
  board() {
    return this.guarded(async () => {
      const n = getFlag<number>('boardRead') ?? 0;
      await this.dlg.run(boardNotices[Math.min(n, boardNotices.length - 1)]);
      if (n < boardNotices.length - 1) setFlag('boardRead', n + 1);
    });
  }

  suggestion() {
    return this.guarded(async () => {
      const flag = suggestionMenu.flags[await this.pick(suggestionMenu)];
      if (flag) setFlag(flag, true);
    });
  }

  ticketMachine() {
    return this.guarded(async () => {
      // 已經抽過：每硬抽一次違規等級 +1，用完就罷工（存檔，重新整理也還是壞的）
      if (isDone('pro.ticket')) {
        const level = getFlag<number>('ticketAbuse') ?? 0;
        if (level >= ticketAgain.length) { await this.dlg.run(ticketBroken); return; }
        const menu = ticketAgain[level];
        const i = await this.pick(menu);
        if (menu.options[i].punish) setFlag('ticketAbuse', level + 1);
        return;
      }
      sfx('confirm');
      markDone('pro.ticket');
      await this.dlg.run(ticketTake);
    });
  }

  clerk() {
    return this.guarded(async () => {
      if (!isDone('pro.ticket')) { await this.pick(clerkNoTicket); return; }

      // 第一次拿號碼牌來：填名字 → 說明 → 說明口令寄存 → 核章
      if (!isDone('pro.stamp')) {
        await this.dlg.run(clerkTicket);
        await this.askName();
        await this.dlg.run(entryLines);
        setFlag('c0', attitudeMenu.flags[await this.pick(attitudeMenu)]);
        await this.dlg.run(checkinAsk);
        if (!this.depositOk) await this.dlg.run(depositMissing);
        if (isTouch) await this.dlg.run(checkinTouch);
        sfx('stamp');
        this.cameras.main.shake(90, 0.004);
        markDone('pro.stamp');
        this.led.setFillStyle(LED_ON, 0.85);
        await this.dlg.run(checkinStamped);
        return;
      }

      // 核章後：業務選單，第一項才是出示口令
      if (await this.pick(clerkMenu) !== 0) return;
      const v = await askText(checkinPrompt, '口令');
      if (v === null) { await this.dlg.run(checkinCancel); return; }
      if (await check('checkin', v)) {
        sfx('correct');
        await this.dlg.run(checkinRight);
        this.finish();
        return;
      }
      sfx('wrong');
      await this.dlg.run(checkinWrong);
      await punish();
    });
  }

  decoder() {
    return this.guarded(async () => {
      if (!isDone('pro.stamp')) {
        await this.dlg.run(decoderLocked);
        await this.dlg.run(isDone('pro.ticket') ? decoderUnstamped : decoderNoTicket);
        await this.pick(decoderLockedMenu);
        return;
      }
      await this.dlg.run(decoderOn);
      const v = await askText(decoderPrompt, '寄存內容');
      if (v === null || !v.trim()) { await this.dlg.run(decoderCancel); return; }
      const plain = decodeDeposit(v);
      if (!plain) {
        sfx('wrong');
        await this.dlg.run(decoderFail);
        await punish();
        return;
      }
      sfx('correct');
      markDone('pro.decoded');
      await this.dlg.run(decoderResult(plain));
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

  finish() {
    this.busy = true;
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

  update() {
    movePlayer(this, this.player, this.busy ? 0 : 80);
    const near = nearest(this.player, this.interactables, 26);
    if (near && !this.dlg.active && !this.busy) this.hintArrow.setVisible(true).setPosition(near.x - 3, near.y - 24);
    else this.hintArrow.setVisible(false);

    if (actionPressed(this)) {
      if (this.dlg.active) this.dlg.advance();
      else if (near && !this.busy) near.fn();
    }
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
