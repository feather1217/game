// 隱藏旗標 + 進度存檔（localStorage）。之後可換 Cloudflare Workers + KV，介面不變。
// 網址加 ?reset 可清除存檔（main.ts 處理）。

type FlagValue = string | number | boolean;

interface SaveData {
  checkpoint?: string;            // 重新整理後從哪個場景開始
  done: string[];                 // 已完成節點，例：'ch1.wii'
  flags: Record<string, FlagValue>;
  items: string[];                // 道具欄（依取得順序）
}

const KEY = 'retire-bureau:save:v1';
let data: SaveData = load();

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return {
        done: Array.isArray(d.done) ? d.done : [], flags: d.flags || {}, checkpoint: d.checkpoint,
        items: Array.isArray(d.items) ? d.items : [],
      };
    }
  } catch { /* 無痕模式或被封鎖時當作沒存檔 */ }
  return { done: [], flags: {}, items: [] };
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 存不了就只存在記憶體 */ }
}

export function getFlag<T extends FlagValue>(key: string): T | undefined { return data.flags[key] as T | undefined; }
export function setFlag(key: string, value: FlagValue) { data.flags[key] = value; persist(); }

// 玩家在序幕填的名字；舊存檔沒填過就用預設稱呼
export function playerName(): string { return getFlag<string>('name') || '受評人'; }

export function isDone(id: string) { return data.done.includes(id); }
export function markDone(id: string) { if (!isDone(id)) { data.done.push(id); persist(); } }

export function getCheckpoint() { return data.checkpoint; }
export function setCheckpoint(scene: string) { data.checkpoint = scene; persist(); }

export function hasItem(id: string) { return data.items.includes(id); }
export function listItems(): readonly string[] { return data.items; }
export function addItem(id: string) { if (!hasItem(id)) { data.items.push(id); persist(); } }
export function removeItem(id: string) { data.items = data.items.filter(i => i !== id); persist(); }

// 懲處編號：每轉一次轉盤 +1，一路累積到遊戲結束
export function nextPunishNo(): number {
  const n = (getFlag<number>('punishNo') ?? 0) + 1;
  setFlag('punishNo', n);
  return n;
}

// 重新開始遊戲（真結局片尾）：等同全新存檔。旗標、已完成節點（含 end.A/end.B、award.*、book.got）、
// 道具、存檔點、book.*（頁面鑰匙、結局日期）、count.* 計數全部清掉。
// 唯一保留的是靜音偏好（audio.ts 自己的 key，不屬於存檔）。
export const onReset: (() => void)[] = [];   // 其他模組的記憶體狀態（例：書本按鈕）掛在這裡重畫
export function resetProgress() {
  resetSave();
  onReset.forEach(f => f());
}

export function resetSave() {
  data = { done: [], flags: {}, items: [] };
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
