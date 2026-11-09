import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { isDone, markDone, setCheckpoint } from '../systems/flags';
import { askCode } from '../ui/controls';
import { showViewer } from '../ui/viewer';
import { showCctv } from '../ui/cctv';
import { punish } from '../ui/punishWheel';
import { check } from '../systems/verify';
import { tryDisguise } from '../systems/disguise';
import { Chase } from '../systems/chase';
import { sfx } from '../systems/audio';
import { award, bump } from '../systems/book';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { NIGHT_ROOMS, NRoom, NProp, NExit } from '../data/nightRooms';
import {
  READER_KEY, readerDefault, LS_TIME_KEY, LS_LASER_KEY,
  officeIntro, laserHit, squeakText, NIGHT_LOOKS, NIGHT_DOCS, archiveLocked, archiveOk,
  bossLocked, bossCodePrompt, bossWrong, bossOk, teaIntro, TEA_QUESTIONS, teaBad, teaOk, teaDone,
  safeLook, safePrompt, safeWrong, safeOpen, chaseAlarm, chaseOfficeGo, chaseBigCaught, chaseMiniOffice, chaseMiniSafe, syncIntro, syncEarly, syncLate, syncCount, syncGo, syncNice, syncDone, sentBack,
} from '../data/story';

export interface NightData { room: string; spawn?: { x: number; y: number } }

const depthAt = (feetY: number) => 10 + (feetY / 1000) * 20;
const ls = (key: string, def: string) => { try { return localStorage.getItem(key) ?? def; } catch { return def; } };
const seed = (key: string, v: string) => { try { if (localStorage.getItem(key) === null) localStorage.setItem(key, v); } catch { /* 存不了就算了 */ } };

// 5B 夜間潛入的其餘房間（辦公區、茶水間、監視室、檔案室、主管室），資料在 data/nightRooms.ts。
// 辦公區有三種危險：①紅外線（兩道輪流閃，F12 把「紅外線連動」改成停用就關掉）
//   ②小記拿手電筒來回巡邏（泡茶給她就引開）③會吱吱叫的地板（踩到她會走過來看）。
export class NightRoom extends LobbyBase {
  private nd!: NightData;
  private def!: NRoom;
  private entry = { x: 0, y: 0 };
  private cone!: Phaser.GameObjects.Graphics;
  private laserG!: Phaser.GameObjects.Graphics;
  private clerk?: Phaser.GameObjects.Sprite;
  private patrol = { x: 90, dir: 1 as 1 | -1, pause: 0, alertX: -1, alertUntil: 0 };
  private lasersOff = false;
  private nextPoll = 0;
  private squeakCool = 0;

  constructor() { super('NightRoom'); }
  init(d: NightData) { super.init(); this.nd = { room: d?.room ?? 'office', spawn: d?.spawn }; }

  create() {
    const def = this.def = NIGHT_ROOMS[this.nd.room];
    this.setupBare();
    setCheckpoint('Fork');
    seed(READER_KEY, readerDefault); seed(LS_TIME_KEY, '夜間'); seed(LS_LASER_KEY, '啟用');

    def.props.forEach(p => this.addProp(p));
    def.exits.forEach(e => this.addExit(e));

    this.add.rectangle(0, 0, W, H, 0x05070d, 0.5).setOrigin(0).setDepth(40);
    const bigChase = def.id === 'office' && isDone('b.chase');   // 保險櫃開了以後，辦公區變成追逐戰
    if (def.hazards && !bigChase) this.setupHazards();

    this.entry = this.nd.spawn ?? def.spawn;
    this.startPlayer(this.entry.x, this.entry.y - 16, 'up');
    this.add.text(6, 4, def.name, { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#e8eaf0', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 3 } }).setDepth(45).setScrollFactor(0);

    if (bigChase) { this.officeChase(); return; }
    if (def.id === 'office' && !isDone('b.officeIntro')) {
      this.busy = true;
      this.dlg.run(officeIntro).then(() => { markDone('b.officeIntro'); this.busy = false; });
    }
  }

  // ── 擺設與門 ──
  private addProp(p: NProp) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, d = depthAt(p.y + p.h);
    this.add.rectangle(cx, cy, p.w, p.h, p.color).setStrokeStyle(1, 0x0b0c11).setDepth(d);
    if (p.label) this.add.text(cx, cy, p.label, { fontFamily: '"Noto Sans TC"', fontSize: '7px', color: '#e8eaf0' }).setOrigin(0.5).setDepth(d + 0.1);
    if (p.solid) {
      const z = this.add.zone(cx, cy, p.w, p.h);
      this.physics.add.existing(z, true);
      this.solids.push(z);
    }
    if (p.use) this.interactables.push({ x: cx, y: p.y + p.h + 10, label: p.label ?? p.id, fn: () => this.useProp(p.id), ay: p.y - 4 });
  }

  private addExit(e: NExit) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    this.add.rectangle(cx, cy, e.w, e.h, 0x6b4a2f).setStrokeStyle(1, 0x0b0c11).setDepth(9);
    this.add.text(e.ix, e.iy - 14, e.label, { fontFamily: '"Noto Sans TC"', fontSize: '7px', color: '#ffd36b', backgroundColor: '#0b0c11aa', padding: { x: 2, y: 1 } }).setOrigin(0.5).setDepth(44);
    this.interactables.push({ x: e.ix, y: e.iy, label: e.label, fn: () => this.useExit(e), ay: e.iy - 18 });
  }

  private useExit(e: NExit) {
    return this.guarded(async () => {
      if (e.lock === 'time' && !isDone('b.time')) {
        const v = ls(LS_TIME_KEY, '夜間').trim().replace(/^["'`]+|["'`]+$/g, '');
        if (!/日間|白天|全天|day/i.test(v)) { sfx('wrong'); await this.dlg.run(archiveLocked(v)); return; }
        markDone('b.time'); sfx('correct'); award('f12');
        await this.dlg.run(archiveOk);
      }
      if (e.lock === 'boss' && !isDone('b.boss')) {
        await this.dlg.run(bossLocked);
        const code = await new Promise<string>(res => askCode(bossCodePrompt, res));
        if (!code) return;
        if (!(await check('bossdoor', code))) { sfx('wrong'); await this.dlg.run(bossWrong); await punish(); return; }
        markDone('b.boss'); sfx('correct');
        await this.dlg.run(bossOk);
      }
      sfx('door');
      if (e.to === 'lobby') this.fadeTo('HallB', { back: true });
      else this.fadeTo('NightRoom', { room: e.to, spawn: e.spawn });
      await this.sleep(2000);   // 淡出換場景期間維持鎖定
    });
  }

  // ── 互動 ──
  private useProp(id: string) {
    return this.guarded(async () => {
      if (id === 'console') { await this.dlg.run([{ text: '〔監視器控制台。四個畫面輪流播放。〕' }]); await showCctv(); return; }
      if (id === 'tea') { await this.tea(); return; }
      if (id === 'safe') { await this.safe(); return; }
      if (NIGHT_DOCS[id]) {
        const d = NIGHT_DOCS[id];
        await this.dlg.run([{ text: '〔你拉開抽屜，翻出一份文件。〕' }]);
        await showViewer({ title: d.title, text: d.text(), mono: true });
        return;
      }
      await this.dlg.run(NIGHT_LOOKS[id] ?? [{ text: '〔沒什麼特別的。〕' }]);
    });
  }

  // 茶水間：四題都要照小記的口味（線索散在大廳櫃台、茶水間冰箱／杯櫃／垃圾桶、監視室便條）
  private async tea() {
    if (isDone('b.tea')) { await this.dlg.run(teaDone); return; }
    await this.dlg.run(teaIntro);
    const ans: number[] = [];
    for (const q of TEA_QUESTIONS) ans.push(await this.dlg.choose(q.prompt, q.options.map(label => ({ label })), ''));
    if (ans.every((a, i) => a === TEA_QUESTIONS[i].correct)) {
      markDone('b.tea'); sfx('correct'); award('tea');
      await this.dlg.run(teaOk);
    } else {
      sfx('wrong');
      await this.dlg.run(teaBad);
      await punish();
    }
  }

  // 主管室：保險櫃四位數 → 雙人鑰匙（和大叔同時轉）→ 開 → 回大廳燈亮
  private async safe() {
    await this.dlg.run(safeLook);
    const code = await new Promise<string>(res => askCode(safePrompt, res));
    if (!code) return;
    if (!(await check('safe', code))) { sfx('wrong'); await this.dlg.run(safeWrong); await punish(); return; }
    sfx('correct');
    await this.dlg.run(syncIntro);
    await this.sync();
    await this.dlg.run(syncDone);
    await this.dlg.run(safeOpen);
    sfx('encounter');
    await this.dlg.run(chaseAlarm);
    markDone('b.chase');   // 之後走回辦公區就是大追逐
  }

  // 大叔協作：他喊「現在」才按（空白／A）。太早太晚都重來，要連續對上三次
  private async sync() {
    let ok = 0;
    while (ok < 3) {
      const t = this.add.text(W / 2, H / 2 - 30, syncCount, {
        fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b', backgroundColor: '#0b0c11dd', padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
      let state: 'wait' | 'go' | 'done' = 'wait', result = '', goAt = 0;
      await new Promise<void>(res => {
        const finish = (r: string) => { if (state === 'done') return; state = 'done'; result = r; res(); };
        this.mashHook = () => finish(state === 'wait' ? 'early' : this.time.now - goAt <= 650 ? 'ok' : 'late');
        this.time.delayedCall(1200 + Math.random() * 1400, () => {
          if (state !== 'wait') return;
          state = 'go'; goAt = this.time.now;
          t.setText(syncGo).setColor('#6fdc8c'); sfx('confirm');
          this.time.delayedCall(650, () => finish('late'));
        });
      });
      this.mashHook = null;
      t.destroy();
      if (result === 'ok') { ok++; sfx('correct'); if (ok < 3) await this.dlg.run(syncNice); }
      else { sfx('wrong'); await this.dlg.run(result === 'early' ? syncEarly : syncLate); ok = 0; }
    }
  }

  // ── 辦公區的危險 ──
  private setupHazards() {
    this.laserG = this.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    this.cone = this.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    this.def.hazards!.squeaks.forEach(s => this.add.rectangle(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, 0x2e3648).setStrokeStyle(1, 0x4a5468).setDepth(5));
    if (isDone('b.tea')) return;
    const y = this.def.hazards!.patrolY;
    this.clerk = this.add.sprite(this.patrol.x, y - 20, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, this.clerk);
    ysort(this.clerk);
  }

  private hazards() {
    const hz = this.def.hazards!, now = this.time.now, t = now / 1000, dt = this.game.loop.delta / 1000;
    // 紅外線：每 0.4 秒讀一次 Local Storage（F12 改成「停用」就關）
    if (now > this.nextPoll) {
      this.nextPoll = now + 400;
      const off = /停|關|off|false|disable/i.test(ls(LS_LASER_KEY, '啟用'));
      if (off && !this.lasersOff) award('laser');
      this.lasersOff = off;
    }
    const live = !this.busy && now > this.immuneUntil;
    const feet = { x: this.player.x, y: this.player.y - 2 };
    this.laserG.clear();
    if (!this.lasersOff) hz.lasers.forEach((l, i) => {
      if (Math.floor(t / 1.4) % 2 !== i % 2) return;
      this.laserG.fillStyle(0xff3355, 0.9).fillRect(l.x1, l.y - 1, l.x2 - l.x1, 3);
      this.laserG.fillStyle(0xff3355, 0.25).fillRect(l.x1, l.y - 4, l.x2 - l.x1, 9);
      if (live && Math.abs(feet.y - l.y) < 5 && feet.x > l.x1 && feet.x < l.x2) this.caught('laser');
    });

    // 地板：踩到吱吱叫，小記會走過來看
    if (live && now > this.squeakCool && !isDone('b.tea')) {
      const s = hz.squeaks.find(q => feet.x > q.x && feet.x < q.x + q.w && feet.y > q.y && feet.y < q.y + q.h);
      if (s) {
        this.squeakCool = now + 1800;
        this.patrol.alertX = s.x + s.w / 2; this.patrol.alertUntil = now + 3000;
        sfx('hit');
        const tx = this.add.text(feet.x, feet.y - 24, squeakText, { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffd36b' }).setOrigin(0.5).setDepth(60);
        this.tweens.add({ targets: tx, y: tx.y - 12, alpha: 0, duration: 900, onComplete: () => tx.destroy() });
      }
    }

    // 巡邏的小記
    this.cone.clear();
    if (!this.clerk || isDone('b.tea')) { this.clerk?.destroy(); this.clerk = undefined; return; }
    const p = this.patrol;
    if (now < p.alertUntil) {
      const d = p.alertX - p.x;
      if (Math.abs(d) > 4) { p.dir = d > 0 ? 1 : -1; p.x += p.dir * 80 * dt; }
    } else if (p.pause > 0) p.pause -= dt;
    else {
      p.x += p.dir * 42 * dt;
      if (p.x > 420) { p.x = 420; p.dir = -1; p.pause = 1; }
      if (p.x < 60) { p.x = 60; p.dir = 1; p.pause = 1; }
    }
    this.clerk.x = p.x;
    const oy = hz.patrolY - 8, ang = p.dir === 1 ? 0.35 : Math.PI - 0.35, len = 120, half = 0.42;
    ([[half * 1.4, 0.1], [half, 0.2]] as const).forEach(([h, al]) => {
      this.cone.fillStyle(0xfff3b0, al).fillTriangle(p.x, oy,
        p.x + Math.cos(ang - h) * len, oy + Math.sin(ang - h) * len,
        p.x + Math.cos(ang + h) * len, oy + Math.sin(ang + h) * len);
    });
    const dx = feet.x - p.x, dy = feet.y - oy;
    if (live && Math.hypot(dx, dy) < len && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang)) < half) this.caught('cone');
  }

  private async caught(src: 'cone' | 'laser') {
    this.busy = true;
    this.player.setVelocity(0, 0);
    bump('caught');
    sfx('wrong');
    this.cameras.main.flash(160, 255, 250, 200);
    if (src === 'cone') {
      await this.dlg.run([{ who: '小記', text: '……誰？' }]);
      if (await tryDisguise(this.dlg, 'office')) { this.immuneUntil = this.time.now + 4000; this.busy = false; return; }
      await this.miniChase();
      return;
    } else await this.dlg.run(laserHit);
    await this.dlg.run(sentBack('辦公區入口'));
    this.player.setPosition(this.entry.x, this.entry.y);
    this.immuneUntil = this.time.now + 1500;
    this.busy = false;
  }

  // ── 追逐戰 ──
  // 小追逐：偽裝失敗。兩位小記追你，躲進任何一扇（已解鎖的）門就脫身；被追上才送回入口
  private async miniChase() {
    const hz = this.def.hazards!;
    this.laserG.clear(); this.cone.clear(); this.clerk?.setVisible(false);
    await this.dlg.run(chaseMiniOffice);
    const exits = this.def.exits.filter(e => !(e.lock === 'time' && !isDone('b.time')) && !(e.lock === 'boss' && !isDone('b.boss')));
    let via: NExit | undefined;
    const chase = new Chase(this, {
      spawns: [{ x: this.patrol.x, y: hz.patrolY + 14 }, { x: this.patrol.x < 240 ? 430 : 50, y: 150 }],
      speed: 50, maxSpeed: 64,
      escape: () => { via = exits.find(e => Math.hypot(this.player.x - e.ix, this.player.y - e.iy) < 15); return !!via; },
      onEscape: () => { chase.destroy(); this.busy = true; this.dlg.run(chaseMiniSafe).then(() => { sfx('door'); via!.to === 'lobby' ? this.fadeTo('HallB', { back: true }) : this.fadeTo('NightRoom', { room: via!.to, spawn: via!.spawn }); }); },
      onCaught: async () => {
        chase.destroy();
        this.busy = true;
        await this.dlg.run(sentBack('辦公區入口'));
        this.player.setPosition(this.entry.x, this.entry.y);
        this.patrol.x = 90; this.patrol.pause = 1; this.clerk?.setVisible(true);
        this.immuneUntil = this.time.now + 2500;
        this.busy = false;
      },
    });
    this.busy = false;
  }

  // 大追逐：保險櫃開了以後。全體小記從走廊兩端和檔案室衝出來，要一路跑到大廳的門
  private async officeChase() {
    this.busy = true;
    await this.dlg.run(chaseOfficeGo);
    const out = this.def.exits.find(e => e.id === 'lobby')!;
    const start = { x: this.entry.x, y: this.entry.y };
    const chase = new Chase(this, {
      spawns: [{ x: 40, y: 118 }, { x: 440, y: 150 }, { x: 80, y: 52 }],
      speed: 52, maxSpeed: 70,
      escape: () => Math.hypot(this.player.x - out.ix, this.player.y - out.iy) < 16,
      onEscape: () => { chase.destroy(); sfx('door'); this.fadeTo('HallB', { chase: true }); },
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
    if (this.def.hazards && !this.leaving && !this.chase && !isDone('b.chase')) this.hazards();
  }
}
