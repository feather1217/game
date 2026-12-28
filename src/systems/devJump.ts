// 開發用快速通道：只在 npm run dev 出現（main.ts 用 import.meta.env.DEV 擋住，正式版不會打包進來）。
// 右下角小按鈕展開關卡清單，點了會：清存檔 → 寫入該關該有的進度 → 切到那個場景。
// 想加關卡：在 STAGES 加一行，done 是要標成完成的節點，flags 是旗標，items 是道具。
import type Phaser from 'phaser';
import { resetSave, markDone, setFlag, addItem, setCheckpoint } from './flags';
import { giveBook } from './book';

interface Stage { label: string; scene: string; done?: string[]; flags?: Record<string, string | number | boolean>; items?: string[]; room?: string; data?: object }

const PRO = ['prologue', 'pro.ticket', 'pro.stamp', 'pro.brawl', 'pro.unlock', 'pro.decoded'];
const CH1 = ['ch1.remote', 'ch1.intro', 'ch1.drawer', 'ch1.memory', 'ch1'];
const FIVE = [...PRO, ...CH1, 'ch2', 'ch3', 'ch4'];

const STAGES: Stage[] = [
  { label: '序幕・入境大廳（從頭）', scene: 'Entry' },
  { label: '第一科・家（剛開始）', scene: 'Home', done: PRO },
  { label: '第二科・實境搜查', scene: 'Home', done: [...PRO, ...CH1], items: ['ticket', 'coins'] },
  { label: '第三科・外勤中（回家輸入後陽台的詞）', scene: 'Home', done: [...PRO, ...CH1, 'ch2', 'ch3.out'], items: ['ticket', 'coins'] },
  { label: '第三科・後陽台場景', scene: 'Balcony', done: [...PRO, ...CH1, 'ch2', 'ch3.out', 'ch3'], items: ['ticket', 'coins'] },
  { label: '第四科・客廳電視筆試', scene: 'Quiz', done: [...PRO, ...CH1, 'ch2', 'ch3.out', 'ch3'], items: ['ticket', 'coins'] },
  { label: '施工中（舊的暫時終點）', scene: 'Wip', done: [...PRO, ...CH1, 'ch2'], items: ['ticket', 'coins'] },
  { label: '第五科・分岔巷口', scene: 'Fork', done: FIVE, items: ['ticket', 'coins'] },
  { label: '5A 公文地獄', scene: 'HallA', done: FIVE, items: ['ticket', 'coins'] },
  { label: '5B 夜間潛入', scene: 'HallB', done: FIVE },
  { label: '5B 辦公區', scene: 'NightRoom', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader'], data: { room: 'office' } },
  { label: '5B 檔案室已解鎖', scene: 'NightRoom', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time'], data: { room: 'archive' } },
  { label: '5B 主管室（保險櫃）', scene: 'NightRoom', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss'], data: { room: 'boss' } },
  { label: '5B 大追逐①：辦公區', scene: 'NightRoom', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'office', spawn: { x: 400, y: 52 } } },
  { label: '5B 大追逐（門後迷宮）：走廊', scene: 'ChaseMaze', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'hall' } },
  { label: '5B 大追逐：檔案迷宮', scene: 'ChaseMaze', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'archive' } },
  { label: '5B 大追逐：茶水間（關門）', scene: 'ChaseMaze', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'pantry' } },
  { label: '5B 大追逐：書庫（中央兩排櫃子）', scene: 'ChaseMaze', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'stacks' } },
  { label: '5B 大追逐：會議室', scene: 'ChaseMaze', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { room: 'conf' } },
  { label: '5B 大追逐②：大廳', scene: 'HallB', done: [...FIVE, 'b.intro', 'b.phone', 'b.reader', 'b.time', 'b.boss', 'b.chase'], data: { chase: true } },
  { label: '真結局', scene: 'Finale', done: [...FIVE, 'end.A', 'end.B'], flags: { c0: 'cooperate', punishNo: 12, wroteHer: true } },
];

export function mountDevJump(game: Phaser.Game) {
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;font:12px "Noto Sans TC",sans-serif;text-align:right';
  const btn = document.createElement('button');
  btn.textContent = '⚡ 快速通道';
  btn.style.cssText = 'padding:4px 10px;background:#d6334b;color:#fff;border:0;border-radius:4px;cursor:pointer';
  const list = document.createElement('div');
  list.style.cssText = 'display:none;margin-bottom:6px;background:#0b0c11ee;border:1px solid #5a6070;border-radius:6px;padding:6px;text-align:left';
  root.append(list, btn);
  btn.onclick = () => { btn.blur(); list.style.display = list.style.display === 'none' ? 'block' : 'none'; };

  STAGES.forEach(st => {
    const b = document.createElement('button');
    b.textContent = st.label;
    b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:4px 8px;background:#1b1f29;color:#e8eaf0;border:1px solid #3b404c;border-radius:3px;cursor:pointer;text-align:left';
    b.onclick = () => { b.blur(); list.style.display = 'none'; jump(game, st); };
    list.append(b);
  });
  // 輸入框或彈窗開著時，鍵盤事件不要被遊戲吃掉
  root.addEventListener('keydown', e => e.stopPropagation());
  document.body.appendChild(root);
}

function jump(game: Phaser.Game, st: Stage) {
  // 收掉浮在畫面上的彈窗（密碼鍵盤、檢視視窗、小書…）
  document.querySelectorAll('.modal, .viewer, .book, .punish').forEach(e => e.remove());
  resetSave();
  (st.done ?? []).forEach(markDone);
  Object.entries(st.flags ?? {}).forEach(([k, v]) => setFlag(k, v));
  if (st.done?.includes('prologue')) { setFlag('name', '阿兵'); giveBook(); }
  (st.items ?? []).forEach(addItem);
  setCheckpoint(st.scene);
  game.scene.getScenes(true).forEach(s => s.scene.stop());
  game.scene.start(st.scene, st.data);
}
