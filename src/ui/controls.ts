import { isMuted, toggleMute, onMuteChange, sfx } from '../systems/audio';

// 共用輸入狀態：鍵盤與虛擬鍵共同寫入；場景每幀讀取
export const input = {
  up: false, down: false, left: false, right: false,
  act: false, actOnce: false,
};

// 目前實體按住的鍵（event.code）。彈窗（isolateKeys）會擋住按鍵不傳給 Phaser，
// 玩家在彈窗開著時放開方向鍵，Phaser 就收不到 keyup、角色會一直「卡著在走」。
// 這裡在 window 的捕獲階段先記下來（比元素上的 stopPropagation 早），走路改看這份，就不會卡鍵。
export const held = new Set<string>();
window.addEventListener('keydown', e => { held.add(e.code); }, true);
window.addEventListener('keyup', e => { held.delete(e.code); }, true);
window.addEventListener('blur', () => held.clear());
document.addEventListener('visibilitychange', () => held.clear());

type HoldProp = 'up' | 'down' | 'left' | 'right' | 'act';

// 觸控為主的裝置才需要虛擬鍵（筆電觸控螢幕＋滑鼠的情況以滑鼠為主，不顯示）
export const isTouch = window.matchMedia('(pointer: coarse)').matches;

let pad: HTMLElement | null = null, actBtn: HTMLElement | null = null;
let padShown = false;

// 虛擬方向鍵／A 鍵：只在觸控裝置、可走動、沒在對話時顯示（room.ts 的 movePlayer 每幀呼叫）。
// 對話中直接點畫面就能繼續，不需要按鈕擋住畫面。
export function setPadVisible(on: boolean) {
  on = on && isTouch;
  if (on === padShown || !pad || !actBtn) return;
  padShown = on;
  pad.hidden = !on; actBtn.hidden = !on;
  if (!on) { input.up = input.down = input.left = input.right = input.act = false; }
}

export function mountControls() {
  setupTools();
  if (!isTouch) return; // 電腦版頁面裡完全不放虛擬按鍵

  const stage = document.getElementById('stage')!;
  pad = document.createElement('div');
  pad.className = 'pad'; pad.hidden = true;
  pad.innerHTML = `
    <button class="up" data-dir="up">▲</button>
    <button class="left" data-dir="left">◀</button>
    <span class="mid">移動</span>
    <button class="right" data-dir="right">▶</button>
    <button class="down" data-dir="down">▼</button>`;
  actBtn = document.createElement('button');
  actBtn.className = 'act'; actBtn.hidden = true;
  actBtn.innerHTML = 'A<small>互動</small>';
  stage.append(pad, actBtn);

  const bindHold = (el: HTMLElement, prop: HoldProp) => {
    const on = (e: Event) => { e.preventDefault(); (input as any)[prop] = true; if (prop === 'act') input.actOnce = true; };
    const off = (e: Event) => { e.preventDefault(); (input as any)[prop] = false; };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
  };

  pad.querySelectorAll<HTMLElement>('button[data-dir]').forEach(b => bindHold(b, b.dataset.dir as HoldProp));
  bindHold(actBtn, 'act');
}

// 標題列右側：音樂開關、全螢幕（不支援全螢幕的瀏覽器，例如 iPhone Safari，就不顯示）
function setupTools() {
  const mute = document.getElementById('muteBtn') as HTMLButtonElement;
  const paint = (m: boolean) => { mute.textContent = m ? '♪ 關' : '♪ 開'; mute.setAttribute('aria-pressed', String(m)); };
  paint(isMuted());
  onMuteChange(paint);
  mute.onclick = () => { toggleMute(); mute.blur(); };

  const fs = document.getElementById('fsBtn') as HTMLButtonElement;
  if (!document.fullscreenEnabled) return;
  fs.hidden = false;
  fs.onclick = () => {
    fs.blur();
    if (document.fullscreenElement) document.exitFullscreen();
    // 整頁全螢幕（不是只有 #stage），SQL 終端機這類蓋在 body 上的介面才看得到
    else document.documentElement.requestFullscreen().catch(() => { /* 使用者拒絕就算了 */ });
  };
}

// 文字輸入框裡打字時，別讓按鍵傳到 Phaser（不然 WASD／空白鍵會被吃掉、角色會動）
export function isolateKeys(el: HTMLElement) {
  const stop = (e: Event) => e.stopPropagation();
  el.addEventListener('keydown', stop);
  el.addEventListener('keyup', stop);
}

// 彈出視窗都是「需要時才產生、關掉就移除」：平常頁面裡只有遊戲畫布，
// 他按 F12 看 Elements 時不會看到鍵盤／輸入框的結構，也不會留下剛輸入的答案。
function modal(html: string) {
  const root = document.createElement('div');
  root.className = 'modal';
  root.innerHTML = `<div class="box">${html}</div>`;
  document.getElementById('stage')!.appendChild(root);
  isolateKeys(root);
  return root;
}

// ---------- 密碼鍵盤（四位數）----------
// 點按鈕或直接用鍵盤：數字、Backspace 刪除、Enter 送出、Esc 清空送出
export function askCode(question: string, cb: (v: string) => void) {
  let val = '';
  const root = modal(`
    <div class="q"></div>
    <div class="disp"></div>
    <div class="grid"></div>
    <div class="row2"><button data-k="clear">清除</button><button class="ok" data-k="enter">送出</button></div>`);
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  $('.q').textContent = question;
  const disp = $('.disp');
  const render = () => { disp.textContent = val.padEnd(4, '·'); };
  const type = (n: string) => { if (val.length < 4) { val += n; sfx('select'); render(); } };
  const done = () => { root.remove(); cb(val); };
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].forEach(n => {
    if (n === '') { $('.grid').appendChild(document.createElement('span')); return; }
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => type(n);
    $('.grid').appendChild(b);
  });
  root.querySelectorAll<HTMLButtonElement>('.row2 button').forEach(b => {
    b.onclick = () => { if (b.dataset.k === 'clear') { val = ''; render(); } else done(); };
  });
  root.tabIndex = -1;
  root.addEventListener('keydown', e => {
    if (/^[0-9]$/.test(e.key)) type(e.key);
    else if (e.key === 'Backspace') { val = val.slice(0, -1); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); done(); }
    else if (e.key === 'Escape') { val = ''; done(); }
  });
  render();
  root.focus();
}

// ---------- 文字輸入框 ----------
// 彈出文字輸入；送出回傳字串，取消回傳 null
export function askText(question: string, placeholder = ''): Promise<string | null> {
  return new Promise(res => {
    const root = modal(`
      <div class="q"></div>
      <input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
      <div class="row2"><button data-k="cancel">取消</button><button class="ok" data-k="enter">送出</button></div>`);
    root.classList.add('textbox');
    (root.querySelector('.q') as HTMLElement).textContent = question;
    const inp = root.querySelector('input') as HTMLInputElement;
    inp.placeholder = placeholder;
    const finish = (v: string | null) => { inp.blur(); root.remove(); res(v); };
    root.querySelectorAll<HTMLButtonElement>('.row2 button').forEach(b => {
      b.onclick = () => finish(b.dataset.k === 'enter' ? inp.value : null);
    });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) finish(inp.value);
      else if (e.key === 'Escape') finish(null);
    });
    inp.focus();
  });
}
