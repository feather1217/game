import Phaser from 'phaser';
import { W, H, TS } from '../config';
import { input } from '../ui/controls';

// 用佔位貼圖鋪一個房間，回傳牆壁靜態群組
export function makeRoom(scene: Phaser.Scene, cold: boolean) {
  const cols = W / TS, rows = H / TS;
  const floorKey = cold ? 'floorcold' : 'floor';
  const wallKey = cold ? 'wallcold' : 'wall';
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      scene.add.image(x * TS, y * TS, floorKey).setOrigin(0);

  const walls = scene.physics.add.staticGroup();
  for (let x = 0; x < cols; x++) {
    walls.create(x * TS + TS / 2, TS / 2, wallKey);
    walls.create(x * TS + TS / 2, (rows - 1) * TS + TS / 2, wallKey);
  }
  for (let y = 0; y < rows; y++) {
    walls.create(TS / 2, y * TS + TS / 2, wallKey);
    walls.create((cols - 1) * TS + TS / 2, y * TS + TS / 2, wallKey);
  }
  return walls;
}

export function addPlayer(scene: Phaser.Scene, x: number, y: number) {
  const p = scene.physics.add.sprite(x, y, 'player');
  p.setCollideWorldBounds(true);
  p.body.setSize(10, 8).setOffset(1, 8);
  return p;
}

export function movePlayer(scene: any, p: Phaser.Physics.Arcade.Sprite, speed: number) {
  if (scene.dlg && scene.dlg.active) { p.setVelocity(0, 0); return; }
  const c = scene.cursors, w = scene.wasd;
  let vx = 0, vy = 0;
  if (input.left || c.left.isDown || w.A.isDown) vx = -1;
  if (input.right || c.right.isDown || w.D.isDown) vx = 1;
  if (input.up || c.up.isDown || w.W.isDown) vy = -1;
  if (input.down || c.down.isDown || w.S.isDown) vy = 1;
  const len = Math.hypot(vx, vy) || 1;
  p.setVelocity((vx / len) * speed, (vy / len) * speed);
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
