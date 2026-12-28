// 第二科・搜查：輪到的那件家具會發光 → 互動時跳出遊戲內的證物（題面在 data/huntClues.ts）→ 解出答案輸入 → 下一件發光。
// 所有題目都靠遊戲內已出現的線索解得出來，不需要現實中的東西。
// 答案存在 data/answers.ts 的 hunt1、hunt2…（照這裡的順序）：npm run hash -- hunt1 <答案>
// 換藏寶點：改這裡的 room / prop；增減數量時 answers.ts 也要跟著增減。
// answer 不填＝沒有謎題（遊戲裡只問「收好了嗎」）；目前 7 個點都有題目，題面見 data/huntClues.ts。
import type { AnswerId } from './answers';

// where＝提示文字裡顯示的地點（不填就用房間名；冰箱在廚房，客廳＋廚房是同一個房間資料）
export interface HuntStep { room: string; prop: string; answer?: AnswerId; where?: string }

export const HUNT_STEPS: HuntStep[] = [
  { room: 'master', prop: 'bedDouble', answer: 'hunt1' },    // 主臥床頭櫃（床頭上方的置物平台）
  { room: 'master', prop: 'deskDual', answer: 'hunt2' },     // 主臥右邊的書桌
  { room: 'second', prop: 'wardrobeS', answer: 'hunt3' },    // 次臥衣櫃
  { room: 'living', prop: 'shoecab', answer: 'hunt4' },      // 鞋櫃上的聚寶盆（次臥衣櫃的紙條背面引導過來）
  { room: 'living', prop: 'sofaSide', answer: 'hunt5' },     // 客廳沙發
  { room: 'living', prop: 'fridge', answer: 'hunt6', where: '廚房' },       // 冰箱（磁鐵字母重組）
  { room: 'bath', prop: 'cart', answer: 'hunt7' },           // 廁所收納櫃（白色推車）
];
