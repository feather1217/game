// 序幕・入境大廳的程式美術（擁有者的手繪圖到位前用）。
// 全部以「兩倍精細度」畫：960×540 的底圖、物件尺寸是遊戲尺寸的 2 倍，顯示時縮成 0.5，
// 和主角（48×64 → 遊戲裡 32 高）的像素粗細一致。
// 只用整數座標的 fillRect，不用漸層與反鋸齒，維持像素感。
// 要換成手繪圖：在 data/art.ts 的 ART 填同一個 key，這裡就不會畫。

export type C = CanvasRenderingContext2D;

export interface ArtDef { w: number; h: number; draw: (c: C) => void }

// ── 調色盤（冷白藍公家機關）──
export const P = {
  ink: '#1b1f29', line: '#2b3140',
  wallHi: '#e6eaf0', wall: '#d3d9e2', wallLo: '#bcc4cf', ceil: '#9aa3b2',
  wain: '#7f8ca3', wainLo: '#68758c', trim: '#4a5468', base: '#363d4f',
  floorA: '#c7ced8', floorB: '#bac2cd', grout: '#a7b0bd', speck: '#b0b8c4', reflect: '#dfe4ea',
  cap: '#4a5468', capHi: '#5f6a80',
  navy: '#26324d', navyHi: '#34446a', gold: '#e7bf55', goldLo: '#a8822a',
  red: '#d6334b', redHi: '#ef5a6e', redLo: '#8e2230', white: '#f3f0e6', paper: '#fbfaf5',
  yellow: '#e8c547', yellowLo: '#b89a2c', green: '#5fd38a', greenLo: '#2f8a52',
  sky1: '#a9dcf5', sky2: '#c9ebfa', sky3: '#e3f5fc', cloud: '#ffffff',
  glass: 'rgba(170,214,240,0.30)', glassLine: 'rgba(255,255,255,0.55)',
  blue: '#3a72b5', blueHi: '#5a92d5', blueLo: '#2a5288', steel: '#5a6070', steelLo: '#3b404c',
  wood: '#6b4a2f', woodHi: '#8a6440', cork: '#c49a62', corkLo: '#a97f4a',
  leaf: '#4f9a5c', leafHi: '#6fbf7a', leafLo: '#2f6a3c', pot: '#b5643c', potLo: '#8a4528',
};

export const r = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// 棋盤格點描（像素風的半透明）
export function dither(c: C, x0: number, y0: number, w: number, h: number, col: string, inside: (x: number, y: number) => boolean = () => true, phase = 0) {
  c.fillStyle = col;
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (((x + y + phase) & 1) === 0 && inside(x, y)) c.fillRect(x, y, 1, 1);
}
export function text(c: C, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'center') {
  c.font = `${size}px "DotGothic16"`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
// 有描邊的方塊（物件外框）
export function box(c: C, x: number, y: number, w: number, h: number, fill: string, hi?: string, lo?: string) {
  r(c, x, y, w, h, P.ink);
  r(c, x + 1, y + 1, w - 2, h - 2, fill);
  if (hi) { r(c, x + 1, y + 1, w - 2, 2, hi); r(c, x + 1, y + 1, 2, h - 2, hi); }
  if (lo) { r(c, x + 1, y + h - 3, w - 2, 2, lo); r(c, x + w - 3, y + 1, 2, h - 2, lo); }
}
// 財產標籤：解碼器啟用謎題的線索（顏色要和 STICKER_COLORS 對得上，數字只在互動台詞裡出現）
export const STICKER_COLORS = { green: '#4fbf6a', red: '#e0414f', blue: '#4a8fe0', yellow: '#f0c93a' };
function sticker(c: C, x: number, y: number, col: string) {
  r(c, x, y, 7, 5, P.ink); r(c, x + 1, y + 1, 5, 3, col); r(c, x + 2, y + 2, 1, 1, '#ffffff');
}

// 固定亂數（每次畫出來都一樣）
export function rng(seed: number) { return () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }

// 世界座標 → 底圖座標（×2）。版面要和 scenes/Entry.ts 的物件位置對得上
export const WALL_BOTTOM = 64;   // 後牆底（遊戲座標），往下是地板
const S = 2;
const LIGHTS = [60, 180, 300, 420];

// ════════ 底圖 960×540 ════════

// 靠牆的漸層陰影：越靠牆越密（點描密度分三段）
function edgeShade(c: C, x: number, y: number, w: number, h: number, dir: 'down' | 'right' | 'left' | 'up') {
  const len = dir === 'down' || dir === 'up' ? h : w;
  for (let i = 0; i < len; i++) {
    const step = i < len / 3 ? 1 : i < (len * 2) / 3 ? 2 : 4; // 每幾排畫一排
    if (i % step) continue;
    const k = dir === 'down' ? y + i : dir === 'up' ? y + h - 1 - i : dir === 'right' ? x + i : x + w - 1 - i;
    if (dir === 'down' || dir === 'up') dither(c, x, k, w, 1, 'rgba(40,46,60,0.55)', undefined, i);
    else dither(c, k, y, 1, h, 'rgba(40,46,60,0.55)', undefined, i);
  }
}

function drawBackground(c: C) {
  const Wd = 960, Hd = 540, wb = WALL_BOTTOM * S;
  const rand = rng(7);
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)];

  // ── 地板：雙色地磚，每塊顏色微微不同＋左上亮邊（立體感）＋磚縫 ──
  const toneA = ['#c7ced8', '#c4cbd5', '#cad1db', '#c6cdd7'];
  const toneB = ['#bac2cd', '#b7bfca', '#bdc5d0', '#b9c1cc'];
  for (let y = wb; y < Hd; y += 32)
    for (let x = 0; x < Wd; x += 32) {
      const a = ((x + y) / 32) % 2 === 0;
      r(c, x, y, 32, 32, pick(a ? toneA : toneB));
      r(c, x + 1, y + 1, 31, 1, a ? '#d4dae2' : '#c8cfd8');
      r(c, x + 1, y + 1, 1, 31, a ? '#d4dae2' : '#c8cfd8');
      r(c, x, y, 32, 1, P.grout); r(c, x, y, 1, 32, P.grout);
    }
  for (let i = 0; i < 700; i++) r(c, Math.floor(rand() * Wd), wb + Math.floor(rand() * (Hd - wb)), 1, 1, P.speck);
  // 刮痕
  for (let i = 0; i < 36; i++) r(c, Math.floor(rand() * Wd), wb + 10 + Math.floor(rand() * (Hd - wb - 30)), 3 + Math.floor(rand() * 5), 1, '#aab2be');
  // 一道小裂痕
  [[612, 404], [614, 406], [615, 407], [617, 409], [618, 411], [620, 412], [621, 414]].forEach(([x, y]) => r(c, x, y, 2, 1, '#9ba4b2'));

  // 日光燈在地上的反光（靠牆一小段、往下漸窄的點描）
  LIGHTS.forEach(lx => {
    const cx = lx * S;
    dither(c, cx - 30, wb + 6, 60, 70, P.reflect, (x, y) => Math.abs(x - cx) < 26 - (y - wb) * 0.36);
  });

  // 窗戶照進來的光（往右下斜的平行四邊形），外圈再一層更淡的
  [[150, 250], [710, 810]].forEach(([x0, x1]) => {
    const inside = (pad: number) => (x: number, y: number) => {
      const t = (y - wb) * 0.65;
      return x >= x0 + t - pad && x <= x1 + t + pad && y < wb + 220 + pad;
    };
    dither(c, x0 - 12, wb, x1 - x0 + 190, 240, 'rgba(255,250,225,0.22)', (x, y) => inside(10)(x, y) && !inside(0)(x, y) && (y & 1) === 0, 1);
    dither(c, x0, wb, x1 - x0 + 160, 230, 'rgba(255,250,225,0.4)', inside(0), 1);
  });

  // ── 等候區地毯：深藍底、金色菱形花邊、上下流蘇、中央大菱形 ──
  [[230, 330], [590, 330]].forEach(([x, y]) => {
    const w = 140, h = 132;
    for (let i = 2; i < w - 2; i += 4) { r(c, x + i, y - 3, 1, 3, '#d8d0b8'); r(c, x + i, y + h, 1, 3, '#d8d0b8'); }
    r(c, x, y, w, h, P.ink);
    r(c, x + 1, y + 1, w - 2, h - 2, P.navy);
    r(c, x + 5, y + 5, w - 10, h - 10, P.navyHi);
    r(c, x + 10, y + 10, w - 20, h - 20, P.navy);
    dither(c, x + 10, y + 10, w - 20, h - 20, '#2d3a58');
    const diamond = (cx: number, cy: number) => { r(c, cx, cy - 1, 1, 3, '#c9a54a'); r(c, cx - 1, cy, 3, 1, '#c9a54a'); };
    for (let i = 10; i < w - 6; i += 10) { diamond(x + i, y + 7); diamond(x + i, y + h - 8); }
    for (let i = 16; i < h - 10; i += 10) { diamond(x + 7, y + i); diamond(x + w - 8, y + i); }
    const cx = x + w / 2, cy = y + h / 2;
    for (let k = 0; k < 14; k++) {
      r(c, cx - k, cy - 14 + k, 1, 1, '#3d4d74'); r(c, cx + k, cy - 14 + k, 1, 1, '#3d4d74');
      r(c, cx - k, cy + 14 - k, 1, 1, '#3d4d74'); r(c, cx + k, cy + 14 - k, 1, 1, '#3d4d74');
    }
  });

  // 門口地墊（條紋）
  r(c, 414, 498, 132, 26, P.ink);
  r(c, 415, 499, 130, 24, P.base);
  for (let y = 503; y < 520; y += 5) r(c, 419, y, 122, 2, P.trim);

  // 地板靠牆的陰影（越靠牆越暗）
  edgeShade(c, 16, wb, Wd - 32, 14, 'down');
  edgeShade(c, 16, wb, 12, Hd - wb - 16, 'right');
  edgeShade(c, Wd - 28, wb, 12, Hd - wb - 16, 'left');
  edgeShade(c, 16, Hd - 28, Wd - 32, 12, 'up');

  // ── 後牆 ──
  r(c, 0, 0, Wd, wb, P.wall);
  for (let x = 0; x < Wd; x += 16) r(c, x, 12, 8, 80, '#d8dee6');          // 細直紋壁紙
  r(c, 0, 0, Wd, 6, P.ceil);
  r(c, 0, 6, Wd, 2, P.wallHi); r(c, 0, 8, Wd, 3, P.wallLo); r(c, 0, 11, Wd, 1, '#aab2be'); // 天花板線板
  // 護牆板：頂部壓條＋一塊塊凸起的面板
  r(c, 0, 90, Wd, 2, P.wallHi); r(c, 0, 92, Wd, 3, P.trim);
  r(c, 0, 95, Wd, wb - 95 - 8, P.wain);
  for (let x = 0; x < Wd; x += 64) {
    r(c, x + 6, 99, 52, 18, P.wainLo);
    r(c, x + 7, 100, 50, 16, P.wain);
    r(c, x + 7, 100, 50, 1, '#97a3b8'); r(c, x + 7, 100, 1, 16, '#97a3b8');
  }
  r(c, 0, wb - 8, Wd, 8, P.base);
  r(c, 0, wb - 8, Wd, 1, '#5a6478');

  // 日光燈：燈座＋燈管＋牆上兩層光暈
  LIGHTS.forEach(lx => {
    const cx = lx * S;
    dither(c, cx - 70, 12, 140, 60, P.wallHi, (x, y) => Math.abs(x - cx) < 66 - (y - 12) * 1.0 && (y & 1) === 0);
    dither(c, cx - 50, 12, 100, 34, P.wallHi, (x, y) => Math.abs(x - cx) < 48 - (y - 12) * 1.3);
    r(c, cx - 37, 5, 74, 8, P.ink);
    r(c, cx - 36, 6, 72, 6, P.steel);
    r(c, cx - 34, 8, 68, 3, '#ffffff');
    r(c, cx - 34, 11, 68, 1, '#cfd8e4');
  });

  // 窗戶：窗框有厚度、藍天＋雲＋遠方城市、百葉窗＋拉繩、窗台與陰影
  [[150, 250], [710, 810]].forEach(([x0, x1], wi) => {
    const w = x1 - x0;
    r(c, x0 - 6, 16, w + 12, 76, P.ink);
    r(c, x0 - 5, 17, w + 10, 74, P.trim);
    r(c, x0 - 5, 17, w + 10, 1, '#6a7590');
    r(c, x0, 22, w, 24, P.sky1); r(c, x0, 46, w, 20, P.sky2); r(c, x0, 66, w, 20, P.sky3);
    r(c, x0 + 14, 32, 22, 6, P.cloud); r(c, x0 + 20, 28, 12, 4, P.cloud);
    r(c, x0 + w - 40, 50, 26, 5, P.cloud); r(c, x0 + w - 34, 46, 14, 4, P.cloud);
    // 遠方城市（兩層，近的那層有窗戶亮點）
    const city = rng(31 + wi);
    for (let x = x0; x < x1;) {
      const bw = 8 + Math.floor(city() * 12), bh = 10 + Math.floor(city() * 22);
      r(c, x, 86 - bh, Math.min(bw, x1 - x), bh, '#a4c8de');
      x += bw + 1;
    }
    for (let x = x0 + 4; x < x1;) {
      const bw = 10 + Math.floor(city() * 14), bh = 6 + Math.floor(city() * 16), ww = Math.min(bw, x1 - x);
      r(c, x, 86 - bh, ww, bh, '#8db6d0');
      for (let yy = 86 - bh + 3; yy < 84; yy += 4) for (let xx = x + 2; xx < x + ww - 1; xx += 3) r(c, xx, yy, 1, 1, '#d3ebf7');
      x += bw + 6;
    }
    // 玻璃內側陰影
    r(c, x0, 22, w, 2, '#8fb8d4'); r(c, x0, 22, 2, 64, '#8fb8d4');
    // 百葉窗
    for (let y = 26; y < 86; y += 6) dither(c, x0, y, w, 1, '#eef3f7');
    r(c, x0, 22, w, 4, '#e3e9ef'); r(c, x0, 25, w, 1, '#b9c3cf');
    r(c, x0 + w / 2 - 1, 22, 2, 64, P.trim);
    // 拉繩
    r(c, x0 + w - 8, 26, 1, 40, '#f3f0e6'); r(c, x0 + w - 9, 66, 3, 4, '#f3f0e6');
    // 窗台＋下方陰影
    r(c, x0 - 10, 88, w + 20, 6, P.ink); r(c, x0 - 9, 88, w + 18, 4, P.wallHi); r(c, x0 - 9, 92, w + 18, 1, P.wallLo);
    dither(c, x0 - 8, 94, w + 16, 3, 'rgba(60,70,90,0.45)');
  });

  // 局名招牌＋上方的小投射燈
  r(c, 476, 2, 8, 6, P.steel); r(c, 478, 8, 4, 2, '#ffffff');
  dither(c, 400, 10, 160, 8, 'rgba(255,250,225,0.5)', (x, y) => Math.abs(x - 480) < 12 + (y - 10) * 9);
  box(c, 380, 10, 200, 40, P.navy, P.navyHi);
  r(c, 384, 14, 192, 1, P.gold); r(c, 384, 45, 192, 1, P.gold);
  r(c, 384, 15, 1, 30, P.goldLo); r(c, 575, 15, 1, 30, P.goldLo);
  text(c, '退伍輔導局', 480, 30, 32, P.gold);

  // 叫號看板（數字由 Entry.ts 用文字疊上去，抽號後會變）
  box(c, 436, 50, 88, 22, '#0d0f14');
  r(c, 436, 50, 88, 1, P.redLo);
  dither(c, 438, 52, 84, 18, '#1a1014');

  // 牆上公告兩張（有影子、圖釘、右下角捲起來一點）
  ([[290, '公告'], [626, '禁止']] as [number, string][]).forEach(([px, head]) => {
    dither(c, px + 2, 26, 44, 64, 'rgba(60,70,90,0.35)');
    box(c, px, 24, 44, 64, P.paper);
    r(c, px + 1, 25, 42, 14, P.red); text(c, head, px + 22, 32, 12, P.white);
    r(c, px + 20, 22, 4, 4, P.redLo);
    r(c, px + 38, 82, 5, 5, '#dcd8cc'); r(c, px + 38, 86, 5, 1, P.ink);
  });
  text(c, '本局', 312, 49, 12, P.ink); text(c, '不予', 312, 65, 12, P.ink); text(c, '置評', 312, 81, 12, P.ink);
  // 圖示：一個人躺著＋紅色叉叉
  r(c, 634, 62, 26, 4, P.ink); r(c, 656, 58, 6, 6, P.ink);
  for (let i = 0; i < 18; i++) { r(c, 639 + i, 47 + i, 2, 2, P.red); r(c, 656 - i, 47 + i, 2, 2, P.red); }
  text(c, '躺臥', 648, 79, 12, P.ink);

  // 解碼器正上方的分機牌：隱晦地叫他開 F12（看起來就是一般公家機關的分機號碼）
  box(c, 658, 97, 52, 24, P.paper);
  r(c, 659, 98, 50, 2, P.navy);
  text(c, '資訊室', 684, 106, 10, P.ink);
  text(c, '分機 F12', 684, 115, 10, P.navy);

  // 左上角監視器（本局已記錄在案）
  r(c, 22, 12, 4, 10, P.steelLo);
  r(c, 24, 18, 26, 12, P.ink); r(c, 25, 19, 24, 10, '#dfe4ea'); r(c, 25, 27, 24, 2, '#aab2be');
  r(c, 46, 21, 6, 6, P.ink); r(c, 47, 22, 4, 4, '#3a4d6b'); r(c, 48, 23, 1, 1, '#9ad0ff');
  r(c, 28, 21, 2, 2, P.red);

  // 右上角分離式冷氣
  r(c, 836, 14, 92, 30, P.ink);
  r(c, 837, 15, 90, 28, '#eef1f4'); r(c, 837, 15, 90, 2, '#ffffff');
  r(c, 841, 33, 82, 7, '#c9d0da');
  for (let x = 843; x < 921; x += 4) r(c, x, 34, 2, 5, '#aab2be');
  r(c, 915, 20, 3, 2, P.green);
  dither(c, 838, 44, 88, 3, 'rgba(60,70,90,0.4)');

  // 抽號機左邊的滅火器（掛在護牆板上）
  r(c, 226, 100, 18, 3, P.steelLo);
  r(c, 229, 102, 12, 22, P.ink); r(c, 230, 104, 10, 19, '#d6334b'); r(c, 230, 104, 2, 19, '#ef5a6e');
  r(c, 231, 98, 8, 5, P.ink); r(c, 232, 99, 6, 3, '#aab2be');
  r(c, 240, 101, 4, 2, P.ink); r(c, 243, 101, 1, 12, P.ink);
  r(c, 231, 110, 8, 5, '#f3f0e6'); r(c, 232, 112, 6, 1, P.red);

  // 插座
  r(c, 96, 104, 8, 10, P.wallHi); r(c, 98, 107, 1, 3, P.ink); r(c, 101, 107, 1, 3, P.ink);
  r(c, 860, 104, 8, 10, P.wallHi); r(c, 862, 107, 1, 3, P.ink); r(c, 865, 107, 1, 3, P.ink);

  // ── 左右牆與下牆（俯視只看到牆頂）──
  r(c, 0, 0, 16, Hd, P.cap); r(c, 14, 0, 2, Hd, P.capHi); r(c, 2, 0, 1, Hd, '#3e475a');
  r(c, Wd - 16, 0, 16, Hd, P.cap); r(c, Wd - 16, 0, 2, Hd, P.capHi); r(c, Wd - 3, 0, 1, Hd, '#3e475a');
  r(c, 0, Hd - 16, Wd, 16, P.cap); r(c, 0, Hd - 16, Wd, 2, P.capHi); r(c, 0, Hd - 3, Wd, 1, '#3e475a');
}

// ════════ 物件（尺寸皆為兩倍精細度）════════
// 每個物件：1px 黑描邊、左上亮面、右下暗面，加上小細節。尺寸不要改（Entry.ts 的擺放與碰撞照這個算）

// 方塊三色立體（亮面／本色／暗面），不含描邊
export function bevel(c: C, x: number, y: number, w: number, h: number, base: string, hi: string, lo: string) {
  r(c, x, y, w, h, base);
  r(c, x, y, w, 1, hi); r(c, x, y, 1, h, hi);
  r(c, x, y + h - 1, w, 1, lo); r(c, x + w - 1, y, 1, h, lo);
}

// 一排櫃台：左第六（暫停服務）、中第七（受理中，沒有玻璃）、右第八（暫停服務）。小記站在中間後面
function drawCounter(c: C) {
  const w = 320;
  // 玻璃隔板（中間那格是開口）：淡藍玻璃＋兩道斜反光＋下緣的通話孔
  [[6, 100], [216, 98]].forEach(([x, ww]) => {
    c.fillStyle = P.glass; c.fillRect(x, 4, ww, 44);
    for (let i = 0; i < 16; i++) { r(c, x + 12 + i, 42 - i * 2, 2, 2, P.glassLine); r(c, x + 22 + i, 42 - i * 2, 1, 2, P.glassLine); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, 4, ww, 2);
    r(c, x + ww / 2 - 12, 40, 24, 6, 'rgba(27,31,41,0.35)');
    for (let i = 0; i < 5; i++) r(c, x + ww / 2 - 9 + i * 4, 42, 2, 2, 'rgba(255,255,255,0.4)');
  });
  // 上橫桿與立柱（金屬）
  r(c, 0, 0, w, 5, P.ink); r(c, 1, 1, w - 2, 3, '#6a7590'); r(c, 1, 1, w - 2, 1, '#8a94ab');
  [0, 106, 210, 314].forEach(x => { r(c, x, 0, 6, 50, P.ink); r(c, x + 1, 1, 4, 48, '#5a6478'); r(c, x + 1, 1, 1, 48, '#7a849a'); });
  // 暫停服務立牌（壓克力＋底座）
  [[22, 28], [236, 28]].forEach(([x, y]) => {
    r(c, x + 26, y + 18, 18, 3, P.ink); r(c, x + 27, y + 18, 16, 2, '#8a94ab');
    box(c, x, y, 70, 19, P.white);
    r(c, x + 1, y + 1, 68, 1, '#ffffff');
    text(c, '暫停服務', x + 35, y + 10, 12, P.red);
  });
  // 桌面（淺色美耐板＋前緣）
  r(c, 0, 48, w, 13, P.ink);
  r(c, 1, 49, w - 2, 6, '#e3e7ec'); r(c, 1, 49, w - 2, 1, '#ffffff');
  r(c, 1, 55, w - 2, 5, '#aab3c0'); r(c, 1, 59, w - 2, 1, '#8a94a6');
  // 第七櫃台桌上：公文盒、印台＋印章、筆筒、服務鈴
  box(c, 116, 40, 22, 10, '#d8cfb8'); r(c, 118, 37, 18, 4, P.paper); r(c, 119, 38, 16, 1, '#c9c3b2');
  r(c, 142, 44, 12, 6, P.ink); r(c, 143, 45, 10, 4, '#3a2a40');                     // 印台
  r(c, 156, 37, 8, 13, P.ink); r(c, 157, 41, 6, 8, P.wood); r(c, 157, 38, 6, 3, P.woodHi); r(c, 157, 48, 6, 1, P.red); // 印章
  r(c, 170, 39, 10, 11, P.ink); r(c, 171, 40, 8, 9, P.steel); r(c, 171, 40, 1, 9, '#7a8090');
  r(c, 172, 32, 1, 8, P.blue); r(c, 175, 31, 1, 9, P.red); r(c, 177, 33, 1, 7, P.ink); r(c, 175, 30, 1, 1, '#ffffff');
  r(c, 190, 46, 14, 4, P.ink); r(c, 191, 46, 12, 3, P.goldLo);                     // 服務鈴
  r(c, 192, 41, 10, 6, P.ink); r(c, 193, 42, 8, 4, P.gold); r(c, 194, 42, 3, 1, '#fff1b8'); r(c, 196, 39, 2, 3, P.ink);
  // 正面面板：直線溝紋、踢腳板、櫃台號碼牌
  r(c, 0, 61, w, 39, P.ink);
  r(c, 1, 61, w - 2, 32, '#4d5a73'); r(c, 1, 61, w - 2, 1, '#6a7894');
  for (let x = 12; x < w; x += 14) r(c, x, 63, 1, 29, '#43506a');
  r(c, 1, 93, w - 2, 6, '#2f374a'); r(c, 1, 93, w - 2, 1, '#3e4860');
  [106, 212].forEach(x => { r(c, x, 61, 2, 38, P.ink); r(c, x + 2, 61, 1, 38, '#5d6b86'); });
  ([[53, '6', false], [160, '7', true], [266, '8', false]] as [number, string, boolean][]).forEach(([x, n, on]) => {
    r(c, x - 28, 66, 56, 22, P.ink);
    bevel(c, x - 27, 67, 54, 20, on ? P.navy : '#3b4558', on ? P.navyHi : '#4a556a', on ? '#1a2238' : '#2b3345');
    if (on) { r(c, x - 25, 69, 50, 1, P.goldLo); r(c, x - 25, 84, 50, 1, P.goldLo); }
    text(c, '第' + n + '櫃台', x, 77, 12, on ? P.gold : '#8a93a8');
    // 燈號：亮綠＝受理中，其他暗灰
    r(c, x - 7, 89, 14, 3, P.ink); r(c, x - 6, 89, 12, 2, on ? P.green : '#4a5060');
    if (on) r(c, x - 6, 89, 4, 1, '#c8f5d8');
  });
}

function drawTicketMachine(c: C) {
  // 頂牌（支架＋白底紅字）
  r(c, 16, 14, 4, 4, P.steelLo);
  box(c, 2, 0, 32, 16, P.white); r(c, 3, 1, 30, 1, '#ffffff'); r(c, 3, 13, 30, 2, '#dcd8cc');
  text(c, '抽號', 18, 8, 12, P.red);
  // 機身
  r(c, 1, 17, 34, 43, P.ink);
  bevel(c, 2, 18, 32, 41, '#c23a48', P.redHi, P.redLo);
  r(c, 3, 19, 2, 39, '#d84a58');
  // 螢幕（紅色 LED 數字）
  r(c, 6, 21, 24, 12, P.ink); r(c, 7, 22, 22, 10, '#140a0d');
  // 3×5 點陣字「A001」
  ['010101111101101', '111101101101111', '111101101101111', '010110010010111'].forEach((g, j) => {
    for (let i = 0; i < 15; i++) if (g[i] === '1') r(c, 9 + j * 5 + (i % 3), 24 + Math.floor(i / 3), 1, 1, '#ff5a6a');
  });
  dither(c, 7, 22, 22, 10, 'rgba(255,90,106,0.15)');
  // 大按鈕（綠色、有外框）
  r(c, 12, 35, 12, 9, P.ink); r(c, 13, 36, 10, 7, '#8a94ab');
  r(c, 14, 37, 8, 5, P.green); r(c, 14, 37, 4, 1, '#c8f5d8'); r(c, 14, 41, 8, 1, P.greenLo);
  // 喇叭孔
  for (let i = 0; i < 3; i++) r(c, 27, 36 + i * 3, 3, 1, P.redLo);
  // 出票口＋露出一半的號碼牌
  r(c, 7, 47, 22, 4, P.ink); r(c, 8, 48, 20, 2, '#3a1018');
  r(c, 11, 49, 14, 8, P.ink); r(c, 12, 49, 12, 7, P.white); r(c, 14, 51, 8, 1, '#8a90a3'); r(c, 14, 53, 5, 1, '#8a90a3');
  // 底座
  r(c, 0, 58, 36, 6, P.ink); r(c, 1, 59, 34, 4, P.steelLo); r(c, 1, 59, 34, 1, P.steel);
}

function drawDecoder(c: C) {
  // 機身
  r(c, 0, 0, 60, 52, P.ink);
  bevel(c, 1, 1, 58, 50, '#3a4150', '#525c72', '#262b36');
  // 名牌
  r(c, 4, 2, 52, 10, '#1f242e'); r(c, 4, 11, 52, 1, '#4f586c');
  text(c, '公用解碼器', 30, 7, 10, '#cfd3e0');
  // 螢幕外框（往內凹）
  r(c, 5, 13, 50, 24, '#262b36'); r(c, 5, 13, 50, 1, '#1a1e26'); r(c, 5, 36, 50, 1, '#525c72');
  r(c, 7, 15, 46, 20, '#0d1016');
  for (let y = 15; y < 35; y += 2) dither(c, 7, y, 46, 1, '#13201a');
  // 燈號槽（Entry.ts 疊上紅／綠燈）
  r(c, 8, 16, 44, 4, '#06080b');
  // 螢幕上的四個色塊＋四格空白：啟用碼的顏色順序（綠紅藍黃）
  [STICKER_COLORS.green, STICKER_COLORS.red, STICKER_COLORS.blue, STICKER_COLORS.yellow].forEach((col, i) => {
    r(c, 10 + i * 11, 22, 8, 6, col);
    r(c, 10 + i * 11, 22, 8, 1, 'rgba(255,255,255,0.5)');
    r(c, 11 + i * 11, 31, 6, 1, '#cfd3e0');
  });
  r(c, 8, 16, 1, 18, 'rgba(255,255,255,0.08)');
  // 鍵盤
  r(c, 5, 38, 50, 10, P.ink); r(c, 6, 39, 48, 8, P.steel);
  for (let x = 8; x < 52; x += 4) { r(c, x, 40, 3, 2, '#dfe3ea'); r(c, x + 1, 43, 3, 2, '#dfe3ea'); }
  r(c, 18, 45, 22, 1, '#dfe3ea');
  // 側邊散熱孔
  for (let y = 16; y < 34; y += 3) { r(c, 2, y, 2, 1, '#1f242e'); r(c, 56, y, 2, 1, '#1f242e'); }
  // 底座
  r(c, 0, 50, 60, 6, P.ink); r(c, 2, 51, 56, 4, '#262b36'); r(c, 2, 51, 56, 1, '#3a4150');
}

function drawBench(c: C) {
  // 三張連在一起的塑膠椅：椅背、椅面有弧度亮面
  for (let i = 0; i < 3; i++) {
    const x = 2 + i * 31;
    r(c, x, 0, 28, 12, P.ink);
    bevel(c, x + 1, 1, 26, 10, P.blue, P.blueHi, P.blueLo);
    r(c, x + 4, 3, 20, 2, '#6aa2e2');
    r(c, x, 11, 28, 9, P.ink);
    bevel(c, x + 1, 12, 26, 7, P.blueHi, '#8abef0', P.blue);
    r(c, x + 3, 13, 22, 1, '#a8d0f5');
  }
  // 金屬橫樑與腳
  r(c, 0, 19, 96, 4, P.ink); r(c, 1, 20, 94, 2, P.steel); r(c, 1, 20, 94, 1, '#8a90a3');
  [6, 46, 86].forEach(x => { r(c, x, 22, 4, 6, P.ink); r(c, x + 1, 22, 2, 5, P.steelLo); r(c, x - 1, 27, 6, 1, P.ink); });
}

function drawDoor(c: C) {
  r(c, 0, 0, 112, 24, P.ink);
  // 上方綠色出口燈條
  r(c, 2, 2, 108, 4, P.green); r(c, 2, 2, 108, 1, '#c8f5d8'); r(c, 2, 5, 108, 1, P.greenLo);
  // 兩片自動玻璃門：金屬框、玻璃、反光、門把
  [[3, 51], [58, 51]].forEach(([x, w], i) => {
    r(c, x, 7, w, 15, '#5a6478'); r(c, x, 7, w, 1, '#7a849a');
    c.fillStyle = 'rgba(160,205,232,0.8)'; c.fillRect(x + 3, 9, w - 6, 11);
    r(c, x + 3, 9, w - 6, 1, 'rgba(255,255,255,0.5)');
    for (let k = 0; k < 9; k++) { r(c, x + 8 + k, 18 - k, 1, 1, P.glassLine); r(c, x + 13 + k, 18 - k, 1, 1, P.glassLine); }
    r(c, i === 0 ? x + w - 6 : x + 3, 12, 3, 5, P.ink); r(c, i === 0 ? x + w - 5 : x + 4, 13, 1, 3, '#aab2be');
  });
  r(c, 54, 7, 4, 15, P.ink);
  // 地上的軌道
  r(c, 2, 22, 108, 1, '#8a94a6');
}

function drawVending(c: C) {
  r(c, 0, 0, 48, 76, P.ink);
  bevel(c, 1, 1, 46, 74, '#2f5f9a', '#4a7fc0', '#1d4272');
  r(c, 2, 2, 2, 72, '#3d70ad');
  // 發光招牌
  r(c, 3, 3, 42, 15, P.ink); r(c, 4, 4, 40, 13, P.white); r(c, 4, 4, 40, 1, '#ffffff');
  dither(c, 4, 13, 40, 4, 'rgba(58,114,181,0.25)');
  text(c, '飲料', 24, 10, 12, P.blue);
  // 展示窗：三層架子、罐子、價格標
  r(c, 4, 20, 31, 40, P.ink); r(c, 5, 21, 29, 38, '#0d1016');
  const cans = ['#d6334b', '#ffe08a', '#5fd38a', '#f3f0e6', '#7fd4ff', '#ff9a3c', '#c58aff'];
  for (let row = 0; row < 3; row++) {
    const y = 23 + row * 12;
    for (let i = 0; i < 4; i++) {
      const col = cans[(row * 4 + i * 3) % cans.length], x = 7 + i * 7;
      r(c, x, y, 5, 8, col); r(c, x, y, 5, 1, '#ffffff'); r(c, x + 4, y + 1, 1, 7, 'rgba(0,0,0,0.25)'); r(c, x + 1, y + 3, 3, 2, 'rgba(255,255,255,0.35)');
    }
    r(c, 5, y + 9, 29, 1, '#3a4150');
    for (let i = 0; i < 4; i++) r(c, 7 + i * 7, y + 10, 4, 1, '#ffe08a');
  }
  dither(c, 5, 21, 29, 38, 'rgba(255,255,255,0.16)', (x, y) => x - y > -30 && x - y < -20);
  // 右側操作區：投幣口、紙鈔口、選擇鈕
  r(c, 37, 21, 8, 37, '#24508a');
  r(c, 38, 22, 6, 7, P.ink); r(c, 40, 23, 2, 5, '#8a90a3');
  r(c, 38, 30, 6, 3, P.ink); r(c, 39, 31, 4, 1, '#5fd38a');
  for (let i = 0; i < 4; i++) { r(c, 38, 35 + i * 5, 6, 4, P.ink); r(c, 39, 36 + i * 5, 4, 2, i === 0 ? P.red : '#dfe3ea'); }
  // 取物口
  r(c, 5, 62, 29, 9, P.ink); r(c, 6, 63, 27, 7, '#1a1e26'); r(c, 6, 63, 27, 2, '#3a4150');
  sticker(c, 37, 56, STICKER_COLORS.red);
}

function drawBulletin(c: C) {
  // 木框（有立體）＋軟木板
  r(c, 0, 0, 72, 44, P.ink);
  bevel(c, 1, 1, 70, 42, P.wood, P.woodHi, '#4a321f');
  r(c, 4, 4, 64, 36, P.ink); r(c, 5, 5, 62, 34, P.cork);
  dither(c, 5, 5, 62, 34, P.corkLo, (x, y) => (x * 7 + y * 3) % 5 === 0);
  // 紙張：公文、便利貼、照片、可撕的電話小傳單
  box(c, 8, 8, 18, 22, P.paper); r(c, 10, 11, 14, 2, P.navy); [15, 18, 21, 24].forEach(y => r(c, 10, y, 13, 1, '#8a90a3'));
  box(c, 30, 6, 16, 14, '#ffe08a'); r(c, 32, 10, 10, 1, '#b89a2c'); r(c, 32, 13, 7, 1, '#b89a2c');
  box(c, 50, 8, 16, 26, P.paper); r(c, 51, 9, 14, 5, P.red); r(c, 53, 17, 10, 1, '#8a90a3'); r(c, 53, 20, 10, 1, '#8a90a3');
  for (let x = 51; x < 65; x += 3) r(c, x, 26, 1, 7, '#c9c3b2');                    // 撕條
  box(c, 28, 23, 20, 15, P.white); r(c, 30, 25, 16, 11, '#9ad0ff'); r(c, 30, 31, 16, 5, '#5fae6a'); r(c, 41, 27, 3, 3, '#ffe08a'); // 照片
  // 圖釘（帶反光）
  [[16, 7], [37, 5], [57, 7], [37, 22]].forEach(([x, y]) => { r(c, x, y, 3, 3, P.red); r(c, x, y, 1, 1, '#ff9aa8'); });
  sticker(c, 60, 36, STICKER_COLORS.green);
}

function drawSuggestBox(c: C) {
  // 箱子（上蓋、投入口金屬片、名牌、鎖）
  r(c, 0, 0, 32, 34, P.ink);
  bevel(c, 1, 1, 30, 32, '#c23a48', P.redHi, P.redLo);
  r(c, 1, 1, 30, 4, '#d84a58'); r(c, 1, 5, 30, 1, P.redLo);
  r(c, 5, 7, 22, 5, P.ink); r(c, 6, 8, 20, 3, '#aab2be'); r(c, 8, 9, 16, 1, P.ink);
  box(c, 4, 14, 24, 15, P.white); r(c, 5, 15, 22, 1, '#ffffff');
  text(c, '意見', 16, 22, 12, P.red);
  r(c, 14, 30, 4, 3, P.ink); r(c, 15, 30, 2, 2, P.gold);
  // 支柱＋底座
  r(c, 13, 34, 6, 12, P.ink); r(c, 14, 34, 4, 12, P.steel); r(c, 14, 34, 1, 12, '#8a90a3');
  r(c, 5, 46, 22, 6, P.ink); r(c, 6, 47, 20, 4, P.steel); r(c, 6, 47, 20, 1, '#8a90a3');
}

export function drawPlant(c: C) {
  const blob = (cx: number, cy: number, rad: number, col: string) => {
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++)
        if (x * x + y * y <= rad * rad) r(c, cx + x, cy + y, 1, 1, col);
  };
  // 外輪廓（深）→ 葉團（中）→ 受光面（亮）
  ([[16, 8, 8], [7, 15, 8], [25, 14, 8], [16, 19, 9], [10, 23, 7], [22, 24, 7]] as [number, number, number][]).forEach(([x, y, rr]) => blob(x, y, rr, P.ink));
  ([[16, 8, 7], [7, 15, 7], [25, 14, 7], [16, 19, 8], [10, 23, 6], [22, 24, 6]] as [number, number, number][]).forEach(([x, y, rr], i) => blob(x, y, rr, i > 3 ? P.leafLo : P.leaf));
  ([[14, 6, 3], [6, 13, 3], [23, 11, 3], [15, 16, 3]] as [number, number, number][]).forEach(([x, y, rr]) => blob(x, y, rr, P.leafHi));
  [[15, 4], [5, 12], [22, 9], [13, 14]].forEach(([x, y]) => r(c, x, y, 2, 1, '#a8e0b0'));
  // 葉脈
  [[16, 9, 16, 15], [8, 16, 11, 19], [24, 15, 21, 19]].forEach(([x0, y0, x1, y1]) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) r(c, Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1, P.leafLo);
  });
  // 花盆：盆緣、土、盆身、裝飾帶
  r(c, 3, 30, 26, 5, P.ink); r(c, 4, 31, 24, 3, '#c97a50'); r(c, 4, 31, 24, 1, '#e09a70');
  r(c, 6, 30, 20, 1, '#4a3020');
  for (let y = 35; y < 52; y++) {
    const inset = Math.floor((y - 35) / 5);
    r(c, 5 + inset, y, 22 - inset * 2, 1, P.ink);
    if (y < 51) { r(c, 6 + inset, y, 20 - inset * 2, 1, P.pot); r(c, 6 + inset, y, 2, 1, '#c97a50'); r(c, 24 - inset, y, 2, 1, P.potLo); }
  }
  r(c, 7, 41, 18, 2, P.potLo);
}

function drawPhotoBooth(c: C) {
  // 機身
  r(c, 0, 14, 60, 70, P.ink);
  bevel(c, 1, 15, 58, 68, '#e8b33a', '#f5cd62', '#a8781e');
  r(c, 1, 76, 58, 2, '#d6334b');
  // 跑馬燈招牌
  r(c, 2, 0, 56, 18, P.ink); r(c, 3, 1, 54, 16, P.red); r(c, 3, 1, 54, 1, P.redHi);
  for (let x = 5; x < 56; x += 5) { r(c, x, 2, 2, 2, '#fff1b8'); r(c, x, 14, 2, 2, '#fff1b8'); }
  text(c, '大頭貼', 30, 9, 12, P.white);
  // 布簾（皺褶＋亮面）
  r(c, 32, 21, 25, 59, P.ink);
  r(c, 33, 22, 23, 57, '#8a3a5a');
  for (let x = 35; x < 55; x += 4) { r(c, x, 23, 1, 56, '#6a2a44'); r(c, x + 1, 23, 1, 56, '#a24a70'); }
  r(c, 33, 22, 23, 3, '#c0628a'); r(c, 33, 76, 23, 3, '#5a2238');
  // 相機區
  r(c, 5, 23, 23, 17, P.ink); r(c, 6, 24, 21, 15, '#1a1e26');
  r(c, 11, 27, 11, 10, P.ink); r(c, 12, 28, 9, 8, P.steel); r(c, 14, 30, 5, 4, '#2a4a7a'); r(c, 15, 30, 2, 2, '#9ad0ff');
  r(c, 23, 26, 2, 2, P.red);
  // 範例照片
  box(c, 5, 44, 23, 28, P.white);
  ['#ff9aa8', '#9ad0ff', '#ffe08a', '#a8f0c4'].forEach((col, i) => {
    const x = 8 + (i % 2) * 9, y = 47 + Math.floor(i / 2) * 12;
    r(c, x, y, 8, 10, col); r(c, x + 2, y + 2, 4, 4, 'rgba(255,255,255,0.6)'); r(c, x + 1, y + 7, 6, 3, 'rgba(0,0,0,0.12)');
  });
  // 星星裝飾
  [[30, 20], [27, 42]].forEach(([x, y]) => { r(c, x, y - 1, 1, 3, '#fff1b8'); r(c, x - 1, y, 3, 1, '#fff1b8'); });
  r(c, 0, 80, 60, 4, P.ink);
  sticker(c, 12, 74, STICKER_COLORS.blue);
}

function drawTrash(c: C) {
  // 蓋子＋把手
  r(c, 7, 0, 8, 3, P.ink); r(c, 8, 1, 6, 1, '#aab2be');
  r(c, 0, 2, 22, 5, P.ink); r(c, 1, 3, 20, 3, '#7a8090'); r(c, 1, 3, 20, 1, '#9aa1ad');
  // 桶身（往下收窄）＋直條紋＋左亮右暗
  for (let y = 7; y < 28; y++) {
    const inset = Math.floor((y - 7) / 8);
    r(c, 2 + inset, y, 18 - inset * 2, 1, P.ink);
    if (y < 27) {
      r(c, 3 + inset, y, 16 - inset * 2, 1, '#5a6070');
      r(c, 3 + inset, y, 2, 1, '#7a8090'); r(c, 17 - inset, y, 2, 1, '#454b5a');
    }
  }
  [7, 11, 15].forEach(x => r(c, x, 9, 1, 15, '#4a5060'));
  sticker(c, 8, 13, STICKER_COLORS.yellow);
}

// 小記（佔位）：包頭、眼鏡、白襯衫、深藍背心、紅領結、識別證。40×64，只畫正面站姿
export function drawClerk(c: C) {
  const skin = '#f0d2b4', skinLo = '#d8b090', hair = '#3a3f4c', hairHi = '#525a6c';
  r(c, 15, 2, 10, 8, P.ink); r(c, 16, 3, 8, 6, hair); r(c, 17, 3, 4, 2, hairHi);          // 包頭
  r(c, 9, 8, 22, 22, P.ink); r(c, 10, 9, 20, 20, skin);                                    // 臉
  r(c, 10, 9, 20, 7, hair); r(c, 10, 16, 3, 8, hair); r(c, 27, 16, 3, 8, hair); r(c, 13, 10, 6, 2, hairHi);
  r(c, 12, 17, 7, 5, P.ink); r(c, 21, 17, 7, 5, P.ink); r(c, 13, 18, 5, 3, '#cfe8ff'); r(c, 22, 18, 5, 3, '#cfe8ff');
  r(c, 19, 18, 2, 1, P.ink); r(c, 15, 19, 2, 2, P.ink); r(c, 24, 19, 2, 2, P.ink);       // 眼鏡＋眼睛
  r(c, 18, 25, 4, 1, skinLo);                                                              // 面無表情的嘴
  r(c, 17, 29, 6, 3, skinLo);                                                              // 脖子
  r(c, 7, 31, 26, 22, P.ink); r(c, 8, 32, 24, 20, '#f3f0e6');                              // 襯衫
  r(c, 8, 32, 7, 20, P.navy); r(c, 25, 32, 7, 20, P.navy);                                 // 背心
  r(c, 17, 32, 6, 3, P.red); r(c, 19, 35, 2, 2, P.redLo);                                  // 領結
  r(c, 26, 38, 5, 7, P.white); r(c, 26, 38, 5, 2, P.blue);                                 // 識別證
  r(c, 4, 33, 4, 16, P.ink); r(c, 5, 34, 2, 14, P.navy); r(c, 32, 33, 4, 16, P.ink); r(c, 33, 34, 2, 14, P.navy);
  r(c, 9, 52, 22, 6, P.ink); r(c, 10, 52, 20, 5, '#3b4558');                               // 裙子
  r(c, 12, 58, 5, 6, P.ink); r(c, 23, 58, 5, 6, P.ink); r(c, 13, 58, 3, 4, skin); r(c, 24, 58, 3, 4, skin);
}

// 鬧事大叔：地中海、墨鏡、紅 POLO 衫、啤酒肚、腰包、卡其短褲、藍白拖。40×64
function drawUncle(c: C) {
  const skin = '#e8b890', skinLo = '#c89068', hair = '#8a8f9c';
  r(c, 9, 4, 22, 22, P.ink); r(c, 10, 5, 20, 20, skin);                                     // 頭
  r(c, 13, 6, 8, 3, '#f5d0a8');                                                              // 禿頭反光
  r(c, 9, 12, 4, 8, hair); r(c, 27, 12, 4, 8, hair);                                         // 兩側頭髮
  r(c, 11, 13, 18, 5, P.ink); r(c, 12, 14, 7, 3, '#2b3140'); r(c, 21, 14, 7, 3, '#2b3140');  // 墨鏡
  r(c, 13, 14, 2, 1, '#8a90a3'); r(c, 22, 14, 2, 1, '#8a90a3');
  r(c, 15, 21, 10, 2, P.ink); r(c, 16, 22, 8, 1, '#c84040');                                 // 張大嘴巴在嚷嚷
  r(c, 17, 25, 6, 3, skinLo);                                                                // 脖子
  r(c, 5, 27, 30, 22, P.ink); r(c, 6, 28, 28, 20, '#d64545'); r(c, 6, 28, 28, 2, '#e86a6a'); // POLO 衫
  r(c, 17, 28, 6, 5, '#f3f0e6'); r(c, 19, 29, 2, 3, P.ink);                                  // 領口
  r(c, 9, 38, 22, 9, '#c23a3a');                                                             // 啤酒肚
  r(c, 2, 29, 4, 14, P.ink); r(c, 3, 30, 2, 12, skin); r(c, 34, 29, 4, 14, P.ink); r(c, 35, 30, 2, 12, skin); // 手
  r(c, 6, 44, 28, 3, '#5a3a20'); r(c, 22, 42, 9, 7, P.ink); r(c, 23, 43, 7, 5, '#7a5030');   // 腰包
  r(c, 8, 48, 24, 8, P.ink); r(c, 9, 48, 22, 7, '#c8b080');                                  // 卡其短褲
  r(c, 11, 56, 5, 4, skin); r(c, 24, 56, 5, 4, skin);                                        // 小腿
  r(c, 8, 60, 10, 4, P.ink); r(c, 9, 60, 8, 3, '#f3f0e6'); r(c, 9, 60, 8, 1, '#3a72b5');     // 藍白拖
  r(c, 22, 60, 10, 4, P.ink); r(c, 23, 60, 8, 3, '#f3f0e6'); r(c, 23, 60, 8, 1, '#3a72b5');
}

// key → 尺寸與畫法。Boot.ts 會在沒有手繪圖時用這些產生貼圖，並標記顯示倍率 0.5
export const LOBBY_ART: Record<string, ArtDef> = {
  'bg-entry': { w: 960, h: 540, draw: drawBackground },
  counter: { w: 320, h: 100, draw: drawCounter },
  ticketmachine: { w: 36, h: 64, draw: drawTicketMachine },
  decoder: { w: 60, h: 56, draw: drawDecoder },
  bench: { w: 96, h: 28, draw: drawBench },
  door: { w: 112, h: 24, draw: drawDoor },
  vending: { w: 48, h: 76, draw: drawVending },
  board: { w: 72, h: 44, draw: drawBulletin },
  suggestbox: { w: 32, h: 52, draw: drawSuggestBox },
  plant: { w: 32, h: 52, draw: drawPlant },
  photobooth: { w: 60, h: 84, draw: drawPhotoBooth },
  trash: { w: 22, h: 28, draw: drawTrash },
  uncle: { w: 40, h: 64, draw: drawUncle },
};
