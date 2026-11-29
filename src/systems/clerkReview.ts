import { getFlag, setFlag, isDone } from './flags';
import type { Line } from './dialogue';
import { reviewIntro, reviewShoes, reviewDisguise, reviewOrder, reviewFart, reviewTea } from '../data/story';

// 5B 的「小記評語」：把玩家這一路的小選擇累積在旗標（bn.*），結尾由小記一句句念出來。
// 只影響台詞，不影響難度與結局。

export const setShoes = (off: boolean) => setFlag('bn.shoes', off ? 'off' : 'on');
export const getShoes = () => getFlag<string>('bn.shoes');

export function countDisguise(ok: boolean) {
  const k = ok ? 'bn.dOk' : 'bn.dBad';
  setFlag(k, (getFlag<number>(k) ?? 0) + 1);
}
export function countCaughtQuip(): number {            // 鞋子吐槽用：第幾次被抓
  const n = getFlag<number>('bn.quip') ?? 0;
  setFlag('bn.quip', n + 1);
  return n;
}

// 撿東西的順序：'C'＝主管外套，'K'＝檔案室鑰匙（只記第一次）
export function notePick(tag: 'C' | 'K') {
  const o = getFlag<string>('bn.order') ?? '';
  if (!o.includes(tag)) setFlag('bn.order', o + tag);
}
export const noteFart = () => setFlag('bn.fart', true);
export function noteTeaFail() { setFlag('bn.teaFails', (getFlag<number>('bn.teaFails') ?? 0) + 1); }

export function buildReview(): Line[] {
  const L = (text: string): Line => ({ who: '小記', text });
  const lines: Line[] = [...reviewIntro];
  const shoes = getShoes();
  if (shoes === 'off' || shoes === 'on') lines.push(L(reviewShoes[shoes]));
  const ok = getFlag<number>('bn.dOk') ?? 0, bad = getFlag<number>('bn.dBad') ?? 0;
  lines.push(L(ok + bad === 0 ? reviewDisguise.none : bad === 0 ? reviewDisguise.allOk : ok === 0 ? reviewDisguise.allBad(bad) : reviewDisguise.mixed(bad)));
  const order = getFlag<string>('bn.order') ?? '';
  if (order.startsWith('CK')) lines.push(L(reviewOrder.coatFirst));
  else if (order.startsWith('KC')) lines.push(L(reviewOrder.keyFirst));
  if (getFlag<boolean>('bn.fart')) lines.push(L(reviewFart));
  if (isDone('b.tea')) reviewTea(getFlag<number>('bn.teaFails') ?? 0).forEach(t => lines.push(L(t)));
  return lines;
}
