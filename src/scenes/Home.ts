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
import { playMusic, sfx } from '../systems/audio';
import { CLUES } from '../data/art';
import { ROOMS, RoomDef, Exit, SEAL_LABEL } from '../data/rooms';
import { wallRects } from '../art/home';
import type { Dir } from '../data/sprites';
import {
  homeIntro, sofaFind, sofaAgain,
  wiiNoRemote, wiiScreenTitle, wiiPlaceholder, wiiActions, wiiPrompt, wiiRight, wiiWrong, wiiAgain,
  pcNoDisk, pcInsert, pcCancel, pcRight, pcAgain, shelfSql, shelfConsole, shelfWrong,
  drawerLocked, drawerPrompt, drawerWrong, drawerOpen, drawerAgain, HOME_LOOKS, sealLook, doorSealLook,
  memoryIntro, memoryLines, choice1Prompt, choice1, chapter1End,
} from '../data/story';

export interface HomeData { room?: string; door?: string }

// 家（主場景）：一個房間一個畫面，走到門口淡出、從下一個房間對應的門走出來。
// 房間格局在 data/rooms.ts，美術在 art/home.ts。目前所在的房間存在旗標 homeRoom，重新整理會回到同一間。
//
// 第一科謎題鏈（跨房間）：
//   客廳沙發（遙控器）→ 客廳電視旁的 Wii（看圖找四位數 → 磁片）→ 主臥電腦（SQL → 稽核報告）
//   → 次臥儲物櫃字母鎖（報告頁尾二進位 → 錄影帶）→ 收假記憶＋選擇 1 → 結算
// 進度存在 done：ch1.intro / ch1.remote / ch1.wii / ch1.sql / ch1.drawer / ch1.memory / ch1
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

  constructor() { super('Home'); }

  init(data: HomeData) {
    this.busy = false; this.leaving = false;
    const id = data?.room ?? getFlag<string>('homeRoom') ?? 'living';
    this.room = ROOMS[id] ?? ROOMS.living;
    this.door = data?.door;
    setFlag('homeRoom', this.room.id);
  }

  create() {
    setCheckpoint('Home');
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
    const put = (x: number, y: number, key: string, base: number, label?: string, fn?: () => void) => {
      const { img, zone } = prop(this, x, y, key, base);
      if (zone) solids.push(zone);
      if (fn) this.interactables.push({
        x, y: zone ? zone.y + zone.height / 2 + 2 : y + img.displayHeight / 2 + 6,
        label: label ?? key, fn, ay: y - img.displayHeight / 2 - 8,
      });
      return img;
    };
    d.props.forEach(p => put(p.x, p.y, p.key, p.base ?? 0.6, p.act, p.act ? () => this.act(p.act!) : undefined));

    // 門：封住的貼封條擋起來；打開的放一個看不見的感應區，走進去就換房間
    const exitZones: { zone: Phaser.GameObjects.Zone; exit: Exit }[] = [];
    d.exits.forEach(e => {
      const sealed = !!e.seal && !isDone(e.seal);
      const r = this.exitRect(e);
      if (sealed) {
        solids.push(this.zone(r.x, r.y, r.w, r.h, true));
        const sp = this.sealPos(e);
        const img = put(sp.x, sp.y, 'seal', 0);
        img.setScale(Math.min(0.5, (e.to - e.from + 10) / img.width)); // 封條寬度配合門寬
        if (e.side === 'e' || e.side === 'w') img.setAngle(90);
        const label = SEAL_LABEL[e.seal!] ?? '';
        const lines = (e.kind === 'front' ? doorSealLook : sealLook)
          .map(l => ({ ...l, text: l.text.replace('{label}', label).replace('{door}', e.label ?? '門口') }));
        const ip = this.insidePoint(e, 10);
        this.interactables.push({ x: ip.x, y: ip.y, label: '封條', fn: () => this.look(lines), ay: sp.y - 16 });
      } else if (e.target) {
        exitZones.push({ zone: this.zone(r.x, r.y, r.w, r.h, false), exit: e });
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
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.8, 0.3);

    // 左上角：科目＋房間名稱（進房間時淡入一下）
    this.add.text(6, 5, '第一科・居家自理能力', {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffe0b0', backgroundColor: '#1a120ccc', padding: { x: 5, y: 2 },
    }).setDepth(41).setScrollFactor(0);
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

  // 封條圖放的位置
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
    await this.maybeFinish();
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

  // 家具互動：謎題用專屬處理，其他找 HOME_LOOKS 的台詞
  act(id: string) {
    switch (id) {
      case 'sofa': return this.sofa();
      case 'wii': return this.wii();
      case 'pc': return this.pc();
      case 'storage': return this.drawer();
      default: return HOME_LOOKS[id] ? this.look(HOME_LOOKS[id]) : undefined;
    }
  }

  sofa() {
    return this.guarded(async () => {
      if (isDone('ch1.remote')) { await this.dlg.run(sofaAgain); return; }
      markDone('ch1.remote');
      await this.dlg.run(sofaFind);
      this.inv.gain('remote');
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
    if (this.busy || !isDone('ch1.drawer')) return;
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
    if (this.leaving) return;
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
