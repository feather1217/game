import Phaser from 'phaser';
import { TS } from '../config';
import { getCheckpoint } from '../systems/flags';

// 產生佔位像素貼圖（正式版換成你的手繪圖後，刪掉這裡改用 this.load.image）
export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    const mk = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      draw(g); g.generateTexture(key, w, h); g.destroy();
    };
    mk('floor', TS, TS, g => { g.fillStyle(0x3a2f2a).fillRect(0, 0, TS, TS); g.fillStyle(0x433831).fillRect(0, 0, TS, 1); g.fillStyle(0x2f2622).fillRect(0, TS - 1, TS, 1); });
    mk('floorcold', TS, TS, g => { g.fillStyle(0x23262f).fillRect(0, 0, TS, TS); g.fillStyle(0x2b2f3a).fillRect(0, 0, TS, 1); });
    mk('wall', TS, TS, g => { g.fillStyle(0x4a3b33).fillRect(0, 0, TS, TS); g.fillStyle(0x5a4940).fillRect(0, 0, TS, 3); });
    mk('wallcold', TS, TS, g => { g.fillStyle(0x31353f).fillRect(0, 0, TS, TS); g.fillStyle(0x3b404c).fillRect(0, 0, TS, 3); });
    mk('player', 12, 16, g => { g.fillStyle(0x1c1f27).fillRect(0, 6, 12, 10); g.fillStyle(0xe8c9a0).fillRect(2, 0, 8, 7); g.fillStyle(0x3a4d6b).fillRect(0, 7, 12, 5); });
    mk('wii', 16, 12, g => { g.fillStyle(0xf2f4f8).fillRect(0, 0, 16, 12); g.fillStyle(0x9fb7d8).fillRect(6, 0, 2, 12); g.fillStyle(0x7fd4ff).fillRect(1, 9, 3, 1); });
    mk('shelf', 16, 26, g => {
      g.fillStyle(0x6b4a2f).fillRect(0, 0, 16, 26); g.fillStyle(0x3c2a1a).fillRect(0, 8, 16, 2); g.fillStyle(0x3c2a1a).fillRect(0, 17, 16, 2);
      g.fillStyle(0xcc5b5b).fillRect(2, 1, 3, 6); g.fillStyle(0x5ba9cc).fillRect(6, 1, 3, 6); g.fillStyle(0xc9b85b).fillRect(10, 2, 3, 5);
      g.fillStyle(0x7bbd7b).fillRect(3, 10, 4, 6); g.fillStyle(0xb57bbd).fillRect(9, 10, 3, 6);
    });
    mk('counter', 40, 18, g => { g.fillStyle(0x2c303c).fillRect(0, 0, 40, 18); g.fillStyle(0x3a4150).fillRect(0, 0, 40, 4); g.fillStyle(0x7fd4ff).fillRect(3, 8, 8, 1); });
    mk('glow', 20, 20, g => { g.fillStyle(0xffe08a, 0.25).fillCircle(10, 10, 10); g.fillStyle(0xffe08a, 0.35).fillCircle(10, 10, 6); });

    // 有存檔就從存檔點繼續（網址加 ?reset 可從頭開始）
    this.scene.start(getCheckpoint() ?? 'Entry');
  }
}
