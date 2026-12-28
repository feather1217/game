import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, controlsHint, prop, ysort, breathe, Interactable } from '../systems/room';
import { WALL_BOTTOM } from '../art/lobby';
import { BATTLE_END } from './Battle';
import { check } from '../systems/verify';
import { isDone, markDone, setCheckpoint, setFlag, getFlag, addItem } from '../systems/flags';
import { placeDeposit, decodeDeposit } from '../systems/vault';
import { askText, askCode, isTouch } from '../ui/controls';
import { punish } from '../ui/punishWheel';
import { setupCamera } from '../systems/display';
import { playMusic, sfx } from '../systems/audio';
import { giveBook, award, bookEvent } from '../systems/book';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { runPick, PickMenu } from '../systems/pick';
import type { Line } from '../systems/dialogue';
import {
  entryOpen, clerkNoTicket, ticketTake, ticketAgain, ticketBroken, clerkTicket,
  namePrompt, nameEmpty, nameTooLong, NAME_MAX, entryLines, attitudeMenu, clerkMenu, decoderLockedMenu, benchMenu,
  vendingMenu, boardNotices, suggestionMenu, plantMenu, photoMenu, doorMenu, trashEmpty, trashTicket,
  checkinAsk, checkinTouch, checkinStamped, depositMissing, checkinPrompt, checkinWrong, checkinCancel, checkinRight,
  decoderLocked, decoderNoTicket, decoderUnstamped, decoderOn, decoderPrompt, decoderFail, decoderCancel, decoderResult,
  decoderNeedCode, decoderCodePrompt, decoderCodeWrong, decoderUnlocked, boardSticker, brawlIntro, brawlWin,
  consoleEgg, bookGive,
} from '../data/story';

let eggShown = false;

const LED_OFF = 0xd6334b, LED_ON = 0x5fd38a;

// 序幕・入境大廳：抽號機 → 小記核章 → 解碼器（找四色財產標籤輸入啟用碼）→ 貼上寄存物 → 回小記報到
// 進度另有 pro.unlock（解碼器已啟用）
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
  callNo!: Phaser.GameObjects.Text;
  busy = false;
  depositOk = true;

  constructor() { super('Entry'); }
  init() { this.busy = false; }

  create() {
    setupCamera(this);
    playMusic('bureau');
    this.depositOk = placeDeposit();
    this.cameras.main.setBackgroundColor('#141620');
    this.interactables = [];
    const walls = makeRoom(this, true, 'bg-entry', { top: WALL_BOTTOM + 2, side: 10, bottom: 8 });
    const solids: Phaser.GameObjects.Zone[] = [];

    // 擺物件：prop() 處理縮放與前後遮擋；有 fn 就登記成互動點（腳踩到碰撞框前緣附近就能互動）
    const put = (x: number, y: number, key: string, base: number, label?: string, fn?: () => void) => {
      const { img, zone } = prop(this, x, y, key, base);
      if (zone) solids.push(zone);
      if (fn) this.interactables.push({
        x, y: zone ? zone.y + zone.height / 2 + 2 : y + img.displayHeight / 2 + 6,
        label: label ?? key, fn, ay: y - img.displayHeight / 2 - 8,
      });
      return img;
    };

    // 叫號看板的數字（底圖畫了看板框，抽號後從 ---- 跳成 A001）
    this.callNo = this.add.text(W / 2, 30.5, isDone('pro.ticket') ? 'A001' : '----', {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ff4d5e',
    }).setOrigin(0.5).setDepth(9);

    // 三個主要物件底下的光暈
    [[138, 96], [342, 96], [W / 2, 94]].forEach(([x, y]) => {
      const g = this.add.image(x, y, 'glow').setScale(1.4).setDepth(5);
      this.tweens.add({ targets: g, alpha: { from: 0.3, to: 0.75 }, duration: 1100, yoyo: true, repeat: -1 });
    });

    // 正中間：小記站在第七櫃台後面（前後遮擋讓櫃台蓋住她的下半身）
    const clerk = this.add.sprite(W / 2, 56, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, clerk);
    ysort(clerk);
    put(W / 2, 63, 'counter', 0.52, '小記', () => this.clerk());

    // 櫃台兩側：抽號機、公用解碼器（螢幕上的燈號：紅＝鎖住、綠＝啟用）
    put(138, 78, 'ticketmachine', 0.5, '抽號機', () => this.ticketMachine());
    const decoder = put(342, 80, 'decoder', 0.5, '解碼器', () => this.decoder());
    this.led = this.add.rectangle(342, 75, 22, 2, isDone('pro.unlock') ? LED_ON : LED_OFF).setDepth(decoder.depth + 0.01);

    // 牆邊與角落
    put(40, 34, 'board', 0, '公告欄', () => this.board());
    put(446, 74, 'suggestbox', 0.5, '意見箱', () => this.suggestion());
    put(24, 132, 'vending', 0.55, '販賣機', () => this.menu(vendingMenu));
    put(458, 132, 'photobooth', 0.55, '大頭貼機', () => this.menu(photoMenu));
    put(24, 82, 'plant', 0.4, '盆栽', () => this.menu(plantMenu));
    put(24, 242, 'plant', 0.4, '盆栽', () => this.menu(plantMenu));
    put(456, 242, 'plant', 0.4, '盆栽', () => this.menu(plantMenu));
    put(118, 104, 'trash', 0.6, '垃圾桶', () => this.look((getFlag<number>('ticketAbuse') ?? 0) > 0 ? trashTicket : trashEmpty));

    // 等候區：兩塊地毯上各兩排椅子
    [150, 330].forEach(x => [180, 212].forEach(y => put(x, y, 'bench', 0.7, '等候椅', () => this.menu(benchMenu))));

    // 出口（下牆中間）
    put(W / 2, 264, 'door', 0, '出口', () => this.menu(doorMenu));

    // HD-2D 氛圍：冷色調、窗光裡的灰塵、四角微暗
    this.add.rectangle(0, 0, W, H, 0x3a5a8c, 0.06).setOrigin(0).setDepth(40);
    if (!this.textures.exists('px')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff).fillRect(0, 0, 2, 2); g.generateTexture('px', 2, 2); g.destroy();
    }
    [[75, 205], [355, 485]].forEach(([x0, x1]) => this.add.particles(0, 0, 'px', {
      x: { min: x0, max: x1 }, y: { min: 70, max: 170 },
      lifespan: 6000, frequency: 420, quantity: 1,
      speedX: { min: -1, max: 3 }, speedY: { min: -3, max: 1 },
      scale: 0.5, alpha: { start: 0.65, end: 0 }, blendMode: 'ADD',
    }).setDepth(32));
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.8, 0.3);

    this.player = addPlayer(this, W / 2, 206, 'up');
    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, solids);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);

    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setOrigin(0.5, 1).setDepth(35).setVisible(false);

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
      await this.dlg.run([...boardSticker, ...boardNotices[Math.min(n, boardNotices.length - 1)]]);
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
      // 叫號看板跳成 A001，閃幾下
      this.callNo.setText('A001');
      this.tweens.add({ targets: this.callNo, alpha: { from: 0.2, to: 1 }, duration: 120, repeat: 4 });
      await this.dlg.run(ticketTake);
    });
  }

  clerk() {
    return this.guarded(async () => {
      if (!isDone('pro.ticket')) { await this.pick(clerkNoTicket); return; }

      // 第一次拿號碼牌來：填名字 →（鬧事大叔）→ 說明 → 說明口令寄存 → 核章
      if (!isDone('pro.stamp')) {
        await this.dlg.run(clerkTicket);
        await this.askName();
        if (!isDone('pro.brawl')) await this.brawl();
        await this.dlg.run(entryLines);
        setFlag('c0', attitudeMenu.flags[await this.pick(attitudeMenu)]);
        await this.dlg.run(checkinAsk);
        if (!this.depositOk) await this.dlg.run(depositMissing);
        if (isTouch) await this.dlg.run(checkinTouch);
        sfx('stamp');
        this.cameras.main.shake(90, 0.004);
        markDone('pro.stamp');
        addItem('ticket');   // 核過章的 A001 號碼牌從此一直帶著（第五科公文地獄會用到）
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
      // 核章後還要輸入啟用碼（四色財產標籤）才會開機；開機後直接進到貼上寄存內容
      if (!isDone('pro.unlock')) {
        await this.dlg.run(decoderNeedCode);
        const code = await new Promise<string>(res => askCode(decoderCodePrompt, res));
        if (!code) return;
        if (!(await check('decoderlock', code))) {
          sfx('wrong');
          await this.dlg.run(decoderCodeWrong);
          await punish();
          return;
        }
        sfx('correct');
        markDone('pro.unlock');
        this.led.setFillStyle(LED_ON);
        await this.dlg.run(decoderUnlocked);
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

  // 鬧事大叔：從大門衝進來擠到櫃台前 → 對話 → 遭遇閃光 → 對戰（Battle 場景）→ 打贏後他逃出大門
  private async brawl() {
    const tween = (cfg: Phaser.Types.Tweens.TweenBuilderConfig) =>
      new Promise<void>(res => this.tweens.add({ ...cfg, onComplete: () => res() }));
    const uncle = this.add.image(W / 2, 262, 'uncle').setOrigin(0.5, 1)
      .setScale((this.textures.get('uncle').customData as any).scale ?? 1);
    ysort(uncle);
    sfx('stamp');
    this.cameras.main.shake(160, 0.006);
    await tween({ targets: uncle, x: W / 2 + 26, y: 104, duration: 900, ease: 'Sine.inOut', onUpdate: () => ysort(uncle) });
    await this.dlg.run(brawlIntro);

    // 遭遇：閃三下 → 暗場 → 進入對戰，Entry 暫停等它結束
    sfx('encounter');
    for (let i = 0; i < 3; i++) { this.cameras.main.flash(110, 255, 255, 255); await new Promise(r => this.time.delayedCall(180, r)); }
    this.cameras.main.fadeOut(220, 0, 0, 0);
    await new Promise(r => this.cameras.main.once('camerafadeoutcomplete', r));
    await new Promise<void>(res => {
      this.game.events.once(BATTLE_END, () => res());
      this.scene.launch('Battle');
      this.scene.pause();
    });

    markDone('pro.brawl');
    award('uncle');
    playMusic('bureau');
    this.cameras.main.fadeIn(300, 0, 0, 0);
    await tween({ targets: uncle, x: W / 2, y: 264, alpha: 0, duration: 700, ease: 'Sine.in', onUpdate: () => ysort(uncle) });
    uncle.destroy();
    await this.dlg.run(brawlWin);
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

  async finish() {
    this.busy = true;
    await this.dlg.run(bookGive);
    sfx('pickup');
    giveBook();
    bookEvent('prologue');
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
    // 箭頭浮在物件頭上，上下輕輕晃
    if (near && !this.dlg.active && !this.busy)
      this.hintArrow.setVisible(true).setPosition(near.x, (near.ay ?? near.y - 24) + Math.round(Math.sin(this.time.now / 160)));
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
