import type { Line } from '../systems/dialogue';

// ── 待替換的真實內容用【】標出 ──
// 把劇情集中在這裡，方便你改台詞而不用動遊戲程式。
// 答案本身不放這裡，放 data/answers.ts（只存雜湊）。

// 主角名字由玩家在序幕自己填。台詞裡寫 {name}（或用 PLAYER）會在顯示時換成他填的名字。
export const PLAYER = '{name}';
export const NAME_MAX = 8;

// ════════ 序幕・入境大廳 ════════

export const entryOpen: Line[] = [
  { text: '〔冷白日光燈。一排櫃台，只有第七櫃台亮著。全場只有你一個人。〕' },
  { who: '小記', text: '號碼 A001。請先填寫姓名。' },
];

export const namePrompt = '受理單・姓名欄（' + NAME_MAX + ' 字以內）';

export const nameEmpty: Line[] = [
  { who: '小記', text: '依規定，姓名欄不得空白。本局不受理匿名人士。' },
];

export const nameTooLong: Line[] = [
  { who: '小記', text: '超出欄位長度。本局的表格很小，請體諒。' },
];

export const entryLines: Line[] = [
  { who: '小記', text: '受理。{name} 先生，你的除役程序卡關了。' },
  { who: '小記', text: '系統顯示：尚未通過「重返人類社會適應評估」。' },
  { who: '小記', text: '不用問我是誰。你只要知道——（蓋章）——本評估由「您的女友」全額贊助、全程監修、並保留最終解釋權。' },
  { who: PLAYER, text: '……所以這整件事，是她搞的。' },
  { who: '小記', text: '評估共五科，全數通過即核發《自由人證明》。答錯或陣亡者，依規懲處。' },
];

// 報到口令謎題：index.html 註解裡的 Base64 → 「去開Wii」
export const checkinAsk: Line[] = [
  { who: '小記', text: '開始前，請先完成報到。請出示「報到口令」。' },
  { who: PLAYER, text: '什麼口令？沒有人跟我說過。' },
  { who: '小記', text: '依規定，口令不得口頭告知。已封存於本頁原始文件中。' },
  { who: '小記', text: '先生，你是工程師。你知道怎麼看。' },
];

export const checkinTouch: Line[] = [
  { who: '小記', text: '偵測到行動裝置。本項報到需於電腦辦理，請改用桌機。本局不受理任何抱怨。' },
];

export const checkinPrompt = '請輸入報到口令。';

// 第 n 次答錯顯示第 n 段（超過就重複最後一段）
export const checkinWrong: Line[][] = [
  [{ who: '小記', text: '口令錯誤。本局已記錄在案。' }],
  [{ who: '小記', text: '提示：「本頁原始文件」。鍵盤上那顆 F12，不是裝飾用的。' }],
  [
    { who: '小記', text: '再提示一次：找註解。那串看起來像亂碼的東西，叫 Base64。' },
    { who: '小記', text: '附註：解出來是中文，請用 UTF-8。本局不負責亂碼。' },
  ],
];

export const checkinCancel: Line[] = [
  { who: '小記', text: '受評人選擇暫不報到。沒關係，本局很有耐心。' },
];

export const checkinRight: Line[] = [
  { who: '小記', text: '口令正確：「去開 Wii」。' },
  { who: '小記', text: '請注意，這不是比喻。是指示。' },
  { who: '小記', text: '報到完成。第一科：居家自理。先生，請回到你家。' },
];

// 開發者工具 console 彩蛋（第一行是標題）
export const consoleEgg = {
  title: '退伍輔導局・資訊室',
  lines: [
    '如果你看得到這段，代表你打開了開發者工具。本局已記錄在案。',
    '受評人請注意：報到口令封存於本頁原始文件，不在這裡。',
    '另，本局資訊室預算同樣由贊助者核撥。請珍惜使用。',
  ],
};

// ════════ 第一科・家 ════════

export const homeIntro: Line[] = [
  { who: '小記（畫外）', text: '第一科，居家自理。評估你離開部隊後，是否還記得這個家怎麼運作。' },
  { who: PLAYER, text: '這是我們的家。可是有一半，我有點不敢亂碰。' },
  { who: '小記（畫外）', text: '本科共三項：Wii、書架，以及一段紀錄。前兩項順序不拘。' },
];

export const wiiBefore: Line[] = [
  { who: '小記', text: '紀錄顯示，服役期間本主機使用時數暴增。使用者：一名女性。頻率：異常。' },
  { who: PLAYER, text: '我不在的時候，有人天天開這台。' },
  { who: '小記', text: '她在遊戲裡留下了一組四位數熟練度。那就是密碼。輸入它。' },
];

// 開發模式（npm run dev）才顯示原型密碼；build 出來的正式版不會有這段字
export const wiiPrompt = '輸入她留在遊戲裡的四位數熟練度。' + (import.meta.env.DEV ? '（開發用：0801）' : '');

export const wiiRight: Line[] = [
  { who: '小記', text: '正確。附註——那個分數，是「某人」一個人熬夜刷出來的。本局不予置評……' },
  { who: '小記', text: 'Wii 項目通過。' },
];

export const wiiWrong: Line[] = [
  { who: '小記', text: '答錯。懲處：伏地挺身十下。（原型略）' },
  { who: '小記', text: '想一想——是她熬夜刷出來的那個數字。' },
];

export const wiiAgain: Line[] = [{ who: '小記', text: '本項目已通過。別再玩了。' }];

// ── 書架：SQL 謎題 ──

// TODO【暱稱】她的暱稱。改這裡的同時，要用 npm run hash -- shelf <暱稱> 更新 answers.ts
export const SHELF_NICKNAME = '【暱稱】';

export const shelfLines: Line[] = [
  { text: '〔一本資管課本夾著紅信封。信封裡是一張磁片，標籤寫著「home.git 成員稽核」。〕' },
  { who: '小記', text: '家庭版本庫 home.git。服役這一年，有一位成員沒有留下任何 commit。' },
  { who: '小記', text: '找出她。本局提供終端機一台，請自行下 SQL。' },
];

const q = (s: string) => "'" + s.replace(/'/g, "''") + "'";

// TODO 日期可改成實際服役期間；人名都是遊戲角色（第 3 號是玩家自己填的名字）
export const shelfSql = (player: string) => `
CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL);
INSERT INTO members VALUES
  (1, '小記', 'bot'),
  (2, '班長', 'reviewer'),
  (3, ${q(player)}, 'owner'),
  (4, ${q(SHELF_NICKNAME)}, 'owner'),
  (5, '鄰居阿姨', 'watcher'),
  (6, 'Wii', 'device'),
  (7, '管理委員會', 'admin');

CREATE TABLE commits (id INTEGER PRIMARY KEY, member_id INTEGER NOT NULL, message TEXT NOT NULL, committed_on TEXT NOT NULL);
INSERT INTO commits (member_id, message, committed_on) VALUES
  (3, 'chore: 收假報到', '2025-10-06'),
  (2, 'feat: 新增晚點名', '2025-10-07'),
  (6, 'perf: 使用者熟練度大幅提升', '2025-10-19'),
  (1, 'chore: 公文格式第 37 版', '2025-11-02'),
  (5, 'docs: 回報你家陽台燈沒關', '2025-11-15'),
  (3, 'fix: 棉被摺成豆腐乾', '2025-12-01'),
  (6, 'perf: 使用者熟練度又提升了', '2025-12-24'),
  (2, 'revert: 取消本週放假', '2026-01-09'),
  (7, 'chore: 電梯保養公告', '2026-02-20'),
  (6, 'feat: 解鎖隱藏關卡', '2026-03-14'),
  (1, 'fix: 蓋章位置偏移 0.5mm', '2026-04-01'),
  (5, 'docs: 回報你家燈又沒關', '2026-05-30'),
  (3, 'feat: 五分鐘內洗完澡', '2026-07-11'),
  (6, 'perf: 使用者熟練度突破天際', '2026-08-08'),
  (1, 'docs: 本局不予置評', '2026-09-30');
`;

export const shelfConsole = {
  title: 'home.git ・ 成員稽核終端機',
  brief:
    '任務：找出服役這一年<b>沒有任何 commit</b> 的成員，提交她的 name。\n' +
    '<code>members(id, name, role)</code>\n' +
    '<code>commits(id, member_id, message, committed_on)</code>',
  initialQuery: 'SELECT * FROM members;',
  answerPlaceholder: '受理答案：輸入該成員的 name',
};

// 答錯時依序顯示（超過就重複最後一句）
export const shelfWrong = [
  '查無此結果。本局已記錄在案。',
  '不對。提示：一筆都沒有的人，JOIN 起來那一欄會是 NULL。',
  '再提示：LEFT JOIN，然後 WHERE commits.id IS NULL。',
];

export const shelfCancel: Line[] = [{ who: '小記', text: '稽核未完成。書架會一直在這裡等你。' }];

export const shelfRight: Line[] = [
  { who: '小記', text: '正確。該成員本年度 commit 數：0。' },
  { who: '小記', text: '另查 Wii 主機同期 commit 數：4。兩者是否相關，本局不予置評。' },
  { who: '小記', text: '書架項目通過。' },
];

export const shelfAgain: Line[] = [{ who: '小記', text: '本項目已稽核完畢。書可以放回去了。' }];

// ── 收假記憶 + 選擇 1 ──

export const memoryIntro: Line[] = [
  { who: '小記', text: '前兩項通過。最後一項：本局調閱到一段影像紀錄，請受評人確認。' },
];

// TODO【收假記憶】四段記憶之一，換成真實內容
export const memoryLines: Line[] = [
  { text: '〔畫面泛黃，有點晃。【收假記憶・場景描述】〕' },
  { who: '（她）', text: '【收假記憶・她說的話】' },
  { who: PLAYER, text: '【收假記憶・你說的話】' },
  { text: '〔紀錄結束。〕' },
];

export const choice1Prompt = '依規定，本局需登記受評人對此段紀錄的處理方式。';

// flag 會存進 c1，之後影響小記語氣、NPC 台詞與最後那封信。不改難度、不改結局。
export const choice1 = [
  {
    label: '存檔。這段要留著。', flag: 'keep',
    reply: [{ who: '小記', text: '已存檔。備份三份：本局一份、她一份、你腦袋裡一份。' }] as Line[],
  },
  {
    label: '申請銷毀。太丟臉了。', flag: 'shred',
    reply: [{ who: '小記', text: '申請駁回。本紀錄由贊助者指定永久保存，並得於任何場合公開播放。' }] as Line[],
  },
  {
    label: '……（盯著畫面，不說話）', flag: 'silent',
    reply: [{ who: '小記', text: '受評人沉默。本局視同「存檔」，並貼心地不予置評。' }] as Line[],
  },
];

export const chapter1End: Line[] = [
  { who: '小記', text: '第一科通過。下一科在外面。先生，請移動你一年沒在跑的雙腿。' },
];

// ════════ 施工中（第二科之後還沒做） ════════

export const wipLines: Line[] = [
  { who: '小記', text: '第二科施工中。本局預算由贊助者核撥，目前仍在審核。' },
  { who: '小記', text: '建議受評人現在去跟她說聲謝謝。據傳可加速審核流程。' },
];

export const wipRestartPrompt = '要從頭重新評估嗎？';
export const wipRestartOptions = [{ label: '重新開始（清除存檔）' }, { label: '先不要' }];
