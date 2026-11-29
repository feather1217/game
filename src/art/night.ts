// 第五科 B 線・夜間潛入的程式美術（辦公區、茶水間、監視室、檔案室、主管室）。
// 和 lobby.ts 同一套規則：兩倍精細度、只用整數 fillRect／點描、1px 描邊＋亮暗面。
// 底圖 key＝bg-night-<房間>（960×540，顯示縮成 480 寬）；家具 key＝np-<道具 id>（尺寸＝data/nightRooms.ts 裡 w×h 的兩倍）；
// 門 key＝nd-top / nd-top-lock / nd-side-l / nd-side-r / nd-bottom。
// 要換手繪圖：在 data/art.ts 的 ART 填同一個 key，這裡就不畫。

import { C, ArtDef, P, r, dither, rng, text, box } from './lobby';

const K = {
  ink: '#0d1018', ink2: '#161a26',
  wall: '#3a4258', wallHi: '#4b5572', wallLo: '#2c3347', wain: '#252b3d', wainHi: '#30384f', base: '#1a1e2c',
  cap: '#1d2130', capHi: '#2c3348',
  steel: '#6b7488', steelHi: '#8a94a8', steelLo: '#454c5e',
  paper: '#d9d6c8', paperLo: '#b3b09f',
  screen: '#5fd0ff', screenDim: '#27506a', amber: '#ffcf6b', red: '#ff3355', green: '#5fd38a',
  wood: '#6b4a2f', woodHi: '#8a6440', woodLo: '#4a3320',
};
const W2 = 960, H2 = 540, TOP = 60;   // 後牆面高度（遊戲 30）

// ── 通用積木 ──
function floorTiles(c: C, y0: number, a: string, b: string, grout: string, seed: number, tile = 32) {
  const rnd = rng(seed);
  for (let y = y0; y < H2; y += tile) for (let x = 0; x < W2; x += tile) {
    r(c, x, y, tile, tile, ((x + y) / tile) & 1 ? a : b);
    r(c, x, y, tile, 1, grout); r(c, x, y, 1, tile, grout);
    if (rnd() < 0.18) dither(c, x + 4, y + 4, 10 + Math.floor(rnd() * 12), 8, 'rgba(255,255,255,0.05)');
    if (rnd() < 0.1) r(c, x + 6 + Math.floor(rnd() * 16), y + 8 + Math.floor(rnd() * 14), 2, 1, 'rgba(0,0,0,0.25)');
  }
}
function wallFace(c: C, base: string, hi: string, lo: string, wain: string, wainHi: string, seam = 120) {
  r(c, 0, 0, W2, TOP, base);
  r(c, 0, 0, W2, 4, lo);
  for (let x = 0; x < W2; x += seam) { r(c, x, 4, 2, TOP - 14, lo); r(c, x + 2, 4, 1, TOP - 14, hi); }
  r(c, 0, 34, W2, TOP - 34 - 8, wain); r(c, 0, 34, W2, 2, wainHi); r(c, 0, 36, W2, 1, K.ink2);
  r(c, 0, TOP - 8, W2, 8, K.base); r(c, 0, TOP - 8, W2, 1, '#3a4258');
  dither(c, 0, TOP, W2, 6, 'rgba(0,0,0,0.5)'); dither(c, 0, TOP + 6, W2, 4, 'rgba(0,0,0,0.3)', undefined, 1);
}
function sideWalls(c: C) {
  r(c, 0, 0, 24, H2, K.cap); r(c, 22, 0, 2, H2, K.capHi); r(c, 2, 0, 1, H2, '#3a4258');
  r(c, W2 - 24, 0, 24, H2, K.cap); r(c, W2 - 24, 0, 2, H2, K.capHi); r(c, W2 - 3, 0, 1, H2, '#3a4258');
  r(c, 0, H2 - 20, W2, 20, K.cap); r(c, 0, H2 - 20, W2, 2, K.capHi);
  // 牆邊壓暗
  for (let i = 0; i < 28; i += 2) {
    dither(c, 24 + i, TOP, 1, H2 - TOP - 20, `rgba(0,0,0,${0.28 - i * 0.01})`);
    dither(c, W2 - 25 - i, TOP, 1, H2 - TOP - 20, `rgba(0,0,0,${0.28 - i * 0.01})`);
  }
}
// 天花板燈在牆與地上的光池（點描）
function lightPool(c: C, cx: number, y: number, rad: number, col: string) {
  dither(c, cx - rad, y, rad * 2, Math.floor(rad * 0.7), col, (x, yy) => Math.abs(x - cx) < rad - (yy - y) * 1.1, 0);
}
function plaque(c: C, x: number, y: number, w: number, h: number, label: string, col = K.paper) {
  box(c, x, y, w, h, col); r(c, x + 1, y + 1, w - 2, 2, 'rgba(255,255,255,0.45)');
  text(c, label, x + w / 2, y + h / 2 + 1, Math.max(10, h - 8), K.ink, 'center');
}
function exitSign(c: C, cx: number, y: number) {
  box(c, cx - 22, y, 44, 14, '#124a2c'); r(c, cx - 20, y + 2, 40, 10, K.green);
  text(c, '出口', cx, y + 8, 10, '#0a2a18');
  dither(c, cx - 26, y + 14, 52, 8, 'rgba(95,211,138,0.35)', (x, yy) => Math.abs(x - cx) < 26 - (yy - y - 14));
}
function ceilingStrip(c: C, cx: number, w = 76, on = true) {
  r(c, cx - w / 2 - 2, 3, w + 4, 8, K.ink); r(c, cx - w / 2, 4, w, 6, K.steel);
  r(c, cx - w / 2 + 2, 6, w - 4, 3, on ? '#e9f1ff' : '#566078');
  if (on) lightPool(c, cx, 12, 64, 'rgba(180,205,255,0.22)');
}

// ════════ 底圖 ════════

// 辦公區：灰藍地毯、百葉窗、公告、兩側紅外線發射器
function bgOffice(c: C) {
  floorTiles(c, TOP, '#2a3144', '#262d3e', '#1c2130', 11, 32);
  // 走道地毯條紋＋腳印磨損
  r(c, 120, TOP + 8, 720, 2, '#3b4660'); r(c, 120, H2 - 40, 720, 2, '#3b4660');
  dither(c, 380, 380, 200, 120, 'rgba(255,255,255,0.04)');
  wallFace(c, K.wall, K.wallHi, K.wallLo, K.wain, K.wainHi);
  [150, 330, 510, 690, 840].forEach(x => ceilingStrip(c, x, 70, x !== 510));
  // 百葉窗（外面是夜）
  ([[40, 120], [790, 870]] as number[][]).forEach(([x0, x1]) => {
    r(c, x0 - 3, 8, x1 - x0 + 6, 44, K.ink); r(c, x0, 11, x1 - x0, 38, '#0c1226');
    const st = rng(x0);
    for (let i = 0; i < 6; i++) r(c, x0 + 3 + Math.floor(st() * (x1 - x0 - 8)), 14 + Math.floor(st() * 20), 1, 1, '#cfe0ff');
    for (let y = 12; y < 48; y += 5) { r(c, x0, y, x1 - x0, 3, '#566078'); r(c, x0, y, x1 - x0, 1, '#7a859c'); }
    r(c, x0 - 4, 50, x1 - x0 + 8, 3, K.steelLo);
  });
  // 公告欄＋電源箱＋滅火器
  box(c, 400, 14, 90, 36, '#6a5a44'); r(c, 402, 16, 86, 32, '#a98b5a');
  [[408, 20, '#d9d6c8'], [430, 22, '#e8c547'], [452, 19, '#d9d6c8'], [472, 24, '#9ad0ff']].forEach(([x, y, col]) => { r(c, x as number, y as number, 14, 18, col as string); r(c, (x as number) + 6, (y as number) - 1, 2, 2, K.red); });
  plaque(c, 560, 18, 64, 20, '安全第一', K.amber);
  r(c, 666, 14, 24, 34, K.steelLo); r(c, 667, 15, 22, 32, K.steel); r(c, 672, 20, 12, 3, K.red); r(c, 672, 28, 12, 12, K.steelLo);
  r(c, 700, 22, 14, 26, K.ink); r(c, 701, 23, 12, 24, '#c0392b'); r(c, 702, 18, 10, 6, K.steel);
  exitSign(c, 480, 56);
  sideWalls(c);
  // 紅外線發射器（左右牆，y 172／205 對應 344／410）
  [344, 410].forEach(y => {
    r(c, 24, y - 12, 14, 24, K.ink); r(c, 25, y - 11, 12, 22, K.steelLo); r(c, 26, y - 3, 10, 6, K.red); r(c, 28, y - 2, 6, 4, '#ff9aa8');
    r(c, W2 - 38, y - 12, 14, 24, K.ink); r(c, W2 - 37, y - 11, 12, 22, K.steelLo); r(c, W2 - 36, y - 3, 10, 6, '#7a1424');
  });
  // 地毯中央一塊「歡迎」地墊（入口）
  box(c, 400, H2 - 74, 160, 36, '#3a3328'); r(c, 404, H2 - 70, 152, 28, '#5a4a30'); text(c, '歡迎光臨', 480, H2 - 56, 18, '#c9b27a');
}

// 茶水間：白綠小磁磚、不鏽鋼、窗外夜色
function bgPantry(c: C) {
  floorTiles(c, TOP, '#41555a', '#3a4d52', '#2a3a3e', 21, 28);
  wallFace(c, '#46585f', '#5a6e76', '#34444a', '#2f3e44', '#3d5058', 96);
  // 磁磚牆（牆面上半）
  for (let x = 0; x < W2; x += 16) for (let y = 6; y < 34; y += 16) { r(c, x, y, 15, 15, '#5b7078'); r(c, x, y, 15, 1, '#7a919a'); r(c, x, y, 1, 15, '#7a919a'); r(c, x, y + 14, 15, 1, '#3f525a'); }
  ceilingStrip(c, 240, 80); ceilingStrip(c, 700, 80, false);
  // 窗（右）
  r(c, 590, 6, 90, 46, K.ink); r(c, 593, 9, 84, 40, '#0a1020'); r(c, 633, 9, 3, 40, K.steelLo);
  r(c, 600, 20, 3, 3, '#ffe9a8'); r(c, 650, 30, 2, 2, '#ffe9a8'); r(c, 662, 16, 2, 2, '#cfe0ff');
  dither(c, 593, 9, 84, 40, 'rgba(120,160,220,0.08)');
  // 小黑板：今日菜單
  box(c, 420, 8, 120, 40, '#1d2a24'); r(c, 422, 10, 116, 36, '#27382f');
  text(c, '今日：烏龍', 480, 22, 14, '#d9e6dc'); text(c, '明日：烏龍', 480, 38, 14, '#8ea898');
  sideWalls(c);
  // 水痕與地漏
  box(c, 420, 400, 36, 24, '#2a3a3e'); for (let i = 0; i < 5; i++) r(c, 426 + i * 6, 406, 2, 12, '#1a2528');
  dither(c, 700, 420, 120, 50, 'rgba(160,200,220,0.07)');
}

// 監視室：暗地板、電線、牆上螢幕反光
function bgCctv(c: C) {
  floorTiles(c, TOP, '#2b3548', '#263043', '#182030', 31, 32);
  wallFace(c, '#364060', '#46547a', '#262e48', '#232b44', '#2f3a58', 160);
  // 線槽與電線
  r(c, 0, 20, W2, 6, '#161b28'); for (let x = 0; x < W2; x += 28) r(c, x, 21, 12, 4, '#2c3348');
  const cab = rng(5);
  for (let i = 0; i < 6; i++) { const x0 = 40 + Math.floor(cab() * 800); r(c, x0, 26, 2, 24, '#0a0d14'); r(c, x0, 50, 8 + Math.floor(cab() * 20), 2, '#0a0d14'); }
  // 牆上機櫃（左右）：伺服器指示燈
  ([[56, 104], [820, 890]] as number[][]).forEach(([x0, x1], i) => {
    r(c, x0, 6, x1 - x0, 46, K.ink); r(c, x0 + 2, 8, x1 - x0 - 4, 42, '#2a3040');
    for (let y = 12; y < 46; y += 8) { r(c, x0 + 4, y, x1 - x0 - 8, 6, '#1a1f2c'); r(c, x0 + 6, y + 2, 2, 2, ((y + i) % 16 ? K.green : K.red)); r(c, x0 + 11, y + 2, 2, 2, '#ffcf6b'); }
  });
  // 牆上大時段表（只寫班別，沒有鐘）
  box(c, 380, 10, 200, 38, '#101520'); r(c, 382, 12, 196, 34, '#16202e');
  text(c, '值班：日 / 夜', 480, 22, 12, '#7fa6c8'); text(c, '夜班：小記', 480, 38, 14, '#b9d4ea');
  sideWalls(c);
  // 螢幕反光打在地板上
  dither(c, 340, 200, 300, 100, 'rgba(95,208,255,0.05)', (x, y) => Math.abs(x - 490) < 150 - (y - 200) * 0.6);
}

// 檔案室：暖灰木地板、書架影、微弱檯燈
function bgArchive(c: C) {
  const rnd = rng(41);
  r(c, 0, TOP, W2, H2 - TOP, '#3a3534');
  for (let y = TOP; y < H2; y += 20) {
    r(c, 0, y, W2, 1, '#1f1c1c');
    for (let x = ((y / 20) & 1) * 60; x < W2; x += 120) { r(c, x, y, 1, 20, '#1f1c1c'); }
    if (rnd() < 0.5) dither(c, Math.floor(rnd() * 800), y + 2, 60, 6, 'rgba(255,255,255,0.04)');
  }
  wallFace(c, '#4a4440', '#5d5650', '#342f2c', '#2b2624', '#3a3330', 140);
  ceilingStrip(c, 480, 90); ceilingStrip(c, 160, 70, false); ceilingStrip(c, 800, 70, false);
  // 高窗（氣窗）
  r(c, 700, 8, 80, 22, K.ink); r(c, 703, 11, 74, 16, '#0a1020'); r(c, 739, 11, 2, 16, K.steelLo);
  // 牆上索引表
  plaque(c, 200, 12, 120, 26, '檔案索引', '#c9bb98'); plaque(c, 340, 14, 60, 22, '機密', '#b64a4a');
  // 垃圾與紙箱角落
  sideWalls(c);
  dither(c, 330, 120, 300, 300, 'rgba(255,230,170,0.04)', (x, y) => Math.abs(x - 480) < 150 - (y - 120) * 0.3);
}

// 主管室：深紅地毯、木牆板、整面落地窗
function bgBoss(c: C) {
  const rnd = rng(51);
  // 深色木質地板（長條木板，錯縫）
  r(c, 0, TOP, W2, H2 - TOP, '#2c1d17');
  for (let y = TOP; y < H2; y += 20) {
    r(c, 0, y, W2, 1, '#170e0b');
    for (let x = ((y / 20) & 1) * 90; x < W2; x += 180) r(c, x, y, 1, 20, '#170e0b');
    if (rnd() < 0.5) dither(c, Math.floor(rnd() * 800), y + 3, 80, 6, 'rgba(255,220,170,0.05)');
  }
  for (let i = 0; i < 80; i++) r(c, Math.floor(rnd() * W2), TOP + Math.floor(rnd() * (H2 - TOP)), 2, 1, 'rgba(0,0,0,0.3)');
  // 中央深色地毯（酒紅偏黑，金邊）
  r(c, 200, 110, 560, 380, '#2e1822'); r(c, 208, 118, 544, 364, '#3c2230');
  for (let x = 208; x < 752; x += 16) { r(c, x, 118, 8, 4, '#8a6a2a'); r(c, x, 478, 8, 4, '#8a6a2a'); }
  r(c, 230, 140, 500, 320, '#2e1822'); r(c, 234, 144, 492, 312, '#24121b');
  wallFace(c, '#3a2a22', '#4d3a2e', '#261a14', '#241812', '#34261e', 100);
  for (let x = 20; x < W2; x += 100) { r(c, x, 38, 70, 16, '#2c2018'); r(c, x, 38, 70, 1, '#4d3a2e'); }
  // 整面落地窗（城市夜景）
  r(c, 330, 6, 300, 46, K.ink); r(c, 334, 9, 292, 40, '#0b1226');
  const st = rng(71);
  for (let x = 336; x < 624;) { const bw = 10 + Math.floor(st() * 18), bh = 6 + Math.floor(st() * 24); r(c, x, 49 - bh, bw, bh, '#222c58'); for (let yy = 49 - bh + 3; yy < 47; yy += 5) for (let xx = x + 2; xx < x + bw - 2; xx += 4) if (st() < 0.5) r(c, xx, yy, 2, 2, '#ffd88a'); x += bw + 2; }
  r(c, 478, 9, 4, 40, '#2a3048'); r(c, 408, 9, 3, 40, '#2a3048'); r(c, 548, 9, 3, 40, '#2a3048');
  // 窗簾
  r(c, 322, 4, 16, 50, '#5a2a3a'); r(c, 622, 4, 16, 50, '#5a2a3a');
  for (let y = 6; y < 50; y += 4) { r(c, 324, y, 2, 2, '#7a3a4e'); r(c, 626, y, 2, 2, '#7a3a4e'); }
  // 兩側書櫃
  ([[40, 160], [800, 920]] as number[][]).forEach(([x0, x1]) => {
    r(c, x0, 8, x1 - x0, 44, K.ink); r(c, x0 + 2, 10, x1 - x0 - 4, 40, '#2a1d22');
    const bk = rng(x0);
    for (let row = 0; row < 3; row++) for (let x = x0 + 4; x < x1 - 6;) { const w = 3 + Math.floor(bk() * 5); r(c, x, 12 + row * 13, w, 11, ['#7a2a3a', '#2a4a6a', '#6a5a2a', '#3a5a3a'][Math.floor(bk() * 4)]); x += w + 1; }
    for (let row = 0; row < 3; row++) r(c, x0 + 2, 23 + row * 13, x1 - x0 - 4, 2, '#4a3a2a');
  });
  sideWalls(c);
}

// ════════ 家具 ════════

function drawDesk(c: C) {     // 120×48：辦公桌，桌上螢幕＋文件＋小檯燈
  box(c, 0, 14, 120, 34, K.wood, K.woodHi, K.woodLo);
  r(c, 2, 16, 116, 6, '#8a7048'); r(c, 2, 22, 116, 1, K.woodLo);
  r(c, 6, 28, 50, 16, K.woodLo); r(c, 8, 30, 46, 12, '#3a2a1a'); r(c, 28, 34, 6, 3, K.steelHi);   // 抽屜
  r(c, 64, 28, 50, 16, K.woodLo); r(c, 66, 30, 46, 12, '#3a2a1a'); r(c, 86, 34, 6, 3, K.steelHi);
  // 螢幕
  r(c, 40, 0, 36, 22, K.ink); r(c, 42, 2, 32, 16, '#101a2a'); r(c, 44, 4, 28, 2, K.screenDim); r(c, 44, 8, 20, 2, K.screenDim); r(c, 44, 12, 24, 2, K.screenDim);
  r(c, 56, 20, 4, 4, K.steelLo); r(c, 50, 23, 16, 2, K.steel);
  // 文件、筆筒、小檯燈
  r(c, 8, 16, 22, 10, K.paper); r(c, 9, 18, 20, 1, K.paperLo); r(c, 9, 21, 16, 1, K.paperLo);
  r(c, 88, 12, 8, 10, '#2a3a5a'); r(c, 90, 8, 1, 6, K.red); r(c, 93, 9, 1, 5, K.screen);
  r(c, 102, 6, 2, 14, K.steelLo); r(c, 100, 4, 10, 4, K.amber); r(c, 100, 20, 8, 2, K.steelLo);
}
function drawPlant(c: C) {   // 40×44：塑膠盆栽（偽裝彩蛋）
  r(c, 8, 30, 24, 14, K.ink); r(c, 9, 31, 22, 12, '#b5643c'); r(c, 9, 31, 22, 3, '#d08050'); r(c, 9, 40, 22, 3, '#8a4528');
  const leaf = ['#2f6a3c', '#4f9a5c', '#6fbf7a'];
  for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; const x = 20 + Math.round(Math.sin(a) * 13), y = 14 - Math.round(Math.cos(a) * 9) + 6; r(c, x - 3, y - 2, 7, 4, leaf[i % 3]); r(c, x - 1, y - 1, 3, 2, '#8fd89a'); r(c, 19, y + 2, 2, 28 - y, '#2f6a3c'); }
}
function drawFridge(c: C) {  // 72×88：小冰箱，貼滿便條
  box(c, 0, 0, 72, 88, '#aeb6c2', '#d6dde6', '#7d8694');
  r(c, 2, 30, 68, 2, K.ink2); r(c, 58, 8, 4, 18, K.steelLo); r(c, 58, 40, 4, 30, K.steelLo);
  r(c, 10, 10, 24, 18, '#fff3a8'); r(c, 12, 14, 18, 1, '#b5a45a'); r(c, 12, 18, 14, 1, '#b5a45a'); r(c, 12, 22, 16, 1, '#b5a45a');  // 糖：不要
  r(c, 14, 40, 20, 14, '#ffd0d8'); r(c, 16, 44, 16, 1, '#b06a78'); r(c, 38, 48, 14, 14, '#c0e8ff');
  r(c, 4, 84, 8, 4, K.ink); r(c, 60, 84, 8, 4, K.ink);
}
function drawTea(c: C) {     // 220×52：茶具台（熱水壺、茶罐、杯墊）
  box(c, 0, 18, 220, 34, '#8a6440', '#b08858', '#5a4028');
  r(c, 2, 20, 216, 6, '#a98458'); r(c, 6, 32, 100, 16, '#4a3320'); r(c, 112, 32, 100, 16, '#4a3320'); r(c, 52, 38, 8, 3, K.steelHi); r(c, 158, 38, 8, 3, K.steelHi);
  // 熱水壺（有蒸氣）
  r(c, 12, 2, 36, 20, K.ink); r(c, 13, 3, 34, 18, '#cfd6e0'); r(c, 13, 3, 34, 3, '#fff'); r(c, 44, 8, 8, 8, K.steelLo); r(c, 18, 10, 6, 6, '#7ad0ff');
  r(c, 18, -0, 3, 2, 'rgba(255,255,255,0.4)'); r(c, 26, 0, 2, 2, 'rgba(255,255,255,0.3)');
  // 茶罐
  [[70, '#2f6a3c', '烏'], [96, '#7a2a2a', '紅'], [122, '#4a7a3a', '綠']].forEach(([x, col, t]) => { r(c, x as number, 6, 20, 16, K.ink); r(c, (x as number) + 1, 7, 18, 14, col as string); r(c, (x as number) + 1, 7, 18, 2, 'rgba(255,255,255,0.3)'); text(c, t as string, (x as number) + 10, 15, 10, '#f3f0e6'); });
  // 白馬克杯（杯底「第七櫃台」）、糖罐
  r(c, 160, 8, 16, 14, K.ink); r(c, 161, 9, 14, 12, '#f3f0e6'); r(c, 176, 11, 4, 7, K.ink); r(c, 177, 12, 2, 5, '#f3f0e6');
  r(c, 190, 10, 14, 12, K.ink); r(c, 191, 11, 12, 10, '#ffffff'); r(c, 192, 8, 10, 3, '#9a9aa8');
}
function drawCups(c: C) {    // 140×52：杯櫃（玻璃門）
  box(c, 0, 0, 140, 52, '#6b4a2f', '#8a6440', '#4a3320');
  r(c, 6, 6, 62, 40, '#1a1410'); r(c, 72, 6, 62, 40, '#1a1410');
  r(c, 8, 8, 58, 36, 'rgba(160,200,230,0.18)'); r(c, 74, 8, 58, 36, 'rgba(160,200,230,0.18)');
  r(c, 8, 26, 58, 2, '#4a3320'); r(c, 74, 26, 58, 2, '#4a3320');
  for (let i = 0; i < 4; i++) { r(c, 12 + i * 12, 12, 9, 12, '#e8e8f0'); r(c, 12 + i * 12, 12, 9, 2, '#fff'); }    // 紙杯
  r(c, 78, 12, 12, 13, '#f3f0e6'); r(c, 80, 14, 8, 1, '#c8c4b4');  // 第七櫃台馬克杯
  r(c, 96, 12, 12, 13, '#3a6fb5'); r(c, 98, 16, 8, 4, '#f3f0e6');  // 贊助者馬克杯
  r(c, 114, 12, 12, 13, '#f3f0e6'); r(c, 12, 30, 40, 12, '#b0b8c4'); r(c, 80, 30, 40, 12, '#8a6440');
  r(c, 66, 6, 3, 40, K.steelLo); r(c, 70, 26, 2, 6, K.steelHi);
}
function drawTrashB(c: C) {  // 44×52：垃圾桶（滿滿茶包）
  r(c, 4, 12, 36, 40, K.ink); r(c, 5, 13, 34, 38, '#3b404c'); r(c, 5, 13, 4, 38, '#4a5060'); r(c, 6, 40, 32, 2, '#2b3140');
  r(c, 2, 8, 40, 6, K.ink); r(c, 3, 9, 38, 4, '#566078');
  for (let i = 0; i < 6; i++) { r(c, 8 + i * 6, 2 + (i % 2) * 3, 5, 9, '#7a5a2a'); r(c, 9 + i * 6, 0 + (i % 2) * 3, 1, 4, '#cfc09a'); }
}
function drawTable(c: C) {   // 220×80：休息桌＋椅子＋旅遊調查
  r(c, 8, 52, 8, 28, K.woodLo); r(c, 204, 52, 8, 28, K.woodLo); r(c, 100, 56, 20, 24, K.woodLo);
  box(c, 0, 24, 220, 40, K.wood, K.woodHi, K.woodLo);
  r(c, 2, 26, 216, 8, '#9a7448');
  r(c, 22, 6, 24, 30, '#fbfaf5'); r(c, 24, 9, 20, 3, '#d6334b'); for (let i = 0; i < 4; i++) { r(c, 26, 15 + i * 5, 4, 3, K.ink); r(c, 33, 16 + i * 5, 8, 1, K.paperLo); }
  r(c, 150, 20, 18, 14, '#1c2a40'); r(c, 152, 22, 14, 10, '#0a0f18');
  r(c, 180, 18, 12, 14, K.ink); r(c, 181, 19, 10, 12, '#f3f0e6');
}
function drawConsole(c: C) {  // 240×60：監視器控制台（多螢幕、搖桿、鍵盤）
  box(c, 0, 24, 240, 36, '#2a3144', '#3a4560', '#181d2a');
  for (let i = 0; i < 4; i++) { const x = 8 + i * 58; r(c, x, 0, 54, 26, K.ink); r(c, x + 2, 2, 50, 20, '#07101c'); r(c, x + 2, 2, 50, 20, i === 2 ? '#0e1a24' : '#0e2236');
    dither(c, x + 4, 4, 46, 16, 'rgba(95,208,255,0.22)', undefined, i); r(c, x + 22, 22, 10, 3, K.steelLo);
    r(c, x + 6, 6, 8, 5, '#3a6a8a'); r(c, x + 32, 10, 10, 6, '#2a4a62'); }
  r(c, 168, 6, 12, 8, '#05080e'); r(c, 172, 8, 6, 4, K.red);                      // 第三個畫面左下訊號遮蔽感
  r(c, 12, 34, 120, 16, '#10141f'); for (let x = 14; x < 130; x += 6) for (let y = 36; y < 48; y += 5) r(c, x, y, 4, 3, '#3a4258'); // 鍵盤
  r(c, 150, 34, 12, 14, K.ink); r(c, 154, 28, 4, 10, K.steelHi); r(c, 153, 26, 6, 4, K.red);
  for (let i = 0; i < 6; i++) { r(c, 176 + i * 10, 36, 6, 4, i % 2 ? K.green : K.steelLo); r(c, 176 + i * 10, 44, 6, 4, i % 3 ? K.steelLo : K.amber); }
}
function drawNote(c: C) {     // 72×60：牆上白板＋便條
  box(c, 0, 0, 72, 60, '#e8eaf0', '#fff', '#b5bac6');
  r(c, 4, 4, 64, 48, '#f6f7fa'); r(c, 4, 52, 64, 4, K.steelLo);
  r(c, 10, 10, 26, 22, '#fff3a8'); r(c, 12, 15, 22, 1, '#b5a45a'); r(c, 12, 20, 18, 1, '#b5a45a'); r(c, 12, 25, 20, 1, '#b5a45a'); r(c, 22, 8, 3, 4, K.red);
  r(c, 42, 14, 20, 16, '#d6334b'); r(c, 44, 18, 16, 1, '#f3f0e6'); r(c, 44, 22, 12, 1, '#f3f0e6');
  r(c, 12, 38, 46, 2, '#3a72b5'); r(c, 12, 44, 30, 2, '#3a72b5');
}
function drawMug(c: C) {      // 36×36：「最好的主管」杯
  r(c, 6, 8, 22, 24, K.ink); r(c, 7, 9, 20, 22, '#f3f0e6'); r(c, 7, 9, 3, 22, '#fff'); r(c, 7, 27, 20, 4, '#cfcab8');
  r(c, 28, 12, 6, 12, K.ink); r(c, 28, 14, 4, 8, '#f3f0e6');
  r(c, 10, 14, 14, 2, '#d6334b'); r(c, 10, 19, 12, 1, K.paperLo); r(c, 10, 22, 10, 1, K.paperLo);
  r(c, 10, 2, 3, 5, 'rgba(255,255,255,0.35)'); r(c, 18, 0, 2, 6, 'rgba(255,255,255,0.25)');
}
function drawChair(c: C) {    // 48×48：辦公椅（俯視偏正面）
  r(c, 10, 6, 28, 22, K.ink); r(c, 11, 7, 26, 20, '#2a3350'); r(c, 11, 7, 26, 3, '#3a4770'); r(c, 14, 12, 20, 12, '#323c5e');
  r(c, 6, 28, 36, 12, K.ink); r(c, 7, 29, 34, 10, '#323c5e'); r(c, 7, 29, 34, 3, '#4a5680');
  r(c, 22, 40, 4, 4, K.steelLo); r(c, 10, 44, 28, 3, K.ink); r(c, 12, 45, 4, 2, K.steelHi); r(c, 32, 45, 4, 2, K.steelHi);
}
function cabinet(label: string) {
  return (c: C) => {          // 100×80：檔案櫃（三層抽屜）
    box(c, 0, 0, 100, 80, '#6a7284', '#8f98ac', '#454c5e');
    for (let i = 0; i < 3; i++) {
      const y = 4 + i * 25;
      r(c, 6, y, 88, 22, K.ink2); r(c, 7, y + 1, 86, 20, '#5a6274'); r(c, 7, y + 1, 86, 2, '#7a839a');
      r(c, 36, y + 9, 28, 4, K.steelHi); r(c, 38, y + 10, 24, 2, K.steelLo);
      r(c, 12, y + 4, 18, 8, K.paper); r(c, 14, y + 6, 14, 1, K.paperLo); r(c, 14, y + 9, 10, 1, K.paperLo);
    }
    r(c, 72, 4, 18, 10, '#d6334b'); text(c, label, 81, 10, 10, '#f3f0e6');
    r(c, 6, 76, 8, 4, K.ink); r(c, 86, 76, 8, 4, K.ink);
  };
}
function drawCopier(c: C) {   // 120×72：影印機（出紙口有紙）
  box(c, 0, 18, 120, 54, '#b5bac6', '#e3e7ee', '#7d8494');
  r(c, 4, 4, 112, 18, K.ink); r(c, 6, 6, 108, 14, '#8fb8d0'); r(c, 6, 6, 108, 3, '#c9e6f4'); r(c, 6, 18, 108, 2, '#5a7a8e');
  r(c, 10, 30, 60, 8, K.ink2); r(c, 12, 32, 56, 4, '#2a2f3c');
  r(c, 78, 28, 34, 16, K.ink); for (let i = 0; i < 6; i++) r(c, 82 + (i % 3) * 10, 31 + Math.floor(i / 3) * 6, 6, 4, i === 0 ? K.green : K.steel);
  r(c, 14, 40, 52, 4, '#fbfaf5'); r(c, 16, 41, 48, 1, K.paperLo);
  r(c, 8, 52, 104, 14, '#9aa0ae'); r(c, 12, 56, 96, 6, K.ink2);
  r(c, 8, 70, 10, 2, K.ink); r(c, 102, 70, 10, 2, K.ink);
}
function drawSafe(c: C) {     // 100×88：保險櫃（小燈亮）
  box(c, 0, 0, 100, 88, '#4a5164', '#6a7388', '#2a3040');
  r(c, 8, 8, 84, 72, K.ink2); r(c, 10, 10, 80, 68, '#3a4256'); r(c, 10, 10, 80, 3, '#5a6580');
  r(c, 14, 14, 72, 60, '#323a4c');
  r(c, 22, 24, 34, 40, K.ink); r(c, 24, 26, 30, 36, '#1a2030');                    // 密碼面板
  for (let i = 0; i < 9; i++) r(c, 27 + (i % 3) * 9, 30 + Math.floor(i / 3) * 9, 6, 6, '#8a94a8');
  r(c, 28, 56, 22, 4, '#0a1a10'); r(c, 30, 57, 8, 2, K.green);
  r(c, 66, 36, 18, 18, K.ink); r(c, 68, 38, 14, 14, K.steelHi); r(c, 73, 43, 4, 4, K.ink); r(c, 74, 34, 2, 4, K.steelHi);     // 轉盤
  r(c, 72, 18, 8, 6, K.red); r(c, 74, 19, 4, 4, '#ff9aa8');                            // 小燈
  r(c, 6, 84, 14, 4, K.ink); r(c, 80, 84, 14, 4, K.ink);
}
function drawBossDesk(c: C) { // 240×60：主管大辦公桌（皮革桌墊、感謝狀、冷掉的茶）
  box(c, 0, 14, 240, 46, '#4a2f20', '#6a4630', '#2a1a10');
  r(c, 3, 16, 234, 8, '#7a5238'); r(c, 3, 24, 234, 1, '#2a1a10');
  r(c, 40, 18, 100, 22, '#1a1a22'); r(c, 42, 19, 96, 3, '#2a2a36');                  // 桌墊
  r(c, 8, 30, 70, 26, '#3a2418'); r(c, 12, 34, 62, 18, '#2a180e'); r(c, 38, 40, 10, 4, '#c9a04a');
  r(c, 162, 30, 70, 26, '#3a2418'); r(c, 166, 34, 62, 18, '#2a180e'); r(c, 192, 40, 10, 4, '#c9a04a');
  box(c, 150, 0, 40, 30, '#e8d9a8', '#fff3c8', '#b5a45a'); r(c, 154, 4, 32, 2, '#a8822a'); text(c, '感謝狀', 170, 14, 10, '#6a4a10'); r(c, 156, 20, 28, 1, '#a8822a');
  r(c, 200, 10, 14, 14, K.ink); r(c, 201, 11, 12, 12, '#d9d6c8'); r(c, 214, 14, 5, 8, K.ink); r(c, 203, 8, 8, 3, 'rgba(255,255,255,0.12)');
  r(c, 60, 4, 4, 14, K.steelLo); r(c, 56, 2, 14, 4, '#c9a04a'); r(c, 62, 0, 10, 4, '#ffd36b');   // 檯燈
}
function drawPortrait(c: C) { // 80×60：空白相框
  box(c, 0, 0, 80, 60, '#8a6a2a', '#c9a04a', '#4a3a10');
  r(c, 8, 8, 64, 44, K.ink); r(c, 10, 10, 60, 40, '#3a3f52'); r(c, 10, 10, 60, 4, '#4b5168');
  // 沒有五官的人形（眼睛由場景另外疊上去，會跟著玩家轉）
  r(c, 28, 16, 24, 20, '#c9b8a0'); r(c, 28, 16, 24, 3, '#e0d2bd'); r(c, 18, 38, 44, 12, '#262b3c'); r(c, 36, 36, 8, 4, '#c9b8a0');
  r(c, 38, 50, 4, 2, '#d6334b');
  r(c, 22, 52, 36, 7, '#e8e4d4'); text(c, '模範輔導員', 40, 56, 6, '#3a3f52');
}
function drawSmileCup(c: C) {   // 20×20：歪歪的笑臉茶杯
  r(c, 3, 4, 12, 14, K.ink); r(c, 4, 5, 10, 12, '#f3f0e6'); r(c, 4, 5, 2, 12, '#fff'); r(c, 4, 14, 10, 3, '#cfcab8');
  r(c, 15, 7, 3, 7, K.ink); r(c, 15, 8, 2, 5, '#f3f0e6');
  r(c, 6, 8, 2, 2, K.ink); r(c, 10, 7, 2, 2, K.ink);                                  // 眼睛（高低不一）
  r(c, 6, 12, 1, 1, K.ink); r(c, 7, 13, 3, 1, K.ink); r(c, 10, 12, 1, 1, K.ink);      // 歪歪的笑
  r(c, 7, 0, 2, 3, 'rgba(255,255,255,0.35)');
}
function drawWater(c: C) {      // 40×60：飲水機（藍色指示燈）
  r(c, 6, 0, 28, 20, K.ink); r(c, 8, 2, 24, 16, '#8fc8e8'); r(c, 8, 2, 24, 3, '#c6e6f6'); r(c, 12, 8, 16, 8, '#6fb0d8');
  r(c, 4, 20, 32, 38, K.ink); r(c, 6, 22, 28, 34, '#dfe3ea'); r(c, 6, 22, 28, 3, '#fff'); r(c, 6, 53, 28, 3, '#a8aebb');
  r(c, 10, 28, 6, 4, '#3a72b5'); r(c, 24, 28, 6, 4, '#d6334b'); r(c, 16, 40, 8, 4, K.steelLo);
  r(c, 17, 36, 6, 2, K.ink);
  r(c, 28, 24, 2, 2, '#5fd0ff');
}
function drawSqueak(c: C) {   // 56×28：會吱吱叫的地板（鬆脫的木板）
  r(c, 0, 0, 56, 28, '#3a3a46'); r(c, 1, 1, 54, 26, '#4a4a58'); r(c, 1, 1, 54, 2, '#5f5f70');
  for (let x = 14; x < 56; x += 14) r(c, x, 1, 1, 26, '#2a2a34');
  [[4, 4], [50, 4], [4, 22], [50, 22]].forEach(([x, y]) => { r(c, x, y, 2, 2, '#8a8a9a'); });
  r(c, 22, 10, 14, 2, '#2a2a34');
}

// ── 門 ──
function doorTop(locked: boolean) {   // 52×48：後牆上的門（頂有門牌、鎖有讀卡燈）
  return (c: C) => {
    r(c, 0, 0, 52, 48, K.ink); r(c, 2, 2, 48, 46, '#5a4a38'); r(c, 2, 2, 48, 3, '#7a6448');
    r(c, 6, 8, 40, 40, '#3a2e22'); r(c, 8, 10, 36, 36, '#4a3a2a'); r(c, 8, 10, 36, 3, '#5f4a34');
    r(c, 10, 14, 14, 14, '#3a2e22'); r(c, 28, 14, 14, 14, '#3a2e22'); r(c, 10, 32, 14, 12, '#3a2e22'); r(c, 28, 32, 14, 12, '#3a2e22');
    r(c, 38, 28, 4, 6, K.steelHi);
    // 讀卡／密碼小盒
    r(c, 44, 18, 6, 12, K.ink); r(c, 45, 19, 4, 4, locked ? K.red : K.green);
    if (locked) dither(c, 38, 24, 12, 10, 'rgba(255,51,85,0.25)');
  };
}
function doorSide(left: boolean) {    // 28×72：側牆上的門洞（牆頂看過去一道深色門）
  return (c: C) => {
    r(c, 0, 0, 28, 72, K.ink);
    r(c, left ? 2 : 4, 4, 22, 64, '#2a2218'); r(c, left ? 4 : 6, 6, 18, 60, '#3a2e22');
    r(c, left ? 14 : 8, 34, 4, 6, K.steelHi);
    dither(c, left ? 4 : 6, 6, 18, 60, 'rgba(0,0,0,0.25)');
    r(c, left ? 26 : 0, 0, 2, 72, '#2c3348');
  };
}
function doorBottom(c: C) {           // 72×20：下牆的門（門框上緣＋腳墊）
  r(c, 0, 0, 72, 20, K.ink); r(c, 2, 2, 68, 12, '#3a2e22'); r(c, 2, 2, 68, 3, '#5f4a34'); r(c, 30, 8, 12, 3, K.steelHi);
  r(c, 8, 15, 56, 4, '#2a2218');
}

// ════════ 精緻化：光影、顆粒、地面痕跡與房間專屬的擺設（只畫在底圖裡，不擋路）════════

// 橢圓放射光（地板光池、落地燈）
function pool(c: C, cx: number, cy: number, rx: number, ry: number, rgb: string, a: number) {
  c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},${a * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
}
function shadowStrip(c: C, x: number, y: number, w: number, h: number, vertical: boolean, a: number, dir: 1 | -1 = 1) {
  const g = vertical ? c.createLinearGradient(x, 0, x + w * dir, 0) : c.createLinearGradient(0, y, 0, y + h * dir);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(vertical ? Math.min(x, x + w * dir) : x, vertical ? y : Math.min(y, y + h * dir), vertical ? w : w, vertical ? h : h);
}
// 整張底圖的底光：牆角環境遮蔽、天花板燈在地板上的光池、細顆粒、牆面汙漬
function polish(c: C, room: string, seed: number) {
  const rnd = rng(seed);
  // 牆腳與兩側的環境遮蔽
  shadowStrip(c, 0, TOP, W2, 70, false, 0.55);
  shadowStrip(c, 24, TOP, 90, H2 - TOP - 20, true, 0.4);
  shadowStrip(c, W2 - 24, TOP, 90, H2 - TOP - 20, true, 0.4, -1);
  shadowStrip(c, 0, H2 - 20, W2, 60, false, 0.35, -1);
  // 日光燈／螢幕在地板上的光池
  (NIGHT_LIGHTS[room] ?? []).forEach(l => {
    const cx = l.x * 2, cy = Math.min(H2 - 60, l.y * 2 + 150), rgb = [(l.tint >> 16) & 255, (l.tint >> 8) & 255, l.tint & 255].join(',');
    pool(c, cx, cy, 120 + l.s * 14, 56 + l.s * 6, rgb, Math.min(0.2, l.a * 0.7));
  });
  // 牆面汙漬與水痕（垂直）
  for (let i = 0; i < 9; i++) {
    const x = 30 + Math.floor(rnd() * 900), h = 8 + Math.floor(rnd() * 26);
    dither(c, x, 6, 2 + Math.floor(rnd() * 3), h, 'rgba(0,0,0,0.18)', undefined, i);
  }
  // 地板顆粒：深淺混合的細點，避免一大片平塗
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(rnd() * W2), y = TOP + 4 + Math.floor(rnd() * (H2 - TOP - 24));
    r(c, x, y, 1 + (i & 1), 1, i % 3 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)');
  }
}
function paper(c: C, x: number, y: number, a = 0) {
  c.save(); c.translate(x, y); c.rotate(a);
  r(c, 0, 0, 14, 18, 'rgba(0,0,0,0.25)'); r(c, -1, -1, 14, 18, K.paper); r(c, 1, 3, 10, 1, K.paperLo); r(c, 1, 7, 8, 1, K.paperLo); r(c, 1, 11, 10, 1, K.paperLo);
  c.restore();
}
function boxStack(c: C, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const w = 52 - i * 6, bx = x + i * 3, by = y - i * 30;
    r(c, bx - 2, by + 28, w + 4, 6, 'rgba(0,0,0,0.3)');
    r(c, bx, by, w, 30, K.ink); r(c, bx + 1, by + 1, w - 2, 28, i % 2 ? '#8a6c46' : '#9a7c54'); r(c, bx + 1, by + 1, w - 2, 3, '#b8986a');
    r(c, bx + w / 2 - 6, by + 8, 12, 4, '#d9d6c8'); r(c, bx + 1, by + 24, w - 2, 4, 'rgba(0,0,0,0.2)');
  }
}
function floorChair(c: C, x: number, y: number, col = '#2a3350') {
  r(c, x + 2, y + 34, 32, 6, 'rgba(0,0,0,0.3)');
  r(c, x + 6, y, 24, 22, K.ink); r(c, x + 7, y + 1, 22, 20, col); r(c, x + 7, y + 1, 22, 3, 'rgba(255,255,255,0.18)');
  r(c, x + 2, y + 20, 32, 12, K.ink); r(c, x + 3, y + 21, 30, 10, col); r(c, x + 3, y + 21, 30, 3, 'rgba(255,255,255,0.15)');
  r(c, x + 16, y + 32, 4, 6, K.steelLo);
}
function cable(c: C, pts: number[][], col = '#0a0c12') {
  c.strokeStyle = col; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; c.stroke();
}

// ── 會擋路的家具（NightRoom 把它們當成有碰撞的物件擺）──
function drawDeskChair(c: C) {      // 48×48：塞在桌邊的辦公椅
  floorChair(c, 6, 2, '#2a3350');
}
function drawBin(c: C) {            // 44×52：滿出紙的垃圾桶
  r(c, 4, 46, 36, 6, 'rgba(0,0,0,0.3)');
  r(c, 4, 18, 36, 32, K.ink); r(c, 5, 19, 34, 30, '#3b404c'); r(c, 5, 19, 4, 30, '#566078'); r(c, 6, 40, 32, 2, '#2b3140');
  r(c, 2, 14, 40, 6, K.ink); r(c, 3, 15, 38, 4, '#566078');
  r(c, 12, 4, 14, 14, K.paper); r(c, 14, 8, 10, 1, K.paperLo); r(c, 24, 0, 10, 14, K.paperLo); r(c, 26, 4, 6, 1, '#8a8676');
}
function drawBucket(c: C) {         // 44×100：拖把與水桶
  r(c, 21, 2, 4, 66, '#b5651d'); r(c, 22, 2, 1, 66, '#d98a3c');
  r(c, 6, 0, 32, 12, '#d9d6c8'); for (let i = 0; i < 6; i++) r(c, 6 + i * 6, 10, 3, 14, '#b0ac98');
  r(c, 4, 94, 36, 6, 'rgba(0,0,0,0.3)');
  r(c, 4, 62, 36, 36, K.ink); r(c, 5, 63, 34, 34, '#3a72b5'); r(c, 5, 63, 34, 5, '#5a92d5'); r(c, 8, 70, 28, 14, 'rgba(160,210,240,0.45)'); r(c, 5, 92, 34, 5, '#2a5288');
}
function drawBoxes3(c: C) {         // 60×96
  boxStack(c, 4, 66, 3);
}
function drawBoxes2(c: C) {         // 56×66
  boxStack(c, 2, 36, 2);
}
function drawLadder(c: C) {         // 44×140：靠牆的木梯
  r(c, 4, 0, 6, 140, K.ink); r(c, 5, 1, 4, 138, K.woodHi); r(c, 34, 0, 6, 140, K.ink); r(c, 35, 1, 4, 138, K.woodHi);
  for (let y = 14; y < 134; y += 24) { r(c, 8, y, 28, 6, K.ink); r(c, 9, y + 1, 26, 4, K.wood); r(c, 9, y + 1, 26, 1, '#a98458'); }
  r(c, 2, 136, 10, 4, 'rgba(0,0,0,0.3)'); r(c, 32, 136, 10, 4, 'rgba(0,0,0,0.3)');
}
function drawCart(c: C) {           // 80×70：堆著卷宗的推車
  for (let i = 0; i < 5; i++) r(c, 8 + i * 14, 6 - (i % 2) * 6, 10, 20 + (i % 2) * 6, ['#d6334b', '#3a72b5', '#e8c547', '#5fd38a', '#d9d6c8'][i]);
  r(c, 4, 24, 72, 4, K.ink); r(c, 5, 25, 70, 2, '#8f98ac');
  r(c, 4, 28, 72, 30, K.ink); r(c, 6, 30, 68, 26, '#6a7284'); r(c, 6, 30, 68, 4, '#8f98ac'); r(c, 16, 38, 20, 6, K.paper); r(c, 44, 38, 20, 6, K.paper);
  r(c, 8, 60, 12, 10, K.ink); r(c, 60, 60, 12, 10, K.ink); r(c, 10, 62, 8, 6, K.steelHi); r(c, 62, 62, 8, 6, K.steelHi);
}
function drawLamp(c: C) {           // 28×100：落地燈（燈亮）
  r(c, 12, 14, 4, 78, K.ink); r(c, 13, 14, 2, 78, '#8a6a2a');
  r(c, 2, 0, 24, 20, K.ink); r(c, 3, 1, 22, 17, '#ffe2a8'); r(c, 3, 1, 22, 4, '#fff3c8'); r(c, 3, 14, 22, 4, '#e8c06a');
  r(c, 4, 92, 20, 8, K.ink); r(c, 5, 93, 18, 6, '#4a3a1a');
}
function drawGolf(c: C) {           // 44×100：高爾夫球袋
  for (let i = 0; i < 4; i++) { r(c, 10 + i * 8, 0 + (i % 2) * 8, 3, 36, K.steelHi); r(c, 8 + i * 8, (i % 2) * 8, 7, 7, ['#d6334b', '#3a72b5', '#e8c547', '#5fd38a'][i]); }
  r(c, 4, 94, 36, 6, 'rgba(0,0,0,0.3)');
  r(c, 6, 30, 32, 66, K.ink); r(c, 8, 32, 28, 62, '#5a3a22'); r(c, 8, 32, 5, 62, '#7a5030'); r(c, 8, 50, 28, 4, '#d6334b'); r(c, 14, 62, 16, 14, K.ink); r(c, 15, 63, 14, 12, '#7a5030');
}
function drawBossChair(c: C) {      // 56×60：高背主管椅（皮革）
  r(c, 8, 2, 40, 34, K.ink); r(c, 10, 4, 36, 30, '#2a1a22'); r(c, 10, 4, 36, 5, '#4a2c3c'); r(c, 16, 10, 24, 20, '#3a2230');
  r(c, 4, 34, 48, 16, K.ink); r(c, 6, 36, 44, 12, '#3a2230'); r(c, 6, 36, 44, 4, '#5a3a4c');
  r(c, 26, 50, 4, 6, K.steelLo); r(c, 14, 54, 28, 4, K.ink); r(c, 16, 55, 4, 3, K.steelHi); r(c, 36, 55, 4, 3, K.steelHi);
}
function drawSofa(c: C) {           // 200×72：皮沙發（坐墊有人形凹陷）
  r(c, 4, 66, 192, 6, 'rgba(0,0,0,0.3)');
  r(c, 0, 8, 200, 60, K.ink); r(c, 2, 10, 196, 56, '#5a2a3a'); r(c, 2, 10, 196, 8, '#7a3a4e');
  r(c, 0, 24, 14, 44, K.ink); r(c, 2, 26, 10, 40, '#7a3a4e'); r(c, 186, 24, 14, 44, K.ink); r(c, 188, 26, 10, 40, '#7a3a4e');
  for (let i = 0; i < 3; i++) { r(c, 16 + i * 56, 28, 52, 34, '#6a3347'); r(c, 16 + i * 56, 28, 52, 4, '#8a4a60'); r(c, 16 + i * 56, 58, 52, 4, '#4a2230'); }
  dither(c, 72, 34, 40, 22, 'rgba(0,0,0,0.25)');
  for (let x = 20; x < 190; x += 12) r(c, x, 12, 2, 2, '#c9a04a');
}
function drawCoffeeTable(c: C) {    // 100×48：玻璃茶几
  r(c, 4, 44, 92, 4, 'rgba(0,0,0,0.3)'); r(c, 6, 30, 6, 16, K.ink); r(c, 88, 30, 6, 16, K.ink);
  r(c, 0, 8, 100, 28, K.ink); r(c, 2, 10, 96, 24, '#4a3a2a'); r(c, 2, 10, 96, 4, '#6a5238'); r(c, 6, 14, 88, 16, 'rgba(160,200,230,0.3)');
  r(c, 12, 2, 18, 12, '#f3f0e6'); r(c, 14, 4, 14, 2, K.paperLo); r(c, 64, 0, 22, 12, K.ink); r(c, 65, 1, 20, 10, '#d9d6c8');
}
function drawLiquor(c: C) {         // 140×80：酒櫃（其實是茶葉櫃）
  box(c, 0, 0, 140, 80, '#4a2f20', '#6a4630', '#2a1a10');
  r(c, 8, 8, 124, 40, '#1a1410'); r(c, 10, 10, 120, 36, 'rgba(160,200,230,0.14)'); r(c, 10, 28, 120, 2, '#4a3320');
  for (let i = 0; i < 8; i++) { r(c, 14 + i * 14, 12, 10, 16, i % 3 ? '#3a6a3a' : '#7a4a1a'); r(c, 16 + i * 14, 8, 6, 5, '#d9d6c8'); }
  for (let i = 0; i < 6; i++) { r(c, 14 + i * 20, 32, 14, 12, '#c9a04a'); r(c, 14 + i * 20, 32, 14, 3, '#ffe2a8'); }
  r(c, 8, 54, 58, 20, '#3a2418'); r(c, 74, 54, 58, 20, '#3a2418'); r(c, 34, 62, 6, 3, '#c9a04a'); r(c, 100, 62, 6, 3, '#c9a04a');
}
function drawTrophy(c: C) {         // 96×72：獎盃櫃（年度最佳午休）
  box(c, 0, 0, 96, 72, '#4a2f20', '#6a4630', '#2a1a10');
  r(c, 6, 6, 84, 44, '#1a1410'); r(c, 8, 8, 80, 40, 'rgba(160,200,230,0.14)'); r(c, 8, 28, 80, 2, '#4a3320');
  [[14, 24], [44, 20], [68, 24]].forEach(([x, y]) => { r(c, x, y, 14, 6, '#c9a04a'); r(c, x + 5, y - 10, 4, 12, '#c9a04a'); r(c, x - 2, y - 18, 18, 10, '#e8c870'); r(c, x - 2, y - 18, 18, 2, '#fff3c8'); r(c, x + 4, y + 6, 6, 4, K.ink); });
  r(c, 12, 34, 20, 10, K.paper); r(c, 40, 36, 20, 8, '#c9a04a'); text(c, '午休', 50, 40, 8, '#6a4a10'); r(c, 6, 56, 84, 12, '#3a2418');
}
function drawGlobe(c: C) {          // 36×36 小地球儀（放桌上，沒用到時留著擴充）
  r(c, 12, 30, 12, 4, K.ink); r(c, 16, 24, 4, 8, '#8a6a2a'); c.fillStyle = K.ink; c.beginPath(); c.arc(18, 14, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3a72b5'; c.beginPath(); c.arc(18, 14, 11, 0, Math.PI * 2); c.fill(); r(c, 10, 8, 8, 6, '#5fd38a'); r(c, 18, 14, 6, 6, '#5fd38a');
}

// ── 房間底圖的地面小物（可以踩過的：紙張、電線、積水、地上的光）──
function decorOffice(c: C) {
  paper(c, 250, 250, -0.3); paper(c, 262, 262, 0.4); paper(c, 760, 300, 0.2); paper(c, 600, 460, -0.5); paper(c, 150, 470, 0.7);
  cable(c, [[26, 120], [60, 130], [110, 126], [150, 140]]); cable(c, [[934, 130], [890, 138], [850, 132]]);
  dither(c, 220, 300, 240, 40, 'rgba(255,255,255,0.05)'); pool(c, 800, 380, 24, 10, '70,45,25', 0.35);
}
function decorPantry(c: C) {
  pool(c, 500, 420, 70, 18, '140,190,215', 0.22); pool(c, 600, 300, 34, 10, '140,190,215', 0.18);
  box(c, 150, 12, 36, 38, K.steelHi); r(c, 154, 16, 28, 14, '#e8eaf0'); r(c, 160, 34, 16, 10, '#c9ced8'); text(c, '紙巾', 168, 23, 10, K.ink);
  paper(c, 400, 280, 0.3); paper(c, 620, 380, -0.2);
}
function decorCctv(c: C) {
  cable(c, [[200, 140], [260, 180], [360, 170], [420, 210], [520, 200]]); cable(c, [[760, 160], [700, 200], [640, 230], [560, 250]], '#14161f');
  box(c, 600, 10, 60, 40, '#e8e0c8'); r(c, 604, 14, 52, 6, K.red); text(c, '請勿喧嘩', 630, 32, 10, K.ink); r(c, 626, 7, 8, 4, K.red);
  pool(c, 480, 380, 60, 16, '95,208,255', 0.1); paper(c, 330, 320, 0.5);
}
function decorArchive(c: C) {
  paper(c, 420, 250, 0.4); paper(c, 436, 262, -0.6); paper(c, 360, 460, 0.2); paper(c, 560, 330, 0.9); paper(c, 700, 440, -0.3);
}
function decorBoss(c: C) {
  // 落地燈的暖光池、地毯上的高爾夫球、牆上的掛畫與勳章（家具另外擺成有碰撞的物件）
  pool(c, 74, 220, 100, 44, '255,226,168', 0.24);
  for (let i = 0; i < 4; i++) { r(c, 560 + i * 12, 430 + (i % 2) * 4, 8, 8, '#f3f0e6'); r(c, 560 + i * 12, 436 + (i % 2) * 4, 8, 2, '#c8c4b4'); }
  box(c, 210, 12, 70, 34, '#8a6a2a'); r(c, 214, 16, 62, 26, '#1a2038'); r(c, 222, 24, 46, 10, '#3a72b5'); r(c, 236, 20, 18, 18, '#e7bf55');    // 掛畫（「年度績效」）
  [[640, 20], [664, 20], [688, 20]].forEach(([x, y]) => { c.fillStyle = '#c9a04a'; c.beginPath(); c.arc(x, y + 8, 9, 0, Math.PI * 2); c.fill(); r(c, x - 2, y + 16, 4, 14, '#d6334b'); });  // 勳章
  paper(c, 500, 380, 0.4);
}

const wrapBg = (draw: (c: C) => void, room: string, seed: number, decor: (c: C) => void) => (c: C) => { draw(c); decor(c); polish(c, room, seed); };

// key → 尺寸與畫法
export const NIGHT_ART: Record<string, ArtDef> = {
  'bg-night-office': { w: W2, h: H2, draw: wrapBg(bgOffice, 'office', 101, decorOffice) },
  'bg-night-pantry': { w: W2, h: H2, draw: wrapBg(bgPantry, 'pantry', 102, decorPantry) },
  'bg-night-cctv': { w: W2, h: H2, draw: wrapBg(bgCctv, 'cctv', 103, decorCctv) },
  'bg-night-archive': { w: W2, h: H2, draw: wrapBg(bgArchive, 'archive', 104, decorArchive) },
  'bg-night-boss': { w: W2, h: H2, draw: wrapBg(bgBoss, 'boss', 105, decorBoss) },
  'np-desk1': { w: 120, h: 48, draw: drawDesk }, 'np-desk2': { w: 120, h: 48, draw: drawDesk }, 'np-desk3': { w: 120, h: 48, draw: drawDesk },
  'np-plant': { w: 40, h: 44, draw: drawPlant },
  'np-smilecup': { w: 20, h: 20, draw: drawSmileCup }, 'np-water': { w: 40, h: 60, draw: drawWater },
  'np-fridge': { w: 72, h: 88, draw: drawFridge },
  'np-tea': { w: 220, h: 52, draw: drawTea },
  'np-cups': { w: 140, h: 52, draw: drawCups },
  'np-trashB': { w: 44, h: 52, draw: drawTrashB },
  'np-table': { w: 220, h: 80, draw: drawTable },
  'np-console': { w: 240, h: 60, draw: drawConsole },
  'np-note': { w: 72, h: 60, draw: drawNote },
  'np-mug': { w: 36, h: 36, draw: drawMug },
  'np-chair': { w: 48, h: 48, draw: drawChair },
  'np-c1': { w: 100, h: 80, draw: cabinet('A') }, 'np-c2': { w: 100, h: 80, draw: cabinet('B') }, 'np-c3': { w: 100, h: 80, draw: cabinet('C') },
  'np-c4': { w: 100, h: 80, draw: cabinet('D') }, 'np-c5': { w: 100, h: 80, draw: cabinet('E') }, 'np-c6': { w: 100, h: 80, draw: cabinet('F') },
  'np-copier': { w: 120, h: 72, draw: drawCopier },
  'np-safe': { w: 100, h: 88, draw: drawSafe },
  'np-bossdesk': { w: 240, h: 60, draw: drawBossDesk },
  'np-portrait': { w: 80, h: 60, draw: drawPortrait },
  'np-squeak': { w: 56, h: 28, draw: drawSqueak },
  'np-deskchair': { w: 48, h: 48, draw: drawDeskChair }, 'np-bin': { w: 44, h: 52, draw: drawBin }, 'np-bucket': { w: 44, h: 100, draw: drawBucket },
  'np-boxes3': { w: 60, h: 96, draw: drawBoxes3 }, 'np-boxes2': { w: 56, h: 66, draw: drawBoxes2 }, 'np-ladder': { w: 44, h: 140, draw: drawLadder }, 'np-cart': { w: 80, h: 70, draw: drawCart },
  'np-lamp': { w: 28, h: 100, draw: drawLamp }, 'np-golf': { w: 44, h: 100, draw: drawGolf }, 'np-bosschair': { w: 56, h: 60, draw: drawBossChair },
  'np-sofa': { w: 200, h: 72, draw: drawSofa }, 'np-coffeetable': { w: 100, h: 48, draw: drawCoffeeTable }, 'np-liquor': { w: 140, h: 80, draw: drawLiquor },
  'np-trophy': { w: 96, h: 72, draw: drawTrophy }, 'np-globe': { w: 36, h: 36, draw: drawGlobe },
  'nd-top': { w: 52, h: 48, draw: doorTop(false) },
  'nd-top-lock': { w: 52, h: 48, draw: doorTop(true) },
  'nd-side-l': { w: 28, h: 72, draw: doorSide(true) },
  'nd-side-r': { w: 28, h: 72, draw: doorSide(false) },
  'nd-bottom': { w: 72, h: 20, draw: doorBottom },
};

// 每個房間的光源：x,y＝世界座標、tint＝顏色、s＝光暈大小、a＝亮度、flicker＝閃爍（0 不閃）
export interface NLight { x: number; y: number; tint: number; s: number; a: number; flicker?: number }
export const NIGHT_LIGHTS: Record<string, NLight[]> = {
  office: [
    { x: 75, y: 22, tint: 0xb8cfff, s: 5, a: 0.22 }, { x: 165, y: 22, tint: 0xb8cfff, s: 5, a: 0.2 }, { x: 255, y: 22, tint: 0xb8cfff, s: 5, a: 0.12, flicker: 0.5 },
    { x: 345, y: 22, tint: 0xb8cfff, s: 5, a: 0.2 }, { x: 420, y: 22, tint: 0xb8cfff, s: 5, a: 0.2 },
    { x: 180, y: 52, tint: 0x5fd0ff, s: 2.4, a: 0.22, flicker: 0.1 }, { x: 260, y: 52, tint: 0x5fd0ff, s: 2.4, a: 0.2, flicker: 0.1 }, { x: 340, y: 52, tint: 0x5fd0ff, s: 2.4, a: 0.22, flicker: 0.1 },
    { x: 240, y: 252, tint: 0x5fd38a, s: 4, a: 0.2 },
    { x: 34, y: 150, tint: 0x4aa8ff, s: 3.4, a: 0.3, flicker: 0.25 },   // 飲水機的藍光
  ],
  pantry: [
    { x: 120, y: 24, tint: 0xcfe8ff, s: 6, a: 0.22 }, { x: 350, y: 24, tint: 0xcfe8ff, s: 5, a: 0.12, flicker: 0.6 },
    { x: 74, y: 60, tint: 0x9adfff, s: 3, a: 0.18 }, { x: 245, y: 44, tint: 0xffa860, s: 3, a: 0.16 },
  ],
  cctv: [
    { x: 100, y: 50, tint: 0x5fd0ff, s: 5, a: 0.28, flicker: 0.15 }, { x: 250, y: 44, tint: 0x5fd0ff, s: 6, a: 0.3, flicker: 0.1 },
    { x: 40, y: 20, tint: 0x5fd38a, s: 2, a: 0.2 }, { x: 440, y: 20, tint: 0xff4d5e, s: 2, a: 0.18, flicker: 0.8 },
  ],
  archive: [
    { x: 240, y: 22, tint: 0xffe2a8, s: 6, a: 0.2, flicker: 0.4 }, { x: 370, y: 30, tint: 0xb8cfff, s: 4, a: 0.12 },
    { x: 240, y: 112, tint: 0xff9a7a, s: 2, a: 0.14 },
  ],
  boss: [
    { x: 240, y: 28, tint: 0x8a9fff, s: 8, a: 0.14 }, { x: 240, y: 52, tint: 0xffd36b, s: 2.4, a: 0.24 },
    { x: 150, y: 124, tint: 0xffd36b, s: 3, a: 0.22 }, { x: 240, y: 54, tint: 0x5fd38a, s: 1.6, a: 0.3, flicker: 0.4 },
  ],
};
