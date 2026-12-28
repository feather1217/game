// 懲罰轉盤：任何地方答錯／失敗都會跳出來（ui/punishWheel.ts）。
// 想到新的就加一行（輕鬆、大眾都做得到的小動作；每項盡量 12 字以內，轉盤清單才不會擠）。weight 越大越容易轉到，不填＝1。
// 提醒：紅內褲是獎品，不要放進這裡。

export interface Punishment { text: string; weight?: number }

export const PUNISHMENTS: Punishment[] = [
  { text: '唱軍歌一首' },
  { text: '伏地挺身 5 下' },
  { text: '模仿動物叫三聲' },
  { text: '開合跳 5 下' },
  { text: '說一個冷笑話' },
  { text: '用怪腔調念「依規懲處」' },
  { text: '原地轉三圈' },
  { text: '做一個鬼臉，維持三秒' },
  { text: '深蹲 5 下' },
  { text: '這次就先饒過你' },
];

// 轉盤扇形顏色，項目比顏色多時會循環使用
export const WHEEL_COLORS = ['#d6334b', '#2f3a52', '#c99a3a', '#3d5c4a', '#7a3f6b', '#3a5a8c'];
