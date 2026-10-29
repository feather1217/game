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
  { id: 'firstPunish', kind: '懲處', title: '初犯', desc: '首次接受本局懲處。本局深感欣慰。', counter: 'punish', at: 1 },
  { id: 'punish10', kind: '懲處', title: '累犯', desc: '累計懲處十次。懲處編號已逐漸不敷使用。', counter: 'punish', at: 10 },
  { id: 'insist', kind: '懲處', title: '硬要成性', desc: '經勸阻仍堅持「硬要」達三次。', counter: 'insist', at: 3 },
  { id: 'flush', kind: '懲處', title: '節水意識不足', desc: '馬桶沖水累計五次。惟態度積極，酌予從輕。', counter: 'act.toilet', at: 5, hidden: true },
  { id: 'fridge', kind: '懲處', title: '冰箱不是電視', desc: '打開冰箱五次，什麼也沒拿。', counter: 'act.fridge', at: 5, hidden: true },
  { id: 'guitar', kind: '嘉獎', title: '業餘樂手', desc: '刷吉他三次。鄰居尚未提出陳情。', counter: 'act.guitar', at: 3, hidden: true },
  { id: 'lights', kind: '懲處', title: '電費由贊助者支付', desc: '開關燈累計二十次。', counter: 'switch', at: 20, hidden: true },
];
