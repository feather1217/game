import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { isDone, markDone, setCheckpoint, hasItem } from '../systems/flags';
import { Inventory } from '../systems/inventory';
import { sfx, playMusic, stopMusic } from '../systems/audio';
import { award, bookEvent, bump } from '../systems/book';
import { setShoes, notePick, buildReview } from '../systems/clerkReview';
import { CLERK_SHEET, PLAYER_SHEET, idleFrame } from '../data/sprites';
import { tryDisguise } from '../systems/disguise';
import type { Line } from '../systems/dialogue';
import { Chase } from '../systems/chase';
import {
  hallBIntro1, hallBIntro2, shoesPrompt, shoesOptions, shoesOffLines, shoesOnLines, sweepTutorial, sweepTutorialDone,
  chaseMiniLobby, chaseMiniSafe, chaseLobbyGo, chaseBigCaught, chaseWin, uncleMeet, phoneScene, PHONE_CALL, phoneHangUp, uncleAfter, uncleAfterEnd,
  nightBoard, benchPaper, benchCoffee, counterSign, counterOnPhone, counterNote, teaClueGot, plantLook, plantRustle, plantClerk, sentBackLobby,
  readerLocked, readerOk, readerBack, coatFound, coatGone, blackoutLines, lightsFlash, lightsOnA, lightsOnB, cardLines, cardCaption, officeDoorIntro,
} from '../data/story';

export interface HallBData { back?: boolean; finale?: boolean; chase?: boolean }

const CLERK = { x: W / 2, y: 60 };   // 手電筒的位置（小記站在櫃台後）
const RANGE = 215;                   // 光能照多遠
const HALF = 0.2;                    // 光柱半角（弧度）
const SPAWN = { x: W / 2, y: 228 };
const BACK_SPAWN = { x: 430, y: 100 };   // 從辦公區回到大廳：辦公區的門前
const SAFE_Y = 232;                  // 身體中心超過這條線（靠近後門）手電筒照不到，不然一進場就被抓
const DOOR = { x: 446, y: 52 };      // 辦公區的門
const PLANT = { x: W / 2, y: 152 };  // 大廳中央的盆栽：躲在它後面（下方）光照不到，但葉子會沙沙響
const TAU = Math.PI * 2;

// 5B 叛逃線・夜間潛入（第一站：大廳）。完整路線見 story.ts 的「5B 擴充」：
//  ① 後門開場：選脫鞋／不脫 → 躲小記巡邏：手電筒左右掃（第一輪很慢，是教學；之後加速），
//     照到可以賭偽裝（盆栽），失敗送回後門。大廳中央的盆栽後面可以短暫躲一下（葉子沙沙響，躲太久小記會注意）
//  ② 大叔借手機打給贊助者，小記立正講電話、手電筒在天花板畫圈；時間以小記講的句數計（不是倒數）
//  ③ 辦公區讀卡機只認制服：公告欄提示「主管外套遺留於等候椅」→ 拿外套穿上 → 轉身給讀卡機確認背影 → 進辦公區（NightRoom）
//  ④ 主管室保險櫃開了以後回到這裡（data.finale）：全黑兩秒、小記齊聲「本局——」→ 燈亮 → 小記評語 → 手寫小卡特寫 → 叛逃結局
export class HallB extends LobbyBase {
  private dark!: Phaser.GameObjects.Rectangle;
  private beam!: Phaser.GameObjects.Graphics;
  private doorG!: Phaser.GameObjects.Graphics;
  private clerkSpr!: Phaser.GameObjects.Sprite;
  private lit = false;
  private hb: HallBData = {};
  private inv!: Inventory;
  // 手電筒狀態
  private phase = 0;                 // 掃動相位（教學期以慢速累積）
  private angCur = Math.PI / 2;      // 目前光柱角度（平滑追蹤目標，不瞬間跳）
  private nCaught = 0;               // 本次進場被照到的次數（越被照，她掃越快）
  private onCall = false;            // 小記正在講電話
  private parkUntil = 0;             // 光停在盆栽上的截止時間
  private hidden = false;            // 玩家躲在盆栽後面
  private hideStill = 0; private rustles = 0; private nextRustle = 0;
  private tutText?: Phaser.GameObjects.Text;

  constructor() { super('HallB'); }
  init(d: HallBData) {
    super.init(); this.hb = d ?? {};
    this.phase = 0; this.angCur = Math.PI / 2; this.nCaught = 0; this.onCall = false; this.parkUntil = 0; this.hidden = false;
    this.hideStill = 0; this.rustles = 0; this.nextRustle = 0; this.tutText = undefined;
  }

  create() {
    // 重新進 B 線時，已經打開過辦公區的門就直接進辦公區
    if (!this.hb.back && !this.hb.finale && !this.hb.chase && isDone('b.reader')) { this.scene.start('NightRoom', { room: 'office' }); return; }
    this.lit = !!this.hb.finale;
    // 結局：靜音（大廳先全黑兩秒再放 defect）；大追逐：直接 chaseFinal（不先閃一下 stealth）
    this.initLobby(this.hb.finale ? null : this.hb.chase ? 'chaseFinal' : 'stealth');
    setCheckpoint('Fork');

    this.clerkSpr = this.add.sprite(CLERK.x, 56, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, this.clerkSpr);
    ysort(this.clerkSpr);
    this.put(W / 2, 63, 'counter', 0.52, '櫃台', () => this.counter());
    this.put(40, 34, 'board', 0, '公告欄', () => this.look(nightBoard));
    this.put(24, 138, 'vending', 0.55);
    this.put(458, 138, 'photobooth', 0.55);
    this.put(24, 242, 'plant', 0.4);
    this.put(456, 242, 'plant', 0.4);
    if (!this.hb.finale) this.put(PLANT.x, PLANT.y, 'plant', 0.4, '盆栽', () => this.look(plantLook));
    [150, 330].forEach(x => [190, 220].forEach(y => {
      // 右邊後排的等候椅，椅背掛著主管外套
      if (x === 330 && y === 190) this.put(x, y, 'bench', 0.7, '等候椅', () => this.coat());
      else this.put(x, y, 'bench', 0.7);
    }));
    this.benchClutter();
    this.put(W / 2, 264, 'door', 0);

    // 大叔躲在販賣機旁邊（結局燈亮時才在櫃台前）
    const uncle = this.add.image(66, 168, 'uncle').setOrigin(0.5, 1).setScale((this.textures.get('uncle').customData as any).scale ?? 1);
    ysort(uncle);
    if (!this.hb.finale) this.interactables.push({ x: 66, y: 176, label: '大叔', fn: () => this.talkUncle(), ay: 130 });
    else uncle.setPosition(W / 2 + 40, 130);

    // 辦公區的門＋讀卡機
    this.doorG = this.add.graphics().setDepth(8);
    this.drawDoor();
    const dz = this.add.zone(DOOR.x, 70, 40, 12);
    this.physics.add.existing(dz, true);
    this.solids.push(dz);
    if (!this.hb.finale && !this.hb.chase) this.interactables.push({ x: DOOR.x, y: 84, label: '辦公區', fn: () => this.office(), ay: 28 });

    // 夜間：整個大廳罩一層黑，手電筒的光疊在上面
    this.dark = this.add.rectangle(0, 0, W, H, 0x05070d, this.lit ? 0 : 0.84).setOrigin(0).setDepth(40);
    this.beam = this.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    if (!this.lit) this.nightAmbience();

    const sp = this.hb.back || this.hb.chase ? BACK_SPAWN : this.hb.finale ? { x: W / 2, y: 180 } : SPAWN;
    this.startPlayer(sp.x, sp.y, 'up');
    this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)));
    if (this.hb.back) this.immuneUntil = this.time.now + 2500;   // 從辦公區回來，先給幾秒喘息
    if (this.hb.finale) { this.finale(); return; }
    if (this.hb.chase) { this.lobbyChase(); return; }
    if (!isDone('b.sweepTut')) this.tutText = this.add.text(W / 2, 12, sweepTutorial, { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffd36b', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 2 } }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
    if (!isDone('b.intro')) this.intro();
  }

  // 後門開場：大叔的「非預約型結訓」→ 口罩 → 脫鞋或不脫（影響被抓時小記的吐槽）
  private async intro() {
    this.busy = true;
    await this.dlg.run(hallBIntro1);
    const i = await this.dlg.choose(shoesPrompt, shoesOptions.map(label => ({ label })), '');
    setShoes(i === 0);
    await this.dlg.run(i === 0 ? shoesOffLines : shoesOnLines);
    await this.dlg.run(hallBIntro2);
    markDone('b.intro');
    this.busy = false;
  }

  // 等候椅旁邊的舊報紙、冷咖啡（各一句搞笑旁白）
  private benchClutter() {
    const spots: [number, number, string, Line[], () => void][] = [
      [374, 196, '舊報紙', benchPaper, () => {
        this.add.rectangle(374, 197, 11, 7, 0xd9d6c8).setStrokeStyle(0.5, 0x0b0c11).setDepth(10 + (200 / 1000) * 20);
        this.add.rectangle(374, 196, 8, 1, 0x6b7080).setDepth(10.2).setAngle(0);
      }],
      [288, 196, '冷咖啡', benchCoffee, () => {
        this.add.rectangle(288, 197, 5, 6, 0xf3f0e6).setStrokeStyle(0.5, 0x0b0c11).setDepth(10 + (200 / 1000) * 20);
        this.add.rectangle(288, 195.5, 3.4, 1.2, 0x4a3320).setDepth(10.2);
      }],
    ];
    spots.forEach(([x, y, label, lines, draw]) => {
      draw();
      this.interactables.push({ x, y: y + 8, label, fn: () => this.look(lines), ay: y - 12 });
    });
  }

  // 夜間氣氛：櫃台的小綠燈、販賣機與大頭貼機的冷光、讀卡機紅燈、後門的出口燈、飄浮的灰塵、暗角
  private nightAmbience() {
    const spots: [number, number, number, number, number, number][] = [
      // x, y, 顏色, 大小, 亮度, 閃爍
      [W / 2, 40, 0x5fd38a, 2.2, 0.28, 0], [24, 140, 0x9adfff, 4.2, 0.26, 0.25], [458, 140, 0xffd36b, 3.6, 0.2, 0],
      [DOOR.x - 24, DOOR.y, 0xff3355, 2.2, 0.3, 0.7], [W / 2, 258, 0x5fd38a, 3.4, 0.22, 0], [66, 168, 0x9adfff, 2.4, 0.12, 0],
    ];
    spots.forEach(([x, y, tint, s, a, fl]) => {
      const g = this.add.image(x, y, 'glow').setTint(tint).setScale(s).setAlpha(a).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: g, alpha: a * (fl ? 1 - fl : 0.8), duration: fl ? 120 + Math.random() * 300 : 1800 + Math.random() * 900, yoyo: true, repeat: -1, repeatDelay: fl ? 600 + Math.random() * 1600 : 0, ease: 'Sine.inOut' });
    });
    for (let i = 0; i < 18; i++) {
      const m = this.add.rectangle(Math.random() * W, 70 + Math.random() * 190, 1, 1, 0xdfe8ff, 0.35).setDepth(42);
      const drift = () => this.tweens.add({
        targets: m, x: m.x + (Math.random() - 0.5) * 40, y: m.y - 6 - Math.random() * 14, alpha: { from: 0.1, to: 0.4 }, duration: 3000 + Math.random() * 3000, yoyo: true,
        onComplete: () => { m.setPosition(Math.random() * W, 70 + Math.random() * 190); drift(); },
      });
      drift();
    }
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.85, 0.32);
  }

  // 門：關著＝灰門＋讀卡機（紅燈）；開了＝黑漆漆的辦公區走廊
  private drawDoor(open = isDone('b.reader')) {
    const g = this.doorG, { x, y } = DOOR;
    g.clear();
    g.fillStyle(0x1b1f29).fillRect(x - 18, y - 22, 36, 44);
    g.fillStyle(open ? 0x0b0c11 : 0x5a6070).fillRect(x - 16, y - 20, 32, 42);
    if (open) { g.fillStyle(0xff3355, 0.7).fillRect(x - 14, y + 4, 28, 2); }
    else g.fillStyle(0x3b404c).fillRect(x - 14, y - 18, 28, 4);
    g.fillStyle(0x1b1f29).fillRect(x - 30, y - 6, 9, 14);
    g.fillStyle(open ? 0x5fd38a : 0xd6334b).fillRect(x - 28, y - 4, 5, 3);
    g.fillStyle(0x8a90a3).fillRect(x - 28, y + 1, 5, 5);
  }

  // ── 櫃台：茶的線索（便條寫烏龍）──
  private counter() {
    return this.guarded(async () => {
      await this.dlg.run([...counterSign, ...counterNote, ...(this.onCall ? counterOnPhone : [])]);
      if (!isDone('b.clue.1')) { markDone('b.clue.1'); sfx('select'); await this.dlg.run(teaClueGot(1)); }   // 茶葉的線索
    });
  }

  // ── 大叔 ──
  private talkUncle() {
    return this.guarded(async () => {
      if (isDone('b.phone')) { await this.dlg.run(this.onCall ? uncleAfter : uncleAfterEnd); return; }
      await this.dlg.run(uncleMeet);
      sfx('select');
      await this.dlg.run(phoneScene);
      markDone('b.phone');
      await this.dlg.run(uncleAfter);
      void this.phoneCall();
    });
  }

  // 小記講電話：講的句數就是你的時間（不用倒數）。手電筒朝上在天花板畫圈；講完掛斷，手電筒放下來繼續掃
  private async phoneCall() {
    this.onCall = true;
    const base = this.clerkSpr.scaleY;
    this.tweens.add({ targets: this.clerkSpr, scaleY: base * 1.06, duration: 220 });   // 立正
    for (const line of PHONE_CALL) {
      if (this.leaving) return;
      this.bubble(CLERK.x, 18, line, '#ffe9a8');
      await this.sleep(3300);
    }
    if (this.leaving) return;
    this.onCall = false;
    this.tweens.add({ targets: this.clerkSpr, scaleY: base, duration: 220 });
    if (!this.busy) { this.busy = true; await this.dlg.run(phoneHangUp); this.busy = false; }
  }

  // ── 等候椅：主管外套 ──
  private coat() {
    return this.guarded(async () => {
      if (hasItem('bosscoat') || isDone('b.reader')) { await this.dlg.run(coatGone); return; }
      await this.dlg.run(coatFound);
      notePick('C');
      await this.inv.gain('bosscoat');
    });
  }

  // ── 辦公區的門：讀卡機只認主管外套 → 請你轉身確認背影 → 進辦公區 ──
  private office() {
    return this.guarded(async () => {
      if (!isDone('b.reader')) {
        if (!hasItem('bosscoat')) { sfx('wrong'); await this.dlg.run(readerLocked); return; }
        markDone('b.reader');
        award('f12');
        this.inv.use('bosscoat');
        await this.dlg.run(readerOk);
        // 轉身：背對讀卡機，讓它確認背影
        this.player.setData('dir', 'down');
        this.player.setFrame(idleFrame(PLAYER_SHEET, 'down'));
        sfx('select');
        await this.sleep(1300);
        sfx('correct');
        this.drawDoor(true);
        await this.dlg.run(readerBack);
        await this.dlg.run(officeDoorIntro);
      }
      sfx('door');
      this.fadeTo('NightRoom', { room: 'office', spawn: { x: 240, y: 236 } });
      await this.sleep(2000);
    });
  }

  // ── 結局：保險櫃開了之後。全黑兩秒 → 小記們齊聲「本局——」→ 燈亮、她們齊刷刷轉向櫃台 → 評語 → 手寫小卡特寫 → 送回 ──
  private async finale() {
    this.busy = true;
    stopMusic();
    this.beam.clear();
    const black = this.add.rectangle(0, 0, W, H, 0x000000, 1).setOrigin(0).setDepth(49).setScrollFactor(0);
    this.dark.setAlpha(0);
    await this.sleep(2000);
    await this.dlg.run(blackoutLines);
    sfx('switch');
    playMusic('defect');
    this.cameras.main.flash(220, 255, 255, 255);
    black.destroy();
    // 全體小記整整齊齊轉向櫃台
    [70, 150, 330, 410].forEach((x, i) => {
      const c = this.add.sprite(x, 128 + (i % 2) * 14, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'up')).setScale(CLERK_SHEET.scale ?? 1);
      ysort(c);
    });
    await this.dlg.run(lightsFlash);
    await this.dlg.run(lightsOnA);
    await this.dlg.run(buildReview());   // 小記評語：依你一路的選擇（只影響台詞）
    await this.dlg.run(lightsOnB);
    markDone('end.B');
    award('endB');
    bookEvent('endingB');
    await this.cardCloseup();
    this.fadeTo('Fork', { back: true });
  }

  // 手寫小卡特寫：畫面慢慢推近到小卡，停住，按一下才轉場。內容是私人的，先用【】佔位（story.ts 的 cardLines）
  private cardCloseup() {
    return new Promise<void>(res => {
      sfx('pickup');
      const shade = this.add.rectangle(0, 0, W, H, 0x05070d).setOrigin(0).setDepth(80).setScrollFactor(0).setAlpha(0);
      this.tweens.add({ targets: shade, alpha: 0.94, duration: 600 });
      const card = this.add.container(W / 2, H / 2 - 8).setDepth(81).setScrollFactor(0).setScale(0.55).setAlpha(0);
      const paper = this.add.rectangle(0, 0, 200, 136, 0xfbf6e8).setStrokeStyle(2, 0xc9b98a);
      const lines = this.add.text(0, 0, cardLines.join('\n'), { fontFamily: '"DotGothic16"', fontSize: '11px', color: '#4a3a2a', align: 'center', lineSpacing: 4 }).setOrigin(0.5);
      card.add([paper, lines]);
      this.tweens.add({ targets: card, scale: 1.45, alpha: 1, duration: 1100, ease: 'Cubic.out' });
      const cap = this.add.text(W / 2, H - 22, cardCaption, { fontFamily: '"Noto Sans TC"', fontSize: '9px', color: '#8a90a3' }).setOrigin(0.5).setDepth(82).setScrollFactor(0).setAlpha(0);
      this.tweens.add({ targets: cap, alpha: 1, delay: 1300, duration: 400 });
      this.time.delayedCall(1500, () => {
        const done = () => { this.input.keyboard!.off('keydown', done); this.input.off('pointerdown', done); res(); };
        this.input.keyboard!.on('keydown', done);
        this.input.on('pointerdown', done);
      });
    });
  }

  // 手電筒：左右掃動（第一輪很慢＝教學；之後加速，被照越多次越快）。接電話後朝天花板畫圈；照到玩家就問要不要偽裝
  private sweep() {
    const now = this.time.now, dt = this.game.loop.delta / 1000;
    const tutorial = !isDone('b.sweepTut');
    const parked = now < this.parkUntil;
    if (!this.busy && !this.onCall && !parked) {
      this.phase += dt * (tutorial ? 0.6 : 1.05 + 0.12 * Math.min(this.nCaught, 3));
      if (tutorial && this.phase >= TAU) { markDone('b.sweepTut'); this.tutText?.destroy(); this.tutText = undefined; this.tutorialDone(); }
    }
    let target: number, len = RANGE;
    if (this.onCall) {
      // 天花板畫圈：光點繞著小圈圈移動
      const a = now / 420, sx = CLERK.x + Math.cos(a) * 16, sy = 20 + Math.sin(a) * 5;
      target = Math.atan2(sy - CLERK.y, sx - CLERK.x); len = Math.hypot(sy - CLERK.y, sx - CLERK.x);
    } else if (parked) target = Math.PI / 2 + Math.sin(now / 70) * 0.02;
    else target = Math.PI / 2 + Math.sin(this.phase) * 0.95;
    this.angCur += Phaser.Math.Clamp(Phaser.Math.Angle.Wrap(target - this.angCur), -4.5 * dt, 4.5 * dt);
    const ang = this.angCur;
    const g = this.beam;
    g.clear();
    ([[HALF * 1.6, 0.1], [HALF, 0.2]] as const).forEach(([h, al]) => {
      g.fillStyle(0xfff3b0, al);
      const hh = this.onCall ? h * 0.4 : h;
      g.fillTriangle(CLERK.x, CLERK.y,
        CLERK.x + Math.cos(ang - hh) * len, CLERK.y + Math.sin(ang - hh) * len,
        CLERK.x + Math.cos(ang + hh) * len, CLERK.y + Math.sin(ang + hh) * len);
    });
    if (this.onCall) g.fillStyle(0xfff3b0, 0.35).fillCircle(CLERK.x + Math.cos(ang) * len, CLERK.y + Math.sin(ang) * len, 6);

    this.tickPlant(dt, now);
    if (this.onCall || this.busy || now < this.immuneUntil || this.hidden) return;
    if (this.player.body!.center.y > SAFE_Y) return;
    const dx = this.player.body!.center.x - CLERK.x, dy = this.player.body!.center.y - CLERK.y;
    if (Math.hypot(dx, dy) < RANGE && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang)) < HALF) this.caught();
  }

  private async tutorialDone() {
    if (this.busy) return;
    this.busy = true;
    await this.dlg.run(sweepTutorialDone);
    this.busy = false;
  }

  // 盆栽後面：光照不到，但每站定一陣子葉子就沙沙響；響三次小記就會把光停在盆栽上
  private tickPlant(dt: number, now: number) {
    const b = this.player.body!.center;
    this.hidden = !this.onCall && Math.abs(b.x - PLANT.x) < 16 && b.y > PLANT.y + 2 && b.y < PLANT.y + 34;
    if (!this.hidden || this.busy) { this.hideStill = 0; if (!this.hidden) this.rustles = 0; return; }
    const v = this.player.body!.velocity;
    this.hideStill = Math.hypot(v.x, v.y) < 5 ? this.hideStill + dt : 0;
    if (this.hideStill > 1.2 && now > this.nextRustle) {
      this.nextRustle = now + 1700;
      sfx('rustle');
      this.bubble(PLANT.x, PLANT.y - 24, plantRustle, '#8ee6a0');
      if (++this.rustles >= 3) {
        this.rustles = 0;
        this.bubble(CLERK.x, 18, plantClerk[0].text, '#ff9aa6');
        this.parkUntil = now + 2800;
      }
    }
  }

  private async caught() {
    this.busy = true;
    this.player.setVelocity(0, 0);
    this.nCaught++;
    bump('caught');
    sfx('wrong');
    this.cameras.main.flash(160, 255, 250, 200);
    await this.dlg.run([{ who: '小記', text: '……誰？' }]);
    if (await tryDisguise(this.dlg, 'lobby')) { this.immuneUntil = this.time.now + 4000; this.busy = false; return; }
    await this.miniChase();
  }

  // 小追逐：偽裝失敗。兩位小記追你，跑回後門（畫面下方）就脫身，被追上才送回後門
  private async miniChase() {
    this.beam.clear();
    await this.dlg.run(chaseMiniLobby);
    const chase = new Chase(this, {
      spawns: [{ x: CLERK.x - 30, y: 86 }, { x: CLERK.x + 40, y: 90 }],
      speed: 50, maxSpeed: 64, music: 'chaseOffice', after: 'stealth',
      escape: () => this.player.y > SAFE_Y + 8,
      onEscape: () => { chase.destroy(); this.busy = true; this.dlg.run(chaseMiniSafe).then(() => { this.immuneUntil = this.time.now + 3000; this.busy = false; }); },
      onCaught: async () => {
        chase.destroy();
        this.busy = true;
        await this.dlg.run(sentBackLobby);   // 後門的大叔假裝沒看到你
        this.player.setPosition(SPAWN.x, SPAWN.y + 16);
        this.immuneUntil = this.time.now + 2500;
        this.busy = false;
      },
    });
    this.busy = false;
  }

  // 大追逐：衝出辦公區之後，大廳所有窗口的小記一起追。跑到後門（畫面正下方的門）就贏
  private async lobbyChase() {
    this.busy = true;
    await this.dlg.run(chaseLobbyGo);
    const start = { x: BACK_SPAWN.x, y: BACK_SPAWN.y + 16 };
    const chase = new Chase(this, {
      // 開闊的大廳：四位追兵種類不同（紅＝快、藍＝守在後門堵路）；中央盆栽可以躲（Z）
      spawns: [{ x: 50, y: 92, kind: 'normal' }, { x: 190, y: 90, kind: 'fast' }, { x: 50, y: 170, kind: 'lead' }, { x: 290, y: 214, kind: 'block' }],
      speed: 52, maxSpeed: 68, music: 'chaseFinal', after: 'chaseFinal',
      skills: true, hides: [{ x: PLANT.x, y: PLANT.y + 12 }], goal: { x: W / 2, y: 250 },
      escape: () => this.player.y > 246 && Math.abs(this.player.x - W / 2) < 34,
      onEscape: async () => {
        chase.destroy();
        this.busy = true;
        this.lit = true;
        await this.dlg.run(chaseWin);
        this.finale();
      },
      onCaught: async () => {
        this.busy = true;
        await this.dlg.run(chaseBigCaught);
        this.player.setPosition(start.x, start.y);
        chase.restart();
        this.busy = false;
      },
    });
    this.busy = false;
  }

  update() {
    this.tickLobby();
    if (!this.lit && !this.leaving && !this.chase && !this.hb.chase) this.sweep();
  }
}
