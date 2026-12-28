// 產生役期紀錄冊的加密頁面：讀 scripts/book.json → 寫 src/data/bookPages.ts
// 用法：npm run book
// 每一頁隨破關自動取得（event＝在哪個進度解鎖）。內容用 event 當鑰匙加密，看原始碼看不到日期和內容。
// 鎖住時的格子順序每次產生都會重新打亂（全部解開後遊戲會自己照日期排好）。
// 演算法要和 src/systems/book.ts 保持一致。
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const src = JSON.parse(readFileSync(new URL('./book.json', import.meta.url), 'utf8'));

const sha = s => createHash('sha256').update(s, 'utf8').digest();

function seal(id, key, content) {
  const plain = Buffer.from(JSON.stringify(content), 'utf8');
  const out = Buffer.alloc(plain.length);
  for (let i = 0; i < plain.length; i += 32) {
    const block = sha(`bookenc:${id}:${key}:${i / 32}`);
    for (let j = 0; j < 32 && i + j < plain.length; j++) out[i + j] = plain[i + j] ^ block[j];
  }
  return { check: sha(`bookchk:${id}:${key}`).toString('hex'), data: out.toString('base64') };
}

const sortKey = d => d.replace(/[^0-9]/g, '').slice(0, 8);   // 2026.07.04～07.05 → 20260704

const pages = src.pages.map(p => {
  const s = seal(p.id, 'event:' + p.event, { date: p.date, title: p.title, text: p.text, img: p.img ?? null, stamp: p.stamp, sort: sortKey(p.date) });
  return { id: p.id, hint: p.hint, event: p.event, ...s };
});
// 打亂鎖住時的順序
for (let i = pages.length - 1; i > 0; i--) { const j = randomInt(i + 1); [pages[i], pages[j]] = [pages[j], pages[i]]; }

const f = src.final;
const final = { event: f.event, ...seal('final', 'event:' + f.event, { place: f.place, date: f.date, text: f.text, stamp: f.stamp ?? '' }) };

const out = `// 由 npm run book 從 scripts/book.json 產生，不要手改。
// 頁面內容用解鎖事件加密，看原始碼看不到日期和內容。
export interface SealedPage { id: string; hint: string; event: string; check: string; data: string }

export const BOOK_PAGES: SealedPage[] = ${JSON.stringify(pages, null, 2)};

export const BOOK_FINAL = ${JSON.stringify(final, null, 2)};
`;
writeFileSync(new URL('../src/data/bookPages.ts', import.meta.url), out);
console.log(`已產生 src/data/bookPages.ts（${pages.length} 頁＋最後一頁）`);
