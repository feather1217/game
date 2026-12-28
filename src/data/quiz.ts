// 第四科・結訓筆試的題目（scenes/Quiz.ts 讀這裡）。10 題選擇題，答對 7 題及格；每題限時 QUIZ_TIME_MS（5 秒），超時算答錯。
// 前半是遊戲內看過的資訊（號碼牌、零錢、Wii、櫃台、標籤），後半是腦筋急轉彎／資料結構（小記出題，趣味、低難度）。
//   q＝題目、options＝選項（2～4 個，5 秒內要讀完，盡量短）、answer＝正解的索引（從 0 開始）、
//   img＝附圖路徑（放 public/assets/quiz/；Boot 會預先載入，作答時顯示在小記視訊旁邊，不蓋住選項）、
//   reply＝選完後小記的一句反應（可省略；key 是選項索引）。

export interface QuizItem {
  q: string;
  options: string[];
  answer: number;
  img?: string;
  imgTitle?: string;
  reply?: Record<number, string>;
}

export const PASS_SCORE = 7;

export const QUIZ: QuizItem[] = [
  { q: '序幕抽到的號碼牌是幾號？', options: ['A001', 'A100', 'B001'], answer: 0 },
  { q: '什麼東西越洗越髒？', options: ['水', '衣服', '本局的公文'], answer: 0, reply: { 2: '……本局的公文確實不乾淨。但不是這題的答案。' } },
  { q: '第一科從沙發縫裡摸到幾枚零錢？', options: ['兩枚', '三枚', '五枚'], answer: 1 },
  { q: '第一科 Wii 的熟練度（三場總分）是多少？', options: ['2513', '2500', '1100'], answer: 1 },
  { q: '本局叫號機「先來先服務」，是哪種資料結構？', options: ['堆疊 Stack', '佇列 Queue', '二元樹'], answer: 1 },
  { q: '大廳裡小記坐在第幾櫃台？', options: ['第六櫃台', '第七櫃台', '第八櫃台'], answer: 1 },
  { q: '百人名單已排序，找人最快的是？', options: ['從頭翻到尾', '廣播找人', '二分搜尋'], answer: 2 },
  { q: '大廳販賣機貼的是哪個顏色的財產標籤？', options: ['綠色', '紅色', '藍色'], answer: 1 },
  { q: '無限遞迴到最後會怎樣？', options: ['Stack Overflow', '自動結案', '吃飽'], answer: 0 },
  { q: '把大象放進冰箱要幾個步驟？', options: ['兩步', '三步', '放不進去'], answer: 1, reply: { 2: '受評人缺乏創意。答案是：開門、放進去、關門。' } },
];

// 每題限時（毫秒）
export const QUIZ_TIME_MS = 5000;
