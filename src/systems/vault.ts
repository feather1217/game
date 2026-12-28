import { CHECKIN_DEPOSIT } from '../data/answers';

// 序幕・寄存物：加密後的報到口令放進 Local Storage，玩家要用 F12 → Application 翻出來，
// 再貼到大廳的公用解碼器。密文由 scripts/vault.mjs 產生（演算法兩邊要一致）。
// 這不是真加密，只是讓「直接 Base64 解碼」行不通，逼他走解碼器（或認真逆向，那也算他贏）。

const KEY = 'bureau#07';
const PREFIX = 'RB1.';

export const DEPOSIT_KEY = '退伍輔導局・寄存物';

// 進大廳時放好寄存物，順便放一則誘餌公告。存不進去（封鎖儲存空間）回傳 false
export function placeDeposit(): boolean {
  try {
    localStorage.setItem(DEPOSIT_KEY, CHECKIN_DEPOSIT);
    localStorage.setItem('退伍輔導局・公告', '本欄位不含任何提示。請勿浪費公帑。');
    return localStorage.getItem(DEPOSIT_KEY) === CHECKIN_DEPOSIT;
  } catch {
    return false;
  }
}

// 解碼；格式不對回傳 null。容忍從開發者工具複製時多帶的引號、空白、或整個 key: value
export function decodeDeposit(raw: string): string | null {
  let s = raw.trim().replace(/^["'`]+|["'`]+$/g, '').replace(/\s+/g, '');
  const at = s.indexOf(PREFIX);
  if (at < 0) return null;
  s = s.slice(at + PREFIX.length);
  try {
    const bin = atob(s);
    const key = new TextEncoder().encode(KEY);
    const bytes = Uint8Array.from(bin, (ch, i) => ch.charCodeAt(0) ^ key[i % key.length]);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
