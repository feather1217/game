import type { Line } from '../systems/dialogue';
import type { PickMenu } from '../systems/pick';

// ── 待替換的真實內容用【】標出 ──
// 把劇情集中在這裡，方便你改台詞而不用動遊戲程式。
// 答案本身不放這裡，放 data/answers.ts（只存雜湊）。

// 主角名字由玩家在序幕自己填。台詞裡寫 {name}（或用 PLAYER）會在顯示時換成他填的名字。
export const PLAYER = '{name}';
export const NAME_MAX = 8;

// ════════ 序幕・入境大廳 ════════
// 流程：大廳自由走動 → 左側抽號機拿號碼牌 → 找正中間的小記（填名字、說明口令寄存、核章）
//       → 右側解碼器（核章後才啟用）貼上 Local Storage 的寄存物 → 回小記出示口令 → 第一科

export const entryOpen: Line[] = [
  { text: '〔冷白日光燈。一排櫃台，只有正中間的第七櫃台亮著。全場只有你一個人。〕' },
  { who: '小記', text: '下一位。請上前。' },
];

// ── 大廳的小選擇：純搞笑，不影響結局。punish: true 的選項選了會跳懲罰轉盤（times＝轉幾次）──
// 要加新選項就照格式加一行；who 留空＝旁白（不顯示說話者）。格式定義在 systems/pick.ts。

// 沒號碼牌就找小記
export const clerkNoTicket: PickMenu = {
  who: '小記', prompt: '請先至左側抽取號碼牌。',
  options: [
    { label: '好，我去抽。', reply: [{ who: '小記', text: '感謝配合。' }] },
    { label: '可是這裡只有我一個人。', reply: [{ who: '小記', text: '本局不受理插隊。包括不存在的插隊。' }] },
    {
      label: '（直接擠到櫃台前）', punish: true,
      reply: [
        { text: '〔你往前跨了一步。天花板的擴音器響起刺耳的警報。〕' },
        { who: '小記', text: '偵測到插隊行為。依規懲處。' },
      ],
    },
  ],
};

export const ticketTake: Line[] = [
  { text: '〔嗶——。抽號機吐出一張號碼牌：A001。〕' },
  { who: PLAYER, text: '……前面明明一個人都沒有。' },
];

// 已經抽過還要再抽：違規次數越多越慘（第 1、2、3 次），第 3 次之後抽號機罷工
export const ticketAgain: PickMenu[] = [
  {
    prompt: '抽號機顯示：「每人限抽一張。浪費紙張者，依規懲處。」',
    options: [
      { label: '算了。', reply: [] },
      {
        label: '硬要再抽一張。', punish: true,
        reply: [
          { text: '〔你又按了一次。抽號機吐出一張紙，上面印著：「違規通知單」。〕' },
          { who: '小記', text: 'A001，浪費紙張。依規懲處。' },
        ],
      },
    ],
  },
  {
    prompt: '抽號機顯示：「您已有違規紀錄。」',
    options: [
      { label: '算了。', reply: [] },
      {
        label: '再抽一次。', punish: true, times: 2,
        reply: [
          { text: '〔抽號機吐出一張紙：「累犯通知單」。比上一張還長。〕' },
          { who: '小記', text: '累犯。依規加重懲處。' },
          { who: '小記', text: '本局所謂的加重，是轉兩次。' },
        ],
      },
    ],
  },
  {
    prompt: '抽號機顯示：「已達本日違規上限。」',
    options: [
      { label: '算了。', reply: [] },
      {
        label: '用力拍它。', punish: true,
        reply: [
          { text: '〔抽號機吐出最後一張紙：「本機罷工」。螢幕熄了。〕' },
          { who: '小記', text: '毀損公物。依規懲處。抽號機的精神賠償，本局另案處理。' },
        ],
      },
    ],
  },
];

export const ticketBroken: Line[] = [
  { text: '〔抽號機的螢幕黑著，貼了一張手寫紙條：「罷工中，原因：某位 A001」。〕' },
];

export const clerkTicket: Line[] = [
  { who: '小記', text: '號碼 A001，受理。請先填寫姓名。' },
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

// 聽完評估說明後的態度（存成旗標 c0，之後可以拿來改小記的語氣）
export const attitudeMenu: PickMenu & { flags: string[] } = {
  who: '小記', prompt: '對於本評估，受評人有何意見？',
  flags: ['cooperate', 'appeal', 'refuse'],
  options: [
    { label: '好，我配合。', reply: [{ who: '小記', text: '感謝配合。受評人態度良好，已註記。' }] },
    {
      label: '我要申訴。',
      reply: [
        { who: '小記', text: '申訴請填寫申訴單。申訴單請至左側抽取號碼牌後領取。' },
        { who: PLAYER, text: '……又是號碼牌。' },
      ],
    },
    {
      label: '我拒絕，我要回家。',
      reply: [
        { who: '小記', text: '退出申請已受理。審核期約三百六十五個工作天。' },
        { who: '小記', text: '在那之前，請先完成評估。' },
      ],
    },
  ],
};

// 核章後找小記。第一個選項是出示口令（程式接手），其餘是閒聊
export const clerkMenu: PickMenu = {
  who: '小記', prompt: 'A001，請問要辦理什麼業務？',
  options: [
    { label: '出示報到口令。', reply: [] },
    {
      label: '妳到底是誰？',
      reply: [
        { who: '小記', text: '本局不予置評。' },
        { who: '小記', text: '……只能透露：我的薪水也是贊助者發的。' },
      ],
    },
    {
      label: '（偷偷塞一百塊過去）', punish: true,
      reply: [
        { text: '〔你把一張百元鈔推過櫃台。〕' },
        { who: '小記', text: '行賄公務員。依規懲處。' },
        { who: '小記', text: '另，此一百元已沒收，充作本局下午茶經費。' },
      ],
    },
    { label: '沒事，我再逛逛。', reply: [{ who: '小記', text: '請便。本局一直都在這裡。' }] },
  ],
};

// 解碼器還鎖著時
export const decoderLockedMenu: PickMenu = {
  prompt: '解碼器毫無反應。',
  options: [
    { label: '算了。', reply: [] },
    {
      label: '用力拍它一下。', punish: true,
      reply: [
        { text: '〔你拍了解碼器一下。螢幕閃了閃：「偵測到暴力行為」。〕' },
        { who: '小記', text: '（遠處）公物不是這樣用的。依規懲處。' },
      ],
    },
  ],
};

// 等候椅
export const benchMenu: PickMenu = {
  prompt: '一排冰冷的等候椅。',
  options: [
    {
      label: '坐下來等。',
      reply: [
        { text: '〔你坐了一會兒。什麼事都沒發生。〕' },
        { who: '小記', text: '坐著不會叫到你的號碼。' },
      ],
    },
    {
      label: '躺下來睡一覺。', punish: true,
      reply: [
        { text: '〔你躺下來，閉上眼睛。〕' },
        { who: '小記', text: '偵測到受評人於公共場所就寢。依規懲處。' },
        { who: '小記', text: '部隊沒教過你不能隨地睡嗎？' },
      ],
    },
    { label: '離開。', reply: [] },
  ],
};

// 自動販賣機
export const vendingMenu: PickMenu = {
  prompt: '自動販賣機。投幣孔旁貼著：「僅收贊助者發行之貨幣」。',
  options: [
    {
      label: '投幣買一罐咖啡。',
      reply: [
        { text: '〔投幣。機器想了一下，把硬幣吐了出來。〕' },
        { who: PLAYER, text: '……什麼叫贊助者發行的貨幣。' },
      ],
    },
    {
      label: '抱住它用力搖。', punish: true,
      reply: [
        { text: '〔你抱住販賣機猛搖。飲料一罐也沒掉，警報倒是響了。〕' },
        { who: '小記', text: '毀損公物未遂。依規懲處。' },
      ],
    },
    { label: '算了。', reply: [] },
  ],
};

// 公告欄：每看一次換下一張，看完停在最後一張
export const boardNotices: Line[][] = [
  [{ text: '〔本局公告（一）：大廳禁止躺臥。違者依規懲處。〕' }],
  [{ text: '〔本局公告（二）：本局員工一律不收紅包。收到的一律沒收。〕' }],
  [{ text: '〔本局公告（三）：遺失物招領——遙控器乙支，最後出沒地點：某戶沙發。〕' }],
  [{ text: '〔本局公告（四）：本局預算由贊助者全額核撥。如有疑問，請勿詢問。〕' }],
  [{ text: '〔本局公告（五）：本公告欄已無更多公告。請勿再看。〕' }],
];

// 意見箱（「寫給她的話」會存旗標 wroteHer，之後可以在結局那封信回應）
export const suggestionMenu: PickMenu & { flags: (string | null)[] } = {
  prompt: '意見箱。投入口塞得很緊，好像很久沒人清了。',
  flags: [null, null, 'wroteHer', null],
  options: [
    { label: '投書：讚美本局。', reply: [{ who: '小記', text: '已收悉。本局不接受讚美，但會存檔。' }] },
    { label: '投書：檢舉小記。', reply: [{ who: '小記', text: '檢舉案已受理。承辦人：小記。' }] },
    {
      label: '投書：寫幾句話給她。',
      reply: [
        { text: '〔你寫了幾行字，摺好，塞進投入口。〕' },
        { who: '小記', text: '本信件將轉交贊助者。內容本局不予置評。' },
      ],
    },
    { label: '算了。', reply: [] },
  ],
};

// 盆栽
export const plantMenu: PickMenu = {
  prompt: '一盆塑膠盆栽，葉子上貼著財產編號。',
  options: [
    { label: '摸摸葉子。', reply: [{ text: '〔是塑膠的。觸感跟本局一樣冷淡。〕' }] },
    {
      label: '幫它澆點水。', punish: true,
      reply: [
        { text: '〔水沿著塑膠葉子滑下來，流了一地。〕' },
        { who: '小記', text: '浪費公帑，並污損公共地板。依規懲處。' },
      ],
    },
    { label: '離開。', reply: [] },
  ],
};

// 大頭貼機：拍一張會吐出他當兵時的證件照（data/art.ts 的 CLUES.idphoto）
export const photoMenu: PickMenu = {
  prompt: '大頭貼機・退伍紀念版。「拍一張，留住你最好的一面。」',
  options: [
    {
      label: '拍一張。',
      reply: [{ text: '〔閃光燈一亮。機器喀啦喀啦，吐出一張照片……〕' }],
      view: {
        clue: 'idphoto', title: '列印完成',
        placeholder: '【這裡放他當兵時最醜的證件照】',
        text: '……這不是你剛剛拍的。',
        after: [{ who: '小記', text: '本局檔案照，已同步存檔。也已同步給贊助者。' }],
      },
    },
    { label: '算了，我今天狀態不好。', reply: [{ who: '小記', text: '本局看不出差別。' }] },
  ],
};

// 出口大門
export const doorMenu: PickMenu = {
  prompt: '出口。門上寫著：「通過評估者，始得離開」。',
  options: [
    { label: '推推看。', reply: [{ text: '〔門紋風不動。〕' }] },
    {
      label: '用肩膀撞開。', punish: true,
      reply: [
        { text: '〔砰。門沒開，你的肩膀先開了。〕' },
        { who: '小記', text: '企圖逃離評估。依規懲處。' },
      ],
    },
    { label: '算了。', reply: [] },
  ],
};

// 垃圾桶：硬抽過號碼牌的話，裡面會有自己的違規通知單
export const trashEmpty: Line[] = [{ text: '〔垃圾桶是空的。本局連垃圾都很少。〕' }];
export const trashTicket: Line[] = [
  { text: '〔垃圾桶裡有一張揉爛的違規通知單。上面寫著：A001。〕' },
  { who: PLAYER, text: '……是我。' },
];

// 報到口令：加密後寄存在瀏覽器 Local Storage（systems/vault.ts），要用大廳右側的解碼器解開
export const checkinAsk: Line[] = [
  { who: '小記', text: '開始前，請完成報到。請出示「報到口令」。' },
  { who: PLAYER, text: '什麼口令？沒有人跟我說過。' },
  { who: '小記', text: '贊助者已將口令寄存於您這台瀏覽器的「本機儲存空間」。依《寄存物管理辦法》，本局無權代為開啟。' },
  { who: '小記', text: '另，寄存物已加密。右側角落有一台公用解碼器，請自行處理。' },
];

export const checkinTouch: Line[] = [
  { who: '小記', text: '偵測到行動裝置。本項報到需翻閱瀏覽器內部，請改用電腦辦理。本局不受理任何抱怨。' },
];

// 核章（播蓋章音效後接這段），之後解碼器才會啟用
export const checkinStamped: Line[] = [
  { text: '〔咚。小記在號碼牌上蓋了一個章。〕' },
  { who: '小記', text: '號碼牌已核章。持核章號碼牌者，方可使用本局公物。' },
  { who: '小記', text: '解碼完成後，請回本櫃台出示口令。本局會在這裡等。本局一直都在這裡等。' },
];

// 瀏覽器不讓存 Local Storage（無痕模式等）時，寄存物放不進去
export const depositMissing: Line[] = [
  { who: '小記', text: '附註：系統偵測到您的本機儲存空間無法使用。請勿使用無痕模式，否則寄存物無處可寄。' },
];

export const checkinPrompt = '請輸入報到口令。';

// 答錯：這句之後跳懲罰轉盤（不給提示，讓他自己想）
export const checkinWrong: Line[] = [{ who: '小記', text: '口令錯誤。依規懲處。' }];

export const checkinCancel: Line[] = [
  { who: '小記', text: '受評人選擇暫不報到。沒關係，本局很有耐心。' },
];

export const checkinRight: Line[] = [
  { who: '小記', text: '口令正確。本局特此記錄：受評人係出於自由意志參加評估，日後不得反悔。' },
  { who: '小記', text: '報到完成。第一科：居家自理。先生，請回到你家。' },
];

// ── 公用解碼器 ──

export const decoderLocked: Line[] = [
  { text: '〔公用解碼器・待機中。螢幕顯示：「請出示已核章之號碼牌」。〕' },
];
export const decoderNoTicket: Line[] = [
  { who: PLAYER, text: '號碼牌……我連號碼牌都還沒有。' },
];
export const decoderUnstamped: Line[] = [
  { who: PLAYER, text: '號碼牌我有啊。' },
  { text: '〔螢幕補充：「未核章者，視同未抽。」〕' },
];

export const decoderOn: Line[] = [
  { text: '〔公用解碼器・已啟用。螢幕顯示：「請貼上待解碼之寄存內容」。〕' },
];

export const decoderPrompt = '公用解碼器・請貼上寄存內容';

// 解碼失敗：這句之後跳懲罰轉盤
export const decoderFail: Line[] = [{ who: '解碼器', text: '無法辨識。' }];

export const decoderCancel: Line[] = [{ text: '〔解碼器回到待機畫面。〕' }];

// 解出來的明文由程式帶入（不寫死在這裡，免得原始碼直接看到口令）
export const decoderResult = (plain: string): Line[] => [
  { who: '解碼器', text: '解碼完成。明文如下：' },
  { who: '解碼器', text: '「' + plain + '」' },
  { who: PLAYER, text: '……這就是口令？' },
  { who: '解碼器', text: '本機僅負責解碼，不負責解釋。請洽櫃台。' },
];

// 開發者工具 console 彩蛋（第一行是標題）
export const consoleEgg = {
  title: '退伍輔導局・資訊室',
  lines: [
    '如果你看得到這段，代表你打開了開發者工具。本局已記錄在案。',
    '受評人請注意：寄存物不在這裡。本局建議您換個分頁看看。',
    '另，本局資訊室預算同樣由贊助者核撥。請珍惜使用。',
  ],
};

// ════════ 第一科・家 ════════

// 連鎖：沙發縫（遙控器）→ Wii（看她畫的遊戲畫面找四位數 → 退出磁片）
//      → 書桌電腦（插磁片、SQL 稽核 → 印出稽核報告）→ 抽屜字母鎖（報告頁尾二進位）
//      → 錄影帶 → 收假記憶＋選擇 1。書架、冰箱是探索用的擺設。
// 刻意不給導覽與提示，讓他自己摸索；答錯一律跳懲罰轉盤。

export const homeIntro: Line[] = [
  { who: '小記（畫外）', text: '第一科，居家自理。評估受評人是否還記得這個家怎麼運作。' },
  { who: '小記（畫外）', text: '本局不提供導覽。請自行探索。' },
];

// 沙發
export const sofaFind: Line[] = [
  { text: '〔你把手伸進沙發縫。摸到一支遙控器，還有三枚零錢。〕' },
];
export const sofaAgain: Line[] = [{ text: '〔沙發縫裡只剩零錢。本局不予沒收。〕' }];

// Wii
export const wiiNoRemote: Line[] = [{ text: '〔Wii 的待機燈亮著。遙控器不在附近。〕' }];
export const wiiScreenTitle = 'Wii';
// 佔位框文字（data/art.ts 的 CLUES.wii 還沒放圖時顯示）
export const wiiPlaceholder = '【這裡放你畫的 Wii 遊戲畫面】\n圖裡藏四位數熟練度' + (import.meta.env.DEV ? '\n（開發用：0801）' : '');
export const wiiActions = ['輸入密碼', '關掉電視'];
export const wiiPrompt = 'Wii・請輸入四位數';
export const wiiRight: Line[] = [
  { text: '〔畫面跳出「認證成功」。光碟槽喀一聲，退出來的不是光碟，是一張磁片。〕' },
];
export const wiiWrong: Line[] = [{ text: '〔畫面跳出「認證失敗」。〕' }];
export const wiiAgain: Line[] = [{ text: '〔Wii 已經關機了。它今天很累。〕' }];

// 書桌電腦（SQL 謎題，磁片插進去才能用）
export const pcNoDisk: Line[] = [
  { text: '〔電腦開著。桌面上只有一個圖示：「A: 磁碟機（無磁片）」。〕' },
];
export const pcInsert: Line[] = [{ text: '〔你把磁片插進去。螢幕跳出一個終端機。〕' }];
export const pcCancel: Line[] = [{ text: '〔你關掉終端機。磁片退了出來。〕' }];
export const pcRight: Line[] = [
  { text: '〔終端機顯示「稽核完畢」。旁邊的印表機動了起來，吐出一張報告。〕' },
];
export const pcAgain: Line[] = [{ text: '〔螢幕上寫著：稽核完畢。本機不再受理。〕' }];

// 抽屜（字母鎖，答案在稽核報告頁尾的二進位）
export const drawerLocked: Line[] = [{ text: '〔櫃子的抽屜上了一個字母鎖。〕' }];
export const drawerPrompt = '抽屜・字母鎖';
export const drawerWrong: Line[] = [{ text: '〔鎖紋風不動。〕' }];
export const drawerOpen: Line[] = [
  { text: '〔喀。抽屜裡躺著一捲錄影帶。〕' },
];
export const drawerAgain: Line[] = [{ text: '〔抽屜空了。〕' }];

// 探索用擺設
export const shelfLook: Line[] = [
  { text: '〔資管課本、漫畫，還有一本沒拆封的《退伍後的人生規劃》。〕' },
];
export const fridgeLook: Line[] = [
  { text: '〔冰箱門上貼著一張便條：「【冰箱便條】」〕' }, // TODO 冰箱便條內容（可留一句話給他）
];

// ── 書桌電腦：SQL 謎題 ──

// TODO【暱稱】她的暱稱。改這裡的同時，要用 npm run hash -- shelf <暱稱> 更新 answers.ts
export const SHELF_NICKNAME = '【暱稱】';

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
  // 不給資料表結構，讓他自己查（起手式只列出有哪些表）
  brief: '任務：找出服役期間<b>沒有任何 commit</b> 的成員，提交她的 name。',
  initialQuery: "SELECT name FROM sqlite_master WHERE type = 'table';",
  answerPlaceholder: '受理答案：輸入該成員的 name',
};

// 答錯時（轉完懲罰轉盤後）顯示在終端機狀態列
export const shelfWrong = '查無此結果。本局已記錄在案。';

// ── 收假記憶 + 選擇 1 ──

export const memoryIntro: Line[] = [
  { text: '〔你把錄影帶塞進電視底下的錄放影機。雜訊閃了幾下。〕' },
  { who: '小記（畫外）', text: '本局調閱到一段影像紀錄，請受評人確認。' },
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
