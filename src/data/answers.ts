// 謎題答案的 SHA-256 雜湊（不放明文，男友會看原始碼）。
// 換答案：npm run hash -- <答案ID> <新答案>，把輸出那行貼回來覆蓋。
// 比對前會去頭尾空白、轉小寫、移除所有空白，所以「Abc 12」「abc12」都算對。

export const ANSWER_HASHES = {
  decoderlock: '4f6e56c6e5839941b746d373339b4b89aaae186709a9e82452c305f52f7e32b0', // 解碼器啟用碼：1129（綠紅藍黃財產標籤，見 story.ts 的 STICKER_NO）
  checkin: 'f7fb828cf685291cb69ef0897e4c8f726b35cbc0bf60e3e98b2f4d3f49ed3ea8', // 序幕報到口令（Local Storage 寄存物解碼後的明文）
  wii: '7a54217c3724bf436dd30280ee2ab6dea91642f85838acce70540e39febacd14',     // 第一科 Wii：畫面列出三場得分（900＋1100＋500），熟練度＝總分 2500（見 data/wiiClue.ts）
  shelf: '8060af89a3abe6f666475b920b3f4247d226a579589f51781f70706717c78fa9',   // 書桌電腦 SQL 稽核：整年沒有任何 commit 的成員（第 7 號管理委員會）的暱稱「管委會」，要和 story.ts 的 SHELF_NICKNAME 一致
  drawer: 'cd80cc0e6d3f4da95e6483885d58627990854853f050bb2db71a6ddad43893f5',  // 抽屜字母鎖：HOME（稽核報告頁尾的二進位，見 data/items.ts）
  safe: 'd424f48c3504c60c84a53ffad960481e904e8f5fbb450941e2ae41d533a03bb9',    // 第五科 B・保險櫃：1730＝辦公區湊得出來：桌上公文「17 時」（desk1）＋打卡須知「分鐘數一律 30」（desk3）；公告欄提示「保險櫃密碼＝下班時間，不含冒號」
  bossdoor: '5ebbd11139e978d32f58b52bd6fdf703ef4c00224451f125ac86f87d85e07d16',    // 第五科 B・主管室門鎖 0705（7/5）：前兩碼 07＝辦公區小記桌牌「第七櫃台」、後兩碼 05＝本局成立第 5 年（story.ts 的 NIGHT_DOCS.c2／c5）
  field: '33664885618c5f94ec836bc6cc783c15ecefd051060037a0088c4ca0016d2294',   // 第三科・現場答案「本日公休」（外勤招牌卡，見 data/fieldClue.ts；後陽台門鎖＋?field 備用頁共用），story.ts 的 FIELD_LEN＝4
  // 第二科・搜查：每個證物的題面都在遊戲內（data/huntClues.ts），答案可由遊戲內線索推得（hunt1＝第 1 個點，對應 data/hunt.ts）
  hunt1: '8d0f54bd7d83a48a59f52eeb151c2d8873e546709ea05d46e5567b68953643bf',   // 主臥床：道具欄查號碼牌（001）＋零錢枚數（3）→ 0013
  hunt2: '72f99a9fb5ff4ab559ea639427d59b1694f75f4062935219c5695feabc3fb437',   // 主臥電腦桌：二進位相加 1011010(90)＋110111(55) → 145
  hunt3: 'a24d3720e5934be98c7eea1764fe21e0f98a2f7a3a1b89c1c6e485153a73c905',   // 次臥衣櫃：衣服顏色依對照表翻成數字 → 7351
  hunt4: 'e199a1f59d3b2321b256f94f090162af60eef789c9c958da8fbe35c5a80d2371',   // 鞋櫃聚寶盆：硬幣面額加總 → 112
  hunt5: '943c146d750de62356261eed23479764ae4650b3fe8c6b6e165d636aec3c789e',   // 客廳沙發：ASCII 115 116 97 109 112 → stamp
  hunt6: 'eaf689d61e87f54f73ba82c342d3469698d3caed5edd2ad2b03a40569032f409',   // 冰箱：磁鐵字母重組（u r e a b u）→ bureau（第一科 SQL 資料裡的 bureau.gov）
  hunt7: '386d17755734d8e4e972c38af8f596aa9ec1cbbbcc354262217807eb3e1cbf1b',   // 廁所收納櫃：鏡像字 → 2851
} as const;

export type AnswerId = keyof typeof ANSWER_HASHES;

// 序幕寄存物：報到口令加密後的樣子，進大廳時寫進 Local Storage。
// 換口令：npm run vault -- <新口令> 貼這行，再 npm run hash -- checkin <新口令> 更新上面的雜湊。
export const CHECKIN_DEPOSIT = 'RB1.hOnegdvPy7edi9Tqg+/Qxr+gitzngd3F';
