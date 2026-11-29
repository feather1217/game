import Phaser from 'phaser';
import { W, H } from '../config';
import { ysort } from './room';
import { sfx, playMusic } from './audio';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import type { LobbyBase } from '../scenes/LobbyBase';

// 追逐戰：一群小記追著玩家跑（直線追、越追越快，但最快仍比玩家慢一點）。
// 玩家按空白／A 在身後推倒檔案櫃（擋住追兵 3.5 秒，最多 3 個）。追兵會被牆和家具擋住，所以要利用地形。
// 單數號的追兵會預判你的位置包抄；每 4.5 秒有一位小記突然衝刺（頭上冒驚嘆號）。
// 場景在 update 裡呼叫 chase.update()；escape() 回傳 true 就算逃脫，被追上就呼叫 onCaught。
//
// 畫面表現：天花板的旋轉警示燈、每位追兵腳下的影子與手電筒光錐（朝她前進的方向）、走路時的上下起伏、
// 離你越近畫面越紅（危險條＋紅色暗角＋輕微震動）、跑步揚塵、推倒檔案櫃有落下動畫與灰塵、被抓到時蓋「請留步」章。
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
const CABINETS = ['np-c1', 'np-c2', 'np-c3', 'np-c4', 'np-c5', 'np-c6'];

export class Chase {
  private chasers: Phaser.Physics.Arcade.Sprite[] = [];
  private shadows: Phaser.GameObjects.Ellipse[] = [];
  private obstacles: Phaser.Physics.Arcade.StaticGroup;
  private obstacleViews: Phaser.GameObjects.GameObject[] = [];
  private beam: Phaser.GameObjects.Graphics;
  private siren: Phaser.GameObjects.Graphics;
  private sirenGlow: Phaser.GameObjects.Image[] = [];
  private alarm: Phaser.GameObjects.Rectangle;
  private danger: Phaser.GameObjects.Rectangle;
  private hudG: Phaser.GameObjects.Graphics;
  private hudTxt: Phaser.GameObjects.Text;
  private charges = 3;
  private t0 = 0;
  private done = false;
  private alerted = false;
  private nextBurst = 0;
  private burst: Phaser.Physics.Arcade.Sprite | null = null;
  private burstUntil = 0;
  private nextDust = 0;
  private dangerLevel = 0;

  constructor(private s: LobbyBase, private o: ChaseOpts) {
    this.obstacles = s.physics.add.staticGroup();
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
    // HUD：左＝標題，中＝危險條，右＝檔案櫃剩餘
    this.hudG = s.add.graphics().setDepth(60).setScrollFactor(0);
    this.hudTxt = s.add.text(W / 2, 14, '', { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffb3bd' }).setOrigin(0.5).setDepth(61).setScrollFactor(0);
    this.spawn();
    s.chase = this;
    sfx('encounter');
    playMusic('chase');
    this.banner('追兵逼近！');
  }

  // 畫面上緣滑進來的大字
  private banner(msg: string) {
    const t = this.s.add.text(W / 2, 54, msg, {
      fontFamily: '"DotGothic16"', fontSize: '20px', color: '#ff5a6e', stroke: '#0b0c11', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(62).setScrollFactor(0).setAlpha(0).setScale(1.6);
    this.s.tweens.add({ targets: t, alpha: 1, scale: 1, y: 60, duration: 220, ease: 'Back.out' });
    this.s.tweens.add({ targets: t, alpha: 0, y: 50, delay: 1100, duration: 350, onComplete: () => t.destroy() });
  }

  private spawn() {
    const { s, o } = this;
    this.clearChasers();
    this.chasers = o.spawns.map((p, i) => {
      const c = s.physics.add.sprite(p.x, p.y - 16, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down'));
      c.setScale(CLERK_SHEET.scale ?? 1).setOrigin(0.5, 1);
      c.y += c.displayHeight / 2;
      const bw = Math.round(CLERK_SHEET.frameWidth * 0.5), bh = Math.round(CLERK_SHEET.frameHeight / 4);
      c.body!.setSize(bw, bh).setOffset((CLERK_SHEET.frameWidth - bw) / 2, CLERK_SHEET.frameHeight - bh);
      c.setData('side', i % 2 ? 1 : -1).setData('base', c.scaleX).setData('phase', i * 1.7);
      this.shadows.push(s.add.ellipse(c.x, c.y - 1, c.displayWidth * 0.8, 5, 0x05070d, 0.4).setDepth(6));
      return c;
    });
    s.physics.add.collider(this.chasers, s.walls);
    s.physics.add.collider(this.chasers, s.solids);
    // 撞上倒下的文件櫃：被絆倒一下（頭上冒星星）
    s.physics.add.collider(this.chasers, this.obstacles, c => this.trip(c as Phaser.Physics.Arcade.Sprite));
    s.physics.add.collider(this.chasers, this.chasers);
    this.t0 = s.time.now;
    this.nextBurst = s.time.now + (o.grace ?? 1200) + 3500;
    this.done = false;
    this.alerted = false;
    this.charges = 3;
    this.paintHud(0);
  }

  private clearChasers() {
    this.chasers.forEach(c => { (c.getData('mark') as Phaser.GameObjects.Text | undefined)?.destroy(); c.destroy(); });
    this.shadows.forEach(e => e.destroy());
    this.chasers = []; this.shadows = [];
  }

  // 被追上後重來：追兵回到出發點，障礙物補滿
  restart() { this.spawn(); this.s.chase = this; }

  // 在身後推倒一個檔案櫃：從上方砸下來、揚起灰塵
  drop() {
    if (this.done || this.charges <= 0) return;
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

  // HUD 面板：危險條（越近越滿越紅）＋剩餘檔案櫃
  private paintHud(danger: number) {
    const g = this.hudG;
    g.clear();
    const x0 = W / 2 - 92, w = 184;
    g.fillStyle(0x0b0c11, 0.82).fillRoundedRect(x0, 4, w, 20, 3);
    g.lineStyle(1, 0x5a2a34, 1).strokeRoundedRect(x0, 4, w, 20, 3);
    const lv = Phaser.Math.Clamp(danger, 0, 1), bar = 90;
    g.fillStyle(0x2a1a20, 1).fillRect(x0 + 6, 16, bar, 4);
    g.fillStyle(lv > 0.66 ? 0xff3355 : lv > 0.33 ? 0xff9a4d : 0xe7bf55, 1).fillRect(x0 + 6, 16, Math.max(1, bar * lv), 4);
    for (let i = 0; i < 3; i++) {
      const cx = x0 + w - 44 + i * 14;
      g.fillStyle(i < this.charges ? 0x8f98ac : 0x2a2e3c, 1).fillRect(cx, 8, 11, 13);
      g.fillStyle(i < this.charges ? 0xc9ced8 : 0x3a3f50, 1).fillRect(cx, 8, 11, 2);
      g.fillStyle(0x0b0c11, 1).fillRect(cx + 3, 13, 5, 1).fillRect(cx + 3, 17, 5, 1);
    }
    this.hudTxt.setText(lv > 0.75 ? '危險！' : '追兵逼近').setPosition(x0 + 50, 11).setColor(lv > 0.75 ? '#ff6b78' : '#ffb3bd');
  }

  update() {
    if (this.done) return;
    const { s, o } = this;
    const now = s.time.now, since = now - this.t0;
    const grace = o.grace ?? 1200;
    const spd = Math.min(o.maxSpeed, o.speed + Math.max(0, since - grace) / 1000 * 1.2);
    const pv = s.player.body!.velocity;

    // 剛結束寬限期：每位追兵頭上冒個驚嘆號
    if (!this.alerted && since >= grace) {
      this.alerted = true;
      this.chasers.forEach(c => this.pop(c, '！'));
      sfx('select');
    }
    // 衝刺：每 4.5 秒有一位小記突然加速 1.2 秒（頭上冒紅色驚嘆號，來得及就閃）
    if (since > grace && now > this.nextBurst && this.chasers.length) {
      this.burst = this.chasers[Math.floor(Math.random() * this.chasers.length)];
      this.burstUntil = now + 1200; this.nextBurst = now + 4500;
      sfx('select');
    }
    const px = s.player.x, py = s.player.y - 4;
    let nearest = 999;
    this.beam.clear();
    for (let i = 0; i < this.chasers.length; i++) {
      const c = this.chasers[i];
      ysort(c);
      const base = c.getData('base') as number, t = now / 1000 + (c.getData('phase') as number);
      const moving = since >= grace;
      const hot = now < this.burstUntil && c === this.burst;
      // 走路起伏（腳不動，身體上下壓縮）
      const bob = moving ? Math.sin(t * (hot ? 22 : 14)) * 0.035 : Math.sin(t * 3) * 0.012;
      c.setScale(base * (1 - bob * 0.5), base * (1 + bob));
      // 衝刺標記
      let mk = c.getData('mark') as Phaser.GameObjects.Text | undefined;
      if (hot && !mk) { mk = s.add.text(c.x, c.y - 40, '!', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ff4d5e', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(50); c.setData('mark', mk); }
      if (mk) { mk.setPosition(c.x, c.y - 38 + Math.sin(now / 60) * 1.5); if (!hot) { mk.destroy(); c.setData('mark', null); } }
      this.shadows[i]?.setPosition(c.x, c.y - 1);
      if (now < ((c.getData('tripUntil') as number) ?? 0)) { c.setVelocity(0, 0); continue; }   // 被絆倒中

      if (since < grace) { c.setVelocity(0, 0); this.flash(c, Math.PI / 2); continue; }
      // 單數號的追兵不直線追，而是預判你的位置（包抄）
      const lead = i % 2 ? 0.55 : 0;
      const tx = px + pv.x * lead, ty = py + pv.y * lead;
      const dx = tx - c.x, dy = ty - (c.y - 4), d = Math.hypot(dx, dy) || 1;
      const ex = px - c.x, ey = py - (c.y - 4), ed = Math.hypot(ex, ey) || 1;
      nearest = Math.min(nearest, ed);
      const cs = hot ? spd * 1.3 : spd;
      let vx = (dx / d) * cs, vy = (dy / d) * cs;
      // 被擋住時往旁邊繞一點，不要卡死在障礙物後面
      if (c.body!.blocked.none === false || c.body!.touching.none === false) {
        const side = c.getData('side') as number;
        vx += (-dy / d) * cs * 0.8 * side; vy += (dx / d) * cs * 0.8 * side;
      }
      c.setVelocity(vx, vy);
      if (Math.abs(vx) > 6) c.setFlipX(vx < 0);
      this.flash(c, Math.atan2(vy, vx));
      if (ed < 11) { this.finish(); this.stop(); this.caught(); return; }
    }

    // 離最近的追兵越近，畫面越紅、危險條越滿
    const lv = nearest > 900 ? 0 : Phaser.Math.Clamp(1 - (nearest - 14) / 120, 0, 1);
    this.dangerLevel += (lv - this.dangerLevel) * 0.15;
    this.danger.setAlpha(this.dangerLevel * (0.16 + Math.sin(now / 90) * 0.05));
    if (Math.floor(now / 100) % 2 === 0) this.paintHud(this.dangerLevel);
    if (this.dangerLevel > 0.85 && Math.floor(now / 140) % 4 === 0) s.cameras.main.shake(60, 0.0014);

    // 警示燈旋轉
    this.siren.clear();
    const a = now / 380;
    [[14, 34, 0], [W - 14, 34, Math.PI]].forEach(([x, y, off]) => {
      this.siren.fillStyle(0xff2a45, 0.22).fillTriangle(x, y, x + Math.cos(a + off - 0.22) * 150, y + Math.sin(a + off - 0.22) * 150, x + Math.cos(a + off + 0.22) * 150, y + Math.sin(a + off + 0.22) * 150);
    });
    this.sirenGlow.forEach((g, i) => g.setAlpha(0.35 + 0.4 * Math.abs(Math.sin(a + i * Math.PI))));

    // 跑步時腳下揚塵
    if (now > this.nextDust && (Math.abs(pv.x) > 10 || Math.abs(pv.y) > 10)) {
      this.nextDust = now + 120;
      const d = s.add.rectangle(px - Math.sign(pv.x) * 3 + (Math.random() - 0.5) * 4, s.player.y - 1, 2, 2, 0xc9ced8, 0.45).setDepth(7);
      s.tweens.add({ targets: d, y: d.y - 5, alpha: 0, scale: 2.2, duration: 380, onComplete: () => d.destroy() });
    }

    if (o.escape()) { this.finish(); this.victory(); }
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
    const t = this.s.add.text(c.x, c.y - 38, msg, { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b', stroke: '#0b0c11', strokeThickness: 3 }).setOrigin(0.5).setDepth(50);
    this.s.tweens.add({ targets: t, y: t.y - 8, alpha: 0, scale: 1.4, duration: 650, onComplete: () => t.destroy() });
  }

  // 被追上：白閃＋震動＋「請留步」紅章，停一下才交給場景處理
  private caught() {
    const { s, o } = this;
    s.busy = true;
    s.player.setVelocity(0, 0);
    sfx('wrong');
    s.cameras.main.flash(180, 255, 250, 220);
    s.cameras.main.shake(220, 0.008);
    const stamp = s.add.text(W / 2, H / 2 - 10, '請留步', {
      fontFamily: '"DotGothic16"', fontSize: '34px', color: '#e0334b', stroke: '#fbfaf5', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(70).setScrollFactor(0).setAlpha(0).setScale(2.6).setAngle(-8);
    s.tweens.add({ targets: stamp, alpha: 1, scale: 1, duration: 170, ease: 'Back.out', onComplete: () => { sfx('stamp'); s.cameras.main.shake(100, 0.006); } });
    s.time.delayedCall(900, () => { s.tweens.add({ targets: stamp, alpha: 0, duration: 200, onComplete: () => stamp.destroy() }); o.onCaught(); });
  }

  // 逃脫：白閃、揚塵，再交給場景
  private victory() {
    const { s, o } = this;
    this.stop();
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
    this.obstacleViews.forEach(o => { if (o.active) o.destroy(); });
    this.hudG.destroy(); this.hudTxt.destroy();
    this.beam.destroy(); this.siren.destroy(); this.sirenGlow.forEach(g => g.destroy());
    this.s.tweens.killTweensOf(this.alarm);
    this.alarm.destroy(); this.danger.destroy();
    playMusic('stealth');
  }
}
