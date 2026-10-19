# 退伍輔導局 — 一周年解謎遊戲

像素風（HD-2D 走向）解謎遊戲：女友暗中贊助的「重返人類社會適應評估」，
男友得通過五科評估才能拿到《自由人證明》，真結局通往台中手錶 DIY。

本專案是 **Vite + TypeScript + Phaser 3** 的起始骨架，目前含：
序幕（入境大廳）→ 結算公文轉場 → 第一科（家：移動、對話、Wii 四位數密碼）。

## 開發

```bash
npm install      # 第一次
npm run dev      # 本機開發，開瀏覽器看 http://localhost:5173
npm run build    # 產生 dist/（會先用 tsc 檢查型別）
npm run preview  # 預覽 build 結果
```

鍵盤方向鍵／WASD 移動、空白鍵互動；手機有畫面上的方向鍵與 A 鈕。
原型答案：報到口令「本人自願接受評估」（F12 → Application → Local Storage 的寄存物，
貼到大廳解碼器解開）、Wii `0801`、書桌電腦 SQL「【暱稱】」、抽屜 `HOME`。答案只以雜湊存在 `src/data/answers.ts`，
換答案用 `npm run hash -- <id> <答案>`；換報到口令還要 `npm run vault -- <口令>` 更新寄存物密文。
網址加 `?reset` 清除存檔。

換美術、角色、配樂：檔名與放置位置見 `CLAUDE.md` 第 13 節「美術與音檔命名」。

## 在家和公司都能做（git 流程）

1. 在 GitHub 開一個**私有 repo**。
2. 兩邊各 clone 一份：
   ```bash
   git clone <repo 網址>
   cd retire-bureau && npm install
   ```
3. 每次開工前 `git pull`，收工 `git add -A && git commit -m "..."` 再 `git push`。
4. 建議接 **Cloudflare Pages 或 Vercel**：連上這個 repo，build 指令填 `npm run build`、
   輸出目錄 `dist`。每次 push 會自動部署一個網址，兩邊電腦和手機都能看最新版、
   也方便測第二科的室外手機段。
5. 圖、音樂等大檔用 Git LFS 或放雲端，避免 repo 太肥。

## 檔案結構

```
index.html            入口，含虛擬方向鍵/密碼鍵盤的 DOM
src/
  main.ts             啟動 Phaser（等字型載入）
  config.ts           解析度與 tile 常數
  style.css           頁面與控制項樣式
  ui/controls.ts      鍵盤/虛擬鍵輸入狀態、密碼鍵盤
  systems/
    dialogue.ts       對話框（打字機、選擇題）
    room.ts           房間鋪圖、玩家移動、互動判定
  data/story.ts       所有台詞集中在這裡，改劇情看這支
  scenes/
    Boot.ts           產生佔位像素貼圖（之後換成你的手繪圖）
    Entry.ts          序幕・入境大廳
    Transition.ts     結算公文轉場（可重複用）
    Home.ts           第一科・家
```

## 換成你的手繪美術

`Boot.ts` 目前用程式畫佔位色塊。之後把手繪圖放進 `public/` 或 `src/assets/`，
在 Boot 改成 `this.load.image('wii', 'assets/wii.png')` 之類即可，其餘程式不用動。

## 接下來要做

- 第二科：室外手機段（用你手繪的慢跑地圖 + 現場觀察，不靠 F12）。
- 把 ASCII、二進制、EXIF、SQL 等謎題接進對應科目。
- 選擇題與隱藏旗標（`dialogue.ts` 已有 `choose()`）。
- 存檔（localStorage）與答錯懲處小劇場。
- 結局：紅內褲（獎品）、犒賞、真結局（台中手錶 DIY）。
