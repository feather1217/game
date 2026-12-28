// 役期紀錄冊（成就小書）的狀態：時間線頁面（隨破關自動取得）、獎懲紀錄（搞笑成就）、取得時右下角的成就通知。
// 頁面內容在 data/bookPages.ts（npm run book 從 scripts/book.json 產生，加密過）。
// 解密演算法要和 scripts/book.mjs 保持一致：逐 32 位元組 XOR SHA-256(bookenc:<id>:<鑰匙>:<區塊>)。
import { BOOK_PAGES, BOOK_FINAL, type SealedPage } from '../data/bookPages';
import { AWARDS } from '../data/awards';
import { getFlag, setFlag, isDone, markDone, onReset } from './flags';
import { sha256 } from './sha256';
import { sfx } from './audio';

export interface PageContent { date: string; title: string; text: string; img: string | null; stamp: string; sort: string }
export interface FinalContent { place: string; date: string; text: string; stamp?: string }

const KEY_FLAG = (id: string) => 'book.' + id;   // 存解開那頁用的鑰匙，之後打開書才能重新解密

export const ownsBook = () => isDone('book.got');
export function giveBook() { markDone('book.got'); onBookChange.forEach(f => f()); }

// 標題列的書本按鈕要在拿到書時出現
export const onBookChange: (() => void)[] = [];
onReset.push(() => onBookChange.forEach(f => f()));   // 重新開始後書本按鈕要藏起來

function hexBytes(hex: string) {
  const b = new Uint8Array(hex.length / 2);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(hex.substr(i * 2, 2), 16);
  return b;
}

function open<T>(id: string, key: string, data: string): T | null {
  try {
    const raw = atob(data), out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 32) {
      const block = hexBytes(sha256(`bookenc:${id}:${key}:${i / 32}`));
      for (let j = 0; j < 32 && i + j < raw.length; j++) out[i + j] = raw.charCodeAt(i + j) ^ block[j];
    }
    return JSON.parse(new TextDecoder().decode(out)) as T;
  } catch { return null; }
}

const fits = (p: { check: string }, id: string, key: string) => sha256(`bookchk:${id}:${key}`) === p.check;

export const pages = (): readonly SealedPage[] => BOOK_PAGES;
export const isOpen = (id: string) => !!getFlag<string>(KEY_FLAG(id));

export function content(p: SealedPage): PageContent | null {
  const key = getFlag<string>(KEY_FLAG(p.id));
  return key ? open<PageContent>(p.id, key, p.data) : null;
}

// 破關進度：解開所有綁這個事件的頁面（事件名稱見 scripts/book.json 的說明，例 bookEvent('ch1')）
export function bookEvent(event: string) {
  const key = 'event:' + event;
  BOOK_PAGES.filter(p => p.event === event && !isOpen(p.id) && fits(p, p.id, key)).forEach(p => {
    setFlag(KEY_FLAG(p.id), key);
    notify('時間線', content(p)?.title ?? '');
  });
  if (BOOK_FINAL.event === event && fits(BOOK_FINAL, 'final', key)) { setFlag(KEY_FLAG('final'), key); finalDate(); }
}

// 最後一頁的日期＝玩家通關（真結局）當天，格式和時間線一致（YYYY.MM.DD）。第一次取得時記下來，之後不再變
function finalDate(): string {
  let d = getFlag<string>('book.finalDate');
  if (!d) {
    const n = new Date();
    d = `${n.getFullYear()}.${String(n.getMonth() + 1).padStart(2, '0')}.${String(n.getDate()).padStart(2, '0')}`;
    setFlag('book.finalDate', d);
  }
  return d;
}

export function finalPage(): FinalContent | null {
  const key = getFlag<string>(KEY_FLAG('final'));
  const f = key ? open<FinalContent>('final', key, BOOK_FINAL.data) : null;
  return f ? { ...f, date: finalDate() } : null;
}

// ── 獎懲紀錄 ──
export const hasAward = (id: string) => isDone('award.' + id);

export function award(id: string) {
  const a = AWARDS.find(x => x.id === id);
  if (!a || hasAward(id)) return;
  markDone('award.' + id);
  notify(a.kind, a.title);
}

// 動作計數：累計到門檻就核發對應的獎懲（門檻寫在 data/awards.ts）
export function bump(counter: string) {
  const n = (getFlag<number>('count.' + counter) ?? 0) + 1;
  setFlag('count.' + counter, n);
  AWARDS.filter(a => a.counter === counter && a.at === n).forEach(a => award(a.id));
}

// ── 成就通知：右下角滑出一張小公文（像 Steam 的成就通知）。書還沒發下來也會跳 ──
// 同時好幾個就往上疊；最後一個消失時把容器拿掉（平常 DOM 裡不留東西）
function notify(kind: string, title: string) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  let box = stage.querySelector('.toasts') as HTMLElement | null;
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; stage.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'award-toast' + (kind === '懲處' ? ' red' : kind === '時間線' ? ' page' : '');
  el.innerHTML = '<span class="seal"></span><span class="txt"><small></small><b></b></span>';
  (el.querySelector('.seal') as HTMLElement).textContent = kind === '時間線' ? '頁' : kind.slice(0, 1);
  (el.querySelector('small') as HTMLElement).textContent = kind === '時間線' ? '役期紀錄冊・新的一頁' : `役期紀錄冊・${kind}`;
  (el.querySelector('b') as HTMLElement).textContent = title;
  box.appendChild(el);
  sfx('stamp');
  setTimeout(() => el.classList.add('out'), 3400);
  setTimeout(() => { el.remove(); if (box && !box.children.length) box.remove(); }, 3900);
}
