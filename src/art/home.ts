// 家的程式美術（擁有者的手繪圖到位前用）。和大廳一樣是「兩倍精細度」，顯示時縮成 0.5。
// 每個房間的底圖照 data/rooms.ts 自動畫：地板、地毯、牆、門、窗戶；家具是一件一件的貼圖。
// 色調：暖黃昏（木地板、米色牆、夕陽光），和大廳的冷白藍對比。

import { C, ArtDef, P, r, dither, text, box, bevel, rng, drawPlant } from './lobby';
import { ROOMS, RoomDef, HWall, VWall, Gap, Floor, Exit, CAP_H, WALL_T, OUTER_T } from '../data/rooms';

const S = 2;
const VFACE = 10; // 直牆在門口露出的「牆端面」高度（遊戲像素）

const H = {
  face: '#f4f4f0', faceHi: '#ffffff', faceLo: '#dcdcd6', stripe: '#efefea', base: '#d0cfc8', baseHi: '#e6e5df',
  tile: '#e2e0dc', tileLo: '#c8c5c0', tileHi: '#eeece8',   // 廁所淺灰大片磁磚（照片）
  cap: '#5a4a3c', capHi: '#76624f', capLo: '#3e3329',
  shadow: 'rgba(70,40,20,0.5)', sun: 'rgba(255,196,130,0.42)', sunSoft: 'rgba(255,196,130,0.2)',
};
const WOOD = { base: '#8a5a36', hi: '#a8754a', lo: '#5e3c22', top: '#b08050' };
const CREAM = { base: '#e6d6b8', hi: '#f6ead2', lo: '#c8b490' };
const WHITE = { base: '#eef1f4', hi: '#ffffff', lo: '#c4ccd6' };

const FLOORS: Record<Floor, { tones: string[]; seam: string; grain?: string; hi?: string; tile?: number }> = {
  wood: { tones: ['#b07a4a', '#a8703f', '#b8834f', '#a2693b'], seam: '#7a4e2a', grain: '#9a6436', hi: '#c49060' },
  woodLight: { tones: ['#c89a68', '#c0905e', '#d0a472', '#bb8a58'], seam: '#946a40', grain: '#b4844f', hi: '#dab07e' },
  woodDark: { tones: ['#7a5236', '#73492f', '#805a3c', '#6c452c'], seam: '#4e3220', grain: '#664028', hi: '#8c6446' },
  woodGray: { tones: ['#bdb9b2', '#b6b2ab', '#c3bfb8', '#b1ada6'], seam: '#9a968f', grain: '#aeaaa3', hi: '#cecac3' },
  tile: { tones: ['#ece6d8', '#ddd5c4'], seam: '#c8bfab', hi: '#f6f1e6', tile: 32 },
  stone: { tones: ['#aaa59c', '#9e998f', '#a5a096'], seam: '#86817a', hi: '#b8b3aa', tile: 24 },
  bath: { tones: ['#b6b4b0', '#adaba7', '#b2b0ac'], seam: '#8e8c88', hi: '#c2c0bc', tile: 24 },    // 灰色地磚（照片）
  bathDark: { tones: ['#d8d6d2', '#cfccc8'], seam: '#a8a5a0', hi: '#e4e2de', tile: 16 },           // 淋浴間淺色小方磚
};

// ════════ 房間幾何（底圖與碰撞共用）════════

const gapsOf = (d: RoomDef, side: Exit['side']): Gap[] => d.exits.filter(e => e.side === side).map(e => ({ from: e.from, to: e.to }));

// 房間的所有牆：外牆（上、下、左、右，門的位置挖空）＋內牆
export function wallsOf(d: RoomDef): { h: HWall[]; v: VWall[] } {
  return {
    h: [
      { y: 8, x1: 0, x2: d.w, face: d.face, outer: true, gaps: gapsOf(d, 'n') },
      { y: d.h - 8, x1: 0, x2: d.w, face: 0, outer: true, gaps: gapsOf(d, 's') },
      ...(d.hwalls ?? []),
    ],
    v: [
      { x: 8, y1: 0, y2: d.h, outer: true, gaps: gapsOf(d, 'w') },
      { x: d.w - 8, y1: 0, y2: d.h, outer: true, gaps: gapsOf(d, 'e') },
      ...(d.vwalls ?? []),
    ],
  };
}

// 把一段 [a, b] 扣掉缺口，回傳剩下的線段
export function segments(a: number, b: number, gaps: Gap[] = []) {
  const out: [number, number][] = [];
  let cur = a;
  [...gaps].sort((p, q) => p.from - q.from).forEach(g => { if (g.from > cur) out.push([cur, g.from]); cur = Math.max(cur, g.to); });
  if (cur < b) out.push([cur, b]);
  return out;
}

// 牆壁碰撞框（遊戲座標）
export function wallRects(d: RoomDef) {
  const { h, v } = wallsOf(d);
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  h.forEach(w => segments(w.x1, w.x2, w.gaps).forEach(([a, b]) => {
    const y0 = w.y - CAP_H, y1 = w.outer && w.face === 0 ? d.h : w.y + w.face;
    rects.push({ x: a, y: y0, w: b - a, h: y1 - y0 });
  }));
  v.forEach(w => {
    const t = w.outer ? OUTER_T : WALL_T;
    segments(w.y1, w.y2, w.gaps).forEach(([a, b]) => {
      const endFace = (w.gaps ?? []).some(g => g.from === b) ? VFACE : 0; // 門框上半截的牆端面也擋路
      rects.push({ x: w.x - t, y: a, w: t * 2, h: b - a + endFace });
    });
  });
  return rects;
}

// ════════ 底圖 ════════

function drawFloor(c: C, x: number, y: number, w: number, h: number, kind: Floor, rand: () => number) {
  const f = FLOORS[kind];
  const X = x * S, Y = y * S, Wd = w * S, Hd = h * S;
  c.save();
  c.beginPath(); c.rect(X, Y, Wd, Hd); c.clip();
  if (f.tile) {
    const t = f.tile;
    for (let ty = Y; ty < Y + Hd; ty += t)
      for (let tx = X; tx < X + Wd; tx += t) {
        r(c, tx, ty, t, t, f.tones.length > 2 ? f.tones[Math.floor(rand() * f.tones.length)] : f.tones[((tx - X) / t + (ty - Y) / t) % 2]);
        r(c, tx + 1, ty + 1, t - 2, 1, f.hi!);
        r(c, tx, ty, t, 1, f.seam); r(c, tx, ty, 1, t, f.seam);
      }
  } else {
    // 木地板：一排排長短不一的木條，錯開接縫，加木紋
    const row = 20;
    for (let ty = Y; ty < Y + Hd; ty += row) {
      let tx = X - Math.floor(rand() * 60);
      while (tx < X + Wd) {
        const len = 60 + Math.floor(rand() * 70);
        r(c, tx, ty, len, row, f.tones[Math.floor(rand() * f.tones.length)]);
        r(c, tx, ty + 1, len, 1, f.hi!);
        for (let g = 0; g < 3; g++) {
          const gy = ty + 4 + Math.floor(rand() * (row - 8)), gx = tx + 4 + Math.floor(rand() * Math.max(1, len - 24));
          r(c, gx, gy, 8 + Math.floor(rand() * 14), 1, f.grain!);
        }
        // 偶爾一個木節、木條兩端稍微暗一點
        if (rand() < 0.2) {
          const kx = tx + 10 + Math.floor(rand() * Math.max(1, len - 24)), ky = ty + 6 + Math.floor(rand() * (row - 12));
          r(c, kx, ky, 5, 2, f.seam); r(c, kx + 1, ky - 1, 3, 1, f.grain!); r(c, kx + 1, ky + 2, 3, 1, f.grain!);
        }
        r(c, tx + 1, ty + 2, 1, row - 3, f.hi!); r(c, tx + len - 2, ty + 2, 1, row - 3, f.grain!);
        r(c, tx, ty, 1, row, f.seam);
        tx += len;
      }
      r(c, X, ty + row - 1, Wd, 1, f.seam);
    }
  }
  c.restore();
}

// 次臥的臉形造型地墊（照片）：米白圓臉、兩個粉紅臉頰、小嘴巴、咖啡色的耳朵和腳
function drawFaceRug(c: C, X: number, Y: number, Wd: number, Hd: number) {
  const cx = X + Wd / 2, cy = Y + Hd / 2, rx = Wd / 2 - 4, ry = Hd / 2 - 3;
  const ell = (dx: number, dy: number, ax: number, ay: number) => (dx * dx) / (ax * ax) + (dy * dy) / (ay * ay) <= 1;
  // 咖啡色的耳朵（上方兩側）和腳（下方兩側）
  [[-0.62, -0.82], [0.62, -0.82], [-0.45, 0.92], [0.45, 0.92]].forEach(([kx, ky]) => {
    const ex = R(cx + rx * kx), ey = R(cy + ry * ky);
    for (let y = -5; y <= 5; y++) for (let x = -7; x <= 7; x++) if (ell(x, y, 7, 5)) r(c, ex + x, ey + y, 1, 1, (x + y) & 1 ? '#a8784a' : '#b8885a');
  });
  for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
    if (!ell(x, y, rx + 1, ry + 1)) continue;
    const edge = !ell(x, y, rx, ry);
    r(c, R(cx + x), R(cy + y), 1, 1, edge ? '#c8b8a0' : ((x * 3 + y * 5) % 7 === 0 ? '#ece4d4' : '#f6f0e4'));
  }
  // 粉紅臉頰
  [[-0.5, 0.05], [0.5, 0.05]].forEach(([kx, ky]) => {
    const px = R(cx + rx * kx), py = R(cy + ry * ky), pr = Math.max(4, R(ry * 0.42));
    for (let y = -pr; y <= pr; y++) for (let x = -pr; x <= pr; x++) if (x * x + y * y <= pr * pr) r(c, px + x, py + y, 1, 1, '#f0a0a8');
  });
  // 眼睛（兩個小點）＋嘴巴
  r(c, R(cx - rx * 0.22), R(cy - ry * 0.25), 2, 2, '#3a2a20'); r(c, R(cx + rx * 0.18), R(cy - ry * 0.25), 2, 2, '#3a2a20');
  r(c, R(cx - 3), R(cy + 1), 6, 1, '#3a2a20'); r(c, R(cx - 3), R(cy - 1), 1, 2, '#3a2a20'); r(c, R(cx + 2), R(cy - 1), 1, 2, '#3a2a20');
}

function drawRug(c: C, x: number, y: number, w: number, h: number, color: 'warm' | 'blue' | 'cream' | 'face' | 'gray') {
  const X = x * S, Y = y * S, Wd = w * S, Hd = h * S;
  if (color === 'face') { drawFaceRug(c, X, Y, Wd, Hd); return; }
  if (color === 'gray') { // 灰色毛絨腳踏墊
    r(c, X + 1, Y, Wd - 2, Hd, '#5e6064'); r(c, X, Y + 1, Wd, Hd - 2, '#5e6064');
    r(c, X + 1, Y + 1, Wd - 2, Hd - 2, '#7a7c80');
    for (let i = 0; i < Wd * Hd / 6; i++) { const px = (i * 37) % (Wd - 4), py = (i * 53) % (Hd - 4); r(c, X + 2 + px, Y + 2 + py, 1, 1, i % 3 ? '#8c8e92' : '#6c6e72'); }
    return;
  }
  const [base, border, pat] = color === 'warm' ? ['#a8473a', '#e0b45a', '#c86a50']
    : color === 'blue' ? ['#3a5a8c', '#e8dcc0', '#5a7ab0'] : ['#e8dcc0', '#c8a878', '#d8c8a8'];
  for (let i = 3; i < Wd - 3; i += 4) { r(c, X + i, Y - 3, 1, 3, '#efe2c8'); r(c, X + i, Y + Hd, 1, 3, '#efe2c8'); }
  r(c, X, Y, Wd, Hd, P.ink);
  r(c, X + 1, Y + 1, Wd - 2, Hd - 2, base);
  r(c, X + 5, Y + 5, Wd - 10, Hd - 10, border);
  r(c, X + 8, Y + 8, Wd - 16, Hd - 16, base);
  for (let i = 14; i < Wd - 14; i += 12) for (let j = 14; j < Hd - 14; j += 12) {
    r(c, X + i, Y + j - 2, 2, 6, pat); r(c, X + i - 2, Y + j, 6, 2, pat);
  }
}

// 夕陽天空（窗戶、陽台玻璃門共用）
function sunsetSky(c: C, x0: number, y0: number, w: number, h: number, sun: boolean) {
  const bands = ['#ffcf8a', '#ffb36b', '#ff9a7a', '#e88a9a', '#b98ab8'];
  const bh = Math.ceil(h / bands.length);
  bands.forEach((col, i) => r(c, x0, y0 + i * bh, w, Math.min(bh, y0 + h - (y0 + i * bh)), col));
  if (sun) for (let yy = -7; yy <= 7; yy++) for (let xx = -7; xx <= 7; xx++) if (xx * xx + yy * yy <= 49) r(c, x0 + w - 20 + xx, y0 + h * 0.62 + yy, 1, 1, '#fff1c8');
  for (let x = x0; x < x0 + w; x += 14) r(c, x, y0 + h * 0.68 - (x % 3) * 2, Math.min(10, x0 + w - x), h * 0.32 + (x % 3) * 2, '#a8708a');
  r(c, x0 + 6, y0 + h * 0.22, 16, 4, '#ffe0b8');
}

// 玻璃隔間（淋浴間）：透明玻璃看得到後面的地板，上下銀色鋁條、兩端立柱、斜斜的反光
function drawGlassWall(c: C, w: HWall) {
  segments(w.x1, w.x2, w.gaps).forEach(([a, b]) => {
    const X = a * S, Wd2 = (b - a) * S, top = (w.y - CAP_H) * S, bottom = (w.y + w.face) * S, h = bottom - top;
    r(c, X, top, Wd2, h, 'rgba(214,234,242,0.45)');
    r(c, X, top, Wd2, 3, '#8e949a'); r(c, X, top + 1, Wd2, 1, '#e4e8ec');
    r(c, X, bottom - 3, Wd2, 3, '#8e949a');
    r(c, X, top, 2, h, '#8e949a'); r(c, X + Wd2 - 2, top, 2, h, '#8e949a');
    for (let x = X + 8; x < X + Wd2 - 12; x += 26) for (let i = 0; i < Math.min(8, h - 6); i++) r(c, x + i, bottom - 4 - i, 2, 1, 'rgba(255,255,255,0.7)');
  });
  // 隔間門口兩側的門框
  (w.gaps ?? []).forEach(g => [g.from * S, g.to * S - 2].forEach(x => r(c, x, (w.y - CAP_H) * S, 2, (CAP_H + w.face) * S, '#8e949a')));
}

function drawRoomBackground(c: C, d: RoomDef) {
  const rand = rng(d.id.length * 31 + d.w);
  const Wd = d.w * S, Hd = d.h * S;
  const walls = wallsOf(d);
  const north = walls.h[0];
  const tiled = d.wallStyle === 'tile';
  // 牆面顏色：預設白，次臥米白（照片）
  const F = d.wallTone === 'cream'
    ? { face: '#f2ead8', faceHi: '#fbf5e8', faceLo: '#dcd2bc', stripe: '#eee5d2', base: '#c8bfae', baseHi: '#ddd5c4' }
    : H;
  r(c, 0, 0, Wd, Hd, H.capLo);

  // 地板與地毯
  drawFloor(c, 0, 0, d.w, d.h, d.floor, rand);
  (d.floors ?? []).forEach(f => drawFloor(c, f.x, f.y, f.w, f.h, f.floor, rand));
  (d.rugs ?? []).forEach(g => drawRug(c, g.x, g.y, g.w, g.h, g.color));

  // 夕陽從窗戶、陽台玻璃門斜斜照進來（往右下）
  const floorTop = (north.y + north.face) * S;
  const lights: [number, number, boolean][] = [...(d.windows ?? []).map(w => [w.x, w.x + w.w, w.style === 'zebra'] as [number, number, boolean]),
    ...d.exits.filter(e => e.side === 'n' && e.kind === 'glass').map(e => [e.from, e.to, false] as [number, number, boolean])];
  lights.forEach(([a, b, blinds]) => {
    const x0 = a * S, x1 = b * S;
    // 斑馬簾：光被葉片切成一條一條、比較短也比較淡
    const len = blinds ? 70 : 180, slant = blinds ? 0.35 : 0.55;
    const inside = (pad: number) => (x: number, y: number) => {
      const t = (y - floorTop) * slant;
      return x >= x0 + t - pad && x <= x1 + t + pad && y < floorTop + len + pad;
    };
    const stripe = (y: number) => !blinds || (y - floorTop) % 14 < 7;
    dither(c, x0 - 10, floorTop, x1 - x0 + 150, 200, H.sunSoft, (x, y) => inside(10)(x, y) && !inside(0)(x, y) && (y & 1) === 0 && stripe(y), 1);
    dither(c, x0, floorTop, x1 - x0 + 120, 180, blinds ? H.sunSoft : H.sun, (x, y) => inside(0)(x, y) && stripe(y), 1);
  });

  // 房間四周暗一點（離窗戶和燈遠的地方），讓畫面有景深
  const VIG = 'rgba(50,32,20,0.08)';
  for (let i = 0; i < 36; i++) if (i < 10 || (i < 20 && i % 2 === 0) || i % 4 === 0) {
    dither(c, 16 * S + i, 0, 1, Hd, VIG, undefined, i);
    dither(c, Wd - 16 * S - 1 - i, 0, 1, Hd, VIG, undefined, i + 1);
    dither(c, 0, Hd - 16 * S - 1 - i, Wd, 1, VIG, undefined, i);
  }

  // 牆面下方、牆邊的陰影
  walls.h.forEach(w => {
    if (w.face === 0 || w.glass) return;
    segments(w.x1, w.x2, w.gaps).forEach(([a, b]) => {
      const y = (w.y + w.face) * S;
      for (let i = 0; i < 12; i++) if (i < 4 || (i < 8 && i % 2 === 0) || i % 4 === 0) dither(c, a * S, y + i, (b - a) * S, 1, H.shadow, undefined, i);
    });
  });
  walls.v.forEach(w => {
    const t = (w.outer ? OUTER_T : WALL_T) * S;
    segments(w.y1, w.y2, w.gaps).forEach(([a, b]) => {
      for (let i = 0; i < 8; i++) if (i < 3 || i % 2 === 0) {
        dither(c, w.x * S + t + i, a * S, 1, (b - a) * S, H.shadow, undefined, i);
        dither(c, w.x * S - t - 1 - i, a * S, 1, (b - a) * S, H.shadow, undefined, i + 1);
      }
    });
  });

  // 橫牆：牆面（壁紙直紋或磁磚、踢腳板）＋牆頂
  walls.h.forEach(w => {
    if (w.glass) { drawGlassWall(c, w); return; }
    segments(w.x1, w.x2, w.gaps).forEach(([a, b]) => {
      const X = a * S, Wd2 = (b - a) * S;
      if (w.face > 0) {
        const fy = w.y * S, fh = w.face * S;
        if (tiled) {
          r(c, X, fy, Wd2, fh, H.tile);
          for (let ty = fy; ty < fy + fh; ty += 24) r(c, X, ty, Wd2, 1, H.tileLo);   // 橫向長方形大磁磚
          for (let tx = X - (X % 48); tx < X + Wd2; tx += 48) if (tx >= X) r(c, tx, fy, 1, fh, H.tileLo);
          r(c, X, fy + fh - 4, Wd2, 4, H.tileLo);
        } else {
          r(c, X, fy, Wd2, fh, F.face);
          for (let x = X - (X % 16); x < X + Wd2; x += 16) r(c, Math.max(X, x), fy + 4, Math.min(8, X + Wd2 - Math.max(X, x)), fh - 14, F.stripe);
          r(c, X, fy, Wd2, 3, F.faceLo); r(c, X, fy + 3, Wd2, 1, F.faceHi);
          // 天花板投下的淡影、牆角的陰影
          for (let i = 0; i < 14; i++) if (i < 4 || (i < 9 && i % 2 === 0) || i % 4 === 0) dither(c, X, fy + 4 + i, Wd2, 1, 'rgba(110,90,70,0.16)', undefined, i);
          if (w.outer) for (let i = 0; i < 10; i++) if (i < 4 || i % 2 === 0) {
            dither(c, X + i, fy, 1, fh - 8, 'rgba(110,90,70,0.16)', undefined, i);
            dither(c, X + Wd2 - 1 - i, fy, 1, fh - 8, 'rgba(110,90,70,0.16)', undefined, i + 1);
          }
          r(c, X, fy + fh - 8, Wd2, 8, F.base); r(c, X, fy + fh - 8, Wd2, 1, F.baseHi); r(c, X, fy + fh - 1, Wd2, 1, F.faceLo);
        }
      }
      const cy = (w.y - CAP_H) * S, ch = w.outer && w.face === 0 ? Hd - cy : CAP_H * S;
      r(c, X, cy, Wd2, ch, H.cap); r(c, X, cy, Wd2, 2, H.capHi); r(c, X, cy + ch - 1, Wd2, 1, H.capLo);
    });
    // 上面外牆的門只挖牆面，牆頂照樣蓋過去（門框上面還是牆）
    if (w === north) {
      const cy = (w.y - CAP_H) * S;
      r(c, 0, cy, Wd, CAP_H * S, H.cap); r(c, 0, cy, Wd, 2, H.capHi); r(c, 0, cy + CAP_H * S - 1, Wd, 1, H.capLo);
    }
    // 內牆的門口畫門檻
    if (!w.outer && w.face > 0) (w.gaps ?? []).forEach(g => r(c, g.from * S, (w.y + w.face) * S - 3, (g.to - g.from) * S, 3, '#6a4a30'));
  });

  // 直牆：牆頂一條；門口上半截露出牆端面
  walls.v.forEach(w => {
    const t = (w.outer ? OUTER_T : WALL_T) * S;
    segments(w.y1, w.y2, w.gaps).forEach(([a, b]) => {
      r(c, w.x * S - t, a * S, t * 2, (b - a) * S, H.cap);
      r(c, w.x * S - t, a * S, 2, (b - a) * S, H.capHi);
      r(c, w.x * S + t - 1, a * S, 1, (b - a) * S, H.capLo);
      if ((w.gaps ?? []).some(g => g.from === b)) {
        const fy = b * S, fh = VFACE * S;
        r(c, w.x * S - t, fy, t * 2, fh, tiled ? H.tile : F.face);
        r(c, w.x * S - t, fy + fh - 8, t * 2, 8, tiled ? H.tileLo : F.base);
        r(c, w.x * S - t, fy, t * 2, 2, H.capLo);
      }
    });
  });

  // 左右牆的門：玻璃拉門（陽台）畫在牆頂的缺口上，看得到外面的夕陽色
  d.exits.filter(e => (e.side === 'w' || e.side === 'e') && (e.kind === 'glass' || e.kind === 'door')).forEach(e => {
    const x0 = e.side === 'w' ? 0 : (d.w - 16) * S, y0 = e.from * S, h = (e.to - e.from) * S, w = 16 * S;
    r(c, x0, y0, w, h, P.ink);
    r(c, x0 + 2, y0 + 2, w - 4, h - 4, WOOD.base);
    if (e.kind === 'glass') {
      ['#ffcf8a', '#ffb36b', '#ff9a7a', '#e88a9a'].forEach((col, i) => r(c, x0 + 6, y0 + 6 + i * ((h - 12) / 4), w - 12, (h - 12) / 4 + 1, col));
      r(c, x0 + 6, y0 + h / 2 - 1, w - 12, 3, WOOD.base);
      for (let i = 0; i < 10; i++) r(c, x0 + 8 + i, y0 + 24 - i, 1, 1, 'rgba(255,255,255,0.55)');
    } else {
      r(c, x0 + 6, y0 + 6, w - 12, h - 12, '#2a1e16');
    }
  });

  // 最上面外牆：天花板線板
  r(c, 0, north.y * S, Wd, 3, F.faceLo); r(c, 0, north.y * S + 3, Wd, 2, '#fff6e4');

  // 上牆的門：一般門（門框＋門板半開）、陽台玻璃拉門（看得到夕陽與欄杆）
  d.exits.filter(e => e.side === 'n').forEach(e => {
    const x0 = e.from * S, w = (e.to - e.from) * S, y0 = (north.y + 2) * S, h = (north.face - 2) * S;
    r(c, x0 - 4, y0 - 4, w + 8, h + 4, P.ink);
    const frame = e.kind === 'glass' ? { base: '#d8d8d2', hi: '#ffffff' } : e.kind === 'metal' ? { base: '#3a3836', hi: '#55534f' } : WOOD; // 落地窗淺灰鋁框、金屬門深灰框、一般門木框
    r(c, x0 - 3, y0 - 3, w + 6, h + 3, frame.base); r(c, x0 - 3, y0 - 3, w + 6, 1, frame.hi);
    if (e.kind === 'glass') {
      sunsetSky(c, x0, y0, w, h - 6, true);
      for (let x = x0 + 2; x < x0 + w; x += 6) r(c, x, y0 + h - 30, 2, 24, '#5e3c22');  // 陽台欄杆
      r(c, x0, y0 + h - 32, w, 3, '#5e3c22');
      for (let mx = x0 + R(w / 4); mx < x0 + w - 4; mx += R(w / 4)) r(c, mx - 1, y0, 3, h, '#d8d8d2'); // 拉門分隔
      for (let i = 0; i < 12; i++) r(c, x0 + 6 + i, y0 + 22 - i, 1, 1, 'rgba(255,255,255,0.55)');
      r(c, x0, y0 + h - 6, w, 6, '#d8d8d2');
      // 淺藍窗簾收在兩側（有皺褶）
      const cw = Math.min(18, R(w * 0.12));
      [x0 - 2, x0 + w - cw + 2].forEach(cx => {
        r(c, cx, y0 - 4, cw, h + 2, P.ink); r(c, cx + 1, y0 - 3, cw - 2, h, CURTAIN.base);
        for (let k = cx + 3; k < cx + cw - 2; k += 4) r(c, k, y0 - 3, 1, h, CURTAIN.lo);
      });
      r(c, x0 - 6, y0 - 6, w + 12, 3, '#cfd0ca');   // 窗簾軌道
    } else if (e.kind === 'metal') {
      // 深灰色金屬玻璃門（照片：上下兩片玻璃、左邊銀色把手、右邊鉸鍊，關著）
      const M = { base: '#4a4846', hi: '#62605d', lo: '#33312f' };
      r(c, x0, y0, w, h, M.base); r(c, x0, y0, w, 1, M.hi); r(c, x0, y0, 1, h, M.hi);
      const gx = x0 + 6, gw = w - 12, top = y0 + 6, mid = y0 + R(h * 0.48), bot = y0 + h - 8;
      [[top, mid - 2], [mid + 3, bot]].forEach(([a, b]) => {
        r(c, gx - 1, a - 1, gw + 2, b - a + 2, M.lo);
        r(c, gx, a, gw, b - a, '#5c6a6c');                                  // 深色玻璃
        dither(c, gx, a, gw, b - a, '#687a7c', (x, y) => (x + y) % 3 === 0);
        for (let i = 0; i < Math.min(14, b - a - 2); i++) r(c, gx + 4 + i, b - 3 - i, 1, 1, 'rgba(255,255,255,0.35)'); // 反光
      });
      r(c, x0 + 1, mid - 2, w - 2, 5, M.base); r(c, x0 + 1, mid - 2, w - 2, 1, M.hi); // 中間橫檔
      r(c, x0 + 2, mid - 6, 4, 14, '#9aa0a6'); r(c, x0 + 2, mid - 6, 1, 14, '#d8dde4'); // 銀色把手座
      r(c, x0 + 3, mid - 1, 8, 2, '#cfd3d8');                                          // 把手
      [y0 + 8, y0 + h - 16].forEach(y => r(c, x0 + w - 3, y, 2, 8, '#b8bcc2'));        // 鉸鍊
    } else {
      r(c, x0, y0, w, h, '#2a1e16');
      dither(c, x0, y0, w, h, '#3a2a1e');
      r(c, x0 + w - 14, y0, 12, h, '#a8754a'); r(c, x0 + w - 14, y0, 1, h, '#c49060'); // 半開的門板
      r(c, x0 + w - 12, y0 + h / 2, 3, 3, '#e7bf55');
    }
  });

  // 左右牆的窗戶：牆頂上一條玻璃（看得到夕陽色）＋斜斜照進房間的光
  (d.sideWindows ?? []).forEach(win => {
    const west = win.side === 'w';
    const x0 = west ? 0 : (d.w - 16) * S, y0 = win.from * S, h = (win.to - win.from) * S, w = 16 * S;
    // 窗框的直條（每隔一段一根），地上的光會被它切成一格一格
    const mulls: number[] = [];
    for (let m = y0 + R(h / 3); m < y0 + h - 20; m += R(h / 3)) mulls.push(m);
    // 地上的光：往房間裡延伸、越遠越往下偏、邊緣比較淡
    const fx0 = west ? 16 * S : (d.w - 16) * S;
    for (let i = 0; i < 130; i++) {
      const x = west ? fx0 + i : fx0 - 1 - i, shift = Math.round(i * 0.45);
      const lit = (_x: number, y: number) => !mulls.some(m => y - shift >= m - 1 && y - shift < m + 4);
      dither(c, x, y0 + shift + 4, 1, h - 8, i < 95 ? H.sun : H.sunSoft, lit, i);
      dither(c, x, y0 + shift, 1, 4, H.sunSoft, undefined, i); dither(c, x, y0 + shift + h - 4, 1, 4, H.sunSoft, undefined, i);
    }
    // 北牆靠窗那一側被照得暖一點
    if (west) for (let i = 0; i < 90; i++) if (i < 30 || i % (1 + (i >> 4)) === 0) dither(c, 16 * S + i, (north.y + 4) * S, 1, (north.face - 12) * S, 'rgba(255,200,140,0.14)', undefined, i);
    r(c, x0, y0, w, h, P.ink);
    r(c, x0 + 2, y0 + 2, w - 4, h - 4, '#3e2a1e');                               // 深咖啡窗框（照片）
    // 玻璃：側牆的窗從上面只看得到一條，透出和客廳、次臥一樣的夕陽色（不畫景色），加上反光
    const gx = x0 + 6, gw = w - 12;
    ['#ffcf8a', '#ffb36b', '#ff9a7a', '#e88a9a'].forEach((col, i) => r(c, gx, y0 + 6 + R(i * (h - 12) / 4), gw, R((h - 12) / 4) + 1, col));
    r(c, west ? gx + gw - 4 : gx, y0 + 6, 4, h - 12, 'rgba(255,240,220,0.35)');   // 靠室內那側的玻璃比較亮
    for (let y = y0 + 14; y < y0 + h - 20; y += 34) for (let i = 0; i < 12; i++) r(c, gx + 3 + (i >> 1), y + i, 2, 1, 'rgba(255,255,255,0.8)'); // 斜斜的反光
    mulls.forEach(m => { r(c, x0 + 4, m, w - 8, 4, '#3e2a1e'); r(c, x0 + 4, m, w - 8, 1, '#5a4030'); });
    r(c, west ? x0 + w - 6 : x0 + 3, y0 + 4, 3, h - 8, '#f4f2ee'); r(c, west ? x0 + w - 4 : x0 + 3, y0 + 4, 1, h - 8, '#d8d4cc'); // 白色窗台
    // 窗簾收在兩端：一褶一褶有亮面和暗面，中間用綁帶束起來
    const cur = win.curtain === 'blue' ? CURTAIN : { base: '#c8a070', lo: '#a88050' };
    const curHi = win.curtain === 'blue' ? '#c4dcf2' : '#dcb888';
    [y0 - 8, y0 + h - 14].forEach(cy => {
      r(c, x0 + 1, cy, w - 2, 22, P.ink); r(c, x0 + 2, cy + 1, w - 4, 20, cur.base);
      for (let k = cy + 2; k < cy + 20; k += 4) { r(c, x0 + 2, k, w - 4, 1, curHi); r(c, x0 + 2, k + 2, w - 4, 1, cur.lo); }
      r(c, x0 + 6, cy + 9, w - 12, 3, '#f4f2ee'); r(c, x0 + 6, cy + 11, w - 12, 1, '#c8c4bc');   // 綁帶
    });
  });

  // 分離式冷氣（白色，掛在上牆高處）
  (d.wallDecor ?? []).filter(dc => dc.kind === 'ac').forEach(dc => {
    const x0 = dc.x * S, w = dc.w * S, y0 = (north.y + 4) * S, h = 22;
    r(c, x0, y0, w, h, P.ink);
    r(c, x0 + 1, y0 + 1, w - 2, h - 2, '#f4f5f6'); r(c, x0 + 1, y0 + 1, w - 2, 2, '#ffffff');
    r(c, x0 + 3, y0 + h - 7, w - 6, 4, '#c8ccd2');
    for (let x = x0 + 5; x < x0 + w - 5; x += 3) r(c, x, y0 + h - 6, 1, 2, '#9aa1ad');
    [w - 14, w - 10].forEach(dx => r(c, x0 + dx, y0 + 6, 2, 2, '#7fb8f0'));       // 藍色指示燈
    dither(c, x0 + 2, y0 + h, w - 4, 3, 'rgba(60,50,40,0.35)');
  });

  // 螢幕燈照在牆上的暖光、插座、電燈開關
  const faceBottom = (north.y + d.face) * S;
  (d.wallDecor ?? []).forEach(dc => {
    const x0 = dc.x * S, w = dc.w * S;
    if (dc.kind === 'glow') {
      const cx = x0 + w / 2, cy = faceBottom - 20, rx = w / 2, ry = 34;
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        const k = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (k <= 1 && cy + y < faceBottom - 8) dither(c, cx + x, cy + y, 1, 1, k < 0.4 ? 'rgba(255,236,190,0.55)' : 'rgba(255,236,190,0.3)', undefined, (x + y) & 1);
      }
    } else if (dc.kind === 'outlet') {
      const y0 = faceBottom - 26;
      r(c, x0, y0, w, 14, F.faceLo); r(c, x0 + 1, y0 + 1, w - 2, 12, '#fbfaf6');
      r(c, x0 + 3, y0 + 4, 2, 2, '#6a6660'); r(c, x0 + w - 5, y0 + 4, 2, 2, '#6a6660'); r(c, x0 + R(w / 2) - 1, y0 + 8, 2, 2, '#6a6660');
    } else if (dc.kind === 'switch' && dc.side) {
      // 下牆、左右牆的開關（從上面只看得到牆頂）：牆頂靠房間那側一塊小白板
      const plate = (px: number, py: number, pw: number, ph: number) => {
        r(c, px, py, pw, ph, P.ink); r(c, px + 1, py + 1, pw - 2, ph - 2, '#fbfaf6');
        if (pw > ph) { r(c, px + 3, py + 3, R(pw / 2) - 4, ph - 6, '#e4e2dc'); r(c, px + R(pw / 2) + 1, py + 3, R(pw / 2) - 4, ph - 6, '#e4e2dc'); }
        else { r(c, px + 3, py + 3, pw - 6, R(ph / 2) - 4, '#e4e2dc'); r(c, px + 3, py + R(ph / 2) + 1, pw - 6, R(ph / 2) - 4, '#e4e2dc'); }
      };
      if (dc.side === 's') plate(x0, (d.h - 12) * S, w, 16);
      else {
        // 貼在直牆朝房間那一面：外牆或內牆（wx）
        const edge = dc.side === 'w' ? (dc.wx ?? 8) + (dc.wx ? WALL_T : OUTER_T) : (dc.wx ?? d.w - 8) - (dc.wx ? WALL_T : OUTER_T);
        plate(dc.side === 'w' ? edge * S - 14 : edge * S + 2, x0, 12, w);
      }
    } else if (dc.kind === 'switch') {
      const y0 = faceBottom - 64;
      r(c, x0, y0, w, 20, F.faceLo); r(c, x0 + 1, y0 + 1, w - 2, 18, '#fbfaf6');
      r(c, x0 + 3, y0 + 4, w - 6, 5, '#e4e2dc'); r(c, x0 + 3, y0 + 11, w - 6, 5, '#e4e2dc'); r(c, x0 + 3, y0 + 8, w - 6, 1, '#c8c4bc');
    }
  });

  // 灰色斑馬簾窗戶（深咖啡窗框，照片）：放在冷氣下方
  (d.windows ?? []).filter(win => win.style === 'zebra').forEach(win => {
    const x0 = win.x * S, w = win.w * S, y0 = (north.y + 20) * S, h = 56;
    r(c, x0 - 4, y0 - 4, w + 8, h + 8, P.ink);
    r(c, x0 - 3, y0 - 3, w + 6, h + 6, '#3e2a1e'); r(c, x0 - 3, y0 - 3, w + 6, 1, '#5a3e2c');
    sunsetSky(c, x0, y0, w, h, false);
    r(c, x0 + w / 2 - 1, y0, 3, h, '#3e2a1e');
    // 斑馬簾：上半部收起的捲軸＋灰色寬條紋（不透光、半透光交錯）
    r(c, x0 - 5, y0 - 6, w + 10, 6, P.ink); r(c, x0 - 4, y0 - 5, w + 8, 4, '#7a7e84');
    for (let k = 0; k < 6; k++) {
      const yy = y0 + k * 6;
      r(c, x0, yy, w, 4, k % 2 ? '#8a8e94' : '#6e7278');
      if (k % 2) dither(c, x0, yy, w, 4, 'rgba(255,220,180,0.25)');
    }
    r(c, x0, y0 + 36, w, 2, '#5a5e64');
    r(c, x0 - 6, y0 + h + 4, w + 12, 4, P.ink); r(c, x0 - 5, y0 + h + 4, w + 10, 2, '#f4f0e4');
  });

  // 窗戶：夕陽、窗框、窗簾、窗台
  (d.windows ?? []).filter(win => win.style !== 'zebra').forEach(win => {
    const x0 = win.x * S, w = win.w * S, y0 = (north.y + 6) * S, h = 62;
    r(c, x0 - 5, y0 - 5, w + 10, h + 10, P.ink);
    r(c, x0 - 4, y0 - 4, w + 8, h + 8, '#d8d8d2'); r(c, x0 - 4, y0 - 4, w + 8, 1, '#ffffff');
    sunsetSky(c, x0, y0, w, h, true);
    r(c, x0 + w / 2 - 1, y0, 3, h, '#e8e8e2'); r(c, x0, y0 + h / 2 - 1, w, 3, '#e8e8e2');
    r(c, x0, y0, w, 2, 'rgba(255,255,255,0.35)');
    r(c, x0 - 10, y0 - 6, 8, h + 16, '#c8a070'); r(c, x0 + w + 2, y0 - 6, 8, h + 16, '#c8a070');
    for (let k = 0; k < h + 16; k += 6) { r(c, x0 - 7, y0 - 6 + k, 1, 4, '#a88050'); r(c, x0 + w + 5, y0 - 6 + k, 1, 4, '#a88050'); }
    r(c, x0 - 12, y0 + h + 6, w + 24, 5, P.ink); r(c, x0 - 11, y0 + h + 6, w + 22, 3, '#f8eed9');
  });

  // 牆上的相框（留給你們的合照）
  (d.frames ?? []).forEach(f => {
    const x0 = f.x * S, w = f.w * S, y0 = (north.y + 8) * S;
    box(c, x0, y0, w, w * 0.8, '#8a6440', '#a27a52');
    r(c, x0 + 4, y0 + 4, w - 8, w * 0.8 - 8, '#f3ead8');
    r(c, x0 + 8, y0 + 8, w - 16, w * 0.8 - 16, '#e0d0b0');
  });
}

// ════════ 家具（兩倍精細度）════════
// 大部分家具是「依尺寸畫」：同一個畫法給不同寬高都能用，尺寸寫在最下面的 HOME_ART（照手繪圖換算）。

// 有描邊＋三色立體的方塊
function block(c: C, x: number, y: number, w: number, h: number, col: { base: string; hi: string; lo: string }) {
  r(c, x, y, w, h, P.ink); bevel(c, x + 1, y + 1, w - 2, h - 2, col.base, col.hi, col.lo);
}
const R = Math.round;
// 一個圓（實心像素）
function disc(c: C, cx: number, cy: number, rad: number, col: string) {
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad) r(c, cx + x, cy + y, 1, 1, col);
}

// ── 客廳配色（擁有者指定）──
const LWOOD = { base: '#c8a87a', hi: '#dcc095', lo: '#a0845a', top: '#d4b688', grain: '#bc9c6e' };  // 淺木色：電視櫃、鞋櫃、電器矮櫃
const DGRAY = { base: '#4a4c50', hi: '#5e6064', lo: '#36383b' };                      // 深灰：桌子
const CGRAY = { base: '#9e9a93', hi: '#b0aca5', lo: '#85817a', face: '#8e8a83' };    // 比地板深一點的灰：沙發旁櫃子
const SOFA = { base: '#8f9297', hi: '#a8abb0', lo: '#6f7277', frame: '#7a7d82', dark: '#5a5d62' }; // 灰色沙發
const FRIDGE = { base: '#a9abaf', hi: '#c4c6ca', lo: '#86888c', face: '#9a9ca0' };   // 灰色冰箱
const CURTAIN = { base: '#a8c8e8', lo: '#86a8ca' };                                   // 淺藍窗簾

// 木紋：淺淺的橫向細紋（同色系、不加新顏色）
function grain(c: C, x: number, y: number, w: number, h: number, col: string, seed: number) {
  const g = rng(seed);
  for (let yy = y + 3; yy < y + h - 2; yy += 4) {
    let xx = x + Math.floor(g() * 6);
    while (xx < x + w - 4) { const len = 6 + Math.floor(g() * 14); r(c, xx, yy, Math.min(len, x + w - 2 - xx), 1, col); xx += len + 4 + Math.floor(g() * 8); }
  }
}

// 廚房流理臺（全白，靠左牆，從上往下看）：上段瓦斯爐、下段水槽，水龍頭在靠牆那一側；前緣朝右（走道）
const kitchenCounter = (w: number, h: number) => (c: C) => {
  block(c, 0, 0, w, h, WHITE);
  r(c, 1, 1, w - 2, 3, WHITE.hi);
  dither(c, 2, 4, w - 10, h - 6, 'rgba(180,186,196,0.25)', (x, y) => (x * 7 + y * 13) % 11 === 0); // 檯面的細微斑點
  r(c, 1, 1, 4, h - 2, '#e6eaee');                                            // 靠牆的擋水邊
  r(c, w - 7, 1, 6, h - 2, '#dfe4ea'); r(c, w - 7, 1, 1, h - 2, '#ffffff');    // 前緣（朝走道）
  // 瓦斯爐（約在 4%～25%）
  const sy = R(h * 0.04), sh = R(h * 0.21), sx = 10, sw = w - 22;
  r(c, sx, sy, sw, sh, P.ink); r(c, sx + 1, sy + 1, sw - 2, sh - 2, '#2b2f3a'); r(c, sx + 1, sy + 1, sw - 2, 2, '#3e4350');
  dither(c, sx + 2, sy + 3, sw - 4, sh - 5, 'rgba(255,255,255,0.06)', (x, y) => (x - y) % 9 === 0);
  [sy + sh * 0.28, sy + sh * 0.72].forEach(cy => {
    const y = R(cy), rad = Math.min(10, R(sw / 3)), cx = sx + R(sw / 2);
    disc(c, cx, y, rad + 1, '#1b1f29');
    for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; r(c, R(cx + Math.cos(t) * rad * 0.82), R(y + Math.sin(t) * rad * 0.82), 1, 1, '#6a707e'); }
    [[-rad, 0], [rad - 2, 0], [0, -rad], [0, rad - 2]].forEach(([dx, dy]) => r(c, cx + dx, y + dy, 2, 2, '#4a5060')); // 爐架
    disc(c, cx, y, 2, '#3a3f4c');
  });
  [R(sy + sh * 0.28), R(sy + sh * 0.72)].forEach(y => {                       // 旋鈕（在前緣）
    r(c, w - 8, y - 3, 6, 7, P.ink); r(c, w - 7, y - 2, 4, 5, '#cfd3e0'); r(c, w - 6, y - 2, 1, 3, '#8a90a3');
  });
  // 水槽（約在 72%～93%）＋靠牆的水龍頭
  const ky = R(h * 0.72), kh = R(h * 0.21), kx = 12, kw = w - 24;
  r(c, kx, ky, kw, kh, P.ink); r(c, kx + 1, ky + 1, kw - 2, kh - 2, '#9aa1ad');
  r(c, kx + 3, ky + 3, kw - 6, kh - 6, '#b8bec8'); r(c, kx + 3, ky + 3, kw - 6, 2, '#8a909c'); r(c, kx + 3, ky + 3, 2, kh - 6, '#8a909c');
  for (let i = 0; i < 10; i++) r(c, kx + 8 + i, ky + kh - 8 - i * 2, 1, 2, 'rgba(255,255,255,0.4)');
  disc(c, kx + R(kw / 2), ky + R(kh * 0.6), 3, '#5a6070'); r(c, kx + R(kw / 2) - 1, ky + R(kh * 0.6) - 1, 2, 2, '#8a909c');
  r(c, 3, ky + R(kh * 0.3), 6, R(kh * 0.5), P.ink); r(c, 4, ky + R(kh * 0.3) + 1, 4, R(kh * 0.5) - 2, '#d8dde4'); // 水龍頭座
  r(c, 8, ky + R(kh * 0.5) - 1, 12, 4, P.ink); r(c, 8, ky + R(kh * 0.5), 11, 2, '#eef1f4'); r(c, 18, ky + R(kh * 0.5), 1, 2, '#9aa1ad'); // 出水口
  r(c, 4, ky + R(kh * 0.3) - 6, 5, 5, P.ink); r(c, 5, ky + R(kh * 0.3) - 5, 3, 3, '#cfd3e0');                                   // 把手
  for (let i = 0; i < 6; i++) r(c, kx + 6 + (i * 5) % (kw - 10), ky + kh - 6 - (i * 3) % (kh - 10), 1, 1, '#e8f4fc');            // 水槽裡的水珠
  // 檯面的長條反光、流理臺底部的陰影
  for (let y = sy + sh + 8; y < ky - 8; y += 40) for (let i = 0; i < 16; i++) r(c, 12 + (i >> 1), y + i, 1, 1, 'rgba(255,255,255,0.7)');
  r(c, 1, h - 3, w - 2, 2, WHITE.lo);
};

// 冰箱（灰色、從上往下看，正面朝右）：頂面＋右邊的門與把手
const fridge = (w: number, h: number) => (c: C) => {
  const fw = 12;                                                              // 右邊「正面」的寬度
  r(c, 0, 0, w, h, P.ink);
  bevel(c, 1, 1, w - fw - 1, h - 2, FRIDGE.hi, '#d4d6da', FRIDGE.base);        // 頂面
  for (let y = 6; y < 20; y += 3) r(c, 4, y, w - fw - 10, 1, FRIDGE.base);    // 頂部後方的散熱紋
  r(c, w - fw, 1, fw - 1, h - 2, FRIDGE.face); r(c, w - fw, 1, 1, h - 2, FRIDGE.lo);
  const split = R(h * 0.4);
  r(c, w - fw, split, fw - 1, 2, FRIDGE.lo);                                  // 上下門的分界
  [[4, split - 8], [split + 6, h - split - 12]].forEach(([y, len]) => {       // 把手
    r(c, w - 6, y, 4, len, P.ink); r(c, w - 5, y + 1, 2, len - 2, '#d8dade');
  });
  // 冰箱便條（貼在正面，之後放她的留言）
  r(c, w - fw + 2, split + 10, 5, 7, P.ink); r(c, w - fw + 3, split + 11, 3, 5, '#f6f6f2');
  // 金屬質感：頂面一道斜反光、正面一條直反光、門縫的陰影
  for (let i = 0; i < 18; i++) r(c, 8 + i, h - 10 - i, 2, 1, 'rgba(255,255,255,0.35)');
  r(c, w - fw + 1, 3, 1, h - 6, 'rgba(255,255,255,0.45)');
  r(c, w - fw, split - 1, fw - 1, 1, 'rgba(0,0,0,0.2)');
  r(c, 1, h - 3, w - fw - 1, 2, FRIDGE.lo);
};

// 吉他（靠牆立著）28×56，琴身顏色可換：沙發旁深咖啡、門邊淺木色
const guitar = (body: string, bodyHi: string) => (c: C) => {
  r(c, 4, 46, 20, 10, P.ink); r(c, 5, 47, 18, 7, '#3b404c'); r(c, 5, 47, 18, 1, '#5a5f6c');   // 吉他架
  for (let y = 26; y < 52; y++) {
    const half = y < 34 ? 7 : y < 40 ? 6 : 9;
    r(c, 14 - half - 1, y, half * 2 + 2, 1, P.ink);
    r(c, 14 - half, y, half * 2, 1, y < 30 ? bodyHi : body);
  }
  r(c, 11, 37, 6, 6, '#1b1209'); r(c, 12, 38, 4, 4, '#0c0804');                // 音孔
  r(c, 10, 46, 8, 2, '#1b1209');                                              // 琴橋
  r(c, 8, 28, 2, 20, 'rgba(255,240,200,0.3)');
  for (let x = 12; x < 17; x++) r(c, x, 4, 1, 42, 'rgba(230,230,230,0.35)'); // 琴弦
  r(c, 12, 2, 4, 26, P.ink); r(c, 13, 3, 2, 24, '#3a2418');
  r(c, 10, 0, 8, 5, P.ink); r(c, 11, 1, 6, 3, '#2a1a10');
  [1, 3].forEach(y => { r(c, 8, y, 2, 1, '#cfd3e0'); r(c, 18, y, 2, 1, '#cfd3e0'); });
};

const sofaSide = (w: number, h: number) => (c: C) => { // 灰色沙發（靠隔牆、面向右，從上往下看）
  r(c, 2, 0, w - 4, h, P.ink); r(c, 0, 2, w, h - 4, P.ink);
  const bw = R(w * 0.3), ah = R(h * 0.11);
  // 椅背：上緣圓弧亮面＋縫線
  r(c, 2, 2, bw, h - 4, SOFA.frame); r(c, 4, 4, 3, h - 8, SOFA.hi); r(c, bw, 2, 2, h - 4, SOFA.dark);
  for (let y = 8; y < h - 8; y += 3) r(c, bw - 3, y, 1, 1, SOFA.lo);
  // 扶手：圓圓的、有縫線
  [[2, 2], [2, h - 2 - ah]].forEach(([x, y]) => {
    r(c, x, y, w - 4, ah, SOFA.frame); r(c, x + 2, y + 2, w - 8, 3, SOFA.hi); r(c, x, y + ah - 2, w - 4, 2, SOFA.dark);
    for (let xx = x + 4; xx < w - 4; xx += 3) r(c, xx, y + ah - 4, 1, 1, SOFA.lo);
    r(c, w - 5, y + 2, 2, ah - 4, SOFA.lo);
  });
  // 坐墊：布料質感（點描）、蓬起的亮面、中間的釦點
  const n = h > 110 ? 3 : 2, ch = R((h - 4 - ah * 2) / n);
  for (let i = 0; i < n; i++) {
    const y = 2 + ah + i * ch, x = bw + 2, cw = w - bw - 4;
    r(c, x, y, cw, ch, P.ink); r(c, x + 1, y + 1, cw - 2, ch - 2, SOFA.base);
    dither(c, x + 2, y + 2, cw - 4, ch - 4, 'rgba(255,255,255,0.08)', (xx, yy) => (xx * 3 + yy) % 5 === 0);
    r(c, x + 3, y + 3, cw - 10, 3, SOFA.hi); r(c, x + 3, y + 3, 3, ch - 8, SOFA.hi);
    r(c, x + 1, y + ch - 4, cw - 2, 3, SOFA.lo); r(c, x + cw - 4, y + 1, 3, ch - 2, SOFA.lo);
    r(c, x + R(cw / 2) - 1, y + R(ch / 2) - 1, 2, 2, SOFA.lo);
  }
  r(c, w - 3, 4, 1, h - 8, SOFA.dark);                                         // 坐墊前緣的陰影
};

// 沙發旁的櫃子（比地板深一點的灰，從上往下看，正面朝右）：頂面＋右邊的門與把手
const lowcab = (w: number, h: number) => (c: C) => {
  const fw = 10;
  r(c, 0, 0, w, h, P.ink);
  bevel(c, 1, 1, w - fw - 1, h - 2, CGRAY.hi, '#c0bcb5', CGRAY.base);          // 頂面
  dither(c, 3, 3, w - fw - 5, h - 6, 'rgba(255,255,255,0.08)', (x, y) => (x + y * 2) % 7 === 0);
  r(c, w - fw, 1, fw - 1, h - 2, CGRAY.face); r(c, w - fw, 1, 1, h - 2, CGRAY.lo);
  r(c, w - fw, R(h / 2), fw - 1, 1, CGRAY.lo);                               // 兩扇門的分界
  [R(h / 2) - 6, R(h / 2) + 3].forEach(y => { r(c, w - 5, y, 3, 4, P.ink); r(c, w - 4, y + 1, 1, 2, '#d8d4cc'); }); // 把手
  r(c, 1, 1, w - fw - 1, 1, '#ccc8c1'); r(c, 1, h - 3, w - fw - 1, 2, CGRAY.lo);     // 頂面前後緣
  r(c, w - fw + 1, 2, 1, h - 4, 'rgba(255,255,255,0.25)');
};

const table = (w: number, h: number) => (c: C) => { // 客廳桌子（深灰、直向長方形，從上往下看）
  block(c, 0, 0, w, h - 8, DGRAY);
  r(c, 4, 4, w - 8, h - 16, DGRAY.hi); r(c, 4, 4, w - 8, 2, '#707276'); r(c, 4, 4, 2, h - 16, '#686a6e');
  // 桌面的反光（兩道斜斜的亮線）
  for (let i = 0; i < 26; i++) { r(c, 10 + i, 30 - i, 2, 1, 'rgba(255,255,255,0.14)'); r(c, 16 + i, 30 - i, 1, 1, 'rgba(255,255,255,0.1)'); }
  for (let i = 0; i < 18; i++) r(c, w - 30 + i, h - 30 - i, 2, 1, 'rgba(255,255,255,0.1)');
  r(c, 4, h - 14, w - 8, 2, DGRAY.lo);
  r(c, 1, h - 10, w - 2, 2, DGRAY.lo);                                        // 桌緣厚度
  [4, w - 8].forEach(x => { r(c, x, h - 10, 4, 10, P.ink); r(c, x + 1, h - 10, 2, 9, DGRAY.lo); });
};

// 電視櫃（照擁有者的照片）：黑色金屬框＋灰褐色仿舊木紋板；靠右牆、正面朝左（客廳），從上往下看。
//   正面：上層開放格放手把（Joy-Con、Wii 遙控器）、下層兩個抽屜（黑色橫把手）
//   櫃面：電視立在靠牆那側，Wii 主機直立在電視旁（北端），南端是小花和絨毛娃娃
//   ⚠ 照片裡的電子鐘不畫（spoiler 規則：遊戲裡不出現鐘錶類物品）
const TVWOOD = { base: '#9c8f80', hi: '#b0a393', lo: '#7e7264', grain: '#8c7f70' };
const IRON = { base: '#26262a', hi: '#3e3e44' };
const tvSide = (w: number, h: number) => (c: C) => {
  const gx = 6;                                                                   // 左邊留一點地板畫螢幕光
  dither(c, 0, R(h * 0.12), gx, R(h * 0.7), 'rgba(140,190,255,0.45)');
  // 外框（黑色金屬）＋櫃面（灰褐木紋）
  r(c, gx, 0, w - gx, h, P.ink);
  r(c, gx + 1, 1, w - gx - 2, h - 2, IRON.base); r(c, gx + 1, 1, w - gx - 2, 1, IRON.hi);
  const tx = gx + 14, tw = w - gx - 17;                                           // 櫃面範圍（正面那條在左邊）
  r(c, tx, 3, tw, h - 6, TVWOOD.base); r(c, tx, 3, tw, 2, TVWOOD.hi);
  grain(c, tx, 4, tw, h - 8, TVWOOD.grain, 61);
  dither(c, tx, 4, tw, h - 8, 'rgba(255,255,255,0.06)', (x, y) => (x * 5 + y * 3) % 13 === 0); // 仿舊刷痕
  // 正面（朝客廳）：上層開放格＋手把、下層兩個抽屜
  const fx = gx + 3, fw = 10, shelfEnd = R(h * 0.38);
  r(c, fx, 3, fw, shelfEnd - 3, '#1e1b18');                                       // 開放格（暗）
  ([['#2f6fd8', 8], ['#e04a3a', 13], ['#e8d040', 22], ['#58c060', 27], ['#f2f4f8', 36], ['#f2f4f8', 42]] as [string, number][])
    .forEach(([col, y]) => { if (y + 4 < shelfEnd) { r(c, fx + 2, y, 6, 4, P.ink); r(c, fx + 3, y + 1, 4, 2, col); } });
  r(c, fx, shelfEnd, fw, 2, IRON.base);
  const dh = R((h - 3 - shelfEnd - 4) / 2);
  [shelfEnd + 2, shelfEnd + 4 + dh].forEach(y => {
    r(c, fx, y, fw, dh, TVWOOD.lo); r(c, fx, y, fw, 1, TVWOOD.hi);
    grain(c, fx + 1, y + 1, fw - 2, dh - 2, TVWOOD.grain, y);
    r(c, fx + 2, y + R(dh / 2) - 6, 2, 12, '#141416');                            // 黑色橫把手
  });
  // 電視（靠牆那側立著）＋支架
  const px = w - 16;
  r(c, px - 5, R(h * 0.5) - 12, 10, 24, P.ink); r(c, px - 4, R(h * 0.5) - 11, 8, 22, '#2a2a2e');
  const ty = R(h * 0.08), th = R(h * 0.84);
  r(c, px, ty, 10, th, P.ink);
  r(c, px + 1, ty + 1, 8, th - 2, '#16171a');
  r(c, px + 1, ty + 2, 3, th - 4, '#22324e'); r(c, px + 1, ty + 2, 3, R(th * 0.3), '#2e4266');
  r(c, px + 2, ty + 8, 1, R(th * 0.45), 'rgba(255,255,255,0.4)');
  // Wii 主機（白色、直立在電視旁的北端）
  const wy = 6;
  r(c, tx + 2, wy, 12, 20, P.ink); r(c, tx + 3, wy + 1, 10, 18, '#f2f4f8'); r(c, tx + 3, wy + 1, 10, 2, '#ffffff');
  r(c, tx + 4, wy + 4, 1, 12, '#7fd4ff'); r(c, tx + 10, wy + 15, 2, 2, '#5fd38a');
  // 南端：小花（白瓣黃心）和絨毛娃娃（淺藍＋粉）
  const sy = h - 30;
  r(c, tx + 5, sy - 6, 1, 10, '#58a040');
  [[4, -8], [6, -8], [5, -9], [5, -7]].forEach(([dx, dy]) => r(c, tx + dx, sy + dy, 2, 2, '#f8f8f4')); r(c, tx + 5, sy - 8, 1, 1, '#e8c840');
  disc(c, tx + 8, sy + 12, 6, P.ink); disc(c, tx + 8, sy + 12, 5, '#9ad0ec'); disc(c, tx + 8, sy + 13, 3, '#f8d8dc');
  r(c, tx + 6, sy + 12, 1, 1, P.ink); r(c, tx + 10, sy + 12, 1, 1, P.ink);
};

function drawWii(c: C) { // Wii 主機（直立）＋感應條 28×20
  r(c, 4, 2, 10, 18, P.ink); r(c, 5, 3, 8, 16, '#f2f4f8'); r(c, 5, 3, 2, 16, '#ffffff'); r(c, 11, 3, 2, 16, '#cfd6e0');
  r(c, 7, 6, 4, 1, '#9fb7d8'); r(c, 9, 15, 2, 2, '#7fd4ff');
  r(c, 16, 14, 12, 6, P.ink); r(c, 17, 15, 10, 4, '#f2f4f8'); r(c, 18, 16, 3, 1, '#7fd4ff');
}

function drawDryRod(c: C) { // 白色晾衣桿（落地式），掛著一件迷彩服 28×56
  r(c, 13, 4, 3, 46, P.ink); r(c, 14, 4, 1, 46, '#ffffff');
  r(c, 2, 4, 24, 4, P.ink); r(c, 3, 5, 22, 2, '#f4f4f0');
  r(c, 4, 50, 20, 6, P.ink); r(c, 5, 51, 18, 3, '#f4f4f0'); r(c, 5, 54, 18, 1, '#cfd0ca');
  // 衣架鉤
  r(c, 13, 7, 2, 3, '#cfd0ca');
  r(c, 6, 10, 16, 2, '#cfd0ca');
  // 迷彩服（肩膀、兩隻袖子、衣身）
  const base = '#5a6a3a', patches = ['#3e4a26', '#7a7a4a', '#2f3520'];
  r(c, 5, 11, 18, 26, P.ink);                       // 衣身外框
  r(c, 1, 12, 5, 12, P.ink); r(c, 22, 12, 5, 12, P.ink); // 袖子外框
  r(c, 6, 12, 16, 24, base);
  r(c, 2, 13, 4, 10, base); r(c, 22, 13, 4, 10, base);
  [[7, 14, 4, 3, 0], [13, 13, 5, 2, 1], [16, 18, 4, 4, 2], [8, 20, 5, 3, 1], [11, 25, 4, 3, 2], [17, 27, 3, 4, 0], [7, 30, 5, 3, 2], [14, 32, 4, 2, 1],
    [2, 15, 3, 3, 2], [23, 14, 2, 4, 1], [3, 20, 2, 2, 0], [23, 19, 3, 3, 0]]
    .forEach(([x, y, w, h, i]) => r(c, x, y, w, h, patches[i]));
  r(c, 13, 12, 2, 24, '#4a5a2e');                   // 前襟
  [16, 22, 28].forEach(y => r(c, 15, y, 1, 1, '#2f3520')); // 釦子
  r(c, 10, 11, 8, 2, '#4a5a2e');                    // 領口
}

const appliances = (w: number, h: number) => (c: C) => { // 靠下牆的淺木色矮櫃＋白色的氣炸鍋、電鍋、飲水機
  const top = R(h * 0.42);
  block(c, 0, top, w, h - top, LWOOD);
  r(c, 1, top + 1, w - 2, 4, LWOOD.top);
  grain(c, 2, top + 5, w - 4, h - top - 7, LWOOD.grain, 33);
  const seg = w / 3;
  [1, 2].forEach(i => { r(c, R(seg * i), top + 5, 1, h - top - 6, LWOOD.lo); r(c, R(seg * i) + 1, top + 5, 1, h - top - 6, LWOOD.hi); });
  [0, 1, 2].forEach(i => r(c, R(seg * i + seg / 2) - 4, top + 12, 8, 2, '#8a7050'));    // 櫃門把手
  const ax = (i: number, aw: number) => R(seg * i + (seg - aw) / 2);
  const WH = '#f4f5f6', WS = '#d8dbe0', WD = '#b8bcc4';
  // 氣炸鍋（白）：上方控制面板、前面的抽屜把手
  let x = ax(0, 30);
  r(c, x, top - 24, 30, 28, P.ink); r(c, x + 1, top - 23, 28, 26, WH); r(c, x + 1, top - 23, 28, 3, '#ffffff'); r(c, x + 26, top - 20, 2, 22, WS);
  r(c, x + 7, top - 19, 16, 6, WD); r(c, x + 9, top - 17, 4, 2, '#ffffff'); r(c, x + 15, top - 17, 6, 2, WS);   // 面板
  r(c, x + 3, top - 10, 24, 1, WS);                                                                           // 抽屜縫
  r(c, x + 9, top - 6, 12, 3, P.ink); r(c, x + 10, top - 5, 10, 1, WD);                                       // 抽屜把手
  // 電鍋（白）：鍋蓋、蓋鈕、兩側把手、開關
  x = ax(1, 30);
  r(c, x - 2, top - 12, 3, 4, P.ink); r(c, x + 29, top - 12, 3, 4, P.ink);                                   // 把手
  r(c, x, top - 20, 30, 24, P.ink); r(c, x + 1, top - 15, 28, 18, WH); r(c, x + 1, top - 15, 28, 2, '#ffffff'); r(c, x + 26, top - 13, 2, 15, WS);
  r(c, x + 3, top - 20, 24, 6, P.ink); r(c, x + 4, top - 19, 22, 4, WS); r(c, x + 4, top - 19, 22, 1, '#ffffff');
  r(c, x + 12, top - 24, 6, 5, P.ink); r(c, x + 13, top - 23, 4, 3, WD);                                    // 蓋鈕
  r(c, x + 11, top - 7, 8, 5, P.ink); r(c, x + 12, top - 6, 6, 3, WD); r(c, x + 13, top - 6, 2, 1, '#ffffff'); // 開關
  // 飲水機（白）：兩個出水按鍵、出水口、接水盤
  x = ax(2, 30);
  r(c, x, top - 28, 30, 32, P.ink); r(c, x + 1, top - 27, 28, 30, WH); r(c, x + 1, top - 27, 28, 3, '#ffffff'); r(c, x + 26, top - 24, 2, 26, WS);
  r(c, x + 5, top - 22, 8, 5, WD); r(c, x + 17, top - 22, 8, 5, WD); r(c, x + 6, top - 21, 2, 1, '#ffffff'); r(c, x + 18, top - 21, 2, 1, '#ffffff');
  r(c, x + 7, top - 14, 16, 6, WS); r(c, x + 12, top - 12, 2, 4, '#8a90a3'); r(c, x + 16, top - 12, 2, 4, '#8a90a3'); // 出水口
  r(c, x + 5, top - 6, 20, 5, P.ink); r(c, x + 6, top - 5, 18, 3, WD); for (let k = x + 8; k < x + 23; k += 3) r(c, k, top - 5, 1, 3, '#9aa1ad'); // 接水盤
  r(c, x + 6, top - 25, 2, 2, '#4a8fe0'); r(c, x + 22, top - 25, 2, 2, '#e05a4a');                          // 飲水機的冷熱指示燈
  // 電鍋保溫燈、氣炸鍋面板的小燈
  x = ax(1, 30); r(c, x + 20, top - 6, 2, 2, '#ffb84a');
  x = ax(0, 30); r(c, x + 20, top - 17, 2, 2, '#5fd38a');
  // 矮櫃頂面的影子（電器壓在上面）、櫃子底下的踢腳
  dither(c, 2, top + 1, w - 4, 3, 'rgba(80,60,40,0.25)');
  r(c, 1, h - 3, w - 2, 2, LWOOD.lo);
};

function drawHomeTrash(c: C) { // 灰色垃圾桶（腳踏式）28×42
  r(c, 2, 5, 24, 37, P.ink);
  bevel(c, 3, 6, 22, 35, '#8c8f94', '#a4a7ac', '#6e7176');
  r(c, 5, 8, 2, 28, '#a4a7ac');                                               // 圓柱亮面
  r(c, 3, 12, 22, 1, '#7a7d82');                                              // 上蓋與桶身的分界
  r(c, 0, 0, 28, 7, P.ink); r(c, 1, 1, 26, 5, '#9a9da2'); r(c, 1, 1, 26, 1, '#b4b7bc');
  r(c, 8, 36, 12, 5, P.ink); r(c, 9, 37, 10, 3, '#55585d'); r(c, 9, 37, 10, 1, '#6e7176');  // 腳踏板
}

const shoeCabinet = (w: number, h: number) => (c: C) => { // 淺木色鞋櫃
  block(c, 0, 0, w, h, LWOOD);
  r(c, 1, 1, w - 2, 4, LWOOD.top);
  grain(c, 2, 5, w - 4, h - 7, LWOOD.grain, 47);
  [R(h * 0.35), R(h * 0.68)].forEach(y => { r(c, 3, y, w - 6, 1, LWOOD.lo); r(c, 3, y + 1, w - 6, 1, LWOOD.hi); });
  [R(h * 0.18), R(h * 0.52), R(h * 0.84)].forEach(y => { r(c, R(w / 2) - 4, y, 8, 3, P.ink); r(c, R(w / 2) - 3, y + 1, 6, 1, '#8a7050'); });
  r(c, 1, 1, 2, h - 2, LWOOD.hi); r(c, w - 3, 1, 2, h - 2, LWOOD.lo);             // 左亮右暗
  r(c, 1, h - 4, w - 2, 3, '#8a7050');                                           // 踢腳
};

const frontDoor = (w: number, h: number) => (c: C) => { // 大門（下牆）
  r(c, 0, 0, w, h, P.ink);
  bevel(c, 2, 2, w - 4, h - 4, '#8a5a36', '#a8754a', '#5e3c22');
  r(c, 6, 5, w - 12, 1, '#a8754a');
  grain(c, 4, 7, w - 8, h - 10, '#7a4e2e', 29);                                  // 木紋
  r(c, 8, 8, w - 16, 1, '#6e4628'); r(c, 8, h - 7, w - 16, 1, '#b07e52'); // 門板的凹框
  r(c, w - 14, R(h / 2) - 2, 6, 4, P.ink); r(c, w - 13, R(h / 2) - 1, 4, 2, '#e7bf55'); r(c, w - 13, R(h / 2) - 1, 1, 1, '#fff1b8');
  r(c, R(w / 2) - 4, 6, 8, 3, P.ink); r(c, R(w / 2) - 3, 7, 6, 1, '#cfd6e0');
};

// ── 主臥（照擁有者的照片）──
// 雙人床：灰色軟墊床頭＋上方深色置物平台（球形小燈、擴香、面紙）、淺藍白被子、灰白條紋枕頭、白色熊娃娃
const bedDouble = (w: number, h: number) => (c: C) => {
  const shelfH = 12, hbH = 22;
  // 床頭上方的置物平台（深色）
  r(c, 0, 0, w, shelfH, P.ink); r(c, 1, 1, w - 2, shelfH - 2, '#3a3634'); r(c, 1, 1, w - 2, 2, '#4e4a46');
  disc(c, 14, 6, 4, P.ink); disc(c, 14, 6, 3, '#f4f2ec'); r(c, 13, 4, 2, 1, '#ffffff');               // 球形小燈
  r(c, 28, 3, 6, 6, P.ink); r(c, 29, 4, 4, 4, '#e8e4dc'); [29, 31, 33].forEach(x => r(c, x, 0, 1, 4, '#5a4a3a')); // 擴香
  r(c, 42, 3, 14, 6, P.ink); r(c, 43, 4, 12, 4, '#f4f4f0'); r(c, 47, 3, 4, 2, '#ffffff');           // 面紙
  r(c, w - 30, 3, 6, 6, P.ink); r(c, w - 29, 4, 4, 4, '#f0ece4');                                    // 小瓶罐
  r(c, w - 52, 3, 8, 6, P.ink); r(c, w - 51, 4, 6, 4, '#1e2228'); r(c, w - 50, 5, 2, 1, '#5fd38a');   // 充電中的手機
  for (let x = w - 44; x < w - 32; x++) r(c, x, 8 + R(Math.sin(x / 2)), 1, 1, '#f4f4f0');            // 充電線
  r(c, 66, 3, 10, 6, P.ink); r(c, 67, 4, 8, 4, '#d8c8a8'); r(c, 67, 4, 8, 1, '#e8dcc4');              // 書
  // 小燈的暖光灑在平台上
  for (let y = -6; y <= 6; y++) for (let x = -12; x <= 12; x++) if (x * x / 144 + y * y / 36 <= 1 && (x + y) % 2 === 0 && Math.abs(x) > 4) r(c, 14 + x, 6 + y, 1, 1, 'rgba(255,220,150,0.35)');
  // 灰色軟墊床頭：上亮下暗，有車縫線和一顆顆拉扣
  r(c, 0, shelfH, w, hbH, P.ink);
  ['#a4a7ac', '#989ba0', '#8e9196', '#8e9196', '#86898e'].forEach((col, i) => r(c, 1, shelfH + 1 + R(i * (hbH - 2) / 5), w - 2, R((hbH - 2) / 5) + 1, col));
  for (let x = R(w / 6); x < w - 4; x += R(w / 6)) r(c, x, shelfH + 2, 1, hbH - 4, '#7a7d82');
  for (let x = R(w / 12); x < w - 4; x += R(w / 6)) [shelfH + 7, shelfH + 15].forEach(y => { r(c, x - 1, y, 3, 2, '#6e7176'); r(c, x - 1, y - 1, 2, 1, '#b4b7bc'); });
  r(c, 1, shelfH + hbH - 3, w - 2, 2, '#6e7176');
  // 床墊（床單邊緣有一點陰影）
  const my = shelfH + hbH;
  r(c, 4, my - 1, w - 8, h - my - 2, P.ink); r(c, 5, my, w - 10, h - my - 4, '#eef2f4');
  dither(c, 5, my, w - 10, 4, 'rgba(90,100,110,0.25)');
  // 兩個灰白條紋枕頭（圓角、底下有影子、中間微微凹下去）
  const pw = R((w - 26) / 2);
  [[10, my + 4], [w - 10 - pw, my + 4]].forEach(([x, y]) => {
    dither(c, x + 2, y + 27, pw - 2, 3, 'rgba(90,100,110,0.35)');
    r(c, x + 1, y, pw - 2, 28, P.ink); r(c, x, y + 1, pw, 26, P.ink);
    r(c, x + 1, y + 1, pw - 2, 26, '#e8ecf0');
    for (let yy = y + 4; yy < y + 25; yy += 5) r(c, x + 2, yy, pw - 4, 2, '#c4ccd4');
    r(c, x + 1, y + 1, pw - 2, 2, '#f8fafc');
    dither(c, x + R(pw * 0.3), y + 8, R(pw * 0.4), 12, 'rgba(120,130,140,0.18)');
    r(c, x + 1, y + 23, pw - 2, 4, '#d0d6dc');
  });
  // 白色熊娃娃（靠右邊枕頭）
  const bx = w - 26, by = my + 30;
  disc(c, bx, by, 9, P.ink); disc(c, bx, by, 8, '#f4f2ec');
  disc(c, bx - 7, by - 7, 4, P.ink); disc(c, bx + 7, by - 7, 4, P.ink); disc(c, bx - 7, by - 7, 3, '#f4f2ec'); disc(c, bx + 7, by - 7, 3, '#f4f2ec');
  r(c, bx - 3, by - 1, 2, 2, '#3a2a20'); r(c, bx + 2, by - 1, 2, 2, '#3a2a20'); r(c, bx - 1, by + 2, 2, 2, '#3a2a20');
  // 淺藍白被子（淡淡的花紋，有點隨意地鋪著）
  const qy = my + 40;
  r(c, 5, qy, w - 10, h - qy - 6, P.ink);
  bevel(c, 6, qy + 1, w - 12, h - qy - 8, '#e4ecf0', '#f4f8fa', '#c8d4dc');
  for (let x = 14; x < w - 12; x += 16) for (let y = qy + 10; y < h - 12; y += 16) { r(c, x, y, 3, 3, '#c8d8e4'); r(c, x + 7, y + 7, 2, 2, '#d4e0ea'); }
  // 被子的皺褶：幾條斜斜的柔和摺痕（暗線＋旁邊一條亮線）
  [[18, qy + 30, 40], [60, qy + 70, 34], [24, qy + 110, 46], [80, qy + 140, 30]].forEach(([x0, y0, len]) => {
    for (let i = 0; i < len; i++) {
      const fx = x0 + i, fy = y0 + R(i * 0.35 + Math.sin(i / 6) * 2);
      if (fx < w - 10 && fy < h - 12) { r(c, fx, fy, 1, 1, '#c4d0da'); r(c, fx, fy - 1, 1, 1, '#f8fbfc'); }
    }
  });
  r(c, 6, qy + 1, w - 12, 8, '#f4f8fa'); r(c, 6, qy + 8, w - 12, 2, '#d4dee6');
  r(c, 6, qy + 4, w - 12, 1, '#e4ecf0');                                                              // 被子反折的車縫線
  dither(c, 6, qy - 2, w - 12, 3, 'rgba(90,100,110,0.3)');                                           // 被子壓在床單上的影子
  // 被子右下角掀開一角，露出床單
  for (let i = 0; i < 18; i++) r(c, w - 7 - i, h - 8 - 18 + i, i + 1, 1, '#eef2f4');
  for (let i = 0; i < 18; i++) r(c, w - 7 - i, h - 8 - 18 + i, 1, 1, '#b8c4cc');
  // 被子垂到床兩側的邊
  r(c, 4, qy + 4, 2, h - qy - 12, '#c8d4dc'); r(c, w - 6, qy + 4, 2, h - qy - 30, '#c8d4dc');
  r(c, 4, h - 6, w - 8, 6, '#3a3634');                                                               // 深色床架
};

// 白色長方形電腦桌（四支桌腳）：左邊白色螢幕＋筆電＋白鍵盤，右邊兩台黑螢幕＋螢幕燈＋彩色鍵盤＋粉紅手把
const deskDual = (w: number, h: number) => (c: C) => {
  const top = R(h * 0.3), WH = '#f2f2f0', WL = '#d8d8d4';
  // 長方形桌面＋前緣側板，下面四支桌腳（後面兩支被桌面擋住一半，顏色暗一點）
  const front = h - 12;
  [[4, '#b8b8b4'], [w - 8, '#b8b8b4']].forEach(([x, col]) => { r(c, x as number, front - 2, 4, h - front + 2, P.ink); r(c, (x as number) + 1, front - 2, 2, h - front + 1, col as string); });
  [[10, WL], [w - 14, WL]].forEach(([x, col]) => { r(c, x as number, front, 4, h - front, P.ink); r(c, (x as number) + 1, front, 2, h - front - 1, col as string); });
  r(c, 0, top, w, front - top, P.ink);
  r(c, 1, top + 1, w - 2, front - top - 5, WH); r(c, 1, top + 1, w - 2, 2, '#ffffff');
  r(c, 1, front - 4, w - 2, 3, WL);                                                                          // 桌面前緣
  // 左邊：筆電（斜放）＋白色螢幕（在螢幕架上）＋白鍵盤＋滑鼠
  r(c, 6, top - 10, 22, 14, P.ink); r(c, 7, top - 9, 20, 10, '#2a3a2a'); r(c, 8, top - 8, 18, 6, '#5a8a5a'); r(c, 7, top + 1, 20, 3, '#3a3c44');
  const lm = 34;
  r(c, lm, 0, 40, top + 2, P.ink); r(c, lm + 1, 1, 38, top, WH);
  // 白色螢幕的畫面：淺藍桌布、一個視窗、下方工作列
  r(c, lm + 3, 3, 34, top - 6, '#a8c8e0'); r(c, lm + 3, 3, 34, 3, '#c8dcec');
  r(c, lm + 8, 5, 18, 6, '#f8f8f6'); r(c, lm + 8, 5, 18, 1, '#6a8ab0'); r(c, lm + 10, 7, 10, 1, '#b8bcc4'); r(c, lm + 10, 9, 7, 1, '#b8bcc4');
  r(c, lm + 3, top - 4, 34, 1, '#2a2e36'); [lm + 5, lm + 8, lm + 11].forEach(x => r(c, x, top - 4, 2, 1, '#8ad0e8'));
  r(c, w / 2 - 12, h - 5, 24, 4, P.ink); r(c, w / 2 - 11, h - 4, 22, 2, '#f4f4f2'); [w / 2 - 8, w / 2 - 3, w / 2 + 2].forEach(x => r(c, x, h - 4, 2, 1, '#e08a4a')); // 桌下的延長線
  for (let y = front; y < h - 4; y++) r(c, w / 2 + R(Math.sin(y / 2) * 2), y, 1, 1, '#2a2a2e');                                                             // 垂下來的電線
  r(c, lm + 4, top + 2, 32, 4, P.ink); r(c, lm + 5, top + 3, 30, 2, WL);                                   // 螢幕架
  r(c, lm + 2, top + 9, 36, 9, P.ink); r(c, lm + 3, top + 10, 34, 7, '#f8f8f6');
  for (let x = lm + 5; x < lm + 36; x += 3) { r(c, x, top + 11, 2, 1, '#c8c8c4'); r(c, x + 1, top + 14, 2, 1, '#c8c8c4'); }
  r(c, lm + 42, top + 10, 6, 8, P.ink); r(c, lm + 43, top + 11, 4, 6, '#f8f8f6');
  // 右邊：兩台黑色螢幕（主螢幕上有螢幕燈）＋彩色鍵盤＋粉紅手把
  const rm = R(w * 0.56);
  r(c, rm, 1, 40, top, P.ink); r(c, rm + 1, 2, 38, top - 2, '#16171a'); r(c, rm + 2, 3, 36, top - 5, '#1e2228');
  // 主螢幕：寫程式的畫面（深色編輯器、一行行彩色程式碼）
  r(c, rm + 2, 3, 6, top - 5, '#262a32');
  [['#c678dd', 8], ['#61afef', 14], ['#98c379', 10], ['#e5c07b', 18], ['#61afef', 12], ['#abb2bf', 16]].forEach(([col, len], i) => {
    if (4 + i * 2 < top - 3) r(c, rm + 10 + (i % 3 === 2 ? 3 : 0), 4 + i * 2, len as number, 1, col as string);
  });
  r(c, rm + 4, 0, 32, 2, '#3a3c44'); r(c, rm + 10, 1, 20, 1, '#f8f4e0');                                  // 螢幕燈
  dither(c, rm + 6, 2, 28, 3, 'rgba(255,244,210,0.35)');
  r(c, rm + 42, 2, 28, top - 1, P.ink); r(c, rm + 43, 3, 26, top - 3, '#16171a'); r(c, rm + 44, 4, 24, top - 6, '#1e2228');
  // 副螢幕：網頁（白底、藍色標題列、幾塊圖文）
  r(c, rm + 44, 4, 24, top - 6, '#eef0f2'); r(c, rm + 44, 4, 24, 2, '#4a7ac8');
  r(c, rm + 46, 7, 8, 4, '#c8d4e4'); r(c, rm + 56, 7, 10, 1, '#9aa0a8'); r(c, rm + 56, 9, 7, 1, '#9aa0a8');
  r(c, rm + 16, top, 8, 3, P.ink);
  r(c, rm + 2, top + 9, 38, 9, P.ink); r(c, rm + 3, top + 10, 36, 7, '#e8e0d0');                          // 復古配色鍵盤
  for (let x = rm + 5; x < rm + 38; x += 3) r(c, x, top + 11, 2, 2, x % 9 === 0 ? '#e08a4a' : x % 6 === 0 ? '#8a8a90' : '#d8d0c0');
  r(c, rm + 46, top + 9, 12, 8, P.ink); r(c, rm + 47, top + 10, 10, 6, '#f0a8c0'); r(c, rm + 49, top + 12, 2, 2, '#ffffff'); // 粉紅手把
  r(c, rm + 60, top + 10, 5, 7, P.ink); r(c, rm + 61, top + 11, 3, 5, '#2a2a2e');                        // 黑色滑鼠
  r(c, rm - 14, top + 6, 10, 10, P.ink); r(c, rm - 13, top + 7, 8, 8, '#f4f2ec'); r(c, rm - 12, top + 8, 6, 3, '#8a5a3a'); r(c, rm - 5, top + 9, 2, 4, P.ink); // 馬克杯
  [[lm + 20, '#2a2a2e'], [rm + 20, '#2a2a2e'], [rm + 56, '#2a2a2e']].forEach(([x, col]) => r(c, x as number, top + 4, 1, 5, col as string)); // 線材
  r(c, 4, top + 6, 2, 2, '#5fd38a');                                                                         // 筆電的電源燈
};

// 人體工學電腦椅（椅背朝畫面）：白色框、灰色網布、頭枕、扶手
function drawChair(c: C) {
  r(c, 10, 0, 20, 7, P.ink); r(c, 11, 1, 18, 5, '#f0f0ee'); r(c, 12, 2, 16, 2, '#9a9ea4');           // 頭枕
  r(c, 19, 6, 2, 3, '#d8d8d4');
  r(c, 6, 8, 28, 22, P.ink); r(c, 7, 9, 26, 20, '#f0f0ee'); r(c, 9, 11, 22, 16, '#9a9ea4');          // 椅背
  for (let y = 12; y < 27; y += 3) dither(c, 9, y, 22, 1, '#b0b4ba');                                  // 網布
  r(c, 1, 16, 6, 12, P.ink); r(c, 2, 17, 4, 10, '#f0f0ee'); r(c, 33, 16, 6, 12, P.ink); r(c, 34, 17, 4, 10, '#f0f0ee'); // 扶手
  r(c, 12, 20, 16, 4, '#d8d8d4'); r(c, 12, 20, 16, 1, '#f4f4f2');                                      // 腰靠
  r(c, 7, 9, 26, 1, '#ffffff'); r(c, 7, 9, 1, 20, '#ffffff');                                          // 白框的亮邊
  r(c, 17, 30, 6, 5, '#8a8e94'); r(c, 18, 30, 1, 5, '#b8bcc2');                                       // 氣壓桿
  r(c, 6, 34, 28, 4, P.ink); r(c, 7, 35, 26, 2, '#d8d8d4');
  [8, 20, 32].forEach(x => { r(c, x - 2, 37, 4, 3, P.ink); r(c, x - 1, 37, 2, 2, '#6a6e74'); });     // 輪子
}

// 主臥衣櫃（照片）：灰褐木紋推拉門衣櫃，靠右牆、正面朝左；北邊那段是開放格（淺木內裡、掛著衣服），南邊是推拉門＋黑色把手
const masterWardrobe = (w: number, h: number) => (c: C) => {
  const fw = 14;
  r(c, 0, 0, w, h, P.ink);
  bevel(c, fw, 1, w - fw - 1, h - 2, TVWOOD.base, TVWOOD.hi, TVWOOD.lo);           // 頂面
  grain(c, fw + 1, 2, w - fw - 3, h - 4, TVWOOD.grain, 77);
  const openEnd = R(h * 0.42);
  // 開放格：淺木內裡＋掛著的衣服（粉、白、黑）
  r(c, 1, 1, fw - 1, openEnd, '#c89a60'); r(c, 1, 1, 2, openEnd, '#a87a44');
  r(c, 3, 4, fw - 5, 1, '#8a8f96');                                                // 吊衣桿
  ['#f0b8c8', '#f4f4f0', '#2a2a2e', '#f4f4f0', '#3a3c44', '#d8dce0'].forEach((col, i) => {
    const y = 6 + i * R((openEnd - 10) / 6);
    r(c, 4, y, fw - 7, R((openEnd - 10) / 6) - 1, col); r(c, 4, y, 1, R((openEnd - 10) / 6) - 1, 'rgba(0,0,0,0.15)');
  });
  r(c, 1, openEnd, fw - 1, 2, TVWOOD.lo);
  // 推拉門
  r(c, 1, openEnd + 2, fw - 1, h - openEnd - 3, TVWOOD.base); r(c, 1, openEnd + 2, 1, h - openEnd - 3, TVWOOD.hi);
  grain(c, 2, openEnd + 3, fw - 3, h - openEnd - 5, TVWOOD.grain, 91);
  const mid = R((openEnd + h) / 2);
  r(c, 1, mid, fw - 1, 1, TVWOOD.lo); r(c, 1, mid + 1, fw - 1, 1, TVWOOD.hi);     // 兩片推拉門的接縫
  r(c, fw - 2, openEnd + 2, 1, h - openEnd - 3, TVWOOD.lo);                        // 門片的厚度
  [openEnd + 8, mid + 6].forEach(y => { r(c, 3, y, 3, 18, P.ink); r(c, 4, y + 1, 1, 16, '#2a2a2e'); r(c, 4, y + 2, 1, 3, '#6a6c72'); }); // 黑色把手
  r(c, 1, h - 6, fw - 1, 5, '#6a5e52'); r(c, 1, h - 6, fw - 1, 1, '#8a7e70');        // 踢腳
  // 開放格裡的衣架勾
  for (let i = 0; i < 6; i++) r(c, 5 + (i % 2), 5 + i * R((openEnd - 10) / 6), 2, 1, '#c8ccd0');
  // 頂面的光：靠窗那側亮一點
  dither(c, fw + 1, 2, 6, h - 4, 'rgba(255,240,210,0.35)');
};

const mirror = (w: number, h: number) => (c: C) => { // 全身鏡（淺木色框，照片）
  r(c, 0, 0, w, h, P.ink);
  bevel(c, 1, 1, w - 2, h - 2, '#d4b080', '#e4c898', '#b49060');
  r(c, 4, 4, w - 8, h - 12, '#bcd4e4');
  // 鏡子裡映出米白的牆和灰色地板
  r(c, 4, 4, w - 8, R((h - 12) * 0.45), '#d8dce0'); r(c, 4, 4 + R((h - 12) * 0.45), w - 8, 1, '#a8b0b8');
  r(c, 4, 5 + R((h - 12) * 0.45), w - 8, h - 13 - R((h - 12) * 0.45), '#b0b8c0');
  for (let i = 0; i < R(w * 0.5); i++) { r(c, 6 + i, R(h * 0.45) - i, 2, 1, '#f0f8fc'); r(c, 6 + i, R(h * 0.7) - i, 1, 1, '#eaf4fa'); }
  r(c, 4, h - 7, w - 8, 4, '#b49060');
  r(c, 1, 1, 1, h - 2, '#e4c898'); r(c, 1, 1, w - 2, 1, '#e4c898');                                    // 木框的亮邊
};

// 白色立扇（照片）：圓形底座、細桿、扇頭有網罩和三片扇葉
function drawFan(c: C) {
  const cx = 20;
  oval(c, cx, 52, 13, 4, P.ink); oval(c, cx, 52, 12, 3, '#eef0f0'); r(c, cx - 8, 51, 16, 1, '#ffffff');   // 底座
  r(c, cx - 2, 22, 4, 30, P.ink); r(c, cx - 1, 22, 2, 30, '#f4f4f2');                                     // 桿子
  oval(c, cx, 14, 14, 13, P.ink); oval(c, cx, 14, 13, 12, '#f6f8f8');                                     // 網罩
  oval(c, cx, 14, 11, 10, '#dfe4e6');
  [[-6, -4], [5, -5], [1, 7]].forEach(([dx, dy]) => oval(c, cx + dx, 14 + dy, 4, 3, '#c8d4da'));          // 扇葉
  for (let k = -10; k <= 10; k += 4) r(c, cx + k, 4, 1, 20, 'rgba(160,170,176,0.5)');                     // 網罩的線
  oval(c, cx, 14, 3, 3, P.ink); oval(c, cx, 14, 2, 2, '#9aa4aa');
  r(c, cx - 3, 26, 6, 3, '#8ad0e8');                                                                       // 控制面板的藍燈
}

const storage = (w: number, h: number) => (c: C) => {
  const fw = 14;                                                                  // 右邊「正面」寬度
  r(c, 0, 0, w, h, P.ink);
  r(c, 1, 1, w - 2, h - 2, '#e4e4e0');                                            // 頂層層板
  for (let y = 6; y < h - 4; y += 6) r(c, 2, y, w - fw - 3, 1, '#d4d4d0');        // 鐵網紋
  [[1, 1], [w - 5, 1], [1, h - 5], [w - 5, h - 5]].forEach(([x, y]) => { r(c, x, y, 4, 4, '#f8f8f6'); r(c, x, y + 3, 4, 1, '#b8b8b4'); }); // 立柱
  // 頂層上放的透明收納盒＋米色袋子
  dither(c, 6, 48, w - fw - 10, 3, 'rgba(80,80,80,0.3)');
  r(c, 4, 8, w - fw - 8, 40, P.ink); r(c, 5, 9, w - fw - 10, 38, '#dfe8ec'); r(c, 5, 9, w - fw - 10, 2, '#f4f8fa');
  r(c, 9, 14, w - fw - 18, 26, '#e8d8a8'); r(c, 9, 14, w - fw - 18, 2, '#f4e8c0'); r(c, 12, 12, 10, 3, '#c8b888');
  for (let i = 0; i < 6; i++) r(c, 11 + i * 3, 20 + (i % 2) * 6, 2, 8, '#d8c890');                 // 袋子的皺摺
  for (let i = 0; i < 14; i++) r(c, 6 + i, 44 - i * 2, 1, 2, 'rgba(255,255,255,0.55)');            // 透明盒的反光
  r(c, 5, 9, 1, 38, '#f4f8fa'); r(c, w - fw - 6, 9, 1, 38, '#b8c8d0');
  // 下面幾層透出來的收納箱邊緣（從鐵網縫隙看到）
  for (let y = 54; y < h - 8; y += 24) { r(c, 4, y, w - fw - 8, 18, 'rgba(240,240,236,0.6)'); r(c, 4, y + 17, w - fw - 8, 1, '#c8c8c4'); }
  // 正面：一格一格的白色抽屜收納箱
  const bx = w - fw, n = 5, bh = R((h - 8) / n);
  for (let i = 0; i < n; i++) {
    const y = 4 + i * bh;
    r(c, bx, y, fw - 1, bh - 1, P.ink); r(c, bx + 1, y + 1, fw - 3, bh - 3, '#f6f6f2'); r(c, bx + 1, y + 1, fw - 3, 1, '#ffffff');
    r(c, bx + 3, y + R(bh / 2) - 4, 3, 8, '#cfd0ca'); r(c, bx + 3, y + R(bh / 2) - 4, 1, 8, '#a8a8a4'); // 把手凹槽
    r(c, bx + fw - 5, y + 3, 2, 5, '#8ad0d0'); r(c, bx + fw - 5, y + 3, 1, 1, '#c8f0f0');             // 收納箱的薄荷色扣
    r(c, bx + 1, y + bh - 3, fw - 3, 1, '#d8d8d4');                                                    // 箱子底部的陰影
  }
  // 字母鎖（掛在中間那個收納箱上）
  const ly = 4 + 2 * bh + R(bh / 2) - 10;
  r(c, bx - 6, ly - 4, 8, 6, P.ink); r(c, bx - 5, ly - 3, 6, 4, '#cfd3e0');
  r(c, bx - 9, ly, 14, 18, P.ink); r(c, bx - 8, ly + 1, 12, 16, '#e7bf55'); r(c, bx - 8, ly + 1, 12, 2, '#fff1b8');
  for (let i = 0; i < 4; i++) r(c, bx - 6 + i * 3, ly + 7, 2, 6, '#3a2a10');
};

// 次臥大床（照片）：淺木色床架、深灰軟墊床頭在右邊（東）、灰色格紋床單、紅色長抱枕，床尾有一張淺木小桌
const bedBig = (w: number, h: number) => (c: C) => {
  const OAK = { base: '#d4bc98', hi: '#e4d0b0', lo: '#b49c78' };
  const hbw = 14;
  // 床架（淺木色，左下角有弧度）
  r(c, 2, 0, w - 2, h, P.ink); r(c, 0, 4, w, h - 8, P.ink);
  bevel(c, 1, 1, w - hbw - 1, h - 2, OAK.base, OAK.hi, OAK.lo);
  r(c, 2, h - 4, w - hbw - 3, 2, OAK.lo); dither(c, 2, h - 6, w - hbw - 3, 2, 'rgba(80,60,40,0.3)'); // 床架下緣的厚度
  // 床墊＋灰色格紋床單（粗細兩種條紋交錯，交叉的地方顏色比較深）
  const mx = 6, my = 6, mw = w - hbw - 10, mh = h - 12;
  r(c, mx, my, mw, mh, '#a8adb4');
  for (let x = mx + 4; x < mx + mw; x += 16) r(c, x, my, 4, mh, '#9aa0a8');
  for (let y = my + 4; y < my + mh; y += 16) r(c, mx, y, mw, 4, '#9aa0a8');
  for (let x = mx + 4; x < mx + mw; x += 16) for (let y = my + 4; y < my + mh; y += 16) r(c, x, y, 4, 4, '#8a9098');
  for (let x = mx + 11; x < mx + mw; x += 16) r(c, x, my, 1, mh, '#c4c8ce');
  for (let y = my + 11; y < my + mh; y += 16) r(c, mx, y, mw, 1, '#c4c8ce');
  r(c, mx, my, mw, 2, '#c0c4ca');
  dither(c, mx, my + mh - 6, mw, 6, 'rgba(60,64,72,0.3)');                          // 床墊邊緣往下彎的陰影
  r(c, mx, my + mh - 2, mw, 2, '#7e838a');
  // 床單的皺褶
  [[mx + 40, my + 20, 30], [mx + 70, my + 60, 24], [mx + 30, my + 90, 36]].forEach(([x0, y0, len]) => {
    for (let i = 0; i < len; i++) { const fx = x0 + i, fy = y0 + R(Math.sin(i / 5) * 2 + i * 0.2); if (fy < my + mh - 6) { r(c, fx, fy, 1, 1, '#868c94'); r(c, fx, fy - 1, 1, 1, '#c8ccd2'); } }
  });
  // 枕頭（靠床頭，圓角、中間微凹、底下有影子）
  const px = mx + mw - 30, py = my + 8, ph = mh - 16;
  dither(c, px - 3, py + 2, 3, ph - 2, 'rgba(60,64,72,0.35)');
  r(c, px + 1, py, 24, ph, P.ink); r(c, px, py + 1, 26, ph - 2, P.ink);
  r(c, px + 1, py + 1, 24, ph - 2, '#dde0e4'); r(c, px + 1, py + 1, 3, ph - 2, '#f0f2f4');
  dither(c, px + 8, py + R(ph * 0.3), 10, R(ph * 0.4), 'rgba(120,126,134,0.2)');
  r(c, px + 22, py + 2, 2, ph - 4, '#c4c8ce');
  // 深灰軟墊床頭（右邊）：左亮右暗、一顆顆拉扣
  r(c, w - hbw, 0, hbw, h, P.ink); r(c, w - hbw + 1, 1, hbw - 2, h - 2, '#4a4c52');
  r(c, w - hbw + 1, 1, 3, h - 2, '#5e6066'); r(c, w - 4, 1, 3, h - 2, '#3e4046');
  for (let y = 10; y < h - 6; y += 14) { r(c, w - hbw + 3, y, hbw - 6, 1, '#3a3c40'); r(c, w - hbw + 6, y + 6, 2, 2, '#36383c'); r(c, w - hbw + 6, y + 5, 1, 1, '#6a6c72'); }
  // 床尾的淺木小桌（上面有白色檯燈和透明小抽屜盒）
  dither(c, 9, 32, 30, 3, 'rgba(80,60,40,0.35)');
  r(c, 8, 10, 30, 22, P.ink); bevel(c, 9, 11, 28, 20, '#d8c098', '#e8d4b0', '#b8a07a');
  grain(c, 10, 13, 26, 16, '#c8b088', 19);
  for (let y = -7; y <= 7; y++) for (let x = -9; x <= 9; x++) if (x * x / 81 + y * y / 49 <= 1 && (x + y) % 2 === 0) r(c, 16 + x, 18 + y, 1, 1, 'rgba(255,220,150,0.35)'); // 檯燈的暖光
  r(c, 12, 14, 8, 8, P.ink); r(c, 13, 15, 6, 6, '#f4f5f6'); r(c, 15, 17, 2, 2, '#ffd08a'); r(c, 13, 15, 6, 1, '#ffffff');
  r(c, 24, 14, 10, 12, P.ink); r(c, 25, 15, 8, 10, '#dfe8ec'); r(c, 25, 19, 8, 1, '#b8c4ca'); r(c, 25, 23, 8, 1, '#b8c4ca');
  r(c, 25, 15, 2, 10, 'rgba(255,255,255,0.6)'); r(c, 28, 17, 3, 1, '#9aa4aa'); r(c, 28, 21, 3, 1, '#9aa4aa');   // 透明抽屜盒的反光、把手
};

const dehumid = (w: number, h: number) => (c: C) => { // 除濕機：上方出風口、顯示面板、下方水箱（看得到水位）
  block(c, 0, 0, w, h, WHITE);
  r(c, 1, 1, 2, h - 2, '#ffffff'); r(c, w - 3, 1, 2, h - 2, '#d8dee4');
  r(c, 4, 4, w - 8, R(h * 0.25), '#9aa1ad'); for (let x = 6; x < w - 6; x += 3) r(c, x, 5, 1, R(h * 0.25) - 2, '#5a6070');
  r(c, 4, 4, w - 8, 1, '#c4ccd6');
  r(c, 6, R(h * 0.4), 10, 6, '#1b1f29'); r(c, 7, R(h * 0.4) + 1, 8, 4, '#5fd38a'); r(c, 8, R(h * 0.4) + 2, 2, 2, '#c8ffd8');
  r(c, w - 12, R(h * 0.4) + 1, 4, 4, '#4a8fe0'); r(c, w - 18, R(h * 0.4) + 1, 4, 4, '#d8dee4');
  const ty = R(h * 0.62), th = R(h * 0.3);
  r(c, 4, ty, w - 8, th, '#c4ccd6'); r(c, 4, ty, w - 8, 1, '#9aa1ad');
  r(c, 6, ty + 3, 6, th - 5, '#a8c8e0'); r(c, 6, ty + R(th * 0.45), 6, th - 3 - R(th * 0.45), '#6aa0d0');   // 水位窗
  r(c, R(w / 2) - 5, ty + 3, 10, 2, '#9aa1ad');                                                               // 水箱把手
};

// 曬衣架（照片）：上面蓋著灰色布和白灰條紋布，兩端露出鐵腳
const rack = (w: number, h: number) => (c: C) => {
  [2, w - 6].forEach(x => { r(c, x, 2, 4, h - 2, P.ink); r(c, x + 1, 3, 2, h - 4, '#cfd3d8'); });
  r(c, 4, 2, w - 8, h - 4, P.ink);
  r(c, 5, 3, R(w * 0.45), h - 6, '#a8adb4');                                      // 灰色布
  for (let x = 8; x < 5 + R(w * 0.45); x += 6) { r(c, x, 4, 1, h - 8, '#94999f'); r(c, x + 1, 4, 1, h - 8, '#bcc0c6'); } // 皺褶（暗＋亮）
  const sx = 5 + R(w * 0.45);
  for (let x = sx; x < w - 5; x += 4) r(c, x, 3, 2, h - 6, (x / 4) % 2 ? '#e8e8e4' : '#b8bcc2'); // 白灰條紋布
  for (let x = sx + 2; x < w - 6; x += 9) r(c, x, 4 + (x % 3), 1, h - 10, 'rgba(90,96,104,0.35)');  // 條紋布的摺痕
  r(c, sx, 3, 1, h - 6, '#8a8f96');
  r(c, 5, 3, w - 10, 1, 'rgba(255,255,255,0.5)');                                                    // 布頂的亮邊
  r(c, 5, h - 5, w - 10, 2, '#86898f');
};

// 次臥衣櫃（照片）：米白開放式、轉角是圓弧，正面朝左，左側有一條紅邊，裡面塞滿衣物
const openWardrobe = (w: number, h: number) => (c: C) => {
  const CR = { base: '#f2ead8', hi: '#fbf5e8', lo: '#d8cfba' };
  const fw = 12;                                                                  // 左邊「正面」寬度
  r(c, 2, 0, w - 2, h, P.ink); r(c, 0, 6, w, h - 6, P.ink);
  bevel(c, fw, 1, w - fw - 1, h - 2, CR.base, CR.hi, CR.lo);                       // 頂面
  r(c, 2, 1, fw - 2, 5, CR.base); r(c, 1, 6, fw - 1, h - 7, '#e8dfca');            // 正面（左上角圓弧）
  // 一層一層的衣物（照片裡的顏色）
  const shelves = [['#f0e8d8', '#9ab8d8'], ['#3a3c44', '#f4f4f0'], ['#f0a0b8', '#e8e0d0'], ['#2a2a2e', '#d83a3a']];
  const sh = R((h - 10) / shelves.length);
  shelves.forEach(([a, b], i) => {
    const y = 8 + i * sh;
    r(c, 2, y, fw - 3, sh - 2, '#c8bea8');
    const fh = R((sh - 4) / 2);
    [[y + 1, a], [y + 1 + fh, b]].forEach(([yy, col]) => {                        // 摺好的衣服：一疊一疊，有摺線和亮邊
      r(c, 3, yy as number, fw - 5, fh, col as string);
      r(c, 3, yy as number, 1, fh, 'rgba(255,255,255,0.35)'); r(c, fw - 3, yy as number, 1, fh, 'rgba(0,0,0,0.18)');
      for (let k = (yy as number) + 3; k < (yy as number) + fh - 1; k += 4) r(c, 4, k, fw - 7, 1, 'rgba(0,0,0,0.12)');
    });
    r(c, 2, y + sh - 2, fw - 2, 2, CR.lo); r(c, 2, y + sh - 3, fw - 2, 1, 'rgba(80,60,40,0.25)');
  });
  r(c, 1, 6, 2, h - 8, '#d6334b');                                                 // 紅邊
};

// ── 廁所（照擁有者的照片）──
const oval = (c: C, cx: number, cy: number, rx: number, ry: number, col: string) => {
  for (let y = -ry; y <= ry; y++) { const hw = R(rx * Math.sqrt(1 - (y * y) / (ry * ry))); r(c, cx - hw, cy + y, hw * 2, 1, col); }
};

// 白色三層推車：上層塞滿瓶瓶罐罐、綠色濕紙巾、梳子、白色袋子
const cart = (w: number, h: number) => (c: C) => {
  const top = R(h * 0.45);
  block(c, 0, top, w, h - top - 4, WHITE);
  r(c, 1, top + 1, w - 2, 2, WHITE.hi);
  r(c, 3, top + 6, w - 6, 1, WHITE.lo); r(c, 3, top + 11, w - 6, 1, WHITE.lo);       // 下面兩層的層板
  const items: [number, number, number, string][] = [   // x、寬、高、顏色
    [4, 16, 12, '#f4f2ec'], [21, 7, 14, '#f8f8f6'], [29, 7, 11, '#e8ecd8'], [37, 18, 8, '#4a8a4a'],
    [56, 6, 13, '#f8f8f6'], [63, 8, 10, '#c8d8b0'], [72, 6, 15, '#f4f2ec'], [79, 12, 9, '#f0f0ec'],
  ];
  items.forEach(([x, iw, ih, col]) => { r(c, x, top + 3 - ih, iw, ih, P.ink); r(c, x + 1, top + 4 - ih, iw - 2, ih - 2, col); });
  [21, 56, 72].forEach(x => r(c, x + 2, top + 1 - [14, 13, 15][[21, 56, 72].indexOf(x)], 3, 2, P.ink));  // 瓶蓋
  r(c, 38, top - 4, 16, 2, '#6aa86a');                                                // 濕紙巾開口
  r(c, 60, top + 7, 20, 3, '#2a2a2e'); for (let x = 62; x < 78; x += 2) r(c, x, top + 6, 1, 1, '#2a2a2e'); // 梳子
  [8, w - 8].forEach(x => { r(c, x - 3, h - 6, 6, 6, P.ink); r(c, x - 2, h - 5, 4, 4, '#8a8f96'); });
};

// 立柱洗手台（靠右牆、面向左）：從上面看是白色臉盆，水龍頭在右邊靠牆；
// 牆上那片玻璃置物板從上面看是一條，上面的瓶罐只看得到瓶蓋
const basin = (w: number, h: number) => (c: C) => {
  r(c, w - 7, 2, 7, h - 4, P.ink); r(c, w - 6, 3, 5, h - 6, 'rgba(190,225,230,0.95)');          // 玻璃置物板
  [[6, '#9a7ad8'], [13, '#f4f2ec'], [19, '#3a8a7a'], [h - 16, '#e8f0f2'], [h - 10, '#f4f4f0']].forEach(([y, col]) => {
    r(c, w - 6, y as number, 4, 4, P.ink); r(c, w - 5, (y as number) + 1, 2, 2, col as string);
  });
  const cx = R((w - 7) / 2), cy = R(h / 2);
  oval(c, cx, cy, 18, 21, P.ink); oval(c, cx, cy, 17, 20, '#f6f8f8');                                // 臉盆
  oval(c, cx - 2, cy, 10, 13, '#c8d0d4'); oval(c, cx - 2, cy, 9, 12, '#e6ecee');
  r(c, cx - 3, cy - 1, 2, 2, '#6a7076');                                                              // 排水孔
  r(c, cx + 11, cy - 3, 6, 6, P.ink); r(c, cx + 12, cy - 2, 4, 4, '#c8ccd0'); r(c, cx + 7, cy - 1, 5, 2, '#a8acb0'); // 水龍頭
  r(c, cx + 9, cy + 9, 1, 8, '#f08a7a'); r(c, cx + 10, cy - 16, 1, 7, '#b89ae0');                     // 剪刀、牙刷
};

// 馬桶（靠右牆、面向左，蓋子掀起來）：右邊是水箱，立起來的蓋子貼著藍色小貼紙，左邊是馬桶座
const toilet = (w: number, h: number) => (c: C) => {
  const cy = R(h / 2);
  r(c, w - 11, 2, 11, h - 4, P.ink); r(c, w - 10, 3, 9, h - 6, '#eef1f2'); r(c, w - 9, cy - 3, 4, 6, '#cfd6e0'); // 水箱＋按鈕
  oval(c, w - 16, cy, 5, 15, P.ink); oval(c, w - 16, cy, 4, 14, '#f6f8f8');                         // 立起來的蓋子
  r(c, w - 18, cy - 3, 4, 6, '#4a8fe0'); r(c, w - 17, cy - 2, 2, 4, '#a8d0f0');                      // 藍色貼紙
  oval(c, 17, cy, 16, 14, P.ink); oval(c, 17, cy, 15, 13, '#f6f8f8');                                // 馬桶座
  oval(c, 16, cy, 10, 8, '#c8d0d4'); oval(c, 16, cy, 9, 7, '#e2eaee'); oval(c, 14, cy, 4, 4, '#b8d4e2');
};

// 黑色洗衣籃（綠色籃緣），裡面堆著灰白色的衣服
const basket = (w: number, h: number) => (c: C) => {
  r(c, 2, 6, w - 4, h - 6, P.ink); r(c, 3, 7, w - 6, h - 8, '#2a2c30');
  for (let y = 12; y < h - 2; y += 4) for (let x = 5; x < w - 5; x += 4) r(c, x, y, 2, 2, '#46484e');
  r(c, 0, 4, w, 5, P.ink); r(c, 1, 5, w - 2, 3, '#7ad04a');                           // 綠色籃緣
  oval(c, R(w / 2), 5, R(w / 2) - 2, 5, '#c8cacc'); oval(c, R(w / 2) - 3, 3, 6, 3, '#e4e4e0'); r(c, 6, 6, 4, 2, '#a8aaae'); // 衣服
};

// 灰色腳踩式垃圾桶
const bathTrash = (w: number, h: number) => (c: C) => {
  r(c, 1, 0, w - 2, 7, P.ink); r(c, 2, 1, w - 4, 5, '#9a9ea2'); r(c, 2, 1, w - 4, 1, '#b4b8bc');
  r(c, 1, 6, w - 2, h - 8, P.ink); r(c, 2, 7, w - 4, h - 10, '#d8dadc'); r(c, 2, 7, 2, h - 10, '#eceeef');
  r(c, R(w / 2) - 4, h - 4, 8, 3, P.ink); r(c, R(w / 2) - 3, h - 3, 6, 1, '#8a8e92');  // 踏板
};

// 淋浴間的白色置物架（洗髮精、沐浴乳、潤髮乳）
const showerRack = (w: number, h: number) => (c: C) => {
  [R(h * 0.35), R(h * 0.8)].forEach(y => { r(c, 0, y, w, 4, P.ink); r(c, 1, y + 1, w - 2, 2, '#f4f4f2'); });
  r(c, 2, R(h * 0.35) - 11, 5, 11, P.ink); r(c, 3, R(h * 0.35) - 10, 3, 9, '#e8a8a0'); r(c, 4, R(h * 0.35) - 13, 1, 3, P.ink); // 粉色按壓瓶
  r(c, 8, R(h * 0.35) - 9, 5, 9, P.ink); r(c, 9, R(h * 0.35) - 8, 3, 7, '#f4f2ec');
  r(c, 2, R(h * 0.8) - 8, 4, 8, P.ink); r(c, 3, R(h * 0.8) - 7, 2, 6, '#3a3634');
  r(c, 7, R(h * 0.8) - 7, 5, 7, P.ink); r(c, 8, R(h * 0.8) - 6, 3, 5, '#b8a8e0');
};

// 家具尺寸（兩倍精細度的畫布像素＝遊戲尺寸×2），照手繪圖換算，要改大小改這裡
const art = (w: number, h: number, draw: (w: number, h: number) => (c: C) => void): ArtDef => ({ w, h, draw: draw(w, h) });
// 同一件家具「向右轉 90 度」：佔的位置還是 w×h，圖案先照 h×w 畫再順時針轉
const artCW = (w: number, h: number, draw: (w: number, h: number) => (c: C) => void): ArtDef => ({
  w, h, draw: (c: C) => { c.save(); c.translate(w, 0); c.rotate(Math.PI / 2); draw(h, w)(c); c.restore(); },
});

export const HOME_ART: Record<string, ArtDef> = {
  // 每個房間的底圖：bg-room-<房間 id>
  ...Object.fromEntries(Object.values(ROOMS).map(d =>
    ['bg-room-' + d.id, { w: d.w * S, h: d.h * S, draw: (c: C) => drawRoomBackground(c, d) } as ArtDef])),
  // 客廳＋廚房
  kitchenCounter: art(76, 298, kitchenCounter),
  fridge: art(76, 68, fridge),             // 從上往下看、正面朝右
  guitarDark: { w: 28, h: 56, draw: guitar('#5a3a24', '#6e4a30') },
  guitarLight: { w: 28, h: 56, draw: guitar('#d8b080', '#e8c898') },
  sofaSide: art(54, 154, sofaSide),
  lowcab: art(54, 42, lowcab),             // 從上往下看、正面朝右
  table: art(70, 154, table),
  tvSide: art(70, 154, tvSide),
  wii: { w: 28, h: 20, draw: drawWii },
  dryrod: { w: 28, h: 56, draw: drawDryRod },
  appliances: art(164, 64, appliances),
  hometrash: { w: 28, h: 42, draw: drawHomeTrash },
  shoecab: art(28, 88, shoeCabinet),
  frontdoor: art(68, 24, frontDoor),
  // 主臥
  bedDouble: art(136, 236, bedDouble),
  deskDual: art(160, 52, deskDual),
  chair: { w: 40, h: 40, draw: drawChair },
  wardrobe: art(64, 180, masterWardrobe),
  mirror: art(28, 52, mirror),
  fan: { w: 40, h: 56, draw: drawFan },
  // 次臥
  storage: art(54, 154, storage),
  bedBig: art(180, 150, bedBig),
  dehumid: art(40, 36, dehumid),
  rack: art(90, 28, rack),
  wardrobeS: art(52, 84, openWardrobe),
  // 廁所
  cart: art(96, 36, cart),
  basin: art(44, 44, basin),               // 靠右牆、面向左
  toilet: art(48, 36, toilet),             // 靠右牆、面向左
  basket: art(28, 30, basket),
  bathtrash: art(20, 26, bathTrash),
  showerrack: art(14, 36, showerRack),
  // 共用
  homeplant: { w: 32, h: 52, draw: drawPlant },
};
