// 第一科・Wii 畫面（程式繪製的線索卡，不需要任何圖檔）。
// 謎面：畫面列出三場練習賽的得分，「熟練度」＝三場總分，最後一格被遮住（????）。
//   900 ＋ 1100 ＋ 500 ＝ 2500（雜湊在 data/answers.ts 的 wii）
// 換答案：改這裡的分數，再 npm run hash -- wii <總分>。
export const WII_SCORES = [900, 1100, 500];

const row = (name: string, score: number) =>
  `<div style="display:flex;justify-content:space-between;padding:6px 12px;margin:4px 0;background:#fff;border-radius:10px;box-shadow:inset 0 0 0 2px #cfd6e4"><span>${name}</span><b>${score}</b></div>`;

export const WII_HTML =
  `<div style="background:linear-gradient(#eaf2ff,#cfe0fb);color:#20304f;padding:14px;font-family:'DotGothic16',monospace;line-height:1.6;border-radius:6px">` +
  `<div style="text-align:center;font-size:1.05rem;letter-spacing:.1em;margin-bottom:6px">保齡球・練習賽結果</div>` +
  row('第 1 場', WII_SCORES[0]) + row('第 2 場', WII_SCORES[1]) + row('第 3 場', WII_SCORES[2]) +
  `<div style="display:flex;justify-content:space-between;padding:6px 12px;margin:8px 0 4px;background:#20304f;color:#ffd36b;border-radius:10px"><span>熟練度（三場總分）</span><b>????</b></div>` +
  `<div style="text-align:center;font-size:.8rem;margin-top:6px">本機鎖定中。請輸入四位數熟練度解鎖。</div>` +
  `</div>`;

export const WII_TEXT = '畫面上的熟練度被遮住了。';
