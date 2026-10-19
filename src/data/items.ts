// 道具。拿到後會出現在畫面右上角的道具欄，點一下可以再看一次說明。
// 圖示 key 是 'item-<id>'，要換成手繪圖就到 data/art.ts 填。

export type ItemId = 'remote' | 'disk' | 'report' | 'tape';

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
};
