import { ANSWER_HASHES, type AnswerId } from '../data/answers';
import { sha256 } from './sha256';
import { bookEvent } from './book';

// 答案驗證。前端只存「雜湊」，看原始碼看不到明文答案。
// TODO: 之後換成 Cloudflare Workers：把 check() 改成 fetch('/api/check')，呼叫端不用動。
// 注意：四位數這種短答案，雜湊擋不住暴力窮舉，只防「打開原始碼直接看到」。
// 答對時順便通知役期紀錄冊：scripts/book.json 裡 event 寫成答案 ID（例 decoderlock）的頁面會跟著解鎖。

// 與 scripts/hash.mjs 的 normalize 保持一致
export function normalize(v: string): string {
  return v.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
}

export async function check(id: AnswerId, input: string): Promise<boolean> {
  const ok = sha256(id + ':' + normalize(input)) === ANSWER_HASHES[id];
  if (ok) bookEvent(id);
  return ok;
}
