import { isolateKeys } from './controls';
import { sfx } from '../systems/audio';

// 監視室控制台：四個畫面輪流放大播放。檔案室的畫面左下角被遮住了（訊號遮蔽）＝巡邏死角，
// 玩家要從這裡看出「檔案室的左下角櫃子有東西」。畫面右下角的小字提示設定存在本機（F12 的線索）。
const FEEDS = ['CAM-01　大廳', 'CAM-02　辦公區走廊', 'CAM-03　檔案室', 'CAM-04　後門'];
const W = 220, H = 124;

function draw(c: CanvasRenderingContext2D, i: number, t: number) {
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
  } else {                // 後門：大叔揮手
    c.fillStyle = '#3b404c'; c.fillRect(80, 20, 60, 80);
    c.fillStyle = '#d64545'; c.fillRect(100, 56 + (Math.floor(t / 400) % 2) * 2, 20, 26);
    c.fillStyle = '#e8b890'; c.fillRect(104, 44, 12, 12);
    c.fillStyle = '#e8b890'; c.fillRect(124 + (Math.floor(t / 300) % 2) * 6, 50, 4, 12);
  }
  if (!flick) { c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1); }
  c.fillStyle = '#6fdc8c'; c.font = '10px "DotGothic16"'; c.fillText(FEEDS[i], 6, 12);
  c.fillStyle = '#ff6b78'; c.fillText('● REC', W - 42, 12);
}

export function showCctv(): Promise<void> {
  return new Promise(res => {
    const root = document.createElement('div');
    root.className = 'viewer';
    root.tabIndex = -1;
    root.innerHTML = '<div class="box" role="dialog"><div class="head">監視器控制台</div><div class="media" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#05070d;padding:6px"></div><div class="txt" style="font-size:12px;color:#8a90a3;margin:6px 0">紅外線連動：啟用（設定存於本機）</div><div class="acts"><button class="ok">關閉</button></div></div>';
    const media = root.querySelector('.media') as HTMLElement;
    const cvs = FEEDS.map(() => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.style.cssText = 'width:100%;image-rendering:pixelated;border:2px solid #2b3140;opacity:.45';
      media.appendChild(cv); return cv;
    });
    let raf = 0, cur = 0, last = performance.now();
    const tick = (now: number) => {
      if (now - last > 3000) { last = now; cur = (cur + 1) % 4; sfx('select'); }
      cvs.forEach((cv, i) => { draw(cv.getContext('2d')!, i, now); cv.style.opacity = i === cur ? '1' : '.45'; cv.style.borderColor = i === cur ? '#6fdc8c' : '#2b3140'; });
      raf = requestAnimationFrame(tick);
    };
    const close = () => { cancelAnimationFrame(raf); root.remove(); res(); };
    (root.querySelector('button') as HTMLButtonElement).onclick = close;
    root.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') close(); });
    document.body.appendChild(root);
    isolateKeys(root);
    root.focus();
    raf = requestAnimationFrame(tick);
  });
}
