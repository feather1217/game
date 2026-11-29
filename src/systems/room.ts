import Phaser from 'phaser';
import { W, H, TS } from '../config';
import { input, held, isTouch, setPadVisible } from '../ui/controls';
import { PLAYER_SHEET, Dir, animKey, idleFrame } from '../data/sprites';

// 牆壁碰撞的厚度（遊戲像素）。3/4 俯視的房間後牆比較厚：top＝後牆底的位置
export interface RoomWalls { top: number; side: number; bottom: number }

// 鋪一個房間，回傳牆壁靜態群組。
// 有底圖（bgKey）就整張鋪上去（自動縮成 480 寬），牆是看不見的碰撞框，厚度照 walls；
// 沒有底圖就用佔位地磚＋四周一圈 16px 的牆。
export function makeRoom(scene: Phaser.Scene, cold: boolean, bgKey?: string, walls: RoomWalls = { top: TS, side: TS, bottom: TS }) {
  const hasBg = !!bgKey && scene.textures.exists(bgKey);
  if (hasBg) {
    scene.add.image(0, 0, bgKey!).setOrigin(0).setScale(W / scene.textures.get(bgKey!).getSourceImage().width);
    const g = scene.physics.add.staticGroup();
    const zone = (x: number, y: number, w: number, h: number) => {
      const z = scene.add.zone(x + w / 2, y + h / 2, w, h);
      scene.physics.add.existing(z, true);
      g.add(z);
    };
    zone(0, 0, W, walls.top);
    zone(0, H - walls.bottom, W, walls.bottom);
    zone(0, 0, walls.side, H);
    zone(W - walls.side, 0, walls.side, H);
    return g;
  }
  const cols = W / TS, rows = H / TS;
  const floorKey = cold ? 'floorcold' : 'floor';
  const wallKey = cold ? 'wallcold' : 'wall';
  {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        scene.add.image(x * TS, y * TS, floorKey).setOrigin(0);
  }
  const g = scene.physics.add.staticGroup();
  const wall = (x: number, y: number) => g.create(x, y, wallKey);
  for (let x = 0; x < cols; x++) {
    wall(x * TS + TS / 2, TS / 2);
    wall(x * TS + TS / 2, (rows - 1) * TS + TS / 2);
  }
  for (let y = 0; y < rows; y++) {
    wall(TS / 2, y * TS + TS / 2);
    wall((cols - 1) * TS + TS / 2, y * TS + TS / 2);
  }
  return g;
}

// 前後遮擋：越下面（腳越靠近畫面下緣）的東西畫在越前面。深度落在 10～30（地圖高度 1000 以內），
// 底圖 0、光暈 5、色調蒙層 40、對話框 50 以上不受影響
export function ysort(o: Phaser.GameObjects.Components.Depth & { y: number; displayHeight: number; originY: number }) {
  o.setDepth(10 + ((o.y + o.displayHeight * (1 - o.originY)) / 1000) * 20);
}

// 擺一個物件：依貼圖標記的倍率縮放（程式美術與手繪圖都是兩倍精細度 → 0.5）、加上前後遮擋。
// base＝碰撞框佔圖片下方多少比例（0＝不擋路）。3/4 俯視只擋「腳下那塊」，頭才能蓋到後面的東西
export function prop(scene: Phaser.Scene, x: number, y: number, key: string, base = 0.6) {
  const img = scene.add.image(x, y, key);
  img.setScale((scene.textures.get(key).customData as any).scale ?? 1);
  ysort(img);
  let zone: Phaser.GameObjects.Zone | null = null;
  if (base > 0) {
    // 站在地上的物件：腳下一塊淡淡的影子
    const bottom = y + img.displayHeight / 2;
    scene.add.ellipse(x, bottom - 1, img.displayWidth * 0.95, Phaser.Math.Clamp(img.displayHeight * 0.18, 4, 9), 0x1b1f29, 0.22).setDepth(6);
    const w = img.displayWidth, h = img.displayHeight * base;
    zone = scene.add.zone(x, y + img.displayHeight / 2 - h / 2, w, h);
    scene.physics.add.existing(zone, true);
  }
  return { img, zone };
}

// 角色 sprite：碰撞框只放在腳底，頭可以「蓋到」家具上方，走位比較自然
export function addPlayer(scene: Phaser.Scene, x: number, y: number, dir: Dir = 'down') {
  const s = PLAYER_SHEET;
  const p = scene.physics.add.sprite(x, y, s.key, idleFrame(s, dir));
  p.setScale(s.scale ?? 1); // 碰撞框以原圖像素計算，Arcade 會跟著 scale 一起縮放
  // 原點放在腳底：呼吸縮放時腳不會動（x, y 仍代表角色中心，這裡換算成腳底）
  p.setOrigin(0.5, 1);
  p.y += p.displayHeight / 2;
  // 腳下的影子，跟著角色走（movePlayer 每幀更新位置）
  p.setData('shadow', scene.add.ellipse(p.x, p.y - 1, p.displayWidth * 0.7, 5, 0x1b1f29, 0.28).setDepth(6));
  p.setCollideWorldBounds(true);
  const bw = Math.round(s.frameWidth * 0.5), bh = Math.round(s.frameHeight / 4);
  p.body.setSize(bw, bh).setOffset((s.frameWidth - bw) / 2, s.frameHeight - bh);
  p.setData('dir', dir);
  return p;
}

export function movePlayer(scene: any, p: Phaser.Physics.Arcade.Sprite, speed: number) {
  const c = scene.cursors, w = scene.wasd;
  let vx = 0, vy = 0;
  const canMove = !(scene.dlg && scene.dlg.active) && speed > 0;
  setPadVisible(canMove);
  if (canMove) {
    if (input.left || held.has('ArrowLeft') || held.has('KeyA')) vx = -1;
    if (input.right || held.has('ArrowRight') || held.has('KeyD')) vx = 1;
    if (input.up || held.has('ArrowUp') || held.has('KeyW')) vy = -1;
    if (input.down || held.has('ArrowDown') || held.has('KeyS')) vy = 1;
  }
  const len = Math.hypot(vx, vy) || 1;
  p.setVelocity((vx / len) * speed, (vy / len) * speed);
  ysort(p);
  (p.getData('shadow') as Phaser.GameObjects.Ellipse | undefined)?.setPosition(p.x, p.y - 1);

  // 走路動畫：斜走時以水平方向為主；站著不動時呼吸（以腳底為支點微微伸縮）
  const base = PLAYER_SHEET.scale ?? 1;
  if (vx || vy) {
    const dir: Dir = vx ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
    p.setData('dir', dir);
    p.anims.play(animKey(PLAYER_SHEET.key, dir), true);
    p.setScale(base);
  } else {
    if (p.anims.isPlaying) {
      p.anims.stop();
      p.setFrame(idleFrame(PLAYER_SHEET, p.getData('dir')));
    }
    p.setScale(base, base * breath(scene.time.now));
  }
}

// 呼吸曲線：約 2.6 秒一次，身高最多伸長 2.5%
const breath = (t: number) => 1 + 0.025 * (0.5 - 0.5 * Math.cos(t / 420));

// NPC 呼吸：把原點移到腳底再循環伸縮（位置不變）
export function breathe(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite) {
  const base = s.scaleY;
  s.y += s.displayHeight * (1 - s.originY);
  s.setOrigin(0.5, 1);
  const offset = Math.random() * 3000; // 不同角色錯開，不會同步呼吸
  const tick = () => s.setScale(s.scaleX, base * breath(scene.time.now + offset));
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick)); // scene.events 重開場景時不會自己清
}

// 操作提示：畫面下方小字，玩家第一次走動（或 8 秒後）就淡出；整個遊戲只出現一次，不常駐
let controlsHintShown = false;
export function controlsHint(scene: Phaser.Scene, p: Phaser.Physics.Arcade.Sprite) {
  if (controlsHintShown) return;
  controlsHintShown = true;
  const msg = isTouch ? '左下方向鍵移動　·　走到發光處按 A 互動' : '方向鍵／WASD 移動　·　走到發光處按空白鍵互動';
  const t = scene.add.text(W / 2, H - 26, msg, { fontFamily: '"Noto Sans TC"', fontSize: '10px', color: '#cfd3e0', backgroundColor: '#0b0c11cc', padding: { x: 8, y: 4 } })
    .setOrigin(0.5).setDepth(45).setAlpha(0).setScrollFactor(0);
  scene.tweens.add({ targets: t, alpha: 1, duration: 300 });
  const sx = p.x, sy = p.y;
  let gone = false;
  const fade = () => {
    if (gone) return;
    gone = true;
    scene.events.off('update', check);
    scene.tweens.add({ targets: t, alpha: 0, duration: 500, onComplete: () => t.destroy() });
  };
  const check = () => { if (Math.abs(p.x - sx) + Math.abs(p.y - sy) > 24) fade(); };
  scene.events.on('update', check);
  scene.events.once('shutdown', () => scene.events.off('update', check));
  scene.time.delayedCall(8000, fade);
}

// 空白鍵或虛擬 A 鍵「剛剛按下」
export function actionPressed(scene: any): boolean {
  const k = scene.spaceKey;
  const pressed = (k && Phaser.Input.Keyboard.JustDown(k)) || input.actOnce;
  input.actOnce = false;
  return pressed;
}

// x, y＝互動點（腳踩到這附近就能互動）；ay＝提示箭頭的高度（物件頭上），不給就用 y-24
// 互動點：x, y 是提示箭頭和舊式「單點」判定用的位置。
// rect（可選）＝整件家具的範圍：站在它任何一邊都按得到（靠牆的衣櫃、面向側邊的沙發也一樣）。
export interface Interactable { x: number; y: number; label: string; fn: () => void; ay?: number; rect?: { x: number; y: number; w: number; h: number } }

// 離腳底最近的互動點（用腳的位置算，角色多高都一樣準）。有 rect 的量到範圍邊緣，貼著家具任何一邊都算。
export function nearest(p: Phaser.Physics.Arcade.Sprite, list: Interactable[], range: number): Interactable | null {
  let best: Interactable | null = null, bd = range;
  const fx = p.body!.center.x, fy = p.body!.center.y;
  list.forEach(o => {
    const d = o.rect
      ? Math.hypot(Math.max(o.rect.x - fx, 0, fx - (o.rect.x + o.rect.w)), Math.max(o.rect.y - fy, 0, fy - (o.rect.y + o.rect.h))) + 8
      : Phaser.Math.Distance.Between(fx, fy, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  });
  return best;
}
