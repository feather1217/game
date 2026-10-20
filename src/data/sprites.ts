// 角色圖。兩種給法擇一，圖放 public/assets/sprites/；都沒給時 Boot.ts 會畫佔位小人。
//
// 【做法 A：前後左右分開給圖】填 dirUrls
//   - 每個方向可以給 1 張（走路時上下彈跳），或 3 張 [站立, 左腳踏出, 右腳踏出]（真的走路動畫，
//     播放順序：左腳 → 站立 → 右腳 → 站立）。
//   - 所有圖尺寸要一樣、背景透明、腳底貼齊圖的底部。
//   - right 可以不給，會自動把 left 左右翻轉（三張都會翻）。
//   - 還沒畫的方向會先借用已有的圖，可以畫一個方向看一次效果。
//   - frameWidth / frameHeight 會自動用圖的實際尺寸，不用填對。
//
// 【做法 B：一整張 sprite sheet】填 url（有走路動畫）
//  排版（預設每格 16×24，整張 64×96）：
//            第0格   第1格    第2格   第3格
//   第0列 下  站立   左腳踏出  站立   右腳踏出
//   第1列 左  …
//   第2列 右  …
//   第3列 上  …
//
//  - 背景透明 PNG，不要留邊框或間距（有間距就填 spacing / margin）。
//  - 角色腳底貼齊格子底部，碰撞框會自動放在腳的位置。
//  - 想畫更大（例如 32×32）只要改 frameWidth / frameHeight，程式不用動。
//  - 右邊可以直接畫成左邊的鏡像，但仍要放在第 2 列。
//
// 【height】大張手繪圖（例如 300×450）填 height: 24，程式會高品質縮到遊戲裡 24px 高
//   （一格半地磚），畫多大都可以。線條要粗、形狀要簡單，縮小後細線會不見。
// 【scale】真正的像素圖（例如 32×48）才用 scale: 0.5。

export type Dir = 'down' | 'left' | 'right' | 'up';
export const DIRS: Dir[] = ['down', 'left', 'right', 'up'];

export interface CharSheet {
  key: string;
  url: string | null;   // 做法 B：例 'assets/sprites/player.png'（相對於 public/）
  // 做法 A：每個方向給 1 張，或 3 張 [站立, 左腳踏出, 右腳踏出]（有走路動畫）
  dirUrls?: Partial<Record<Dir, string | string[]>>;
  scale?: number;       // 顯示倍率，預設 1（像素圖用）
  height?: number;      // 大張手繪圖用：角色在遊戲裡要多高（遊戲像素，一格地磚＝16）。填了就忽略 scale
  frameWidth: number;
  frameHeight: number;
  framesPerDir: number; // 每列幾格走路動畫
  fps: number;
  margin?: number;
  spacing?: number;
  // 沒給圖時佔位小人的配色（臉、頭髮、上衣、褲子）
  palette?: { skin: number; hair: number; shirt: number; legs: number };
}

// 'down' → ['assets/sprites/player-down-1.png', …-2.png, …-3.png]
const walk = (dir: Dir, name = 'player') => [1, 2, 3].map(i => `assets/sprites/${name}-${dir}-${i}.png`);

export const PLAYER_SHEET: CharSheet = {
  key: 'player',
  url: null,
  // 做法 A：畫好一個方向就把那一行的 // 拿掉；還沒畫的方向會先借用已有的圖
  // 每個方向三張：-1 站立、-2 左腳踏出、-3 右腳踏出
  dirUrls: {
    down: walk('down'),      // 正面 ✔
    up: walk('up'),          // 背面 ✔
    left: walk('left'),      // 面向左 ✔
    // right: walk('right'), // 面向右（不給就翻轉 left）
  },
  height: 32, // 遊戲裡的身高（像素）。32＝兩格地磚，和兩倍精細度的場景像素粗細一致
  frameWidth: 16,
  frameHeight: 24,
  framesPerDir: 4,
  fps: 8,
};

// 小記：大廳正中間的櫃台人員（只用到「下」那一列站著，但排版照舊，之後想讓她走動也行）
export const CLERK_SHEET: CharSheet = {
  key: 'clerk',
  url: null, // TODO：畫好後改成 'assets/sprites/clerk.png'
  frameWidth: 16,
  frameHeight: 24,
  framesPerDir: 4,
  fps: 6,
  palette: { skin: 0xdcc3a8, hair: 0x4a4f5c, shirt: 0x8a93a8, legs: 0x2b2f3a },
};

// 之後的 NPC（公司NPC…）照同樣格式加在這裡，Boot.ts 會一併載入
export const CHAR_SHEETS: CharSheet[] = [PLAYER_SHEET, CLERK_SHEET];

export const animKey = (sheet: string, dir: Dir) => `${sheet}-walk-${dir}`;
export const idleFrame = (s: CharSheet, dir: Dir) => DIRS.indexOf(dir) * s.framesPerDir;
