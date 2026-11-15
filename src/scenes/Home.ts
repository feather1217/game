import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue, Line } from '../systems/dialogue';
import { addPlayer, movePlayer, actionPressed, nearest, prop, Interactable } from '../systems/room';
import { check } from '../systems/verify';
import { isDone, markDone, setFlag, getFlag, setCheckpoint, playerName, hasItem } from '../systems/flags';
import { Inventory } from '../systems/inventory';
import { askCode, askText } from '../ui/controls';
import { openSqlConsole } from '../ui/sqlConsole';
import { showViewer } from '../ui/viewer';
import { punish } from '../ui/punishWheel';
import { setupCamera, ZOOM } from '../systems/display';
import { playPropFx } from '../systems/propFx';
import { bump, award, ownsBook, giveBook, bookEvent } from '../systems/book';
import { playMusic, sfx } from '../systems/audio';
import { CLUES } from '../data/art';
import { ROOMS, RoomDef, Exit, SEAL_LABEL } from '../data/rooms';
import { wallRects } from '../art/home';
import type { Dir } from '../data/sprites';
import { HUNT_STEPS } from '../data/hunt';
import {
  homeIntro, sofaFind, sofaAgain,
  wiiNoRemote, wiiScreenTitle, wiiPlaceholder, wiiActions, wiiPrompt, wiiRight, wiiWrong, wiiAgain,
  pcNoDisk, pcInsert, pcCancel, pcRight, pcAgain, shelfSql, shelfConsole, shelfWrong,
  drawerLocked, drawerPrompt, drawerWrong, drawerOpen, drawerAgain, HOME_LOOKS, sealLook, doorSealLook,
  memoryIntro, memoryLines, choice1Prompt, choice1, chapter1End, CHAPTER_TITLES,
  huntIntro, huntHud, huntLook, huntPrompt, huntCancel, huntWrong, huntRight, huntNext, huntDone, frontDoorPrompt, frontDoorOptions,
  huntWarrantTitle, huntWarrant, huntArrow, huntBanner, huntHere, huntFound, CH1_TASKS, huntPieceAsk, huntPieceOptions,
  ch3Out, CH3_TASKS, CH4_TASK, frontDoorAgain, balconyLockLook, balconyPrompt, balconyWrong, balconyOpen, ch3End, FIELD_LEN,
} from '../data/story';

export interface HomeData { room?: string; door?: string }

// 家（主場景）：一個房間一個畫面，走到門口淡出、從下一個房間對應的門走出來。
// 房間格局在 data/rooms.ts，美術在 art/home.ts。目前所在的房間存在旗標 homeRoom，重新整理會回到同一間。
//
// 第一科謎題鏈（跨房間）：
//   客廳沙發（遙控器）→ 客廳電視旁的 Wii（看圖找四位數 → 磁片）→ 主臥電腦（SQL → 稽核報告）
//   → 次臥儲物櫃字母鎖（報告頁尾二進位 → 錄影帶）→ 收假記憶＋選擇 1 → 結算
// 進度存在 done：ch1.intro / ch1.remote / ch1.wii / ch1.sql / ch1.drawer / ch1.memory / ch1
//
// 第二科・實境搜查（data/hunt.ts）：輪到的家具發光 → 現實中同一件家具找紙條 → 輸入答案 → 下一件發光。
// 進度存在旗標 hunt.step（第幾個），done：ch2.intro / ch2。過關後大門可以出門（第三科）。

const huntStep = () => getFlag<number>('hunt.step') ?? 0;
const huntTarget = () => (isDone('ch1') && !isDone('ch2') ? HUNT_STEPS[huntStep()] : undefined);

// 關燈後的暗度（0＝不變、1＝全黑）
const DARK = 0.85;

export class Home extends Phaser.Scene {
  dlg!: Dialogue;
  inv!: Inventory;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  room!: RoomDef;
  door?: string;
  leaving = false;
  busy = false; // 謎題介面開著／等待驗證時，不接受新的互動
  propImgs = new Map<string, Phaser.GameObjects.Image>();   // 家具 key → 圖（第二科發光用）
  huntGlow: Phaser.GameObjects.GameObject[] = [];
  huntText!: Phaser.GameObjects.Text;

  constructor() { super('Home'); }

  init(data: HomeData) {
    this.busy = false; this.leaving = false; this.lastTask = undefined;
    const id = data?.room ?? getFlag<string>('homeRoom') ?? 'living';
    this.room = ROOMS[id] ?? ROOMS.living;
    this.door = data?.door;
    setFlag('homeRoom', this.room.id);
  }

  // HD-2D 光影：窗戶照進來的光束（慢慢呼吸）、側窗光裡的灰塵、檯燈和螢幕的柔光
  private addLighting(d: RoomDef) {
    if (!this.textures.exists('softglow')) {
      const tex = this.textures.createCanvas('softglow', 64, 64)!;
      const g = tex.context.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      tex.context.fillStyle = g; tex.context.fillRect(0, 0, 64, 64); tex.refresh();
    }
    // 一開始就設成最暗的亮度，等延遲結束才開始呼吸（不然延遲期間會是全亮）
    const breathe = (obj: Phaser.GameObjects.GameObject & { setAlpha(a: number): unknown }, lo: number, hi: number, ms: number) => {
      obj.setAlpha(lo);
      this.tweens.add({ targets: obj, alpha: hi, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: Math.random() * ms });
    };
    const floorTop = 8 + d.face;
    // 光只照在地板上：用房間地板範圍當遮罩，超出牆壁的部分切掉
    const maskShape = this.make.graphics({}, false);
    maskShape.fillStyle(0xffffff).fillRect(16, floorTop, d.w - 32, d.h - 14 - floorTop);
    const floorMask = maskShape.createGeometryMask();
    const beam = (pts: number[], ms: number) => {
      const g = this.add.graphics().setDepth(31).setBlendMode(Phaser.BlendModes.ADD).setMask(floorMask);
      const poly: Phaser.Geom.Point[] = [];
      for (let i = 0; i < pts.length; i += 2) poly.push(new Phaser.Geom.Point(pts[i], pts[i + 1]));
      g.fillStyle(0xffc890, 1).fillPoints(poly, true);
      breathe(g, 0.05, 0.11, ms);
    };
    // 上牆的落地窗：光往右下斜斜照進來
    d.exits.filter(e => e.side === 'n' && e.kind === 'glass').map(e => [e.from, e.to - e.from])
      .concat((d.windows ?? []).filter(w => w.style !== 'zebra').map(w => [w.x, w.w]))
      .forEach(([x, w]) => beam([x, floorTop, x + w, floorTop, x + w + 60, floorTop + 100, x + 50, floorTop + 100], 4200));
    // 斑馬簾的窗：光被葉片切成一條一條，短短地落在窗下
    (d.windows ?? []).filter(w => w.style === 'zebra').forEach(w => {
      for (let k = 0; k < 5; k++) {
        const y0 = floorTop + k * 7, y1 = y0 + 3.5, dx0 = (y0 - floorTop) * 0.35, dx1 = (y1 - floorTop) * 0.35;
        beam([w.x + dx0, y0, w.x + w.w + dx0, y0, w.x + w.w + dx1, y1, w.x + dx1, y1], 4200);
      }
    });
    // 左右牆的窗戶：光橫著照進房間、越遠越往下偏，光裡飄著灰塵
    (d.sideWindows ?? []).forEach(sw => {
      const west = sw.side === 'w', x0 = west ? 16 : d.w - 16, dx = west ? 75 : -75;
      beam([x0, sw.from, x0, sw.to, x0 + dx, sw.to + 34, x0 + dx, sw.from + 34], 5200);
      this.add.particles(0, 0, 'px', {
        x: { min: Math.min(x0, x0 + dx), max: Math.max(x0, x0 + dx) }, y: { min: sw.from + 6, max: sw.to + 20 },
        lifespan: 7000, frequency: 520, quantity: 1,
        speedX: { min: -2, max: 2 }, speedY: { min: -2, max: 2 },
        scale: 0.5, alpha: { start: 0.7, end: 0 }, blendMode: 'ADD', tint: 0xffe0b0,
      }).setDepth(32);
    });
    // 檯燈、螢幕：一圈柔光，螢幕會微微閃
    (d.lights ?? []).forEach(l => {
      const img = this.add.image(l.x, l.y, 'softglow').setDepth(31).setBlendMode(Phaser.BlendModes.ADD).setTint(l.color).setScale((l.r * 2) / 64);
      if (l.flicker) breathe(img, 0.22, 0.34, 900 + Math.random() * 700); else breathe(img, 0.35, 0.45, 3000);
    });
  }

  // 電燈開關：按一下那盞燈管的範圍暗下來（窗外夕陽、檯燈、螢幕的光還在），再按一下亮回來；每個開關各自記住
  private addSwitches(d: RoomDef) {
    (d.wallDecor ?? []).filter(dc => dc.kind === 'switch').forEach((dc, i) => {
      const key = `lightsOff.${d.id}.${i}`;
      const a = dc.area ?? { x: 0, y: 0, w: d.w, h: d.h };
      const dark = this.add.rectangle(a.x, a.y, a.w, a.h, 0x0a0c1e, 1).setOrigin(0).setDepth(30.5).setAlpha(getFlag<boolean>(key) ? DARK : 0);
      const mid = dc.x + dc.w / 2;
      // 站在哪裡按得到：開關前面一點的地板
      const spot = dc.side === 's' ? { x: mid, y: d.h - 20, ay: d.h - 24 }
        : dc.side === 'w' ? { x: (dc.wx ? dc.wx + 4 : 16) + 8, y: mid + 6, ay: mid - 6 }
        : dc.side === 'e' ? { x: (dc.wx ? dc.wx - 4 : d.w - 16) - 8, y: mid + 6, ay: mid - 6 }
        : { x: mid, y: 8 + d.face + 6, ay: 8 + d.face - 26 };
      // 關燈時開關會微微發亮（找得到在哪）
      const plate = dc.side === 's' ? { x: mid, y: d.h - 9 }
        : dc.side === 'w' ? { x: (dc.wx ? dc.wx + 4 : 16) - 4, y: mid }
        : dc.side === 'e' ? { x: (dc.wx ? dc.wx - 4 : d.w - 16) + 4, y: mid }
        : { x: mid, y: 8 + d.face - 27 };
      const lit = this.add.image(plate.x, plate.y, 'softglow').setDepth(31).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xffe8a0).setScale(16 / 64).setVisible(!!getFlag<boolean>(key));
      this.tweens.add({ targets: lit, alpha: { from: 0.5, to: 1 }, duration: 700, yoyo: true, repeat: -1 });
      this.interactables.push({
        x: spot.x, y: spot.y, label: '開關', ay: spot.ay,
        fn: () => {
          const off = !getFlag<boolean>(key);
          setFlag(key, off);
          if (!off && d.id === 'living' && i === 0) markDone('ch1.light');   // 第一科：一進家門先開客廳的燈
          bump('switch');
          sfx('switch');
          lit.setVisible(off);
          this.tweens.add({ targets: dark, alpha: off ? DARK : 0, duration: 120 });
        },
      });
    });
  }

  create() {
    setCheckpoint('Home');
    if (isDone('prologue') && !ownsBook()) giveBook();   // 加入小書之前的舊存檔：補發
    // 已經過的進度補歸檔（已取得的頁面會略過）
    // 謎題的答案 ID → 代表「已經解開」的進度
    const solved: Record<string, string> = { decoderlock: 'pro.unlock', checkin: 'prologue', wii: 'ch1.wii', shelf: 'ch1.sql', drawer: 'ch1.drawer' };
    Object.entries(solved).forEach(([ev, done]) => { if (isDone(done)) bookEvent(ev); });
    ['prologue', 'ch1', 'ch2', ...HUNT_STEPS.map((_, i) => 'hunt' + (i + 1))].forEach(ev => {
      if (ev.startsWith('hunt') ? huntStep() >= Number(ev.slice(4)) : isDone(ev)) bookEvent(ev);
    });
    setupCamera(this);
    playMusic('home');
    const d = this.room;
    this.cameras.main.setBackgroundColor('#140d08');
    this.interactables = [];
    this.physics.world.setBounds(0, 0, d.w, d.h);

    // 底圖（照 data/rooms.ts 自動畫，或擁有者的手繪 bg-room-<id>；一律縮成房間寬）
    const bg = this.add.image(0, 0, 'bg-room-' + d.id).setOrigin(0);
    bg.setScale(d.w / bg.width);

    // 牆壁碰撞（照格局算出來，看不見）
    const solids: Phaser.GameObjects.Zone[] = wallRects(d).map(rc => this.zone(rc.x, rc.y, rc.w, rc.h, true));

    // 家具
    const put = (x: number, y: number, key: string, base: number, label?: string, fn?: (img: Phaser.GameObjects.Image) => void) => {
      const { img, zone } = prop(this, x, y, key, base);
      if (zone) solids.push(zone);
      // 互動範圍＝家具的碰撞框（沒有碰撞的用圖的下半）：站在任何一邊都按得到
      const rect = zone
        ? { x: zone.x - zone.width / 2, y: zone.y - zone.height / 2, w: zone.width, h: zone.height }
        : { x: x - img.displayWidth / 2, y, w: img.displayWidth, h: img.displayHeight / 2 };
      if (fn) this.interactables.push({
        x, y: zone ? zone.y + zone.height / 2 + 2 : y + img.displayHeight / 2 + 6,
        label: label ?? key, fn: () => fn(img), ay: y - img.displayHeight / 2 - 8, rect,
      });
      return img;
    };
    // 不是家具但能調查的東西（窗戶、地墊、牆上的畫）
    (d.looks ?? []).forEach(l => this.interactables.push({
      x: l.x + l.w / 2, y: l.y + l.h, label: l.act, fn: () => this.act(l.act), ay: l.y - 4, rect: l,
    }));
    this.propImgs.clear();
    d.props.forEach(p => {
      const img = put(p.x, p.y, p.key, p.base ?? 0.6, p.act, p.act ? im => this.act(p.act!, im, p.key) : undefined);
      if (!this.propImgs.has(p.key)) this.propImgs.set(p.key, img);
    });

    // 門：還沒開放的擋起來；打開的放一個看不見的感應區，走進去就換房間
    const exitZones: { zone: Phaser.GameObjects.Zone; exit: Exit }[] = [];
    d.exits.forEach(e => {
      const sealed = !!e.seal && !isDone(e.seal);
      const r = this.exitRect(e);
      if (sealed) {
        // 還沒開放的門：不貼東西，擋住，互動時說不得進入
        solids.push(this.zone(r.x, r.y, r.w, r.h, true));
        const sp = this.sealPos(e);
        const label = SEAL_LABEL[e.seal!] ?? '';
        const lines = (e.kind === 'front' ? doorSealLook : sealLook)
          .map(l => ({ ...l, text: l.text.replace('{label}', label).replace('{door}', e.label ?? '門口') }));
        const ip = this.insidePoint(e, 10);
        this.interactables.push({ x: ip.x, y: ip.y, label: e.label ?? '門', fn: () => (e.id === 'backBalcony' && isDone('ch3.out') ? this.balconyLock() : this.look(lines)), ay: sp.y - 16 });
      } else if (e.id === 'backBalcony') {
        solids.push(this.zone(r.x, r.y, r.w, r.h, true));
        const ip = this.insidePoint(e, 10);
        this.interactables.push({ x: ip.x, y: ip.y, label: e.label ?? '後陽台', fn: () => this.goBalcony(), ay: this.sealPos(e).y - 16 });
      } else if (e.target) {
        exitZones.push({ zone: this.zone(r.x, r.y, r.w, r.h, false), exit: e });
      } else if (e.kind === 'front') {
        // 大門解封後（第二科過關）：擋著，互動時問要不要出門（第三科）
        solids.push(this.zone(r.x, r.y, r.w, r.h, true));
        const ip = this.insidePoint(e, 10);
        this.interactables.push({ x: ip.x, y: ip.y, label: e.label ?? '門', fn: () => this.goOut(), ay: this.sealPos(e).y - 16 });
      } else {
        solids.push(this.zone(r.x, r.y, r.w, r.h, true));   // 沒有通往哪裡的門（前陽台落地窗）：一直擋著
      }
    });

    // 氛圍：暖黃昏色調、窗光裡的灰塵、四角微暗
    this.add.rectangle(0, 0, W, H, 0xff9a3c, 0.06).setOrigin(0).setDepth(40).setScrollFactor(0);
    if (!this.textures.exists('px')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff).fillRect(0, 0, 2, 2); g.generateTexture('px', 2, 2); g.destroy();
    }
    const lightSrc = [...(d.windows ?? []).map(w => [w.x, w.w]), ...d.exits.filter(e => e.side === 'n' && e.kind === 'glass').map(e => [e.from, e.to - e.from])];
    lightSrc.forEach(([x, w]) => this.add.particles(0, 0, 'px', {
      x: { min: x, max: x + w + 50 }, y: { min: d.face + 10, max: d.face + 110 },
      lifespan: 6000, frequency: 620, quantity: 1,
      speedX: { min: -1, max: 3 }, speedY: { min: -3, max: 1 },
      scale: 0.5, alpha: { start: 0.6, end: 0 }, blendMode: 'ADD', tint: 0xffd8a0,
    }).setDepth(32));
    this.addLighting(d);
    // 第一科第一次進家門：客廳和廚房的燈是關著的，要先開燈
    if (!isDone('ch1.intro') && !isDone('ch1.dark')) {
      setFlag('lightsOff.living.0', true); setFlag('lightsOff.living.1', true);
      markDone('ch1.dark');
    }
    this.addSwitches(d);
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.8, 0.3);

    // 左上角：科目＋房間名稱（進房間時淡入一下）
    this.add.text(6, 5, isDone('ch1') ? CHAPTER_TITLES.ch2 : CHAPTER_TITLES.ch1, {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffe0b0', backgroundColor: '#1a120ccc', padding: { x: 5, y: 2 },
    }).setDepth(41).setScrollFactor(0);
    // 第二科：搜查進度與目標房間（一直顯示）
    this.huntText = this.add.text(6, 37, '', {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffd36b', backgroundColor: '#1a120ccc', padding: { x: 5, y: 2 },
    }).setDepth(41).setScrollFactor(0);
    this.huntGlow = [];
    this.paintHunt();
    const label = this.add.text(6, 21, d.name, {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#fff6e4', backgroundColor: '#1a120ccc', padding: { x: 5, y: 2 },
    }).setDepth(41).setScrollFactor(0).setAlpha(0);
    this.tweens.add({ targets: label, alpha: 1, duration: 250, delay: 150, hold: 1600, yoyo: true });

    // 主角：從哪扇門進來就站在那扇門內側，臉朝房間裡
    const entry = this.door ? d.exits.find(e => e.id === this.door) : undefined;
    const spawn = entry ? this.insidePoint(entry, 22) : d.spawn;
    const face: Dir = !entry ? 'up' : ({ n: 'down', s: 'up', e: 'left', w: 'right' } as Record<string, Dir>)[entry.side];
    this.player = addPlayer(this, spawn.x, spawn.y - 16, face);
    this.physics.add.collider(this.player, solids);
    exitZones.forEach(({ zone, exit }) => this.physics.add.overlap(this.player, zone, () => this.goThrough(exit)));

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);
    this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)));
    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setOrigin(0.5, 1).setDepth(35).setVisible(false);

    this.followCamera(true);
    this.cameras.main.fadeIn(entry ? 200 : 400, 0, 0, 0);
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });

    this.intro();
  }

  private zone(x: number, y: number, w: number, h: number, solid: boolean) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, solid);
    return z;
  }

  // 門口的感應區（就在牆的缺口上）
  private exitRect(e: Exit) {
    const d = this.room, len = e.to - e.from;
    switch (e.side) {
      case 'n': return { x: e.from, y: 2, w: len, h: d.face - 4 };
      case 's': return { x: e.from, y: d.h - 10, w: len, h: 10 };
      case 'w': return { x: 0, y: e.from, w: 7, h: len };
      default: return { x: d.w - 7, y: e.from, w: 7, h: len };
    }
  }

  // 門內側一點點的位置（腳底座標），用來放主角或互動點
  private insidePoint(e: Exit, inset: number) {
    const d = this.room, mid = (e.from + e.to) / 2;
    switch (e.side) {
      case 'n': return { x: mid, y: 8 + d.face + inset };
      case 's': return { x: mid, y: d.h - 2 - inset };
      case 'w': return { x: 16 + inset, y: mid + 10 };
      default: return { x: d.w - 16 - inset, y: mid + 10 };
    }
  }

  // 門的位置（互動提示箭頭用）
  private sealPos(e: Exit) {
    const d = this.room, mid = (e.from + e.to) / 2;
    switch (e.side) {
      case 'n': return { x: mid, y: 8 + d.face / 2 };
      case 's': return { x: mid, y: d.h - 10 };
      case 'w': return { x: 10, y: mid };
      default: return { x: d.w - 10, y: mid };
    }
  }

  // 走進門口：淡出 → 重開這個場景載入下一個房間
  private goThrough(e: Exit) {
    if (this.leaving || this.busy || this.dlg.active || !e.target) return;
    this.leaving = true;
    this.player.setVelocity(0, 0);
    sfx('door');
    this.cameras.main.fadeOut(180, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ room: e.target!.room, door: e.target!.exit } as HomeData));
  }

  // 房間比畫面小就置中；比畫面大就跟著主角（捲動量對齊螢幕像素，像素圖才不會抖）
  private followCamera(snap = false) {
    const cam = this.cameras.main, d = this.room;
    const tx = d.w <= W ? (d.w - W) / 2 : Phaser.Math.Clamp(this.player.x - W / 2, 0, d.w - W);
    const ty = d.h <= H ? (d.h - H) / 2 : Phaser.Math.Clamp(this.player.y - 16 - H / 2, 0, d.h - H);
    const k = snap ? 1 : 0.14;
    const nx = cam.scrollX + (tx - cam.scrollX) * k, ny = cam.scrollY + (ty - cam.scrollY) * k;
    cam.setScroll(Math.round(nx * ZOOM) / ZOOM, Math.round(ny * ZOOM) / ZOOM);
  }

  async intro() {
    // 第一次進家裡才播開場
    if (!isDone('ch1.intro')) {
      await this.guarded(() => this.dlg.run(homeIntro));
      markDone('ch1.intro');
    }
    if (isDone('ch1') && !isDone('ch2.intro')) {
      await this.guarded(async () => {
        await this.dlg.run(huntIntro);
        sfx('stamp');
        await showViewer({ title: huntWarrantTitle, text: huntWarrant, mono: true, actions: ['受理'] });
      });
      markDone('ch2.intro');
    }
    // 走進目標所在的房間：小記提醒一次（每個證物各一次）
    const t = huntTarget();
    if (t && t.room === this.room.id && getFlag<number>('hunt.here') !== huntStep()) {
      setFlag('hunt.here', huntStep());
      sfx('pickup');
      await this.guarded(() => this.dlg.run(huntHere));
    }
    await this.maybeFinish();
  }

  // ── 第二科・實境搜查 ──
  // 輪到的家具：金色發光＋往上飄的亮點；左上角顯示進度和目標房間
  paintHunt() {
    this.huntGlow.forEach(o => o.destroy());
    this.huntGlow = [];
    const t = huntTarget();
    this.huntText.setVisible(!!t);
    if (!t) return;
    this.huntText.setText(huntHud.replace('{n}', String(huntStep())).replace('{all}', String(HUNT_STEPS.length)).replace('{room}', ROOMS[t.room].name));
    // 目標在別的房間：往那個方向的門口放一個跳動的金色箭頭
    if (t.room !== this.room.id) {
      const e = this.room.exits.find(x => x.target?.room === t.room) ?? this.room.exits.find(x => x.target?.room === 'hall');
      if (!e) return;
      const p = this.insidePoint(e, 16);
      const sym = { n: '▲', s: '▼', w: '◀', e: '▶' }[e.side];
      const arrow = this.add.text(p.x, p.y, `${sym}\n${huntArrow}`, {
        fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffd36b', align: 'center', stroke: '#1a120c', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(34);
      const dx = e.side === 'w' ? -4 : e.side === 'e' ? 4 : 0, dy = e.side === 'n' ? -4 : e.side === 's' ? 4 : 0;
      this.tweens.add({ targets: arrow, x: p.x + dx, y: p.y + dy, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.huntGlow.push(arrow);
      return;
    }
    const img = this.propImgs.get(t.prop);
    if (!img) return;
    const glow = this.add.image(img.x, img.y, img.texture.key).setScale(img.scaleX, img.scaleY)
      .setDepth(img.depth + 0.01).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd36b).setAlpha(0.15);
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const w = img.displayWidth / 2, h = img.displayHeight / 2;
    const sparks = this.add.particles(0, 0, 'px', {
      x: { min: img.x - w, max: img.x + w }, y: { min: img.y - h, max: img.y + h },
      lifespan: 900, frequency: 160, quantity: 1, speedY: { min: -14, max: -6 },
      scale: { start: 0.7, end: 0 }, alpha: { start: 1, end: 0 }, tint: 0xfff1b8, blendMode: 'ADD',
    }).setDepth(33);
    this.huntGlow.push(glow, sparks);
  }

  hunt() {
    return this.guarded(async () => {
      const t = huntTarget();
      if (!t) return;
      await this.dlg.run(huntLook);
      if (t.answer) {
        const v = await askText(huntPrompt, '答案');
        if (!v?.trim()) { await this.dlg.run(huntCancel); return; }
        if (!(await check(t.answer, v))) {
          sfx('wrong');
          await this.dlg.run(huntWrong);
          await punish();
          return;
        }
      } else if (await this.dlg.choose(huntPieceAsk, huntPieceOptions) !== 0) {
        // 只放拼圖的點：沒有謎題，確認收好就過
        await this.dlg.run(huntCancel);
        return;
      }
      sfx('correct');
      const n = huntStep() + 1;
      setFlag('hunt.step', n);
      if (!t.answer) bookEvent('hunt' + n);   // 有答案的點在 check() 答對時就通知小書了
      await this.huntStamp(n);
      await this.dlg.run(huntFound[n - 1] ?? []);
      await this.dlg.run(huntRight);
      if (n < HUNT_STEPS.length) {
        this.paintHunt();
        const next = HUNT_STEPS[n];
        // 下一個就在同一間：不用走，直接看到它亮起來
        if (next.room === this.room.id) { sfx('pickup'); setFlag('hunt.here', n); }
        await this.dlg.run(huntNext.map(l => ({ ...l, text: l.text.replace('{room}', ROOMS[next.room].name) })));
        return;
      }
      // 最後一件：過關、大門解封（重開這個房間讓大門變成可以出門）
      await this.dlg.run(huntDone);
      markDone('ch2');
      award('ch2');
      bookEvent('ch2');
      this.scene.restart({ room: this.room.id } as HomeData);
    });
  }

  // 找到一個證物：畫面中央蓋章「證物 n / 8　登記完成」
  private huntStamp(n: number) {
    sfx('stamp');
    const t = this.add.text(W / 2, H / 2 - 20, huntBanner.replace('{n}', String(n)).replace('{all}', String(HUNT_STEPS.length)), {
      fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ff6b78', backgroundColor: '#1a120cee', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(60).setScale(2.2).setAngle(-6).setAlpha(0);
    return new Promise<void>(res => {
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 180, ease: 'Back.out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 1100, duration: 250, onComplete: () => { t.destroy(); res(); } });
    });
  }

  // 第二科過關後的大門：確認拼圖拼好了 → 出門（第三科還沒做，先到施工中）
  goOut() {
    return this.guarded(async () => {
      // 已經出發過（第三科外勤中）：不再重來一次
      if (isDone('ch3.out')) { await this.dlg.run(frontDoorAgain); return; }
      if (await this.dlg.choose(frontDoorPrompt, frontDoorOptions) !== 0) return;
      await this.dlg.run(ch3Out);
      markDone('ch3.out');
      this.busy = true;
      sfx('door');
      this.cameras.main.fadeOut(350, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('Transition', {
          to: 'Home', step: 3, total: 5, title: '通過',
          line: '第三科：戶外活動', nextLabel: '外勤（現實）',
        });
      });
    });
  }

  // 第三科：回家後在後陽台的門輸入現場看到的詞（和外勤驗證頁同一個答案）。答錯不跳懲罰轉盤
  balconyLock() {
    return this.guarded(async () => {
      await this.dlg.run(balconyLockLook(FIELD_LEN));
      const v = await askText(balconyPrompt, '');
      if (v === null || !v.trim()) return;
      if (!(await check('field', v))) { sfx('wrong'); await this.dlg.run(balconyWrong); return; }
      sfx('correct');
      markDone('ch3');
      award('ch3');
      bookEvent('ch3');
      await this.dlg.run(balconyOpen);
      await this.dlg.run(ch3End);
      this.scene.restart({ room: this.room.id } as HomeData);
    });
  }

  // 後陽台解封後：進去逛逛（洗衣機、曬衣架）
  goBalcony() {
    return this.guarded(async () => {
      this.busy = true;
      sfx('door');
      this.cameras.main.fadeOut(350, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Balcony'));
      await new Promise(r => this.time.delayedCall(1500, r));
    });
  }

  // 第四科：電視筆試
  quiz() {
    return this.guarded(async () => {
      this.busy = true;
      sfx('select');
      this.cameras.main.fadeOut(350, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Quiz'));
      await new Promise(r => this.time.delayedCall(1500, r));
    });
  }

  // 包一層：互動期間鎖住，避免連按重複觸發
  private async guarded(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }

  look(lines: Line[]) {
    return this.guarded(() => this.dlg.run(lines));
  }

  // 家具互動：謎題用專屬處理，其他先播小動畫（水龍頭流水、沖馬桶…，見 systems/propFx.ts）再說 HOME_LOOKS 的台詞
  act(id: string, img?: Phaser.GameObjects.Image, key?: string) {
    // 第二科：發光的那件家具優先（就算它平常是別的謎題）
    const t = huntTarget();
    if (t && t.room === this.room.id && t.prop === key) return this.hunt();
    switch (id) {
      case 'sofa': return this.sofa();
      case 'wii': return isDone('ch3') && !isDone('ch4') ? this.quiz() : this.wii();
      case 'pc': return this.pc();
      case 'storage': return this.drawer();
      default:
        if (!HOME_LOOKS[id]) return;
        return this.guarded(async () => {
          bump('act.' + (id === 'guitar2' ? 'guitar' : id));
          const ms = playPropFx(this, id, img);
          if (ms) await new Promise(res => this.time.delayedCall(Math.min(ms, 900), res));
          await this.dlg.run(HOME_LOOKS[id]);
        });
    }
  }

  sofa() {
    return this.guarded(async () => {
      if (isDone('ch1.remote')) { await this.dlg.run(sofaAgain); return; }
      markDone('ch1.remote');
      await this.dlg.run(sofaFind);
      await this.inv.gain('remote');
      await this.inv.gain('coins');
    });
  }

  // Wii：跳出她畫的遊戲畫面，看完可以輸入密碼
  wii() {
    return this.guarded(async () => {
      if (isDone('ch1.wii')) { await this.dlg.run(wiiAgain); return; }
      if (!hasItem('remote')) { await this.dlg.run(wiiNoRemote); return; }
      const act = await showViewer({ title: wiiScreenTitle, image: CLUES.wii, placeholder: wiiPlaceholder, pixel: true, actions: wiiActions });
      if (act !== 0) return;
      const v = await new Promise<string>(res => askCode(wiiPrompt, res));
      if (!v) return;
      if (await check('wii', v)) {
        sfx('correct');
        markDone('ch1.wii');
        this.inv.use('remote');
        await this.dlg.run(wiiRight);
        this.inv.gain('disk');
      } else {
        sfx('wrong');
        await this.dlg.run(wiiWrong);
        await punish();
      }
    });
  }

  // 主臥電腦：插磁片才能開 SQL 終端機；答對印出稽核報告
  pc() {
    return this.guarded(async () => {
      if (isDone('ch1.sql')) { await this.dlg.run(pcAgain); return; }
      if (!hasItem('disk')) { await this.dlg.run(pcNoDisk); return; }
      await this.dlg.run(pcInsert);
      const solved = await openSqlConsole({
        ...shelfConsole,
        setupSql: shelfSql(playerName()),
        onSubmit: async v => {
          if (await check('shelf', v)) { sfx('correct'); return true; }
          sfx('wrong');
          await punish();
          return shelfWrong;
        },
      });
      if (!solved) { await this.dlg.run(pcCancel); return; }
      markDone('ch1.sql');
      this.inv.use('disk');
      await this.dlg.run(pcRight);
      await this.inv.gain('report');
      await this.inv.inspect('report');
    });
  }

  // 次臥儲物櫃：字母鎖，答案藏在稽核報告頁尾；打開拿到錄影帶，直接接收假記憶
  drawer() {
    return this.guarded(async () => {
      if (isDone('ch1.drawer')) { await this.dlg.run(drawerAgain); return; }
      await this.dlg.run(drawerLocked);
      const v = await askText(drawerPrompt, '');
      if (v === null || !v.trim()) return;
      if (await check('drawer', v)) {
        sfx('correct');
        markDone('ch1.drawer');
        await this.dlg.run(drawerOpen);
        this.inv.gain('tape');
      } else {
        sfx('wrong');
        await this.dlg.run(drawerWrong);
        await punish();
      }
    }).then(() => this.maybeFinish());
  }

  // 拿到錄影帶 → 收假記憶 → 選擇 1 → 結算公文
  async maybeFinish() {
    if (this.busy || !isDone('ch1.drawer') || isDone('ch1')) return;
    this.busy = true;
    if (!isDone('ch1.memory')) {
      await this.dlg.run(memoryIntro);
      this.inv.use('tape');
      await this.dlg.run(memoryLines);
      const i = await this.dlg.choose(choice1Prompt, choice1);
      setFlag('c1', choice1[i].flag);
      markDone('ch1.memory');
      await this.dlg.run(choice1[i].reply);
    }
    await this.dlg.run(chapter1End);
    markDone('ch1');
    award('ch1');
    bookEvent('ch1');
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Transition', {
        to: 'Home', step: 2, total: 5, title: '通過',
        line: '第二科：實境搜查', nextLabel: '你家（現實的那個）',
      });
    });
  }

  // 第一科左上角的評估項目：照進度決定（做完一項自動換下一項）
  private ch1Task(): string | undefined {
    if (isDone('ch1')) return this.laterTask();
    if (isDone('ch1.dark') && !isDone('ch1.light')) return CH1_TASKS.light;
    if (!isDone('ch1.wii')) return CH1_TASKS.tv;
    if (!isDone('ch1.sql')) return CH1_TASKS.disk;
    if (!isDone('ch1.drawer')) return CH1_TASKS.report;
    return CH1_TASKS.tape;
  }
  // 第二科之後的評估項目：外勤 → 後陽台門鎖 → 電視筆試
  private laterTask(): string | undefined {
    if (!isDone('ch2')) return undefined;
    if (!isDone('ch3')) return isDone('ch3.out') ? CH3_TASKS.lock : CH3_TASKS.go;
    if (!isDone('ch4')) return CH4_TASK;
    return undefined;
  }
  private lastTask?: string;

  update() {
    if (this.leaving) return;
    // 第一科：評估項目換了就更新左上角，閃一下提醒
    if (!huntTarget()) {
      const task = this.ch1Task();
      if (task !== this.lastTask) {
        const first = this.lastTask === undefined;
        this.lastTask = task;
        this.huntText.setVisible(!!task).setText(task ?? '');
        if (task && !first) {
          sfx('select');
          this.tweens.add({ targets: this.huntText, alpha: { from: 0.2, to: 1 }, duration: 160, repeat: 3 });
        }
      }
    }
    movePlayer(this, this.player, this.busy ? 0 : 80);
    this.followCamera();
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
