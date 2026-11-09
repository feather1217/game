// 第五科・巷口（Fork）的底圖：黃昏轉夜的台灣小巷。960×540（兩倍精細度），key＝bg-fork。
// 由上到下：漸層天空（點描過渡）→ 遠景樓群 → 近景騎樓店面（亮著的店家、鐵捲門、招牌）→ 人行道 → 柏油路。
// 人行道在遊戲座標 y=150～180（底圖 300～360），主角與大叔站在上面。

import { C, ArtDef, r, dither, rng, text } from './lobby';

const W2 = 960, H2 = 540;
const SIDEWALK = 300, CURB = 362;

function sky(c: C) {
  // 漸層帶＋帶與帶之間用點描混色，不會有硬邊
  const bands: [number, string][] = [
    [0, '#10152e'], [40, '#161c3a'], [80, '#1f2448'], [120, '#2b2c55'], [160, '#40376a'],
    [196, '#5c4678'], [226, '#82507c'], [250, '#b25f7c'], [272, '#dc7f78'], [290, '#f2a578'],
  ];
  bands.forEach(([y, col], i) => {
    const y1 = i + 1 < bands.length ? bands[i + 1][0] : SIDEWALK;
    r(c, 0, y, W2, y1 - y, col);
    if (i + 1 < bands.length) {
      const next = bands[i + 1][1];
      for (let k = 0; k < 8; k += 2) dither(c, 0, y1 - 8 + k, W2, 2, next, undefined, k);
    }
  });
  // 星星
  const st = rng(7);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(st() * W2), y = Math.floor(st() * 170);
    r(c, x, y, 2, 2, i % 7 === 0 ? '#ffffff' : '#cfd6ff');
    if (i % 11 === 0) { r(c, x - 2, y, 6, 2, 'rgba(255,255,255,0.35)'); r(c, x, y - 2, 2, 6, 'rgba(255,255,255,0.35)'); }
  }
  // 細長的雲（被地平線染紅）
  const cl = rng(19);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(cl() * 900), y = 150 + Math.floor(cl() * 110), w = 60 + Math.floor(cl() * 140);
    r(c, x, y, w, 4, 'rgba(240,150,130,0.55)'); r(c, x + 12, y - 4, w - 30, 4, 'rgba(255,190,150,0.45)'); r(c, x + 6, y + 4, w - 20, 2, 'rgba(100,60,110,0.5)');
  }
  // 月亮（右上）：月牙＋光暈點描
  const mx = 820, my = 64;
  dither(c, mx - 40, my - 40, 80, 80, 'rgba(255,245,210,0.12)', (x, y) => (x - mx) ** 2 + (y - my) ** 2 < 1600);
  c.fillStyle = '#f7f0cc'; c.beginPath(); c.arc(mx, my, 20, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1b2142'; c.beginPath(); c.arc(mx + 9, my - 6, 18, 0, Math.PI * 2); c.fill();
}

// 遠景樓群：偏紫的剪影，有稀疏的窗燈與屋頂水塔
function farCity(c: C) {
  const rnd = rng(23);
  for (let x = -10; x < W2;) {
    const w = 60 + Math.floor(rnd() * 70), h = 90 + Math.floor(rnd() * 120), y = 300 - h;
    r(c, x, y, w, h, '#2d2a4e'); r(c, x, y, w, 3, '#3a3660'); r(c, x + w - 4, y, 4, h, '#232042');
    for (let wy = y + 10; wy < 292; wy += 12) for (let wx = x + 8; wx < x + w - 10; wx += 10) if (rnd() < 0.22) r(c, wx, wy, 4, 5, '#d9b26a');
    if (rnd() < 0.5) { r(c, x + 12, y - 14, 18, 14, '#25223f'); r(c, x + 10, y - 16, 22, 3, '#3a3660'); r(c, x + 18, y - 26, 2, 12, '#25223f'); }
    if (rnd() < 0.4) { r(c, x + w / 2, y - 30, 2, 30, '#25223f'); r(c, x + w / 2 - 6, y - 24, 14, 2, '#25223f'); r(c, x + w / 2 - 1, y - 32, 4, 3, '#ff4d5e'); }
    x += w + Math.floor(rnd() * 6);
  }
  // 地平線的霧
  dither(c, 0, 240, W2, 60, 'rgba(240,150,130,0.18)');
}

// 一棟近景公寓：五層樓，每層有窗、冷氣、鐵窗；底下是騎樓店面
function building(c: C, x: number, w: number, floors: number, tone: string, hi: string, lo: string, seed: number, shop: 'noodle' | 'closed' | 'store' | 'lobby') {
  const rnd = rng(seed);
  const top = 300 - 36 - floors * 40;
  r(c, x, top, w, 336 - top, tone); r(c, x, top, w, 4, hi); r(c, x + w - 6, top, 6, 300 - top, lo); r(c, x, top, 4, 300 - top, hi);
  // 屋頂女兒牆、水塔、天線
  r(c, x - 2, top - 6, w + 4, 8, lo); r(c, x - 2, top - 6, w + 4, 2, hi);
  if (rnd() < 0.7) { r(c, x + 14, top - 28, 24, 22, '#3a3f58'); r(c, x + 12, top - 30, 28, 3, '#4a5070'); for (let i = 0; i < 3; i++) r(c, x + 18 + i * 8, top - 26, 1, 18, '#2a2e44'); }
  r(c, x + w - 30, top - 34, 2, 28, '#20243a'); r(c, x + w - 38, top - 28, 18, 2, '#20243a'); r(c, x + w - 36, top - 20, 14, 2, '#20243a');
  // 樓層：窗戶（亮／暗），鐵窗，冷氣機，曬衣桿
  for (let f = 0; f < floors; f++) {
    const fy = top + 14 + f * 40;
    r(c, x, fy + 34, w, 3, lo);                                    // 樓板線
    const cols = Math.floor((w - 24) / 36);
    for (let i = 0; i < cols; i++) {
      const wx = x + 14 + i * 36, on = rnd() < 0.42;
      r(c, wx - 2, fy - 2, 28, 28, '#0d0f1a');
      r(c, wx, fy, 24, 24, on ? (rnd() < 0.5 ? '#f2cf7a' : '#e6b25a') : '#141a30');
      if (on) { r(c, wx, fy, 24, 3, '#fff0b8'); r(c, wx + 11, fy, 2, 24, 'rgba(60,40,20,0.55)'); if (rnd() < 0.5) r(c, wx + 4, fy + 12, 8, 12, 'rgba(80,50,30,0.7)'); }
      else { r(c, wx + 2, fy + 2, 8, 20, 'rgba(120,150,220,0.12)'); r(c, wx + 11, fy, 2, 24, '#0d0f1a'); }
      // 鐵窗格
      for (let g = 0; g < 4; g++) r(c, wx - 2, fy + 3 + g * 6, 28, 1, '#6a7090'); r(c, wx + 6, fy - 2, 1, 28, '#6a7090'); r(c, wx + 17, fy - 2, 1, 28, '#6a7090');
      if (rnd() < 0.28) { r(c, wx + 4, fy + 26, 18, 8, '#c9ced8'); r(c, wx + 4, fy + 26, 18, 2, '#e8ecf2'); r(c, wx + 6, fy + 30, 14, 1, '#8a90a0'); }   // 冷氣
      if (rnd() < 0.18) { r(c, wx - 4, fy - 8, 36, 1, '#8a90a0'); for (let k = 0; k < 4; k++) r(c, wx + k * 9, fy - 7, 5, 10, ['#d6334b', '#e8e0d0', '#3a72b5', '#e8c547'][k]); } // 曬衣
    }
  }
  // 騎樓：柱子＋店面
  const sy = 300 - 36;
  r(c, x, sy, w, 36, '#0f1120');
  r(c, x, sy - 3, w, 6, '#262a44'); r(c, x, sy - 3, w, 1, '#3a4060');
  for (let px = x + 4; px < x + w; px += 150) { r(c, px, sy, 10, 36, '#2a2e48'); r(c, px, sy, 2, 36, '#3a4060'); }
  if (shop === 'noodle') {
    r(c, x + 24, sy + 6, w - 70, 28, '#f2c46a'); r(c, x + 24, sy + 6, w - 70, 3, '#fff0b8');
    for (let i = 0; i < 6; i++) r(c, x + 30 + i * ((w - 90) / 5), sy + 12, 10, 14, i % 2 ? 'rgba(90,50,20,0.45)' : 'rgba(255,255,255,0.35)');
    r(c, x + 20, sy + 2, w - 62, 8, '#b6312b'); for (let i = 0; i < (w - 62) / 12; i++) r(c, x + 20 + i * 12, sy + 2, 6, 8, '#f3f0e6');   // 紅白遮陽棚
    r(c, x + 28, sy - 14, 54, 14, '#7a1f1f'); r(c, x + 28, sy - 14, 54, 2, '#c9443a'); text(c, '麵 店', x + 55, sy - 7, 11, '#ffe9b0');
    for (let i = 0; i < 3; i++) { r(c, x + 120 + i * 30, sy + 10, 2, 6, '#2a2e48'); r(c, x + 112 + i * 30, sy + 16, 18, 14, '#d6334b'); r(c, x + 114 + i * 30, sy + 18, 14, 2, '#ff7a8c'); }    // 紅燈籠
    dither(c, x + 10, sy + 36, w - 20, 24, 'rgba(242,196,106,0.22)', undefined, 0);                                                     // 光灑在地上
  } else if (shop === 'store') {
    r(c, x + 16, sy + 4, w - 40, 30, '#cfe8ff'); r(c, x + 16, sy + 4, w - 40, 4, '#ffffff'); r(c, x + 16, sy + 30, w - 40, 4, '#9ab8d0');
    for (let i = 0; i < 5; i++) { r(c, x + 24 + i * ((w - 70) / 5), sy + 12, 18, 14, ['#d6334b', '#3a72b5', '#e8c547', '#5fd38a', '#e8e0d0'][i]); }
    r(c, x + 12, sy - 12, w - 32, 12, '#124a8a'); r(c, x + 12, sy - 12, w - 32, 2, '#3a8ae0'); r(c, x + 12, sy - 4, w - 32, 3, '#e8723a'); text(c, '24H 便利店', x + w / 2 - 4, sy - 6, 10, '#ffffff');
    dither(c, x + 6, sy + 36, w - 20, 26, 'rgba(207,232,255,0.2)');
  } else if (shop === 'lobby') {
    r(c, x + 24, sy + 6, 72, 30, '#1a1e34'); r(c, x + 26, sy + 8, 68, 28, '#e8c06a'); r(c, x + 59, sy + 8, 2, 28, '#3a3020');
    r(c, x + 110, sy + 10, 40, 24, '#1a1e34'); for (let i = 0; i < 6; i++) r(c, x + 114 + (i % 3) * 12, sy + 13 + Math.floor(i / 3) * 10, 8, 7, '#8a90a8');   // 信箱
    r(c, x + 22, sy - 12, 76, 12, '#26324d'); r(c, x + 22, sy - 12, 76, 2, '#e7bf55'); text(c, '安 居 大 樓', x + 60, sy - 5, 10, '#e7bf55');
  } else {
    // 鐵捲門：凹槽＋塗鴉＋出租貼紙
    r(c, x + 16, sy + 4, w - 40, 32, '#4a5068'); for (let yy = sy + 6; yy < sy + 36; yy += 4) r(c, x + 16, yy, w - 40, 1, '#343a52');
    r(c, x + 16, sy + 4, w - 40, 2, '#6a7090'); r(c, x + w / 2 - 6, sy + 28, 12, 4, '#8a90a8');
    r(c, x + 34, sy + 10, 16, 14, '#e8c547'); text(c, '出租', x + 42, sy + 17, 8, '#1a1a1a'); r(c, x + 70, sy + 12, 22, 3, '#d6334b'); r(c, x + 74, sy + 18, 14, 3, '#3a72b5');
  }
}

function sidewalkAndRoad(c: C) {
  // 人行道：紅磚鋪面，邊緣有路緣石
  r(c, 0, SIDEWALK, W2, CURB - SIDEWALK, '#4a4d5c');
  const rnd = rng(61);
  for (let y = SIDEWALK; y < CURB - 6; y += 16) for (let x = ((y / 16) & 1) * 16; x < W2; x += 32) {
    r(c, x, y, 31, 15, rnd() < 0.5 ? '#555868' : '#505363');
    r(c, x, y, 31, 1, '#666a7c'); r(c, x, y + 14, 31, 1, '#34374a'); r(c, x + 30, y, 1, 15, '#34374a');
  }
  r(c, 0, SIDEWALK, W2, 6, '#1e2034'); dither(c, 0, SIDEWALK + 6, W2, 14, 'rgba(15,17,32,0.5)');                 // 騎樓陰影
  r(c, 0, CURB - 8, W2, 8, '#7a7e92'); r(c, 0, CURB - 8, W2, 2, '#a4a8bc'); r(c, 0, CURB - 2, W2, 2, '#2a2c3c');   // 路緣石
  // 黃線（禁止停車）
  for (let x = 0; x < W2; x += 28) r(c, x, CURB + 2, 18, 3, '#d8b23a');
  // 柏油路：噪點＋補丁＋裂縫
  r(c, 0, CURB + 4, W2, H2 - CURB - 4, '#303342');
  for (let i = 0; i < 520; i++) { const x = Math.floor(rnd() * W2), y = CURB + 8 + Math.floor(rnd() * (H2 - CURB - 8)); r(c, x, y, rnd() < 0.3 ? 3 : 2, 1, rnd() < 0.5 ? '#30323f' : '#1d1f29'); }
  r(c, 120, 420, 90, 40, '#2c2e3a'); r(c, 122, 422, 86, 36, '#222430');
  for (let i = 0; i < 14; i++) r(c, 600 + i * 3, 400 + i * 2, 2, 2, '#16181f');
  dither(c, 0, CURB + 4, W2, 30, 'rgba(10,12,24,0.35)');
  // 斑馬線（右）＋中線（虛線）
  for (let i = 0; i < 5; i++) { r(c, 770 + i * 26, CURB + 40, 14, 90, '#c9ccd8'); dither(c, 770 + i * 26, CURB + 40, 14, 90, 'rgba(38,40,51,0.45)', undefined, i); }
  for (let x = 20; x < 740; x += 110) { r(c, x, 470, 64, 5, '#d9d6c8'); r(c, x, 470, 64, 1, '#ffffff'); }
  // 人孔蓋
  c.fillStyle = '#16181f'; c.beginPath(); c.ellipse(300, 440, 26, 9, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3a3d4c'; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 4; i++) r(c, 282 + i * 10, 436 + (i & 1), 6, 1, '#3a3d4c');
}

// 路燈：燈桿＋燈罩，燈下用點描打出一個光錐
function lamp(c: C, x: number) {
  r(c, x - 3, 150, 6, 150, '#14161f'); r(c, x - 3, 150, 2, 150, '#2a2e40'); r(c, x - 7, 296, 14, 6, '#14161f');
  r(c, x - 3, 148, 40, 5, '#14161f'); r(c, x + 28, 150, 14, 8, '#14161f'); r(c, x + 30, 156, 10, 3, '#ffe9a8');
  dither(c, x + 4, 158, 66, 150, 'rgba(255,224,138,0.15)', (px, py) => Math.abs(px - (x + 35)) < 6 + (py - 158) * 0.28);
  dither(c, x + 14, 160, 44, 140, 'rgba(255,236,170,0.15)', (px, py) => Math.abs(px - (x + 35)) < 3 + (py - 160) * 0.16, 1);
}

// 電線桿＋電線
function pole(c: C, x: number) {
  r(c, x, 120, 6, 190, '#12141c'); r(c, x, 120, 2, 190, '#262a3a');
  r(c, x - 16, 134, 38, 4, '#12141c'); r(c, x - 12, 150, 30, 3, '#12141c');
  [[x - 14, 128], [x - 2, 128], [x + 12, 128], [x + 20, 128]].forEach(([ix, iy]) => { r(c, ix, iy, 3, 6, '#3a4060'); });
}
function wires(c: C) {
  c.strokeStyle = '#0c0e16'; c.lineWidth = 2;
  [[0, 134, 150], [0, 150, 166]].forEach(([, y0, y1], k) => {
    c.beginPath(); c.moveTo(-4, y0 + 2);
    let px = 0;
    [[60, 18], [330, 6], [600, 20], [900, 4]].forEach(([x, sag]) => { c.quadraticCurveTo((px + x) / 2, y0 + sag + k * 6 + 12, x, y0 + k * 3); px = x; });
    c.lineTo(964, y1 - 20); c.stroke();
  });
}

function scooter(c: C, x: number, y: number, col: string) {
  c.fillStyle = '#0c0d14';
  [[x - 20, y + 10], [x + 22, y + 10]].forEach(([wx, wy]) => { c.beginPath(); c.arc(wx, wy, 9, 0, Math.PI * 2); c.fill(); });
  r(c, x - 22, y + 8, 6, 4, '#4a4d5c'); r(c, x + 20, y + 8, 6, 4, '#4a4d5c');
  r(c, x - 18, y - 12, 40, 14, col); r(c, x - 18, y - 12, 40, 3, 'rgba(255,255,255,0.3)'); r(c, x - 18, y + 0, 40, 2, 'rgba(0,0,0,0.3)');
  r(c, x + 14, y - 26, 8, 16, col); r(c, x + 8, y - 28, 16, 3, '#12141c'); r(c, x - 26, y - 14, 14, 5, '#12141c'); r(c, x + 26, y - 14, 4, 4, '#ffe9a8');
  r(c, x - 12, y - 18, 20, 5, '#12141c');
  dither(c, x - 30, y + 18, 60, 8, 'rgba(0,0,0,0.4)');
}

function bgFork(c: C) {
  sky(c);
  farCity(c);
  // 近景：四棟緊貼的公寓，左邊是麵店，中間是鐵捲門與大樓，右邊便利店
  building(c, 0, 232, 3, '#1c1f36', '#2a2e4a', '#12142a', 71, 'noodle');
  building(c, 262, 150, 2, '#20233e', '#2e3254', '#141730', 72, 'closed');
  building(c, 442, 168, 4, '#1a1d34', '#282c48', '#10122a', 73, 'lobby');
  building(c, 642, 150, 3, '#22253f', '#30345a', '#161932', 74, 'closed');
  building(c, 812, 148, 3, '#1c1f36', '#2a2e4a', '#12142a', 75, 'store');
  sidewalkAndRoad(c);
  scooter(c, 600, 336, '#5a6a88'); scooter(c, 690, 338, '#a04a4a'); scooter(c, 330, 336, '#4a8a6a');
  for (let i = 0; i < 6; i++) { dither(c, 40 + i * 30, CURB + 8, 14, 70 + (i % 3) * 20, 'rgba(242,196,106,0.18)', undefined, i); dither(c, 830 + i * 18, CURB + 8, 10, 60 + (i % 3) * 18, 'rgba(207,232,255,0.16)', undefined, i); }
  wires(c);
  pole(c, 40); pole(c, 700);
  lamp(c, 192);
  // 路面反光：燈下與店家前的光影
  dither(c, 150, CURB + 6, 120, 60, 'rgba(255,224,138,0.1)', (x, y) => Math.abs(x - 210) < 60 - (y - CURB) * 0.6);
  dither(c, 40, CURB + 6, 190, 80, 'rgba(242,196,106,0.08)');
  dither(c, 790, CURB + 6, 170, 80, 'rgba(207,232,255,0.08)');
}

export const FORK_ART: Record<string, ArtDef> = {
  'bg-fork': { w: W2, h: H2, draw: bgFork },
};
