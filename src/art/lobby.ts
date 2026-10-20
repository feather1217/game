// 序幕・入境大廳的程式美術（擁有者的手繪圖到位前用）。
// 全部以「兩倍精細度」畫：960×540 的底圖、物件尺寸是遊戲尺寸的 2 倍，顯示時縮成 0.5，
// 和主角（48×64 → 遊戲裡 32 高）的像素粗細一致。
// 只用整數座標的 fillRect，不用漸層與反鋸齒，維持像素感。
// 要換成手繪圖：在 data/art.ts 的 ART 填同一個 key，這裡就不會畫。

type C = CanvasRenderingContext2D;

export interface ArtDef { w: number; h: number; draw: (c: C) => void }

// ── 調色盤（冷白藍公家機關）──
const P = {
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

const r = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// 棋盤格點描（像素風的半透明）
function dither(c: C, x0: number, y0: number, w: number, h: number, col: string, inside: (x: number, y: number) => boolean = () => true, phase = 0) {
  c.fillStyle = col;
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (((x + y + phase) & 1) === 0 && inside(x, y)) c.fillRect(x, y, 1, 1);
}
function text(c: C, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'center') {
  c.font = `${size}px "DotGothic16"`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
// 有描邊的方塊（物件外框）
function box(c: C, x: number, y: number, w: number, h: number, fill: string, hi?: string, lo?: string) {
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
function rng(seed: number) { return () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }

// 世界座標 → 底圖座標（×2）。版面要和 scenes/Entry.ts 的物件位置對得上
export const WALL_BOTTOM = 64;   // 後牆底（遊戲座標），往下是地板
const S = 2;
const LIGHTS = [60, 180, 300, 420];

// ════════ 底圖 960×540 ════════
function drawBackground(c: C) {
  const Wd = 960, Hd = 540, wb = WALL_BOTTOM * S;
  const rand = rng(7);

  // 地板：16×16 遊戲格的雙色地磚＋1px 磚縫＋零星斑點
  for (let y = wb; y < Hd; y += 32)
    for (let x = 0; x < Wd; x += 32) {
      r(c, x, y, 32, 32, ((x + y) / 32) % 2 === 0 ? P.floorA : P.floorB);
      r(c, x, y, 32, 1, P.grout); r(c, x, y, 1, 32, P.grout);
    }
  for (let i = 0; i < 900; i++) r(c, Math.floor(rand() * Wd), wb + Math.floor(rand() * (Hd - wb)), 1, 1, P.speck);

  // 日光燈在地上的反光（靠牆一小段、往下漸窄的點描）
  LIGHTS.forEach(lx => {
    const cx = lx * S;
    dither(c, cx - 30, wb + 6, 60, 70, P.reflect, (x, y) => Math.abs(x - cx) < 26 - (y - wb) * 0.36);
  });

  // 窗戶照進來的光（往右下斜的平行四邊形）
  [[150, 250], [710, 810]].forEach(([x0, x1]) => {
    dither(c, x0, wb, x1 - x0 + 160, 230, 'rgba(255,250,225,0.4)', (x, y) => {
      const t = (y - wb) * 0.65;
      return x >= x0 + t && x <= x1 + t && y < wb + 220;
    }, 1);
  });

  // 等候區地毯（兩塊）
  [[230, 330], [590, 330]].forEach(([x, y]) => {
    r(c, x, y, 140, 132, P.navy);
    r(c, x + 4, y + 4, 132, 124, P.navyHi);
    r(c, x + 8, y + 8, 124, 116, P.navy);
    dither(c, x + 8, y + 8, 124, 116, '#2d3a58');
  });

  // 門口地墊
  r(c, 416, 500, 128, 24, P.base); dither(c, 416, 500, 128, 24, P.trim);

  // ── 後牆 ──
  r(c, 0, 0, Wd, wb, P.wall);
  r(c, 0, 0, Wd, 6, P.ceil);
  r(c, 0, 6, Wd, 2, P.wallLo);
  // 護牆板
  r(c, 0, 92, Wd, 2, P.trim);
  r(c, 0, 94, Wd, wb - 94 - 8, P.wain);
  for (let x = 32; x < Wd; x += 64) r(c, x, 98, 1, wb - 110, P.wainLo);
  r(c, 0, wb - 8, Wd, 8, P.base);
  r(c, 0, wb - 8, Wd, 1, P.trim);

  // 日光燈：燈座＋燈管＋牆上光暈
  LIGHTS.forEach(lx => {
    const cx = lx * S;
    dither(c, cx - 50, 10, 100, 34, P.wallHi, (x, y) => Math.abs(x - cx) < 48 - (y - 10) * 1.2);
    r(c, cx - 36, 6, 72, 6, P.steel);
    r(c, cx - 34, 8, 68, 3, '#ffffff');
  });

  // 窗戶（百葉窗＋藍天＋雲）
  [[150, 250], [710, 810]].forEach(([x0, x1]) => {
    const w = x1 - x0;
    r(c, x0 - 4, 18, w + 8, 72, P.trim);
    r(c, x0, 22, w, 24, P.sky1); r(c, x0, 46, w, 20, P.sky2); r(c, x0, 66, w, 20, P.sky3);
    r(c, x0 + 14, 32, 22, 6, P.cloud); r(c, x0 + 20, 28, 12, 4, P.cloud);
    r(c, x0 + w - 40, 54, 26, 5, P.cloud); r(c, x0 + w - 34, 50, 14, 4, P.cloud);
    for (let y = 26; y < 86; y += 6) dither(c, x0, y, w, 1, '#eef3f7');
    r(c, x0 + w / 2 - 1, 22, 2, 64, P.trim);
    r(c, x0 - 8, 88, w + 16, 6, P.wallHi); r(c, x0 - 8, 93, w + 16, 1, P.wallLo);
  });

  // 局名招牌
  box(c, 380, 10, 200, 40, P.navy, P.navyHi);
  r(c, 384, 14, 192, 1, P.gold); r(c, 384, 45, 192, 1, P.gold);
  text(c, '退伍輔導局', 480, 30, 32, P.gold);

  // 叫號看板（數字由 Entry.ts 用文字疊上去，抽號後會變）
  box(c, 436, 50, 88, 22, '#0d0f14');
  r(c, 436, 50, 88, 1, P.redLo);

  // 牆上公告兩張
  box(c, 290, 24, 44, 64, P.paper);
  r(c, 291, 25, 42, 14, P.red); text(c, '公告', 312, 32, 12, P.white);
  text(c, '本局', 312, 49, 12, P.ink); text(c, '不予', 312, 65, 12, P.ink); text(c, '置評', 312, 81, 12, P.ink);
  box(c, 626, 24, 44, 64, P.paper);
  r(c, 627, 25, 42, 14, P.red); text(c, '禁止', 648, 32, 12, P.white);
  // 圖示：一個人躺著＋紅色叉叉
  r(c, 634, 62, 26, 4, P.ink); r(c, 656, 58, 6, 6, P.ink);
  for (let i = 0; i < 18; i++) { r(c, 639 + i, 47 + i, 2, 2, P.red); r(c, 656 - i, 47 + i, 2, 2, P.red); }
  text(c, '躺臥', 648, 79, 12, P.ink);

  // 解碼器正上方的分機牌：隱晦地叫他開 F12（看起來就是一般公家機關的分機號碼）
  box(c, 658, 97, 52, 24, P.paper);
  r(c, 659, 98, 50, 2, P.navy);
  text(c, '資訊室', 684, 106, 10, P.ink);
  text(c, '分機 F12', 684, 115, 10, P.navy);

  // 插座
  r(c, 96, 104, 8, 10, P.wallHi); r(c, 98, 107, 1, 3, P.ink); r(c, 101, 107, 1, 3, P.ink);
  r(c, 860, 104, 8, 10, P.wallHi); r(c, 862, 107, 1, 3, P.ink); r(c, 865, 107, 1, 3, P.ink);

  // ── 左右牆與下牆（俯視只看到牆頂）──
  r(c, 0, 0, 16, Hd, P.cap); r(c, 14, 0, 2, Hd, P.capHi);
  r(c, Wd - 16, 0, 16, Hd, P.cap); r(c, Wd - 16, 0, 2, Hd, P.capHi);
  r(c, 0, Hd - 16, Wd, 16, P.cap); r(c, 0, Hd - 16, Wd, 2, P.capHi);
  // 牆角陰影
  dither(c, 16, wb, 8, Hd - wb - 16, 'rgba(40,46,60,0.5)');
  dither(c, Wd - 24, wb, 8, Hd - wb - 16, 'rgba(40,46,60,0.5)', undefined, 1);
  dither(c, 16, wb, Wd - 32, 6, 'rgba(40,46,60,0.45)');
}

// ════════ 物件（尺寸皆為兩倍精細度）════════

// 一排櫃台：左第六（暫停服務）、中第七（受理中，沒有玻璃）、右第八（暫停服務）。小記站在中間後面
function drawCounter(c: C) {
  const w = 320;
  // 玻璃隔板（中間那格是開口）
  [[0, 106], [214, 106]].forEach(([x, ww]) => {
    c.fillStyle = P.glass; c.fillRect(x + 4, 4, ww - 4, 44);
    for (let i = 0; i < 14; i++) { r(c, x + 16 + i, 40 - i * 2, 1, 2, P.glassLine); r(c, x + 26 + i, 40 - i * 2, 1, 2, P.glassLine); }
  });
  r(c, 0, 0, w, 4, P.trim);
  [0, 106, 210, 314].forEach(x => r(c, x, 0, 6, 50, P.trim));
  // 暫停服務立牌
  [[18, 30], [232, 30]].forEach(([x, y]) => {
    box(c, x, y, 70, 18, P.white);
    text(c, '暫停服務', x + 35, y + 9, 12, P.red);
  });
  // 桌面
  r(c, 0, 48, w, 12, P.ink);
  r(c, 1, 49, w - 2, 5, '#dfe4ea'); r(c, 1, 54, w - 2, 5, '#aab3c0');
  // 桌上小物：中間一顆紅色印章、筆筒
  r(c, 140, 42, 10, 7, P.redLo); r(c, 142, 38, 6, 5, P.wood); r(c, 141, 37, 8, 2, P.woodHi);
  r(c, 172, 40, 8, 9, P.steel); r(c, 173, 34, 1, 7, P.blue); r(c, 176, 33, 1, 8, P.red); r(c, 178, 35, 1, 6, P.ink);
  // 正面面板
  r(c, 0, 60, w, 40, P.ink);
  r(c, 1, 60, w - 2, 34, '#4d5a73'); r(c, 1, 94, w - 2, 5, '#2f374a');
  [106, 212].forEach(x => r(c, x, 60, 2, 39, P.ink));
  // 櫃台號碼牌
  [[53, '6', false], [160, '7', true], [266, '8', false]].forEach(([x, n, on]) => {
    box(c, (x as number) - 26, 66, 52, 22, on ? P.navy : '#3b4558', on ? P.navyHi : undefined);
    text(c, '第' + n + '櫃台', x as number, 77, 12, on ? P.gold : '#8a93a8');
  });
  // 中間櫃台的「受理中」燈
  r(c, 150, 89, 20, 4, P.green);
}

function drawTicketMachine(c: C) {
  box(c, 0, 12, 36, 52, '#c23a48', P.redHi, P.redLo);
  box(c, 2, 0, 32, 16, P.white);
  text(c, '抽號', 18, 8, 12, P.red);
  box(c, 6, 20, 24, 12, '#0d0f14');
  r(c, 9, 25, 2, 3, P.redHi); r(c, 13, 25, 2, 3, P.redHi); r(c, 17, 25, 2, 3, P.redHi); r(c, 21, 25, 2, 3, P.redHi);
  r(c, 14, 36, 8, 6, P.ink); r(c, 15, 37, 6, 4, P.green); r(c, 15, 37, 3, 1, '#a8f0c4');
  r(c, 8, 47, 20, 3, P.ink); r(c, 11, 49, 14, 7, P.white); r(c, 13, 51, 8, 1, '#8a90a3');
  r(c, 0, 60, 36, 4, P.ink);
}

function drawDecoder(c: C) {
  box(c, 0, 0, 60, 56, '#3a4150', '#4f586c', '#2a303d');
  r(c, 4, 3, 52, 10, '#232833'); text(c, '公用解碼器', 30, 8, 10, '#cfd3e0');
  box(c, 6, 15, 48, 20, '#0d1016');
  for (let y = 18; y < 33; y += 3) dither(c, 8, y, 44, 1, '#1f3a2c');
  // 螢幕上的四個色塊＋四格空白：啟用碼的顏色順序（綠紅藍黃）
  [STICKER_COLORS.green, STICKER_COLORS.red, STICKER_COLORS.blue, STICKER_COLORS.yellow].forEach((col, i) => {
    r(c, 10 + i * 11, 19, 8, 6, col);
    r(c, 11 + i * 11, 29, 6, 1, '#cfd3e0');
  });
  r(c, 6, 38, 48, 9, P.steel);
  for (let x = 9; x < 52; x += 5) { r(c, x, 40, 3, 2, '#cfd3e0'); r(c, x + 1, 43, 3, 2, '#cfd3e0'); }
  r(c, 0, 50, 60, 6, P.ink); r(c, 2, 51, 56, 4, '#262b36');
}

function drawBench(c: C) {
  for (let i = 0; i < 3; i++) {
    const x = 2 + i * 31;
    box(c, x, 0, 28, 12, P.blue, P.blueHi, P.blueLo);
    box(c, x, 11, 28, 9, P.blueHi, '#7ab0e8', P.blue);
  }
  r(c, 0, 19, 96, 3, P.steelLo);
  [6, 46, 86].forEach(x => r(c, x, 21, 4, 7, P.steelLo));
}

function drawDoor(c: C) {
  r(c, 0, 0, 112, 24, P.ink);
  r(c, 2, 2, 108, 4, P.green); r(c, 2, 2, 108, 1, '#a8f0c4');
  [[3, 52], [57, 52]].forEach(([x, w]) => {
    r(c, x, 7, w, 15, P.trim);
    c.fillStyle = 'rgba(160,205,232,0.75)'; c.fillRect(x + 3, 9, w - 6, 11);
    for (let i = 0; i < 8; i++) r(c, x + 10 + i, 18 - i, 1, 1, P.glassLine);
  });
  r(c, 55, 7, 2, 15, P.ink);
}

function drawVending(c: C) {
  box(c, 0, 0, 48, 76, '#2f5f9a', '#4a7fc0', '#204a7a');
  box(c, 3, 3, 42, 14, P.white);
  text(c, '飲料', 24, 10, 12, P.blue);
  box(c, 4, 20, 30, 38, '#0d1016');
  const cans = ['#d6334b', '#ffe08a', '#5fd38a', '#f3f0e6', '#7fd4ff', '#ff9a3c'];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4; i++) {
      const col = cans[(row * 4 + i) % cans.length];
      r(c, 7 + i * 7, 23 + row * 12, 4, 8, col); r(c, 7 + i * 7, 23 + row * 12, 4, 1, '#ffffff');
    }
  dither(c, 5, 21, 28, 36, 'rgba(255,255,255,0.18)', (x, y) => x - y > -30 && x - y < -18);
  r(c, 37, 22, 6, 8, P.ink); r(c, 39, 24, 2, 4, '#8a90a3');
  for (let i = 0; i < 4; i++) r(c, 38, 33 + i * 5, 4, 3, i === 0 ? P.red : '#cfd3e0');
  r(c, 5, 62, 28, 8, P.ink); r(c, 7, 64, 24, 4, '#262b36');
  sticker(c, 37, 56, STICKER_COLORS.red);
}

function drawBulletin(c: C) {
  box(c, 0, 0, 72, 44, P.wood, P.woodHi);
  r(c, 4, 4, 64, 36, P.cork);
  dither(c, 4, 4, 64, 36, P.corkLo, (x, y) => (x * 7 + y * 3) % 5 === 0);
  box(c, 8, 8, 18, 22, P.paper); r(c, 11, 13, 12, 1, '#8a90a3'); r(c, 11, 17, 12, 1, '#8a90a3'); r(c, 11, 21, 8, 1, '#8a90a3');
  box(c, 30, 6, 16, 14, '#ffe08a');
  box(c, 50, 10, 16, 24, P.paper); r(c, 51, 11, 14, 5, P.red); r(c, 53, 20, 10, 1, '#8a90a3'); r(c, 53, 24, 10, 1, '#8a90a3');
  box(c, 28, 24, 20, 14, '#cfe8ff');
  [[16, 8], [37, 6], [57, 10], [37, 24]].forEach(([x, y]) => r(c, x, y, 3, 3, P.red));
  sticker(c, 60, 36, STICKER_COLORS.green);
}

function drawSuggestBox(c: C) {
  box(c, 0, 0, 32, 34, '#c23a48', P.redHi, P.redLo);
  r(c, 6, 6, 20, 3, P.ink);
  box(c, 4, 13, 24, 18, P.white);
  text(c, '意見', 16, 22, 12, P.red);
  r(c, 13, 34, 6, 12, P.steelLo);
  r(c, 6, 46, 20, 6, P.ink); r(c, 7, 47, 18, 4, P.steel);
}

function drawPlant(c: C) {
  const leaves: [number, number, number, string][] = [
    [16, 8, 7, P.leafLo], [8, 14, 7, P.leaf], [24, 13, 7, P.leaf], [16, 18, 8, P.leaf], [11, 22, 6, P.leafLo], [22, 23, 6, P.leafLo],
  ];
  leaves.forEach(([cx, cy, rad, col]) => {
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++)
        if (x * x + y * y <= rad * rad) r(c, cx + x, cy + y, 1, 1, col);
  });
  [[14, 5], [6, 12], [22, 10], [14, 15]].forEach(([x, y]) => r(c, x, y, 3, 2, P.leafHi));
  r(c, 4, 30, 24, 4, P.ink); r(c, 5, 31, 22, 2, P.pot);
  for (let y = 34; y < 52; y++) { const inset = Math.floor((y - 34) / 5); r(c, 6 + inset, y, 20 - inset * 2, 1, y === 51 ? P.ink : (y < 37 ? P.potLo : P.pot)); }
  r(c, 6, 34, 1, 17, P.ink); r(c, 25, 34, 1, 17, P.ink);
}

function drawPhotoBooth(c: C) {
  box(c, 0, 14, 60, 70, '#e8b33a', '#f5cd62', '#b8862a');
  box(c, 2, 0, 56, 18, P.red, P.redHi);
  text(c, '大頭貼', 30, 9, 12, P.white);
  box(c, 32, 22, 24, 58, '#8a3a5a');
  for (let x = 36; x < 54; x += 5) r(c, x, 23, 1, 56, '#6a2a44');
  r(c, 32, 22, 24, 3, '#a85478');
  box(c, 5, 24, 22, 16, '#0d0f14'); r(c, 12, 28, 8, 8, P.steel); r(c, 14, 30, 4, 4, '#7fd4ff'); r(c, 14, 30, 1, 1, '#ffffff');
  box(c, 5, 46, 22, 26, P.white);
  ['#ff9aa8', '#9ad0ff', '#ffe08a', '#a8f0c4'].forEach((col, i) => r(c, 8 + (i % 2) * 9, 49 + Math.floor(i / 2) * 11, 7, 9, col));
  r(c, 0, 80, 60, 4, P.ink);
  sticker(c, 12, 74, STICKER_COLORS.blue);
}

function drawTrash(c: C) {
  r(c, 0, 0, 22, 6, P.ink); r(c, 1, 1, 20, 4, '#7a8090'); r(c, 8, 0, 6, 2, P.ink);
  for (let y = 6; y < 28; y++) { const inset = Math.floor((y - 6) / 8); r(c, 2 + inset, y, 18 - inset * 2, 1, y === 27 ? P.ink : '#5a6070'); }
  [6, 10, 14].forEach(x => r(c, x, 9, 1, 16, '#4a5060'));
  r(c, 2, 6, 1, 21, P.ink); r(c, 19, 6, 1, 21, P.ink);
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
