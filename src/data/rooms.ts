// 家裡的每個房間（一個房間＝一個畫面，走到門口切換）。照擁有者的手繪格局圖畫的。
// 座標都是「遊戲像素」（一格地磚＝16，一個畫面 480×270）。房間比畫面小會置中顯示。
//
// 3/4 俯視：上牆看得到牆面（face＝牆面高度，放窗戶與門），左右下牆只看得到牆頂。
// exits＝牆上的門：side 是哪面牆，from～to 是沿著那面牆的位置；
//   target 走過去會到哪個房間的哪扇門；seal 有填就擋住（互動時說不得進入），要等那個進度完成才打開；沒有 target 也沒有 seal 的門一直擋著。
// props＝家具：key 是貼圖（art/home.ts），base＝碰撞佔圖片下方多少比例（0＝不擋路），
//   act＝互動：'sofa' 'wii' 'pc' 'storage' 是第一科謎題，其他字串對應 story.ts 的 HOME_LOOKS 台詞。

export type Floor = 'wood' | 'woodLight' | 'woodDark' | 'woodGray' | 'tile' | 'stone' | 'bath' | 'bathDark';
export type Side = 'n' | 's' | 'e' | 'w';
export interface Rect { x: number; y: number; w: number; h: number }
export interface Gap { from: number; to: number }
export interface HWall { y: number; x1: number; x2: number; face: number; gaps?: Gap[]; outer?: boolean; glass?: boolean } // glass＝玻璃隔間（淋浴間）
export interface VWall { x: number; y1: number; y2: number; gaps?: Gap[]; outer?: boolean }
export interface Exit {
  id: string; side: Side; from: number; to: number;
  target?: { room: string; exit: string };
  seal?: string;
  kind?: 'door' | 'glass' | 'metal' | 'front' | 'open';  // metal＝深灰色金屬玻璃門（後陽台）
  label?: string;
}
export interface PropDef { key: string; x: number; y: number; base?: number; act?: string }
export interface RoomDef {
  id: string; name: string; w: number; h: number;
  face: number;                 // 上牆牆面高度
  floor: Floor;
  floors?: (Rect & { floor: Floor })[];  // 局部不同地板
  hwalls?: HWall[]; vwalls?: VWall[];    // 內牆
  windows?: { x: number; w: number; style?: 'curtain' | 'zebra' }[]; // 上牆的窗戶（zebra＝灰色斑馬簾、深咖啡窗框）
  // 牆上的東西：分離式冷氣、插座、電燈開關、螢幕燈照在牆上的光。
  //   x、w＝沿著那面牆的位置和長度；side 不填＝上牆，'s' 下牆、'e' 右牆、'w' 左牆（從上面只看得到牆頂，開關畫成牆頂上一塊小白板）
  //   開關按了會開關燈：area＝這盞燈管的範圍（不填＝整個房間），例如客廳和廚房各一盞
  wallDecor?: { kind: 'ac' | 'outlet' | 'switch' | 'glow'; x: number; w: number; side?: 's' | 'e' | 'w'; wx?: number; area?: Rect }[]; // wx＝開關貼在哪道直牆上（內牆的 x），不填＝外牆
  wallTone?: 'white' | 'cream';                                   // 牆面顏色（預設白）
  sideWindows?: { side: 'w' | 'e'; from: number; to: number; curtain?: 'beige' | 'blue' }[]; // 左右牆的窗戶
  frames?: { x: number; w: number }[];   // 牆上相框
  lights?: { x: number; y: number; r: number; color: number; flicker?: boolean }[]; // 會發光的東西（檯燈、螢幕）：遊戲裡疊一圈柔光
  looks?: (Rect & { act: string })[];   // 不是家具但可以調查的東西（窗戶、地墊、牆上的畫…）：範圍＋HOME_LOOKS 的台詞 id
  wallStyle?: 'paper' | 'tile';          // 牆面：壁紙（預設）或磁磚（浴室）
  rugs?: (Rect & { color: 'warm' | 'blue' | 'cream' | 'face' | 'gray' })[];  // face＝次臥的臉形造型地墊、gray＝廁所的灰色腳踏墊
  exits: Exit[];
  props: PropDef[];
  spawn: { x: number; y: number };       // 沒有指定門時的出生點（腳底）
}

export const WALL_T = 4;   // 內牆牆頂半厚
export const OUTER_T = 8;  // 外牆牆頂半厚
export const CAP_H = 6;    // 橫牆牆頂高度

// 尺寸照擁有者的手繪格局圖換算：每張圖用家具的實際尺寸推比例尺（床、馬桶、走廊寬），
// 再統一用「1 公尺＝40 遊戲像素」換成座標。房間比畫面小會置中顯示（周圍是暗色）。
// 地板範圍：左右各 16、上方 8＋face、下方 14 是牆。
export const ROOMS: Record<string, RoomDef> = {
  // ── 客廳＋廚房（照擁有者的俯視配置圖）──
  //    廚房：左牆一整條白色流理臺（上瓦斯爐、下水槽、水龍頭靠牆），下方隔一段是冰箱；
  //          流理臺和隔牆之間是走道，走道上方是後陽台的門。隔牆中下段有開口通客廳。
  //    客廳：上牆整面落地窗（前陽台）；吉他、沙發（靠隔牆）、沙發旁櫃子、桌子、電視＋電視櫃（靠右牆）；
  //          右牆往走廊；下牆從左到右：電器矮櫃（氣炸鍋、電鍋、飲水機）、垃圾桶、鞋櫃、大門；右下角吉他、晾衣桿。
  living: {
    id: 'living', name: '客廳', w: 309, h: 270, face: 52, floor: 'woodGray',
    vwalls: [{ x: 108, y1: 8, y2: 262, gaps: [{ from: 183, to: 214 }] }],
    looks: [{ x: 116, y: 54, w: 170, h: 6, act: 'balcony' }],
    wallDecor: [
      { kind: 'outlet', x: 26, w: 6 }, { kind: 'outlet', x: 40, w: 6 },
      { kind: 'switch', side: 'e', x: 157, w: 7, area: { x: 108, y: 0, w: 201, h: 270 } },  // 客廳的燈：電視右邊
      { kind: 'switch', side: 'w', wx: 108, x: 215, w: 7, area: { x: 0, y: 0, w: 108, h: 270 } }, // 廚房的燈：隔牆的客廳那一面、電器矮櫃旁
    ],
    lights: [
      { x: 285, y: 115, r: 34, color: 0x8ab8ff, flicker: true },   // 電視
      { x: 273, y: 88, r: 8, color: 0x7fd4ff },                    // Wii 的藍燈
      { x: 154, y: 234, r: 8, color: 0xffb84a },                   // 電鍋的保溫燈
    ],
    exits: [
      { id: 'backBalcony', side: 'n', from: 66, to: 98, kind: 'metal', seal: 'ch3', label: '後陽台' },
      { id: 'frontBalcony', side: 'n', from: 116, to: 286, kind: 'glass', label: '落地窗' },  // 前陽台不開放進入
      { id: 'toHall', side: 'e', from: 168, to: 196, target: { room: 'hall', exit: 'toLiving' } },
      { id: 'front', side: 's', from: 232, to: 266, kind: 'front', seal: 'ch2', label: '大門' },
    ],
    props: [
      // 廚房
      { key: 'kitchenCounter', x: 35, y: 135, base: 0.9, act: 'kitchenCounter' },
      { key: 'fridge', x: 35, y: 239, base: 0.7, act: 'fridge' },
      // 客廳
      { key: 'guitarDark', x: 124, y: 64, base: 0.3, act: 'guitar' },
      { key: 'sofaSide', x: 124, y: 115, base: 0.85, act: 'sofa' },
      { key: 'lowcab', x: 124, y: 172, base: 0.7, act: 'lowcab' },
      { key: 'table', x: 179, y: 115, base: 0.85, act: 'table' },
      { key: 'tvSide', x: 275, y: 115, base: 0.85, act: 'wii' },  // 電視＋電視櫃，Wii 在電視正下方的櫃子裡
      { key: 'appliances', x: 152, y: 240, base: 0.6, act: 'appliances' },
      { key: 'hometrash', x: 203, y: 245, base: 0.6, act: 'trash' },
      { key: 'shoecab', x: 221, y: 234, base: 0.7, act: 'shoe' },
      { key: 'frontdoor', x: 249, y: 266, base: 0 },
      { key: 'guitarLight', x: 280, y: 212, base: 0.3, act: 'guitar2' },
      { key: 'dryrod', x: 280, y: 236, base: 0.3, act: 'hanger' },
    ],
    spawn: { x: 249, y: 250 },
  },

  // ── 走廊（約 3.4×1.0 m）：左通客廳、上通次臥、右通主臥、下通廁所 ──
  hall: {
    id: 'hall', name: '走廊', w: 167, h: 106, face: 44, floor: 'woodGray',
    frames: [{ x: 80, w: 16 }, { x: 104, w: 12 }],
    looks: [{ x: 80, y: 46, w: 36, h: 6, act: 'frames' }],
    exits: [
      { id: 'toLiving', side: 'w', from: 62, to: 90, target: { room: 'living', exit: 'toHall' } },
      { id: 'toSecond', side: 'n', from: 29, to: 57, kind: 'door', target: { room: 'second', exit: 'toHall' } },
      { id: 'toMaster', side: 'e', from: 60, to: 88, target: { room: 'master', exit: 'toHall' } },
      { id: 'toBath', side: 's', from: 108, to: 132, target: { room: 'bath', exit: 'toHall' } },
    ],
    props: [],
    spawn: { x: 84, y: 82 },
  },

  // ── 主臥（約 4.8×3.4 m）：左大床（上方床頭櫃）、床的左邊是窗戶、上方雙人電腦桌、
  //    右上衣櫃、右下全身鏡，門在下方 ──
  master: {
    id: 'master', name: '主臥', w: 272, h: 232, face: 52, floor: 'woodGray',
    sideWindows: [{ side: 'w', from: 58, to: 176, curtain: 'blue' }],   // 窗戶和床一樣長
    looks: [{ x: 16, y: 58, w: 6, h: 118, act: 'windowMaster' }],
    wallDecor: [
      { kind: 'outlet', x: 102, w: 6 }, { kind: 'outlet', x: 113, w: 6 },
      { kind: 'glow', x: 160, w: 44 }, { kind: 'switch', side: 's', x: 166, w: 7 },   // 開關在進門左手邊
    ],
    lights: [
      { x: 35, y: 60, r: 26, color: 0xffd090 },                    // 床頭的球形小燈
      { x: 175, y: 60, r: 30, color: 0xfff0c0 },                   // 螢幕燈
      { x: 147, y: 65, r: 18, color: 0xa8d0ff, flicker: true },    // 白色螢幕
      { x: 175, y: 65, r: 20, color: 0x8ab8ff, flicker: true },    // 主螢幕
      { x: 197, y: 65, r: 16, color: 0xc8dcff, flicker: true },    // 副螢幕
    ],
    exits: [{ id: 'toHall', side: 's', from: 176, to: 204, target: { room: 'hall', exit: 'toMaster' } }],
    props: [
      { key: 'bedDouble', x: 62, y: 116, base: 0.85, act: 'bedMaster' },  // 床頭貼著上牆
      { key: 'deskDual', x: 160, y: 73, base: 0.6, act: 'pc' },
      { key: 'chair', x: 142, y: 110, base: 0.5, act: 'chair' },
      { key: 'chair', x: 180, y: 110, base: 0.5, act: 'chair' },
      { key: 'wardrobe', x: 240, y: 104, base: 0.85, act: 'closet' },     // 貼右牆、也貼上牆
      { key: 'mirror', x: 244, y: 196, base: 0.4, act: 'mirror' },
      { key: 'fan', x: 118, y: 200, base: 0.3, act: 'fan' },
    ],
    spawn: { x: 190, y: 212 },
  },

  // ── 次臥（約 3.0×3.0 m，照擁有者的照片）：米白牆；上牆有分離式冷氣、灰色斑馬簾的窗戶；
  //    左上白色鐵架儲物櫃（字母鎖）、右上大床（深灰床頭在右、灰格紋床單）、左下白色除濕機、
  //    中間臉形造型地墊、下方蓋著布的曬衣架、右下米白開放式衣櫃，門在左下 ──
  second: {
    id: 'second', name: '次臥', w: 154, h: 196, face: 52, floor: 'woodGray', wallTone: 'cream',
    windows: [{ x: 58, w: 46, style: 'zebra' }],
    wallDecor: [{ kind: 'ac', x: 64, w: 34 },{ kind: 'switch', x: 56, w: 7, side: 's' },{ kind: 'outlet', x: 116, w: 6 }],
    lights: [
      { x: 56, y: 69, r: 22, color: 0xffd090 },                    // 床尾小桌上的檯燈
      { x: 26, y: 148, r: 6, color: 0x5fd38a },                    // 除濕機的綠燈
    ],
    rugs: [{ x: 61, y: 137, w: 42, h: 22, color: 'face' }],
    looks: [{ x: 61, y: 137, w: 42, h: 22, act: 'faceRug' }],
    exits: [{ id: 'toHall', side: 's', from: 29, to: 53, target: { room: 'hall', exit: 'toSecond' } }],
    props: [
      { key: 'storage', x: 30, y: 98, base: 0.9, act: 'storage' },
      { key: 'bedBig', x: 93, y: 98, base: 0.9, act: 'bedSecond' },
      { key: 'dehumid', x: 31, y: 150, base: 0.5, act: 'dehumid' },
      { key: 'rack', x: 86, y: 175, base: 0.4, act: 'rack' },
      { key: 'wardrobeS', x: 125, y: 160, base: 0.8, act: 'wardrobeS' },
    ],
    spawn: { x: 41, y: 176 },
  },

  // ── 廁所（約 2.4×3.0 m，照擁有者的照片；比手繪圖加長一點，右牆那排才放得下）：淺灰大片磁磚牆、灰色地磚；左上白色推車；
  //    右牆由上到下一直線：白色除濕機、立柱洗手台、黑色洗衣籃（綠邊）、馬桶、灰色垃圾桶（洗手台、馬桶面向左）；
  //    下方玻璃隔間是淋浴間（白色置物架），隔間門口前一塊灰色腳踏墊；門在左牆 ──
  bath: {
    id: 'bath', name: '廁所', w: 129, h: 196, face: 52, floor: 'bath', wallStyle: 'tile',
    wallDecor: [{ kind: 'switch', side: 'w', x: 108, w: 7 }],   // 開關在門的右邊
    floors: [{ x: 0, y: 146, w: 129, h: 50, floor: 'bathDark' }],
    hwalls: [{ y: 146, x1: 8, x2: 121, face: 8, gaps: [{ from: 33, to: 62 }], glass: true }],
    rugs: [{ x: 31, y: 127, w: 33, h: 12, color: 'gray' }],
    looks: [{ x: 31, y: 127, w: 33, h: 12, act: 'bathMat' }],
    exits: [{ id: 'toHall', side: 'w', from: 78, to: 105, target: { room: 'hall', exit: 'toBath' } }],
    props: [
      { key: 'cart', x: 44, y: 70, base: 0.6, act: 'cart' },
      { key: 'dehumid', x: 103, y: 60, base: 0.5, act: 'dehumidBath' },
      { key: 'basin', x: 102, y: 81, base: 0.6, act: 'basin' },
      { key: 'basket', x: 105, y: 100, base: 0.6, act: 'basket' },
      { key: 'toilet', x: 101, y: 117, base: 0.7, act: 'toilet' },
      { key: 'bathtrash', x: 106, y: 132, base: 0.5, act: 'bathtrash' },
      { key: 'showerrack', x: 106, y: 172, base: 0.5, act: 'shower' },
    ],
    spawn: { x: 30, y: 100 },
  },
};

// 未開放的門：完成節點 → 互動台詞裡顯示的科目
export const SEAL_LABEL: Record<string, string> = { ch1: '第一科', ch2: '第二科', ch3: '第三科', ch4: '第四科' };
