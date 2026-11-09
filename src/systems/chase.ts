import Phaser from 'phaser';
import { W } from '../config';
import { ysort } from './room';
import { sfx, playMusic } from './audio';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { chaseHud } from '../data/story';
import type { LobbyBase } from '../scenes/LobbyBase';

// 追逐戰：一群小記追著玩家跑（直線追、越追越快，但最快仍比玩家慢一點）。
// 玩家按空白／A 在身後推倒文件櫃（擋住追兵 3.5 秒，最多 3 個）。追兵會被牆和家具擋住，所以要利用地形。
// 場景在 update 裡呼叫 chase.update()；escape() 回傳 true 就算逃脫，被追上就呼叫 onCaught。
export interface ChaseOpts {
  spawns: { x: number; y: number }[];   // 追兵出發點（腳底座標）
  speed: number;                         // 起始速度（玩家是 80）
  maxSpeed: number;                      // 最快速度
  grace?: number;                        // 開場幾毫秒內追兵不動
  escape: () => boolean;
  onEscape: () => void;
  onCaught: () => void;
}

const OBSTACLE_MS = 3500;

export class Chase {
  private chasers: Phaser.Physics.Arcade.Sprite[] = [];
  private obstacles: Phaser.Physics.Arcade.StaticGroup;
  private hud: Phaser.GameObjects.Text;
  private alarm: Phaser.GameObjects.Rectangle;
  private charges = 3;
  private t0 = 0;
  private done = false;

  constructor(private s: LobbyBase, private o: ChaseOpts) {
    this.obstacles = s.physics.add.staticGroup();
    this.hud = s.add.text(W / 2, 22, chaseHud(3), {
      fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ff6b78', backgroundColor: '#0b0c11dd', padding: { x: 8, y: 3 },
    }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
    // 警報：整個畫面紅光一閃一閃
    this.alarm = s.add.rectangle(0, 0, W, 270, 0xff2040, 0).setOrigin(0).setDepth(39);
    s.tweens.add({ targets: this.alarm, alpha: { from: 0, to: 0.16 }, duration: 450, yoyo: true, repeat: -1 });
    this.spawn();
    s.chase = this;
    sfx('encounter');
    playMusic('chase');
  }

  private spawn() {
    const { s, o } = this;
    this.chasers.forEach(c => c.destroy());
    this.chasers = o.spawns.map((p, i) => {
      const c = s.physics.add.sprite(p.x, p.y - 16, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down'));
      c.setScale(CLERK_SHEET.scale ?? 1).setOrigin(0.5, 1);
      c.y += c.displayHeight / 2;
      const bw = Math.round(CLERK_SHEET.frameWidth * 0.5), bh = Math.round(CLERK_SHEET.frameHeight / 4);
      c.body!.setSize(bw, bh).setOffset((CLERK_SHEET.frameWidth - bw) / 2, CLERK_SHEET.frameHeight - bh);
      c.setData('side', i % 2 ? 1 : -1);
      return c;
    });
    s.physics.add.collider(this.chasers, s.walls);
    s.physics.add.collider(this.chasers, s.solids);
    s.physics.add.collider(this.chasers, this.obstacles);
    s.physics.add.collider(this.chasers, this.chasers);
    this.t0 = s.time.now;
    this.done = false;
    this.charges = 3;
    this.hud.setText(chaseHud(3));
  }

  // 被追上後重來：追兵回到出發點，障礙物補滿
  restart() { this.spawn(); this.s.chase = this; }

  // 在身後推倒一個文件櫃
  drop() {
    if (this.done || this.charges <= 0) return;
    const p = this.s.player, b = p.body!.velocity;
    const len = Math.hypot(b.x, b.y) || 1;
    const x = p.x - (b.x / len) * 22 || p.x, y = p.y - 4 - (b.y / len) * 22 || p.y;
    const rect = this.s.add.rectangle(x, y, 28, 20, 0x5a6070).setStrokeStyle(1, 0x0b0c11);
    const label = this.s.add.text(x, y, '文件櫃', { fontFamily: '"Noto Sans TC"', fontSize: '6px', color: '#e8eaf0' }).setOrigin(0.5);
    rect.setDepth(30); label.setDepth(30.1);
    const z = this.s.add.zone(x, y, 28, 20);
    this.s.physics.add.existing(z, true);
    this.obstacles.add(z);
    this.charges--;
    this.hud.setText(chaseHud(this.charges));
    sfx('hit');
    this.s.cameras.main.shake(80, 0.004);
    this.s.tweens.add({ targets: [rect, label], alpha: 0.2, delay: OBSTACLE_MS - 600, duration: 600 });
    this.s.time.delayedCall(OBSTACLE_MS, () => { this.obstacles.remove(z, true, true); rect.destroy(); label.destroy(); });
  }

  update() {
    if (this.done) return;
    const { s, o } = this;
    const now = s.time.now, since = now - this.t0;
    const grace = o.grace ?? 1200;
    const spd = Math.min(o.maxSpeed, o.speed + Math.max(0, since - grace) / 1000 * 1.2);
    const px = s.player.x, py = s.player.y - 4;
    for (const c of this.chasers) {
      ysort(c);
      if (since < grace) { c.setVelocity(0, 0); continue; }
      const dx = px - c.x, dy = py - (c.y - 4), d = Math.hypot(dx, dy) || 1;
      let vx = (dx / d) * spd, vy = (dy / d) * spd;
      // 被擋住時往旁邊繞一點，不要卡死在障礙物後面
      if (c.body!.blocked.none === false || c.body!.touching.none === false) {
        const side = c.getData('side') as number;
        vx += (-dy / d) * spd * 0.8 * side; vy += (dx / d) * spd * 0.8 * side;
      }
      c.setVelocity(vx, vy);
      if (d < 11) { this.finish(); this.stop(); o.onCaught(); return; }
    }
    if (o.escape()) { this.finish(); o.onEscape(); }
  }

  private stop() { this.chasers.forEach(c => c.setVelocity(0, 0)); }

  private finish() { this.done = true; this.s.chase = null; }

  // 結束追逐：收掉追兵、HUD、警報
  destroy() {
    this.finish();
    this.chasers.forEach(c => c.destroy());
    this.chasers = [];
    this.obstacles.clear(true, true);
    this.hud.destroy();
    this.s.tweens.killTweensOf(this.alarm);
    this.alarm.destroy();
    playMusic('stealth');
  }
}
