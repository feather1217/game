import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { breathe, ysort } from '../systems/room';
import { Inventory } from '../systems/inventory';
import { isDone, markDone, setCheckpoint, getFlag, hasItem, addItem, listItems } from '../systems/flags';
import { ITEMS, ItemId } from '../data/items';
import { CLUES } from '../data/art';
import { showViewer } from '../ui/viewer';
import { punish } from '../ui/punishWheel';
import { sfx } from '../systems/audio';
import { award, bookEvent, bump } from '../systems/book';
import { CLERK_SHEET, idleFrame } from '../data/sprites';
import {
  benchMenu, plantMenu, doorMenu, hallAIntro, stampSheetLabel, stampNames,
  windowPrompt, windowOptions, showPrompt, showNothing, showCancel, showWrong,
  hukouAsk, hukouLoop, hukouStamp, hukouDone, financeAsk, financeStamp, financeDone,
  bossAsk, bossStamp, bossDone, numberAsk, numberWait, numberNoDraw, numberStamp, numberDone,
  hallTicketNew, hallTicketAgain, hallVendingPrompt, hallVendingOptions, hallVendingNoCoin, hallVendingOk,
  hallVendingShake, hallVendingEmpty, hallPhotoNew, hallPhotoAgain, hallPhotoTitle,
  bonusSign, bonusIntro, bonusPrompt, bonusOptions, bonusDecline, bonusMash, bonusDone, bonusAgain,
  endALines, endAWaitPrompt, endAWaitOptions, endAClose,
} from '../data/story';

type Win = 'hukou' | 'finance' | 'boss' | 'number';
const WIN_X: Record<Win, number> = { hukou: 70, finance: 175, boss: 305, number: 410 };
const WIN_NAME: Record<Win, string> = { hukou: '戶籍窗口', finance: '財務窗口', boss: '主管窗口', number: '叫號窗口' };

const stamped = (i: number) => isDone('a.s' + i);   // 0 戶籍、1 主管、2 號碼
const depthAt = (feetY: number) => 10 + (feetY / 1000) * 20;

// 5A 正規結訓線・公文地獄：蓋章單、自由順序，窗口互相依賴。
//  ① 戶籍↔財務無限迴圈：大頭貼機印「本局檔案照」當身分證明 → 財務發無欠款證明 → 戶籍蓋章
//  ② 主管午休：沙發零錢（第一科）買販賣機咖啡 → 叫醒主管蓋章
//  ③ 叫號：抽號機吐 999、看板叫 001 → 出示序幕那張 A001
// 另有一個可選的臨時窗口（懲處折抵，連按伏地挺身）只拿嘉獎。
export class HallA extends LobbyBase {
  inv!: Inventory;
  sheet!: Phaser.GameObjects.Text;
  callNo!: Phaser.GameObjects.Text;
  constructor() { super('HallA'); }

  create() {
    this.initLobby();
    setCheckpoint('Fork');
    // 序幕的號碼牌、第一科的零錢一路帶著（舊存檔補發；零錢換成咖啡後就不再補）
    if (isDone('pro.stamp')) addItem('ticket');
    if (isDone('ch1.remote') && !isDone('a.coffee')) addItem('coins');

    this.callNo = this.add.text(W / 2, 30.5, isDone('a.drew') ? '001' : '----', {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#ff4d5e',
    }).setOrigin(0.5).setDepth(9);

    (Object.keys(WIN_X) as Win[]).forEach(k => this.makeWindow(k));
    this.makeBonusDesk();

    this.put(58, 112, 'ticketmachine', 0.5, '抽號機', () => this.ticketMachine());
    this.put(24, 138, 'vending', 0.55, '販賣機', () => this.vending());
    this.put(458, 138, 'photobooth', 0.55, '大頭貼機', () => this.photo());
    this.put(24, 242, 'plant', 0.4, '盆栽', () => this.menu(plantMenu));
    this.put(456, 242, 'plant', 0.4, '盆栽', () => this.menu(plantMenu));
    [150, 330].forEach(x => [190, 220].forEach(y => this.put(x, y, 'bench', 0.7, '等候椅', () => this.menu(benchMenu))));
    this.put(W / 2, 264, 'door', 0, '出口', () => this.menu(doorMenu));

    this.add.rectangle(0, 0, W, H, 0x3a5a8c, 0.06).setOrigin(0).setDepth(40);
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.8, 0.3);

    this.startPlayer(W / 2, 236, 'up');
    this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)));
    this.sheet = this.add.text(6, 4, '', {
      fontFamily: '"DotGothic16"', fontSize: '9px', color: '#e8eaf0', backgroundColor: '#0b0c11cc', padding: { x: 5, y: 3 },
    }).setDepth(45).setScrollFactor(0);
    this.paintSheet();

    if (!isDone('a.intro')) {
      this.busy = true;
      this.dlg.run(hallAIntro).then(() => { markDone('a.intro'); this.busy = false; });
    }
  }

  private paintSheet() {
    this.sheet.setText(stampSheetLabel + '　' + stampNames.map((n, i) => n + (stamped(i) ? '■' : '□')).join(' '));
  }

  // 窗口：櫃台（程式畫）＋後面坐著小記＋上方立牌
  private makeWindow(k: Win) {
    const x = WIN_X[k];
    const clerk = this.add.sprite(x, 56, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, clerk);
    ysort(clerk);
    const g = this.add.graphics().setDepth(12);
    g.fillStyle(0x1b1f29).fillRect(x - 45, 54, 90, 24);
    g.fillStyle(0x26324d).fillRect(x - 44, 55, 88, 22);
    g.fillStyle(0x4a5468).fillRect(x - 44, 55, 88, 4);
    g.fillStyle(0xe7bf55).fillRect(x - 44, 59, 88, 1);
    g.fillStyle(0x34446a).fillRect(x - 40, 63, 80, 10);
    // 名牌放在櫃台正面（上方是底圖的招牌和窗戶，不要蓋住）
    this.add.text(x, 68, WIN_NAME[k], { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#e7bf55' }).setOrigin(0.5).setDepth(13);
    const zone = this.add.zone(x, 67, 90, 20);
    this.physics.add.existing(zone, true);
    this.solids.push(zone);
    this.interactables.push({ x, y: 82, label: WIN_NAME[k], fn: () => this.window(k), ay: 40 });
    if (k === 'boss') {
      this.add.text(x + 30, 50, '主管\n午休中', { fontFamily: '"Noto Sans TC"', fontSize: '7px', color: '#1b1f29', backgroundColor: '#ffd84d', padding: { x: 2, y: 1 }, align: 'center' })
        .setOrigin(0.5).setDepth(13).setVisible(!stamped(1));
    }
  }

  // 臨時加開的窗口：摺疊桌＋小記
  private makeBonusDesk() {
    const x = W / 2, y = 138;
    const clerk = this.add.sprite(x, y - 6, CLERK_SHEET.key, idleFrame(CLERK_SHEET, 'down')).setScale(CLERK_SHEET.scale ?? 1);
    breathe(this, clerk);
    ysort(clerk);
    const g = this.add.graphics().setDepth(depthAt(y + 22));
    g.fillStyle(0x1b1f29).fillRect(x - 25, y + 6, 50, 14);
    g.fillStyle(0x8a6440).fillRect(x - 24, y + 7, 48, 5);
    g.fillStyle(0x6b4a2f).fillRect(x - 24, y + 12, 48, 7);
    this.add.text(x, y - 36, bonusSign, {
      fontFamily: '"Noto Sans TC"', fontSize: '8px', color: '#1b1f29', backgroundColor: '#fbfaf5', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(13).setAngle(-3);
    const zone = this.add.zone(x, y + 13, 50, 14);
    this.physics.add.existing(zone, true);
    this.solids.push(zone);
    this.interactables.push({ x, y: y + 28, label: '臨時窗口', fn: () => this.bonus(), ay: y - 34 });
  }

  // ── 窗口 ──
  private window(k: Win) {
    return this.guarded(async () => {
      const who = '小記（' + WIN_NAME[k] + '）';
      const i = await this.dlg.choose(windowPrompt, windowOptions.map(label => ({ label })), who);
      if (i === 0) await this.ask(k);
      else if (i === 1) await this.show(k);
    });
  }

  private async ask(k: Win) {
    switch (k) {
      case 'hukou':
        if (stamped(0)) { await this.dlg.run(hukouDone); return; }
        await this.dlg.run(hukouAsk);
        if (isDone('a.finSeen')) await this.dlg.run(hukouLoop);
        return;
      case 'finance':
        if (isDone('a.cert')) { await this.dlg.run(financeDone); return; }
        markDone('a.finSeen');
        await this.dlg.run(financeAsk);
        return;
      case 'boss':
        await this.dlg.run(stamped(1) ? bossDone : bossAsk);
        return;
      case 'number':
        await this.dlg.run(stamped(2) ? numberDone : isDone('a.drew') ? numberWait : numberAsk);
    }
  }

  // 出示物品：列出道具欄，選一個交給窗口
  private async show(k: Win) {
    const items = [...listItems()] as ItemId[];
    if (!items.length) { await this.dlg.run([{ text: showNothing }]); return; }
    const opts = [...items.map(id => ({ label: ITEMS[id].name })), { label: showCancel }];
    const i = await this.dlg.choose(showPrompt, opts, '');
    if (i >= items.length) return;
    const id = items[i];

    if (k === 'hukou' && id === 'cert') {
      if (stamped(0)) { await this.dlg.run(hukouDone); return; }
      this.inv.use('cert');
      await this.dlg.run(hukouStamp);
      await this.stamp(0);
    } else if (k === 'finance' && id === 'idcard') {
      if (isDone('a.cert')) { await this.dlg.run(financeDone); return; }
      this.inv.use('idcard');
      await this.dlg.run(financeStamp);
      markDone('a.cert');
      await this.inv.gain('cert');
    } else if (k === 'boss' && id === 'coffee') {
      if (stamped(1)) { await this.dlg.run(bossDone); return; }
      this.inv.use('coffee');
      await this.dlg.run(bossStamp);
      await this.stamp(1);
    } else if (k === 'number' && id === 'ticket') {
      if (stamped(2)) { await this.dlg.run(numberDone); return; }
      if (!isDone('a.drew')) { await this.dlg.run(numberNoDraw); return; }
      await this.dlg.run(numberStamp);
      await this.stamp(2);
    } else {
      await this.dlg.run(showWrong);
    }
  }

  // 蓋章：蓋滿三個章就進結局
  private async stamp(i: number) {
    markDone('a.s' + i);
    sfx('stamp');
    this.cameras.main.shake(90, 0.004);
    this.paintSheet();
    await this.sleep(500);
    if ([0, 1, 2].every(stamped)) await this.endA();
  }

  // 5A 結尾 → 普通結局（實體獎品是信箱裡的信封，遊戲裡不寫內容）
  private async endA() {
    await this.dlg.run(endALines);
    await this.dlg.choose(endAWaitPrompt, endAWaitOptions, '');   // 讓他真的去拆信封，看完再回來按
    await this.dlg.run(endAClose);
    markDone('end.A');
    award('endA');
    bookEvent('endingA');
    this.fadeTo('Fork', { back: true });
  }

  // ── 解法道具 ──
  private ticketMachine() {
    return this.guarded(async () => {
      if (isDone('a.drew')) { await this.dlg.run(hallTicketAgain); return; }
      sfx('confirm');
      markDone('a.drew');
      this.callNo.setText('001');
      this.tweens.add({ targets: this.callNo, alpha: { from: 0.2, to: 1 }, duration: 120, repeat: 4 });
      await this.dlg.run(hallTicketNew);
    });
  }

  private vending() {
    return this.guarded(async () => {
      const i = await this.dlg.choose(hallVendingPrompt, hallVendingOptions.map(label => ({ label })), '');
      if (i === 0) {
        if (isDone('a.coffee')) { await this.dlg.run(hallVendingEmpty); return; }
        if (!hasItem('coins')) { await this.dlg.run(hallVendingNoCoin); return; }
        sfx('confirm');
        await this.dlg.run(hallVendingOk);
        this.inv.use('coins');
        markDone('a.coffee');
        await this.inv.gain('coffee');
      } else if (i === 1) {
        bump('insist');
        await this.dlg.run(hallVendingShake);
        sfx('wrong');
        await punish();
      }
    });
  }

  private photo() {
    return this.guarded(async () => {
      if (isDone('a.photo')) { await this.dlg.run(hallPhotoAgain); return; }
      markDone('a.photo');
      await this.dlg.run(hallPhotoNew);
      await showViewer({ title: hallPhotoTitle, image: CLUES.idphoto, placeholder: '【這裡放他當兵時最醜的證件照】' });
      await this.inv.gain('idcard');
    });
  }

  // ── 臨時窗口：懲處折抵（伏地挺身連按，可選）──
  private bonus() {
    return this.guarded(async () => {
      if (isDone('a.bonus')) { await this.dlg.run(bonusAgain); return; }
      const n = getFlag<number>('punishNo') ?? 0;
      await this.dlg.run(bonusIntro(n));
      if (await this.dlg.choose(bonusPrompt, bonusOptions.map(label => ({ label })), '小記（臨時窗口）') !== 0) {
        await this.dlg.run(bonusDecline); return;
      }
      await this.mash(n > 0 ? Math.min(n, 20) : 10);
      markDone('a.bonus');
      award('pushup');
      await this.dlg.run(bonusDone);
    });
  }

  private mash(total: number) {
    return new Promise<void>(res => {
      let n = 0;
      const t = this.add.text(W / 2, H / 2 - 20, '', {
        fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b', backgroundColor: '#0b0c11dd', padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setDepth(60).setScrollFactor(0);
      const label = () => bonusMash.replace('{n}', String(n)).replace('{all}', String(total));
      t.setText(label());
      this.mashHook = () => {
        n++;
        sfx('hit');
        this.cameras.main.shake(60, 0.003);
        t.setText(label());
        this.tweens.add({ targets: t, scale: { from: 1.2, to: 1 }, duration: 100 });
        if (n >= total) { this.mashHook = null; this.time.delayedCall(250, () => { t.destroy(); res(); }); }
      };
    });
  }

  update() { this.tickLobby(); }
}
