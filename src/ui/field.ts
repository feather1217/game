import { check } from '../systems/verify';
import { FIELD_LEN, FIELD_HINTS, fieldTexts } from '../data/story';

// 第三科・外勤驗證頁：地圖背面的 QR code 直接開這個網址（?field），在現場用手機輸入招牌上的詞。
// 只驗證、不存檔、不跳懲罰轉盤；答錯第 3 次、第 6 次起附加漸進提示。答案用雜湊（answers.ts 的 field）比對。
// 通過後只告訴他「回家，在遊戲裡的後陽台門輸入同一個詞」——這個頁面本身不給任何下一步線索。

export function mountField() {
  const style = document.createElement('style');
  style.textContent = `
    .field{position:fixed;inset:0;z-index:100000;background:#0b0c11;color:#e6eaf0;font-family:"Noto Sans TC",sans-serif;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
    .field .card{width:100%;max-width:420px;background:#151925;border:1px solid #3a4258;border-radius:10px;padding:20px 18px;box-shadow:0 8px 40px #000a}
    .field h1{margin:0 0 4px;font:400 20px "DotGothic16",sans-serif;color:#e7bf55}
    .field .sub{margin:0 0 14px;font-size:12px;color:#8a90a3}
    .field .req{font-size:14px;line-height:1.7;margin:0 0 14px}
    .field .boxes{display:flex;gap:8px;justify-content:center;margin:14px 0;cursor:text}
    .field .b{width:44px;height:52px;border:2px solid #4a5468;border-radius:6px;display:flex;align-items:center;justify-content:center;font:400 26px "DotGothic16",sans-serif;background:#0d1018}
    .field .b.on{border-color:#e7bf55}
    .field input{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}
    .field button{width:100%;padding:12px;border:0;border-radius:6px;background:#d6334b;color:#fff;font:400 15px "Noto Sans TC",sans-serif;cursor:pointer}
    .field button:disabled{background:#3a4258;color:#8a90a3}
    .field .msg{min-height:22px;margin:10px 0 0;font-size:13px;text-align:center}
    .field .msg.bad{color:#ff8a9a}.field .msg.ok{color:#6fdc8c}
    .field .hint{margin:12px 0 0;padding:10px 12px;background:#10141f;border-left:3px solid #e7bf55;font-size:13px;line-height:1.6;color:#c9ced8}
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'field';
  root.innerHTML = `
    <div class="card">
      <h1></h1><p class="sub"></p><p class="req"></p>
      <div class="boxes"></div><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
      <button disabled></button><p class="msg"></p><div class="hints"></div>
    </div>`;
  document.body.appendChild(root);
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  const input = $('input') as HTMLInputElement, boxes = $('.boxes'), btn = $('button') as HTMLButtonElement, msg = $('.msg'), hints = $('.hints');
  $('h1').textContent = fieldTexts.title; $('.sub').textContent = fieldTexts.sub; $('.req').textContent = fieldTexts.req(FIELD_LEN);
  btn.textContent = fieldTexts.submit;

  let wrong = 0, done = false;
  const render = () => {
    const chars = Array.from(input.value).slice(0, FIELD_LEN);
    boxes.innerHTML = '';
    for (let i = 0; i < FIELD_LEN; i++) {
      const d = document.createElement('div');
      d.className = 'b' + (i === chars.length && !done ? ' on' : '');
      d.textContent = chars[i] ?? '';
      boxes.appendChild(d);
    }
    btn.disabled = done || chars.length !== FIELD_LEN;
  };
  boxes.onclick = () => input.focus();
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !btn.disabled) btn.click(); });

  btn.onclick = async () => {
    btn.disabled = true;
    const ok = await check('field', input.value);
    if (ok) {
      done = true; input.blur();
      msg.className = 'msg ok'; msg.textContent = fieldTexts.ok;
      hints.innerHTML = '';
      render(); btn.textContent = fieldTexts.done;
      return;
    }
    wrong++;
    msg.className = 'msg bad'; msg.textContent = fieldTexts.bad;
    const show = wrong >= 6 ? 2 : wrong >= 3 ? 1 : 0;
    hints.innerHTML = '';
    for (let i = 0; i < show; i++) {
      const h = document.createElement('div');
      h.className = 'hint'; h.textContent = FIELD_HINTS[i] ?? '';
      hints.appendChild(h);
    }
    input.value = ''; render(); input.focus();
  };

  render();
  input.focus();
}
