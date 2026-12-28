import { ThemeId } from '../data/music';
import Phaser from 'phaser';
import { W, H } from '../config';
import { ysort } from './room';
import { sfx, playMusic } from './audio';
import { award } from './book';
import { getFlag, hasItem } from './flags';
import { held } from '../ui/controls';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { chaseGrabCalls, chaseBreakCalls, chaseNoSpot } from '../data/story';
import type { LobbyBase } from '../scenes/LobbyBase';

// 追逐戰：一群小記追著玩家跑（越追越快，但最快仍比玩家慢一點）。追兵會被牆和家具擋住，所以要利用地形。
//
// 追兵種類（spawns[].kind；沒填的話單數號＝預判、雙數號＝直線）：
//   normal 直線追　fast 紅色、比較快（×1.1）　lead 預判你的位置包抄　block 藍色、守在出口前堵路（你靠近才追）
// 玩家技能（opts.skills＝true 的大追逐才有；小追逐只有推櫃與掙脫）：
//   空白／A  在身後推倒文件櫃，擋追兵 3.5 秒，最多 3 個（被抓住時＝連按掙脫）
//   Shift    衝刺：0.6 秒內 ×1.9 速，冷卻 5 秒
//   X        丟東西：往面向的方向丟，落點附近的追兵被引開 2.2 秒；有罐裝咖啡再多一次（引開 3.2 秒、潑到的會滑倒）
//   Z        躲藏／關門：站在綠色標記旁＝躲進去 3 秒（追兵撲向你身後的假目標）；站在門旁＝關門擋 5 秒
// 地形（由場景提供）：hides 可躲藏處、gates 可關的門、vents 只有玩家鑽得過的通風口（兩端互通）、
//   divider＋gapX 一道隔牆與缺口（隔牆另一邊的追兵會先繞去缺口）、goal 堵路追兵守的位置。
// 被追上：不是立刻重跑，先進「掙脫」——時間條內連按空白／A，成功就彈開追兵＋2.2 秒無敵；
//   每次追逐 2 次（小追逐 1 次），曾經偽裝成功（bn.dOk）或還留著主管外套各 +1。失敗才呼叫 onCaught。
// 場景在 update 裡呼叫 chase.update()；escape() 回傳 true 就算逃脫。
//
// 畫面表現：天花板的旋轉警示燈、追兵腳下的影子與手電筒光錐、走路起伏、離你越近畫面越紅、揚塵、文件櫃落下動畫。
export type ChaserKind = 'normal' | 'fast' | 'lead' | 'block';
export interface ChaseSpawn { x: number; y: number; kind?: ChaserKind }
export interface ChaseSpot { x: number; y: number }
export interface ChaseGate { x: number; y: number; w: number; h?: number }
export interface ChaseRect { x: number; y: number; w: number; h: number }   // 中心座標
export interface ChaseNavPt { x: number; y: number; outer?: boolean; gap?: boolean }   // 路徑節點：outer＝外圈、gap＝櫃子缺口
export interface ChaseVent { a: ChaseSpot; b: ChaseSpot }

export interface ChaseOpts {
  spawns: ChaseSpawn[];                  // 追兵出發點（腳底座標）
  speed: number;                         // 起始速度（玩家是 80）
  maxSpeed: number;                      // 最快速度
  grace?: number;                        // 開場幾毫秒內追兵不動
  skills?: boolean;                      // 開放衝刺／丟東西／躲藏關門
  hides?: ChaseSpot[];                   // 可躲藏處（腳底座標）
  gates?: ChaseGate[];                   // 可關上的門（中心座標，關上時擋住追兵也擋你）
  vents?: ChaseVent[];                   // 通風口捷徑：踩進一端從另一端出來，追兵不能用
  goal?: ChaseSpot;                      // 堵路追兵守的位置（通常是出口）
  divider?: { y: number; gapX: number }; // 水平隔牆：不同側的追兵先走到缺口
  nav?: { pts: ChaseNavPt[]; blocks: ChaseRect[] }; // 有櫃子擋住視線的場地：節點圖＋擋路的矩形，追兵繞路、不同種類走不同路線
  struggles?: number;                    // 掙脫次數（預設 大追逐 2、小追逐 1）
  escape: () => boolean;
  onEscape: () => void;
  onCaught: () => void;
  music: ThemeId;                        // 追逐中的配樂
  after: ThemeId;                        // 追逐結束（destroy）後回到哪首
}

const OBSTACLE_MS = 3500;
const DASH_MS = 600, DASH_CD = 5000, DASH_MUL = 1.9;
const LURE_MS = 2200, COFFEE_LURE_MS = 3200;
const HIDE_MS = 3000, GATE_MS = 5000;
const STRUGGLE_MS = 2600, STRUGGLE_STEP = 0.16, STRUGGLE_DECAY = 0.08, INVULN_MS = 2200;
const CABINETS = ['np-c1', 'np-c2', 'np-c3', 'np-c4', 'np-c5', 'np-c6'];
const KIND_TINT: Partial<Record<ChaserKind, number>> = { fast: 0xffa8a8, block: 0xa8c4ff };
const FONT = '"DotGothic16"';

interface GateState { o: ChaseGate; zone: Phaser.GameObjects.Zone; g: Phaser.GameObjects.Graphics; until: number; used: boolean }
interface HideState { o: ChaseSpot; used: boolean }
interface Lure { x: number; y: number; until: number }

export class Chase {
  private chasers: Phaser.Physics.Arcade.Sprite[] = [];
  private shadows: Phaser.GameObjects.Ellipse[] = [];
  private obstacles: Phaser.Physics.Arcade.StaticGroup;
  private gateBodies: Phaser.Physics.Arcade.StaticGroup;
  private obstacleViews: Phaser.GameObjects.GameObject[] = [];
  private beam: Phaser.GameObjects.Graphics;
  private siren: Phaser.GameObjects.Graphics;
  private sirenGlow: Phaser.GameObjects.Image[] = [];
  private alarm: Phaser.GameObjects.Rectangle;
  private danger: Phaser.GameObjects.Rectangle;
  private hudG: Phaser.GameObjects.Graphics;
  private hudTxt: Phaser.GameObjects.Text;
  private spotG: Phaser.GameObjects.Graphics;
  private hint: Phaser.GameObjects.Text;
  private ventG: Phaser.GameObjects.Graphics;
  private strG: Phaser.GameObjects.Graphics | null = null;
  private strTxt: Phaser.GameObjects.Text | null = null;
  // 技能按鍵：不用 Phaser.Key（它靠 keyCode，中文／注音輸入法開著時 keyCode 會變成 229，按 Z 沒反應），
  // 改在 window 捕獲階段聽 event.code（實體鍵位，不受輸入法與大小寫影響），再加備用鍵與畫面按鈕
  private queue = new Set<'dash' | 'throw' | 'spot'>();
  private skillBtns: Phaser.GameObjects.Text[] = [];
  private nav?: { pts: ChaseNavPt[]; blocks: ChaseRect[]; adj: { j: number; d: number }[][] };
  private onKey = (e: KeyboardEvent) => {
    if (e.repeat || !this.o.skills) return;
    const c = e.code;
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyF') this.queue.add('dash');
    else if (c === 'KeyX' || c === 'KeyV') this.queue.add('throw');
    else if (c === 'KeyZ' || c === 'KeyC') this.queue.add('spot');
  };
  private gates: GateState[] = [];
  private hides: HideState[] = [];
  private charges = 3;
  private throws = 2;
  private coffee = false;
  private struggles = 0;
  private struggle: { until: number; fill: number } | null = null;
  private invUntil = 0;
  private dashUntil = 0;
  private dashReady = 0;
  private ventUntil = 0;
  private ventArmed = true;
  private hiding: { until: number; since: number; decoy: ChaseSpot; spot: HideState; lured: boolean } | null = null;
  private t0 = 0;
  private done = false;
  private alerted = false;
  private nextBurst = 0;
  private burst: Phaser.Physics.Arcade.Sprite | null = null;
  private burstUntil = 0;
  private nextDust = 0;
  private nextHud = 0;
  private dangerLevel = 0;

  constructor(private s: LobbyBase, private o: ChaseOpts) {
    this.obstacles = s.physics.add.staticGroup();
    this.gateBodies = s.physics.add.staticGroup();
    // 紅色警示：整個畫面低頻閃爍；離追兵越近越紅
    this.alarm = s.add.rectangle(0, 0, W, H, 0xff2040, 0).setOrigin(0).setDepth(39);
    s.tweens.add({ targets: this.alarm, alpha: { from: 0.02, to: 0.12 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.danger = s.add.rectangle(0, 0, W, H, 0xff0a2a, 0).setOrigin(0).setDepth(39.5).setScrollFactor(0);
    // 天花板旋轉警示燈（兩角各一）
    this.siren = s.add.graphics().setDepth(40).setBlendMode(Phaser.BlendModes.ADD);
    [[14, 34], [W - 14, 34]].forEach(([x, y]) => {
      this.sirenGlow.push(s.add.image(x, y, 'glow').setTint(0xff2040).setScale(2.4).setAlpha(0.7).setDepth(41).setBlendMode(Phaser.BlendModes.ADD));
    });
    this.beam = s.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    // HUD：下方中間＝危險條；右下＝技能一覽（不蓋住門上的標示）
    this.hudG = s.add.graphics().setDepth(60).setScrollFactor(0);
    this.hudTxt = s.add.text(W - 4, H - 4, '', {
      fontFamily: FONT, fontSize: '8px', color: '#ffd9de', backgroundColor: '#0b0c11b0', padding: { x: 4, y: 3 }, lineSpacing: 2, align: 'left',
    }).setOrigin(1, 1).setDepth(61).setScrollFactor(0);
    this.spotG = s.add.graphics().setDepth(46);
    this.ventG = s.add.graphics().setDepth(7);
    this.hint = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', color: '#9be8b0', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(55).setVisible(false);
    s.physics.add.collider(s.player, this.gateBodies);
    this.setupTerrain();
    if (o.skills) {
      window.addEventListener('keydown', this.onKey, true);
      // 畫面按鈕（滑鼠點、觸控都行）
      ([['衝刺', 'dash'], ['丟東西', 'throw'], ['躲藏/關門', 'spot']] as const).forEach(([label, act], i) => {
        const b = s.add.text(4 + i * 44 + (i === 2 ? 10 : 0), H - 4, label, {
          fontFamily: FONT, fontSize: '9px', color: '#e8eaf0', backgroundColor: '#2a2e3cdd', padding: { x: 4, y: 3 },
        }).setOrigin(0, 1).setDepth(62).setScrollFactor(0).setAlpha(0.8).setInteractive({ useHandCursor: true });
        b.on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); this.queue.add(act); b.setAlpha(1); s.time.delayedCall(150, () => b.setAlpha(0.8)); });
        this.skillBtns.push(b);
      });
    }
    if (o.nav) this.buildNav(o.nav);
    this.spawn();
    s.chase = this;
    sfx('encounter');
    playMusic(o.music);
    this.banner('追兵逼近！');
  }

  // ── 繞路：節點之間互相看得到（沒被櫃子擋）就連線；追兵看不到目標時走節點圖的最短路徑 ──
  private los(ax: number, ay: number, bx: number, by: number) {
    const blocks = this.nav!.blocks, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5);
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * (i / n), y = ay + (by - ay) * (i / n);
      if (blocks.some(r => Math.abs(x - r.x) < r.w / 2 + 7 && Math.abs(y - r.y) < r.h / 2 + 7)) return false;
    }
    return true;
  }
  private buildNav(n: { pts: ChaseNavPt[]; blocks: ChaseRect[] }) {
    this.nav = { ...n, adj: n.pts.map(() => []) };
    n.pts.forEach((a, i) => n.pts.forEach((b, j) => {
      if (i !== j && this.los(a.x, a.y, b.x, b.y)) this.nav!.adj[i].push({ j, d: Math.hypot(a.x - b.x, a.y - b.y) });
    }));
  }
  // 從 (fx,fy) 到 (tx,ty)：看得到就直走；否則回傳下一個要去的節點（outerOnly＝只走外圈節點）。找不到路回傳 null
  private route(fx: number, fy: number, tx: number, ty: number, outerOnly: boolean): ChaseNavPt | null {
    const nav = this.nav!, pts = nav.pts, ok = (i: number) => !outerOnly || !!pts[i].outer;
    const dist = pts.map(() => Infinity), first = pts.map(() => -1), done = pts.map(() => false);
    pts.forEach((p, i) => { if (ok(i) && this.los(fx, fy, p.x, p.y)) { dist[i] = Math.hypot(p.x - fx, p.y - fy); first[i] = i; } });
    let best = -1, bestD = Infinity;
    for (;;) {
      let u = -1;
      dist.forEach((d, i) => { if (!done[i] && d < Infinity && (u < 0 || d < dist[u])) u = i; });
      if (u < 0) break;
      done[u] = true;
      if (this.los(pts[u].x, pts[u].y, tx, ty)) { const t = dist[u] + Math.hypot(pts[u].x - tx, pts[u].y - ty); if (t < bestD) { bestD = t; best = u; } }
      nav.adj[u].forEach(e => { if (ok(e.j) && dist[u] + e.d < dist[e.j]) { dist[e.j] = dist[u] + e.d; first[e.j] = first[u]; } });
    }
    return best < 0 ? null : pts[first[best]];
  }

  // ── 地形：關得起來的門、通風口 ──
  private setupTerrain() {
    const { s, o } = this;
    this.gates = (o.gates ?? []).map(go => {
      const zone = s.add.zone(go.x, go.y, go.w, go.h ?? 8);
      s.physics.add.existing(zone, true);
      (zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;   // 平時開著
      this.gateBodies.add(zone);
      return { o: go, zone, g: s.add.graphics().setDepth(12), until: 0, used: false };
    });
    this.gates.forEach(g => this.paintGate(g, false));
    (o.vents ?? []).forEach(v => [v.a, v.b].forEach(p => {
      const g = this.ventG;
      g.fillStyle(0x05070d, 0.9).fillRect(p.x - 11, p.y - 5, 22, 10);
      g.lineStyle(1, 0x5a6070, 1).strokeRect(p.x - 11, p.y - 5, 22, 10);
      for (let i = -7; i <= 7; i += 4) g.lineStyle(1, 0x2f3442, 1).lineBetween(p.x + i, p.y - 4, p.x + i, p.y + 4);
      s.add.text(p.x, p.y + 9, '通風口', { fontFamily: FONT, fontSize: '7px', color: '#8a90a3' }).setOrigin(0.5, 0).setDepth(7);
    }));
  }

  private paintGate(gs: GateState, closed: boolean) {
    const { o, g } = gs;
    g.clear();
    if (closed) {
      g.fillStyle(0x6b4a2e, 1).fillRect(o.x - o.w / 2, o.y - 7, o.w, 14);
      g.fillStyle(0x8f6a45, 1).fillRect(o.x - o.w / 2, o.y - 7, o.w, 3);
      g.lineStyle(1, 0x0b0c11, 1).strokeRect(o.x - o.w / 2, o.y - 7, o.w, 14);
      g.fillStyle(0xffd36b, 1).fillRect(o.x - 2, o.y - 2, 4, 4);
    } else {
      g.fillStyle(0x6b4a2e, 1).fillRect(o.x - o.w / 2 - 3, o.y - 7, 4, 14).fillRect(o.x + o.w / 2 - 1, o.y - 7, 4, 14);
    }
  }

  // 畫面上緣滑進來的大字
  private banner(msg: string, color = '#ff5a6e') {
    const t = this.s.add.text(W / 2, 54, msg, {
      fontFamily: FONT, fontSize: '20px', color, stroke: '#0b0c11', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(62).setScrollFactor(0).setAlpha(0).setScale(1.6);
    this.s.tweens.add({ targets: t, alpha: 1, scale: 1, y: 60, duration: 220, ease: 'Back.out' });
    this.s.tweens.add({ targets: t, alpha: 0, y: 50, delay: 1100, duration: 350, onComplete: () => t.destroy() });
  }

  // 玩家頭上冒一句短話
  private say(msg: string, color = '#ffd36b') {
    const p = this.s.player;
    const t = this.s.add.text(p.x, p.y - 40, msg, { fontFamily: FONT, fontSize: '9px', color, stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
    this.s.tweens.add({ targets: t, y: t.y - 12, alpha: 0, duration: 1100, delay: 250, onComplete: () => t.destroy() });
  }

  private spawn() {
    const { s, o } = this;
    this.clearChasers();
    this.chasers = o.spawns.map((p, i) => {
      const kind: ChaserKind = p.kind ?? (i % 2 ? 'lead' : 'normal');
      const c = s.physics.add.sprite(p.x, p.y - 16, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down'));
      c.setScale(CLERK_SHEET.scale ?? 1).setOrigin(0.5, 1);
      c.y += c.displayHeight / 2;
      const bw = Math.round(CLERK_SHEET.frameWidth * 0.5), bh = Math.round(CLERK_SHEET.frameHeight / 4);
      c.body!.setSize(bw, bh).setOffset((CLERK_SHEET.frameWidth - bw) / 2, CLERK_SHEET.frameHeight - bh);
      c.setData('side', i % 2 ? 1 : -1).setData('base', c.scaleX).setData('phase', i * 1.7).setData('kind', kind);
      const tint = KIND_TINT[kind];
      if (tint) c.setTint(tint);
      this.shadows.push(s.add.ellipse(c.x, c.y - 1, c.displayWidth * 0.8, 5, 0x05070d, 0.4).setDepth(6));
      return c;
    });
    s.physics.add.collider(this.chasers, s.walls);
    s.physics.add.collider(this.chasers, s.solids);
    s.physics.add.collider(this.chasers, this.gateBodies);
    // 撞上倒下的文件櫃：被絆倒一下（頭上冒星星）
    s.physics.add.collider(this.chasers, this.obstacles, c => this.trip(c as Phaser.Physics.Arcade.Sprite));
    s.physics.add.collider(this.chasers, this.chasers);
    this.t0 = s.time.now;
    this.nextBurst = s.time.now + (o.grace ?? 1200) + 3500;
    this.done = false;
    this.alerted = false;
    this.charges = 3;
    this.coffee = hasItem('coffee');
    this.throws = 2 + (this.coffee ? 1 : 0);
    this.struggles = (o.struggles ?? (o.skills ? 2 : 1)) + ((getFlag<number>('bn.dOk') ?? 0) > 0 ? 1 : 0) + (hasItem('bosscoat') ? 1 : 0);
    this.struggle = null;
    this.invUntil = 0; this.dashUntil = 0; this.dashReady = 0; this.hiding = null;
    this.s.player.setAlpha(1);
    this.hides = (o.hides ?? []).map(h => ({ o: h, used: false }));
    this.gates.forEach(g => { g.used = false; g.until = 0; (g.zone.body as Phaser.Physics.Arcade.StaticBody).enable = false; this.paintGate(g, false); });
    this.endStruggleUi();
    this.paintHud(0);
  }

  private clearChasers() {
    this.chasers.forEach(c => { (c.getData('mark') as Phaser.GameObjects.Text | undefined)?.destroy(); c.destroy(); });
    this.shadows.forEach(e => e.destroy());
    this.chasers = []; this.shadows = [];
  }

  // 被追上後重來：追兵回到出發點，障礙物、技能、掙脫次數補滿
  restart() { this.spawn(); this.s.chase = this; }

  // 玩家目前的移動速度（衝刺加速；掙脫、躲藏中不能動）
  playerSpeed(base: number) {
    if (this.struggle || this.hiding) return 0;
    return this.s.time.now < this.dashUntil ? base * DASH_MUL : base;
  }

  // 空白／A：掙脫中＝連按；平時＝推倒文件櫃
  act() {
    if (this.done) return;
    if (this.struggle) {
      this.struggle.fill = Math.min(1.05, this.struggle.fill + STRUGGLE_STEP);
      sfx('select');
      this.s.cameras.main.shake(40, 0.003);
      return;
    }
    this.drop();
  }

  // 在身後推倒一個檔案櫃：從上方砸下來、揚起灰塵
  drop() {
    if (this.done || this.charges <= 0 || this.hiding) return;
    const { s } = this;
    const p = s.player, b = p.body!.velocity;
    const len = Math.hypot(b.x, b.y) || 1;
    const x = p.x - (b.x / len) * 24 || p.x, y = p.y - 4 - (b.y / len) * 24 || p.y;
    const key = CABINETS[Math.floor(Math.random() * CABINETS.length)];
    const img = s.add.image(x, y - 34, key).setScale(0.5).setAlpha(0).setDepth(30);
    const shadow = s.add.ellipse(x, y + 14, 36, 8, 0x05070d, 0.4).setDepth(5.9).setScale(0.4);
    s.tweens.add({ targets: img, y: y - 2, alpha: 1, duration: 210, ease: 'Quad.in', onComplete: () => { this.puff(x, y + 12, 8); this.papers(x, y); sfx('hit'); s.cameras.main.shake(110, 0.006); } });
    s.tweens.add({ targets: shadow, scale: 1, duration: 210 });
    const z = s.add.zone(x, y + 6, 44, 24);
    s.physics.add.existing(z, true);
    this.obstacles.add(z);
    this.charges--;
    this.paintHud(this.dangerLevel);
    this.obstacleViews.push(img, shadow);
    s.tweens.add({ targets: [img, shadow], alpha: 0.2, delay: OBSTACLE_MS - 700, duration: 700 });
    s.time.delayedCall(OBSTACLE_MS, () => { this.obstacles.remove(z, true, true); img.destroy(); shadow.destroy(); });
  }

  // 被倒下的文件櫃絆倒：0.9 秒起不來
  private trip(c: Phaser.Physics.Arcade.Sprite) {
    const now = this.s.time.now;
    if (!c.active || now < ((c.getData('tripUntil') as number) ?? 0) + 600) return;
    c.setData('tripUntil', now + 900);
    c.setVelocity(0, 0);
    sfx('hit');
    this.pop(c, '✦');
    this.s.tweens.add({ targets: c, angle: (c.flipX ? -1 : 1) * 80, duration: 140, yoyo: true, hold: 620, onComplete: () => c.setAngle(0) });
  }

  // ── 技能 ──
  private dash() {
    const now = this.s.time.now;
    if (now < this.dashReady) { return; }
    this.dashUntil = now + DASH_MS;
    this.dashReady = now + DASH_CD;
    sfx('select');
    this.puff(this.s.player.x, this.s.player.y, 6);
    this.say('衝！', '#9be8b0');
  }

  private dirVec(): { x: number; y: number } {
    const v = this.s.player.body!.velocity, l = Math.hypot(v.x, v.y);
    if (l > 5) return { x: v.x / l, y: v.y / l };
    switch (this.s.player.getData('dir')) {
      case 'left': return { x: -1, y: 0 };
      case 'right': return { x: 1, y: 0 };
      case 'up': return { x: 0, y: -1 };
      default: return { x: 0, y: 1 };
    }
  }

  // 丟東西：往面向的方向丟 70px，落點發出聲響，附近的追兵跑去查看
  private throwItem() {
    const { s } = this;
    if (this.throws <= 0) { this.say('沒東西可丟了', '#8a90a3'); return; }
    // 順序：先丟公文，最後一次才丟咖啡（有咖啡時總共 3 次）
    const isCoffee = this.coffee && this.throws === 1;
    this.throws--;
    const p = s.player, d = this.dirVec();
    const sx = p.x, sy = p.y - 14;
    const tx = Phaser.Math.Clamp(p.x + d.x * 70, 16, W - 16), ty = Phaser.Math.Clamp(p.y + d.y * 70, 40, H - 12);
    const img = s.add.rectangle(sx, sy, isCoffee ? 4 : 6, isCoffee ? 6 : 4, isCoffee ? 0x8a5a32 : 0xf3f0e6).setDepth(58);
    sfx('select');
    s.tweens.addCounter({
      from: 0, to: 1, duration: 320,
      onUpdate: t => { const k = t.getValue() ?? 0; img.setPosition(sx + (tx - sx) * k, sy + (ty - sy) * k - Math.sin(Math.PI * k) * 20).setAngle(k * 540); },
      onComplete: () => {
        img.destroy();
        const now = s.time.now, dur = isCoffee ? COFFEE_LURE_MS : LURE_MS;
        sfx(isCoffee ? 'water' : 'rustle');
        this.puff(tx, ty, 8);
        if (isCoffee) award('coffeeThrow');
        const ring = s.add.circle(tx, ty, 6, 0xffd36b, 0).setStrokeStyle(1, 0xffd36b, 0.8).setDepth(58);
        s.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 520, onComplete: () => ring.destroy() });
        let lured = 0;
        this.chasers.forEach(c => {
          const dd = Math.hypot(c.x - tx, c.y - ty), block = c.getData('kind') === 'block';
          if (dd < (block ? 70 : 140)) {
            c.setData('lure', { x: tx, y: ty, until: now + dur } as Lure);
            if (isCoffee && dd < 26) { c.setData('tripUntil', now + 1100); c.setVelocity(0, 0); }
            this.pop(c, '？'); lured++;
          }
        });
        if (!lured) this.say('……沒人理它', '#8a90a3');
      },
    });
    this.paintHud(this.dangerLevel);
  }

  private nearHide() {
    const p = this.s.player;
    return this.hides.find(h => !h.used && Math.hypot(p.x - h.o.x, p.y - h.o.y) < 26);
  }
  private nearGate() {
    const p = this.s.player;
    return this.gates.find(g => {
      if (g.used) return false;
      const dx = Math.max(Math.abs(p.x - g.o.x) - g.o.w / 2, 0), dy = Math.abs(p.y - 4 - g.o.y);
      return dx < 22 && dy < 30 && dy > 9 && !(Math.abs(p.x - g.o.x) < g.o.w / 2 + 3 && dy < 12);
    });
  }

  // Z：躲藏或關門
  private useSpot() {
    const { s } = this, now = s.time.now;
    if (this.hiding) { this.endHide(false); return; }
    const gate = this.nearGate();
    if (gate) {
      gate.used = true; gate.until = now + GATE_MS;
      (gate.zone.body as Phaser.Physics.Arcade.StaticBody).enable = true;
      this.paintGate(gate, true);
      sfx('door'); s.cameras.main.shake(90, 0.004);
      this.say('砰！門關上了', '#ffd36b');
      award('gateShut');
      this.paintHud(this.dangerLevel);
      return;
    }
    const hide = this.nearHide();
    if (hide) {
      const p = s.player;
      const near = this.chasers.some(c => Math.hypot(c.x - p.x, c.y - 4 - p.y) < 34);
      if (near) { this.say('太近了！她們看得到你', '#ff8a96'); sfx('wrong'); return; }
      const d = this.dirVec();
      // 假目標：追兵以為你繼續往前跑
      const decoy = { x: Phaser.Math.Clamp(p.x + d.x * 80, 16, W - 16), y: Phaser.Math.Clamp(p.y + d.y * 80, 40, H - 12) };
      hide.used = true;
      this.hiding = { until: now + HIDE_MS, since: now, decoy, spot: hide, lured: false };
      p.setVelocity(0, 0).setAlpha(0.3);
      sfx('rustle');
      this.puff(p.x, p.y, 6);
      this.say('（屏息……）', '#9be8b0');
      this.paintHud(this.dangerLevel);
      return;
    }
    this.say(chaseNoSpot, '#8a90a3');
  }

  private endHide(found: boolean) {
    const h = this.hiding;
    if (!h) return;
    this.hiding = null;
    this.s.player.setAlpha(1);
    if (!found && h.lured) award('hideSeek');
    if (!found) sfx('rustle');
  }

  // 文件櫃倒下：裡面的紙張飛得到處都是
  private papers(x: number, y: number) {
    for (let i = 0; i < 16; i++) {
      const p = this.s.add.rectangle(x, y, 4 + Math.random() * 3, 3 + Math.random() * 2, 0xf3f0e6, 0.95).setDepth(31).setAngle(Math.random() * 180);
      const dx = (Math.random() - 0.5) * 70, dy = -10 - Math.random() * 26;
      this.s.tweens.add({ targets: p, x: x + dx, y: y + dy, angle: p.angle + 360 * (Math.random() - 0.5), duration: 380, ease: 'Quad.out' });
      this.s.tweens.add({ targets: p, y: y + dy + 26 + Math.random() * 14, x: x + dx * 1.3, alpha: 0, delay: 380, duration: 900 + Math.random() * 500, onComplete: () => p.destroy() });
    }
  }

  private puff(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.s.add.rectangle(x + (Math.random() - 0.5) * 30, y, 2 + Math.random() * 2, 2, 0xc9ced8, 0.6).setDepth(31);
      this.s.tweens.add({ targets: d, x: d.x + (Math.random() - 0.5) * 26, y: d.y - 4 - Math.random() * 10, alpha: 0, scale: 2, duration: 420 + Math.random() * 260, onComplete: () => d.destroy() });
    }
  }

  // HUD：下方中間的危險條（越近越滿越紅）＋右下角技能一覽
  private paintHud(danger: number) {
    const g = this.hudG, now = this.s.time.now;
    g.clear();
    const lv = Phaser.Math.Clamp(danger, 0, 1), bw = 96, x0 = W / 2 - bw / 2, y0 = H - 9;
    g.fillStyle(0x0b0c11, 0.7).fillRoundedRect(x0 - 3, y0 - 3, bw + 6, 10, 2);
    g.fillStyle(0x2a1a20, 1).fillRect(x0, y0, bw, 4);
    g.fillStyle(lv > 0.66 ? 0xff3355 : lv > 0.33 ? 0xff9a4d : 0xe7bf55, 1).fillRect(x0, y0, Math.max(1, bw * lv), 4);
    const dot = (n: number, max: number) => '●'.repeat(Math.max(0, n)) + '○'.repeat(Math.max(0, max - n));
    const rows = [`空白/A 推櫃 ${dot(this.charges, 3)}`];
    if (this.o.skills) {
      const cd = Math.max(0, this.dashReady - now);
      rows.push(`Shift/F 衝刺 ${cd > 0 ? (cd / 1000).toFixed(1) + 's' : '就緒'}`);
      rows.push(`X/V 丟東西 ${dot(this.throws, this.coffee ? 3 : 2)}`);
      const spots = this.hides.filter(h => !h.used).length + this.gates.filter(x => !x.used).length;
      if (this.hides.length + this.gates.length) rows.push(`Z/C 躲藏/關門 ${spots}`);
    }
    rows.push(`被抓：連按空白 ${dot(this.struggles, this.struggles)}`);
    this.hudTxt.setText(rows.join('\n'));
  }

  private paintSpots(now: number) {
    const g = this.spotG;
    g.clear();
    const b = Math.round(Math.sin(now / 200) * 1.5);
    this.hides.forEach(h => { if (!h.used) g.fillStyle(0x6fdc8c, 0.9).fillTriangle(h.o.x - 4, h.o.y - 30 + b, h.o.x + 4, h.o.y - 30 + b, h.o.x, h.o.y - 24 + b); });
    this.gates.forEach(x => { if (!x.used) g.fillStyle(0xffd36b, 0.9).fillTriangle(x.o.x - 4, x.o.y - 16 + b, x.o.x + 4, x.o.y - 16 + b, x.o.x, x.o.y - 10 + b); });
    const hide = this.nearHide(), gate = this.nearGate();
    const msg = this.hiding ? 'Z/C 或移動：出來' : gate ? 'Z/C 關門' : hide ? 'Z/C 躲進去' : '';
    const at = gate ? { x: gate.o.x, y: gate.o.y - 18 } : hide ? { x: hide.o.x, y: hide.o.y - 32 } : { x: this.s.player.x, y: this.s.player.y - 38 };
    this.hint.setVisible(!!msg && !!this.o.skills).setText(msg).setPosition(at.x, at.y);
  }

  update() {
    if (this.done) return;
    const { s, o } = this;
    const now = s.time.now, dt = s.game.loop.delta / 1000, since = now - this.t0;
    const grace = o.grace ?? 1200;
    const spd = Math.min(o.maxSpeed, o.speed + Math.max(0, since - grace) / 1000 * 1.2);
    const pv = s.player.body!.velocity;

    // 剛結束寬限期：每位追兵頭上冒個驚嘆號
    if (!this.alerted && since >= grace) {
      this.alerted = true;
      this.chasers.forEach(c => this.pop(c, '！'));
      sfx('select');
    }

    // 技能按鍵
    if (o.skills && !this.struggle) {
      if (this.queue.has('dash')) this.dash();
      if (this.queue.has('throw')) this.throwItem();
      if (this.queue.has('spot')) this.useSpot();
    }
    this.queue.clear();
    // 躲藏中：時間到、或按方向鍵就出來
    if (this.hiding) {
      const h = this.hiding;
      if (now >= h.until) this.endHide(false);
      else if (now - h.since > 400 && (pv.x || pv.y || this.moveKeyDown())) this.endHide(false);
    }
    // 關上的門：時間到就被撞開
    this.gates.forEach(g => {
      if (g.until && now >= g.until) {
        g.until = 0;
        (g.zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        this.paintGate(g, false);
        sfx('hit'); this.puff(g.o.x, g.o.y, 8);
        this.bubbleAt(g.o.x, g.o.y - 16, '碰！被撞開了');
      }
    });
    // 通風口：鑽進一端、從另一端出來（追兵不能用）；鑽完要離開兩端才能再用
    if (o.vents?.length) this.tickVents(now);
    // 衝刺：每 4.5 秒有一位小記突然加速 1.2 秒（頭上冒紅色驚嘆號，來得及就閃）
    if (since > grace && now > this.nextBurst && this.chasers.length) {
      this.burst = this.chasers[Math.floor(Math.random() * this.chasers.length)];
      this.burstUntil = now + 1200; this.nextBurst = now + 4500;
      sfx('select');
    }

    // 掙脫中：所有追兵定住，只處理掙脫條
    if (this.struggle) { this.tickStruggle(now, dt); return; }

    const px = s.player.x, py = s.player.y - 4;
    let nearest = 999;
    this.beam.clear();
    for (let i = 0; i < this.chasers.length; i++) {
      const c = this.chasers[i];
      ysort(c);
      const kind = c.getData('kind') as ChaserKind;
      const base = c.getData('base') as number, t = now / 1000 + (c.getData('phase') as number);
      const moving = since >= grace;
      const hot = now < this.burstUntil && c === this.burst;
      // 走路起伏（腳不動，身體上下壓縮）
      const bob = moving ? Math.sin(t * (hot ? 22 : 14)) * 0.035 : Math.sin(t * 3) * 0.012;
      c.setScale(base * (1 - bob * 0.5), base * (1 + bob));
      // 衝刺標記
      let mk = c.getData('mark') as Phaser.GameObjects.Text | undefined;
      if (hot && !mk) { mk = s.add.text(c.x, c.y - 40, '!', { fontFamily: FONT, fontSize: '14px', color: '#ff4d5e', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(50); c.setData('mark', mk); }
      if (mk) { mk.setPosition(c.x, c.y - 38 + Math.sin(now / 60) * 1.5); if (!hot) { mk.destroy(); c.setData('mark', null); } }
      this.shadows[i]?.setPosition(c.x, c.y - 1);
      if (now < ((c.getData('tripUntil') as number) ?? 0)) { c.setVelocity(0, 0); continue; }   // 被絆倒中
      const kb = c.getData('kb') as { vx: number; vy: number; until: number } | undefined;
      if (kb && now < kb.until) { c.setVelocity(kb.vx, kb.vy); continue; }                        // 被你彈開中

      if (since < grace) { c.setVelocity(0, 0); this.flash(c, Math.PI / 2); continue; }
      const ex = px - c.x, ey = py - (c.y - 4), ed = Math.hypot(ex, ey) || 1;
      nearest = Math.min(nearest, ed);

      // ── 目標：被引開 > 躲藏中的假目標 > 依種類追 ──
      let tx = px, ty = py, wander = false;
      const lure = c.getData('lure') as Lure | undefined;
      if (lure && now < lure.until) { tx = lure.x; ty = lure.y; wander = true; }
      else if (this.hiding && kind !== 'block') {
        tx = this.hiding.decoy.x; ty = this.hiding.decoy.y; wander = true;
        if (Math.hypot(tx - c.x, ty - (c.y - 4)) < 14) this.hiding.lured = true;
      } else if (kind === 'lead') { tx = px + pv.x * 0.55; ty = py + pv.y * 0.55; }
      else if (kind === 'block' && o.goal && ed > 70) {
        // 守在出口前：站在「出口到你」之間靠近出口的位置，你靠近才撲上來
        tx = o.goal.x + (px - o.goal.x) * 0.2; ty = o.goal.y + (py - o.goal.y) * 0.2 + 14;
      }
      // 櫃子場地：預判型看不到你時，跑去堵離你預判位置最近的缺口；其他人繞路（快的只走外圈）
      let camp = false;
      if (this.nav && !wander) {
        const los = this.los(c.x, c.y - 4, tx, ty);
        if (!los && kind === 'lead') {
          const gaps = this.nav.pts.filter(g => g.gap);
          if (gaps.length) { const g = gaps.reduce((a, b) => Math.hypot(a.x - tx, a.y - ty) < Math.hypot(b.x - tx, b.y - ty) ? a : b); tx = g.x; ty = g.y; camp = true; }
        }
        if (!los || camp) {
          const wp = this.route(c.x, c.y - 4, tx, ty, kind === 'fast') ?? (kind === 'fast' ? this.route(c.x, c.y - 4, tx, ty, false) : null);
          if (wp && !(camp && Math.hypot(tx - c.x, ty - (c.y - 4)) < 10)) { tx = wp.x; ty = wp.y; }
        }
      }
      // 隔牆：和你在牆的不同側，先走到缺口
      if (o.divider && !wander && (c.y - 4 > o.divider.y) !== (py > o.divider.y)) { tx = o.divider.gapX; ty = o.divider.y; }

      const dx = tx - c.x, dy = ty - (c.y - 4), d = Math.hypot(dx, dy) || 1;
      if (camp && d < 10) {   // 守在缺口等你
        c.setVelocity(0, 0);
      } else if (wander && d < 10) {   // 到了查看：呆住、頭上問號
        c.setVelocity(0, 0);
        if (Math.random() < 0.02) this.pop(c, '？');
      } else if (kind === 'block' && !wander && d < 6) {
        c.setVelocity(0, 0);
      } else {
        const cs = (hot ? spd * 1.3 : spd) * (kind === 'fast' ? 1.1 : 1) * (wander ? 0.85 : 1);
        let vx = (dx / d) * cs, vy = (dy / d) * cs;
        // 被擋住時往旁邊繞一點，不要卡死在障礙物後面
        if (c.body!.blocked.none === false || c.body!.touching.none === false) {
          const side = c.getData('side') as number;
          vx += (-dy / d) * cs * 0.8 * side; vy += (dx / d) * cs * 0.8 * side;
        }
        c.setVelocity(vx, vy);
        if (Math.abs(vx) > 6) c.setFlipX(vx < 0);
      }
      this.flash(c, Math.atan2(c.body!.velocity.y, c.body!.velocity.x));
      const reach = this.hiding ? 17 : 11;
      if (ed < reach && now >= this.invUntil) {
        if (this.hiding) this.endHide(true);
        if (this.struggles > 0) { this.startStruggle(c); return; }
        this.finish(); this.stop(); this.caught(); return;
      }
    }

    // 離最近的追兵越近，畫面越紅、危險條越滿
    const lv = nearest > 900 || this.hiding ? 0 : Phaser.Math.Clamp(1 - (nearest - 14) / 120, 0, 1);
    this.dangerLevel += (lv - this.dangerLevel) * 0.15;
    this.danger.setAlpha(this.dangerLevel * (0.16 + Math.sin(now / 90) * 0.05));
    if (now > this.nextHud) { this.nextHud = now + 100; this.paintHud(this.dangerLevel); }
    this.paintSpots(now);
    if (this.dangerLevel > 0.85 && Math.floor(now / 140) % 4 === 0) s.cameras.main.shake(60, 0.0014);

    // 警示燈旋轉
    this.siren.clear();
    const a = now / 380;
    [[14, 34, 0], [W - 14, 34, Math.PI]].forEach(([x, y, off]) => {
      this.siren.fillStyle(0xff2a45, 0.22).fillTriangle(x, y, x + Math.cos(a + off - 0.22) * 150, y + Math.sin(a + off - 0.22) * 150, x + Math.cos(a + off + 0.22) * 150, y + Math.sin(a + off + 0.22) * 150);
    });
    this.sirenGlow.forEach((g, i) => g.setAlpha(0.35 + 0.4 * Math.abs(Math.sin(a + i * Math.PI))));

    // 跑步時腳下揚塵（衝刺時更多）
    if (now > this.nextDust && (Math.abs(pv.x) > 10 || Math.abs(pv.y) > 10)) {
      this.nextDust = now + (now < this.dashUntil ? 40 : 120);
      const d = s.add.rectangle(px - Math.sign(pv.x) * 3 + (Math.random() - 0.5) * 4, s.player.y - 1, 2, 2, 0xc9ced8, 0.45).setDepth(7);
      s.tweens.add({ targets: d, y: d.y - 5, alpha: 0, scale: 2.2, duration: 380, onComplete: () => d.destroy() });
    }

    if (o.escape()) { this.finish(); this.victory(); }
  }

  private moveKeyDown() {
    return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].some(k => held.has(k));
  }

  private bubbleAt(x: number, y: number, msg: string) {
    const t = this.s.add.text(x, y, msg, { fontFamily: FONT, fontSize: '9px', color: '#ffd36b', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
    this.s.tweens.add({ targets: t, y: y - 12, alpha: 0, duration: 1100, delay: 300, onComplete: () => t.destroy() });
  }

  private tickVents(now: number) {
    const p = this.s.player, vs = this.o.vents!;
    const all = vs.flatMap(v => [v.a, v.b]);
    if (!this.ventArmed) { if (all.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 24)) this.ventArmed = true; return; }
    if (now < this.ventUntil || this.hiding) return;
    for (const v of vs) {
      for (const [from, to] of [[v.a, v.b], [v.b, v.a]] as const) {
        if (Math.hypot(p.x - from.x, p.y - from.y) < 11) {
          this.puff(p.x, p.y, 6);
          p.setPosition(to.x, to.y);
          this.puff(to.x, to.y, 6);
          sfx('rustle');
          this.ventUntil = now + 1200; this.ventArmed = false;
          this.say('鑽！', '#9be8b0');
          award('ventRun');
          return;
        }
      }
    }
  }

  // ── 掙脫 ──
  private startStruggle(c: Phaser.Physics.Arcade.Sprite) {
    const { s } = this, now = s.time.now;
    this.struggles--;
    this.struggle = { until: now + STRUGGLE_MS, fill: 0 };
    this.stop();
    sfx('wrong');
    s.player.setVelocity(0, 0);
    s.cameras.main.shake(160, 0.006);
    this.strG = s.add.graphics().setDepth(70).setScrollFactor(0);
    const quote = chaseGrabCalls[Math.floor(Math.random() * chaseGrabCalls.length)];
    this.strTxt = s.add.text(W / 2, H / 2 + 22, `${quote}\n連按 空白／A 掙脫！`, {
      fontFamily: FONT, fontSize: '11px', color: '#fff3d0', stroke: '#0b0c11', strokeThickness: 4, align: 'center', lineSpacing: 3,
    }).setOrigin(0.5, 1).setDepth(71).setScrollFactor(0);
    this.pop(c, '！');
    this.paintHud(this.dangerLevel);
  }

  private tickStruggle(now: number, dt: number) {
    const st = this.struggle!;
    this.chasers.forEach(c => c.setVelocity(0, 0));
    st.fill = Math.max(0, st.fill - STRUGGLE_DECAY * dt);
    const g = this.strG!, x0 = W / 2 - 80, y0 = H / 2 + 28;
    g.clear();
    g.fillStyle(0x0b0c11, 0.85).fillRoundedRect(x0 - 6, y0 - 4, 172, 26, 3);
    g.fillStyle(0x2a2e3c, 1).fillRect(x0, y0, 160, 8);
    g.fillStyle(st.fill > 0.66 ? 0x6fdc8c : 0xe7bf55, 1).fillRect(x0, y0, Math.min(1, st.fill) * 160, 8);
    const left = Phaser.Math.Clamp((st.until - now) / STRUGGLE_MS, 0, 1);
    g.fillStyle(0x2a1a20, 1).fillRect(x0, y0 + 11, 160, 4);
    g.fillStyle(0xff3355, 1).fillRect(x0, y0 + 11, 160 * left, 4);
    if (st.fill >= 1) { this.breakFree(now); return; }
    if (now >= st.until) {
      this.endStruggleUi();
      this.struggle = null;
      this.finish(); this.stop(); this.caught();
    }
  }

  private endStruggleUi() {
    this.strG?.destroy(); this.strTxt?.destroy();
    this.strG = null; this.strTxt = null;
  }

  // 掙脫成功：把附近的追兵彈開、絆一下，自己無敵 2.2 秒（閃爍）
  private breakFree(now: number) {
    const { s } = this;
    this.endStruggleUi();
    this.struggle = null;
    this.invUntil = now + INVULN_MS;
    const px = s.player.x, py = s.player.y - 4;
    this.chasers.forEach(c => {
      const dx = c.x - px, dy = (c.y - 4) - py, d = Math.hypot(dx, dy) || 1;
      if (d < 90) {
        c.setData('kb', { vx: (dx / d) * 230, vy: (dy / d) * 230, until: now + 230 });
        c.setData('tripUntil', now + 1200);
        this.pop(c, '✦');
      }
    });
    sfx('correct');
    s.cameras.main.flash(120, 255, 255, 255);
    this.puff(px, s.player.y, 10);
    s.tweens.add({ targets: s.player, alpha: 0.35, duration: 110, yoyo: true, repeat: 9, onComplete: () => s.player.setAlpha(this.hiding ? 0.3 : 1) });
    const quote = chaseBreakCalls[Math.floor(Math.random() * chaseBreakCalls.length)];
    this.banner('掙脫！', '#9be8b0');
    this.say(quote, '#ffd9a0');
    award('struggle');
    this.paintHud(this.dangerLevel);
  }

  // 追兵的手電筒光錐（朝她前進的方向）
  private flash(c: Phaser.Physics.Arcade.Sprite, ang: number) {
    const g = this.beam, x = c.x, y = c.y - 14, len = 74;
    [[0.5, 0.07], [0.3, 0.13]].forEach(([h, al]) => {
      g.fillStyle(0xfff3b0, al).fillTriangle(x, y, x + Math.cos(ang - h) * len, y + Math.sin(ang - h) * len, x + Math.cos(ang + h) * len, y + Math.sin(ang + h) * len);
    });
  }

  // 頭上冒一個短暫的符號
  private pop(c: Phaser.Physics.Arcade.Sprite, msg: string) {
    const t = this.s.add.text(c.x, c.y - 38, msg, { fontFamily: FONT, fontSize: '14px', color: '#ffd36b', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(50);
    this.s.tweens.add({ targets: t, y: t.y - 8, alpha: 0, scale: 1.4, duration: 650, onComplete: () => t.destroy() });
  }

  // 被追上（掙脫也失敗）：白閃＋震動＋「請留步」紅章，停一下才交給場景處理
  private caught() {
    const { s, o } = this;
    s.busy = true;
    s.player.setVelocity(0, 0).setAlpha(1);
    this.hint.setVisible(false);
    sfx('wrong');
    s.cameras.main.flash(180, 255, 250, 220);
    s.cameras.main.shake(220, 0.008);
    const stamp = s.add.text(W / 2, H / 2 - 10, '請留步', {
      fontFamily: FONT, fontSize: '34px', color: '#e0334b', stroke: '#fbfaf5', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(70).setScrollFactor(0).setAlpha(0).setScale(2.6).setAngle(-8);
    s.tweens.add({ targets: stamp, alpha: 1, scale: 1, duration: 170, ease: 'Back.out', onComplete: () => { sfx('stamp'); s.cameras.main.shake(100, 0.006); } });
    s.time.delayedCall(900, () => { s.tweens.add({ targets: stamp, alpha: 0, duration: 200, onComplete: () => stamp.destroy() }); o.onCaught(); });
  }

  // 逃脫：白閃、揚塵，再交給場景
  private victory() {
    const { s, o } = this;
    this.stop();
    s.player.setAlpha(1);
    sfx('correct');
    s.cameras.main.flash(120, 255, 255, 255);
    this.puff(s.player.x, s.player.y, 10);
    o.onEscape();
  }

  private stop() { this.chasers.forEach(c => c.setVelocity(0, 0)); }

  private finish() { this.done = true; this.s.chase = null; }

  // 結束追逐：收掉追兵、HUD、警報
  destroy() {
    this.finish();
    this.clearChasers();
    this.obstacles.clear(true, true);
    this.gateBodies.clear(true, true);
    this.gates.forEach(g => g.g.destroy());
    this.obstacleViews.forEach(o => { if (o.active) o.destroy(); });
    this.endStruggleUi();
    this.s.player.setAlpha(1);
    window.removeEventListener('keydown', this.onKey, true);
    this.skillBtns.forEach(b => b.destroy());
    this.hudG.destroy(); this.hudTxt.destroy(); this.spotG.destroy(); this.ventG.destroy(); this.hint.destroy();
    this.beam.destroy(); this.siren.destroy(); this.sirenGlow.forEach(g => g.destroy());
    this.s.tweens.killTweensOf(this.alarm);
    this.alarm.destroy(); this.danger.destroy();
    playMusic(this.o.after);
  }
}
