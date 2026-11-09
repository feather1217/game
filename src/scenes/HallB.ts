import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { isDone, markDone, setCheckpoint, hasItem } from '../systems/flags';
import { Inventory } from '../systems/inventory';
import { sfx, playMusic } from '../systems/audio';
import { award, bookEvent, bump } from '../systems/book';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { tryDisguise } from '../systems/disguise';
import { Chase } from '../systems/chase';
import {
  hallBIntro, chaseMiniLobby, chaseMiniSafe, chaseLobbyGo, chaseBigCaught, chaseWin, uncleMeet, phoneScene, uncleAfter, nightBoard, counterSign, counterOnPhone, counterNote,
  readerLocked, readerOk, coatFound, coatGone, lightsOn, officeDoorIntro, sentBack,
} from '../data/story';

export interface HallBData { back?: boolean; finale?: boolean; chase?: boolean }

const CLERK = { x: W / 2, y: 60 };   // 手電筒的位置（小記站在櫃台後）
const RANGE = 215;                   // 光能照多遠
const HALF = 0.2;                    // 光柱半角（弧度）
const SPAWN = { x: W / 2, y: 228 };
const BACK_SPAWN = { x: 430, y: 100 };   // 從辦公區回到大廳：辦公區的門前
const SAFE_Y = 232;                  // 身體中心超過這條線（靠近後門）手電筒照不到，不然一進場就被抓
const DOOR = { x: 446, y: 52 };      // 辦公區的門

// 5B 叛逃線・夜間潛入（第一站：大廳）。完整路線見 story.ts 的「5B 擴充」：
//  ① 躲小記巡邏：手電筒左右掃，照到可以賭偽裝（盆栽），失敗送回後門 → 跑到大叔那裡
//  ② 大叔借手機打給贊助者，小記講電話、手電筒照天花板
//  ③ 辦公區讀卡機只認制服：公告欄提示「主管外套遺留於等候椅」→ 拿外套穿上 → 進辦公區（NightRoom）
//  ④ 主管室保險櫃開了以後回到這裡（data.finale）：燈亮、小記「本局已等候多時」→ 叛逃結局
export class HallB extends LobbyBase {
  private dark!: Phaser.GameObjects.Rectangle;
  private beam!: Phaser.GameObjects.Graphics;
  private doorG!: Phaser.GameObjects.Graphics;
  private lit = false;
  private hb: HallBData = {};
  private inv!: Inventory;

  constructor() { super('HallB'); }
  init(d: HallBData) { super.init(); this.hb = d ?? {}; }

  create() {
    // 重新進 B 線時，已經打開過辦公區的門就直接進辦公區
    if (!this.hb.back && !this.hb.finale && !this.hb.chase && isDone('b.reader')) { this.scene.start('NightRoom', { room: 'office' }); return; }
    this.lit = !!this.hb.finale;
    this.initLobby();
    playMusic(this.lit ? 'bureau' : 'stealth');
    setCheckpoint('Fork');

    const clerk = this.add.sprite(CLERK.x, 56, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, clerk);
    ysort(clerk);
    this.put(W / 2, 63, 'counter', 0.52, '櫃台', () => this.look([...counterSign, ...counterNote, ...(isDone('b.phone') ? counterOnPhone : [])]));
    this.put(40, 34, 'board', 0, '公告欄', () => this.look(nightBoard));
    this.put(24, 138, 'vending', 0.55);
    this.put(458, 138, 'photobooth', 0.55);
    this.put(24, 242, 'plant', 0.4);
    this.put(456, 242, 'plant', 0.4);
    [150, 330].forEach(x => [190, 220].forEach(y => {
      // 右邊後排的等候椅，椅背掛著主管外套
      if (x === 330 && y === 190) this.put(x, y, 'bench', 0.7, '等候椅', () => this.coat());
      else this.put(x, y, 'bench', 0.7);
    }));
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
    if (!isDone('b.intro')) {
      this.busy = true;
      this.dlg.run(hallBIntro).then(() => { markDone('b.intro'); this.busy = false; });
    }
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

  // ── 大叔 ──
  private talkUncle() {
    return this.guarded(async () => {
      if (isDone('b.phone')) { await this.dlg.run(uncleAfter); return; }
      await this.dlg.run(uncleMeet);
      sfx('select');
      await this.dlg.run(phoneScene);
      markDone('b.phone');
      await this.dlg.run(uncleAfter);
    });
  }

  // ── 等候椅：主管外套 ──
  private coat() {
    return this.guarded(async () => {
      if (hasItem('bosscoat') || isDone('b.reader')) { await this.dlg.run(coatGone); return; }
      await this.dlg.run(coatFound);
      await this.inv.gain('bosscoat');
    });
  }

  // ── 辦公區的門：讀卡機只認主管外套 → 進辦公區 ──
  private office() {
    return this.guarded(async () => {
      if (!isDone('b.reader')) {
        if (!hasItem('bosscoat')) { sfx('wrong'); await this.dlg.run(readerLocked); return; }
        markDone('b.reader');
        sfx('correct');
        award('f12');
        this.inv.use('bosscoat');
        this.drawDoor(true);
        await this.dlg.run(readerOk);
        await this.dlg.run(officeDoorIntro);
      }
      sfx('door');
      this.fadeTo('NightRoom', { room: 'office', spawn: { x: 240, y: 236 } });
      await this.sleep(2000);
    });
  }

  // ── 結局：保險櫃開了之後，燈亮、小記「本局已等候多時」（叛逃結局，紅內褲由她親手給）──
  private async finale() {
    this.busy = true;
    sfx('switch');
    await this.sleep(700);
    await this.dlg.run(lightsOn);
    markDone('end.B');
    award('endB');
    bookEvent('endingB');
    this.fadeTo('Fork', { back: true });
  }

  // 手電筒：左右掃動；接電話後照天花板。照到玩家就問要不要偽裝
  private sweep() {
    const free = isDone('b.phone');
    const ang = free ? -Math.PI / 2 : Math.PI / 2 + Math.sin(this.time.now / 1000 * 1.05) * 0.95;
    const len = free ? 36 : RANGE;
    const g = this.beam;
    g.clear();
    ([[HALF * 1.6, 0.1], [HALF, 0.2]] as const).forEach(([h, al]) => {
      g.fillStyle(0xfff3b0, al);
      g.fillTriangle(CLERK.x, CLERK.y,
        CLERK.x + Math.cos(ang - h) * len, CLERK.y + Math.sin(ang - h) * len,
        CLERK.x + Math.cos(ang + h) * len, CLERK.y + Math.sin(ang + h) * len);
    });
    if (free || this.busy || this.time.now < this.immuneUntil) return;
    if (this.player.body!.center.y > SAFE_Y) return;
    const dx = this.player.body!.center.x - CLERK.x, dy = this.player.body!.center.y - CLERK.y;
    if (Math.hypot(dx, dy) < RANGE && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang)) < HALF) this.caught();
  }

  private async caught() {
    this.busy = true;
    this.player.setVelocity(0, 0);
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
      speed: 50, maxSpeed: 64,
      escape: () => this.player.y > SAFE_Y + 8,
      onEscape: () => { chase.destroy(); this.busy = true; this.dlg.run(chaseMiniSafe).then(() => { this.immuneUntil = this.time.now + 3000; this.busy = false; }); },
      onCaught: async () => {
        chase.destroy();
        this.busy = true;
        await this.dlg.run(sentBack('後門'));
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
      spawns: [{ x: 50, y: 92 }, { x: 150, y: 86 }, { x: 240, y: 94 }, { x: 50, y: 170 }],
      speed: 54, maxSpeed: 71,
      escape: () => this.player.y > 246 && Math.abs(this.player.x - W / 2) < 34,
      onEscape: async () => {
        chase.destroy();
        this.busy = true;
        this.lit = true;
        await this.dlg.run(chaseWin);
        this.tweens.add({ targets: this.dark, alpha: 0, duration: 350 });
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
