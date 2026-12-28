// 道具。拿到後會出現在畫面右上角的道具欄，點一下可以再看一次說明。
// 圖示 key 是 'item-<id>'，要換成手繪圖就到 data/art.ts 填。

export type ItemId = 'remote' | 'disk' | 'report' | 'tape' | 'ticket' | 'coins' | 'coffee' | 'idcard' | 'cert' | 'bosscoat' | 'archivekey';

export interface ItemDef {
  name: string;
  desc: string;
  mono?: boolean; // 說明用等寬字（報表、程式碼之類）
}

// TODO 稽核報告頁尾的二進位要和抽屜答案一致：答案改了就跑 npm run binary -- <新答案> 換掉這串，
//      並用 npm run hash -- drawer <新答案> 更新 answers.ts
const REPORT_FOOTER = '01001000 01001111 01001101 01000101';

export const ITEMS: Record<ItemId, ItemDef> = {
  remote: {
    name: 'Wii 遙控器',
    desc: '從沙發縫撿到的。上面有一點餅乾屑，按鍵被按到有點亮。',
  },
  disk: {
    name: '磁片',
    desc: '從 Wii 光碟槽退出來的。標籤手寫：「home.git 成員稽核」。\n這年頭還有人用磁片。',
  },
  report: {
    name: '稽核報告',
    mono: true,
    desc:
      'home.git 成員稽核報告\n' +
      '────────────────\n' +
      '稽核期間：服役期間\n' +
      '未提交成員：1 名（已確認）\n' +
      '處理建議：本局不予置評\n' +
      '\n' +
      '頁尾校驗碼\n' +
      REPORT_FOOTER,
  },
  tape: {
    name: '錄影帶',
    desc: '標籤：【錄影帶標籤】', // TODO 收假記憶錄影帶的標籤字
  },
  // ── 第五科・公文地獄會用到的（序幕的號碼牌、第一科的零錢要一路帶著）──
  ticket: {
    name: 'A001 號碼牌',
    desc: '序幕抽到的號碼牌，核過章。從來沒有被叫過號。',
  },
  coins: {
    name: '沙發零錢',
    desc: '第一科從沙發縫掏出來的三枚零錢。\n嚴格來說是贊助者家裡的錢。',
  },
  coffee: {
    name: '罐裝咖啡',
    desc: '販賣機掉出來的。還是冰的。標籤：無糖。',
  },
  idcard: {
    name: '本局檔案照',
    desc: '大頭貼機印出來的。背面蓋著：「本人」。\n照片很標準，是本人沒錯。',
  },
  cert: {
    name: '無欠款證明',
    desc: '財務窗口核發。內容：本局不欠你，你也不欠本局。\n（贊助者另計。）',
  },
  // ── 第五科・夜間潛入 ──
  bosscoat: {
    name: '主管外套',
    desc: '等候椅背上的深灰色西裝外套。領口繡著「主管」。\n口袋裡有一顆薄荷糖，已經化了。',
  },
  archivekey: {
    name: '檔案室鑰匙',
    desc: '監視室椅墊下摸出來的。吊牌寫著：「檔案室（別弄丟，上次弄丟的人還在找）」。',
  },
};
