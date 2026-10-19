// 共用輸入狀態：鍵盤與虛擬鍵共同寫入；場景每幀讀取
export const input = {
  up: false, down: false, left: false, right: false,
  act: false, actOnce: false,
};

type HoldProp = 'up' | 'down' | 'left' | 'right' | 'act';

export function mountControls() {
  const pad = document.getElementById('pad') as HTMLElement;
  const actBtn = document.getElementById('actBtn') as HTMLElement;
  if ('ontouchstart' in window) { pad.hidden = false; actBtn.hidden = false; }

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
    b.onclick = () => { if (kpVal.length < 4) { kpVal += n; render(); } };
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
