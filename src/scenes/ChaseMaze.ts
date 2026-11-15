import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { Chase } from '../systems/chase';
import { sfx, playMusic } from '../systems/audio';
import { award } from '../systems/book';
import { getFlag, setFlag } from '../systems/flags';
import { NIGHT_LIGHTS } from '../art/night';
import {
  chaseBigCaught, chaseWin, mazeIntro, mazeDoorJoke, mazeClosetIn, mazeArchiveIn, mazeConfIn, mazeClosetBack,
} from '../data/story';
import type { Line } from '../systems/dialogue';

// 5B 大追逐：保險櫃一開，走廊盡頭的門一扇接一扇——每一扇門後面都是不一樣的空間。
//   ① 走廊（hall）：三扇門，真的出口門上寫「請勿進入」；選錯（緊急出口、員工專用）會被丟進儲藏室
//   ② 檔案迷宮（archive）：兩排檔案櫃把路擋成蛇形，追兵從起點、也從終點那頭夾過來
//   ③ 會議室（conf）：三扇都寫「出口」，只有真的那扇有風（紙屑飄過去、門縫透光），每次進場位置隨機
//   ④ 真的出口 → 回到大廳，燈亮（HallB finale）
// 儲藏室（closet）是死路，只有一扇門回到上一間；追兵會在裡面等你。
// 每一間用 Chase 系統：被追上就在這一間重來，不會整段重跑。

export interface MazeData { room?: string; from?: string }

interface MDoor { x: number; label: string; to: string; real?: boolean }
interface MProp { x: number; y: number; key: string; w: number; h: number; solid?: boolean; wall?: boolean }
interface MRoom {
  id: string; bg: string; name: string; start: { x: number; y: number };
  spawns: { x: number; y: number }[]; speed: [number, number]; grace: number;
  props: MProp[]; doors: MDoor[]; back?: boolean; wind?: boolean; intro: Line[];
}

const CAB = ['np-c1', 'np-c2', 'np-c3', 'np-c4', 'np-c5', 'np-c6'];
const row = (y: number, x0: number, n: number): MProp[] => Array.from({ length: n }, (_, i) => ({ x: x0 + i * 50 + 25, y: y + 20, key: CAB[i % 6], w: 50, h: 40, wall: true }));

const ROOMS: Record<string, MRoom> = {
  hall: {
    id: 'hall', bg: 'bg-night-office', name: '走廊', start: { x: 240, y: 234 },
    spawns: [{ x: 40, y: 66 }, { x: 440, y: 66 }, { x: 40, y: 200 }], speed: [50, 68], grace: 1100,
    props: [
      { x: 110, y: 130, key: 'np-copier', w: 60, h: 36, solid: true }, { x: 370, y: 130, key: 'np-copier', w: 60, h: 36, solid: true },
      { x: 240, y: 170, key: 'np-desk1', w: 60, h: 24, solid: true }, { x: 60, y: 200, key: 'np-plant', w: 20, h: 22, solid: true },
    ],
    doors: [{ x: 100, label: '員工專用', to: 'closet' }, { x: 240, label: '緊急出口', to: 'closet' }, { x: 380, label: '請勿進入', to: 'archive', real: true }],
    intro: mazeIntro,
  },
  closet: {
    id: 'closet', bg: 'bg-night-pantry', name: '儲藏室', start: { x: 240, y: 214 },
    spawns: [{ x: 60, y: 60 }, { x: 420, y: 60 }], speed: [48, 62], grace: 2300, back: true,
    props: [
      { x: 120, y: 120, key: 'np-trashB', w: 22, h: 26, solid: true }, { x: 360, y: 150, key: 'np-trashB', w: 22, h: 26, solid: true },
      { x: 240, y: 110, key: 'np-table', w: 110, h: 40, solid: true },
    ],
    doors: [], intro: mazeClosetIn,
  },
  archive: {
    id: 'archive', bg: 'bg-night-archive', name: '檔案迷宮', start: { x: 40, y: 236 },
    // 兩排檔案櫃：第一排（y 100～140）靠左、右邊留口；第二排（y 170～210）靠右、左邊留口 → 走成 S 形
    spawns: [{ x: 30, y: 252 }, { x: 34, y: 62 }, { x: 94, y: 62 }], speed: [50, 66], grace: 2400,
    props: [...row(100, 12, 7), ...row(170, 118, 7)],
    doors: [{ x: 430, label: '出口', to: 'conf', real: true }],
    intro: mazeArchiveIn,
  },
  conf: {
    id: 'conf', bg: 'bg-night-boss', name: '會議室', start: { x: 240, y: 238 },
    spawns: [{ x: 34, y: 70 }, { x: 446, y: 70 }, { x: 34, y: 200 }, { x: 446, y: 200 }], speed: [52, 70], grace: 1300, wind: true,
    props: [
      { x: 205, y: 140, key: 'np-table', w: 110, h: 40, solid: true }, { x: 315, y: 140, key: 'np-table', w: 110, h: 40, solid: true },
      { x: 150, y: 140, key: 'np-chair', w: 24, h: 24 }, { x: 372, y: 140, key: 'np-chair', w: 24, h: 24 },
    ],
    doors: [{ x: 110, label: '出口', to: 'closet' }, { x: 240, label: '出口', to: 'closet' }, { x: 370, label: '出口', to: 'closet' }],
    intro: mazeConfIn,
  },
};

const DOOR_Y = 30;

export class ChaseMaze extends LobbyBase {
  private md: MazeData = {};
  private room!: MRoom;
  private doors: MDoor[] = [];
  private doorViews = new Map<MDoor, Phaser.GameObjects.Image>();

  constructor() { super('ChaseMaze'); }
  init(d: MazeData) { super.init(); this.md = { ...d, room: (import.meta.env.DEV && new URLSearchParams(location.search).get('room')) || d?.room }; }

  create() {
    const room = this.room = ROOMS[this.md.room ?? 'hall'] ?? ROOMS.hall;
    this.setupBare(room.bg, { top: 30, side: 12, bottom: 10 });
    playMusic('chase');
    this.add.rectangle(0, 0, W, H, 0x05070d, 0.25).setOrigin(0).setDepth(40);

    // 門：複製一份（會議室的真門每次隨機）
    this.doors = room.doors.map(d => ({ ...d }));
    if (room.wind) { const real = Math.floor(Math.random() * 3); this.doors.forEach((d, i) => { d.real = i === real; d.to = i === real ? 'win' : 'closet'; }); }
    this.doors.forEach(d => this.addDoor(d));
    if (room.back) this.addBackDoor();

    room.props.forEach(p => this.addProp(p));
    (NIGHT_LIGHTS[room.id === 'hall' ? 'office' : room.id === 'conf' ? 'boss' : room.id === 'closet' ? 'pantry' : 'archive'] ?? []).forEach(l => {
      this.add.image(l.x, l.y, 'glow').setScale(l.s).setAlpha(l.a).setTint(l.tint).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    });
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.85, 0.35);
    if (room.wind) this.setupWind();

    this.startPlayer(room.start.x, room.start.y - 16, 'up');
    this.add.text(6, 4, room.name, { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#e8eaf0', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 3 } }).setDepth(45).setScrollFactor(0);
    this.run();
  }

  private addProp(p: MProp) {
    const d = 10 + ((p.y + p.h / 2) / 1000) * 20;
    this.add.image(p.x, p.y, p.key).setScale(0.5).setDepth(d);
    this.add.ellipse(p.x, p.y + p.h / 2 - 1, p.w * 0.96, Math.min(9, p.h * 0.2), 0x05070d, 0.35).setDepth(6);
    if (!p.solid && !p.wall) return;                                   // 純裝飾（椅子）
    // wall＝整個櫃子都擋（迷宮的牆）；solid＝只擋腳下下半部（家具）
    const h = p.wall ? p.h : p.h * 0.6, cy = p.wall ? p.y : p.y + p.h * 0.2;
    const z = this.add.zone(p.x, cy, p.w, h);
    this.physics.add.existing(z, true);
    this.solids.push(z);
  }

  private addDoor(d: MDoor) {
    const real = this.room.wind && d.real;
    this.doorViews.set(d, this.add.image(d.x, DOOR_Y, 'nd-top').setScale(0.5).setOrigin(0.5, 1).setDepth(8).setTint(real ? 0xfff0c0 : 0xffffff));
    this.add.text(d.x, 11, d.label, {
      fontFamily: '"DotGothic16"', fontSize: '8px', color: d.label === '出口' || d.label === '緊急出口' ? '#6fdc8c' : '#ffd36b', backgroundColor: '#0b0c11cc', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(44);
    if (real) {
      // 真門的門縫透光
      this.add.rectangle(d.x, DOOR_Y + 3, 24, 4, 0xfff3b0, 0.55).setDepth(8.5);
      this.add.image(d.x, DOOR_Y + 8, 'glow').setScale(2.2).setTint(0xfff3b0).setAlpha(0.35).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    }
  }

  private addBackDoor() {
    this.add.image(W / 2, 258, 'nd-bottom').setScale(0.5).setDepth(8);
    this.add.text(W / 2, 246, '回去', { fontFamily: '"DotGothic16"', fontSize: '8px', color: '#ffd36b', backgroundColor: '#0b0c11cc', padding: { x: 3, y: 1 } }).setOrigin(0.5).setDepth(44);
  }

  // 會議室：紙屑往真正的出口飄
  private setupWind() {
    const real = this.doors.find(d => d.real)!;
    const spawn = () => {
      const x = 40 + Math.random() * 400, y = 120 + Math.random() * 120;
      const p = this.add.rectangle(x, y, 2, 1.5, 0xf3f0e6, 0.8).setDepth(42);
      this.tweens.add({
        targets: p, x: real.x + (Math.random() - 0.5) * 14, y: DOOR_Y + 8, alpha: 0, angle: 360,
        duration: 1800 + Math.random() * 1400, ease: 'Sine.in', onComplete: () => p.destroy(),
      });
    };
    this.time.addEvent({ delay: 260, loop: true, callback: spawn });
  }

  private async run() {
    this.busy = true;
    await this.sleep(500);
    await this.dlg.run(this.room.intro);
    this.busy = false;
    this.startChase();
  }

  // 衝進門：門板朝內掀開、白光灑出來
  private openDoor(v: MDoor | 'back') {
    if (v === 'back') return;
    const img = this.doorViews.get(v);
    const lit = v.to === 'win';
    if (img) this.tweens.add({ targets: img, scaleX: 0.08, duration: 200, ease: 'Cubic.in' });
    const gl = this.add.image(v.x, DOOR_Y + 6, 'glow').setTint(lit ? 0xfff3b0 : 0xffffff).setScale(1).setAlpha(0.9).setDepth(42).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: gl, scale: 6, alpha: 0, duration: 500 });
  }

  private startChase() {
    const room = this.room;
    let via: MDoor | 'back' | undefined;
    const chase = new Chase(this, {
      spawns: room.spawns, speed: room.speed[0], maxSpeed: room.speed[1], grace: room.grace,
      escape: () => {
        const px = this.player.x, py = this.player.y;
        via = this.doors.find(d => Math.abs(px - d.x) < 14 && py < 48);
        if (!via && room.back && py > 244 && Math.abs(px - W / 2) < 22) via = 'back';
        return !!via;
      },
      onEscape: async () => {
        chase.destroy();
        playMusic('chase');
        this.busy = true;
        this.player.setVelocity(0, 0);
        sfx('door');
        const v = via!;
        this.openDoor(v);
        if (v === 'back') {
          await this.dlg.run(mazeClosetBack);
          this.fadeTo('ChaseMaze', { room: this.md.from ?? 'hall' });
        } else if (v.to === 'win') {
          if (!(getFlag<number>('mazeCaught') ?? 0)) award('breakout');
          await this.dlg.run(chaseWin);
          this.fadeTo('HallB', { finale: true });
        } else {
          const lines = mazeDoorJoke[v.label] ?? mazeDoorJoke['出口'];
          await this.dlg.run(lines);
          this.fadeTo('ChaseMaze', { room: v.to, from: room.id });
        }
      },
      onCaught: async () => {
        this.busy = true;
        const n = (getFlag<number>('mazeCaught') ?? 0) + 1;
        setFlag('mazeCaught', n);
        if (n >= 3) award('mazeCaught3');
        await this.dlg.run(chaseBigCaught);
        this.player.setPosition(room.start.x, room.start.y);
        chase.restart();
        this.busy = false;
      },
    });
  }

  update() { this.tickLobby(); }
}
