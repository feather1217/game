// 第二科・實境搜查：遊戲裡的家＝藏寶圖。
// 輪到的那件家具會發光 → 他去「現實中同一件家具」找紙條（＋一片拼圖）→ 回遊戲輸入紙條上的答案 → 下一件發光。
// room＝房間 id（data/rooms.ts）、prop＝家具的貼圖 key（同一間房裡的那件）。
// 答案存在 data/answers.ts 的 hunt1、hunt2…（照這裡的順序）：npm run hash -- hunt1 <答案>
// 換藏寶點：改這裡的 room / prop；增減數量時 answers.ts 也要跟著增減。
// 藏寶點由擁有者決定（順序照她列的）。answer 不填＝只放拼圖、沒有謎題（遊戲裡只問「收好了嗎」）。
// 每個點的謎題和要準備的東西見 docs/ch2-hunt.md。
import type { AnswerId } from './answers';

export interface HuntStep { room: string; prop: string; answer?: AnswerId }

export const HUNT_STEPS: HuntStep[] = [
  { room: 'master', prop: 'bedDouble', answer: 'hunt1' },    // 主臥床頭櫃（床頭上方的置物平台）
  { room: 'master', prop: 'deskDual', answer: 'hunt2' },     // 主臥右邊的書桌
  { room: 'second', prop: 'wardrobeS', answer: 'hunt3' },    // 次臥衣櫃
  { room: 'living', prop: 'sofaSide', answer: 'hunt4' },     // 客廳沙發縫隙
  { room: 'living', prop: 'shoecab', answer: 'hunt5' },      // 鞋櫃
  { room: 'living', prop: 'fridge' },                        // 冰箱（只放拼圖）
  { room: 'bath', prop: 'cart', answer: 'hunt7' },           // 廁所收納櫃（白色推車）
  { room: 'second', prop: 'storage', answer: 'hunt8' },      // 次臥白色鐵櫃
];
