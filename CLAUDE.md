# CLAUDE.md — 退伍輔導局 開發說明

這是一份給 Claude Code 的專案說明。請先讀完再動工。這是一款送給男友的
**一周年紀念 × 退伍驚喜** 解謎遊戲，由女友（本專案擁有者）主導設計，
程式與美術會長期迭代。目標是做到可以在正式日子讓他遊玩。

---

## 1. 這是什麼

- **型態**：像素風（HD-2D 走向）俯視角解謎遊戲，電腦瀏覽器為主、手機為輔。
- **包裝**：一間荒謬的政府機關「退伍輔導局」。男友剛退伍，被要求通過
  「重返人類社會適應評估」共五科，才能拿到《自由人證明》。
- **真相（開場就擺明、不藏）**：整個評估是「他女友」全額贊助、監修的惡搞。
  系統客服 NPC「小記」語氣是冷面公務員。**走搞笑路線，不煽情、不是懸疑翻轉。**
- **終點**：五科通過後的真結局，通往現實——一起去台中做手錶 DIY（遊戲裡不可
  直接講「手錶」，見第 11 節 spoiler 規則）。

線索在**遊戲與現實之間來回**：遊戲叫他去開家裡的 Wii、翻書、走到慢跑地點等，
拿到現實資訊再回遊戲輸入。

---

## 2. 目前現狀（已完成的骨架）

技術棧：**Phaser 3 + TypeScript + Vite**。已可 `npm run dev` / `npm run build`。

已實作（第 12 節 1–3 已完成）：序幕（可走動的入境大廳：抽號機、小記、解碼器、Local Storage 寄存口令）→ 結算公文轉場 →
第一科（家：Wii 四位數密碼、書架 SQL 終端機、收假記憶 + 選擇 1）→ 施工中畫面 `Wip`。
含手機虛擬方向鍵、密碼鍵盤、文字輸入框、旗標與存檔（網址加 `?reset` 清檔）。
美術目前是 `Boot.ts` 用程式畫的**佔位色塊**，之後換成擁有者的手繪圖。

答案驗證：`data/answers.ts` 只存 SHA-256（`npm run hash -- <id> <答案>` 產生），
`systems/verify.ts` 的 `check()` 回傳 Promise，之後換成 fetch 後端即可。

```
index.html            入口，含虛擬方向鍵 / 密碼鍵盤的 DOM
src/
  main.ts             啟動 Phaser（等字型載入後）
  config.ts           解析度 W=480 H=270、TS=16
  style.css           頁面與控制項樣式（單一深色視覺世界）
  ui/controls.ts      input 狀態、密碼鍵盤 askCode()、文字輸入 askText()、isolateKeys()
  ui/sqlConsole.ts    sql.js 終端機（書架謎題，lazy load）
  systems/
    dialogue.ts       對話框：打字機、run(lines)、choose(prompt,options)、tap()
    room.ts           makeRoom / addPlayer / movePlayer / actionPressed / nearest
    flags.ts          旗標、已完成節點、存檔點（localStorage）
    verify.ts         答案雜湊比對 check(id, input)
    display.ts        高解析度顯示：畫布 = 480×270 × ZOOM，setupCamera() 縮放回世界座標
    audio.ts          Web Audio 合成配樂＋音效：playMusic(id)、sfx(name)、靜音開關
    vault.ts          序幕寄存物：寫入 Local Storage、解碼器的解碼邏輯（對應 scripts/vault.mjs）
  data/story.ts       所有台詞集中這裡，改劇情看這支
  data/answers.ts     答案雜湊
  data/music.ts       配樂譜面（十六分音符字串），或改填 file 播 public/audio/ 音檔
  data/sprites.ts     角色 sprite sheet 規格（4 方向 × 4 格，預設 16×24）
  scenes/
    Boot.ts           產生佔位貼圖，依存檔點決定起始場景
    Entry.ts          序幕・入境大廳（報到口令、console 彩蛋）
    Transition.ts     結算公文轉場（可重複用，吃 TransitionData）
    Home.ts           第一科・家、第二科・實境搜查（藏寶點在 data/hunt.ts）
    Wip.ts            暫時終點（第三科施工中，可清檔重來；開發模式有跳到第五科的選項）
    LobbyBase.ts      第五科三個大廳場景共用骨架
    Fork.ts           第五科分岔（巷口大叔）；HallA.ts 公文地獄、HallB.ts 夜間潛入、Finale.ts 真結局
scripts/hash.mjs      產生答案雜湊
scripts/book.mjs      役期紀錄冊頁面加密：docs/book.json → src/data/bookPages.ts（npm run book）
                      小書：systems/book.ts（解鎖、bump/award）、ui/book.ts（介面）、data/awards.ts（獎懲紀錄）
```

---

## 3. 技術與慣例

- 內部解析度固定 `W=480, H=270`（`config.ts`），Phaser `Scale.FIT` 等比放大，`pixelArt: true`。
- 物理用 arcade。字型 DotGothic16（標題/公文）+ Noto Sans TC（內文），由 Google Fonts 載入，
  `main.ts` 會等字型就緒才啟動遊戲。
- **台詞一律寫在 `src/data/story.ts`**，不要散在場景程式裡。
- 新場景放 `src/scenes/`，在 `main.ts` 的 `scene` 陣列註冊。
- 保持 TypeScript 可通過 `npm run build`（內含 `tsc --noEmit`）。
- 美術替換：在 `data/art.ts` 的 `ART` 填「key → 圖檔路徑」（圖放 `public/assets/`），Boot 會載入並跳過該佔位圖。
  底圖 key 為 `bg-<場景>`（兩倍精細度）。大廳用 `makeRoom()`；家用 `data/rooms.ts` 的房間設定＋`art/home.ts`。
  新增物件時，佔位圖用 `mk()` 畫並在 art.ts 註解列出 key。
- 道具：`data/items.ts` 定義，場景用 `Inventory`（`gain` / `use` / `inspect`），右上角道具欄可點開查看。
- 跳圖／看道具用 `ui/viewer.ts` 的 `showViewer()`。
- 角色：照 `data/sprites.ts` 排版畫 sprite sheet，填 `url` 即可；沒填就用同排版的佔位小人。
  走路動畫由 `room.ts` 的 `movePlayer()` 自動切換。
- **每個場景 `create()` 開頭都要呼叫 `setupCamera(this)`**（否則畫面只會出現在左上角 1/ZOOM），
  並用 `playMusic('<theme>')` 指定配樂。座標一律用 480×270 世界座標。
- 音效用 `sfx('correct' | 'wrong' | 'stamp' | …)`；答對／答錯／蓋章都要有聲音回饋。

---

## 4. 世界觀與語氣（寫對話時遵守）

- 小記＝冷面、公事公辦的公務員 AI，偶爾毒舌、吐槽，但不刻薄。用詞像在跑公文流程
  （「受理」「懲處編號」「依規定」「本局不予置評」）。
- 開場即點明是女友贊助，之後持續用這個梗自嘲。
- 幽默來自「一本正經地做荒謬的事」。避免煽情、避免「其實我就是陪你的那個人」這類老套翻轉。
- 全部繁體中文。【】內是待擁有者替換的真實私人內容，不要自己編造。
- 主角名字由玩家在序幕自己填（存旗標 `name`）。台詞裡用 `{name}` 或 `PLAYER`，`Dialogue` 顯示時代換；
  不要寫死名字。小記稱他「{name} 先生」或「先生」。

---

## 5. 遊戲結構總覽（五科）

| 科 | 標題 | 地點 | 平台 | 節點 |
| --- | --- | --- | --- | --- |
| 序幕 | 入境大廳 | 退伍輔導局 | 桌機 | 報到（F12 線索）|
| 第一科 | 居家自理能力 | 家 | 桌機 | Wii 密碼、書架 SQL、收假記憶＋選擇 1 |
| 第二科 | 失蹤的路線 | 中壢街道 | **手機** | 現場觀察、通話暗號、公司信封＋選擇 2 |
| 第三科 | 被刪除的那一年 | 花蓮 | 桌機 | 照片 EXIF、影片字幕、車票＋選擇 3 |
| 第四科 | 系統深處 | 機房 | 桌機 | 日誌分析、旋轉物件、口頭禪總整理 |
| 第五科 | 最後的選擇 | 出口大門 | 桌機 | 分岔 → 兩結局 → 真結局 |

每科之間都用 `Transition` 結算公文轉場銜接（見第 8 節）。

---

## 6. 各節點謎題規格（答案皆為佔位，待替換）

- **序幕・報到**（僅桌機）：入境大廳可自由走動，正中間是小記（櫃台），左上抽號機、右上公用解碼器。
  抽號碼牌 → 交給小記填名字 → **鬧事大叔插隊**，寶可夢風回合制對戰（`scenes/Battle.ts`，台詞與數值在
  story.ts 的 `BATTLE`；耐心歸零跳懲罰轉盤；大叔殘血時出現必殺「打給贊助者」）→ 打贏後小記才繼續
  （說明口令寄存、核章）→ 解碼器核章後還要輸入**啟用碼**：
  螢幕顯示綠紅藍黃四色塊，大廳四個物件貼同色財產標籤（公告欄綠、販賣機紅、大頭貼機藍、垃圾桶黃），
  照顏色順序輸入標籤號碼（目前 `1129`＝交往第一天，數字在 story.ts 的 `STICKER_NO`）→
  F12 → Application → Local Storage 找「退伍輔導局・寄存物」，貼進解碼器得到明文 →
  回小記出示口令。口令是「毛毛天下第一好，我愛毛毛」，密文由 `npm run vault` 產生（`systems/vault.ts`）。
  序幕刻意不指向 Wii，Wii 留在第一科。
- **家＝主場景**（照擁有者的手繪格局圖；一個房間一個畫面，走到門口淡出、從下一個房間對應的門走出來）：
  房間在 `data/rooms.ts`（客廳＋廚房、走廊、主臥、次臥、廁所；牆、門、窗戶、地毯、家具與互動），
  底圖與牆壁碰撞照設定自動產生（`art/home.ts`），所在房間存在旗標 `homeRoom`。
  未解鎖的門不貼東西、直接擋住，互動時跳「不得進入」（`exits[].seal`＝需要的完成節點）：大門 ch1、後陽台 ch2（廚房走道上方）；前陽台落地窗永遠不開放。之後各科的外出從家裡出發。
- **第一科**（已實作，一環扣一環，道具串接，跨房間，不給導覽與提示）
  - 客廳沙發 → 遙控器（沒遙控器 Wii 不能用）。
  - 客廳電視旁的 Wii：跳出她畫的遊戲畫面（`data/art.ts` 的 `CLUES.wii`），找四位數熟練度，`2500` → 退出磁片。
  - 主臥雙人電腦桌（要磁片）：SQL 終端機，不給 schema，多表 JOIN（commits 只記 author_email，要靠 emails 合併同一人的多個信箱、再到 profiles 查暱稱）找整年沒 commit 的人 → 「毛毛」→ 印出稽核報告。
  - 次臥儲物櫃：字母鎖，答案是稽核報告頁尾的二進位（佔位 `HOME`）→ 錄影帶。
  - 錄影帶 → 收假記憶 + 選擇 1（見第 9 節）。其他家具是探索用擺設（台詞在 story.ts 的 `HOME_LOOKS`）。
- **答錯一律跳懲罰轉盤**（`ui/punishWheel.ts` 的 `punish()`），項目在 `data/punishments.ts`。
  新謎題答錯時：`sfx('wrong')` → 一句短台詞 → `await punish()`。不要另外寫漸進提示。
- **第二科（手機）**：
  - 現場觀察：到【慢跑地點】看現場資訊（招牌某字等），答【現場答案】。不靠 F12。
  - 通話暗號：打給她，暗號如 `GET /me`。
  - 公司信封：NPC 給六位數鑰匙。
- **第三科**：
  - 照片 EXIF：下載合照原圖，`exiftool` 看 ImageDescription。
  - 影片字幕：關閉的字幕軌（VLC / ffprobe）。
  - 車票：車次＋座位依 1=A 轉字母。
- **第四科**：
  - 日誌：`server.log` 找凌晨反覆登入的 IP，User-Agent 藏碎片；識別碼末段＝【紀念日】。
  - 旋轉物件：像素隨身碟，轉到特定角度看底面刻字。
  - 總整理：把前面碎片湊成【口頭禪】。
- **謎題類型庫**：F12、ASCII（97=a）、二進制（01000001=A）、SQL、EXIF、字幕、旋轉物件、現場觀察。
  每科混搭、避免重複同一種。答案全走後端驗證，不要寫死在前端（男友是工程師會看原始碼）。

---

## 7. 現實連結道具（擁有者會手繪/手作，程式要能對接）

- Wii 遊戲畫面圖（藏四位數熟練度）→ 第一科密碼。
- 慢跑路線位置圖 → 第二科，到現場找答案。
- 藏在家裡角落的拼圖 → 拼出一段密碼/座標。
- 手繪某本書的封面，翻開內頁有線索。

---

## 8. 轉場系統（已實作，沿用）

`Transition` 場景吃 `TransitionData { to, step, total, title, line, nextLabel }`：
淡出 → 顯示像素公文「評估進度 x/5」→ 蓋章動畫 → 顯示下一站 → 淡入下一幕，
伴隨色溫切換。每科結束都用它，維持節奏，不要硬切場景。

每科有自己的色溫：序幕冷白藍、家暖黃昏、街道清晨藍、花蓮海邊青金、機房冷藍、結局由冷轉暖。

---

## 9. 選擇、旗標、結局、懲處

- **三個選擇點**（科一、科二、科三）只累積隱藏旗標，影響小記語氣、NPC 台詞與
  最後那封信的段落，**不改難度、不改結局**。`dialogue.ts` 已有 `choose()`。
- **只有第五科的「最後的選擇」決定結局**。
- **懲處機制**：答錯或選到死亡選項 → 蓋「不合格」紅章 → 搞笑懲罰（軍歌、伏地挺身、
  看他當兵最醜的證件照等）。**紅內褲是獎品，不是懲處。**
- **結局**：
  - 結局 1：紅內褲（獎品，附手寫小卡）。
  - 結局 2：獎品待定（擁有者還在想，先留佔位）。
  - 真結局：集齊兩結局後解鎖，導向台中（手錶 DIY，見 spoiler 規則）。
- 進度、旗標先用 `localStorage`，之後可換 Cloudflare Workers + KV。

---

## 10. 待替換的佔位值【】

集中在 `src/data/story.ts` 及各謎題：`WII_ANSWER`、【口頭禪】、【紀念日】、
【慢跑地點】、【現場答案】、【暗號】、【公司NPC】、四段記憶內容、結局 2 獎品。
**不要自行編造私人內容**，用明顯的佔位字串並在程式註解標 TODO。

---

## 11. 限制與注意

- **Spoiler 規則**：遊戲內任何文字、NPC 名、檔名都**不可出現**手錶、手腕、齒輪、
  錶帶、紀念日「禮物」等字眼，免得提前被猜到終極獎品。真結局只給「台中＋日期」。
- **雙平台**：桌機跑室內各科（可用 F12）；第二科室外段要在手機瀏覽器可玩，
  不依賴 F12，改用手繪地圖 + 現場觀察 + 可選拍照上傳。做一套裝置偵測切版。
- **答案在後端**：謎題答案不要能從前端原始碼直接看到。
- 維持可 `npm run build`，手機與桌機都要能跑，畫面不可橫向捲動。

---

## 12. 建議的實作順序（可當任務清單）

1. 序幕大廳：號碼牌 → 核章 → 解碼器 → Local Storage 寄存物 → 報到口令（＋console 彩蛋）。
2. 第一科補上書架 SQL 謎題（可內嵌一個真的能下 query 的小介面）。
3. 選擇 1 用 `dialogue.choose()` 接上旗標系統（新增 `systems/flags.ts` + localStorage 存檔）。
4. 第二科：手機版路由/切版 + 現場觀察、通話、公司信封三節點。
5. 第三科、第四科的謎題（EXIF/字幕/車票、日誌/旋轉物件/總整理）。
6. 第五科分岔、兩結局、真結局、答錯懲處小劇場。
7. 美術替換：把 `Boot.ts` 佔位圖換成手繪 sprite/場景；加 HD-2D 光影（泛光、景深、色溫層）。
8. 音樂音效（Howler.js 或 Phaser 內建）。
9. 部署：Cloudflare Pages / Vercel，build `npm run build`、輸出 `dist`。

先做 1–3，讓第一科完整可玩並建立旗標/存檔基礎，再往後。每步保持 build 綠燈。

---

## 13. 美術與音檔命名（擁有者替換素材看這節）

所有素材放在 `public/` 底下，程式裡寫的路徑**不含** `public/`。
檔名一律小寫英文、用 `-` 連接、副檔名 `.png`（照片可用 `.jpg`）。
放好檔案後，還要到對應的設定檔填路徑（下表「在哪裡開啟」），沒填的會繼續用佔位圖。

### 13.1 角色 `public/assets/sprites/`

每個方向三張：`-1` 站立、`-2` 左腳踏出、`-3` 右腳踏出。播放順序：左腳 → 站立 → 右腳 → 站立。

| 角色 | 檔名 | 說明 |
| --- | --- | --- |
| 主角・正面 | `player-down-1.png` `player-down-2.png` `player-down-3.png` | 面向畫面 |
| 主角・背面 | `player-up-1.png` `player-up-2.png` `player-up-3.png` | 背對畫面 |
| 主角・面向左 | `player-left-1.png` `player-left-2.png` `player-left-3.png` | |
| 主角・面向右 | `player-right-1.png` `player-right-2.png` `player-right-3.png` | 可省略，自動翻轉「面向左」 |
| 小記・正面 | `clerk-down-1.png` | 她只站在櫃台後，一張就夠 |

- 畫布大小自訂（建議 2:3，例 300×450），**所有角色圖同一尺寸**、背景透明、腳踩畫布最底、頭頂留空、左右置中。
- 線條要粗（300×450 畫布外框線 6～8px 以上）、形狀簡單，縮小後細節會消失。
- 在哪裡開啟：`src/data/sprites.ts`
  - 主角 `PLAYER_SHEET.dirUrls`：畫好一個方向就加一行，例 `down: walk('down')`（自動對應 `-1/-2/-3` 三張）。
  - 遊戲裡的身高 `height: 32`（遊戲像素，一格地磚＝16）。32 和兩倍精細度的場景像素粗細一致。
  - 小記 `CLERK_SHEET`：加 `dirUrls: { down: 'assets/sprites/clerk-down-1.png' }` 與 `height: 32`。
    沒給圖時用 `src/art/lobby.ts` 的 `drawClerk` 畫的佔位小記（包頭、眼鏡、背心）。
- 只畫一張的方向也可以（例 `up: 'assets/sprites/player-up.png'`），走路時改成上下彈跳；還沒畫的方向會先借用已有的圖。

### 13.2 底圖 `public/assets/bg/`

| 場景 | 檔名 | 設定 key |
| --- | --- | --- |
| 序幕・入境大廳 | `entry.png` | `bg-entry` |
| 家・各房間 | `room-living.png` 客廳（618×540）、`room-hall.png` 走廊（334×212）、`room-master.png` 主臥（544×464）、`room-second.png` 次臥（308×392）、`room-bath.png` 廁所（258×392）——都是房間尺寸的兩倍（照手繪圖、1 公尺＝40 遊戲像素換算），格局要和 data/rooms.ts 一致 | `bg-room-living` 等 |

- 尺寸 **960×540**（兩倍精細度，和主角同樣的像素粗細；程式會縮成 480×270 顯示）。
  大廳是 3/4 俯視：上方 128px 是後牆正面（角色走不上去），左右各 16px、下方 16px 是牆頂。
  只畫地板、牆、窗戶、地毯這類不擋路的東西，家具另外畫（13.3）。
- 目前大廳底圖是程式畫的（`src/art/lobby.ts`），可以當構圖參考；放了手繪圖就會取代它。
- 在哪裡開啟：`src/data/art.ts` 的 `ART`，例 `'bg-entry': 'assets/bg/entry.png'`。

### 13.3 家具與物件 `public/assets/obj/`

檔名＝設定 key，例 `sofa.png` → `sofa: 'assets/obj/sofa.png'`。
**一律畫兩倍精細度**（顯示時縮成一半）。括號內是建議畫布尺寸，和目前程式美術一樣大。

| 場景 | 檔名 |
| --- | --- |
| 大廳 | `counter.png` 一排櫃台（320×100，上半是玻璃隔板、中間開口給小記）、`ticketmachine.png` 抽號機（36×64）、`decoder.png` 解碼器（60×56）、`bench.png` 等候椅（96×28）、`door.png` 出口門（112×24）、`vending.png` 販賣機（48×76）、`board.png` 公告欄（72×44）、`suggestbox.png` 意見箱（32×52）、`plant.png` 盆栽（32×52）、`photobooth.png` 大頭貼機（60×84）、`trash.png` 垃圾桶（22×28）|
| 客廳＋廚房 | `kitchenCounter.png` 白色流理臺・瓦斯爐＋水槽（76×298）、`fridge.png` 灰色冰箱（76×68）、`guitarDark.png` 深咖啡吉他（28×56）、`guitarLight.png` 淺木色吉他（28×56）、`sofaSide.png` 灰色沙發・靠隔牆面向右（54×154）、`lowcab.png` 沙發旁灰櫃（54×42）、`table.png` 深灰桌子（70×154）、`tvSide.png` 電視＋電視櫃（黑鐵框灰褐木紋，含 Wii、手把；70×154）、`appliances.png` 淺木矮櫃＋白色氣炸鍋／電鍋／飲水機（164×64）、`hometrash.png` 灰色垃圾桶（28×42）、`shoecab.png` 淺木色鞋櫃（28×88）、`frontdoor.png` 大門（68×24）、`dryrod.png` 白色晾衣桿（28×56）|
| 主臥 | `bedDouble.png` 雙人床・灰色軟墊床頭＋深色置物平台＋淺藍白被子＋白熊（136×236）、`deskDual.png` 白色長方形雙人電腦桌・四支桌腳、左白螢幕＋筆電、右雙黑螢幕（160×52）、`chair.png` 白框灰網布人體工學椅（40×40）、`wardrobe.png` 灰褐木紋推拉門衣櫃・正面朝左、上段開放掛衣（64×180）、`mirror.png` 淺木框全身鏡（28×52）、`fan.png` 白色立扇（40×56）。白牆、左牆窗戶＋淺藍窗簾畫在底圖裡|
| 次臥 | `storage.png` 白鐵架＋白色收納箱・有字母鎖（54×154）、`bedBig.png` 大床・深灰床頭在右＋灰格紋＋床尾小桌（180×150）、`dehumid.png` 白色除濕機（40×36）、`rack.png` 蓋著布的曬衣架（90×28）、`wardrobeS.png` 米白開放式衣櫃・紅邊（52×84）。臉形地墊、冷氣、斑馬簾窗戶畫在底圖裡|
| 廁所 | `cart.png` 白色三層推車（96×36）、`basin.png` 立柱洗手台・靠右牆面向左、俯視（44×44）、`toilet.png` 馬桶・靠右牆面向左、蓋子掀起（48×36）、`basket.png` 黑色洗衣籃・綠邊（28×30）、`bathtrash.png` 灰色腳踩垃圾桶（20×26）、`showerrack.png` 淋浴間白色置物架（14×36）；除濕機共用 `dehumid.png`。淺灰大磁磚牆、灰地磚、玻璃淋浴隔間、灰色腳踏墊畫在底圖裡|
| 共用 | `homeplant.png` 盆栽（32×52）|

- 在哪裡開啟：`src/data/art.ts` 的 `ART`。
- 碰撞框只佔物件下半部（3/4 俯視，頭可以蓋到後面），位置在 `scenes/Entry.ts` 的 `put()`。
- 尺寸和建議不同也可以，但擺放位置可能要請 Claude 微調。

### 13.4 道具圖示 `public/assets/items/`

| 道具 | 檔名 | 設定 key |
| --- | --- | --- |
| Wii 遙控器 | `remote.png` | `item-remote` |
| 磁片 | `disk.png` | `item-disk` |
| 稽核報告 | `report.png` | `item-report` |
| 錄影帶 | `tape.png` | `item-tape` |

- 尺寸 12×12。在哪裡開啟：`src/data/art.ts` 的 `ART`，例 `'item-disk': 'assets/items/disk.png'`。

### 13.5 謎題大圖 `public/assets/clues/`（跳出視窗顯示，尺寸不限）

| 用途 | 檔名 | 設定 |
| --- | --- | --- |
| Wii 遊戲畫面（藏四位數熟練度） | `wii.jpg` | `CLUES.wii` |
| 大廳大頭貼機吐出的照片（他當兵最醜的證件照） | `idphoto.jpg` | `CLUES.idphoto` |

- 在哪裡開啟：`src/data/art.ts` 的 `CLUES`，例 `wii: 'assets/clues/wii.png'`。
- ⚠ `public/` 裡的檔案他用網址就打得開，謎題圖本身就是線索沒關係，但**不要放答案明文**。

### 13.6 配樂 `public/audio/`

| 用途 | 檔名 | 設定 |
| --- | --- | --- |
| 序幕・大廳／施工中 | `bureau.mp3` | `THEMES.bureau.file` |
| 第一科・家 | `home.mp3` | `THEMES.home.file` |
| 結算公文轉場 | `document.mp3` | `THEMES.document.file` |

- 會自動循環播放。在哪裡開啟：`src/data/music.ts`，在該曲加 `file: 'audio/home.mp3'`；沒填就用程式合成的 8-bit 配樂。
- ⚠ Spoiler 規則同樣適用：不要用滴答、鐘聲這類音效。
