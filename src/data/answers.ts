// 謎題答案的 SHA-256 雜湊（不放明文，男友會看原始碼）。
// 換答案：npm run hash -- <答案ID> <新答案>，把輸出那行貼回來覆蓋。
// 比對前會去頭尾空白、轉小寫、移除所有空白，所以「Abc 12」「abc12」都算對。

export const ANSWER_HASHES = {
  decoderlock: '4f6e56c6e5839941b746d373339b4b89aaae186709a9e82452c305f52f7e32b0', // 解碼器啟用碼：1129＝交往第一天（綠紅藍黃財產標籤，見 story.ts 的 STICKER_NO）
  checkin:'f7fb828cf685291cb69ef0897e4c8f726b35cbc0bf60e3e98b2f4d3f49ed3ea8', // 序幕報到口令（Local Storage 寄存物解碼後的明文）
  wii: '7a54217c3724bf436dd30280ee2ab6dea91642f85838acce70540e39febacd14',     // 第一科 Wii 遊戲畫面圖裡藏的四位數熟練度：2500（圖在遊戲內顯示，見 data/art.ts 的 CLUES.wii）
  shelf: 'c16df8d70b284ea8f2ad5f6d8e1f2c04f30f25fcb5525884609397100c30400f',   // 書桌電腦 SQL 稽核。TODO【暱稱】目前是佔位字串「【暱稱】」，要和 story.ts 的 SHELF_NICKNAME 一起換
  drawer: 'cd80cc0e6d3f4da95e6483885d58627990854853f050bb2db71a6ddad43893f5',  // 抽屜字母鎖：HOME（稽核報告頁尾的二進位，見 data/items.ts）
  safe: 'd424f48c3504c60c84a53ffad960481e904e8f5fbb450941e2ae41d533a03bb9',    // 第五科 B・保險櫃：1730＝辦公區湊得出來：桌上公文「17 時」（desk1）＋打卡須知「分鐘數一律 30」（desk3）；公告欄提示「保險櫃密碼＝下班時間，不含冒號」
  bossdoor: '5ebbd11139e978d32f58b52bd6fdf703ef4c00224451f125ac86f87d85e07d16',    // 第五科 B・主管室門鎖 0705（7/5）：前兩碼 07＝辦公區小記桌牌「第七櫃台」、後兩碼 05＝本局成立第 5 年（story.ts 的 NIGHT_DOCS.c2／c5）
  field: '1e59873b0afd9745af5e7d1b696b38e68e44c5228d76a28de69cd0d0d4396ee8',   // 第三科・現場答案（外勤驗證頁＋後陽台門鎖共用），4 個字，story.ts 的 FIELD_LEN＝4
  // 第二科・實境搜查：現實中每個藏寶點的紙條答案（hunt1＝第 1 個點，對應 data/hunt.ts）。冰箱（第 6 個）只放拼圖，沒有答案
  hunt1: '144514d52996c5f69aa325e4930d5eb863364069c85edd0eb7c83bea625aa6f9',   // 主臥床頭櫃：麵包超人回憶題 1122
  hunt2: '870adaf05bda49cb435ca49cd9821a5ecf857e95bc92bee4da7c69c875e6eb4c',   // 主臥書桌右邊：兩個二進位相加 10011000000(1216)＋10011001101(1229) → 2445（做了兩次蛋糕：12/16、12/29）
  hunt3: 'eefa592ad365682e99908c6e05daa7f632f37e3fcf26758e85fe6fb813fcba46',   // 次臥衣櫃：衣服顏色密碼 → 0606
  hunt4: '121a3f7125a25b60ebf95f35bfce78009d9bf2b90ad1fb01eb4e298a2b544a35',   // 客廳沙發縫隙：ASCII 藏的英文詞（8 個字母）
  hunt5: '4318cb0365c5c4c8da25207a3f7f797d7bdb362acf5a4bb0ead763db61b4edc3',   // 鞋櫃聚寶盆：從聚寶盆得知 0610（他生日）。實體怎麼讓他得出 0610 由擁有者決定；他輸入四碼 0610
  hunt7: 'aa9407cfb07f80d2ac8c5f81607fd1bcd7318494f4b510d97a5da8938ef5f217',   // 廁所收納櫃：鏡像字 → 0201
  hunt8: '152bee53ab93b516dcb1fc83f10c7ca22e461ff17518fb377af0877d7fe1ac22',   // TODO 次臥白色鐵櫃：拼圖背面 4 個字母（目前佔位 h8）
} as const;

export type AnswerId = keyof typeof ANSWER_HASHES;

// 序幕寄存物：報到口令加密後的樣子，進大廳時寫進 Local Storage。
// 換口令：npm run vault -- <新口令> 貼這行，再 npm run hash -- checkin <新口令> 更新上面的雜湊。
export const CHECKIN_DEPOSIT = 'RB1.hOnegdvPy7edi9Tqg+/Qxr+gitzngd3F';
