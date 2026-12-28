// 5B 夜間潛入：辦公區之後的房間（scenes/NightRoom.ts 讀這裡）。座標＝480×270 世界座標；四周各有 16px 的牆。
// props：擺設（solid＝擋路；use＝可互動，id 對應 story.ts 的 NIGHT_LOOKS／NIGHT_DOCS 或 NightRoom 的特殊處理）
// exits：門（走到門內側按互動；lock＝要先解鎖；spawn＝從這扇門進去後，在目的地出現的位置＝腳底座標）
// hazards：辦公區才有 —— 紅外線（輪流閃）、巡邏的小記（手電筒）、會吱吱叫的地板（把她引過來）

export interface NProp { tex?: string; id: string; x: number; y: number; w: number; h: number; color: number; label?: string; solid?: boolean; use?: boolean }
export interface NExit { id: string; x: number; y: number; w: number; h: number; ix: number; iy: number; to: string; spawn: { x: number; y: number }; label: string; lock?: 'time' | 'boss' }
export interface NRoom {
  id: string; name: string; spawn: { x: number; y: number }; floor: number;
  props: NProp[]; exits: NExit[];
  hazards?: { lasers: { y: number; x1: number; x2: number }[]; patrolY: number; squeaks: { x: number; y: number; w: number; h: number }[] };
}

export const NIGHT_ROOMS: Record<string, NRoom> = {
  office: {
    id: 'office', name: '辦公區', spawn: { x: 240, y: 236 }, floor: 0x1c2230,
    props: [
      { id: 'desk1', x: 150, y: 36, w: 60, h: 24, color: 0x5a6070, label: '辦公桌', solid: true, use: true },
      { id: 'desk2', x: 230, y: 36, w: 60, h: 24, color: 0x5a6070, label: '辦公桌', solid: true, use: true },
      { id: 'desk3', x: 310, y: 36, w: 60, h: 24, color: 0x5a6070, label: '辦公桌', solid: true, use: true },
      { id: 'plant', x: 24, y: 228, w: 20, h: 22, color: 0x4f9a5c, label: '盆栽', solid: true, use: true },
      // 桌邊的辦公椅與垃圾桶（有碰撞）
      { id: 'dchair1', tex: 'deskchair', x: 188, y: 60, w: 24, h: 24, color: 0x2a3350, solid: true, use: true },
      { id: 'dchair2', tex: 'deskchair', x: 268, y: 60, w: 24, h: 24, color: 0x2a3350, solid: true, use: true },
      { id: 'dchair3', tex: 'deskchair', x: 348, y: 60, w: 24, h: 24, color: 0x2a3350, solid: true, use: true },
      { id: 'bin', x: 36, y: 62, w: 22, h: 26, color: 0x3b404c, solid: true, use: true },
      { id: 'water', x: 22, y: 140, w: 20, h: 30, color: 0x9fd0ea, label: '飲水機', solid: true, use: true },
    ],
    exits: [
      { id: 'archive', x: 62, y: 8, w: 36, h: 10, ix: 80, iy: 36, to: 'archive', spawn: { x: 240, y: 232 }, label: '檔案室', lock: 'time' },
      { id: 'boss', x: 382, y: 8, w: 36, h: 10, ix: 400, iy: 36, to: 'boss', spawn: { x: 240, y: 232 }, label: '主管室', lock: 'boss' },
      { id: 'pantry', x: 8, y: 100, w: 10, h: 36, ix: 34, iy: 118, to: 'pantry', spawn: { x: 440, y: 118 }, label: '茶水間' },
      { id: 'cctv', x: 462, y: 100, w: 10, h: 36, ix: 446, iy: 118, to: 'cctv', spawn: { x: 40, y: 118 }, label: '監視室' },
      { id: 'lobby', x: 222, y: 258, w: 36, h: 10, ix: 240, iy: 244, to: 'lobby', spawn: { x: 430, y: 100 }, label: '大廳' },
    ],
    hazards: {
      lasers: [{ y: 205, x1: 22, x2: 458 }, { y: 172, x1: 22, x2: 458 }],
      patrolY: 122,
      squeaks: [{ x: 140, y: 138, w: 28, h: 14 }, { x: 320, y: 138, w: 28, h: 14 }],
    },
  },
  pantry: {
    id: 'pantry', name: '茶水間', spawn: { x: 440, y: 118 }, floor: 0x24303a,
    props: [
      { id: 'tea', x: 190, y: 32, w: 110, h: 26, color: 0x8a6440, label: '茶具台', solid: true, use: true },
      { id: 'fridge', x: 56, y: 32, w: 36, h: 44, color: 0xc0c6d0, label: '冰箱', solid: true, use: true },
      { id: 'cups', x: 340, y: 32, w: 70, h: 26, color: 0x6b4a2f, label: '杯櫃', solid: true, use: true },
      { id: 'trashB', x: 56, y: 196, w: 22, h: 26, color: 0x3b404c, label: '垃圾桶', solid: true, use: true },
      { id: 'table', x: 180, y: 140, w: 110, h: 40, color: 0x7a5a3a, label: '桌子', solid: true, use: true },
      { id: 'bucket', x: 395, y: 156, w: 22, h: 50, color: 0x3a72b5, solid: true, use: true },
    ],
    exits: [{ id: 'back', x: 462, y: 100, w: 10, h: 36, ix: 446, iy: 118, to: 'office', spawn: { x: 40, y: 118 }, label: '辦公區' }],
  },
  cctv: {
    id: 'cctv', name: '監視室', spawn: { x: 40, y: 118 }, floor: 0x1a2030,
    props: [
      { id: 'console', x: 190, y: 40, w: 120, h: 30, color: 0x26324d, label: '監視器控制台', solid: true, use: true },
      { id: 'note', x: 60, y: 32, w: 36, h: 30, color: 0xfbfaf5, label: '便條', solid: true, use: true },
      { id: 'mug', x: 340, y: 60, w: 18, h: 18, color: 0xf3f0e6, label: '杯', solid: true, use: true },
      { id: 'smilecup', x: 100, y: 48, w: 10, h: 10, color: 0xf3f0e6, label: '笑臉杯', solid: true, use: true },
      { id: 'chair', x: 232, y: 100, w: 24, h: 24, color: 0x3b404c, label: '椅', solid: false, use: true },
      { id: 'chair2', tex: 'deskchair', x: 320, y: 172, w: 24, h: 24, color: 0x2a2f3c, solid: true, use: true },
      { id: 'boxes3', x: 70, y: 200, w: 30, h: 48, color: 0x9a7c54, solid: true, use: true },
      { id: 'boxes2', x: 410, y: 214, w: 28, h: 33, color: 0x9a7c54, solid: true, use: true },
    ],
    exits: [{ id: 'back', x: 8, y: 100, w: 10, h: 36, ix: 34, iy: 118, to: 'office', spawn: { x: 440, y: 118 }, label: '辦公區' }],
  },
  archive: {
    id: 'archive', name: '檔案室', spawn: { x: 240, y: 232 }, floor: 0x20242e,
    props: [
      { id: 'c1', x: 50, y: 36, w: 50, h: 40, color: 0x5a6070, label: '櫃 A', solid: true, use: true },
      { id: 'c2', x: 130, y: 36, w: 50, h: 40, color: 0x5a6070, label: '櫃 B', solid: true, use: true },
      { id: 'c3', x: 210, y: 36, w: 50, h: 40, color: 0x5a6070, label: '櫃 C', solid: true, use: true },
      { id: 'c4', x: 290, y: 36, w: 50, h: 40, color: 0x5a6070, label: '櫃 D', solid: true, use: true },
      { id: 'c5', x: 50, y: 176, w: 50, h: 40, color: 0x5a6070, label: '櫃 E', solid: true, use: true },
      { id: 'c6', x: 380, y: 176, w: 50, h: 40, color: 0x5a6070, label: '櫃 F', solid: true, use: true },
      { id: 'copier', x: 210, y: 112, w: 60, h: 36, color: 0xc0c6d0, label: '影印機', solid: true, use: true },
      { id: 'ladder', x: 432, y: 56, w: 22, h: 70, color: 0x8a6440, solid: true, use: true },
      { id: 'cart', x: 306, y: 222, w: 40, h: 35, color: 0x6a7284, solid: true, use: true },
      { id: 'boxes3', x: 425, y: 200, w: 30, h: 48, color: 0x9a7c54, solid: true, use: true },
      { id: 'boxes2', x: 392, y: 214, w: 28, h: 33, color: 0x9a7c54, solid: true, use: true },
    ],
    exits: [{ id: 'back', x: 222, y: 258, w: 36, h: 10, ix: 240, iy: 244, to: 'office', spawn: { x: 80, y: 52 }, label: '辦公區' }],
  },
  boss: {
    id: 'boss', name: '主管室', spawn: { x: 240, y: 232 }, floor: 0x1b1a24,
    props: [
      { id: 'safe', x: 215, y: 30, w: 50, h: 44, color: 0x3b404c, label: '保險櫃', solid: true, use: true },
      { id: 'bossdesk', x: 130, y: 120, w: 120, h: 30, color: 0x6b4a2f, label: '主管辦公桌', solid: true, use: true },
      { id: 'portrait', x: 330, y: 32, w: 40, h: 30, color: 0xfbfaf5, label: '肖像', solid: true, use: true },
      { id: 'plant', x: 60, y: 48, w: 20, h: 22, color: 0x4f9a5c, label: '盆栽', solid: true, use: true },
      // 主管室的家具：全部有碰撞，也都可以調查
      { id: 'bchair', tex: 'bosschair', x: 172, y: 90, w: 28, h: 30, color: 0x3a2230, solid: true, use: true },
      { id: 'trophy', x: 276, y: 36, w: 48, h: 36, color: 0x4a2f20, solid: true, use: true },
      { id: 'liquor', x: 386, y: 34, w: 70, h: 40, color: 0x4a2f20, solid: true, use: true },
      { id: 'lamp', x: 24, y: 96, w: 14, h: 50, color: 0x8a6a2a, solid: true, use: true },
      { id: 'golf', x: 22, y: 168, w: 22, h: 50, color: 0x5a3a22, solid: true, use: true },
      { id: 'sofa', x: 334, y: 150, w: 100, h: 36, color: 0x5a2a3a, solid: true, use: true },
      { id: 'coffeetable', x: 358, y: 196, w: 50, h: 24, color: 0x4a3a2a, solid: true, use: true },
      { id: 'plant2', tex: 'plant', x: 440, y: 190, w: 20, h: 22, color: 0x4f9a5c, solid: true, use: true },
      { id: 'globe', x: 112, y: 100, w: 18, h: 18, color: 0x3a72b5, solid: true, use: true },
    ],
    exits: [{ id: 'back', x: 222, y: 258, w: 36, h: 10, ix: 240, iy: 244, to: 'office', spawn: { x: 400, y: 52 }, label: '辦公區' }],
  },
};
