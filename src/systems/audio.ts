import { THEMES, ThemeId, Theme, Track } from '../data/music';

// 音樂與音效：Web Audio 即時合成，不需要音檔。
// - playMusic(id)：切換配樂（交叉淡入淡出；同一首就不重播）。場景切換時音樂不會斷。
// - sfx(name)：短音效。
// - 瀏覽器規定要使用者先互動才能發聲，所以第一次按鍵／點擊前只會記住「想播哪首」。
// - 靜音狀態存在 localStorage；分頁切到背景時自動暫停。

export type SfxName = 'blip' | 'select' | 'confirm' | 'correct' | 'wrong' | 'stamp' | 'spin' | 'pickup' | 'verdict' | 'hit' | 'encounter' | 'door'
  | 'water' | 'flush' | 'strum' | 'fridge' | 'wind' | 'lid' | 'switch'
  | 'beep' | 'fart' | 'ding' | 'rustle' | 'boil' | 'click';

const MUTE_KEY = 'retire-bureau:muted';
const MUSIC_VOL = 0.24;
const SFX_VOL = 0.95;
const LOOKAHEAD = 0.15; // 秒：排程往前看多遠

let ctx: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode;
let noiseBuf: AudioBuffer;
let muted = readMuted();
let wanted: ThemeId | null = null;
let current: { id: ThemeId; out: GainNode; stop: () => void } | null = null;
const fileCache = new Map<string, Promise<AudioBuffer>>();
const muteListeners: ((m: boolean) => void)[] = [];

function readMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

// 掛在 main.ts：等第一次互動再建立 AudioContext
export function mountAudio() {
  const unlock = () => {
    if (!ctx) init();
    if (ctx!.state === 'suspended') ctx!.resume();
    if (wanted && current?.id !== wanted) switchTo(wanted);
    ['pointerdown', 'keydown', 'touchend'].forEach(e => window.removeEventListener(e, unlock, true));
  };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, unlock, true));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
}

function init() {
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// ── 靜音 ──
export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* ignore */ }
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  muteListeners.forEach(f => f(muted));
  return muted;
}
export function onMuteChange(f: (m: boolean) => void) { muteListeners.push(f); }

// ── 配樂 ──
export function playMusic(id: ThemeId) {
  wanted = id;
  if (ctx && current?.id !== id) switchTo(id);
}

// 音樂全停（保險櫃開啟的那一刻）。之後 playMusic() 會重新開始
export function currentMusic(): ThemeId | null { return wanted; }

export function stopMusic() {
  wanted = null;
  if (!ctx || !current) return;
  const old = current;
  old.out.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  setTimeout(() => old.stop(), 700);
  current = null;
}

function switchTo(id: ThemeId) {
  const c = ctx!, now = c.currentTime;
  if (current) {
    const old = current;
    old.out.gain.setTargetAtTime(0, now, 0.2);
    setTimeout(() => old.stop(), 1200);
  }
  const out = c.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.setTargetAtTime(1, now, 0.25);
  out.connect(musicBus);
  const theme = THEMES[id];
  current = { id, out, stop: theme.file ? playFile(theme.file, out) : playScore(theme, out) };
}

function playFile(url: string, out: GainNode) {
  const c = ctx!;
  let src: AudioBufferSourceNode | null = null, stopped = false;
  if (!fileCache.has(url)) fileCache.set(url, fetch(url).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)));
  fileCache.get(url)!.then(buf => {
    if (stopped) return;
    src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    src.connect(out); src.start();
  }).catch(err => console.warn('[audio] 音檔載入失敗：', url, err));
  return () => { stopped = true; src?.stop(); out.disconnect(); };
}

interface Ev { freq: number; len: number } // freq 0 = 打擊
interface Seq { track: Track; slots: (Ev | null)[] }

function parse(track: Track): Seq {
  const tok = track.notes.trim().split(/\s+/);
  const slots: (Ev | null)[] = tok.map(() => null);
  tok.forEach((t, i) => {
    if (t === '.' || t === '-') return;
    let len = 1;
    while (tok[i + len] === '-') len++;
    slots[i] = { freq: t === 'x' ? 0 : noteFreq(t), len };
  });
  return { track, slots };
}

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(n: string) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  if (!m) { console.warn('[audio] 看不懂的音符：', n); return 0; }
  const midi = 12 * (parseInt(m[3], 10) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playScore(theme: Theme, out: GainNode) {
  const c = ctx!;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = theme.cutoff ?? 6000;
  filter.connect(out);
  const seqs = theme.tracks.map(parse);
  const stepDur = 60 / theme.bpm / 4;
  let step = 0, next = c.currentTime + 0.05;
  const timer = window.setInterval(() => {
    while (next < c.currentTime + LOOKAHEAD) {
      for (const s of seqs) {
        const ev = s.slots[step % s.slots.length];
        if (!ev) continue;
        const dur = ev.len * stepDur * (s.track.gate ?? 0.9);
        const tr = s.track;
        switch (tr.wave) {
          case 'noise': hit(filter, next, tr.vol); break;
          case 'kick': kick(filter, next, tr.vol); break;
          case 'snare': snare(out, next, tr.vol); break;
          case 'tick': tick(out, next, tr.vol); break;
          case 'bell': if (ev.freq) bell(out, ev.freq, next, tr.vol); break;
          case 'pluck': if (ev.freq) pluck(filter, ev.freq, next, Math.min(dur, stepDur * 3), tr.vol); break;
          case 'pad': if (ev.freq) pad(filter, ev.freq, next, dur, tr.vol); break;
          default: if (ev.freq) tone(filter, tr.wave, ev.freq, next, dur, tr.vol, undefined, tr.detune);
        }
      }
      step++; next += stepDur;
    }
  }, 30);
  return () => { clearInterval(timer); out.disconnect(); };
}

// ── 合成積木 ──
function tone(dest: AudioNode, wave: OscillatorType, freq: number, t0: number, dur: number, vol: number, slideTo?: number, detune = 0) {
  const c = ctx!;
  const o = c.createOscillator(), g = c.createGain();
  o.type = wave; o.detune.value = detune; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
  g.gain.linearRampToValueAtTime(vol * 0.6, t0 + dur * 0.6);
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(dest);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

// ── 配樂專用的音色 ──
// 鼓：底鼓（正弦由高掃到低）、小鼓（雜訊＋一點音高）
function kick(dest: AudioNode, t0: number, vol: number) {
  tone(dest, 'sine', 150, t0, 0.14, vol * 2.2, 42);
  hit(dest, t0, vol * 0.4, 0.02, 1500);
}
function snare(dest: AudioNode, t0: number, vol: number) {
  hit(dest, t0, vol * 2, 0.11, 1800);
  tone(dest, 'triangle', 220, t0, 0.07, vol * 1.2, 150);
}
// 滴答：很短的一聲「嗒」（高頻點擊＋極短的木頭音）
function tick(dest: AudioNode, t0: number, vol: number) {
  tone(dest, 'square', 2300, t0, 0.012, vol);
  hit(dest, t0, vol * 0.8, 0.02, 3500);
  tone(dest, 'sine', 900, t0, 0.03, vol * 0.8, 600);
}
// 鐘聲／音樂盒：基音＋非整數倍泛音，長長地衰減
function bell(dest: AudioNode, freq: number, t0: number, vol: number) {
  const c = ctx!;
  [[1, 1, 1.6], [2.76, 0.45, 0.9], [5.4, 0.2, 0.4]].forEach(([m, a, d]) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq * m;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol * a, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(dest);
    o.start(t0); o.stop(t0 + d + 0.02);
  });
}
// 撥弦：三角波＋方波、起音快、很快衰減（烏克麗麗／皮齊卡托）
function pluck(dest: AudioNode, freq: number, t0: number, dur: number, vol: number) {
  const c = ctx!;
  const d = Math.max(dur, 0.14);
  ([['triangle', 1], ['square', 0.25]] as [OscillatorType, number][]).forEach(([w, a]) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = w; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol * a, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
    o.connect(g).connect(dest);
    o.start(t0); o.stop(t0 + d + 0.02);
  });
}
// 長音墊底：慢慢進來、慢慢退，兩把微微走音的正弦疊出厚度
function pad(dest: AudioNode, freq: number, t0: number, dur: number, vol: number) {
  const c = ctx!;
  [-6, 6].forEach(det => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq; o.detune.value = det;
    const a = Math.min(0.5, dur * 0.3);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol * 0.6, t0 + a);
    g.gain.setValueAtTime(vol * 0.6, t0 + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g).connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.02);
  });
}

function hit(dest: AudioNode, t0: number, vol: number, dur = 0.04, hp = 6000) {
  const c = ctx!;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf;
  f.type = hp > 0 ? 'highpass' : 'lowpass'; f.frequency.value = Math.abs(hp);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
}

// 持續的雜訊（水聲、風聲、沖水）：濾波器決定音色，freqEnd 可以讓音色慢慢變
function wash(dest: AudioNode, t0: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1, freqEnd?: number) {
  const c = ctx!;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.08);
  g.gain.setValueAtTime(vol, t0 + dur * 0.75);
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

// ── 音效 ──
export function sfx(name: SfxName) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.005, d = sfxBus;
  switch (name) {
    case 'blip': // 打字機
      tone(d, 'square', 620 + Math.random() * 60, t, 0.025, 0.042);
      break;
    case 'select':
      tone(d, 'square', 880, t, 0.04, 0.12);
      break;
    case 'confirm':
      tone(d, 'square', 660, t, 0.05, 0.14);
      tone(d, 'square', 990, t + 0.05, 0.08, 0.14);
      break;
    case 'correct': // 通過：上行琶音
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(d, 'square', f, t + i * 0.07, 0.12, 0.14));
      break;
    case 'wrong': // 不合格：低沉蜂鳴
      tone(d, 'sawtooth', 180, t, 0.18, 0.18, 120);
      tone(d, 'sawtooth', 150, t + 0.2, 0.3, 0.18, 90);
      break;
    case 'spin': // 轉盤撥片（短促的木頭聲，不要做成時鐘那種滴答）
      hit(d, t, 0.25, 0.02, 2500);
      tone(d, 'triangle', 420, t, 0.03, 0.12);
      break;
    case 'verdict': // 判決：噹、噹——（綜藝節目宣判那種）
      [[196, 0], [185, 0.18]].forEach(([f, dt]) => {
        tone(d, 'square', f, t + dt, 0.16, 0.16);
        tone(d, 'square', f * 1.5, t + dt, 0.16, 0.08);
      });
      tone(d, 'sawtooth', 98, t + 0.36, 0.5, 0.14, 82);
      break;
    case 'hit': // 對戰：打中
      hit(d, t, 0.5, 0.08, -2500);
      tone(d, 'square', 330, t, 0.1, 0.16, 110);
      break;
    case 'encounter': // 對戰：遭遇（快速上行）
      [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(d, 'square', f, t + i * 0.045, 0.06, 0.13));
      break;
    case 'door': // 進出房間：門把喀一聲＋一點木頭聲
      tone(d, 'square', 520, t, 0.03, 0.08);
      hit(d, t + 0.03, 0.18, 0.06, -900);
      break;
    case 'pickup': // 拿到道具
      tone(d, 'square', 784, t, 0.06, 0.13);
      tone(d, 'square', 1175, t + 0.07, 0.12, 0.13);
      break;
    case 'stamp': // 蓋章：悶響＋紙聲
      tone(d, 'sine', 140, t, 0.16, 0.6, 45);
      hit(d, t, 0.5, 0.09, -1800);
      break;
    case 'water': // 水龍頭：嘩啦水聲＋幾滴水珠
      tone(d, 'square', 300, t, 0.025, 0.06);
      wash(d, t + 0.03, 1.4, 0.4, 'bandpass', 2200, 0.7);
      for (let i = 0; i < 8; i++) tone(d, 'sine', 1200 + Math.random() * 1200, t + 0.1 + Math.random() * 1.2, 0.03, 0.05, 700);
      break;
    case 'flush': // 沖馬桶：按鈕喀一聲，水聲由高往低捲下去
      tone(d, 'square', 280, t, 0.03, 0.08);
      wash(d, t + 0.05, 1.7, 0.5, 'lowpass', 2600, 1, 300);
      [0.5, 0.8, 1.1].forEach(dt => tone(d, 'sine', 180, t + dt, 0.12, 0.06, 90));
      break;
    case 'strum': // 吉他：G 和弦刷下去
      [196, 247, 294, 392, 494, 784].forEach((f, i) => tone(d, 'triangle', f, t + i * 0.028, 1.0, 0.08));
      break;
    case 'fridge': // 冰箱：開門喀、低低的嗡嗡聲、關門的悶響
      tone(d, 'square', 320, t, 0.03, 0.08);
      tone(d, 'sine', 98, t + 0.05, 1.0, 0.06);
      wash(d, t + 0.05, 0.9, 0.08, 'lowpass', 500);
      hit(d, t + 1.1, 0.35, 0.08, -700);
      break;
    case 'wind': // 電扇、除濕機：呼呼的風聲
      wash(d, t, 1.3, 0.32, 'lowpass', 700, 0.8);
      break;
    case 'switch': // 電燈開關：清脆的喀
      tone(d, 'square', 1500, t, 0.012, 0.08);
      hit(d, t, 0.25, 0.025, 3000);
      break;
    case 'beep': // 紅外線亮起前的提示：很輕的一聲嗶
      tone(d, 'sine', 1900, t, 0.05, 0.05);
      break;
    case 'fart': // 椅墊：悠長的一聲「噗——」，尾巴抖兩下
      tone(d, 'sawtooth', 130, t, 0.45, 0.2, 62);
      tone(d, 'sawtooth', 96, t + 0.46, 0.12, 0.16, 70);
      tone(d, 'sawtooth', 88, t + 0.6, 0.08, 0.12, 60);
      wash(d, t, 0.6, 0.12, 'lowpass', 420);
      break;
    case 'ding': // 叮：找到了
      tone(d, 'sine', 1568, t, 0.5, 0.12);
      tone(d, 'sine', 2093, t + 0.03, 0.6, 0.08);
      break;
    case 'rustle': // 盆栽葉子沙沙響
      wash(d, t, 0.45, 0.16, 'bandpass', 4200, 0.6);
      break;
    case 'boil': // 水滾：咕嚕咕嚕
      wash(d, t, 1.6, 0.18, 'lowpass', 700, 1.2, 1100);
      for (let i = 0; i < 10; i++) tone(d, 'sine', 300 + Math.random() * 300, t + 0.1 + Math.random() * 1.4, 0.06, 0.06, 700);
      break;
    case 'click': // 開鎖的「喀」
      tone(d, 'square', 1200, t, 0.012, 0.1);
      hit(d, t + 0.008, 0.35, 0.03, 3500);
      tone(d, 'square', 640, t + 0.1, 0.02, 0.08);
      break;
    case 'lid': // 腳踩垃圾桶：踩下去喀、蓋子彈開又關上
      tone(d, 'square', 260, t, 0.03, 0.08);
      hit(d, t + 0.02, 0.2, 0.05, 2000);
      hit(d, t + 0.35, 0.4, 0.07, -900);
      break;
  }
}
