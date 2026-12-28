import Phaser from 'phaser';
import { TS, W } from '../config';
import { getCheckpoint, markDone, setFlag, getFlag } from '../systems/flags';
import { CHAR_SHEETS, CharSheet, DIRS, Dir, animKey } from '../data/sprites';
import { ART, ART_SCALE, CLUES } from '../data/art';
import { QUIZ } from '../data/quiz';
import { ZOOM } from '../systems/display';
import { LOBBY_ART, drawClerk } from '../art/lobby';
import { HOME_ART } from '../art/home';
import { NIGHT_ART } from '../art/night';
import { FORK_ART } from '../art/fork';
import { BALCONY_ART } from '../art/balcony';

// 沒給圖時用程式美術畫的角色：key → [寬, 高, 畫法]（兩倍精細度）
const DRAWN_CHARS: Record<string, [number, number, (c: CanvasRenderingContext2D) => void]> = {
  clerk: [40, 64, drawClerk],
};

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
    // 謎題大圖與筆試附圖也預先載入（之後 showViewer／Quiz 直接用瀏覽器快取或貼圖，不會等幾秒才跳出來）
    Object.values(CLUES).forEach(url => { if (url) this.load.image('clue-' + url, url); });
    QUIZ.forEach(q => { if (q.img) this.load.image('quiz-' + q.img, q.img); });
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.warn('[Boot] 圖檔載入失敗，改用佔位圖：', f.src));
  }

  create() {
    // 手繪圖的顯示倍率：底圖一律縮成 480 寬；其他照兩倍精細度畫，顯示 0.5（見 data/art.ts）
    Object.keys(ART).forEach(key => {
      if (!this.textures.exists(key)) return;
      const t = this.textures.get(key);
      (t.customData as any).scale = key.startsWith('bg-') ? W / t.getSourceImage().width : ART_SCALE;
    });

    CHAR_SHEETS.forEach(s => {
      if (!this.textures.exists(s.key) && s.dirUrls) this.sheetFromDirs(s);
      if (!this.textures.exists(s.key) && DRAWN_CHARS[s.key]) this.sheetFromDrawer(s, ...DRAWN_CHARS[s.key]);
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
    // 大廳與家：兩倍精細度的程式美術（src/art/lobby.ts、src/art/home.ts），顯示時縮成 0.5；有手繪圖就跳過
    [LOBBY_ART, HOME_ART, NIGHT_ART, FORK_ART, BALCONY_ART].forEach(set => Object.entries(set).forEach(([key, a]) => {
      if (this.textures.exists(key)) return;
      const t = this.textures.createCanvas(key, a.w, a.h)!;
      a.draw(t.getContext());
      t.refresh();
      (t.customData as any).scale = ART_SCALE;
    }));
    // 道具圖示 12×12
    mk('item-remote', 12, 12, g => { g.fillStyle(0xf2f4f8).fillRect(4, 0, 4, 12); g.fillStyle(0x7fd4ff).fillRect(5, 2, 2, 2); g.fillStyle(0x9fb7d8).fillRect(5, 6, 2, 1); });
    mk('item-disk', 12, 12, g => { g.fillStyle(0x2f3a52).fillRect(0, 0, 12, 12); g.fillStyle(0xc0c6d0).fillRect(3, 0, 6, 4); g.fillStyle(0xf3f0e6).fillRect(2, 6, 8, 5); });
    mk('item-report', 12, 12, g => { g.fillStyle(0xf3f0e6).fillRect(1, 0, 10, 12); g.fillStyle(0x8a90a3).fillRect(3, 2, 6, 1); g.fillStyle(0x8a90a3).fillRect(3, 5, 6, 1); g.fillStyle(0x8a90a3).fillRect(3, 8, 4, 1); });
    mk('item-tape', 12, 12, g => { g.fillStyle(0x1c1f27).fillRect(0, 2, 12, 8); g.fillStyle(0xf3f0e6).fillRect(2, 3, 8, 2); g.fillStyle(0x5a6070).fillRect(3, 6, 2, 2); g.fillStyle(0x5a6070).fillRect(7, 6, 2, 2); });
    mk('item-ticket', 12, 12, g => { g.fillStyle(0xf3f0e6).fillRect(0, 2, 12, 8); g.fillStyle(0xd6334b).fillRect(0, 2, 3, 8); g.fillStyle(0x8a90a3).fillRect(5, 4, 5, 1); g.fillStyle(0x8a90a3).fillRect(5, 6, 4, 1); });
    mk('item-coins', 12, 12, g => { g.fillStyle(0xe7bf55).fillCircle(4, 7, 3); g.fillStyle(0xe7bf55).fillCircle(8, 5, 3); g.fillStyle(0xa8822a).fillRect(3, 6, 2, 2); g.fillStyle(0xa8822a).fillRect(7, 4, 2, 2); });
    mk('item-coffee', 12, 12, g => { g.fillStyle(0x5a3a22).fillRect(3, 1, 6, 10); g.fillStyle(0xc0c6d0).fillRect(3, 1, 6, 2); g.fillStyle(0xf3f0e6).fillRect(4, 5, 4, 3); });
    mk('item-idcard', 12, 12, g => { g.fillStyle(0xf3f0e6).fillRect(1, 1, 10, 10); g.fillStyle(0x3a72b5).fillRect(2, 2, 4, 5); g.fillStyle(0x8a90a3).fillRect(7, 3, 3, 1); g.fillStyle(0x8a90a3).fillRect(7, 6, 3, 1); g.fillStyle(0xd6334b).fillRect(2, 8, 4, 2); });
    mk('item-bosscoat', 12, 12, g => { g.fillStyle(0x3b404c).fillRect(2, 1, 8, 11); g.fillStyle(0xf3f0e6).fillRect(5, 1, 2, 5); g.fillStyle(0xd6334b).fillRect(5, 3, 2, 3); });
    mk('item-archivekey', 12, 12, g => { g.fillStyle(0xe7bf55).fillCircle(4, 4, 3); g.fillStyle(0x0b0c11).fillRect(3, 3, 2, 2); g.fillStyle(0xe7bf55).fillRect(6, 4, 5, 2); g.fillRect(9, 6, 2, 3); });
    mk('item-cert', 12, 12, g => { g.fillStyle(0xf3f0e6).fillRect(1, 0, 10, 12); g.fillStyle(0x3d5c4a).fillRect(3, 2, 6, 1); g.fillStyle(0x8a90a3).fillRect(3, 5, 6, 1); g.fillStyle(0xd6334b).fillCircle(8, 9, 2); });
    // 光暈：平滑的放射漸層，用線性過濾放大（不會變成一格一格的方塊）
    if (!this.textures.exists('glow')) {
      const gt = this.textures.createCanvas('glow', 32, 32)!;
      const gc = gt.getContext(), gr = gc.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,224,138,0.55)'); gr.addColorStop(0.45, 'rgba(255,224,138,0.22)'); gr.addColorStop(1, 'rgba(255,224,138,0)');
      gc.fillStyle = gr; gc.fillRect(0, 0, 32, 32);
      gt.refresh();
      gt.setFilter(Phaser.Textures.FilterMode.LINEAR);
      (gt.customData as any).scale = 1;
    }

    // 有存檔就從存檔點繼續（網址加 ?reset 可從頭開始）。
    // 開發模式（npm run dev）可以用 ?scene=Home 直接跳到某個場景；正式版沒有這些捷徑
    const params = new URLSearchParams(location.search);
    const forced = import.meta.env.DEV ? params.get('scene') : null;
    // 開發用參數只生效一次：用完從網址拿掉，否則 F5 會每次被 ?scene／?ch 強制跳走，看起來像進度丟失
    if (import.meta.env.DEV && (params.has('scene') || params.has('ch'))) {
      const rest = new URLSearchParams(location.search); rest.delete('scene'); rest.delete('ch');
      history.replaceState(null, '', location.pathname + (rest.toString() ? '?' + rest : '') + location.hash);
    }
    // 開發用：?ch=2 直接從第二科開始（把序幕和第一科標成完成）
    if (import.meta.env.DEV && params.get('ch') === '2') ['prologue', 'ch1.intro', 'ch1.drawer', 'ch1.memory', 'ch1'].forEach(markDone);
    // 開發用：?ch=5 直接從第五科分岔開始（前四科全部標成完成，帶上序幕的號碼牌）
    if (import.meta.env.DEV && params.get('ch') === '5') {
      ['prologue', 'pro.ticket', 'pro.stamp', 'ch1.remote', 'ch1.intro', 'ch1.drawer', 'ch1.memory', 'ch1', 'ch2', 'ch3', 'ch4'].forEach(markDone);
      setFlag('name', getFlag<string>('name') ?? '阿兵');
      this.scene.start('Fork');
      return;
    }
    this.scene.start(forced && this.scene.get(forced) ? forced : getCheckpoint() ?? 'Entry');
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

  // 用程式美術畫的角色（目前只有小記）：同一張圖填滿所有格子，顯示倍率 0.5
  private sheetFromDrawer(s: CharSheet, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const n = s.framesPerDir;
    const tex = this.textures.createCanvas(s.key, w * n, h * DIRS.length)!;
    const ctx = tex.getContext();
    for (let row = 0; row < DIRS.length; row++)
      for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(i * w, row * h); draw(ctx); ctx.restore(); }
    tex.refresh();
    for (let row = 0; row < DIRS.length; row++)
      for (let i = 0; i < n; i++) tex.add(row * n + i, 0, i * w, row * h, w, h);
    s.frameWidth = w; s.frameHeight = h; s.scale = ART_SCALE;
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
