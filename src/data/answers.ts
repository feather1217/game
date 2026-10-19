// 謎題答案的 SHA-256 雜湊（不放明文，男友會看原始碼）。
// 換答案：npm run hash -- <答案ID> <新答案>，把輸出那行貼回來覆蓋。
// 比對前會去頭尾空白、轉小寫、移除所有空白，所以「去開 Wii」「去開wii」都算對。

export const ANSWER_HASHES = {
  checkin: '79a2218b874e995f0a43ae42d47b0445edd9cf06d0e54741b0d8edf94b38c8f4', // 序幕報到口令：去開Wii（index.html 註解的 Base64）
  wii: '83be0cc17a527647afef508d64e8e91eba9ad3e72e97f8f5b8e67c7905cecd1e',     // TODO【熟練度】目前是佔位 0801
  shelf: 'c16df8d70b284ea8f2ad5f6d8e1f2c04f30f25fcb5525884609397100c30400f',   // TODO【暱稱】目前是佔位字串「【暱稱】」，要和 story.ts 的 SHELF_NICKNAME 一起換
} as const;

export type AnswerId = keyof typeof ANSWER_HASHES;
