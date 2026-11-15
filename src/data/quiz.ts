// 第四科・結訓筆試的題目（scenes/Quiz.ts 讀這裡）。10 題選擇題，答對 7 題及格。
// ⚠ 目前是「範例題」（和私人梗無關的公文風搞笑題），擁有者之後換成真正的 10 題：
//   q＝題目、options＝選項（2～4 個）、answer＝正解的索引（從 0 開始）、img＝附圖路徑（放 public/assets/quiz/，沒有就省略）、
//   reply＝選完後小記的一句反應（可省略；key 是選項索引）。
// TODO（擁有者）：題目、選項、正解、照片。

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
  { q: '【範例】本局全名為何？', options: ['退伍輔導局', '退伍保護局', '退伍管理局'], answer: 0, reply: { 1: '保護的是你，不是本局。', 2: '管理是下個月的事。' } },
  { q: '【範例】下列何者是「重返人類社會」的第一步？', options: ['睡到自然醒', '洗衣服', '回覆三個月前的訊息'], answer: 2, reply: { 0: '很誠實。但不是這題的答案。' } },
  { q: '【範例】小記的口味是？', options: ['烏龍、八十五度、無糖', '紅茶、全糖', '咖啡'], answer: 0 },
  { q: '【範例】請問人類社會的「下班時間」通常是？', options: ['17:30', '本局沒有這個詞', '看老闆心情'], answer: 0, reply: { 1: '本局有，只是不給你知道。' } },
  { q: '【範例】抽到號碼牌 999，叫號螢幕顯示 001，應該？', options: ['繼續等', '大聲喊 999', '找出本局的規則漏洞'], answer: 2 },
  { q: '【範例】主管午休時，正確的做法是？', options: ['叫醒他', '等他睡醒', '買一杯咖啡放在他桌上'], answer: 2 },
  { q: '【範例】無限迴圈的最佳解法是？', options: ['放棄', '找出破口', '兩邊都蓋章'], answer: 1 },
  { q: '【範例】紅內褲在本局的定位是？', options: ['懲處', '獎品', '公有財產'], answer: 1, reply: { 0: '是獎品。不要誤會。' } },
  { q: '【範例】贊助者的身分是？', options: ['不便透露', '本局局長', '你女朋友'], answer: 2, reply: { 0: '開場就說了。', 1: '局長今天請假。' } },
  { q: '【範例】本題答案是？', options: ['A', 'B', '以上皆是'], answer: 2 },
];
