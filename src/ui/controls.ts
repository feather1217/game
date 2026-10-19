import { isMuted, toggleMute, onMuteChange, sfx } from '../systems/audio';

// 共用輸入狀態：鍵盤與虛擬鍵共同寫入；場景每幀讀取
export const input = {
  up: false, down: false, left: false, right: false,
  act: false, actOnce: false,
};

type HoldProp = 'up' | 'down' | 'left' | 'right' | 'act';

// 觸控為主的裝置才需要虛擬鍵（筆電觸控螢幕＋滑鼠的情況以滑鼠為主，不顯示）
export const isTouch = window.matchMedia('(pointer: coarse)').matches;

let pad: HTMLElement, actBtn: HTMLElement;
let padShown = false;

// 虛擬方向鍵／A 鍵：只在觸控裝置、可走動、沒在對話時顯示（room.ts 的 movePlayer 每幀呼叫）。
// 對話中直接點畫面就能繼續，不需要按鈕擋住畫面。
export function setPadVisible(on: boolean) {
  on = on && isTouch;
  if (on === padShown) return;
  padShown = on;
  pad.hidden = !on; actBtn.hidden = !on;
  if (!on) { input.up = input.down = input.left = input.right = input.act = false; }
}

export function mountControls() {
  pad = document.getElementById('pad') as HTMLElement;
  actBtn = document.getElementById('actBtn') as HTMLElement;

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
  setupKeypad();
  setupTextbox();
  setupTools();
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

// ---------- 密碼鍵盤 ----------
let kpVal = '';
let kpDone: ((v: string) => void) | null = null;
let kpDisp: HTMLElement, kpQ: HTMLElement, kpGrid: HTMLElement, keypad: HTMLElement;

function render() { kpDisp.textContent = kpVal.padEnd(4, '·'); }

function setupKeypad() {
  keypad = document.getElementById('keypad') as HTMLElement;
  kpDisp = document.getElementById('kpDisp') as HTMLElement;
  kpQ = document.getElementById('kpQ') as HTMLElement;
  kpGrid = document.getElementById('kpGrid') as HTMLElement;

  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].forEach(n => {
    if (n === '') { kpGrid.appendChild(document.createElement('span')); return; }
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => { if (kpVal.length < 4) { kpVal += n; sfx('select'); render(); } };
    kpGrid.appendChild(b);
  });

  keypad.querySelectorAll<HTMLElement>('.row2 button').forEach(b => {
    b.onclick = () => {
      if (b.dataset.k === 'clear') { kpVal = ''; render(); }
      else {
        const v = kpVal; keypad.style.display = 'none';
        const cb = kpDone; kpDone = null; kpVal = '';
        if (cb) cb(v);
      }
    };
  });
}

// 彈出鍵盤；送出時把輸入值交給 cb
export function askCode(question: string, cb: (v: string) => void) {
  kpQ.textContent = question; kpVal = ''; render();
  kpDone = cb; keypad.style.display = 'flex';
}

// ---------- 文字輸入框 ----------
let tbDone: ((v: string | null) => void) | null = null;
let textbox: HTMLElement, tbQ: HTMLElement, tbInput: HTMLInputElement;

function setupTextbox() {
  textbox = document.getElementById('textbox') as HTMLElement;
  tbQ = document.getElementById('tbQ') as HTMLElement;
  tbInput = document.getElementById('tbInput') as HTMLInputElement;
  isolateKeys(textbox);

  const finish = (v: string | null) => {
    textbox.style.display = 'none'; tbInput.blur();
    const cb = tbDone; tbDone = null;
    if (cb) cb(v);
  };
  textbox.querySelectorAll<HTMLElement>('.row2 button').forEach(b => {
    b.onclick = () => finish(b.dataset.k === 'enter' ? tbInput.value : null);
  });
  tbInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) finish(tbInput.value);
    else if (e.key === 'Escape') finish(null);
  });
}

// 彈出文字輸入；送出回傳字串，取消回傳 null
export function askText(question: string, placeholder = ''): Promise<string | null> {
  return new Promise(res => {
    tbQ.textContent = question;
    tbInput.value = ''; tbInput.placeholder = placeholder;
    tbDone = res; textbox.style.display = 'flex';
    tbInput.focus();
  });
}
