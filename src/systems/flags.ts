// 隱藏旗標 + 進度存檔（localStorage）。之後可換 Cloudflare Workers + KV，介面不變。
// 網址加 ?reset 可清除存檔（main.ts 處理）。

type FlagValue = string | number | boolean;

interface SaveData {
  checkpoint?: string;            // 重新整理後從哪個場景開始
  done: string[];                 // 已完成節點，例：'ch1.wii'
  flags: Record<string, FlagValue>;
}

const KEY = 'retire-bureau:save:v1';
let data: SaveData = load();

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { done: Array.isArray(d.done) ? d.done : [], flags: d.flags || {}, checkpoint: d.checkpoint };
    }
  } catch { /* 無痕模式或被封鎖時當作沒存檔 */ }
  return { done: [], flags: {} };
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

export function resetSave() {
  data = { done: [], flags: {} };
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
