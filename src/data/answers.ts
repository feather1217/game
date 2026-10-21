// 謎題答案的 SHA-256 雜湊（不放明文，男友會看原始碼）。
// 換答案：npm run hash -- <答案ID> <新答案>，把輸出那行貼回來覆蓋。
// 比對前會去頭尾空白、轉小寫、移除所有空白，所以「Abc 12」「abc12」都算對。

export const ANSWER_HASHES = {
  decoderlock: 'c0df01c542394434801c18129a790b49df43307ba248c346557496e0f947b348', // 解碼器啟用碼：1128（綠紅藍黃財產標籤，見 story.ts 的 STICKER_NO）
  checkin:'f7fb828cf685291cb69ef0897e4c8f726b35cbc0bf60e3e98b2f4d3f49ed3ea8', // 序幕報到口令（Local Storage 寄存物解碼後的明文）
  wii: '83be0cc17a527647afef508d64e8e91eba9ad3e72e97f8f5b8e67c7905cecd1e',     // TODO【熟練度】目前是佔位 0801
  shelf: 'c16df8d70b284ea8f2ad5f6d8e1f2c04f30f25fcb5525884609397100c30400f',   // 書桌電腦 SQL 稽核。TODO【暱稱】目前是佔位字串「【暱稱】」，要和 story.ts 的 SHELF_NICKNAME 一起換
  drawer: 'cd80cc0e6d3f4da95e6483885d58627990854853f050bb2db71a6ddad43893f5',  // 抽屜字母鎖：HOME（稽核報告頁尾的二進位，見 data/items.ts）
} as const;

export type AnswerId = keyof typeof ANSWER_HASHES;

// 序幕寄存物：報到口令加密後的樣子，進大廳時寫進 Local Storage。
// 換口令：npm run vault -- <新口令> 貼這行，再 npm run hash -- checkin <新口令> 更新上面的雜湊。
export const CHECKIN_DEPOSIT = 'RB1.hOnegdvPy7edi9Tqg+/Qxr+gitzngd3F';
