// 第三科之後的後陽台（scenes/Balcony.ts）。黃昏的小陽台：戶外磁磚地、欄杆外是鄰居的後陽台與遠方的天空。
// 兩倍精細度、整數 fillRect。底圖 key＝bg-balcony（960×540），家具 key＝bl-<名稱>。要換手繪圖：填 data/art.ts 的 ART。

import { C, ArtDef, r, dither, rng, box, P } from './lobby';

const W2 = 960, H2 = 540, RAIL = 150;   // 欄杆底線（遊戲 y=75）

function bg(c: C) {
  // 天空：黃昏漸層（欄杆外）
  const bands: [number, string][] = [[0, '#6a5a9a'], [24, '#8a6aa0'], [48, '#b87a9a'], [72, '#e0907a'], [96, '#f2b080'], [120, '#f8c890']];
  bands.forEach(([y, col], i) => { const y1 = bands[i + 1]?.[0] ?? RAIL; r(c, 0, y, W2, y1 - y, col); if (bands[i + 1]) for (let k = 0; k < 6; k += 2) dither(c, 0, y1 - 6 + k, W2, 2, bands[i + 1][1], undefined, k); });
  const st = rng(3);
  for (let i = 0; i < 20; i++) r(c, Math.floor(st() * W2), Math.floor(st() * 44), 2, 2, 'rgba(255,255,255,0.7)');
  // 遠方城市與鄰居的屋頂
  const rnd = rng(9);
  for (let x = 0; x < W2;) {
    const w = 50 + Math.floor(rnd() * 70), h = 40 + Math.floor(rnd() * 60);
    r(c, x, RAIL - h, w, h, '#5a4a7a'); r(c, x, RAIL - h, w, 3, '#7a6a9a');
    for (let wy = RAIL - h + 8; wy < RAIL - 6; wy += 12) for (let wx = x + 8; wx < x + w - 8; wx += 12) if (rnd() < 0.3) r(c, wx, wy, 4, 5, '#ffd88a');
    x += w + 4;
  }
  dither(c, 0, RAIL - 50, W2, 50, 'rgba(255,190,140,0.2)');
  // 鄰居的後陽台（近景）：曬衣服的橫桿與衣服
  r(c, 0, 96, W2, 4, '#3a3050');
  for (let x = 40; x < W2; x += 110) { r(c, x, 100, 3, 20, '#3a3050'); r(c, x + 12, 100, 26, 30, ['#d6334b', '#3a72b5', '#e8e0d0', '#5fd38a'][Math.floor(x / 110) % 4]); }
  // 欄杆：上下橫桿＋直條，下方是矮牆
  r(c, 0, RAIL - 14, W2, 6, '#2a2e3c'); r(c, 0, RAIL - 14, W2, 2, '#5a6070');
  for (let x = 6; x < W2; x += 22) r(c, x, RAIL - 8, 4, 22, '#2a2e3c');
  r(c, 0, RAIL + 12, W2, 6, '#2a2e3c'); r(c, 0, RAIL + 12, W2, 2, '#5a6070');
  // 地板：戶外磁磚（有水痕與青苔）
  const f = rng(5);
  for (let y = RAIL + 18; y < H2; y += 32) for (let x = 0; x < W2; x += 32) {
    r(c, x, y, 32, 32, ((x + y) / 32) & 1 ? '#6a6670' : '#625e68'); r(c, x, y, 32, 1, '#4a4650'); r(c, x, y, 1, 32, '#4a4650');
    if (f() < 0.12) r(c, x + 4, y + 20, 10, 3, 'rgba(70,110,60,0.5)');
    if (f() < 0.1) dither(c, x + 6, y + 6, 14, 10, 'rgba(160,190,220,0.12)');
  }
  // 黃昏的暖光灑在地上、牆邊陰影
  dither(c, 120, RAIL + 20, 700, 300, 'rgba(255,190,120,0.07)');
  // 兩側牆（鄰戶的牆）
  for (const x0 of [0, W2 - 24]) { r(c, x0, 0, 24, H2, '#8a7a6a'); for (let y = 0; y < H2; y += 12) { r(c, x0, y, 24, 1, '#6a5a4a'); r(c, x0 + ((y / 12) & 1 ? 12 : 0), y, 1, 12, '#6a5a4a'); } r(c, x0 + (x0 ? 0 : 22), 0, 2, H2, '#4a3e34'); }
  // 下方的牆（客廳外牆）：門在中間（Balcony.ts 另外放門）
  r(c, 0, H2 - 20, W2, 20, '#7a6a5a'); r(c, 0, H2 - 20, W2, 2, '#9a8a7a');
  // 牆邊陰影
  dither(c, 24, RAIL + 18, 40, H2 - RAIL - 40, 'rgba(0,0,0,0.2)'); dither(c, W2 - 64, RAIL + 18, 40, H2 - RAIL - 40, 'rgba(0,0,0,0.2)', undefined, 1);
}

function washer(c: C) {        // 80×88：直立滾筒洗衣機（舊的、有貼紙）
  box(c, 0, 0, 80, 88, '#dfe3ea', '#fff', '#aab0bc');
  r(c, 4, 4, 72, 14, '#c0c6d0'); r(c, 8, 7, 14, 8, P.ink); r(c, 10, 9, 10, 4, '#5fd38a'); for (let i = 0; i < 4; i++) r(c, 30 + i * 10, 8, 6, 6, '#8a90a0');
  c.fillStyle = P.ink; c.beginPath(); c.arc(40, 52, 26, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#8a98b0'; c.beginPath(); c.arc(40, 52, 22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3a4a64'; c.beginPath(); c.arc(40, 52, 18, 0, Math.PI * 2); c.fill();
  r(c, 28, 44, 8, 3, 'rgba(255,255,255,0.4)'); r(c, 36, 54, 10, 6, '#f3f0e6'); r(c, 40, 56, 2, 4, '#c8c4b4');         // 滾筒裡那隻襪子
  r(c, 60, 24, 12, 8, '#d6334b'); r(c, 6, 78, 68, 8, '#aab0bc');
  r(c, 4, 84, 10, 4, P.ink); r(c, 66, 84, 10, 4, P.ink);
}
function rack(c: C) {          // 180×100：曬衣架（掛著衣服）
  r(c, 4, 6, 6, 94, '#8a90a0'); r(c, 170, 6, 6, 94, '#8a90a0'); r(c, 4, 6, 172, 4, '#aab0bc'); r(c, 4, 38, 172, 3, '#aab0bc');
  r(c, 0, 96, 24, 4, P.ink); r(c, 156, 96, 24, 4, P.ink);
  r(c, 20, 10, 34, 40, '#3d5c3a'); r(c, 20, 10, 34, 4, '#4f7a4a'); r(c, 24, 14, 10, 16, '#2f4a2c');                         // 軍綠內衣
  r(c, 62, 10, 38, 36, '#a0a4ae'); r(c, 62, 10, 38, 4, '#c0c4ce'); r(c, 70, 14, 22, 6, '#8a8e98');                          // 灰 T 恤
  r(c, 110, 10, 24, 46, '#e8e0d0'); r(c, 110, 10, 24, 4, '#fff'); r(c, 112, 44, 20, 6, '#6a9ad0');                           // 毛巾
  r(c, 142, 10, 22, 30, '#3a72b5'); r(c, 142, 10, 22, 4, '#5a92d5');
  r(c, 40, 64, 40, 3, '#c0c6d0'); r(c, 96, 64, 50, 3, '#c0c6d0');
}
function basket(c: C) {        // 56×48：洗衣籃
  r(c, 4, 12, 48, 34, P.ink); r(c, 6, 14, 44, 30, '#5a8a9a'); for (let y = 18; y < 44; y += 6) r(c, 6, y, 44, 2, '#4a7a8a');
  r(c, 2, 10, 52, 5, P.ink); r(c, 3, 11, 50, 3, '#7aaabc'); r(c, 12, 2, 32, 12, '#e8e0d0'); r(c, 14, 4, 12, 6, '#3d5c3a');
}
function slippers(c: C) {      // 48×20：左右尺寸不同的拖鞋
  r(c, 4, 4, 18, 14, P.ink); r(c, 5, 5, 16, 12, '#d6a050'); r(c, 24, 6, 20, 12, P.ink); r(c, 25, 7, 18, 10, '#d6a050'); r(c, 8, 8, 8, 4, '#f0c880'); r(c, 28, 9, 10, 4, '#f0c880');
}

export const BALCONY_ART: Record<string, ArtDef> = {
  'bg-balcony': { w: W2, h: H2, draw: bg },
  'bl-washer': { w: 80, h: 88, draw: washer },
  'bl-rack': { w: 180, h: 100, draw: rack },
  'bl-basket': { w: 56, h: 48, draw: basket },
  'bl-slippers': { w: 48, h: 20, draw: slippers },
};
