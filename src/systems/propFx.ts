// 家具互動的小動畫＋音效：水龍頭流水、沖馬桶、吉他刷弦、冰箱冒冷氣、電扇吹風……
// playPropFx(scene, 互動 id, 家具圖) 回傳動畫要播多久（毫秒），沒有動畫回傳 0。
// 位置用「貼圖像素」寫（和 art/home.ts 畫圖時的座標一樣），會自動換算成遊戲座標。
import Phaser from 'phaser';
import { sfx } from './audio';

type Img = Phaser.GameObjects.Image;

// 貼圖像素 → 遊戲座標
const at = (img: Img, px: number, py: number) => ({
  x: img.x - img.displayWidth / 2 + px * img.scaleX,
  y: img.y - img.displayHeight / 2 + py * img.scaleY,
});

function ensurePx(scene: Phaser.Scene) {
  if (scene.textures.exists('px')) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff).fillRect(0, 0, 2, 2); g.generateTexture('px', 2, 2); g.destroy();
}

// 放一陣粒子，dur 毫秒後停止、粒子消失後自己清掉
function burst(scene: Phaser.Scene, depth: number, dur: number, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) {
  const e = scene.add.particles(0, 0, 'px', cfg).setDepth(depth);
  scene.time.delayedCall(dur, () => e.stop());
  scene.time.delayedCall(dur + ((cfg.lifespan as number) ?? 1000) + 100, () => e.destroy());
}

// 一道水柱：從 (x, y) 往下流 len 像素，水光閃動，底下濺起水花
function water(scene: Phaser.Scene, img: Img, x: number, y: number, len: number, dur: number) {
  const d = img.depth + 0.01;
  const g = scene.add.rectangle(x, y, 1.5, len, 0xbfe6ff, 0.9).setOrigin(0.5, 0).setDepth(d).setScale(1, 0);
  scene.tweens.add({ targets: g, scaleY: 1, duration: 120 });
  scene.tweens.add({ targets: g, alpha: { from: 0.6, to: 1 }, duration: 90, yoyo: true, repeat: -1 });
  scene.time.delayedCall(dur, () => scene.tweens.add({ targets: g, scaleY: 0, y: y + len, duration: 150, onComplete: () => g.destroy() }));
  burst(scene, d, dur, {
    x, y: y + len, lifespan: 300, frequency: 40, quantity: 2,
    speedX: { min: -14, max: 14 }, speedY: { min: -18, max: -4 }, gravityY: 90,
    scale: 0.5, alpha: { start: 0.9, end: 0 }, tint: 0xd8f0ff,
  });
}

// 左右搖一搖（吉他、晾衣桿、椅子）
function wiggle(scene: Phaser.Scene, img: Img, deg: number, times: number) {
  scene.tweens.add({ targets: img, angle: { from: -deg, to: deg }, duration: 90, yoyo: true, repeat: times, onComplete: () => img.setAngle(0) });
}

// 壓一下彈回來（垃圾桶、洗衣籃）
function squash(scene: Phaser.Scene, img: Img) {
  const sy = img.scaleY, sx = img.scaleX;
  scene.tweens.add({ targets: img, scaleY: sy * 0.9, scaleX: sx * 1.06, duration: 90, yoyo: true, ease: 'Quad.out' });
}

export function playPropFx(scene: Phaser.Scene, id: string, img?: Img): number {
  if (!img) return 0;
  ensurePx(scene);
  const d = img.depth + 0.01;
  switch (id) {
    case 'kitchenCounter': { // 廚房水龍頭：水流進水槽
      const p = at(img, 19, 249);
      sfx('water'); water(scene, img, p.x, p.y, 6, 1300);
      return 1400;
    }
    case 'basin': { // 廁所洗手台
      const p = at(img, 26, 23);
      sfx('water'); water(scene, img, p.x, p.y, 4, 1300);
      return 1400;
    }
    case 'toilet': { // 沖馬桶：馬桶裡的水轉圈圈
      const c = at(img, 16, 18);
      sfx('flush');
      const dots = Array.from({ length: 10 }, () => scene.add.image(c.x, c.y, 'px').setDepth(d).setTint(0x9ad0f0).setScale(0.6));
      let t = 0;
      const ev = scene.time.addEvent({
        delay: 16, loop: true, callback: () => {
          t += 16;
          const rad = 5 * (1 - t / 1700);
          dots.forEach((o, i) => { const a = t / 120 + (i / dots.length) * Math.PI * 2; o.setPosition(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad * 0.7).setAlpha(rad / 5); });
          if (t >= 1700) { ev.remove(); dots.forEach(o => o.destroy()); }
        },
      });
      return 1700;
    }
    case 'shower': { // 淋浴間：水從上面灑下來
      sfx('water');
      burst(scene, d, 1400, {
        x: { min: img.x - 34, max: img.x - 6 }, y: img.y - 22, lifespan: 380, frequency: 25, quantity: 2,
        speedY: { min: 60, max: 90 }, scaleX: 0.4, scaleY: 1.6, alpha: { start: 0.8, end: 0.2 }, tint: 0xcfeaff,
      });
      return 1500;
    }
    case 'fridge': { // 冰箱：門縫冒出冷氣
      sfx('fridge');
      const p = at(img, 76, 34);
      burst(scene, d, 1000, {
        x: p.x, y: { min: p.y - 12, max: p.y + 12 }, lifespan: 1100, frequency: 50, quantity: 1,
        speedX: { min: 8, max: 20 }, speedY: { min: -4, max: 4 }, scale: { start: 0.8, end: 2.2 }, alpha: { start: 0.45, end: 0 }, tint: 0xeef8ff,
      });
      return 1300;
    }
    case 'guitar': case 'guitar2': { // 吉他：刷一下，音符飄起來
      sfx('strum'); wiggle(scene, img, 4, 3);
      ['♪', '♫', '♪'].forEach((s, i) => {
        const n = scene.add.text(img.x + (i - 1) * 6, img.y - img.displayHeight / 2, s, { fontFamily: '"DotGothic16"', fontSize: '9px', color: '#fff1c8' })
          .setOrigin(0.5).setDepth(35).setAlpha(0).setResolution(4);
        scene.tweens.add({ targets: n, y: n.y - 18, alpha: { from: 1, to: 0 }, duration: 1000, delay: i * 180, onComplete: () => n.destroy() });
      });
      return 1100;
    }
    case 'fan': { // 電扇：往前吹出一道道風
      sfx('wind'); wiggle(scene, img, 1.5, 6);
      const p = at(img, 20, 14);
      burst(scene, d, 1200, {
        x: { min: p.x - 6, max: p.x + 6 }, y: p.y + 4, lifespan: 600, frequency: 60, quantity: 1,
        speedY: { min: 30, max: 45 }, speedX: { min: -10, max: 10 }, scaleX: 0.4, scaleY: 2, alpha: { start: 0.6, end: 0 }, tint: 0xffffff,
      });
      return 1300;
    }
    case 'dehumid': case 'dehumidBath': { // 除濕機：上面的出風口吹出暖風
      sfx('wind');
      const p = at(img, img.width / 2, 6);
      burst(scene, d, 1100, {
        x: { min: p.x - 6, max: p.x + 6 }, y: p.y, lifespan: 700, frequency: 70, quantity: 1,
        speedY: { min: -26, max: -14 }, scale: { start: 0.6, end: 1.4 }, alpha: { start: 0.5, end: 0 }, tint: 0xfff4e0,
      });
      return 1200;
    }
    case 'trash': case 'bathtrash': case 'basket': // 踩一下、壓一下
      sfx('lid'); squash(scene, img);
      return 500;
    case 'hanger': // 晾衣桿上的衣服晃一晃
      sfx('wind'); wiggle(scene, img, 3, 5);
      return 900;
    case 'chair': // 電腦椅轉一下
      sfx('spin'); wiggle(scene, img, 6, 1);
      return 400;
  }
  return 0;
}
