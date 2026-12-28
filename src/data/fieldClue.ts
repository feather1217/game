// 第三科・外勤現場：程式繪製的招牌照片（不需要圖檔）。玩家在遊戲內看到招牌上的四個字，回家輸入後陽台門。
// 答案「本日公休」的雜湊在 data/answers.ts 的 field；換字要同步 npm run hash -- field <詞> 與 story.ts 的 FIELD_LEN。
export const FIELD_WORD = '本日公休';

export const FIELD_HTML =
  `<div style="background:linear-gradient(#27324d,#151a2b);padding:16px;text-align:center;font-family:'DotGothic16',monospace;color:#e8eaf0;line-height:1.7">` +
  `<div style="font-size:.8rem;color:#9aa3bb">外勤據點・便民服務站（拍攝於傍晚）</div>` +
  `<div style="margin:10px auto;max-width:300px;padding:14px 10px;background:#f3f0e6;color:#7a1f2b;border:6px solid #5a3a22;border-radius:4px;box-shadow:0 0 0 3px #2a1a10">` +
  `<div style="font-size:.75rem;color:#5a3a22">營業時間 09:00～17:00</div>` +
  `<div style="font-size:2.4rem;letter-spacing:.25em;margin:6px 0 2px">${FIELD_WORD}</div>` +
  `<div style="font-size:.75rem;color:#5a3a22">如需服務，請明日再來</div></div>` +
  `<div style="font-size:.8rem;color:#9aa3bb">鐵門拉下，只有招牌還亮著。</div></div>`;
export const FIELD_TEXT = '招牌上最大的四個字，就是要帶回去的詞。';
