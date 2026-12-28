import { isolateKeys } from './controls';
import { PUNISHMENTS, WHEEL_COLORS } from '../data/punishments';
import { nextPunishNo } from '../systems/flags';
import { sfx, playMusic, stopMusic, currentMusic } from '../systems/audio';
import { bump } from '../systems/book';

// 懲罰轉盤（像素風）：答錯／失敗時呼叫 await punish()。
// 轉盤在 120×120 的小畫布上逐像素畫，再整數倍放大；轉動時每幀重畫，像素永遠對齊格線。
// 格子裡只放數字，懲處內容列在旁邊的清單（像 RPG 選單），轉的時候游標跟著跑。
// 項目在 data/punishments.ts 增減。

const N = 120;            // 畫布邊長（像素）
const C = N / 2;          // 圓心
const R = 44;             // 轉盤半徑
const HUB = 7;            // 轉軸半徑
const BULBS = 16;
const SPIN_MS = 4400;
const WINDUP_MS = 360;
const TAU = Math.PI * 2;

// 調色盤（平塗，不用漸層）
const INK = '#0b0c11', GOLD = '#e7bf55', GOLD_D = '#9a7420', GOLD_L = '#fff1b8';
const BAND = '#3a2a14', BULB_ON = '#fff6c9', BULB_OFF = '#6b5326', RED = '#d6334b', WHITE = '#f3f0e6';

// 3×5 像素數字
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];

// special：這個場景專屬的懲罰（加進轉盤、權重較高），例：茶水間泡錯
export function punish(special: string[] = []): Promise<void> {
  return new Promise(resolve => {
    // 轉盤有自己的配樂，結束後回到原本那首（原本沒有音樂就維持沒有）
    const prevMusic = currentMusic();
    playMusic('wheel');
    const res = () => { if (prevMusic) playMusic(prevMusic); else stopMusic(); resolve(); };
    const items = special.length ? [...PUNISHMENTS, ...special.map(text => ({ text, weight: 3 }))] : PUNISHMENTS;
    const no = nextPunishNo();
    bump('punish');
    // 放大倍率：整數倍，桌機 3 倍、小螢幕 2 倍
    const room = Math.min(window.innerWidth - 60, window.innerHeight - 250);
    const k = room >= N * 3 ? 3 : 2;

    const root = document.createElement('div');
    root.className = 'punish';
    root.tabIndex = -1;
    root.innerHTML = `
      <div class="box" role="dialog" aria-label="懲罰轉盤">
        <div class="bar"><span>懲處程序</span><span class="no"></span></div>
        <div class="body">
          <div class="stage"><canvas></canvas><div class="stamp">不合格</div></div>
          <ol class="list"></ol>
        </div>
        <button class="go">轉！</button>
      </div>
      <div class="confetti"></div>`;
    const $ = <T extends HTMLElement>(s: string) => root.querySelector(s) as T;
    $('.no').textContent = 'No.' + String(no).padStart(3, '0');
    const box = $('.box');
    const canvas = $<HTMLCanvasElement>('canvas');
    const btn = $<HTMLButtonElement>('button');
    const stamp = $('.stamp');
    const list = $('.list');
    const rows = items.map((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<b>${i + 1}</b><span></span>`;
      (li.querySelector('span') as HTMLElement).textContent = p.text;
      li.style.setProperty('--c', WHEEL_COLORS[i % WHEEL_COLORS.length]);
      list.appendChild(li);
      return li;
    });

    canvas.width = canvas.height = N;
    canvas.style.width = canvas.style.height = N * k + 'px';
    const ctx = canvas.getContext('2d')!;
    const wheel = new WheelPainter(ctx, items.length);

    const seg = TAU / items.length;
    let ang = 0, lights = 0, kick = 0, winner = -1, flash = false;
    const paint = () => wheel.draw(ang, lights, kick, winner, flash);

    // 待機：燈泡交錯閃
    let idleTimer = window.setInterval(() => { lights = lights === 1 ? 2 : 1; paint(); }, 450);
    lights = 1; paint();

    document.body.appendChild(root);
    isolateKeys(root);
    btn.focus();

    let state: 'ready' | 'spinning' | 'done' = 'ready';
    const markRow = (i: number) => rows.forEach((r, j) => r.classList.toggle('cur', j === i));

    btn.onclick = () => {
      if (state === 'done') { clearInterval(idleTimer); root.remove(); res(); return; }
      if (state !== 'ready') return;
      state = 'spinning';
      clearInterval(idleTimer);
      btn.disabled = true;
      btn.textContent = '轉動中';
      root.focus();

      // 先依權重抽中哪一格，再算出要轉幾度讓那格停在指針（正上方）
      const target0 = pickWeighted(items.map(p => p.weight ?? 1));
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      const target = TAU * 6 + (TAU - (target0 + 0.5) * seg) + jitter;
      const back = -0.3;
      const t0 = performance.now();
      let lastIdx = -1;

      const frame = (now: number) => {
        const t = now - t0;
        if (t < WINDUP_MS) ang = back * Math.sin((t / WINDUP_MS) * Math.PI / 2);
        else {
          const p = Math.min(1, (t - WINDUP_MS) / SPIN_MS);
          ang = back + (target - back) * (1 - Math.pow(1 - p, 4));
        }
        const idx = segmentAtPin(ang, seg);
        if (idx !== lastIdx) {
          if (lastIdx >= 0) { sfx('spin'); kick = 3; }
          lastIdx = idx;
          markRow(idx);
        }
        if (kick > 0) kick--;
        lights = 10 + Math.floor(Math.abs(ang) * 2.6) % BULBS; // 10 以上＝跑馬燈位置
        paint();
        if (t < WINDUP_MS + SPIN_MS) { requestAnimationFrame(frame); return; }
        finish(target0);
      };
      requestAnimationFrame(frame);
    };

    const finish = (w: number) => {
      state = 'done';
      winner = w; kick = 0;
      markRow(w);
      rows[w].classList.add('win');
      // 抽中那格和燈泡一起閃
      idleTimer = window.setInterval(() => { flash = !flash; lights = flash ? 3 : 0; paint(); }, 160);
      sfx('verdict');
      setTimeout(() => {
        sfx('stamp');
        stamp.classList.add('on');
        box.classList.add('shake');
        burstConfetti($('.confetti'), k);
      }, 380);
      setTimeout(() => {
        btn.textContent = '執行完畢';
        btn.disabled = false;
        btn.focus();
      }, 700);
    };
  });
}

// 指針（正上方）目前指著第幾格
function segmentAtPin(ang: number, seg: number) {
  return Math.floor((((TAU - (ang % TAU)) % TAU) + TAU) % TAU / seg);
}

function pickWeighted(weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
  return weights.length - 1;
}

// 逐像素畫轉盤。圓盤與外框用 ImageData（沒有反鋸齒），燈泡、撥片、數字、指針用整數 fillRect
class WheelPainter {
  private img: ImageData;
  private buf: Uint32Array;
  private pal: { base: number; dark: number; light: number }[];
  private c: Record<string, number>;

  constructor(private ctx: CanvasRenderingContext2D, private n: number) {
    this.img = ctx.createImageData(N, N);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.pal = Array.from({ length: n }, (_, i) => {
      const hex = WHEEL_COLORS[i % WHEEL_COLORS.length];
      return { base: rgba(hex), dark: rgba(hex, -0.55), light: rgba(hex, 0.3) };
    });
    this.c = { ink: rgba(INK), gold: rgba(GOLD), goldD: rgba(GOLD_D), goldL: rgba(GOLD_L), band: rgba(BAND), red: rgba(RED) };
  }

  // lights：0 全暗、1/2 奇偶交錯、3 全亮、≥10 跑馬燈（位置＝lights-10）
  draw(ang: number, lights: number, kick: number, winner: number, flash: boolean) {
    const { buf, c, n } = this;
    const seg = TAU / n;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = x + 0.5 - C, dy = y + 0.5 - C;
        const d = Math.sqrt(dx * dx + dy * dy);
        let col = 0;
        if (d <= HUB) {
          col = d > HUB - 1 ? c.ink : d < 2.6 ? c.red : (dx + dy < -2 ? c.goldL : c.gold);
        } else if (d <= R) {
          let a = Math.atan2(dx, -dy); if (a < 0) a += TAU;          // 從正上方順時針
          let rel = (a - ang) % TAU; if (rel < 0) rel += TAU;
          const i = Math.min(n - 1, Math.floor(rel / seg));
          const edge = Math.min(rel - i * seg, (i + 1) * seg - rel) * d;
          const p = this.pal[i];
          if (edge < 0.85 || d <= HUB + 1) col = c.ink;               // 分隔線、轉軸外圈
          else if (winner >= 0 && i !== winner) col = p.dark;
          else if (winner === i && flash) col = p.light;
          else col = d > R - 2.2 ? p.light : p.base;                  // 外緣亮一圈＝像素倒角
        } else if (d <= R + 1) col = c.ink;
        else if (d <= R + 5) col = dx + dy < 0 ? c.goldL : (d > R + 4 ? c.goldD : c.gold);
        else if (d <= R + 6) col = c.ink;
        else if (d <= R + 13) col = c.band;
        else if (d <= R + 14) col = c.ink;
        buf[y * N + x] = col;
      }
    }
    const ctx = this.ctx;
    ctx.putImageData(this.img, 0, 0);

    // 撥片：每格交界一顆 2×2 金釘
    for (let i = 0; i < n; i++) {
      const b = ang + i * seg;
      px(ctx, Math.round(C + Math.sin(b) * (R - 2.5)) - 1, Math.round(C - Math.cos(b) * (R - 2.5)) - 1, 2, 2, GOLD_L);
    }

    // 數字：沿格子中線、離圓心 0.62R，字本身保持正立（像素遊戲的慣例）
    for (let i = 0; i < n; i++) {
      const a = ang + (i + 0.5) * seg;
      const cx = Math.round(C + Math.sin(a) * R * 0.64), cy = Math.round(C - Math.cos(a) * R * 0.64);
      const dim = winner >= 0 && i !== winner;
      drawNumber(ctx, i + 1, cx, cy, dim ? '#8a8f9c' : WHITE);
    }

    // 燈泡：外圈 16 顆十字形
    for (let i = 0; i < BULBS; i++) {
      const a = (i / BULBS) * TAU;
      const bx = Math.round(C + Math.sin(a) * (R + 9.5)), by = Math.round(C - Math.cos(a) * (R + 9.5));
      let on = lights === 3 || (lights === 1 && i % 2 === 0) || (lights === 2 && i % 2 === 1);
      if (lights >= 10) { const dd = (i - (lights - 10) + BULBS) % BULBS; on = dd === 0 || dd === 1 || dd === 8 || dd === 9; }
      const col = on ? BULB_ON : BULB_OFF;
      px(ctx, bx - 1, by - 2, 3, 5, col); px(ctx, bx - 2, by - 1, 5, 3, col);
      if (on) px(ctx, bx - 1, by - 1, 1, 1, '#ffffff');
    }

    // 指針：正上方的倒三角，被撥片彈到時往左歪
    const tilt = kick > 0 ? 1 : 0;
    const top = 2;
    for (let r = 0; r < 13; r++) {
      const half = Math.max(0, 4 - Math.floor(r / 3));
      const off = tilt ? -Math.floor(r / 3) : 0;
      px(ctx, C - half - 1 + off, top + r, half * 2 + 2, 1, INK);
      if (half > 0) px(ctx, C - half + off, top + r, half * 2, 1, r < 2 ? GOLD_L : GOLD);
    }
    px(ctx, C - 1 + (tilt ? -1 : 0), top + 2, 2, 2, RED);
  }
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
}

// 畫數字（可兩位數），字下方帶 1px 黑影
function drawNumber(ctx: CanvasRenderingContext2D, num: number, cx: number, cy: number, col: string) {
  const s = String(num);
  const w = s.length * 4 - 1;
  const x0 = cx - Math.floor(w / 2), y0 = cy - 2;
  for (const pass of [0, 1]) {
    [...s].forEach((ch, j) => {
      const g = DIGITS[+ch];
      for (let i = 0; i < 15; i++) {
        if (g[i] !== '1') continue;
        const x = x0 + j * 4 + (i % 3), y = y0 + Math.floor(i / 3);
        if (pass === 0) px(ctx, x + 1, y + 1, 1, 1, INK);
        else px(ctx, x, y, 1, 1, col);
      }
    });
  }
}

// "#rrggbb" → ImageData 用的 32 位元顏色（little-endian ABGR）；amt 調亮（>0）或調暗（<0）
function rgba(hex: string, amt = 0) {
  const v = parseInt(hex.slice(1), 16);
  const f = (x: number) => Math.round(amt >= 0 ? x + (255 - x) * amt : x * (1 + amt));
  const r = f(v >> 16), g = f((v >> 8) & 255), b = f(v & 255);
  return (255 << 24 | b << 16 | g << 8 | r) >>> 0;
}

// 紙屑：方塊像素，逐格落下
function burstConfetti(host: HTMLElement, k: number) {
  const colors = [RED, WHITE, GOLD, WHITE, '#3a5a8c'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('i');
    const s = k * (1 + Math.floor(Math.random() * 3));
    p.style.left = Math.round(Math.random() * 100) + '%';
    p.style.width = p.style.height = s + 'px';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 30) * k + 'px');
    p.style.animationDuration = 1.3 + Math.random() * 1.3 + 's';
    p.style.animationDelay = Math.random() * 0.3 + 's';
    host.appendChild(p);
  }
  setTimeout(() => host.replaceChildren(), 3200);
}
