import { isolateKeys } from './controls';
import { pages, content, isOpen, finalPage, hasAward } from '../systems/book';
import { AWARDS } from '../data/awards';
import { BOOK_UI } from '../data/story';
import { sfx } from '../systems/audio';
import type { SealedPage } from '../data/bookPages';

// 役期紀錄冊：標題列的書本按鈕打開。前半時間線、後半附錄「獎懲紀錄」、最後一頁「下一頁」。
// 頁面隨破關自動取得；還沒取得的格子不露日期，只有提示；照打亂的順序排，全部取得後才照日期排好。
// 需要時才產生、關掉就移除（和其他彈出視窗一樣，平常 DOM 裡看不到）。

let opened = false;

// toLast＝直接捲到最後一頁（真結局用）。回傳的 Promise 在書關上時完成
export function openBook(toLast = false): Promise<void> {
  if (opened) return Promise.resolve();
  opened = true;
  let closed!: () => void;
  const done = new Promise<void>(res => { closed = res; });
  const root = document.createElement('div');
  root.className = 'book';
  root.tabIndex = -1;
  root.innerHTML = `
    <div class="box" role="dialog">
      <div class="head"><span class="ttl"></span><button class="x" aria-label="關閉">×</button></div>
      <div class="tabs"><button data-tab="time"></button><button data-tab="awards"></button></div>
      <div class="status"></div>
      <div class="body"></div>
    </div>`;
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  $('.ttl').textContent = BOOK_UI.title;
  const [tTime, tAwards] = [...root.querySelectorAll<HTMLButtonElement>('.tabs button')];
  tTime.textContent = BOOK_UI.tabTime; tAwards.textContent = BOOK_UI.tabAwards;
  let tab: 'time' | 'awards' = 'time';
  const status = $('.status'), body = $('.body');

  const close = () => { root.remove(); opened = false; closed(); };
  $('.x').onclick = close;
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  tTime.onclick = () => { tab = 'time'; sfx('select'); render(); };
  tAwards.onclick = () => { tab = 'awards'; sfx('select'); render(); };

  const el = (cls: string, text?: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const pageCard = (p: SealedPage) => {
    const c = content(p);
    if (!c) {
      const card = el('pg locked');
      card.append(el('seal', BOOK_UI.secret), el('q', '？？？'), el('hint', p.hint), el('wait', BOOK_UI.locked));
      return card;
    }
    const card = el('pg');
    card.append(el('date', c.date), el('t', c.title));
    if (c.img) { const img = new Image(); img.src = c.img; img.alt = c.title; card.append(img); }
    card.append(el('txt', c.text), el('stamp', c.stamp));
    return card;
  };

  const render = () => {
    tTime.classList.toggle('on', tab === 'time'); tAwards.classList.toggle('on', tab === 'awards');
    body.innerHTML = '';
    if (tab === 'time') {
      const list = pages();
      const done = list.filter(p => isOpen(p.id)).length;
      status.textContent = BOOK_UI.progress.replace('{n}', String(done)).replace('{all}', String(list.length));
      // 全部解開：照日期排成時間線
      const all = done === list.length;
      const order = all ? [...list].sort((a, b) => (content(a)!.sort < content(b)!.sort ? -1 : 1)) : list;
      const grid = el('grid' + (all ? ' sorted' : ''));
      order.forEach(p => grid.append(pageCard(p)));
      // 最後一頁：真結局才浮現
      const f = finalPage();
      const last = el('pg last' + (f ? '' : ' blank'));
      if (f) last.append(el('t', BOOK_UI.next), el('place', f.place), el('date', f.date), el('txt', f.text), ...(f.stamp ? [el('stamp', f.stamp)] : []));
      else last.append(el('t', BOOK_UI.next), el('hint', BOOK_UI.nextBlank));
      grid.append(last);
      body.append(grid);
    } else {
      const got = AWARDS.filter(a => hasAward(a.id)).length;
      status.textContent = BOOK_UI.awardsProgress.replace('{n}', String(got)).replace('{all}', String(AWARDS.length));
      const table = el('awards');
      AWARDS.forEach(a => {
        const has = hasAward(a.id);
        const row = el('row' + (has ? (a.kind === '懲處' ? ' red' : ' green') : ' none'));
        row.append(el('kind', has ? a.kind : BOOK_UI.pending), el('t', has || !a.hidden ? a.title : '？？？'), el('d', has ? a.desc : '——'));
        table.append(row);
      });
      body.append(table);
    }
  };

  render();
  // 掛在遊戲框（#stage）裡，內容就不會超出遊戲畫面；找不到才掛 body
  (document.getElementById('stage') ?? document.body).appendChild(root);
  isolateKeys(root);
  sfx('confirm');
  root.focus();
  if (toLast) body.scrollTop = body.scrollHeight;
  return done;
}
