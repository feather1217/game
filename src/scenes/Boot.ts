import Phaser from 'phaser';
import { TS } from '../config';
import { getCheckpoint } from '../systems/flags';
import { CHAR_SHEETS, CharSheet, DIRS, Dir, animKey } from '../data/sprites';
import { ART } from '../data/art';
import { ZOOM } from '../systems/display';

// 產生佔位像素貼圖（正式版換成你的手繪圖後，刪掉這裡改用 this.load.image）
export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    // 角色：有給圖就載入，沒給就在 create() 畫佔位版（規格見 data/sprites.ts）
    CHAR_SHEETS.forEach(s => {
      if (s.url) this.load.spritesheet(s.key, s.url, { frameWidth: s.frameWidth, frameHeight: s.frameHeight, margin: s.margin, spacing: s.spacing });
      else if (s.dirUrls) Object.entries(s.dirUrls).forEach(([dir, urls]) => {
        if (!urls) return;
        (Array.isArray(urls) ? urls : [urls]).forEach((url, i) => this.load.image(`${s.key}-${dir}-${i}`, url));
      });
    });
    // 手繪圖替換表（data/art.ts）：載入成功的 key，下面就不畫佔位圖
    Object.entries(ART).forEach(([key, url]) => this.load.image(key, url));
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.warn('[Boot] 圖檔載入失敗，改用佔位圖：', f.src));
  }

  create() {
    CHAR_SHEETS.forEach(s => {
      if (!this.textures.exists(s.key) && s.dirUrls) this.sheetFromDirs(s);
      if (!this.textures.exists(s.key)) this.placeholderSheet(s);
      DIRS.forEach((dir, row) => this.anims.create({
        key: animKey(s.key, dir),
        frames: this.anims.generateFrameNumbers(s.key, { start: row * s.framesPerDir, end: (row + 1) * s.framesPerDir - 1 }),
        frameRate: s.fps, repeat: -1,
      }));
    });

    const mk = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
      if (this.textures.exists(key)) return; // 已經有手繪圖
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      draw(g); g.generateTexture(key, w, h); g.destroy();
    };
    mk('floor', TS, TS, g => { g.fillStyle(0x3a2f2a).fillRect(0, 0, TS, TS); g.fillStyle(0x433831).fillRect(0, 0, TS, 1); g.fillStyle(0x2f2622).fillRect(0, TS - 1, TS, 1); });
    mk('floorcold', TS, TS, g => { g.fillStyle(0x23262f).fillRect(0, 0, TS, TS); g.fillStyle(0x2b2f3a).fillRect(0, 0, TS, 1); });
    mk('wall', TS, TS, g => { g.fillStyle(0x4a3b33).fillRect(0, 0, TS, TS); g.fillStyle(0x5a4940).fillRect(0, 0, TS, 3); });
    mk('wallcold', TS, TS, g => { g.fillStyle(0x31353f).fillRect(0, 0, TS, TS); g.fillStyle(0x3b404c).fillRect(0, 0, TS, 3); });
    mk('wii', 16, 12, g => { g.fillStyle(0xf2f4f8).fillRect(0, 0, 16, 12); g.fillStyle(0x9fb7d8).fillRect(6, 0, 2, 12); g.fillStyle(0x7fd4ff).fillRect(1, 9, 3, 1); });
    mk('shelf', 16, 26, g => {
      g.fillStyle(0x6b4a2f).fillRect(0, 0, 16, 26); g.fillStyle(0x3c2a1a).fillRect(0, 8, 16, 2); g.fillStyle(0x3c2a1a).fillRect(0, 17, 16, 2);
      g.fillStyle(0xcc5b5b).fillRect(2, 1, 3, 6); g.fillStyle(0x5ba9cc).fillRect(6, 1, 3, 6); g.fillStyle(0xc9b85b).fillRect(10, 2, 3, 5);
      g.fillStyle(0x7bbd7b).fillRect(3, 10, 4, 6); g.fillStyle(0xb57bbd).fillRect(9, 10, 3, 6);
    });
    mk('counter', 40, 18, g => { g.fillStyle(0x2c303c).fillRect(0, 0, 40, 18); g.fillStyle(0x3a4150).fillRect(0, 0, 40, 4); g.fillStyle(0x7fd4ff).fillRect(3, 8, 8, 1); });
    // 大廳：抽號機、公用解碼器（螢幕燈號另外疊一個小方塊，鎖住紅、啟用綠）、等候椅
    mk('ticketmachine', 14, 24, g => {
      g.fillStyle(0x8c3a44).fillRect(0, 0, 14, 24); g.fillStyle(0xa84a55).fillRect(0, 0, 14, 3);
      g.fillStyle(0x1b1d24).fillRect(3, 6, 8, 5); g.fillStyle(0xf3f0e6).fillRect(4, 14, 6, 2);
    });
    mk('decoder', 26, 20, g => {
      g.fillStyle(0x3a4150).fillRect(0, 0, 26, 20); g.fillStyle(0x4a5366).fillRect(0, 0, 26, 3);
      g.fillStyle(0x0d1016).fillRect(3, 5, 20, 9); g.fillStyle(0x2a2e3b).fillRect(3, 16, 20, 2);
    });
    mk('bench', 40, 10, g => { g.fillStyle(0x3b404c).fillRect(0, 0, 40, 10); g.fillStyle(0x4a5060).fillRect(0, 0, 40, 3); });
    // 大廳其他物件：出口門、販賣機、公告欄、意見箱、盆栽、大頭貼機、垃圾桶
    mk('door', 36, 16, g => {
      g.fillStyle(0x1b1d24).fillRect(0, 0, 36, 16); g.fillStyle(0x4a5366).fillRect(2, 0, 15, 16); g.fillStyle(0x4a5366).fillRect(19, 0, 15, 16);
      g.fillStyle(0x7fd4ff).fillRect(4, 3, 11, 4); g.fillStyle(0x7fd4ff).fillRect(21, 3, 11, 4); g.fillStyle(0x5fd38a).fillRect(14, 0, 8, 2);
    });
    mk('vending', 22, 32, g => {
      g.fillStyle(0x2f5f9a).fillRect(0, 0, 22, 32); g.fillStyle(0x3a72b5).fillRect(0, 0, 22, 3);
      g.fillStyle(0x0d1016).fillRect(3, 5, 12, 18);
      [[4, 6, 0xd6334b], [8, 6, 0xffe08a], [12, 6, 0x5fd38a], [4, 12, 0xf3f0e6], [8, 12, 0xd6334b], [12, 12, 0x7fd4ff], [4, 18, 0xffe08a], [8, 18, 0x5fd38a]]
        .forEach(([x, y, c]) => g.fillStyle(c).fillRect(x, y, 2, 4));
      g.fillStyle(0x1b1d24).fillRect(17, 8, 3, 6); g.fillStyle(0x0d1016).fillRect(3, 26, 12, 3);
    });
    mk('board', 30, 18, g => {
      g.fillStyle(0x6b4a2f).fillRect(0, 0, 30, 18); g.fillStyle(0xb08a5a).fillRect(2, 2, 26, 14);
      g.fillStyle(0xf3f0e6).fillRect(4, 4, 8, 9); g.fillStyle(0xf3f0e6).fillRect(14, 3, 6, 7); g.fillStyle(0xffe08a).fillRect(21, 5, 6, 8);
      g.fillStyle(0xd6334b).fillRect(7, 4, 2, 1); g.fillStyle(0xd6334b).fillRect(16, 3, 2, 1);
    });
    mk('suggestbox', 16, 22, g => {
      g.fillStyle(0x3b404c).fillRect(7, 12, 2, 10); g.fillStyle(0xd6334b).fillRect(0, 0, 16, 13);
      g.fillStyle(0xa8283c).fillRect(0, 10, 16, 3); g.fillStyle(0x0b0c11).fillRect(4, 3, 8, 2); g.fillStyle(0xf3f0e6).fillRect(5, 6, 6, 2);
    });
    mk('plant', 14, 22, g => {
      g.fillStyle(0x3d7a4a).fillRect(3, 0, 8, 6); g.fillStyle(0x4f9a5c).fillRect(0, 4, 7, 6); g.fillStyle(0x4f9a5c).fillRect(7, 3, 7, 7);
      g.fillStyle(0x3d7a4a).fillRect(2, 9, 10, 4); g.fillStyle(0x8a5a3a).fillRect(2, 13, 10, 9); g.fillStyle(0x6b4530).fillRect(2, 13, 10, 2);
    });
    mk('photobooth', 26, 34, g => {
      g.fillStyle(0xe8b33a).fillRect(0, 0, 26, 34); g.fillStyle(0xd6334b).fillRect(0, 0, 26, 6);
      g.fillStyle(0xf3f0e6).fillRect(3, 1, 20, 4); g.fillStyle(0x2a1d0e).fillRect(14, 9, 10, 25);
      g.fillStyle(0x8a3a5a).fillRect(15, 10, 8, 22); g.fillStyle(0x0b0c11).fillRect(3, 10, 8, 7); g.fillStyle(0x7fd4ff).fillRect(5, 12, 4, 3);
    });
    mk('trash', 10, 12, g => {
      g.fillStyle(0x5a6070).fillRect(0, 0, 10, 3); g.fillStyle(0x4a5060).fillRect(1, 3, 8, 9);
      g.fillStyle(0x3b404c).fillRect(3, 4, 1, 7); g.fillStyle(0x3b404c).fillRect(6, 4, 1, 7);
    });
    // 家：電視、沙發、書桌電腦、櫃子（抽屜）、冰箱
    mk('tv', 36, 26, g => {
      g.fillStyle(0x2b2522).fillRect(0, 18, 36, 8); g.fillStyle(0x161619).fillRect(2, 0, 32, 18);
      g.fillStyle(0x24324a).fillRect(4, 2, 28, 14); g.fillStyle(0x3a4d6b).fillRect(5, 3, 8, 2);
    });
    mk('sofa', 52, 20, g => {
      g.fillStyle(0x6b3f3a).fillRect(0, 0, 52, 20); g.fillStyle(0x7d4b45).fillRect(4, 2, 44, 8);
      g.fillStyle(0x5a3430).fillRect(0, 0, 5, 20); g.fillStyle(0x5a3430).fillRect(47, 0, 5, 20);
      g.fillStyle(0x4a2b28).fillRect(5, 10, 42, 1);
    });
    mk('desk', 38, 24, g => {
      g.fillStyle(0x5a4030).fillRect(0, 10, 38, 14); g.fillStyle(0x6b4d3a).fillRect(0, 10, 38, 3);
      g.fillStyle(0x1b1d24).fillRect(10, 0, 18, 11); g.fillStyle(0x2f5f4a).fillRect(12, 2, 14, 7);
      g.fillStyle(0xd8d8d0).fillRect(30, 6, 6, 5);
    });
    mk('cabinet', 20, 26, g => {
      g.fillStyle(0x6b4a2f).fillRect(0, 0, 20, 26); g.fillStyle(0x7d5a3c).fillRect(0, 0, 20, 3);
      g.fillStyle(0x4a321f).fillRect(2, 6, 16, 1); g.fillStyle(0x4a321f).fillRect(2, 15, 16, 1);
      g.fillStyle(0xc9b85b).fillRect(8, 9, 4, 3); g.fillStyle(0xc9b85b).fillRect(9, 19, 2, 2);
    });
    mk('fridge', 20, 32, g => {
      g.fillStyle(0xd8dde4).fillRect(0, 0, 20, 32); g.fillStyle(0xb8bec8).fillRect(0, 11, 20, 1);
      g.fillStyle(0x9aa1ad).fillRect(16, 4, 2, 5); g.fillStyle(0x9aa1ad).fillRect(16, 15, 2, 8);
      g.fillStyle(0xffe08a).fillRect(4, 16, 6, 6);
    });
    // 道具圖示 12×12
    mk('item-remote', 12, 12, g => { g.fillStyle(0xf2f4f8).fillRect(4, 0, 4, 12); g.fillStyle(0x7fd4ff).fillRect(5, 2, 2, 2); g.fillStyle(0x9fb7d8).fillRect(5, 6, 2, 1); });
    mk('item-disk', 12, 12, g => { g.fillStyle(0x2f3a52).fillRect(0, 0, 12, 12); g.fillStyle(0xc0c6d0).fillRect(3, 0, 6, 4); g.fillStyle(0xf3f0e6).fillRect(2, 6, 8, 5); });
    mk('item-report', 12, 12, g => { g.fillStyle(0xf3f0e6).fillRect(1, 0, 10, 12); g.fillStyle(0x8a90a3).fillRect(3, 2, 6, 1); g.fillStyle(0x8a90a3).fillRect(3, 5, 6, 1); g.fillStyle(0x8a90a3).fillRect(3, 8, 4, 1); });
    mk('item-tape', 12, 12, g => { g.fillStyle(0x1c1f27).fillRect(0, 2, 12, 8); g.fillStyle(0xf3f0e6).fillRect(2, 3, 8, 2); g.fillStyle(0x5a6070).fillRect(3, 6, 2, 2); g.fillStyle(0x5a6070).fillRect(7, 6, 2, 2); });
    mk('glow', 20, 20, g => { g.fillStyle(0xffe08a, 0.25).fillCircle(10, 10, 10); g.fillStyle(0xffe08a, 0.35).fillCircle(10, 10, 6); });

    // 有存檔就從存檔點繼續（網址加 ?reset 可從頭開始）
    this.scene.start(getCheckpoint() ?? 'Entry');
  }

  // 做法 A：前後左右各給圖 → 組成跟做法 B 一樣排版的 sprite sheet（每列 4 格）。
  //   給 3 張 [站立, 左腳, 右腳] → 每列排成 站立、左腳、站立、右腳，循環播放就是走路
  //   給 1 張 → 4 格都是同一張，奇數格往上提一點當走路彈跳
  // 沒給 right 就把 left 翻轉；其他缺的方向先借用現有的（正面優先），方便一張一張畫、一張一張看效果。
  private sheetFromDirs(s: CharSheet) {
    const frames = (dir: Dir) => {
      const list: HTMLImageElement[] = [];
      for (let i = 0; this.textures.exists(`${s.key}-${dir}-${i}`); i++)
        list.push(this.textures.get(`${s.key}-${dir}-${i}`).getSourceImage() as HTMLImageElement);
      return list.length ? list : null;
    };
    const fallback = frames('down') ?? frames('up') ?? frames('left') ?? frames('right');
    if (!fallback) return; // 一張都沒載到 → 改用佔位圖
    const n = s.framesPerDir;
    let fw = fallback[0].width, fh = fallback[0].height;
    // 腳底自動對齊：找出所有圖裡最低的不透明像素，畫的時候整體往下移，腳就會踩在格子底部
    const all = DIRS.flatMap(d => frames(d) ?? []);
    const footGap = Math.min(...all.map(img => bottomGap(img)));
    // 有填 height（大張手繪圖）：先高品質縮到「螢幕實際像素」大小，再用 1/ZOOM 顯示 → 不糊也不鋸齒
    const hd = !!s.height;
    let k = 1;
    if (hd) {
      // height 指的是角色本身（扣掉腳下空白）在遊戲裡的高度
      k = (s.height! / (fh - footGap)) * ZOOM;
      fw = Math.round(fw * k); fh = Math.round(fh * k);
      s.scale = 1 / ZOOM;
    }
    const prep = new Map<HTMLImageElement, CanvasImageSource>();
    const fit = (img: HTMLImageElement) => {
      if (!hd) return img;
      if (!prep.has(img)) prep.set(img, downscale(img, fw, fh));
      return prep.get(img)!;
    };
    s.frameWidth = fw; s.frameHeight = fh; // 讓碰撞框跟著實際圖片大小
    const bob = hd ? ZOOM : Math.max(1, Math.round(1 / (s.scale ?? 1))); // 走路彈跳＝遊戲裡 1px
    const tex = this.textures.createCanvas(s.key, fw * n, fh * DIRS.length)!;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    DIRS.forEach((dir, row) => {
      let imgs = frames(dir), flip = false;
      if (!imgs && dir === 'right' && frames('left')) { imgs = frames('left'); flip = true; }
      imgs ??= fallback;
      const walking = imgs.length >= 3;
      // 每個方向各自對齊腳底（不同方向的圖腳畫在不同高度也沒關係）
      const shift = Math.round(Math.min(...imgs.map(bottomGap)) * k);
      for (let i = 0; i < n; i++) {
        // 有走路格：站立、左腳、站立、右腳；只有一張：同一張＋彈跳
        const img = fit(walking ? imgs[i % 2 === 0 ? 0 : (i % 4 === 1 ? 1 : 2)] : imgs[0]);
        const x = i * fw, y = row * fh + shift - (!walking && i % 2 ? bob : 0);
        ctx.save();
        ctx.beginPath(); ctx.rect(i * fw, row * fh, fw, fh); ctx.clip();
        if (flip) { ctx.translate(x + fw, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); }
        else ctx.drawImage(img, x, y);
        ctx.restore();
      }
    });
    tex.refresh();
    for (let row = 0; row < DIRS.length; row++)
      for (let i = 0; i < n; i++) tex.add(row * n + i, 0, i * fw, row * fh, fw, fh);
  }

  // 照 sprite sheet 排版畫一張佔位小人（4 方向 × N 格走路），讓動畫程式跟正式圖走同一條路
  private placeholderSheet(s: CharSheet) {
    const fw = s.frameWidth, fh = s.frameHeight, n = s.framesPerDir;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    DIRS.forEach((dir, row) => {
      for (let i = 0; i < n; i++) drawPlaceholderChar(g, i * fw, row * fh, fw, fh, dir, i, s.palette ?? DEFAULT_PALETTE);
    });
    g.generateTexture(s.key, fw * n, fh * DIRS.length); g.destroy();
    const tex = this.textures.get(s.key);
    for (let row = 0; row < DIRS.length; row++)
      for (let i = 0; i < n; i++) tex.add(row * n + i, 0, i * fw, row * fh, fw, fh);
  }
}

// 圖片底部有幾排完全透明（用來把腳對齊格子底部）
function bottomGap(img: HTMLImageElement) {
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(img, 0, 0);
  const d = c.getImageData(0, 0, img.width, img.height).data;
  for (let y = img.height - 1; y >= 0; y--)
    for (let x = 0; x < img.width; x++)
      if (d[(y * img.width + x) * 4 + 3] > 0) return img.height - 1 - y;
  return 0;
}

// 縮放到目標尺寸。縮小：每次最多縮一半、平滑處理（一次縮很多倍細線會斷掉）；
// 放大：最近鄰，像素畫放大後才不會糊
function downscale(img: CanvasImageSource & { width: number; height: number }, w: number, h: number): HTMLCanvasElement {
  if (w >= img.width) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.drawImage(img, 0, 0, w, h);
    return cv;
  }
  let cur: CanvasImageSource = img, cw = img.width, ch = img.height;
  do {
    const nw = Math.max(w, Math.floor(cw / 2)), nh = Math.max(h, Math.floor(ch / 2));
    const cv = document.createElement('canvas');
    cv.width = nw; cv.height = nh;
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(cur, 0, 0, nw, nh);
    cur = cv; cw = nw; ch = nh;
  } while (cw > w || ch > h);
  return cur as HTMLCanvasElement;
}

const DEFAULT_PALETTE ={ skin: 0xe8c9a0, hair: 0x2a211c, shirt: 0x3a4d6b, legs: 0x1c1f27 };

// 簡易小人：頭、頭髮、上衣、兩條腿；奇數格輪流抬腳
function drawPlaceholderChar(g: Phaser.GameObjects.Graphics, ox: number, oy: number, fw: number, fh: number, dir: Dir, frame: number, c: typeof DEFAULT_PALETTE) {
  const cx = ox + Math.floor(fw / 2), foot = oy + fh;
  const bob = frame % 2 ? -1 : 0;
  const hy = foot - 22 + bob;
  g.fillStyle(c.skin).fillRect(cx - 4, hy + 1, 8, 8);                            // 臉
  g.fillStyle(c.hair).fillRect(cx - 4, hy, 8, dir === 'up' ? 8 : 3);             // 頭髮（背面整片）
  g.fillStyle(0x1c1f27);
  if (dir === 'down') { g.fillRect(cx - 2, hy + 5, 1, 1); g.fillRect(cx + 1, hy + 5, 1, 1); }
  if (dir === 'left') g.fillRect(cx - 3, hy + 5, 1, 1);
  if (dir === 'right') g.fillRect(cx + 2, hy + 5, 1, 1);
  g.fillStyle(c.shirt).fillRect(cx - 5, hy + 9, 10, 7);                          // 上衣
  const lift = (leg: number) => (frame === 1 && leg === 0) || (frame === 3 && leg === 1) ? 1 : 0;
  g.fillStyle(c.legs);
  g.fillRect(cx - 4, hy + 16, 3, 6 - bob - lift(0));                            // 左腿
  g.fillRect(cx + 1, hy + 16, 3, 6 - bob - lift(1));                            // 右腿
}
