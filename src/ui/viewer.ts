import { isolateKeys } from './controls';

// 檢視視窗：跳出一張圖（或佔位框）＋說明文字＋按鈕。用在 Wii 畫面、查看道具等。
// 回傳按下的按鈕 index；按 Esc 視同最後一顆（通常是「關閉」）。
// 蓋在 body 上（不是 #stage 裡），所以 SQL 終端機開著時也能疊在上面。

export interface ViewOpts {
  title: string;
  image?: string | null;   // 圖檔路徑（相對 public/）；null／載入失敗就顯示 placeholder
  placeholder?: string;    // 佔位框裡的字
  html?: string;           // 直接放進圖片區的 HTML（只放程式內建的靜態內容，不可放玩家輸入）
  text?: string;           // 圖下方的說明
  mono?: boolean;          // 說明用等寬字
  pixel?: boolean;         // 圖用最近鄰放大（像素圖請開）
  actions?: string[];      // 按鈕，預設只有「關閉」；第一顆是主要按鈕
}

export function showViewer(o: ViewOpts): Promise<number> {
  return new Promise(res => {
    const actions = o.actions?.length ? o.actions : ['關閉'];
    const root = document.createElement('div');
    root.className = 'viewer';
    root.innerHTML = `
      <div class="box" role="dialog">
        <div class="head"></div>
        <div class="media"></div>
        <div class="desc"></div>
        <div class="acts"></div>
      </div>`;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    $('.head').textContent = o.title;

    const media = $('.media');
    const showPlaceholder = () => {
      media.innerHTML = '';
      if (!o.placeholder) { media.remove(); return; }
      const ph = document.createElement('div');
      ph.className = 'ph';
      ph.textContent = o.placeholder;
      media.appendChild(ph);
    };
    if (o.html) {
      media.innerHTML = o.html;
    } else if (o.image) {
      const img = new Image();
      img.alt = o.title;
      if (o.pixel) img.classList.add('pixel');
      img.onerror = showPlaceholder;
      img.src = o.image;
      media.appendChild(img);
    } else showPlaceholder();

    const desc = $('.desc');
    if (o.text) { desc.textContent = o.text; desc.classList.toggle('mono', !!o.mono); } else desc.remove();

    const close = (i: number) => {
      root.remove();
      res(i);
    };
    const acts = $('.acts');
    const buttons = actions.map((label, i) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (i === 0) b.className = 'ok';
      b.onclick = () => close(i);
      acts.appendChild(b);
      return b;
    });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') close(actions.length - 1); });

    document.body.appendChild(root);
    isolateKeys(root);
    buttons[0].focus(); // 焦點放在視窗裡，空白鍵／Enter 才不會傳到遊戲
  });
}
