// 役期紀錄冊・附錄「獎懲紀錄」：搞笑成就。
// kind：嘉獎（綠章）／懲處（紅章）。hidden：還沒拿到時連標題都蓋住（只顯示「？？？」）。
// counter＋at：某個動作累計到幾次自動核發（計數在 systems/book.ts 的 bump()）；沒有 counter 的由劇情呼叫 award(id)。
// 計數名稱：punish（懲罰轉盤）、insist（「硬要」選項）、switch（開關燈）、act.<家具互動 id>（例 act.toilet）。

export interface Award {
  id: string;
  kind: '嘉獎' | '懲處';
  title: string;
  desc: string;
  hidden?: boolean;
  counter?: string;
  at?: number;
}

export const AWARDS: Award[] = [
  { id: 'uncle', kind: '嘉獎', title: '秩序維護', desc: '協助本局制伏插隊民眾一名。手段不予追究。' },
  { id: 'ch1', kind: '嘉獎', title: '居家自理合格', desc: '證實可在無人看管下於自宅存活。' },
  { id: 'ch2', kind: '嘉獎', title: '搜查完畢', desc: '在自己家找到贊助者藏的所有證物。家裡竟然還有這麼多地方沒翻過。' },
  { id: 'endA', kind: '嘉獎', title: '依法結訓', desc: '蓋滿三個章，領取《自由人證明》。全程無人被插隊（除了你）。' },
  { id: 'endB', kind: '懲處', title: '叛逃未遂', desc: '夜間擅闖本局辦公區並開啟保險櫃。保險櫃內容物已由當事人自行處理。' },
  { id: 'f12', kind: '嘉獎', title: '社會工程學', desc: '披上主管外套，讀卡機就叫你主管。本局資安長已被約談。', hidden: true },
  { id: 'laser', kind: '嘉獎', title: '紅外線舞者', desc: '不碰到任何一道紅外線，走過整條走廊。', hidden: true },
  { id: 'tea', kind: '嘉獎', title: '烏龍八十五度', desc: '以一杯茶調虎離山。口味分毫不差。', hidden: true },
  { id: 'disguise', kind: '嘉獎', title: '盆栽本色', desc: '偽裝成功，小記半信半疑。', hidden: true },
  { id: 'caught', kind: '懲處', title: '手電筒照到你了', desc: '夜間潛入時被小記照到三次。', counter: 'caught', at: 3, hidden: true },
  { id: 'breakout', kind: '嘉獎', title: '越獄高手', desc: '穿越門後的迷宮，全程一次都沒被小記抓到。', hidden: true },
  { id: 'mazeCaught3', kind: '懲處', title: '越獄低手', desc: '與「越獄高手」形成對照。本局為您留了一個位置。', hidden: true },
  { id: 'struggle', kind: '嘉獎', title: '請勿拉扯公物', desc: '被小記抓住後成功掙脫。小記的袖子需自費送洗。', hidden: true },
  { id: 'hideSeek', kind: '嘉獎', title: '盆栽哲學', desc: '躲起來，讓整排小記撲向一個不存在的你。', hidden: true },
  { id: 'gateShut', kind: '嘉獎', title: '請隨手關門', desc: '用一扇門擋住小記。符合節能減碳精神。', hidden: true },
  { id: 'ventRun', kind: '嘉獎', title: '通風良好', desc: '鑽過通風口。本局建築圖上沒有這個通風口。', hidden: true },
  { id: 'coffeeThrow', kind: '懲處', title: '咖啡不是飛盤', desc: '把一罐完好的罐裝咖啡丟了出去。公物損毀，從寬處理。', hidden: true },
  { id: 'ch3', kind: '嘉獎', title: '戶外活動合格', desc: '跟著贊助者到現場，找到了詞，還好好回家。' },
  { id: 'ch4', kind: '嘉獎', title: '結訓筆試合格', desc: '答對七題以上。小記：可以接受。' },
  { id: 'borrow', kind: '嘉獎', title: '靠關係過關', desc: '筆試不及格，由贊助者簽署《補考免除同意書》過關。', hidden: true },
  { id: 'perfect', kind: '嘉獎', title: '十全十美', desc: '筆試十題全對。小記懷疑你事先看過考卷。', hidden: true },
  { id: 'washer', kind: '懲處', title: '洗衣機不是保險箱', desc: '在後陽台打開洗衣機三次。裡面一直都只有一隻襪子。', counter: 'act.washer', at: 3, hidden: true },
  { id: 'pushup', kind: '嘉獎', title: '軍人本色', desc: '以伏地挺身折抵懲處紀錄。動作標準，態度良好。', hidden: true },
  { id: 'trueEnd', kind: '嘉獎', title: '評估合格', desc: '兩件案子皆結。歡迎回來。' },
  { id: 'firstPunish', kind: '懲處', title: '初犯', desc: '首次接受本局懲處。本局深感欣慰。', counter: 'punish', at: 1 },
  { id: 'punish10', kind: '懲處', title: '累犯', desc: '累計懲處十次。懲處編號已逐漸不敷使用。', counter: 'punish', at: 10 },
  { id: 'insist', kind: '懲處', title: '硬要成性', desc: '經勸阻仍堅持「硬要」達三次。', counter: 'insist', at: 3 },
  { id: 'flush', kind: '懲處', title: '節水意識不足', desc: '馬桶沖水累計五次。惟態度積極，酌予從輕。', counter: 'act.toilet', at: 5, hidden: true },
  { id: 'fridge', kind: '懲處', title: '冰箱不是電視', desc: '打開冰箱五次，什麼也沒拿。', counter: 'act.fridge', at: 5, hidden: true },
  { id: 'guitar', kind: '嘉獎', title: '業餘樂手', desc: '刷吉他三次。鄰居尚未提出陳情。', counter: 'act.guitar', at: 3, hidden: true },
  { id: 'lights', kind: '懲處', title: '電費由贊助者支付', desc: '開關燈累計二十次。', counter: 'switch', at: 20, hidden: true },
];
