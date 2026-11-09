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
export const STICKER_NO = { green: '1', red: '1', blue: '2', yellow: '9' };   // 1129＝交往第一天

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

// 大頭貼機：拍一張會吐出他當兵時的證件照（data/art.ts 的 CLUES.idphoto）
export const photoMenu: PickMenu = {
  prompt: `大頭貼機・退伍紀念版。「拍一張，留住你最好的一面。」機身下方貼著[藍]藍色[/]的財產標籤：「[藍]No.${STICKER_NO.blue}[/]」。`,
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

// 連鎖：沙發縫（遙控器）→ Wii（看她畫的遊戲畫面找四位數 → 退出磁片）
//      → 書桌電腦（插磁片、SQL 稽核 → 印出稽核報告）→ 抽屜字母鎖（報告頁尾二進位）
//      → 錄影帶 → 收假記憶＋選擇 1。書架、冰箱是探索用的擺設。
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
  tape: '評估項目：播放錄影帶',
};

// 沙發
export const sofaFind: Line[] = [
  { text: '〔你把手伸進沙發縫。摸到一支遙控器，還有三枚零錢。〕' },
];
export const sofaAgain: Line[] = [{ text: '〔沙發縫裡只剩零錢。本局不予沒收。〕' }];

// Wii
export const wiiNoRemote: Line[] = [{ text: '〔電視櫃裡的 Wii 待機燈亮著。遙控器不在附近。〕' }];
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

// 次臥儲物櫃（字母鎖，答案在稽核報告頁尾的二進位）
export const drawerLocked: Line[] = [{ text: '〔白色鐵架上的一個收納箱，掛著一個字母鎖。〕' }];
export const drawerPrompt = '儲物櫃・字母鎖';
export const drawerWrong: Line[] = [{ text: '〔鎖紋風不動。〕' }];
export const drawerOpen: Line[] = [
  { text: '〔喀。收納箱裡躺著一捲錄影帶。〕' },
];
export const drawerAgain: Line[] = [{ text: '〔那個收納箱空了。〕' }];

// 家裡的探索台詞（data/rooms.ts 家具的 act 對到這裡的 key）
export const fridgeLook: Line[] = [
  { text: '〔冰箱門上貼著一張便條：「【冰箱便條】」〕' }, // TODO 冰箱便條內容（可留一句話給他）
];
export const HOME_LOOKS: Record<string, Line[]> = {
  kitchenCounter: [
    { text: '〔瓦斯爐和水槽連成一整條流理台，擦得很亮。〕' },
    { text: '〔水槽裡一個碗都沒有。看得出來最近沒什麼人開伙。〕' },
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
  { text: '〔你把錄影帶塞進客廳那台老錄放影機。雜訊閃了幾下。〕' },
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
  { who: '小記', text: '第一科通過。先別急著出門，第二科還在你家。' },
];

// 左上角的科目名稱
export const CHAPTER_TITLES = { ch1: '第一科・居家自理能力', ch2: '第二科・實境搜查' };

// ════════ 第二科・實境搜查（遊戲裡的家＝藏寶圖，見 data/hunt.ts） ════════

export const huntIntro: Line[] = [
  { who: '小記（畫外）', text: '第二科，實境搜查。' },
  { who: '小記（畫外）', text: '贊助者在你家藏了一些證物。不是遊戲裡的家，是你現在坐著的這個家。' },
  { who: '小記（畫外）', text: '遊戲裡發光的家具，就是現實中要搜查的地方。找到紙條，回來報告上面寫的東西。' },
  { who: '小記（畫外）', text: '搜查期間請勿破壞公物。贊助者的東西也算公物。' },
];
// 開場小記說完後跳出的公文
export const huntWarrantTitle = '搜查令';
export const huntWarrant = `退伍輔導局　搜查令

案　　由：受評人居家自理能力複查
搜查範圍：受評人住所（現實中的那一個）
應扣證物：紙條八張、拼圖八片
執行方式：遊戲中發光之家具，即為現實中之搜查位置。
　　　　　尋獲紙條後，回報其上內容。
注意事項：拼圖請妥善保管，全數尋獲後拼成一張圖。

局長（贊助者代理）`;
export const huntHud = '證物 {n}/{all}・下一個在：{room}';
export const huntArrow = '往這走';
export const huntBanner = '證物 {n} / {all}　登記完成';
// 走進目標所在的房間時（每個證物只說一次）
export const huntHere: Line[] = [{ who: '小記（畫外）', text: '就是這個房間。發光的那件，請到現實中翻一翻。' }];
// 每個證物找到後小記的評語（順序對應 data/hunt.ts；換藏寶點時一起改）
export const huntFound: Line[][] = [
  [{ who: '小記（畫外）', text: '床頭櫃。每天睡前最後看到的地方，竟然藏著證物。本局深表遺憾。' }],
  [{ who: '小記（畫外）', text: '書桌右邊。每天坐在旁邊，從來沒發現。' }],
  [{ who: '小記（畫外）', text: '次臥衣櫃。贊助者表示，那邊的衣服也該整理了。本局只是轉達。' }],
  [{ who: '小記（畫外）', text: '沙發縫隙。第一科你已經掏過一次了。本局佩服你的耐心。' }],
  [{ who: '小記（畫外）', text: '鞋櫃上的聚寶盆。數完請放回去，一枚都不能少。' }],
  [{ who: '小記（畫外）', text: '冰箱。請不要順便吃東西。這是搜查，不是宵夜。' }],
  [{ who: '小記（畫外）', text: '廁所收納櫃。本局不追問你在裡面待了多久。' }],
  [{ who: '小記（畫外）', text: '白色鐵櫃。字母鎖第一科就開過了，證物卻一直在這裡。' }],
];
export const huntLook: Line[] = [{ text: '〔它在發光。現實中的它，好像藏著什麼。〕' }];
export const huntPrompt = '請輸入紙條上的答案。';
// 只放拼圖、沒有謎題的點（data/hunt.ts 裡沒填 answer 的）
export const huntPieceAsk = '這裡只有一片拼圖。收好了嗎？';
export const huntPieceOptions = [{ label: '收好了' }, { label: '還沒找到' }];
export const huntCancel: Line[] = [{ who: '小記（畫外）', text: '查無報告。請先去現實中搜查。' }];
export const huntWrong: Line[] = [{ who: '小記（畫外）', text: '與證物不符。依規懲處。' }];
export const huntRight: Line[] = [{ who: '小記（畫外）', text: '證物核對無誤。紙條旁邊應該還有一片拼圖，請一併保管。' }];
export const huntNext: Line[] = [{ who: '小記（畫外）', text: '下一件證物在{room}。' }];
// 第二科過關後，大門可以互動：出門前小記再確認一次
export const frontDoorPrompt = '拼圖拼好了嗎？本局只問一次。';
export const frontDoorOptions = [{ label: '拼好了，出發' }, { label: '再等等' }];
export const huntDone: Line[] = [
  { who: '小記（畫外）', text: '最後一件證物核對無誤。' },
  { who: '小記（畫外）', text: '請把所有拼圖拼起來。拼好的圖，就是第三科的地點。' },
  { who: '小記（畫外）', text: '大門已解封。拼好再出門。本局不受理拼一半就跑出去的受評人。' },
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
