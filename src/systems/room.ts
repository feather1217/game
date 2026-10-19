import Phaser from 'phaser';
import { W, H, TS } from '../config';
import { input, isTouch, setPadVisible } from '../ui/controls';
import { PLAYER_SHEET, Dir, animKey, idleFrame } from '../data/sprites';

// 鋪一個房間，回傳牆壁靜態群組（四周一圈 16px）。
// 有底圖（data/art.ts 填了 bgKey）就整張鋪上去、牆變成看不見的碰撞框；沒有就用佔位地磚。
export function makeRoom(scene: Phaser.Scene, cold: boolean, bgKey?: string) {
  const cols = W / TS, rows = H / TS;
  const floorKey = cold ? 'floorcold' : 'floor';
  const wallKey = cold ? 'wallcold' : 'wall';
  const hasBg = !!bgKey && scene.textures.exists(bgKey);
  if (hasBg) scene.add.image(0, 0, bgKey!).setOrigin(0);
  else
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        scene.add.image(x * TS, y * TS, floorKey).setOrigin(0);

  const walls = scene.physics.add.staticGroup();
  const wall = (x: number, y: number) => walls.create(x, y, wallKey).setVisible(!hasBg);
  for (let x = 0; x < cols; x++) {
    wall(x * TS + TS / 2, TS / 2);
    wall(x * TS + TS / 2, (rows - 1) * TS + TS / 2);
  }
  for (let y = 0; y < rows; y++) {
    wall(TS / 2, y * TS + TS / 2);
    wall((cols - 1) * TS + TS / 2, y * TS + TS / 2);
  }
  return walls;
}

// 角色 sprite：碰撞框只放在腳底，頭可以「蓋到」家具上方，走位比較自然
export function addPlayer(scene: Phaser.Scene, x: number, y: number, dir: Dir = 'down') {
  const s = PLAYER_SHEET;
  const p = scene.physics.add.sprite(x, y, s.key, idleFrame(s, dir));
  p.setScale(s.scale ?? 1); // 碰撞框以原圖像素計算，Arcade 會跟著 scale 一起縮放
  p.setCollideWorldBounds(true);
  const bw = Math.round(s.frameWidth * 0.64), bh = Math.round(s.frameHeight / 3);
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
    if (input.left || c.left.isDown || w.A.isDown) vx = -1;
    if (input.right || c.right.isDown || w.D.isDown) vx = 1;
    if (input.up || c.up.isDown || w.W.isDown) vy = -1;
    if (input.down || c.down.isDown || w.S.isDown) vy = 1;
  }
  const len = Math.hypot(vx, vy) || 1;
  p.setVelocity((vx / len) * speed, (vy / len) * speed);

  // 走路動畫：斜走時以水平方向為主
  if (vx || vy) {
    const dir: Dir = vx ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
    p.setData('dir', dir);
    p.anims.play(animKey(PLAYER_SHEET.key, dir), true);
  } else if (p.anims.isPlaying) {
    p.anims.stop();
    p.setFrame(idleFrame(PLAYER_SHEET, p.getData('dir')));
  }
}

// 操作提示：畫面下方小字，玩家第一次走動（或 8 秒後）就淡出；整個遊戲只出現一次，不常駐
let controlsHintShown = false;
export function controlsHint(scene: Phaser.Scene, p: Phaser.Physics.Arcade.Sprite) {
  if (controlsHintShown) return;
  controlsHintShown = true;
  const msg = isTouch ? '左下方向鍵移動　·　走到發光處按 A 互動' : '方向鍵／WASD 移動　·　走到發光處按空白鍵互動';
  const t = scene.add.text(W / 2, H - 26, msg, { fontFamily: '"Noto Sans TC"', fontSize: '10px', color: '#cfd3e0', backgroundColor: '#0b0c11cc', padding: { x: 8, y: 4 } })
    .setOrigin(0.5).setDepth(45).setAlpha(0);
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

export interface Interactable { x: number; y: number; label: string; fn: () => void; }

export function nearest(p: Phaser.Physics.Arcade.Sprite, list: Interactable[], range: number): Interactable | null {
  let best: Interactable | null = null, bd = range;
  list.forEach(o => {
    const d = Phaser.Math.Distance.Between(p.x, p.y, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  });
  return best;
}
