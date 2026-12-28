import { isolateKeys } from './controls';
import { sfx } from '../systems/audio';

// 監視室控制台：四個畫面輪流放大播放。檔案室的畫面左下角被遮住了（訊號遮蔽）＝巡邏死角，
// 玩家要從這裡看出「檔案室的左下角櫃子有東西」。畫面右下角小字提示檔案室鑰匙的下落。
const FEEDS = ['CAM-01　大廳', 'CAM-02　辦公區走廊', 'CAM-03　檔案室', 'CAM-04　監視室（延遲 0.5 秒）'];
const W = 220, H = 124;

// 第四個畫面是「你自己」的背影，延遲半秒；被盯著看一陣子，她（你）會轉頭揮手
interface Me { typing: boolean; wave: boolean }

function draw(c: CanvasRenderingContext2D, i: number, t: number, me: Me) {
  c.fillStyle = '#0d1118'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#2b3140'; c.lineWidth = 1;
  const flick = Math.sin(t / 90) > 0.95;
  if (i === 0) {          // 大廳：櫃台、小記的手電筒
    c.fillStyle = '#26324d'; c.fillRect(70, 30, 80, 18);
    c.fillStyle = '#e8eaf0'; c.fillRect(106, 20, 8, 10);
    c.fillStyle = 'rgba(255,243,176,.25)';
    const a = Math.PI / 2 + Math.sin(t / 950) * 0.9;
    c.beginPath(); c.moveTo(110, 30); c.lineTo(110 + Math.cos(a - .2) * 130, 30 + Math.sin(a - .2) * 130); c.lineTo(110 + Math.cos(a + .2) * 130, 30 + Math.sin(a + .2) * 130); c.fill();
  } else if (i === 1) {   // 走廊：兩道紅外線輪流閃
    c.fillStyle = '#1c2230'; c.fillRect(10, 20, W - 20, H - 40);
    const on = Math.floor(t / 1400) % 2;
    c.fillStyle = on ? '#ff3355' : '#3a1a24'; c.fillRect(14, 84, W - 28, 2);
    c.fillStyle = on ? '#3a1a24' : '#ff3355'; c.fillRect(14, 56, W - 28, 2);
    c.fillStyle = '#e8eaf0'; c.fillRect(100 + Math.sin(t / 1200) * 70, 36, 6, 10);
  } else if (i === 2) {   // 檔案室：櫃子，左下角被遮住
    c.fillStyle = '#5a6070';
    [[20, 14], [64, 14], [108, 14], [152, 14], [20, 78], [170, 78]].forEach(([x, y]) => c.fillRect(x, y, 40, 34));
    c.fillStyle = '#05070d'; c.fillRect(0, 70, 78, 54);
    c.strokeStyle = '#ff6b78'; c.strokeRect(1, 71, 76, 52);
    c.fillStyle = '#ff6b78'; c.font = '11px "Noto Sans TC"'; c.fillText('訊號遮蔽', 14, 102);
  } else {                // 監視室：控制台前，你自己的背影（延遲半秒）
    c.fillStyle = '#1a2030'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#26324d'; c.fillRect(30, 18, 160, 30);                       // 控制台＋螢幕
    c.fillStyle = '#5fd0ff'; [44, 84, 124, 160].forEach(x => c.fillRect(x, 24, 22, 16));
    c.fillStyle = '#3a4770'; c.fillRect(86, 76, 48, 30);                          // 椅背
    const bob = me.typing ? (Math.floor(t / 70) % 2) * 2 : 0;
    c.fillStyle = '#3b404c'; c.fillRect(82, 62 + bob, 56, 24);                    // 肩膀（外套）
    if (me.wave) {
      c.fillStyle = '#e8b890'; c.fillRect(98, 40 + bob, 24, 22);                  // 轉過來的臉
      c.fillStyle = '#0d1118'; c.fillRect(104, 48 + bob, 3, 3); c.fillRect(113, 48 + bob, 3, 3); c.fillRect(106, 55 + bob, 8, 2);
      c.fillStyle = '#e8b890'; c.fillRect(132, 30 + (Math.floor(t / 180) % 2) * 6, 7, 20);   // 揮手
    } else {
      c.fillStyle = '#2a2f3c'; c.fillRect(98, 40 + bob, 24, 22);                  // 後腦勺
    }
  }
  // 藍光與雜訊
  c.fillStyle = 'rgba(60,140,255,.10)'; c.fillRect(0, 0, W, H);
  for (let n = 0; n < 70; n++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.25)'; c.fillRect(Math.random() * W, Math.random() * H, 2, 1); }
  if (Math.sin(t / 700 + i) > 0.97) { const y = Math.random() * H; c.fillStyle = 'rgba(150,200,255,.18)'; c.fillRect(0, y, W, 3); }
  if (!flick) { c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1); }
  c.fillStyle = '#6fdc8c'; c.font = '10px "DotGothic16"'; c.fillText(FEEDS[i], 6, 12);
  c.fillStyle = '#ff6b78'; c.fillText('● REC', W - 42, 12);
}

export function showCctv(): Promise<void> {
  return new Promise(res => {
    const root = document.createElement('div');
    root.className = 'viewer';
    root.tabIndex = -1;
    root.innerHTML = '<div class="box" role="dialog"><div class="head">監視器控制台</div><div class="media" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#05070d;padding:6px"></div><div class="txt" style="font-size:12px;color:#8a90a3;margin:6px 0">備註：檔案室鑰匙由最後離開本室者保管</div><div class="acts"><button class="ok">關閉</button></div></div>';
    const media = root.querySelector('.media') as HTMLElement;
    const cvs = FEEDS.map(() => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.style.cssText = 'width:100%;image-rendering:pixelated;border:2px solid #2b3140;opacity:.45';
      media.appendChild(cv); return cv;
    });
    let raf = 0, cur = 0, last = performance.now(), since = last;
    const presses: number[] = [];   // 按鍵時間（第四個畫面延遲半秒才演出來）
    const tick = (now: number) => {
      if (now - last > 3000) { last = now; since = now; cur = (cur + 1) % 4; sfx('select'); }
      const me: Me = { typing: presses.some(p => now - p > 500 && now - p < 700), wave: cur === 3 && now - since > 1100 };
      cvs.forEach((cv, i) => { draw(cv.getContext('2d')!, i, now, me); cv.style.opacity = i === cur ? '1' : '.45'; cv.style.borderColor = i === cur ? '#6fdc8c' : '#2b3140'; });
      raf = requestAnimationFrame(tick);
    };
    const close = () => { cancelAnimationFrame(raf); root.remove(); res(); };
    (root.querySelector('button') as HTMLButtonElement).onclick = close;
    cvs.forEach((cv, i) => { cv.style.cursor = 'pointer'; cv.onclick = () => { cur = i; last = since = performance.now(); sfx('select'); }; });
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape' || e.key === 'Enter') close();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { cur = (cur + (e.key === 'ArrowRight' ? 1 : 3)) % 4; last = since = performance.now(); sfx('select'); }
      presses.push(performance.now()); if (presses.length > 20) presses.shift();
    });
    document.body.appendChild(root);
    isolateKeys(root);
    root.focus();
    raf = requestAnimationFrame(tick);
  });
}
