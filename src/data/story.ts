import type { Line } from '../systems/dialogue';
import type { PickMenu } from '../systems/pick';

// ── 待替換的真實內容用【】標出 ──
// 把劇情集中在這裡，方便你改台詞而不用動遊戲程式。
// 彩色字：寫 [綠]要變色的字[/]。可用顏色：綠 紅 藍 黃 金 灰 粉（在 systems/dialogue.ts 的 TEXT_COLORS 加）。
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

// ── 鬧事大叔：填完名字後觸發，打贏才能繼續報到（只會發生一次，存成 pro.brawl）──

export const brawlIntro: Line[] = [
  { text: '〔砰！大門被推開，一個穿藍白拖的大叔衝了進來，直接擠到你前面。〕' },
  { who: '大叔', text: '讓一下讓一下！我只是要問一個問題！' },
  { who: '小記', text: '先生，請先抽號碼牌。' },
  { who: '大叔', text: '問一下而已啦！抽什麼號碼牌！你們公務員就是這樣！' },
  { who: '小記', text: '……A001。依規定，本局不介入民眾糾紛。' },
  { who: PLAYER, text: '……所以呢？' },
  { who: '小記', text: '所以請受評人自行處理。本項目列入評估。' },
];

export const brawlWin: Line[] = [
  { text: '〔大叔抓起腰包，踩著藍白拖從大門逃走了。〕' },
  { who: '小記', text: '秩序已恢復。受評人「維持公共秩序」項目，勉強及格。' },
  { who: '小記', text: '（整理了一下桌面）……我們剛剛說到哪了。' },
];

// 對戰（scenes/Battle.ts）。dmg＝扣大叔多少血（滿血 100）。
// again＝同一招第二次以後改用這組；qte＝時機小遊戲（按得準不準決定傷害）
export type Hit = { dmg: number; lines: Line[] };
export interface BattleMove {
  label: string; dmg: number; lines: Line[];
  again?: Hit;
  qte?: { perfect: Hit; good: Hit; miss: Hit };
}

export const BATTLE = {
  enemy: '插隊大叔',
  level: 'Lv.58',
  hp: 100,
  patience: 100, // 主角的「耐心」，歸零就跳懲罰轉盤，再補滿重來
  intro: [{ text: '野生的插隊大叔跳了出來！' }, { who: '大叔', text: '少年仔，我跟你講，我排隊從來沒輸過。' }] as Line[],
  prompt: '要怎麼做？',
  moves: [
    {
      label: '講道理', dmg: 8,
      lines: [{ text: '你耐心地解釋排隊的重要性。' }, { who: '大叔', text: '我趕時間啦！你有我趕嗎！' }],
      again: { dmg: 6, lines: [{ text: '你又講了一次道理。' }, { who: '大叔', text: '你很煩欸，跟我女兒一樣。' }] },
    },
    {
      label: '出示號碼牌', dmg: 30,
      lines: [{ text: '你亮出號碼牌 A001。' }, { text: '效果絕佳！大叔根本沒有號碼牌。' }],
      again: { dmg: 4, lines: [{ text: '你又亮了一次號碼牌。' }, { text: '大叔假裝在看天花板。' }] },
    },
    {
      // 時機小遊戲：游標來回跑，按在綠色＝完美、黃色＝普通、其他＝失手
      label: '伏地挺身示威', dmg: 0,
      lines: [{ text: '你趴到地上，準備當場做伏地挺身。' }],
      qte: {
        perfect: { dmg: 32, lines: [{ text: '完美！標準到可以拍成教學影片。' }, { text: '大叔默默縮了一下肚子。' }] },
        good: { dmg: 18, lines: [{ text: '做得還行。大叔有點動搖了。' }] },
        miss: { dmg: 3, lines: [{ text: '你的手滑了一下，臉直接貼地。' }, { who: '大叔', text: '哈！退伍就退化了喔！' }] },
      },
    },
    {
      label: '請小記處理', dmg: 0,
      lines: [{ who: '小記', text: '本局不介入民眾糾紛。本局只負責記錄。' }, { text: '什麼事都沒發生。' }],
    },
  ] as BattleMove[],

  // 大叔血量剩這個比例以下，「請小記處理」會換成必殺技
  finisherAt: 0.4,
  finisher: {
    label: '打給贊助者', dmg: 999,
    lines: [
      { text: '你默默拿出手機，撥了一通電話。' },
      { text: '電話那頭傳來贊助者的聲音。大叔只聽了三秒，臉色就白了。' },
      { text: '會心一擊！！' },
    ],
  } as BattleMove,

  // 會心一擊：一般招式有機率 ×1.5
  critChance: 0.15,
  crit: [{ text: '會心一擊！' }] as Line[],

  // 藍白拖：大叔有機率蓄力，下一回合丟過來。蓄力那回合會出現「接住藍白拖」
  chargeChance: 0.3,
  charge: [{ text: '大叔脫下了一隻藍白拖，高高舉起……' }, { text: '（大叔正在蓄力！）' }] as Line[],
  catchMove: { label: '接住藍白拖', dmg: 0, lines: [] } as BattleMove,
  catchOk: { dmg: 25, lines: [{ text: '你一把接住飛來的藍白拖，順手丟回去！' }, { text: '大叔只剩一隻鞋，愣在原地。' }] } as Hit,
  stunned: [{ text: '大叔低頭找另一隻鞋，這回合什麼都沒做。' }] as Line[],
  throwHit: { dmg: 30, lines: [{ text: '大叔丟出藍白拖！' }, { text: '啪！正中你的臉。' }] } as Hit,

  // 大叔血剩一半時（只發生一次）：打電話討救兵
  momAt: 0.5,
  mom: [
    { text: '大叔掏出手機。' },
    { who: '大叔', text: '喂？媽！有人欺負我！' },
    { text: '……電話沒人接。大叔的氣勢少了一半。' },
  ] as Line[],

  // 大叔一般反擊（隨機），dmg＝扣主角多少耐心
  enemyMoves: [
    { dmg: 15, lines: [{ text: '大叔使出「我認識你們局長」！' }] },
    { dmg: 20, lines: [{ text: '大叔使出「我繳稅養你們的」！' }] },
    { dmg: 10, lines: [{ text: '大叔使出「開擴音大聲講電話」！' }] },
    { dmg: 12, lines: [{ text: '大叔使出「裝傻」！' }, { who: '大叔', text: '蛤？你說什麼？我聽不懂。' }] },
    { dmg: 18, lines: [{ text: '大叔使出「我當兵的時候哪像你們這樣」！' }, { text: '你的退伍魂受到了傷害。' }] },
    { dmg: 14, lines: [{ text: '大叔使出「我要客訴你」！' }, { who: '小記', text: '客訴請抽號碼牌。' }] },
  ],

  // 小記在旁邊的冷吐槽（每回合有機率出現一句，不重複）
  quipChance: 0.35,
  quips: [
    [{ who: '小記', text: '本局已記錄。' }],
    [{ who: '小記', text: '受評人表現尚可。本局不予置評。' }],
    [{ who: '小記', text: '提醒：大廳禁止躺臥。伏地挺身不在此限。' }],
    [{ who: '小記', text: '本局預算有限，請勿損壞公物。包括大叔。' }],
    [{ who: '小記', text: '……（小記在喝茶）' }],
  ] as Line[][],

  lose: [{ text: '你的耐心歸零了。依規懲處。' }] as Line[],
  retry: [{ text: '你深呼吸了三次。耐心補滿了。' }, { who: '大叔', text: '還來喔？' }] as Line[],
  win: [
    { text: '插隊大叔落荒而逃！' },
    { text: '獲得經驗值 87。' },
    { text: '{name} 升級了！社會化程度 +1，耐心上限 +0。' },
    { text: '另外獲得：小記的一點點尊重。' },
  ] as Line[],
};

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
  { who: PLAYER, text: '……我就知道。' },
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

// ── 解碼器啟用謎題：四個物件貼著不同顏色的財產標籤，照解碼器螢幕上的顏色順序（綠紅藍黃）輸入 ──
// TODO 想換啟用碼：改這裡的數字，再跑 npm run hash -- decoderlock <綠紅藍黃四個數字>
export const STICKER_NO = { green: '1', red: '1', blue: '2', yellow: '9' };   // 啟用碼 1129（綠1 紅1 藍2 黃9）

export const boardSticker: Line[] = [{ text: `〔公告欄右下角貼著一張[綠]綠色[/]的財產標籤：「[綠]No.${STICKER_NO.green}[/]」。〕` }];

// 自動販賣機
export const vendingMenu: PickMenu = {
  prompt: `自動販賣機。側面貼著[紅]紅色[/]的財產標籤：「[紅]No.${STICKER_NO.red}[/]」。投幣孔旁寫著：「僅收贊助者發行之貨幣」。`,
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

// 大頭貼機：拍一張會吐出一張證件照（示意圖）（data/art.ts 的 CLUES.idphoto）
export const photoMenu: PickMenu = {
  prompt: `大頭貼機・退伍紀念版。「拍一張，留住你最好的一面。」機身下方貼著[藍]藍色[/]的財產標籤：「[藍]No.${STICKER_NO.blue}[/]」。`,
  options: [
    {
      label: '拍一張。',
      reply: [{ text: '〔閃光燈一亮。機器喀啦喀啦，吐出一張照片……〕' }],
      view: {
        clue: 'idphoto', title: '列印完成',
        placeholder: '（證件照示意圖）',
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
const trashSticker: Line = { text: `〔垃圾桶上貼著[黃]黃色[/]的財產標籤：「[黃]No.${STICKER_NO.yellow}[/]」。連垃圾桶都有編號。〕` };
export const trashEmpty: Line[] = [trashSticker, { text: '〔裡面是空的。本局連垃圾都很少。〕' }];
export const trashTicket: Line[] = [
  trashSticker,
  { text: '〔裡面有一張揉爛的違規通知單。上面寫著：A001。〕' },
  { who: PLAYER, text: '……是我。' },
];

// 報到口令：加密後寄存在瀏覽器 Local Storage（systems/vault.ts），要用大廳右側的解碼器解開
export const checkinAsk: Line[] = [
  { who: '小記', text: '開始前，請完成報到。請出示「報到口令」。' },
  { who: PLAYER, text: '什麼口令？沒有人跟我說過。' },
  { who: '小記', text: '口令已由贊助者寄存。依《寄存物管理辦法》，本局只能透露：它不在這個畫面上，但離你很近。' },
  { who: '小記', text: '另，寄存物一律加密處理。本局恰好有一台解碼器。恰好。' },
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

// 核章後、還沒輸入啟用碼
export const decoderNeedCode: Line[] = [
  { text: '〔螢幕顯示：「本機尚未啟用，請輸入啟用碼」。下方排著[綠]綠[/]、[紅]紅[/]、[藍]藍[/]、[黃]黃[/]四個色塊，每個色塊底下有一格空白。〕' },
];
export const decoderCodePrompt = '公用解碼器・請輸入啟用碼';
export const decoderCodeWrong: Line[] = [{ who: '解碼器', text: '啟用碼錯誤。' }];
export const decoderUnlocked: Line[] = [
  { text: '〔嗶。四個色塊依序亮起，螢幕上的燈號轉[綠]綠[/]：「本機已啟用」。〕' },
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

// 連鎖：沙發縫（遙控器）→ Wii（看遊戲畫面上的三場得分，加總成四位數熟練度 → 退出磁片）
//      → 書桌電腦（插磁片、SQL 稽核 → 印出稽核報告）→ 抽屜字母鎖（報告頁尾二進位）
//      → 打開後直接結算（收假記憶／選擇 1 已移除）。書架、冰箱是探索用的擺設。
// 刻意不給導覽與提示，讓他自己摸索；答錯一律跳懲罰轉盤。

export const homeIntro: Line[] = [
  { text: '〔門一關上，屋裡一片漆黑。〕' },
  { who: '小記（畫外）', text: '第一科，居家自理。評估受評人是否還記得這個家怎麼運作。' },
  { who: '小記（畫外）', text: '本局不提供導覽。不過，連燈都不會開的話，本局會很困擾。' },
];

// 第一科：左上角的「評估項目」（只說要做什麼、不說怎麼做；做完一項換下一項）
export const CH1_TASKS = {
  light: '評估項目：恢復室內照明',
  tv: '評估項目：恢復客廳娛樂設備運作',
  disk: '評估項目：讀取來路不明的磁片',
  report: '評估項目：處理稽核報告',
};

// 沙發
export const sofaFind: Line[] = [
  { text: '〔你把手伸進沙發縫。摸到一支遙控器，還有三枚零錢。〕' },
];
export const sofaAgain: Line[] = [{ text: '〔沙發縫裡只剩零錢。本局不予沒收。〕' }];

// Wii
export const wiiNoRemote: Line[] = [{ text: '〔電視櫃裡的 Wii 待機燈亮著。遙控器不在附近。〕' }];
export const wiiScreenTitle = 'Wii';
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

// 次臥儲物櫃（字母鎖，答案在稽核報告頁尾的二進位）
export const drawerLocked: Line[] = [{ text: '〔白色鐵架上的一個收納箱，掛著一個字母鎖。〕' }];
export const drawerPrompt = '儲物櫃・字母鎖';
export const drawerWrong: Line[] = [{ text: '〔鎖紋風不動。〕' }];
export const drawerOpen: Line[] = [
  { text: '〔喀。收納箱開了。裡面空空的，只貼著一張便條：「第一科，合格。」〕' },
];
export const drawerAgain: Line[] = [{ text: '〔那個收納箱空了。〕' }];

// 家裡的探索台詞（data/rooms.ts 家具的 act 對到這裡的 key）
export const fridgeLook: Line[] = [
  { text: '〔冰箱門上貼著一張便條：「【冰箱便條】」〕' }, // TODO 冰箱便條內容（可留一句話給他）
];
export const HOME_LOOKS: Record<string, Line[]> = {
  kitchenCounter: [
    { text: '〔水槽擦得很亮，一個碗都沒有。看得出來最近沒什麼人開伙。〕' },
  ],
  kitchenStove: [
    { text: '〔瓦斯爐和水槽連成一整條流理台，擦得很亮。〕' },
    { text: '〔爐面乾乾淨淨，沒有一點油漬。……本局懷疑這個爐子從沒點過火。〕' },
  ],
  fridge: fridgeLook,
  guitar: [{ text: '〔一把深咖啡色的吉他靠在牆邊，琴弦上積了一點灰。〕' }],
  guitar2: [{ text: '〔門邊還有一把淺木色的吉他。這個家為什麼有兩把吉他，本局不予置評。〕' }],
  lowcab: [{ text: '〔沙發旁的灰色櫃子。關得緊緊的。〕' }],
  table: [{ text: '〔深灰色的桌子，桌面收得很乾淨。乾淨到有點可疑。〕' }],
  tv: [{ text: '〔電視是關著的。螢幕映出你的臉，看起來有點累。〕' }],
  hanger: [{ text: '〔門邊的白色晾衣桿上掛著一件迷彩服。退伍了，還捨不得收起來。〕' }],
  appliances: [{ text: '〔白色的氣炸鍋、電鍋、飲水機排成一排。〕' }],
  trash: [{ text: '〔灰色垃圾桶。空的，今天的垃圾已經倒過了。〕' }],
  shoe: [{ text: '〔鞋櫃上放著鑰匙盤。你的軍靴被塞在最裡面。〕' }],
  bedMaster: [{ text: '〔雙人床。白色的熊佔據了你的枕頭。床頭的小燈還亮著。〕' }],
  chair: [{ text: '〔人體工學椅。兩張，一人一張。坐起來比營舍的板凳舒服太多。〕' }],
  closet: [{ text: '〔衣櫃塞得滿滿的。粉紅色的那幾件不是你的，你的被擠到最旁邊。〕' }],
  mirror: [{ text: '〔全身鏡。鏡子裡的你，頭髮還是當兵的長度。〕' }],
  // 不是家具的東西（rooms.ts 的 looks）
  balcony: [{ text: '〔落地窗外是陽台和夕陽。窗上貼著一張小字條：「本區不在評估範圍內」。〕' }],
  frames: [{ text: '〔牆上的相框。走廊的燈光照得剛剛好。〕' }],
  windowMaster: [{ text: '〔淺藍色窗簾。外面的天空是橘色的，看起來還不想天黑。〕' }],
  faceRug: [{ text: '〔臉形地墊。它一直在看你。〕' }],
  bathMat: [{ text: '〔灰色腳踏墊，踩起來軟軟的。洗完澡請在這裡站好再出去。〕' }],
  fan: [{ text: '〔白色立扇。開著冷氣還開電扇，是這個家的基本配備。〕' }],
  bedSecond: [{ text: '〔灰色格紋床單鋪得整整齊齊。床尾的小桌上有一盞檯燈。〕' }],
  dehumid: [{ text: '〔除濕機的水箱已經滿了。〕' }],
  rack: [{ text: '〔曬衣架上蓋著灰色和條紋的布。〕' }],
  wardrobeS: [{ text: '〔米白色的開放式衣櫃，左邊有一條紅邊。衣服塞得滿滿的。〕' }],
  cart: [{ text: '〔推車上擺滿瓶瓶罐罐。你認得的只有洗髮精。〕' }],
  basin: [{ text: '〔洗手台上放著兩支牙刷。鏡子前的玻璃板擺滿了你叫不出名字的瓶子。〕' }],
  toilet: [{ text: '〔馬桶。蓋子是掀起來的。……本局不予置評。〕' }],
  shower: [{ text: '〔淋浴間的置物架。沐浴乳快用完了。〕' }],
  dehumidBath: [{ text: '〔廁所也有一台除濕機。這個家跟濕氣的戰爭從未停歇。〕' }],
  basket: [{ text: '〔洗衣籃。裡面的衣服已經堆成一座小山了。〕' }],
  bathtrash: [{ text: '〔腳踩式垃圾桶。踩一下，蓋子彈開，又關上。〕' }],
};

// 未開放的門（data/rooms.ts 門的 seal）互動時的台詞。{label} 會換成「第一科」之類，{door} 換成門的名稱
export const sealLook: Line[] = [
  { text: '〔{door}：本區域依規定暫停開放，{label}合格前不得進入。〕' },
];
export const doorSealLook: Line[] = [
  { text: '〔大門：受評人於評估期間不得外出，{label}合格前不得離開。〕' },
  { who: PLAYER, text: '……這是我家耶。' },
];

// ── 書桌電腦：SQL 謎題 ──

// SQL 稽核的答案：整年沒有任何 commit 的成員的暱稱（profiles 表）。目前是「管委會」（管理委員會）。改這裡的同時，要用 npm run hash -- shelf <暱稱> 更新 answers.ts
export const SHELF_NICKNAME = '管委會';

const q = (s: string) => "'" + s.replace(/'/g, "''") + "'";

// 難度：commits 只記「author_email」，要先靠 emails 表把同一個人的多個信箱合起來（有人用過三個信箱），
// 再到 profiles 表查暱稱。單看 members 或單純 JOIN 一個信箱會找錯人。唯一沒有任何 commit 的是第 7 號（管理委員會）；她（第 4 號贊助者）和玩家都是用別的信箱 commit 的。
// TODO 日期可改成實際服役期間；人名都是遊戲角色（第 3 號是玩家自己填的名字）
export const shelfSql = (player: string) => `
CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL);
INSERT INTO members VALUES
  (1, '小記', 'bot'),
  (2, '班長', 'reviewer'),
  (3, ${q(player)}, 'owner'),
  (4, '贊助者', 'owner'),
  (5, '鄰居阿姨', 'watcher'),
  (6, 'Wii', 'device'),
  (7, '管理委員會', 'admin');

CREATE TABLE emails (member_id INTEGER NOT NULL, email TEXT NOT NULL);
INSERT INTO emails VALUES
  (1, 'kiki@bureau.gov'), (1, 'noreply@bureau.gov'),
  (2, 'squad@army.mil'), (2, 'leader@army.mil'),
  (3, 'me@home.local'), (3, 'soldier@army.mil'), (3, 'me+leave@home.local'),
  (4, 'her@home.local'), (4, 'sponsor@bureau.gov'),
  (5, 'auntie@neighbor.tw'),
  (6, 'wii@home.local'),
  (7, 'admin@building.tw'), (7, 'elevator@building.tw');

CREATE TABLE commits (id INTEGER PRIMARY KEY, author_email TEXT NOT NULL, message TEXT NOT NULL, committed_on TEXT NOT NULL);
INSERT INTO commits (author_email, message, committed_on) VALUES
  ('sponsor@bureau.gov', 'docs: 贊助款已撥付，請放心惡搞', '2025-10-02'),
  ('soldier@army.mil', 'chore: 收假報到', '2025-10-06'),
  ('leader@army.mil', 'feat: 新增晚點名', '2025-10-07'),
  ('wii@home.local', 'perf: 使用者熟練度大幅提升', '2025-10-19'),
  ('noreply@bureau.gov', 'chore: 公文格式第 37 版', '2025-11-02'),
  ('auntie@neighbor.tw', 'docs: 回報你家陽台燈沒關', '2025-11-15'),
  ('soldier@army.mil', 'fix: 棉被摺成豆腐乾', '2025-12-01'),
  ('ghost@unknown.tw', 'chore: 不知道是誰的 commit', '2025-12-12'),
  ('wii@home.local', 'perf: 使用者熟練度又提升了', '2025-12-24'),
  ('squad@army.mil', 'revert: 取消本週放假', '2026-01-09'),
  ('sponsor@bureau.gov', 'fix: 把他的零食換成蔬菜', '2026-03-02'),
  ('auntie@neighbor.tw', 'chore: 電梯保養公告（代為轉貼）', '2026-02-20'),
  ('wii@home.local', 'feat: 解鎖隱藏關卡', '2026-03-14'),
  ('kiki@bureau.gov', 'fix: 蓋章位置偏移 0.5mm', '2026-04-01'),
  ('auntie@neighbor.tw', 'docs: 回報你家燈又沒關', '2026-05-30'),
  ('me+leave@home.local', 'feat: 五分鐘內洗完澡', '2026-07-11'),
  ('wii@home.local', 'perf: 使用者熟練度突破天際', '2026-08-08'),
  ('noreply@bureau.gov', 'docs: 本局不予置評', '2026-09-30');

CREATE TABLE profiles (member_id INTEGER PRIMARY KEY, nickname TEXT NOT NULL, note TEXT);
INSERT INTO profiles VALUES
  (1, '小記', '客服'),
  (2, '班長', '管束中'),
  (3, ${q(player)}, '本人'),
  (4, '局長代理', '贊助者'),
  (5, '阿姨', '關心中'),
  (6, '遊戲機', '待機'),
  (7, ${q(SHELF_NICKNAME)}, '公告中');
`;

export const shelfConsole = {
  title: 'home.git ・ 成員稽核終端機',
  // 不給資料表結構，讓他自己查（起手式只列出有哪些表）
  brief: '任務：找出服役期間<b>沒有任何 commit</b> 的成員（同一個人可能不只用一個信箱），提交她在 profiles 裡的暱稱。',
  initialQuery: "SELECT name FROM sqlite_master WHERE type = 'table';",
  answerPlaceholder: '受理答案：輸入該成員的暱稱',
};

// 答錯時（轉完懲罰轉盤後）顯示在終端機狀態列
export const shelfWrong = '查無此結果。本局已記錄在案。';

export const chapter1End: Line[] = [
  { who: '小記', text: '第一科通過。先別急著出門，第二科還在你家。' },
];

// 左上角的科目名稱
export const CHAPTER_TITLES = { ch1: '第一科・居家自理能力', ch2: '第二科・居家搜查' };

// ════════ 第二科・實境搜查（遊戲裡的家＝藏寶圖，見 data/hunt.ts） ════════

export const huntIntro: Line[] = [
  { who: '小記（畫外）', text: '第二科，居家搜查。' },
  { who: '小記（畫外）', text: '贊助者在你家的各個角落留了一些證物。' },
  { who: '小記（畫外）', text: '發光的家具，就是下一件要調查的地方。仔細看證物上寫的東西，解出暗碼，回報給本局。' },
  { who: '小記（畫外）', text: '搜查期間請勿破壞公物。贊助者的東西也算公物。' },
];
// 開場小記說完後跳出的公文
export const huntWarrantTitle = '搜查令';
export const huntWarrant = `退伍輔導局　搜查令

案　　由：受評人居家自理能力複查
搜查範圍：受評人住所
應扣證物：共七件
執行方式：依發光之家具逐件調查，
　　　　　解出證物上之暗碼後，回報本局。
注意事項：暗碼所需資料，皆已出現於本局評估過程中。

局長（贊助者代理）`;
export const huntHud = '證物 {n}/{all}・下一個在：{room}';
export const huntBanner = '證物 {n} / {all}　登記完成';
// 走進目標所在的房間時（每個證物只說一次）
export const huntHere: Line[] = [{ who: '小記（畫外）', text: '就是這個房間。發光的那件，請到現實中翻一翻。' }];
// 每個證物找到後小記的評語（順序對應 data/hunt.ts；換藏寶點時一起改）
export const huntFound: Line[][] = [
  [{ who: '小記（畫外）', text: '號碼牌和零錢，都在你身上。本局只是想確認你有沒有弄丟。' }],
  [{ who: '小記（畫外）', text: '二進位。恭喜，你的腦袋比本局的叫號機好用。' }],
  [{ who: '小記（畫外）', text: '顏色辨識正常。看來受評人沒有色盲，本局放心了。' }],
  [{ who: '小記（畫外）', text: '聚寶盆。數完請放回去，一枚都不能少。' }],
  [{ who: '小記（畫外）', text: '沙發。第一科你已經翻過縫隙了，這次證物就在上面。本局佩服你的耐心。' }],
  [{ who: '小記（畫外）', text: '冰箱。請不要順便吃東西。這是搜查，不是宵夜。' }],
  [{ who: '小記（畫外）', text: '廁所收納櫃。字是反的，不是你眼花。' }],
];
export const huntLook: Line[] = [{ text: '〔它在發光。上面好像放著一件證物。〕' }];
export const huntPrompt = '請輸入證物上的暗碼。';
export const huntFlipText = '對著鏡子看';
export const huntClueActions = ['輸入暗碼', '先不要'];
// 沒有謎題的點（data/hunt.ts 裡沒填 answer 的）
export const huntPieceAsk = '這裡沒有謎題，只有一件小東西。收好了嗎？';
export const huntPieceOptions = [{ label: '收好了' }, { label: '還沒找到' }];
export const huntCancel: Line[] = [{ who: '小記（畫外）', text: '查無報告。想好暗碼再來。' }];
export const huntWrong: Line[] = [{ who: '小記（畫外）', text: '與證物不符。依規懲處。' }];
export const huntRight: Line[] = [{ who: '小記（畫外）', text: '證物核對無誤。登記完成。' }];
export const huntNext: Line[] = [{ who: '小記（畫外）', text: '下一件證物在{room}。' }];
// 第二科過關後，大門可以互動：出門前小記再確認一次
export const frontDoorPrompt = '七件證物都登記好了。準備外出了嗎？本局只問一次。';
export const frontDoorOptions = [{ label: '準備好了，出發' }, { label: '再等等' }];
export const huntDone: Line[] = [
  { who: '小記（畫外）', text: '最後一件證物核對無誤。' },
  { who: '小記（畫外）', text: '七件證物全數登記完成，第二科合格。' },
  { who: '小記（畫外）', text: '大門已解封。第三科是外勤，地點由贊助者帶路。準備好了再出門。' },
];

// ════════ 施工中（第二科之後還沒做） ════════

export const wipLines: Line[] = [
  { who: '小記', text: '第三科施工中。本局預算由贊助者核撥，目前仍在審核。' },
  { who: '小記', text: '建議受評人現在去跟她說聲謝謝。據傳可加速審核流程。' },
];

export const wipRestartPrompt = '要從頭重新評估嗎？';
export const wipRestartOptions = [{ label: '重新開始（清除存檔）' }, { label: '先不要' }];

// ── 役期紀錄冊（成就小書）──
// 序幕報到完成後，小記發給他（接在 checkinRight 後面）
export const bookGive: Line[] = [
  { who: '小記', text: '另外，這是您的《役期紀錄冊》。' },
  { who: '小記', text: '贊助者表示，你們的第一年役期有部分紀錄尚未歸檔。評估每推進一段，本局就補歸檔一頁。' },
  { who: '小記', text: '另附獎懲紀錄。您的一舉一動，本局都會記下來。' },
  { text: '〔獲得《役期紀錄冊》。標題列多了一本冊子，隨時可以翻開。〕' },
];

export const BOOK_UI = {
  title: '役期紀錄冊・第一年',
  tabTime: '時間線',
  tabAwards: '附錄：獎懲紀錄',
  progress: '已歸檔 {n} / {all} 頁',
  awardsProgress: '已核定 {n} / {all} 筆',
  secret: '機密',
  locked: '隨評估進度自動歸檔。',
  next: '下一頁',
  nextBlank: '本頁尚未發生。',
  pending: '未核定',
};

// ════════ 第五科・結訓（分岔 → A 公文地獄／B 夜間潛入 → 送回分岔點 → 真結局）════════
// 場景：Fork（巷口）、HallA（正規線）、HallB（叛逃線）、Finale（真結局）。
// 實體獎品（信封、紅內褲＋小卡、手作小書）遊戲裡不寫藏哪：普通結局由贊助者本人親自發放、真結局引導去信箱找信，其餘由她親手交給他。

// 第四科過關後的轉場資料（第四科做好後在它的結尾 scene.start('Transition', FORK_TRANSITION)）
export const FORK_TRANSITION = { to: 'Fork', step: 5, total: 5, title: '通過', line: '第五科：結訓', nextLabel: '退伍輔導局' };

// ════════ 第三科・戶外活動（外勤驗證）════════
// 現場答案已定（4 個字，雜湊在 answers.ts 的 field）。換答案：npm run hash -- field <答案>，貼進 answers.ts，
//   並把 FIELD_LEN 改成字數（＝外勤驗證頁的格數＝後陽台門鎖輸入時的字數）。外勤驗證頁（<遊戲網址>/?field）已不再給玩家 QR code；遊戲內改成請他向贊助者索取驗證，頁面僅保留作備用。
export const FIELD_LEN = 4;
export const FIELD_HINTS = ['提示：是招牌上最大的字。', '提示：和營業狀態有關。'];
export const fieldTexts = {
  title: '退伍輔導局・外勤驗證',
  sub: '外勤專用頁面（受評人本人使用）',
  req: (n: number) => `請輸入現場看到的詞（${n} 個字）。答錯不受懲處，本局只是在旁邊看著。`,
  submit: '送出驗證',
  ok: '外勤驗證通過。請回到遊戲，在家裡後陽台的門輸入同一個詞。',
  done: '已通過',
  bad: '查無此答案。請再看一次現場。',
};

export const ch3Out: Line[] = [
  { who: '小記', text: '受評人準備外出。依規定，外勤須有人陪同。' },
  { who: '小記', text: '本局已確認：贊助者就在你旁邊。' },
  { who: '小記', text: '外勤地點是附近的便民服務站。請找到招牌上的詞，並記下來。' },
  { who: '小記', text: '回家後，在後陽台的門輸入同一個詞。本局在家等你。' },
  { text: '〔大門開了。你們走了一小段路，在服務站前停下來。〕' },
];
export const fieldPhotoTitle = '外勤現場・招牌';
export const fieldPhotoAfter: Line[] = [
  { who: '小記（畫外）', text: '現場已確認。請記得那四個字。' },
  { text: '〔你們走回家。路上沒有人說話，只有贊助者偷笑。〕' },
];
export const CH3_TASKS = {
  go: '評估項目：外勤中，記下招牌上的詞',
  lock: '評估項目：回家，把現場的詞輸入後陽台的門',
};
export const CH4_TASK = '評估項目：到客廳電視前，接受結訓筆試';
export const frontDoorAgain: Line[] = [
  { text: '〔大門。外勤已經完成了。你翻了翻手機裡拍的招牌照片。〕' },
];
export const balconyLockLook = (n: number): Line[] => [
  { text: `〔後陽台的門上有一個密碼鎖：${n} 個字的格子，要輸入的是文字，不是數字。〕` },
];
export const balconyPrompt = '後陽台・請輸入現場看到的詞';
export const balconyWrong: Line[] = [{ text: '〔鎖頭喀了一聲，沒有反應。本局不懲處，只是用眼神看著你。〕' }];
export const balconyOpen: Line[] = [
  { text: '〔喀。後陽台的門開了，涼風灌進來。〕' },
  { who: '小記（畫外）', text: '現場答案核對無誤。第三科合格。' },
  { who: '小記（畫外）', text: '後陽台已解封。洗衣機的內容物，本局不負責。' },
];
export const ch3End: Line[] = [
  { who: '小記（畫外）', text: '接下來是第四科：結訓筆試。' },
  { who: '小記（畫外）', text: '請到客廳電視前就座。本局會在電視上出題。' },
];

// ── 後陽台小場景（scenes/Balcony.ts）──
// 後陽台只是單純的互動場景（沒有日期暗示、沒有解鎖小書頁）。
export const BALCONY_LOOKS: Record<string, Line[]> = {
  washer: [{ text: '〔洗衣機。滾筒裡只有一隻襪子。……永遠只有一隻。〕' }],
  washer2: [{ text: '〔你又開了一次洗衣機。這次裡面是空的。你有一種被洗衣機耍了的感覺。〕' }],
  rack: [{ text: '〔曬衣架上掛著：軍綠色內衣、灰色 T 恤、一條被曬到變硬的毛巾。〕' }],
  plant: [{ text: '〔後陽台的盆栽。葉子上貼著：「請勿澆水。你不是它主人。」〕' }],
  slippers: [{ text: '〔一雙拖鞋。左右腳尺寸不同。……本局不予置評。〕' }],
  view: [
    { text: '〔欄杆外是別人家的後陽台，也在曬衣服。大家都過得很平凡。〕' },
    { who: PLAYER, text: '……原來外面是這個樣子。' },
  ],
  basket: [{ text: '〔洗衣籃。裡面是待洗衣物，最上面那件是你的。……不是遊戲裡的，是真的。〕' }],
};
export const balconyBack: Line[] = [{ text: '〔你回到客廳。電視自己亮了。〕' }];

// ════════ 第四科・結訓筆試（scenes/Quiz.ts；題目在 data/quiz.ts）════════
export const quizIntro: Line[] = [
  { text: '〔電視亮了。雜訊閃了幾下，畫面裡出現小記。〕' },
  { who: '小記（視訊）', text: '第四科：結訓筆試。共 10 題，選擇題。' },
  { who: '小記（視訊）', text: '每題限時 5 秒。超時，視同答錯。' },
  { who: '小記（視訊）', text: '答對 7 題及格。不及格，不重考。' },
  { who: PLAYER, text: '……不重考？那不及格要怎樣？' },
  { who: '小記（視訊）', text: '不予置評。請作答。' },
];
export const quizPass: Line[] = [
  { who: '小記（視訊）', text: '評分完畢。答對 {score} 題，及格。' },
  { who: '小記（視訊）', text: '本局對你的社會適應能力，感到……可以接受。' },
];
export const quizPerfect: Line[] = [{ who: '小記（視訊）', text: '全對。……本局懷疑你事先看過考卷。' }];
export const quizFail: Line[] = [
  { who: '小記（視訊）', text: '評分完畢。答對 {score} 題，不及格。' },
  { who: PLAYER, text: '……所以？' },
  { who: '小記（視訊）', text: '依規定，不及格者不重考。' },
  { who: '小記（視訊）', text: '但是——贊助者剛剛簽了一份《補考免除同意書》。' },
  { who: PLAYER, text: '她什麼時候簽的？' },
  { who: '小記（視訊）', text: '開場前。她說「他一定會不及格」。' },
  { who: '小記（視訊）', text: '依規，補考免除者須接受懲罰轉盤一次。請。' },
];
export const quizFailAfter: Line[] = [{ who: '小記（視訊）', text: '轉盤結案。第四科，視同通過。' }];
export const quizTimeout: Line[] = [{ who: '小記（視訊）', text: '時間到。視同答錯。本局的時間很寶貴。' }];
export const quizAsk = (n: number, total: number, q: string) => `第 ${n} / ${total} 題　${q}`;

// 筆試結束後、電視關掉前的答題回顧（唯讀）
export const quizReviewAsk = '要不要看答題回顧？（小記：本局不保證你看了會比較開心。）';
export const quizReviewOptions = ['回顧', '直接繼續'];
export const quizReviewUi = {
  head: (n: number, total: number) => `答題回顧　${n} / ${total}`,
  ok: '✔ 正確', bad: '✘ 錯誤', timeout: '✘ 超時',
  yours: '你的作答：', answer: '正解：', none: '（超時未答）',
  summary: '評分總結',
  score: (s: number, total: number) => `${s} / ${total}`,
  pass: (need: number) => `及格（及格線 ${need} 題）`,
  fail: (need: number) => `不及格（及格線 ${need} 題）`,
  prev: '◀ 上一頁', next: '下一頁 ▶', done: '繼續 ▶', hint: '← → 翻頁　Enter 繼續',
};

export const ch4End: Line[] = [
  { who: '小記', text: '四科都過了。回局裡辦結訓吧。' },
  { who: '小記', text: '證明在櫃台等你。' },
  { text: '〔電視關了。〕' },
];

// ── 分岔：路上 ──
export const forkIntro: Line[] = [
  { text: '〔你走出大門。巷口站著一個人：藍白拖、腰包。〕' },
  { who: '大叔', text: '欸，是你喔！' },
  { who: '大叔', text: '上次那樣……算了，不提了。' },
  { who: '大叔', text: '你要去輔導局？那邊很難辦欸。' },
];
// 看起來只是一句普通對話的選項，不能讓人一看就知道是分岔
export const forkPrompt = '要不要跟我走？我知道別條路。';
export const forkLabels = ['不用，謝謝。', '……哪條路？'];
export const forkClosedTag = '（已結案）';
export const forkClosed: Line[] = [
  { who: '大叔', text: '那條路你不是走過了嗎？' },
  { who: '大叔', text: '換一個。' },
];
export const forkGoA: Line[] = [
  { who: '大叔', text: '喔。那你去吧。' },
  { who: '大叔', text: '……排隊小心點。' },
];
export const forkGoB: Line[] = [
  { who: '大叔', text: '跟我來就知道。' },
];
// 看完一個結局被送回巷口（A 在前面，B 在前面是同一句）
export const forkBack: Line[] = [
  { who: '小記（畫外）', text: '你還有另一件案子沒結。' },
  { text: '〔畫面一黑。又是那個巷口。〕' },
  { who: '大叔', text: '欸，是你喔！' },
];

// ── 5A 正規結訓線・公文地獄 ──
export const hallAIntro: Line[] = [
  { text: '〔輔導局大廳。櫃台變成好幾個窗口，每個窗口後面坐的都是小記。〕' },
  { who: PLAYER, text: '……全部都是妳？' },
  { who: '小記', text: '人手不夠。' },
  { who: '小記', text: '這張蓋章單，蓋滿三個章就能領《自由人證明》。哪個窗口蓋哪個章，順序隨你。' },
  { text: '〔你拿到一張蓋章單：戶籍章、主管章、號碼章，三個空格。〕' },
];
export const stampSheetLabel = '蓋章單';
export const stampNames = ['戶籍', '主管', '號碼'];

export const windowPrompt = '請問要辦什麼業務？';
export const windowOptions = ['辦理蓋章。', '出示物品。', '沒事，我再逛逛。'];
export const showPrompt = '要出示什麼？';
export const showNothing = '（沒有東西可以出示）';
export const showCancel = '（收回去）';
export const showWrong: Line[] = [{ who: '小記', text: '……這不是本窗口要的東西。' }];

// 窗口①：戶籍＋財務（無限迴圈）
export const hukouAsk: Line[] = [{ who: '小記（戶籍窗口）', text: '要先有無欠款證明。去財務窗口。' }];
export const hukouLoop: Line[] = [
  { who: '小記（戶籍窗口）', text: '辦身分證明，要無欠款證明。' },
  { who: PLAYER, text: '……' },
];
export const hukouStamp: Line[] = [
  { who: '小記（戶籍窗口）', text: '無欠款證明。有了。' },
  { text: '〔啪。蓋章單上多了戶籍章。〕' },
];
export const hukouDone: Line[] = [{ who: '小記（戶籍窗口）', text: '戶籍章已蓋。其餘請洽其他窗口。' }];
export const financeAsk: Line[] = [{ who: '小記（財務窗口）', text: '辦無欠款證明，要身分證明。去戶籍窗口。' }];
export const financeStamp: Line[] = [
  { text: '〔你把那張照片推進窗口。〕' },
  { who: '小記（財務窗口）', text: '……照片很標準，是本人沒錯。' },
  { who: '小記（財務窗口）', text: '身分證明收訖。這是無欠款證明。' },
];
export const financeDone: Line[] = [{ who: '小記（財務窗口）', text: '無欠款證明已核發。其餘不歸本窗口。' }];

// 窗口②：主管午休
export const bossAsk: Line[] = [
  { text: '〔窗口立著牌子：「主管午休中」。後面傳來打呼聲。〕' },
  { who: '小記（主管窗口）', text: '主管在午休。' },
  { who: PLAYER, text: '要多久？' },
  { who: '小記（主管窗口）', text: '通常四個小時。' },
];
export const bossStamp: Line[] = [
  { text: '〔你把咖啡放到窗口。打呼聲停了。一隻手伸出來，拿走咖啡，蓋了章。〕' },
  { who: '小記（主管窗口）', text: '主管說：味道普通。但章蓋了。' },
];
export const bossDone: Line[] = [{ who: '小記（主管窗口）', text: '主管又睡了。請勿打擾。' }];

// 窗口③：叫號（重新抽號）
export const numberAsk: Line[] = [{ who: '小記（叫號窗口）', text: '這個窗口要重新抽號。抽號機在大廳左邊。' }];
export const numberWait: Line[] = [
  { who: '小記（叫號窗口）', text: '您的號碼是 999。現在叫號：001。' },
  { who: '小記（叫號窗口）', text: '請在座位上等候。' },
];
export const numberNoDraw: Line[] = [
  { who: '小記（叫號窗口）', text: '您還沒重新抽號。' },
  { who: '小記（叫號窗口）', text: '……這張很舊了。請先抽號。' },
];
export const numberStamp: Line[] = [
  { text: '〔你拿出序幕那張 A001 號碼牌。〕' },
  { who: '小記（叫號窗口）', text: 'A001……這張還沒辦完。' },
  { who: '小記（叫號窗口）', text: '請上前。' },
  { text: '〔啪。蓋章單上多了號碼章。〕' },
];
export const numberDone: Line[] = [{ who: '小記（叫號窗口）', text: '號碼章已蓋。請下一位。……沒有下一位。' }];

// 抽號機、販賣機、大頭貼機（公文地獄的解法道具）
export const hallTicketNew: Line[] = [
  { text: '〔抽號機吐出一張新的號碼牌：999。看板跳成：「現在叫號：001」。〕' },
  { who: PLAYER, text: '……前面明明一個人都沒有。' },
];
export const hallTicketAgain: Line[] = [{ text: '〔抽號機螢幕貼著一張紙條：「已修復。請勿再拍。」〕' }];
export const hallCallLabel = '現在叫號 001';

export const hallVendingPrompt = '自動販賣機。投幣孔旁寫著：「僅收贊助者發行之貨幣」。';
export const hallVendingOptions = ['投幣買一罐咖啡。', '抱住它用力搖。', '算了。'];
export const hallVendingNoCoin: Line[] = [
  { text: '〔投幣。機器想了一下，把硬幣吐了出來。〕' },
  { who: PLAYER, text: '……贊助者發行的貨幣，到底是長怎樣。' },
];
export const hallVendingOk: Line[] = [
  { text: '〔你把三枚零錢投進去。販賣機停了一下。這次沒有把硬幣吐出來。咚，一罐咖啡掉了下來。〕' },
  { who: '小記（遠處）', text: '……那是她的零錢。' },
];
export const hallVendingShake: Line[] = [
  { text: '〔你抱住販賣機猛搖。飲料一罐也沒掉，警報倒是響了。〕' },
  { who: '小記', text: '毀損公物未遂。依規懲處。' },
];
export const hallVendingEmpty: Line[] = [{ text: '〔販賣機的補貨燈亮著：「咖啡已售完。（因為你。）」〕' }];

export const hallPhotoNew: Line[] = [
  { text: '〔閃光燈一亮。機器喀啦喀啦，吐出一張照片。背面蓋著：「本局檔案照」。〕' },
];
export const hallPhotoAgain: Line[] = [{ text: '〔機器顯示：「檔案照已列印。再印一張也是一樣的。」〕' }];
export const hallPhotoTitle = '列印完成';

// 臨時加開窗口：懲處折抵（私人梗窗口，可選，只拿嘉獎）
export const bonusSign = '臨時加開';
export const bonusIntro = (n: number): Line[] => n > 0 ? [
  { text: '〔角落多了一張摺疊桌，貼著手寫紙條：「懲處折抵窗口（臨時加開）」。〕' },
  { who: '小記（臨時窗口）', text: `查詢受評人累計懲處：${n} 次。` },
  { who: '小記（臨時窗口）', text: '可以勞務折抵。伏地挺身，一次一下。現在開始。' },
] : [
  { text: '〔角落多了一張摺疊桌，貼著手寫紙條：「懲處折抵窗口（臨時加開）」。〕' },
  { who: '小記（臨時窗口）', text: '查詢受評人累計懲處：0 次。' },
  { who: '小記（臨時窗口）', text: '……真的假的。本局不信。' },
  { who: '小記（臨時窗口）', text: '請以伏地挺身自證清白。十下。' },
];
export const bonusPrompt = '要折抵嗎？';
export const bonusOptions = ['折抵。', '不要，我還想留著。'];
export const bonusDecline: Line[] = [{ who: '小記（臨時窗口）', text: '懲處紀錄保留，利息照算。' }];
export const bonusMash = '伏地挺身　{n} / {all}　（連按 空白／A）';
export const bonusDone: Line[] = [
  { who: '小記（臨時窗口）', text: '動作標準。折抵完畢。' },
  { who: '小記（臨時窗口）', text: '……部隊至少教了你這個。' },
];
export const bonusAgain: Line[] = [{ who: '小記（臨時窗口）', text: '本窗口今日不再受理。請勿炫耀。' }];

// 5A 結尾 → 普通結局（實體獎品：信封，由贊助者本人親自發放。遊戲裡不寫內容）
export const endALines: Line[] = [
  { who: '小記', text: '三個章都有了。' },
  { text: '〔蓋章音效。〕' },
  { who: '小記', text: '《自由人證明》。恭喜。' },
  { who: '小記', text: '另外，結訓獎勵由贊助者本人親自發放。' },
  { who: '小記', text: '請至現場找贊助者領取。本局不代為保管。' },
];
export const endAClose: Line[] = [{ who: '小記', text: '本案件，結案。' }];

// ── 5B 叛逃線・夜間潛入 ──
// 後門開場：進門前先選「脫鞋／不脫」（旗標 bn.shoes），之後被抓時小記會吐槽
export const hallBIntro1: Line[] = [
  { text: '〔大叔帶你繞到輔導局後門。天黑了。〕' },
  { who: '大叔', text: '裡面有個保險櫃，好東西都在裡面。' },
  { who: PLAYER, text: '這是闖空門吧。' },
  { who: '大叔', text: '不是闖空門。是「非預約型結訓」。' },
  { who: PLAYER, text: '……聽起來更可疑了。' },
  { who: '大叔', text: '你放心，我有經驗。上次我也只是在排隊。' },
  { who: PLAYER, text: '你那是插隊。' },
  { who: '大叔', text: '細節。——來，口罩戴上。' },
  { text: '〔大叔遞給你一個口罩。〕' },
  { who: '大叔', text: '沒用，但看起來專業。' },
  { text: '〔你戴上口罩。確實，整個人看起來像要去做壞事的人。〕' },
  { text: '〔後門門口有一排擦得很亮的地磚。〕' },
];
export const shoesPrompt = '進門前，你決定——';
export const shoesOptions = ['脫鞋，拎在手上。', '不脫。我要穿著鞋行動。'];
export const shoesOffLines: Line[] = [
  { text: '〔你把鞋脫了，拎在手上。襪子踩在地磚上，冰涼。〕' },
  { who: '大叔', text: '……你是來闖空門還是來拜訪的？' },
  { who: PLAYER, text: '腳步聲比較小。' },
  { who: '大叔', text: '……有道理。我也脫。' },
];
export const shoesOnLines: Line[] = [
  { text: '〔你穿著鞋，踏進了大廳。鞋跟敲了一聲，還有回音。〕' },
  { who: '大叔（小聲）', text: '……我什麼都沒聽到。' },
];
export const hallBIntro2: Line[] = [
  { text: '〔大廳很暗。一道手電筒的光慢慢掃過來。〕' },
  { who: '大叔（小聲）', text: '看到那道光了嗎？第一下我讓你看清楚。別被照到。' },
  { who: '大叔（小聲）', text: '找空檔，過來我這邊。' },
];
// 手電筒教學：第一次掃很慢，過了這一輪才會加速
export const sweepTutorial = '手電筒掃到你就會被抓　先看它怎麼掃';
export const sweepTutorialDone: Line[] = [{ who: '大叔（小聲）', text: '好，教學結束。她接下來不會再等你了。' }];
// 被抓之後小記對「鞋子」的吐槽（第一次完整版，之後精簡版）
export const shoeQuip = (shoes: string | undefined, n: number): Line[] => {
  if (shoes === 'off') return n === 0
    ? [{ who: '小記', text: '……光腳。本局地板剛拖過，謝謝配合。' }, { who: '小記', text: '（但夜間闖入，不予加分。）' }]
    : [{ who: '小記', text: '……又是那雙襪子。' }];
  if (shoes === 'on') return n === 0
    ? [{ who: '小記', text: '……鞋印。本局地板剛拖過。' }, { who: '小記', text: '清潔費，記在贊助者帳上。' }]
    : [{ who: '小記', text: '……又一排鞋印。' }];
  return [];
};
export const caughtLines: Line[] = [
  { who: '小記', text: '……誰？' },
  { text: '〔你被請回了後門。〕' },
];
export const uncleHint: Line[] = [{ who: '大叔（小聲）', text: '等她轉過去再跑。' }];
export const uncleMeet: Line[] = [
  { who: '大叔（小聲）', text: '來了啊。' },
  { who: PLAYER, text: '現在怎麼辦？' },
  { who: '大叔（小聲）', text: '她一直掃，誰都進不去。得讓她分心。' },
  { who: '大叔（小聲）', text: '手機借我。' },
];
export const phoneScene: Line[] = [
  { text: '〔大叔撥了一通電話。櫃台的電話響了。〕' },
  { who: '大叔（電話）', text: '喂，是我。對，我是贊助者……' },
  { who: '大叔（電話）', text: '……不是，我是她的……合作夥伴。' },
  { text: '〔小記立刻立正，握著話筒站得直直的。手電筒朝上，在天花板畫圈。〕' },
  { who: '大叔（小聲）', text: '快，趁她講電話。她講完幾句，就會掛。' },
];
// 小記講電話的句數＝調虎離山的時間（不用倒數）。每句約 3 秒；最後一句講完，手電筒就放下來
export const PHONE_CALL: string[] = [
  '……是。',
  '……是。贊助者您好。',
  '……關於評估進度，目前……',
  '……是，進度良好。',
  '……是，有人在後門，我會處理。',
  '……是。……是。我知道。',
  '……是，我立刻去巡。',
];
export const phoneHangUp: Line[] = [
  { text: '〔小記放下話筒，整理了一下領口。手電筒又開始掃了。〕' },
  { who: '大叔（小聲）', text: '她講完了。……我剛剛那句「合作夥伴」，聽起來還行吧？' },
];
export const uncleAfter: Line[] = [{ who: '大叔（小聲）', text: '去辦公區。保險櫃在裡面。' }];
export const uncleAfterEnd: Line[] = [{ who: '大叔（小聲）', text: '她講完了。……再找一次空檔吧。' }];

export const nightBoard: Line[] = [
  { text: '〔夜間公告：本局保險櫃密碼，為本局下班時間。不含冒號。〕' },
  { text: '〔失物招領：主管外套遺留於等候椅，請失主領回。（讀卡機只認制服。）〕' },
  { text: '〔外套尺寸：M。請失主勿穿著本局拖鞋離開。〕' },
  { text: '〔下方小字：本局沒有加班費。〕' },
];
export const benchPaper: Line[] = [{ text: '〔等候椅旁的舊報紙。頭版：「本局昨日無事」。副標：「前日亦同」。〕' }];
export const benchCoffee: Line[] = [{ text: '〔一杯冷掉的咖啡。冷到你懷疑它是上個會計年度留下的。杯身寫著：「別人的」。〕' }];
export const counterSign: Line[] = [{ text: '〔櫃台上立著一塊服務時間牌：「服務時間　依規定。」〕' }];
export const counterOnPhone: Line[] = [{ who: '小記（講電話中）', text: '……是。是。我知道。' }];

export const readerLocked: Line[] = [
  { text: '〔辦公區的門上有讀卡機，寫著「限主管」。鏡頭轉過來，上下打量你一遍。〕' },
  { text: '〔小螢幕：「身分辨識：訪客（穿著不符）」。〕' },
];
export const readerOk: Line[] = [
  { text: '〔你把主管外套披上。鏡頭轉過來，停了兩秒。〕' },
  { text: '〔讀卡機：「請轉身。確認背影。」〕' },
];
export const readerBack: Line[] = [
  { text: '〔你背對著讀卡機站了一會兒。背後有鏡頭對焦的聲音。〕' },
  { text: '〔嗶。讀卡機亮綠燈：「背影，確認為主管。晚安。」門開了。〕' },
  { who: '大叔（小聲）', text: '……讀卡機認衣服不認人？連背影都認？這間局的資安長是誰？' },
  { who: '大叔（小聲）', text: '我以前也想當主管，因為只要穿外套。' },
];
export const coatFound: Line[] = [
  { text: '〔等候椅的椅背上，掛著一件深灰色西裝外套。領口繡著「主管」。〕' },
  { text: '〔你把它拿走了。小記的手電筒似乎沒有注意到。〕' },
];
export const coatGone: Line[] = [{ text: '〔椅背上空空的。你有種被椅子責怪的感覺。〕' }];
export const safeLook: Line[] = [
  { text: '〔保險櫃，四位數密碼鎖。〕' },
  { text: '〔旁邊貼著一張便條：「時＋分，不含冒號。（辦公區的桌上有人寫過。）」〕' },
];
export const safePrompt = '保險櫃・請輸入四位數密碼';
export const safeWrong: Line[] = [{ text: '〔保險櫃發出刺耳的嗶聲。〕' }];
// 開箱：音樂全停 → 先看到內容 → 大叔沉默兩秒（程式裡 sleep）→ 才開口
export const safeOpenA: Line[] = [
  { text: '〔喀。保險櫃開了。裡面只有一件摺好的紅內褲。〕' },
  { text: '〔所有的背景聲音，都停了。〕' },
];
export const safeOpenB: Line[] = [
  { who: '大叔', text: '……' },
  { who: '大叔', text: '那是我跑路要穿的。送你啦。' },
];
export const lightsOnA: Line[] = [
  { text: '〔小記坐在第七櫃台，手上一杯茶。〕' },
  { who: '小記', text: '本局已等候多時。' },
  { who: '小記', text: '叛逃未遂。' },
];
// 小記評語（依你這一路的選擇；systems/clerkReview.ts 組出來，只影響台詞，不影響結局）
export const reviewIntro: Line[] = [{ who: '小記', text: '依規定，本局宣讀今晚的評語。' }];
export const reviewShoes = { off: '進門脫鞋。地板給予好評。', on: '進門未脫鞋。地板的意見，已轉達拖把。' };
export const reviewDisguise = {
  none: '偽裝紀錄：無。你全程沒被照到。……本局的手電筒很受傷。',
  allOk: '偽裝紀錄：全數成功。本局的盆栽，今晚被你誇到不好意思。',
  mixed: (bad: number) => `偽裝紀錄：失敗 ${bad} 次。本局的塑膠盆栽，表示不認識你。`,
  allBad: (bad: number) => `偽裝紀錄：失敗 ${bad} 次，成功 0 次。……你很有勇氣。`,
};
export const reviewOrder = {
  coatFirst: '先拿外套，再拿鑰匙。有計畫。本局欣賞有計畫的人。',
  keyFirst: '先坐了我的椅子，才穿主管外套。順序，很有個性。',
};
export const reviewFart = '另外，監視室椅墊的聲音，監視器有收音。';
export const reviewTea = (fails: number): string[] => [
  '那杯茶。85 度，剛好。',
  fails === 0 ? '一次就對。……你是不是看過我的便條。' : `你失手了 ${fails} 次。我喝的是第 ${fails + 1} 杯。`,
];
export const lightsOnB: Line[] = [
  { who: '小記', text: '……不過贊助者交代，東西照給。她說待會兒親手交給你。' },
  { who: '小記', text: '本案件，結案。' },
];

// ── 送回分岔點／真結局 ──
export const finaleOpen: Line[] = [
  { text: '〔輔導局大廳。只有第七櫃台亮著，跟第一天一樣。〕' },
  { who: '小記', text: '{name}。兩件案子都結了。' },
];
export const finalePunish = (n: number): Line[] => {
  const l: Line[] = [{ who: '小記', text: `懲處，${n} 次。` }];
  if (n >= 10) l.push({ who: '小記', text: '……目前最高紀錄。' });
  return l;
};
export const finaleAttitude: Record<string, string> = {
  cooperate: '報到那天你說會配合。大致上有。',
  appeal: '申訴單到現在還沒交。',
  refuse: '你的退出申請，還在審。',
};
export const finaleWrote: Line[] = [{ who: '小記', text: '意見箱那封信，她看過了。' }];
export const finaleBook: Line[] = [
  { who: '小記', text: '評估結果，合格。' },
  { who: '小記', text: '冊子翻到最後一頁看看。' },
];
export const finaleClose: Line[] = [
  { text: '〔停頓。〕' },
  { who: '小記', text: '另，有一封信，已送達信箱。' },
  { who: '小記', text: '請去信箱找信。本局建議現在去。' },
  { who: '小記', text: '歡迎回來。' },
  { who: '小記', text: '本局今天下班了。' },
  { text: '〔第七櫃台的燈熄了。〕' },
];

// ── 真結局片尾字幕（scenes/Finale.ts 熄燈後由下往上捲動）──
// t：title 大標、h 小標、r 角色列（名稱 —— 備註）、s 空行、p 一般文字。
// 【】是留給擁有者填的製作人員。名單以程式裡實際出現的說話者為準，依出場順序。
export type CreditRow = { t: 'title' | 'h' | 'r' | 'p' | 's'; a?: string; b?: string };
export const CREDITS: CreditRow[] = [
  { t: 'title', a: '退伍輔導局' },
  { t: 'p', a: '評估合格' },
  { t: 's' }, { t: 's' },
  { t: 'h', a: '特別客串（依出場順序）' },
  { t: 's' },
  { t: 'r', a: '小記', b: '冷面公務員 AI，本局唯一正式員工，今天也沒有下班' },
  { t: 'r', a: '解碼器', b: '公用設備，只會說「啟用碼錯誤」，月薪為零' },
  { t: 'r', a: '鬧事大叔', b: '插隊專業戶，疑似贊助者的同夥' },
  { t: 'r', a: '小記（畫外）', b: '在你家客廳全程旁白，沒付門票' },
  { t: 'r', a: '小記（視訊）', b: '遠端監考官，筆試時視訊不關鏡頭' },
  { t: 'r', a: '巷口的大叔', b: '路邊義務指路，下班後的鬧事大叔' },
  { t: 'r', a: '小記（臨時窗口）', b: '懲處累計次數查詢服務' },
  { t: 'r', a: '小記（叫號窗口）', b: '叫你重新抽號的人' },
  { t: 'r', a: '小記（財務窗口）', b: '無欠款證明，但要先有身分證明' },
  { t: 'r', a: '小記（戶籍窗口）', b: '身分證明，但要先有無欠款證明' },
  { t: 'r', a: '小記（主管窗口）', b: '代替主管說「主管在午休」' },
  { t: 'r', a: '大叔（電話）', b: '喂，是我，我是贊助者' },
  { t: 'r', a: '小記（講電話中）', b: '「……是。是。我知道。」' },
  { t: 'r', a: '小記（對講機）', b: '茶水間的味覺評論家' },
  { t: 'r', a: '小記（遠處）', b: '一眼認出那是她的零錢' },
  { t: 'r', a: '小記（廣播）', b: '保險櫃異常開啟的第一發現者' },
  { t: 'r', a: '小記們（合聲）', b: '全體小記，請留步' },
  { t: 'r', a: '（她）', b: '真正的幕後主謀，全額贊助兼監修' },
  { t: 's' }, { t: 's' },
  { t: 'h', a: '製作人員' },
  { t: 's' },
  { t: 'r', a: '特別感謝', b: '尼（沒有尼沒有這個遊戲）' },
  { t: 'r', a: '美編', b: '製作團隊' },
  { t: 'r', a: '程式', b: 'Claude' },
  { t: 'r', a: '策畫', b: '贊助者' },
  { t: 's' }, { t: 's' },
  { t: 'p', a: '本作品純屬搞笑，如有雷同，那就是你。' },
  { t: 's' },
  { t: 'title', a: '感謝你的遊玩' },
  { t: 's' },
];
export const creditsEnd = { prompt: '本局提醒：下班後仍可重新受評。', again: '重新開始遊戲' };

// ════════ 5B 擴充：夜間潛入（多房間）════════
// 路線：大廳（躲手電筒→大叔打電話→拿主管外套）→ 辦公區（紅外線＋巡邏＋地板出聲）
//   ├ 監視室（輪播畫面、找死角；椅墊下有檔案室鑰匙）
//   ├ 茶水間（照小記口味泡茶引開她）
//   ├ 檔案室（用鑰匙開門；翻公文拼主管室密碼）
//   └ 主管室（保險櫃 1730＋和大叔同時轉鑰匙）→ 回大廳燈亮、小記「本局已等候多時」
// 場景：HallB（大廳）、NightRoom（其餘房間，資料在 data/nightRooms.ts）。


// ── 偽裝橋段：被照到時可以賭一把（每個房間只有一個選項是對的）──
export const disguisePrompt = '被照到了！情急之下，你決定——';
export const disguiseOptions = ['假裝自己是盆栽。', '假裝自己是清潔工。', '假裝自己是日光燈。'];
export const DISGUISE_OK: Record<string, number> = { lobby: 0, office: 1 };
export const disguiseOk: Record<string, Line[]> = {
  lobby: [
    { text: '〔你縮成一團，站得像一盆塑膠盆栽。手電筒在你身上停了三秒。〕' },
    { who: '小記', text: '……這盆栽，剛才不在那裡。' },
    { who: '小記（對著你）', text: '……今天長得挺快。' },
    { text: '〔她點點頭，把手電筒移開。你不確定盆栽被誇獎是不是一件好事。〕' },
  ],
  office: [
    { text: '〔你抓起牆角的拖把，開始認真地拖地。〕' },
    { who: '小記', text: '……這麼晚了還在打掃。辛苦了。' },
    { who: '小記', text: '（本局的清潔工，上個月就裁掉了。）' },
    { text: '〔她停頓了一下，繼續往前走。你的心跳聲比拖把還大聲。〕' },
  ],
};
// 偽裝選錯的吐槽：依「房間 × 選項」；沒有專屬的就用 [選項] 通用版
export const disguiseBad: Line[][] = [
  [{ who: '小記', text: '本局的盆栽是塑膠的。你在呼吸。' }],
  [{ who: '小記', text: '本局沒有清潔工。上個月裁掉了。' }],
  [{ who: '小記', text: '日光燈不會喘氣。' }, { who: '小記', text: '而且日光燈不會戴口罩。' }],
];
export const disguiseBadRoom: Record<string, Record<number, Line[]>> = {
  lobby: {
    0: [{ who: '小記', text: '本局的盆栽是塑膠的。你在呼吸。' }, { who: '小記', text: '而且，盆栽不會在門口穿鞋。' }],
    1: [{ who: '小記', text: '本局沒有清潔工。上個月裁掉了。' }, { who: '小記', text: '而且你手上沒有拖把。你手上什麼都沒有。' }],
  },
  office: {
    0: [{ who: '小記', text: '本局辦公區的盆栽，在你左邊。那盆有葉子。' }],
    2: [{ who: '小記', text: '日光燈在天花板。你在地上。' }],
  },
};
export const disguiseBadLines = (room: string, i: number): Line[] => disguiseBadRoom[room]?.[i] ?? disguiseBad[i];
export const sentBack = (place: string): Line[] => [{ text: `〔你被請回了${place}。〕` }];
export const sentBackLobby: Line[] = [
  { text: '〔你被請回了後門。〕' },
  { text: '〔後門的大叔假裝沒看到你。他在看天花板。〕' },
];
export const plantLook: Line[] = [
  { text: '〔大廳中央的塑膠盆栽，葉片很大。你躲在後面，剛好擋住身體。〕' },
  { text: '〔葉子被你碰一下，沙沙響。……你最好不要亂動。〕' },
];
export const plantRustle = '沙沙——';
export const plantClerk: Line[] = [{ who: '小記', text: '……有風？門窗都關著。' }];

// ── 大廳 ──
export const counterNote: Line[] = [
  { text: '〔櫃台銘牌：「第七櫃台」。〕' },
  { text: '〔抽屜縫夾著一張便條：「茶：烏龍。別的我不喝。」〕' },
];
export const officeDoorIntro: Line[] = [
  { text: '〔門開了。裡面是辦公區，走廊很長，紅色的光線一閃一閃。〕' },
  { who: '大叔（電話）', text: '我在外面把風。有事打給我。' },
  { who: '大叔（電話）', text: '……不要真的打。我電話快沒電了。' },
];

// ── 辦公區 ──
export const officeIntro: Line[] = [
  { text: '〔走廊上有兩道紅外線，輪流閃著。遠處的手電筒光來回晃動。〕' },
  { who: PLAYER, text: '……這是辦公室還是博物館。' },
  { text: '〔左邊是茶水間，右邊是監視室，上方兩扇門貼著「檔案室」和「主管室」。〕' },
];
export const laserHit: Line[] = [{ text: '〔紅外線被切斷。警報嗶了一聲，又自己安靜了。〕' }];
export const squeakText = '吱——';
export const squeakWho = '……誰？';
export const squeakGone = '……老鼠吧。';
export const squeakHint = '站著別動！　三秒';
export const officeIntroFollow: Line[] = [
  { text: '〔飲水機的藍光在牆角一閃一閃。每張桌上的螢幕保護程式，把反光投在天花板上慢慢繞圈。〕' },
  { who: '大叔（電話）', text: '地板有兩塊會吱吱叫。踩到了，她會來看。這時候別動，站著三秒，她就走了。' },
];
export const NIGHT_LOOKS: Record<string, Line[]> = {
  // 三張桌子的便利貼：日常廢話裡夾著真正的數字線索（17 時／第七櫃台／分鐘數 30）
  desk1: [
    { text: '〔桌面貼滿便利貼。「下班了嗎？沒有。」「便當訂了嗎？訂了。吃了嗎？沒有。」〕' },
    { text: '〔桌上放著一份未批的公文：「請於 17 時下班前完成。」〕' },
    { text: '〔「17 時」後面本來還有分鐘數，被人用立可白整個塗掉了。旁邊的便利貼：「立可白借我，謝謝。——還你，用完了。」〕' },
  ],
  desk2: [
    { text: '〔桌牌：「小記　第七櫃台（夜間代班）」。〕' },
    { text: '〔螢幕邊貼著便利貼：「今天的我：已讀。」「明天的我：也已讀。」〕' },
    { text: '〔抽屜裡全是紅色的「不合格」章，數量驚人。其中一顆的握把，被磨得特別亮。〕' },
  ],
  desk3: [
    { text: '〔電腦的螢幕保護程式：「本局為您服務」。服務對象一欄是空的。螢幕的反光，在桌面上慢慢繞圈。〕' },
    { text: '〔便利貼：「冷氣開太強，我是人，不是烏龍。」〕' },
    { text: '〔螢幕邊貼著打卡須知：「本局所有時間，分鐘數一律為 30。不接受 29，也不接受 31。」〕' },
  ],
  water: [{ text: '〔飲水機。藍色的指示燈在夜裡一閃一閃，像在說：「我也想下班。」〕' }],
  trashB: [{ text: '〔垃圾桶裡有一堆用過的烏龍茶包。喝茶的人心意已決。〕' }],
  fridge: [
    { text: '〔冰箱上貼著便條：「糖：不要。我說不要就是不要。」〕' },
    { text: '〔裡面一排布丁，每個都寫著名字。第七櫃台的那個被吃了一半。〕' },
  ],
  cups: [
    { text: '〔杯櫃裡三種杯子：紙杯、印著「贊助者」的馬克杯、和一個杯底寫著「第七櫃台」的白色馬克杯。〕' },
    // TODO（擁有者）：白色馬克杯杯身上的字，之後換成真正的內容
    { text: '〔白色馬克杯的杯身，印著一行小字：【杯身上的字】。〕' },
  ],
  smilecup: [{ text: '〔便條旁立著一個茶杯，上面畫著歪歪的笑臉。笑得有點勉強，像在說：「我知道你在看。」〕' }],
  table: [{ text: '〔桌上放著一份員工旅遊意願調查。勾選的全是「不參加」。〕' }],
  note: [{ text: '〔螢幕邊貼著一張便條：「水溫 85 度。再燙她不喝，再冷她更不喝。」〕' }],
  mug: [{ text: '〔馬克杯上寫著：「世界上最好的主管」。杯底寫著：「（這是她自己買的）」。〕' }],
  copier: [{ text: '〔影印機吐出一張紙。是你的臉。標題：「本局檔案照（已同步存檔）」。〕' }],
  portrait: [
    { text: '〔牆上掛著「模範輔導員」的畫像：一個空白的人形，臉上只有一雙眼睛。〕' },
    { text: '〔你往左走，眼睛往左轉。你往右走，眼睛往右轉。……你決定不再測試了。〕' },
  ],
  bossdesk: [{ text: '〔桌上有一張感謝狀：「贊助者敬贈」。還有一杯沒喝完的茶，涼了。〕' }],
  plant: [{ text: '〔是塑膠盆栽。你剛才的偽裝，原來是這個。〕' }],
  plant2: [{ text: '〔又一盆塑膠盆栽。主管室的這盆，葉子上還貼了一張「請勿澆水」。〕' }],
  dchair1: [{ text: '〔辦公椅。椅背上掛著一件外套，是你剛才那件的同款。……本局採購是批量的。〕' }],
  dchair2: [{ text: '〔辦公椅，坐墊中間凹了一塊。小記每天坐的位置分毫不差。〕' }],
  dchair3: [{ text: '〔辦公椅。扶手上有咬過的痕跡。你決定不去想是誰咬的。〕' }],
  bin: [{ text: '〔垃圾桶裡是被揉掉的紅色「不合格」通知單。你沒有翻，因為上面有你的名字。〕' }],
  bucket: [{ text: '〔拖把和水桶。桶裡的水是熱的。……有人剛用過。〕' }],
  chair2: [{ text: '〔監視室的第二張椅子。椅背上貼著：「這張是備用的，備用的意思是沒人坐」。〕' }],
  boxes3: [{ text: '〔紙箱，封著「待銷毀」。你搖了搖，裡面是一整箱沒有人讀過的申訴單。〕' }],
  boxes2: [{ text: '〔紙箱。裡面全是同一種文具，筆蓋都沒拆。〕' }],
  ladder: [{ text: '〔梯子靠著牆。上面沒有東西，也沒有人知道它為什麼在這裡。〕' }],
  cart: [{ text: '〔推車上堆滿卷宗。最上面一本的封面寫著：「申訴單處理流程（草案，已擱置三年）」。〕' }],
  bchair: [{ text: '〔主管椅。皮革有一點塌，椅背上有一個午睡的人形。主管果然在午休。〕' }],
  trophy: [
    { text: '〔獎盃櫃。三座金色獎盃，底座都刻著同一行字：「年度最佳午休」。〕' },
    { text: '〔旁邊有一張卡片：「恭喜連續三年蟬聯。」〕' },
  ],
  liquor: [{ text: '〔酒櫃。打開一看，每一瓶都是茶葉。小記的主管，同樣愛喝茶。〕' }],
  lamp: [{ text: '〔落地燈。燈罩的角度，剛好能照到那張空白肖像。〕' }],
  golf: [{ text: '〔高爾夫球袋。裡面只有一支球桿，其他全是原子筆。〕' }],
  sofa: [{ text: '〔皮沙發。坐墊中間有一個人形的凹陷，邊緣還有一張壓皺的便條：「午休請勿打擾」。〕' }],
  coffeetable: [{ text: '〔茶几上放著兩個杯子，一個空的，一個印著「贊助者」。……她來過？〕' }],
  globe: [{ text: '〔地球儀。台灣被人用紅筆圈了一圈，旁邊寫著：「出差？」。〕' }],
};
export const NIGHT_DOCS: Record<string, { title: string; text: () => string }> = {
  c1: { title: '懲處簽呈', text: () => `懲處簽呈（受評人：{name}）\n────────────\n累計懲處：${getPunish()} 次\n處理意見：本局深感欣慰\n備註：此人轉盤手氣不佳` },
  c2: { title: '本局沿革', text: () => '退伍輔導局　沿革\n────────────\n成立：第 5 年\n慶祝活動：無\n備註：無人記得' },
  c3: { title: '贊助者來函', text: () => '致　退伍輔導局：\n\n本次評估費用，由我全額負擔。\n請務必認真惡搞。\n\n　　　　　　——贊助者' },
  c4: { title: '預算表', text: () => '項目　　　　　數量\n────────────\n紅內褲　　　　x 1\n手電筒電池　　x 99\n烏龍茶包　　　x ∞\n懲罰轉盤保養費 x 1' },
  c5: { title: '機密：主管室門鎖', text: () => '【機密】主管室門鎖密碼（四位數）\n────────────\n前兩碼：請見辦公區小記的桌牌\n後兩碼：本局成立年數（個位數請補零）\n\n（請勿告訴任何人。尤其是那位大叔。）' },
  c6: { title: '申訴單', text: () => '申訴單　累計 1,024 份\n────────────\n處理狀態：全部未讀\n承辦人：小記\n備註：她有看，只是不想回' },
};
// 櫃面標籤：翻開之前先看到的公文標題（笑點），再接真正的內容
export const CABINET_LABEL: Record<string, string> = {
  c1: '《關於本局咖啡機的 37 次會議紀錄》',
  c2: '《歷屆慶祝活動紀實（空白）》',
  c3: '《贊助者來函（請勿回信，她會直接殺過來）》',
  c4: '《年度預算：電池、茶包與一個轉盤》',
  c5: '《關於「請勿告訴那位大叔」之保密作業程序》',
  c6: '《申訴單（已讀不回專案）》',
};
export const cabinetOpen = (id: string): Line[] => [
  { text: `〔你拉開${id === 'c1' ? '櫃 A' : id === 'c2' ? '櫃 B' : id === 'c3' ? '櫃 C' : id === 'c4' ? '櫃 D' : id === 'c5' ? '櫃 E' : '櫃 F'}。卷宗封面寫著：${CABINET_LABEL[id]}〕` },
];
export const foundE: Line[] = [
  { who: '大叔（電話）', text: '你找到了？……你比我專業。' },
  { who: '大叔（電話）', text: '我剛剛翻了半小時，翻到的都是咖啡機。' },
];
export const archiveLights: Line[] = [
  { text: '〔鑰匙轉動，喀。檔案室的日光燈，一盞一盞亮了起來。〕' },
];
function getPunish() { return (JSON.parse(localStorage.getItem('retire-bureau:save:v1') ?? '{}').flags?.punishNo as number) ?? 0; }

// ── 檔案室／主管室的門 ──
export const archiveLocked: Line[] = [
  { text: '〔檔案室的門上了鎖。門上貼著：「鑰匙由最後離開監視室的人保管。」〕' },
];
export const archiveOk: Line[] = [
  { text: '〔鑰匙插進去，轉了一圈。喀。檔案室的門開了。〕' },
  { who: '大叔（電話）', text: '最後離開監視室的人……是誰？算了，開了就好。' },
];
export const keyFound: Line[] = [
  { text: '〔你坐到椅子上，椅墊有點硬。伸手一摸，墊子底下有一把鑰匙。〕' },
  { text: '〔吊牌：「檔案室」。看來最後離開的人，把椅墊當保險箱。〕' },
];
export const seatFart: Line[] = [
  { text: '〔椅墊發出一聲悠長的「噗——」。你和椅子都沉默了。〕' },
];
export const seatFartAlert: Line[] = [
  { text: '〔遠處巡邏的腳步聲停了一下。……接著，往這個方向多繞了一圈。〕' },
];
export const seatFartText = '噗——';
export const keyGone: Line[] = [{ text: '〔辦公椅。還有一點體溫。……你默默把手縮回來。〕' }];
export const patrolSniff = '……什麼聲音？';
export const bossLocked: Line[] = [{ text: '〔主管室的門上有一個四位數密碼鎖。〕' }];
export const bossCodePrompt = '主管室・請輸入四位數密碼';
export const bossWrong: Line[] = [{ text: '〔鎖頭喀了一聲，沒有反應。〕' }];
export const bossOk: Line[] = [{ text: '〔喀。門開了。裡面一片漆黑，只有保險櫃上的小燈亮著。〕' }];
export const bossRoomIntro: Line[] = [
  { text: '〔主管室。深色木質牆板、厚厚的地毯，一踩下去就沒聲音。〕' },
  { text: '〔牆上「模範輔導員」的畫像，眼睛慢慢轉向你。〕' },
];

// ── 茶水間：泡茶引開小記 ──
export const teaIntro: Line[] = [
  { text: '〔茶具台。熱水、茶包、糖、杯子都在，沒有任何說明。〕' },
  { who: '大叔（電話）', text: '你泡杯茶給她，她就會自己走開。這是組織的慣例。' },
  { who: PLAYER, text: '哪個組織？' },
];
export const TEA_QUESTIONS = [
  { prompt: '水溫？', options: ['65 度（微溫）', '85 度', '100 度（滾燙）'], correct: 1 },
  { prompt: '茶葉？', options: ['紅茶', '烏龍茶', '綠茶', '咖啡'], correct: 1 },
  { prompt: '要加糖嗎？', options: ['無糖', '半糖', '全糖'], correct: 0 },
  { prompt: '用哪個杯子？', options: ['紙杯', '白色馬克杯「第七櫃台」', '印著「贊助者」的馬克杯'], correct: 1 },
];
export const teaBad: Line[] = [
  { text: '〔你把茶端到對講機旁，按下呼叫鈕。〕' },
  { who: '小記（對講機）', text: '……這不是我的口味。' },
  { who: '小記（對講機）', text: '你是誰？……不重要。依規懲處。' },
];
// 每一題要先在別處找到線索才解鎖；沒線索時茶具台只會給你一個問號
export const teaMenuPrompt = '茶具台上有四個標籤，你要先處理哪一項？';
export const TEA_LABELS = ['水溫', '茶葉', '糖', '杯子'];
export const teaLockedLabel = '？？？（還沒有線索）';
export const teaLocked: Line[][] = [
  [{ text: '〔水溫旋鈕沒有刻度。你完全沒頭緒。……先去別的地方找找，有人應該寫過。〕' }],
  [{ text: '〔茶包罐上沒有標籤。你不知道她喝哪一種。……先去別的地方找找。〕' }],
  [{ text: '〔糖罐和代糖並排站著。你不敢亂加。……先去別的地方找找。〕' }],
  [{ text: '〔杯子有好幾種。你不知道哪個是她的。……先去別的地方找找。〕' }],
];
export const teaClueGot = (i: number): Line[] => [{ text: `〔你把線索記在腦中：${TEA_LABELS[i]}。〕` }];
export const teaNoClue: Line[] = [{ text: '〔你還沒有任何一項線索。茶具台沉默地看著你。〕' }];
export const teaRight: Line[] = [{ text: '〔這一項，你確定了。〕' }];
export const teaWrongQuip: Line[][] = [
  [{ text: '〔你試了一下水溫。對講機傳來一聲嘆息。〕' }],
  [{ text: '〔你丟進一包不對的茶。對講機傳來一聲嘆息。〕' }],
  [{ text: '〔你加了不該加的糖。對講機傳來一聲嘆息。〕' }],
  [{ text: '〔你拿了不對的杯子。對講機傳來一聲嘆息。〕' }],
];
// 泡錯：茶水間專屬懲罰（加進轉盤，權重較高）
export const TEA_PUNISH = ['用沒加糖的烏龍洗臉', '對著茶具台鞠躬道歉三次', '把剛剛泡壞的那杯，喝一口（想像的）'];
export const teaBrew: Line[] = [
  { text: '〔水壺開始咕嚕咕嚕。白色的蒸氣從壺嘴冒出來，一路飄到天花板。〕' },
];
export const teaOk: Line[] = [
  { text: '〔你把茶放在門口，按下對講機的呼叫鈕。〕' },
  { who: '小記（對講機）', text: '……有人泡我的茶？' },
  { who: '小記（對講機）', text: '（停頓）……剛好。烏龍、八十五度、無糖。' },
  { text: '〔腳步聲遠去。走廊盡頭的手電筒光不見了。〕' },
  { who: '大叔（電話）', text: '搞定。她今晚不會再出現。' },
];
export const teaDone: Line[] = [{ text: '〔茶具台已經收乾淨了。小記還沒回來。〕' }];

// 喘息點：泡完茶，大叔趁空檔講冷笑話（不影響任何進度）
export const uncleJoke: Line[] = [
  { who: '大叔（電話）', text: '她一時半刻不會回來。喘口氣，我講個笑話。' },
  { who: '大叔（電話）', text: '公文問印章：「你為什麼老是壓著我？」' },
  { who: '大叔（電話）', text: '印章說：「我不壓你，你怎麼會有效力。」' },
  { text: '〔……（沉默三秒）〕' },
  { who: PLAYER, text: '……' },
  { who: '大叔（電話）', text: '你沒笑。沒關係，這個笑話在本局，平均要三年才有人懂。' },
  { who: '大叔（電話）', text: '好，休息夠了。繼續。' },
];

// ── 保險櫃：兩人鎖，要和大叔同時轉 ──
export const syncIntro: Line[] = [
  { text: '〔保險櫃的密碼對了，但面板亮起：「雙人鑰匙，請同步轉動。」〕' },
  { who: '大叔（電話）', text: '另一把鑰匙在我這邊。我數到三，我們一起轉。' },
  { who: '大叔（電話）', text: '等我說「現在」再按，太早太晚都不行。按 空白／A。' },
  { who: '大叔（電話）', text: '要對上三次。失手只退一步，不用整個重來。' },
];
export const syncEarly: Line[] = [{ who: '大叔（電話）', text: '太早了啦！我還沒喊！……退一步，再來。' }];
export const syncLate: Line[] = [{ who: '大叔（電話）', text: '太慢了啦！我手都酸了！……退一步，再來。' }];
export const syncCount = '大叔：三……二……一……';
export const syncGo = '現在！';
export const syncNice: Line[] = [{ who: '大叔（電話）', text: '好！再一次，還差一點。' }];
export const syncDone: Line[] = [{ text: '〔兩把鑰匙同時轉動。喀。〕' }];
export const syncHud = (ok: number) => `同步 ${'●'.repeat(ok)}${'○'.repeat(3 - ok)}`;

// ════════ 5B 追逐戰（小追逐＝偽裝失敗；大追逐＝保險櫃開了之後）════════
export const chaseHud = (n: number) => `追兵逼近！　空白／A：推倒文件櫃擋人　${'●'.repeat(n)}${'○'.repeat(3 - n)}`;
export const chaseMiniOffice: Line[] = [
  { who: '小記', text: '請留步。' },
  { text: '〔她身後的牆縫裡，又走出一位小記。……不，兩位。〕' },
  { text: '〔跑！躲進任何一扇門。〕' },
];
export const chaseMiniLobby: Line[] = [
  { who: '小記', text: '請留步。' },
  { text: '〔櫃台後面又站起來一位小記。〕' },
  { text: '〔跑！躲回後門。〕' },
];
export const chaseMiniSafe: Line[] = [{ text: '〔你甩開了她們。她們在原地整齊地轉向，回去繼續巡邏。〕' }];
export const chaseAlarm: Line[] = [
  { text: '〔警報大作。走廊的紅燈全部亮起。〕' },
  { who: '小記（廣播）', text: '偵測到保險櫃異常開啟。請全體小記前往辦公區。' },
  { who: PLAYER, text: '……全體？' },
  { who: '大叔（電話）', text: '跑！往大廳跑！後門在那邊！' },
  { who: '大叔（電話）', text: '路上有文件櫃，推倒擋她們！按空白！' },
];
export const chaseOfficeGo: Line[] = [
  { text: '〔辦公區的走廊兩端，同時傳來整齊的腳步聲。〕' },
  { who: '小記們（合聲）', text: '請留步。' },
];
export const chaseLobbyGo: Line[] = [
  { text: '〔大廳。所有窗口的小記同時站了起來。〕' },
  { who: '小記們（合聲）', text: '請留步。依規定，離開前請先辦理離局手續。' },
];
// ── 大追逐：門後的迷宮（scenes/ChaseMaze.ts）──
export const mazeIntro: Line[] = [
  { text: '〔走廊盡頭，三扇門並排。身後的腳步聲越來越近。〕' },
  { who: '大叔（電話）', text: '出口都是假的！真的那扇，門上寫的是「請勿進入」！' },
  { who: PLAYER, text: '……為什麼？' },
  { who: '大叔（電話）', text: '她們是公務員。「請勿進入」的門，她們最後才會想到要進。' },
];
export const mazeDoorJoke: Record<string, Line[]> = {
  員工專用: [{ text: '〔你衝進「員工專用」。裡面的員工——不，是儲藏室。〕' }],
  緊急出口: [{ text: '〔你衝進「緊急出口」。緊急狀況是這扇門通到儲藏室。〕' }],
  請勿進入: [
    { text: '〔你衝進「請勿進入」。門在你身後自動鎖上，小記們整齊地停在門外。〕' },
    { who: '小記們（合聲）', text: '……請勿進入。' },
    { text: '〔她們真的沒進來。但是牆壁開始移動。〕' },
  ],
  出口: [
    { text: '〔你衝出門——這是儲藏室。〕' },
    { who: '大叔（電話）', text: '那是假的！風！出口一定有風！' },
  ],
};
export const mazeDoorJokeExtra: Record<string, Line[]> = {
  員工休息室: [{ text: '〔你衝進「員工休息室」。休息室裡沒有員工。只有一箱烏龍茶包，和一把掃把。〕' }],
};
// ── 茶水間：一道隔牆、中間一扇會關上的門（Z 關門）──
export const mazePantryIn: Line[] = [
  { text: '〔下一間是茶水間。一道檔案櫃隔牆把房間切成兩半，正中間留了一扇門。〕' },
  { who: '大叔（電話）', text: '穿過那扇門，回頭按 Z 把門關上！她們撞不開……大概五秒。' },
  { who: '大叔（電話）', text: '對面有個藍色的堵在出口。丟點東西引開她，或者直接衝過去。' },
];
// ── 書庫：中央兩排平行櫃子 ──
export const mazeStacksIn: Line[] = [
  { text: '〔書庫。中央兩排檔案櫃平行排開，櫃子之間只有一條窄窄的走道，缺口還互相錯開。〕' },
  { who: '大叔（電話）', text: '她們看不到你就會繞路。紅的繞外圈、頭上冒問號那種會去堵缺口，別直直往出口衝！' },
  { who: '大叔（電話）', text: '缺口那邊的門可以關，走道盡頭有盆栽可以躲。Z 或 C 都行，按鈕也可以點。' },
];
export const mazeArchiveDoor: Line[] = [{ text: '〔你擠過出口的縫隙，身後的腳步聲沒停。下一間在眼前展開。〕' }];
export const mazePantryDoor: Line[] = [{ text: '〔你衝出茶水間的出口。身後的門被撞開，她們整齊地跌了一地。〕' }];
// ── 追逐中的小記吐槽：被抓住／掙脫成功／沒有地方可躲 ──
export const chaseGrabCalls: string[] = [
  '小記：依規定，請配合約談。',
  '小記：請出示證件。我先扣留您的手。',
  '小記：這位先生，您的動線不符合規定。',
  '小記：抓到了。請簽收。',
];
export const chaseBreakCalls: string[] = [
  '……請勿拉扯公物。',
  '本局不予置評。',
  '掙脫紀錄已登錄。',
  '小記：袖子！我的袖子！',
];
export const chaseNoSpot = '附近沒有可躲的地方';
export const mazeClosetIn: Line[] = [
  { text: '〔……掃把、拖把、一箱烏龍茶包。這是儲藏室，只有一扇門。〕' },
  { text: '〔門縫外有影子在排隊。〕' },
];
export const mazeClosetBack: Line[] = [{ text: '〔你把門推開一條縫，確認影子換班了，閃身出去。〕' }];
export const mazeArchiveIn: Line[] = [
  { text: '〔門後是檔案迷宮。兩排檔案櫃把路擋成蛇形，盡頭有一道出口的光。〕' },
  { who: '大叔（電話）', text: '她們會從後面追，也可能從前面堵你。繞過去！按空白推倒檔案櫃！' },
];
export const mazeConfIn: Line[] = [
  { text: '〔最後一間：會議室。三扇「出口」，沒有一扇看起來比較真。〕' },
  { who: '大叔（電話）', text: '看紙！風會往真的出口吹！' },
];

export const chaseBigCaught: Line[] = [
  { who: '小記們（合聲）', text: '請至櫃台辦理離局手續。' },
  { text: '〔你被請回了原地。……她們還給你重新跑一次的機會。〕' },
];
export const chaseWin: Line[] = [
  { text: '〔你衝向後門，一腳踹開——〕' },
];
// 燈亮之前：先全黑兩秒（程式裡 sleep），小記們齊聲「本局——」
export const blackoutLines: Line[] = [
  { who: '小記們（合聲）', text: '本局——' },
];
export const lightsFlash: Line[] = [
  { text: '〔啪。燈全亮了。所有小記在同一秒停下腳步，整齊劃一地轉向櫃台。〕' },
];
// 手寫小卡特寫（內容逐字照擁有者提供，只分行不改字；之後可換成手寫小卡的圖：data/art.ts 的 CLUES.card）
export const cardLines: string[] = [
  '嘻嘻，恭喜你完成叛逃線了，',
  '獎勵為穿上紅色小褲褲',
  '繼續遊玩遊戲',
  '(不可拿任何物品遮擋)，',
  '一切解釋權由贊助者做主，',
  '不好好做就沒有辦法知道',
  '剩下的獎勵喔',
];
export const cardCaption = '〔贊助者的手寫小卡。〕　（空白／點一下，繼續）';
