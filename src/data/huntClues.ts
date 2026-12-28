// 第二科・搜查：每個證物的題面（互動發光家具時跳出的檢視視窗，順序對應 data/hunt.ts）。
// 全部用程式內建的 HTML／文字畫出來，不用外部圖片；答案都能靠遊戲內已出現的線索推得，雜湊在 data/answers.ts。
//   1 道具欄查號碼牌與零錢 → 0013     2 二進位相加 → 145       3 顏色對照表 → 7351
//   4 硬幣面額加總 → 112              5 ASCII 碼 → stamp       6 磁鐵字母重組 → bureau
//   7 鏡像字 → 2851
// html 只放這裡寫死的靜態內容。flip＝提供「對著鏡子看」按鈕（把鏡像字翻回來）。
export interface HuntClue { title: string; html?: string; text: string; flip?: boolean }

const card = (inner: string, extra = '') =>
  `<div style="background:#f3f0e6;color:#20242e;padding:14px;text-align:center;font-family:'DotGothic16',monospace;line-height:1.9;${extra}">${inner}</div>`;
const dot = (color: string, label: string) =>
  `<span style="display:inline-block;width:28px;height:28px;margin:0 3px;border-radius:4px;background:${color};box-shadow:inset 0 0 0 2px #20242e;vertical-align:middle" title="${label}"></span>`;
const coin = (v: number) =>
  `<span style="display:inline-block;min-width:30px;height:30px;line-height:30px;margin:2px;border-radius:50%;background:#e2b84a;color:#4a3410;box-shadow:inset 0 0 0 2px #8a6a1c;font-size:.8rem">${v}</span>`;
const coins = (v: number, n: number) => coin(v).repeat(n);
const tile = (c: string) =>
  `<span style="display:inline-block;width:34px;height:34px;line-height:34px;margin:3px;background:#2a2f3d;color:#ffd36b;box-shadow:inset 0 0 0 2px #0b0c11;font-size:1.1rem">${c}</span>`;

export const HUNT_CLUES: HuntClue[] = [
  // 1 主臥・雙人床：不用算，翻道具欄
  {
    title: '證物 1・受理單（床頭置物平台）',
    html: card(
      `<b>退伍輔導局　證物暗碼單</b><br>四碼暗碼＝<br>① 你的號碼牌上的號碼（三位數字）<br>② 接上沙發縫裡掏出的零錢枚數（一位數）<br><span style="font-size:.8rem">（資料請自行查閱隨身物品，本局不代查）</span>`,
    ),
    text: '暗碼共四碼。',
  },
  // 2 主臥・電腦桌：二進位相加（輸入十進位）
  {
    title: '證物 2・便利貼（雙人電腦桌）',
    html: card(
      `<span style="font-size:.8rem">螢幕邊貼著一張便利貼</span><br><b>1011010</b><br>＋<br><b>110111</b><br>＝？<br><span style="font-size:.8rem">這兩個是二進位數。結果請換成十進位。</span>`,
    ),
    text: '輸入加總後的十進位數字。',
  },
  // 3 次臥・衣櫃：顏色對照
  {
    title: '證物 3・晾衣列（開放式衣櫃）',
    html: card(
      `${dot('#2f6fe0', '藍')}${dot('#d6334b', '紅')}${dot('#e8c437', '黃')}${dot('#3aa655', '綠')}<br>` +
      `<span style="font-size:.8rem">衣架上依序掛著四件衣服（由左至右）</span><br><br>` +
      `<span style="font-size:.9rem">對照表<br>` +
      `${dot('#d6334b', '紅')}＝3　${dot('#2f6fe0', '藍')}＝7　${dot('#3aa655', '綠')}＝1<br>` +
      `${dot('#e8c437', '黃')}＝5　${dot('#8a4fd0', '紫')}＝9　${dot('#f08a2b', '橘')}＝2</span>`,
    ),
    text: '照衣服的順序，翻成四位數字。',
  },
  // 4 客廳・鞋櫃：聚寶盆（硬幣加總）
  {
    title: '證物 4・聚寶盆（鞋櫃）',
    html: card(
      `<span style="font-size:.8rem">盆裡的錢，總共多少元？</span><br>` +
      `${coins(50, 1)}<br>${coins(10, 4)}<br>${coins(5, 3)}<br>${coins(1, 7)}<br>` +
      `<span style="font-size:.8rem">圓上的數字是面額。數完請放回去，一枚都不能少。</span>`,
    ),
    text: '輸入總金額。',
  },
  // 5 客廳・沙發：ASCII
  {
    title: '證物 5・沙發上的字條',
    html: card(
      `<b>115　116　97　109　112</b><br><span style="font-size:.8rem">背面寫著：97＝a，98＝b，99＝c……一路排下去。<br>本局每天都在用的東西。</span>`,
    ),
    text: '輸入翻譯後的英文單字（小寫即可）。',
  },
  // 6 廚房・冰箱：磁鐵字母重組
  {
    title: '證物 6・冰箱磁鐵',
    html: card(
      `${['u', 'r', 'e', 'a', 'b', 'u'].map(tile).join('')}<br>` +
      `<span style="font-size:.8rem">六個字母磁鐵，被人亂貼成一排。<br>重新排好，是一個你在稽核資料裡看過很多次的網域名稱前半。</span>`,
    ),
    text: '輸入重組後的英文單字。',
  },
  // 7 廁所・收納櫃：鏡像字
  {
    title: '證物 7・推車背面的字（廁所收納櫃）',
    html: card(
      `<span style="display:inline-block;transform:scaleX(-1);font-size:2.4rem;letter-spacing:.2em">2851</span><br>` +
      `<span style="font-size:.8rem">字是反著寫的。對著鏡子，就能讀。</span>`,
    ),
    text: '輸入四位數字。',
    flip: true,
  },
];

// 「對著鏡子看」：把第 7 題的鏡像字翻回來
export const HUNT_FLIP_HTML = card(
  `<span style="display:inline-block;font-size:2.4rem;letter-spacing:.2em">2851</span><br><span style="font-size:.8rem">（鏡子裡的樣子）</span>`,
);
