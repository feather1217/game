import Phaser from 'phaser';
import { W, H } from '../config';
import { Dialogue } from '../systems/dialogue';
import { makeRoom, addPlayer, movePlayer, actionPressed, nearest, Interactable } from '../systems/room';
import { check } from '../systems/verify';
import { isDone, markDone, setFlag, setCheckpoint, playerName, hasItem } from '../systems/flags';
import { Inventory } from '../systems/inventory';
import { askCode, askText } from '../ui/controls';
import { openSqlConsole } from '../ui/sqlConsole';
import { showViewer } from '../ui/viewer';
import { punish } from '../ui/punishWheel';
import { setupCamera } from '../systems/display';
import { playMusic, sfx } from '../systems/audio';
import { CLUES } from '../data/art';
import {
  homeIntro, sofaFind, sofaAgain,
  wiiNoRemote, wiiScreenTitle, wiiPlaceholder, wiiActions, wiiPrompt, wiiRight, wiiWrong, wiiAgain,
  pcNoDisk, pcInsert, pcCancel, pcRight, pcAgain, shelfSql, shelfConsole, shelfWrong,
  drawerLocked, drawerPrompt, drawerWrong, drawerOpen, drawerAgain, shelfLook, fridgeLook,
  memoryIntro, memoryLines, choice1Prompt, choice1, chapter1End,
} from '../data/story';

// 第一科・家：一環扣一環
//   沙發（遙控器）→ Wii（看圖找四位數 → 磁片）→ 書桌電腦（SQL → 稽核報告）
//   → 抽屜（報告頁尾二進位 → 錄影帶）→ 收假記憶＋選擇 1 → 結算
// 進度存在 done：ch1.remote / ch1.wii / ch1.sql / ch1.drawer / ch1.memory / ch1
export class Home extends Phaser.Scene {
  dlg!: Dialogue;
  inv!: Inventory;
  player!: Phaser.Physics.Arcade.Sprite;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: any;
  spaceKey!: Phaser.Input.Keyboard.Key;
  interactables: Interactable[] = [];
  hintArrow!: Phaser.GameObjects.Text;
  busy = false; // 謎題介面開著／等待驗證時，不接受新的互動

  constructor() { super('Home'); }
  init() { this.busy = false; }

  create() {
    setCheckpoint('Home');
    setupCamera(this);
    playMusic('home');
    this.cameras.main.setBackgroundColor('#241c17');
    const walls = makeRoom(this, false, 'bg-home');
    this.add.rectangle(0, 0, W, H, 0xff9a3c, 0.07).setOrigin(0).setDepth(40);
    this.add.text(18, 2, '第一科・居家自理能力', { fontFamily: '"DotGothic16"', fontSize: '10px', color: '#ffe0b0' }).setDepth(41);

    // 家具配置（座標＝圖的中心）。左上電視＋Wii、左邊冰箱、中間沙發、右上書架與書桌、右邊櫃子
    const solid = (x: number, y: number, key: string) => this.physics.add.staticImage(x, y, key);
    const furniture = [
      solid(110, 52, 'tv'),
      solid(110, 76, 'wii'),
      solid(110, 150, 'sofa'),
      solid(38, 150, 'fridge'),
      solid(300, 46, 'shelf'),
      solid(392, 52, 'desk'),
      solid(444, 150, 'cabinet'),
    ];

    this.player = addPlayer(this, W / 2, H - 50, 'up');
    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, furniture);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D');
    this.spaceKey = this.input.keyboard!.addKey('SPACE');
    this.dlg = new Dialogue(this);
    this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)));

    this.interactables = [
      { x: 110, y: 150, label: '沙發', fn: () => this.sofa() },
      { x: 110, y: 78, label: 'Wii', fn: () => this.wii() },
      { x: 392, y: 56, label: '電腦', fn: () => this.pc() },
      { x: 444, y: 150, label: '櫃子', fn: () => this.drawer() },
      { x: 300, y: 50, label: '書架', fn: () => this.look(shelfLook) },
      { x: 38, y: 150, label: '冰箱', fn: () => this.look(fridgeLook) },
    ];
    this.hintArrow = this.add.text(0, 0, '▾', { fontFamily: '"DotGothic16"', fontSize: '14px', color: '#ffd36b' }).setDepth(20).setVisible(false);

    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.input.on('pointerdown', () => { if (this.dlg.active) this.dlg.tap(); });

    this.intro();
  }

  async intro() {
    // 讀檔回來、已經有進度，就不重播開場
    if (!isDone('ch1.remote')) await this.guarded(() => this.dlg.run(homeIntro));
    await this.maybeFinish();
  }

  // 包一層：互動期間鎖住，避免連按重複觸發
  private async guarded(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }

  look(lines: Parameters<Dialogue['run']>[0]) {
    return this.guarded(() => this.dlg.run(lines));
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

  // 書桌電腦：插磁片才能開 SQL 終端機；答對印出稽核報告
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

  // 抽屜：字母鎖，答案藏在稽核報告頁尾；打開拿到錄影帶，直接接收假記憶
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
    movePlayer(this, this.player, this.busy ? 0 : 80);
    const near = nearest(this.player, this.interactables, 28);
    if (near && !this.dlg.active && !this.busy) this.hintArrow.setVisible(true).setPosition(near.x - 3, near.y - 24);
    else this.hintArrow.setVisible(false);

    if (actionPressed(this)) {
      if (this.dlg.active) this.dlg.advance();
      else if (near && !this.busy) near.fn();
    }
  }
}
