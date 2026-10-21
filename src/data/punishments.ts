// 懲罰轉盤：任何地方答錯／失敗都會跳出來（ui/punishWheel.ts）。
// 想到新的就加一行。weight 越大越容易轉到，不填＝1。
// 提醒：紅內褲是獎品，不要放進這裡（CLAUDE.md 第 9 節）。

export interface Punishment { text: string; weight?: number }

export const PUNISHMENTS: Punishment[] = [
  { text: '唱軍歌一首' },
  { text: '伏地挺身 10 下' },
  { text: '奶奶動五下' },
  //{ text: '被毛毛插一下菊花' },
  //{ text: '讓毛毛吃一口唧唧' },
  { text: '這次就先饒過你' },
];

// 轉盤扇形顏色，項目比顏色多時會循環使用
export const WHEEL_COLORS = ['#d6334b', '#2f3a52', '#c99a3a', '#3d5c4a', '#7a3f6b', '#3a5a8c'];
