import type { ThemeId } from '../data/music';
import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { isDone, markDone, setCheckpoint, hasItem, setFlag, getFlag } from '../systems/flags';
import { Inventory } from '../systems/inventory';
import { askCode } from '../ui/controls';
import { showViewer } from '../ui/viewer';
import { showCctv } from '../ui/cctv';
import { punish } from '../ui/punishWheel';
import { check } from '../systems/verify';
import { tryDisguise } from '../systems/disguise';
import { Chase } from '../systems/chase';
import { sfx, playMusic, stopMusic } from '../systems/audio';
import { award, bump } from '../systems/book';
import { notePick, noteFart, noteTeaFail } from '../systems/clerkReview';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import { NIGHT_ROOMS, NRoom, NProp, NExit } from '../data/nightRooms';
import { NIGHT_LIGHTS } from '../art/night';
import {
  officeIntro, officeIntroFollow, laserHit, squeakText, squeakWho, squeakGone, squeakHint, NIGHT_LOOKS, NIGHT_DOCS, cabinetOpen, foundE, archiveLights,
  archiveLocked, archiveOk, keyFound, keyGone, seatFart, seatFartAlert, seatFartText, patrolSniff,
  bossLocked, bossCodePrompt, bossWrong, bossOk, bossRoomIntro,
  teaIntro, TEA_QUESTIONS, TEA_LABELS, teaMenuPrompt, teaLockedLabel, teaLocked, teaClueGot, teaNoClue, teaRight, teaWrongQuip, TEA_PUNISH, teaBrew,
  teaBad, teaOk, teaDone, uncleJoke,
  safeLook, safePrompt, safeWrong, safeOpenA, safeOpenB, chaseAlarm, chaseOfficeGo, chaseBigCaught, chaseMiniOffice, chaseMiniSafe,
  syncIntro, syncEarly, syncLate, syncCount, syncGo, syncNice, syncDone, syncHud, sentBack,
} from '../data/story';

export interface NightData { room: string; spawn?: { x: number; y: number } }

const depthAt = (feetY: number) => 10 + (feetY / 1000) * 20;

// 茶水間的四題各對應一個線索來源（找過才解鎖那一題）：便條（水溫）、垃圾桶茶包（茶葉；大廳櫃台便條也算）、冰箱（糖）、杯櫃（杯子）
const CLUE_OF: Record<string, number> = { note: 0, trashB: 1, fridge: 2, cups: 3 };

// 5B 夜間潛入的其餘房間（辦公區、茶水間、監視室、檔案室、主管室），資料在 data/nightRooms.ts。
// 辦公區有三種危險：①紅外線（兩道輪流閃，亮起前 0.5 秒會先閃微光＋輕輕嗶一聲；抓空檔穿過去，碰到就送回入口）
//   ②小記拿手電筒來回巡邏（泡茶給她就引開；坐了監視室的椅墊，她會多繞去中間聞一聞）
//   ③會吱吱叫的地板（踩到她會走過來問「……誰？」，站著不動三秒她才走開）。
// 夜間潛入各房間的配樂，以及在該房間被追時的追逐配樂
const NIGHT_MUSIC: Record<string, ThemeId> = { office: 'nightOffice', pantry: 'nightPantry', cctv: 'nightPantry', archive: 'nightArchive', boss: 'nightBoss' };
const CHASE_MUSIC: Record<string, ThemeId> = { office: 'chaseOffice', pantry: 'chasePantry', cctv: 'chasePantry', archive: 'chaseArchive', boss: 'chaseEscape' };

export class NightRoom extends LobbyBase {
  private nd!: NightData;
  private def!: NRoom;
  private entry = { x: 0, y: 0 };
  private cone!: Phaser.GameObjects.Graphics;
  private laserG!: Phaser.GameObjects.Graphics;
  private clerk?: Phaser.GameObjects.Sprite;
  private patrol = { x: 90, dir: 1 as 1 | -1, pause: 0, alertX: -1, alertUntil: 0, sniff: false };
  private listen = { on: false, arrived: false, still: 0 };
  private stillHint?: Phaser.GameObjects.Text;
  private laserClean = true;
  private beeped: number[] = [-1, -1];
  private inv!: Inventory;
  private squeakCool = 0;
  private eyes: { white: Phaser.GameObjects.Arc; pupil: Phaser.GameObjects.Arc }[] = [];

  constructor() { super('NightRoom'); }
  init(d: NightData) {
    super.init();
    this.nd = { room: (import.meta.env.DEV && new URLSearchParams(location.search).get('room')) || d?.room || 'office', spawn: d?.spawn };
    this.patrol = { x: 90, dir: 1, pause: 0, alertX: -1, alertUntil: 0, sniff: false };
    this.listen = { on: false, arrived: false, still: 0 };
    this.beeped = [-1, -1];
    this.eyes = [];
  }

  create() {
    const def = this.def = NIGHT_ROOMS[this.nd.room];
    this.setupBare((def.id === 'office' && isDone('b.chase') ? 'chaseOffice' : NIGHT_MUSIC[def.id]) ?? 'nightOffice', 'bg-night-' + def.id, { top: 30, side: 12, bottom: 10 });
    setCheckpoint('Fork');

    def.props.forEach(p => this.addProp(p));
    def.exits.forEach(e => this.addExit(e));

    this.add.rectangle(0, 0, W, H, 0x05070d, 0.28).setOrigin(0).setDepth(40);
    const glows = this.setupAtmosphere(def.id);
    const bigChase = def.id === 'office' && isDone('b.chase');   // 保險櫃開了以後，辦公區變成追逐戰
    if (def.hazards && !bigChase) this.setupHazards();
    if (def.id === 'office') this.setupOfficeDetails();
    if (def.id === 'boss') this.setupPortraitEyes();

    this.entry = this.nd.spawn ?? def.spawn;
    this.startPlayer(this.entry.x, this.entry.y - 16, 'up');
    this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)));
    this.add.text(6, 4, def.name, { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#e8eaf0', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 3 } }).setDepth(45).setScrollFactor(0);
    if (def.id === 'office') this.immuneUntil = this.time.now + 1800;   // 剛從別的門走出來，先給一點喘息

    if (bigChase) { this.officeChase(); return; }
    if (def.id === 'office' && !isDone('b.officeIntro')) {
      this.busy = true;
      this.dlg.run(officeIntro).then(() => this.dlg.run(officeIntroFollow)).then(() => { markDone('b.officeIntro'); this.busy = false; });
    } else if (def.id === 'archive' && !isDone('b.archiveLit')) {
      this.lightUp(glows);
    } else if (def.id === 'boss' && !isDone('b.bossIntro')) {
      this.busy = true;
      this.dlg.run(bossRoomIntro).then(() => { markDone('b.bossIntro'); this.busy = false; });
    }
  }

  // ── 擺設與門 ──
  private addProp(p: NProp) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, d = depthAt(p.y + p.h);
    const key = 'np-' + (p.tex ?? p.id);
    if (this.textures.exists(key)) {
      this.add.image(cx, cy, key).setScale(0.5).setDepth(d);
      // 牆上掛的（白板、肖像、窗邊）不用腳下影子
      if (p.id !== 'note' && p.id !== 'portrait' && p.id !== 'mug' && p.id !== 'smilecup') this.add.ellipse(cx, p.y + p.h - 1, p.w * 0.96, Math.min(9, p.h * 0.2), 0x05070d, 0.35).setDepth(6);
    } else {
      this.add.rectangle(cx, cy, p.w, p.h, p.color).setStrokeStyle(1, 0x0b0c11).setDepth(d);
      if (p.label) this.add.text(cx, cy, p.label, { fontFamily: '"Noto Sans TC"', fontSize: '7px', color: '#e8eaf0' }).setOrigin(0.5).setDepth(d + 0.1);
    }
    if (p.solid) {
      const z = this.add.zone(cx, cy, p.w, p.h);
      this.physics.add.existing(z, true);
      this.solids.push(z);
    }
    if (p.use) this.interactables.push({ x: cx, y: p.y + p.h + 10, label: p.label ?? p.id, fn: () => this.useProp(p.id), ay: p.y - 4 });
  }

  private addExit(e: NExit) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    const locked = (e.lock === 'time' && !isDone('b.time')) || (e.lock === 'boss' && !isDone('b.boss'));
    const top = e.y < 20, bottom = e.y > 240, left = e.x < 20;
    const dk = top ? (locked ? 'nd-top-lock' : 'nd-top') : bottom ? 'nd-bottom' : left ? 'nd-side-l' : 'nd-side-r';
    if (this.textures.exists(dk)) {
      // 後牆的門：腳貼在牆底（y=30）往上長；側牆、下牆的門貼在牆上
      if (top) this.add.image(cx, 30, dk).setScale(0.5).setOrigin(0.5, 1).setDepth(8);
      else this.add.image(cx, cy, dk).setScale(0.5).setDepth(8);
    } else this.add.rectangle(cx, cy, e.w, e.h, 0x6b4a2f).setStrokeStyle(1, 0x0b0c11).setDepth(9);
    this.add.text(e.ix, e.iy - 14, e.label, { fontFamily: '"Noto Sans TC"', fontSize: '7px', color: '#ffd36b', backgroundColor: '#0b0c11aa', padding: { x: 2, y: 1 } }).setOrigin(0.5).setDepth(44);
    this.interactables.push({ x: e.ix, y: e.iy, label: e.label, fn: () => this.useExit(e), ay: e.iy - 18 });
  }

  private useExit(e: NExit) {
    return this.guarded(async () => {
      if (e.lock === 'time' && !isDone('b.time')) {
        if (!hasItem('archivekey')) { sfx('wrong'); await this.dlg.run(archiveLocked); return; }
        markDone('b.time'); sfx('click'); award('f12');
        this.inv.use('archivekey');
        await this.keyTurnAnim(1);
        await this.dlg.run(archiveOk);
      }
      if (e.lock === 'boss' && !isDone('b.boss')) {
        await this.dlg.run(bossLocked);
        const code = await new Promise<string>(res => askCode(bossCodePrompt, res));
        if (!code) return;
        if (!(await check('bossdoor', code))) { sfx('wrong'); await this.dlg.run(bossWrong); await punish(); return; }
        markDone('b.boss');
        await this.codeLockAnim(code);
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
      if (id === 'chair') { await this.chair(); return; }
      if (NIGHT_DOCS[id]) {
        const d = NIGHT_DOCS[id];
        await this.dlg.run(cabinetOpen(id));
        await showViewer({ title: d.title, text: d.text(), mono: true });
        if (id === 'c5' && !isDone('b.foundE')) {   // 找到櫃 E：叮，大叔甘拜下風
          markDone('b.foundE');
          sfx('ding');
          await this.dlg.run(foundE);
        }
        return;
      }
      await this.dlg.run(NIGHT_LOOKS[id] ?? [{ text: '〔沒什麼特別的。〕' }]);
      if (id in CLUE_OF) await this.gotClue(CLUE_OF[id]);
    });
  }

  // 泡茶的線索：第一次看到時記下來（解鎖茶具台對應的那一題）
  private async gotClue(i: number) {
    if (isDone('b.clue.' + i)) return;
    markDone('b.clue.' + i);
    sfx('select');
    await this.dlg.run(teaClueGot(i));
  }

  // 監視室的椅子：椅墊下有檔案室鑰匙；坐上去會發出放屁聲（小記聽到了，之後巡邏會多繞去中間）
  private async chair() {
    sfx('fart');
    const tx = this.add.text(this.player.x, this.player.y - 26, seatFartText, { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffd36b' }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: tx, y: tx.y - 12, alpha: 0, duration: 1100, onComplete: () => tx.destroy() });
    if (hasItem('archivekey') || isDone('b.time')) { await this.dlg.run(seatFart); await this.dlg.run(keyGone); return; }
    await this.dlg.run(seatFart);
    if (!getFlag<boolean>('bn.fart')) { noteFart(); await this.dlg.run(seatFartAlert); }
    await this.dlg.run(keyFound);
    notePick('K');
    await this.inv.gain('archivekey');
  }

  // 茶水間：四題都要照小記的口味。每題要先在別處找到線索才解鎖（線索散在大廳櫃台、茶水間冰箱／杯櫃／垃圾桶、監視室便條）。
  // 一題一題確認；答錯跳轉盤（含專屬懲罰），已確認的題不用重來。
  private async tea() {
    if (isDone('b.tea')) { await this.dlg.run(teaDone); return; }
    if (!isDone('b.teaIntro')) { await this.dlg.run(teaIntro); markDone('b.teaIntro'); }
    if (!TEA_LABELS.some((_, i) => isDone('b.clue.' + i))) { await this.dlg.run(teaNoClue); return; }
    for (;;) {
      const opts = TEA_LABELS.map((l, i) => ({ label: isDone('b.tea.q' + i) ? l + '　✓' : isDone('b.clue.' + i) ? l : l + '　' + teaLockedLabel }));
      opts.push({ label: '先不弄了。' });
      const pick = await this.dlg.choose(teaMenuPrompt, opts, '');
      if (pick === TEA_LABELS.length) return;
      if (isDone('b.tea.q' + pick)) { await this.dlg.run(teaRight); continue; }
      if (!isDone('b.clue.' + pick)) { sfx('wrong'); await this.dlg.run(teaLocked[pick]); continue; }
      const q = TEA_QUESTIONS[pick];
      const a = await this.dlg.choose(q.prompt, q.options.map(label => ({ label })), '');
      if (a !== q.correct) {
        sfx('wrong'); noteTeaFail();
        await this.dlg.run(teaWrongQuip[pick]);
        await this.dlg.run(teaBad);
        await punish(TEA_PUNISH);
        return;
      }
      markDone('b.tea.q' + pick);
      sfx('correct');
      if (pick === 0) this.steam(1400);   // 水溫對了：壺裡的水滾了
      await this.dlg.run(teaRight);
      if (TEA_LABELS.every((_, i) => isDone('b.tea.q' + i))) break;
    }
    // 四項都對：蒸氣、泡茶、對講機呼叫
    markDone('b.tea'); award('tea');
    this.steam(2600);
    await this.dlg.run(teaBrew);
    await this.sleep(1200);
    await this.dlg.run(teaOk);
    await this.dlg.run(uncleJoke);   // 喘息點：大叔的冷笑話
  }

  // 水滾的蒸氣：從茶具台的壺嘴冒出來，一路往上飄
  private steam(ms: number) {
    sfx('boil');
    const x = 208, y = 34;
    this.time.addEvent({
      delay: 80, repeat: Math.floor(ms / 80),
      callback: () => {
        const p = this.add.circle(x + (Math.random() - 0.5) * 8, y, 1.5 + Math.random() * 2, 0xe8f2ff, 0.6).setDepth(43);
        this.tweens.add({ targets: p, y: y - 14 - Math.random() * 14, x: p.x + (Math.random() - 0.5) * 12, alpha: 0, scale: 2.4, duration: 900, onComplete: () => p.destroy() });
      },
    });
  }

  // 主管室：保險櫃四位數 → 雙人鑰匙（和大叔同時轉）→ 開 → 音樂全停、大叔沉默 → 警報
  private async safe() {
    await this.dlg.run(safeLook);
    const code = await new Promise<string>(res => askCode(safePrompt, res));
    if (!code) return;
    if (!(await check('safe', code))) { sfx('wrong'); await this.dlg.run(safeWrong); await punish(); return; }
    await this.codeLockAnim(code);
    await this.dlg.run(syncIntro);
    await this.sync();
    await this.keyTurnAnim(2);
    await this.dlg.run(syncDone);
    stopMusic();
    await this.dlg.run(safeOpenA);
    await this.sleep(2000);   // 大叔沉默兩秒
    await this.dlg.run(safeOpenB);
    sfx('encounter');
    playMusic('chaseEscape');
    await this.dlg.run(chaseAlarm);
    markDone('b.chase');   // 之後走回辦公區就是大追逐
  }

  // 密碼鎖解鎖小動畫：四個轉輪滾動，由左到右一個個停在你輸入的數字，最後綠燈亮、喀一聲
  private codeLockAnim(code: string) {
    return new Promise<void>(res => {
      const cx = W / 2, cy = 74, items: Phaser.GameObjects.GameObject[] = [];
      const panel = this.add.rectangle(cx, cy, 118, 40, 0x0b0c11, 0.95).setStrokeStyle(1, 0x8a90a3).setDepth(70).setScrollFactor(0);
      const led = this.add.circle(cx + 48, cy - 13, 2.4, 0xd6334b).setDepth(71).setScrollFactor(0);
      items.push(panel, led);
      const digits = [...code].slice(0, 4).map((_, i) => {
        const bx = cx - 39 + i * 26;
        items.push(this.add.rectangle(bx, cy + 3, 20, 24, 0x1b1f29).setStrokeStyle(1, 0x5a6070).setDepth(71).setScrollFactor(0));
        const t = this.add.text(bx, cy + 3, '0', { fontFamily: '"DotGothic16"', fontSize: '16px', color: '#ffd36b' }).setOrigin(0.5).setDepth(72).setScrollFactor(0);
        items.push(t);
        return t;
      });
      const settled = digits.map(() => false);
      const roll = this.time.addEvent({ delay: 55, loop: true, callback: () => digits.forEach((t, i) => { if (!settled[i]) t.setText(String(Math.floor(Math.random() * 10))); }) });
      digits.forEach((t, i) => this.time.delayedCall(450 + i * 380, () => { settled[i] = true; t.setText(code[i]).setColor('#6fdc8c'); sfx('select'); }));
      this.time.delayedCall(450 + digits.length * 380 + 120, () => {
        roll.remove();
        led.setFillStyle(0x6fdc8c);
        sfx('click');
        this.time.delayedCall(550, () => { items.forEach(o => o.destroy()); res(); });
      });
    });
  }

  // 鑰匙轉動小動畫：n 把鑰匙一起轉九十度，喀
  private keyTurnAnim(n: number) {
    return new Promise<void>(res => {
      const cx = W / 2, cy = 74, items: Phaser.GameObjects.GameObject[] = [];
      items.push(this.add.rectangle(cx, cy, 30 + n * 34, 40, 0x0b0c11, 0.95).setStrokeStyle(1, 0x8a90a3).setDepth(70).setScrollFactor(0));
      const keys = Array.from({ length: n }, (_, i) => {
        const kx = cx + (i - (n - 1) / 2) * 34;
        items.push(this.add.circle(kx, cy, 12, 0x2a2f3c).setStrokeStyle(1, 0x5a6070).setDepth(71).setScrollFactor(0));
        const k = this.add.rectangle(kx, cy, 4, 18, 0xe7bf55).setDepth(72).setScrollFactor(0);
        items.push(k);
        return k;
      });
      this.tweens.add({ targets: keys, angle: 90, duration: 520, ease: 'Cubic.inOut', onComplete: () => { sfx('click'); this.time.delayedCall(450, () => { items.forEach(o => o.destroy()); res(); }); } });
    });
  }

  // 檔案室第一次進來：燈一盞一盞亮起來（開關「啪」一聲接一聲）
  private async lightUp(glows: Phaser.GameObjects.Image[]) {
    this.busy = true;
    glows.forEach(g => g.setVisible(false));
    const dim = this.add.rectangle(0, 0, W, H, 0x05070d, 0.8).setOrigin(0).setDepth(43);
    await this.sleep(600);
    const n = Math.min(glows.length, 3);
    for (let i = 0; i < n; i++) {
      sfx('switch');
      glows[i].setVisible(true);
      this.tweens.add({ targets: dim, alpha: 0.8 * (1 - (i + 1) / (n + 1)), duration: 200 });
      await this.sleep(520);
    }
    glows.forEach(g => g.setVisible(true));
    sfx('switch');
    this.tweens.add({ targets: dim, alpha: 0, duration: 300, onComplete: () => dim.destroy() });
    markDone('b.archiveLit');
    await this.dlg.run(archiveLights);
    this.busy = false;
  }

  // 大叔協作：他喊「現在」才按（空白／A）。太早太晚只退一步（已累積的次數 -1），要累計對上三次
  private async sync() {
    let ok = 0;
    while (ok < 3) {
      const t = this.add.text(W / 2, H / 2 - 30, syncCount, {
        fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b', backgroundColor: '#0b0c11dd', padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
      const prog = this.add.text(W / 2, H / 2 - 4, syncHud(ok), { fontFamily: '"DotGothic16"', fontSize: '11px', color: '#9adfff' }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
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
      t.destroy(); prog.destroy();
      if (result === 'ok') { ok++; sfx('correct'); if (ok < 3) await this.dlg.run(syncNice); }
      else { sfx('wrong'); await this.dlg.run(result === 'early' ? syncEarly : syncLate); ok = Math.max(0, ok - 1); }
    }
  }

  // ── 氣氛：光暈（會閃的日光燈、螢幕）、飄浮的灰塵、暗角 ──
  private setupAtmosphere(room: string) {
    const glows: Phaser.GameObjects.Image[] = [];
    (NIGHT_LIGHTS[room] ?? []).forEach(l => {
      const g = this.add.image(l.x, l.y, 'glow').setScale(l.s).setAlpha(l.a).setTint(l.tint).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
      glows.push(g);
      if (l.flicker) this.tweens.add({ targets: g, alpha: { from: l.a, to: l.a * (1 - l.flicker) }, duration: 80 + Math.random() * 400, yoyo: true, repeat: -1, repeatDelay: 300 + Math.random() * 1800 });
      else this.tweens.add({ targets: g, alpha: l.a * 0.85, duration: 1800 + Math.random() * 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    for (let i = 0; i < 16; i++) {
      const m = this.add.rectangle(Math.random() * W, 30 + Math.random() * (H - 40), 1, 1, 0xdfe8ff, 0.4).setDepth(42);
      const drift = () => this.tweens.add({
        targets: m, x: m.x + (Math.random() - 0.5) * 40, y: m.y - 6 - Math.random() * 14, alpha: { from: 0.1, to: 0.45 }, duration: 3000 + Math.random() * 3000, yoyo: true,
        onComplete: () => { m.setPosition(Math.random() * W, 30 + Math.random() * (H - 40)); drift(); },
      });
      drift();
    }
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.9, 0.3);
    return glows;
  }

  // 辦公區的夜間細節：三台螢幕的保護程式反光（顏色慢慢輪替，投在桌面與地上），飲水機的藍光在 NIGHT_LIGHTS
  private setupOfficeDetails() {
    const tints = [0x5fd0ff, 0xb48cff, 0x6fdc8c, 0xffd36b];
    this.def.props.filter(p => p.id.startsWith('desk')).forEach((p, i) => {
      const g = this.add.image(p.x + p.w / 2, p.y + p.h + 6, 'glow').setScale(2.6).setAlpha(0.14).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
      let k = i;
      this.time.addEvent({ delay: 1100 + i * 230, loop: true, callback: () => { k = (k + 1) % tints.length; g.setTint(tints[k]); } });
      this.tweens.add({ targets: g, x: g.x + 8, alpha: 0.07, duration: 1700 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
  }

  // 主管室：「模範輔導員」畫像的眼睛跟著玩家轉
  private setupPortraitEyes() {
    const portrait = this.def.props.find(p => p.id === 'portrait');
    if (!portrait) return;
    const cx = portrait.x + portrait.w / 2, cy = portrait.y + portrait.h / 2 - 2;
    // 眼睛的圖層要貼在畫像上（畫像的圖層＋一點點），不能寫死 12：主角（圖層隨腳底 y 變）走到畫像前面時，主角要蓋在眼睛上面
    const ed = depthAt(portrait.y + portrait.h) + 0.01;
    this.eyes = [-3, 3].map(dx => ({
      white: this.add.circle(cx + dx, cy, 2.1, 0xf3f0e6).setDepth(ed).setStrokeStyle(0.5, 0x0b0c11),
      pupil: this.add.circle(cx + dx, cy, 0.95, 0x0b0c11).setDepth(ed + 0.001),
    }));
  }

  private trackEyes() {
    this.eyes.forEach(e => {
      const dx = this.player.x - e.white.x, dy = this.player.y - e.white.y, d = Math.hypot(dx, dy) || 1;
      e.pupil.setPosition(e.white.x + (dx / d) * 1.1, e.white.y + (dy / d) * 0.9);
    });
  }

  // ── 辦公區的危險 ──
  private setupHazards() {
    this.laserG = this.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    this.cone = this.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    this.def.hazards!.squeaks.forEach(s => {
      if (this.textures.exists('np-squeak')) this.add.image(s.x + s.w / 2, s.y + s.h / 2, 'np-squeak').setScale(0.5).setDepth(5);
      else this.add.rectangle(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, 0x2e3648).setStrokeStyle(1, 0x4a5468).setDepth(5);
    });
    if (isDone('b.tea')) return;
    const y = this.def.hazards!.patrolY;
    this.clerk = this.add.sprite(this.patrol.x, y - 20, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, this.clerk);
    ysort(this.clerk);
  }

  private hazards() {
    const hz = this.def.hazards!, now = this.time.now, t = now / 1000, dt = this.game.loop.delta / 1000;
    const live = !this.busy && now > this.immuneUntil;
    const feet = { x: this.player.x, y: this.player.y - 2 };
    this.laserG.clear();
    hz.lasers.forEach((l, i) => {
      const phase = t / 1.4, on = Math.floor(phase) % 2 === i % 2;
      if (!on) {
        // 輪到它之前 0.5 秒先閃微光（並輕輕嗶一聲），給玩家抓空檔的線索
        const nextIn = (Math.floor(phase) + 1 - phase) * 1.4;
        if (nextIn < 0.5) {
          if (this.beeped[i] !== Math.floor(phase)) { this.beeped[i] = Math.floor(phase); if (!this.busy) sfx('beep'); }
          if (Math.floor(now / 90) % 2 === 0) this.laserG.fillStyle(0xff3355, 0.25).fillRect(l.x1, l.y - 1, l.x2 - l.x1, 2);
        }
        return;
      }
      this.laserG.fillStyle(0xff3355, 0.9).fillRect(l.x1, l.y - 1, l.x2 - l.x1, 3);
      this.laserG.fillStyle(0xff3355, 0.25).fillRect(l.x1, l.y - 4, l.x2 - l.x1, 9);
      if (live && Math.abs(feet.y - l.y) < 5 && feet.x > l.x1 && feet.x < l.x2) this.caught('laser');
    });
    if (live && this.laserClean && feet.y < 160) { this.laserClean = false; award('laser'); }

    // 地板：踩到吱吱叫，小記會走過來問「……誰？」，你站著不動三秒她才走開
    const vel = this.player.body!.velocity;
    if (live && now > this.squeakCool && !this.listen.on && Math.hypot(vel.x, vel.y) > 5 && !isDone('b.tea')) {   // 要是「踩上去」才會響；站在上面不動不會再響
      const s = hz.squeaks.find(q => feet.x > q.x && feet.x < q.x + q.w && feet.y > q.y && feet.y < q.y + q.h);
      if (s) {
        this.squeakCool = now + 1800;
        this.patrol.alertX = s.x + s.w / 2; this.patrol.alertUntil = now + 14000;
        this.listen = { on: true, arrived: false, still: 0 };
        sfx('hit');
        this.bubble(feet.x, feet.y - 24, squeakText);
      }
    }

    // 巡邏的小記
    this.cone.clear();
    if (!this.clerk || isDone('b.tea')) { this.clerk?.destroy(); this.clerk = undefined; this.stillHint?.setVisible(false); return; }
    const p = this.patrol;
    const sniffStop = !!getFlag<boolean>('bn.fart');   // 坐過監視室椅墊：她多一個巡邏點（走廊中間，停下來聞一聞）
    if (this.listen.on) {
      const d = p.alertX - p.x, L = this.listen;
      if (!L.arrived && Math.abs(d) > 4) { p.dir = d > 0 ? 1 : -1; p.x += p.dir * 80 * dt; }
      else {
        if (!L.arrived) { L.arrived = true; this.bubble(p.x, hz.patrolY - 34, squeakWho, '#ff9aa6'); }
        const v = this.player.body!.velocity;
        L.still = (Math.hypot(v.x, v.y) < 5 && !this.busy) ? L.still + dt : 0;
        if (L.still >= 3 || now > p.alertUntil) {
          this.listen.on = false; p.alertUntil = 0; p.pause = 1.2;
          this.bubble(p.x, hz.patrolY - 34, squeakGone);
        }
      }
      if (!this.stillHint) this.stillHint = this.add.text(W / 2, 40, '', { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffd36b', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 2 } }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
      this.stillHint.setVisible(this.listen.on && this.listen.arrived).setText(`${squeakHint}　${Math.min(3, Math.floor(this.listen.still))}/3`);
    } else {
      this.stillHint?.setVisible(false);
      if (p.pause > 0) p.pause -= dt;
      else {
        p.x += p.dir * 42 * dt;
        if (p.x > 420) { p.x = 420; p.dir = -1; p.pause = 1; }
        if (p.x < 60) { p.x = 60; p.dir = 1; p.pause = 1; }
        if (sniffStop && !p.sniff && Math.abs(p.x - 240) < 1.5) { p.sniff = true; p.pause = 2.6; this.bubble(p.x, hz.patrolY - 34, patrolSniff, '#ff9aa6'); }
      }
      if (Math.abs(p.x - 240) > 14) p.sniff = false;
    }
    this.clerk.x = p.x;
    const oy = hz.patrolY - 8, ang = p.dir === 1 ? 0.35 : Math.PI - 0.35, len = 120, half = 0.42;
    ([[half * 1.4, 0.1], [half, 0.2]] as const).forEach(([h, al]) => {
      this.cone.fillStyle(0xfff3b0, al).fillTriangle(p.x, oy,
        p.x + Math.cos(ang - h) * len, oy + Math.sin(ang - h) * len,
        p.x + Math.cos(ang + h) * len, oy + Math.sin(ang + h) * len);
    });
    const dx = feet.x - p.x, dy = feet.y - oy;
    // 她是循著吱吱聲過來的：你站著不動（不出聲），她看不到你；一動就被光照到
    const pv = this.player.body!.velocity;
    const quiet = this.listen.on && Math.hypot(pv.x, pv.y) < 5;
    if (live && !quiet && Math.hypot(dx, dy) < len && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang)) < half) this.caught('cone');
  }

  private async caught(src: 'cone' | 'laser') {
    this.busy = true;
    this.listen.on = false;
    this.stillHint?.setVisible(false);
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
    this.laserClean = true;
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
      speed: 50, maxSpeed: 64, music: CHASE_MUSIC[this.def.id] ?? 'chaseOffice', after: NIGHT_MUSIC[this.def.id] ?? 'nightOffice',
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

  // 大追逐：保險櫃開了以後。走廊兩端傳來腳步聲 → 衝進一扇扇不同空間的門（ChaseMaze）
  private async officeChase() {
    this.busy = true;
    await this.dlg.run(chaseOfficeGo);
    sfx('encounter');
    setFlag('mazeCaught', 0);   // 新的一輪：被抓次數歸零（越獄高手／被抓三次的成就以此計算）
    this.fadeTo('ChaseMaze', { room: 'hall' });
  }

  update() {
    this.tickLobby();
    if (this.eyes.length) this.trackEyes();
    if (this.def.hazards && !this.leaving && !this.chase && !isDone('b.chase')) this.hazards();
  }
}
