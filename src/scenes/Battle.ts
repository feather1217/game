import Phaser from 'phaser';
import { W } from '../config';
import { Dialogue } from '../systems/dialogue';
import { setupCamera } from '../systems/display';
import { playMusic, sfx } from '../systems/audio';
import { breathe } from '../systems/room';
import { playerName } from '../systems/flags';
import { input } from '../ui/controls';
import { punish } from '../ui/punishWheel';
import { PLAYER_SHEET, idleFrame } from '../data/sprites';
import { BATTLE, BattleMove } from '../data/story';

// 結束時在 game.events 發出這個事件（Entry 等它）
export const BATTLE_END = 'battle-end';

// 序幕・對戰插隊大叔（寶可夢風的回合制）。台詞、招式、傷害都在 data/story.ts 的 BATTLE。
// 由 Entry 用 scene.launch('Battle') 疊在上面、Entry 暫停；打贏後恢復 Entry 並發出 BATTLE_END。
export class Battle extends Phaser.Scene {
  private dlg!: Dialogue;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private enemy!: Phaser.GameObjects.Image;
  private hero!: Phaser.GameObjects.Sprite;
  private bars!: Phaser.GameObjects.Graphics;
  private patText!: Phaser.GameObjects.Text;
  private hp = 100;
  private pat = 100;
  private used = new Set<number>();
  private quipsUsed = new Set<number>();
  private charging = false;   // 大叔正在蓄力丟藍白拖
  private momCalled = false;
  private qteStop: (() => void) | null = null; // 時機小遊戲進行中時，按鍵會呼叫它

  constructor() { super('Battle'); }

  create() {
    setupCamera(this);
    playMusic('battle');
    this.hp = BATTLE.hp; this.pat = BATTLE.patience;
    this.used.clear(); this.quipsUsed.clear();
    this.charging = false; this.momCalled = false; this.qteStop = null;

    this.drawBackground();

    // 大叔（右上）與主角背影（左下），從畫面外滑進來
    this.enemy = this.add.image(W + 60, 120, 'uncle').setOrigin(0.5, 1).setDepth(10);
    this.hero = this.add.sprite(-60, 190, PLAYER_SHEET.key, idleFrame(PLAYER_SHEET, 'up'))
      .setScale((PLAYER_SHEET.scale ?? 1) * 2).setOrigin(0.5, 1).setDepth(10);
    this.tweens.add({ targets: this.enemy, x: 352, duration: 600, ease: 'Cubic.out' });
    this.tweens.add({ targets: this.hero, x: 124, duration: 600, ease: 'Cubic.out', onComplete: () => {
      breathe(this, this.hero); breathe(this, this.enemy as unknown as Phaser.GameObjects.Sprite);
    } });

    // 狀態欄（像素框）
    const g = this.add.graphics().setDepth(20);
    pixelBox(g, 18, 18, 176, 40);
    pixelBox(g, 280, 128, 184, 44);
    this.add.text(26, 23, BATTLE.enemy, { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#e8eaf0' }).setDepth(21);
    this.add.text(186, 24, BATTLE.level, { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffd36b' }).setOrigin(1, 0).setDepth(21);
    this.add.text(26, 41, 'HP', { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffd36b' }).setDepth(21);
    this.add.text(288, 133, playerName(), { fontFamily: '"DotGothic16"', fontSize: '12px', color: '#e8eaf0' }).setDepth(21);
    this.add.text(288, 152, '耐心', { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ffd36b' }).setDepth(21);
    this.patText = this.add.text(456, 133, '', { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#cfd3e0' }).setOrigin(1, 0).setDepth(21);
    this.bars = this.add.graphics().setDepth(21);
    this.drawBars(this.hp, this.pat);

    this.dlg = new Dialogue(this);
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.input.on('pointerdown', () => {
      if (this.qteStop) this.qteStop();
      else if (this.dlg.active) this.dlg.tap();
    });
    this.cameras.main.fadeIn(250, 0, 0, 0);
    this.fight();
  }

  update() {
    const pressed = Phaser.Input.Keyboard.JustDown(this.spaceKey) || input.actOnce;
    input.actOnce = false;
    if (!pressed) return;
    if (this.qteStop) this.qteStop();
    else if (this.dlg.active) this.dlg.advance();
  }

  // 背景：上半段階梯色帶、下半段地板線，加兩個站台
  private drawBackground() {
    const g = this.add.graphics();
    ['#1d2438', '#232c44', '#2a3450', '#313d5c', '#384668', '#404f74'].forEach((c, i) =>
      g.fillStyle(Phaser.Display.Color.HexStringToColor(c).color).fillRect(0, i * 20, W, 20));
    g.fillStyle(0x6d7a92).fillRect(0, 120, W, 150);
    for (let y = 126; y < 270; y += 10 + (y - 120) / 8) g.fillStyle(0x7a879f).fillRect(0, Math.round(y), W, 1);
    // 速度線
    for (let i = 0; i < 14; i++) g.fillStyle(0xffffff, 0.06).fillRect(0, 8 + i * 8, W, 1);
    const plat = (x: number, y: number, w: number, h: number) => {
      g.fillStyle(0x3d4760).fillEllipse(x, y, w + 6, h + 4);
      g.fillStyle(0x56627e).fillEllipse(x, y, w, h);
      g.fillStyle(0x66728e).fillEllipse(x, y - 2, w - 16, h - 8);
    };
    plat(352, 118, 120, 22);
    plat(124, 190, 150, 26);
  }

  // HP 條與耐心條：綠 → 黃 → 紅
  private drawBars(hp: number, pat: number) {
    const g = this.bars;
    g.clear();
    const bar = (x: number, y: number, w: number, v: number, max: number) => {
      const r = Math.max(0, v) / max;
      g.fillStyle(0x0b0c11).fillRect(x - 1, y - 1, w + 2, 7);
      g.fillStyle(0x2b2f3a).fillRect(x, y, w, 5);
      g.fillStyle(r > 0.5 ? 0x5fd38a : r > 0.2 ? 0xffd84d : 0xff5a6a).fillRect(x, y, Math.round(w * r), 5);
      g.fillStyle(0xffffff, 0.35).fillRect(x, y, Math.round(w * r), 1);
    };
    bar(44, 43, 140, hp, BATTLE.hp);
    bar(312, 154, 144, pat, BATTLE.patience);
    this.patText.setText(`${Math.max(0, Math.round(pat))}/${BATTLE.patience}`);
  }

  private wait(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, () => r())); }

  // 數值條動畫
  private animBars(fromHp: number, toHp: number, fromPat: number, toPat: number) {
    return new Promise<void>(res => this.tweens.addCounter({
      from: 0, to: 1, duration: 450,
      onUpdate: t => { const k = t.getValue() ?? 1; this.drawBars(fromHp + (toHp - fromHp) * k, fromPat + (toPat - fromPat) * k); },
      onComplete: () => res(),
    }));
  }

  // 被打：閃白、震動、跳傷害數字
  private async hurt(target: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, dmg: number) {
    sfx('hit');
    this.cameras.main.shake(140, 0.006);
    this.tweens.add({ targets: target, alpha: 0.2, duration: 70, yoyo: true, repeat: 3 });
    const t = this.add.text(target.x, target.y - target.displayHeight - 4, '-' + dmg, {
      fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ff5a6a', stroke: '#0b0c11', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    await this.wait(300);
  }

  // 衝撞動畫
  private lunge(target: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, dx: number) {
    return new Promise<void>(res => this.tweens.add({ targets: target, x: target.x + dx, duration: 110, yoyo: true, onComplete: () => res() }));
  }

  // 目前可選的招式：大叔蓄力時第一格換成「接住藍白拖」；血量夠低時最後一格換成必殺技
  private moves(): BattleMove[] {
    const list = [...BATTLE.moves];
    if (this.charging) list[0] = BATTLE.catchMove;
    if (this.hp <= BATTLE.hp * BATTLE.finisherAt) list[list.length - 1] = BATTLE.finisher;
    return list;
  }

  // 扣大叔血（含衝撞、閃爍、數值條動畫）
  private async damageEnemy(dmg: number) {
    if (dmg <= 0) return;
    await this.lunge(this.hero, 18);
    const real = Math.min(dmg, this.hp);
    await this.hurt(this.enemy, real);
    await this.animBars(this.hp, this.hp - real, this.pat, this.pat);
    this.hp -= real;
  }

  private async damageHero(dmg: number) {
    await this.hurt(this.hero, dmg);
    await this.animBars(this.hp, this.hp, this.pat, this.pat - dmg);
    this.pat -= dmg;
  }

  // 主角回合：回傳大叔下回合是否愣住（接住藍白拖）
  private async heroTurn(): Promise<boolean> {
    const moves = this.moves();
    const i = await this.dlg.choose(BATTLE.prompt, moves.map(m => ({ label: m.label })), '');
    const m = moves[i];

    if (m === BATTLE.catchMove) {
      this.charging = false;
      await this.dlg.run(BATTLE.catchOk.lines);
      await this.damageEnemy(BATTLE.catchOk.dmg);
      return true;
    }

    if (m.qte) {
      await this.dlg.run(m.lines);
      const hit = m.qte[await this.qte()];
      await this.dlg.run(hit.lines);
      await this.damageEnemy(hit.dmg);
      return false;
    }

    const key = BATTLE.moves.indexOf(m);
    const useAgain = !!m.again && this.used.has(key);
    this.used.add(key);
    let dmg = useAgain ? m.again!.dmg : m.dmg;
    await this.dlg.run(useAgain ? m.again!.lines : m.lines);
    if (dmg > 0 && dmg < 999 && Math.random() < BATTLE.critChance) {
      dmg = Math.round(dmg * 1.5);
      this.cameras.main.flash(80, 255, 255, 255);
      await this.dlg.run(BATTLE.crit);
    }
    await this.damageEnemy(dmg);
    return false;
  }

  // 大叔回合：丟藍白拖 > 愣住 > 叫媽媽 > 蓄力 > 一般嘴砲
  private async enemyTurn(stunned: boolean) {
    if (this.charging) {
      this.charging = false;
      await this.lunge(this.enemy, -24);
      await this.dlg.run(BATTLE.throwHit.lines);
      await this.damageHero(BATTLE.throwHit.dmg);
      return;
    }
    if (stunned) { await this.dlg.run(BATTLE.stunned); return; }
    if (!this.momCalled && this.hp <= BATTLE.hp * BATTLE.momAt) {
      this.momCalled = true;
      await this.dlg.run(BATTLE.mom);
      return;
    }
    if (Math.random() < BATTLE.chargeChance) {
      this.charging = true;
      this.tweens.add({ targets: this.enemy, y: this.enemy.y - 6, duration: 120, yoyo: true, repeat: 2 });
      await this.dlg.run(BATTLE.charge);
      return;
    }
    const e = Phaser.Utils.Array.GetRandom(BATTLE.enemyMoves);
    await this.lunge(this.enemy, -18);
    await this.dlg.run(e.lines);
    await this.damageHero(e.dmg);
  }

  // 小記的冷吐槽：有機率出現，用過的不重複
  private async quip() {
    const left = BATTLE.quips.filter((_, i) => !this.quipsUsed.has(i));
    if (!left.length || Math.random() > BATTLE.quipChance) return;
    const q = Phaser.Utils.Array.GetRandom(left);
    this.quipsUsed.add(BATTLE.quips.indexOf(q));
    await this.dlg.run(q);
  }

  // 時機小遊戲：計量表上游標來回跑，按空白鍵／A／點畫面停下。綠＝完美、黃＝普通
  private qte(): Promise<'perfect' | 'good' | 'miss'> {
    return new Promise(res => {
      const x0 = W / 2 - 100, y = 96, w = 200;
      const g = this.add.graphics().setDepth(40);
      pixelBox(g, x0 - 8, y - 22, w + 16, 40);
      g.fillStyle(0x3b404c).fillRect(x0, y, w, 10);
      g.fillStyle(0xffd84d).fillRect(x0 + w / 2 - 34, y, 68, 10);
      g.fillStyle(0x5fd38a).fillRect(x0 + w / 2 - 9, y, 18, 10);
      const label = this.add.text(W / 2, y - 12, '抓準時機按空白鍵！', {
        fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffd36b',
      }).setOrigin(0.5).setDepth(41);
      const cursor = this.add.rectangle(x0, y + 5, 3, 16, 0xffffff).setStrokeStyle(1, 0x0b0c11).setDepth(41);
      const t0 = this.time.now;
      const tick = () => {
        // 等速來回，單程 0.9 秒
        const p = ((this.time.now - t0) / 900) % 2;
        cursor.x = x0 + w * (p < 1 ? p : 2 - p);
      };
      this.events.on('update', tick);
      this.qteStop = () => {
        this.events.off('update', tick);
        this.qteStop = null;
        const d = Math.abs(cursor.x - (x0 + w / 2));
        const result = d <= 9 ? 'perfect' : d <= 34 ? 'good' : 'miss';
        sfx(result === 'miss' ? 'wrong' : 'confirm');
        label.setText(result === 'perfect' ? '完美！' : result === 'good' ? '還行！' : '失手……');
        this.time.delayedCall(450, () => { g.destroy(); label.destroy(); cursor.destroy(); res(result); });
      };
    });
  }

  private async fight() {
    await this.wait(650);
    await this.dlg.run(BATTLE.intro);
    for (;;) {
      const stunned = await this.heroTurn();
      if (this.hp <= 0) break;
      await this.quip();
      await this.enemyTurn(stunned);
      if (this.pat <= 0) {
        await this.dlg.run(BATTLE.lose);
        sfx('wrong');
        await punish();
        await this.dlg.run(BATTLE.retry);
        await this.animBars(this.hp, this.hp, 0, BATTLE.patience);
        this.pat = BATTLE.patience;
      }
    }

    // 打贏：大叔往下沉、淡出
    sfx('correct');
    this.tweens.add({ targets: this.enemy, y: this.enemy.y + 30, alpha: 0, duration: 600, ease: 'Cubic.in' });
    await this.wait(500);
    await this.dlg.run(BATTLE.win);
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.resume('Entry');
      this.game.events.emit(BATTLE_END);
      this.scene.stop();
    });
  }
}

// 像素風框（和對話框同一款：黑白黑三層＋硬陰影）
function pixelBox(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
  g.fillStyle(0x000000, 0.4).fillRect(x + 1, y + 1, w + 4, h + 4);
  g.fillStyle(0x0b0c11).fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle(0xe8eaf0).fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle(0x0b0c11).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0x15171f).fillRect(x, y, w, h);
}
