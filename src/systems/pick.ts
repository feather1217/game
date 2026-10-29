import type { Dialogue, Line } from './dialogue';
import { punish } from '../ui/punishWheel';
import { showViewer } from '../ui/viewer';
import { CLUES } from '../data/art';
import { sfx } from './audio';
import { bump } from './book';

// 小選單：跳選擇題 → 播回應 →（可選）跳一張圖 →（可選）懲罰轉盤。台詞寫在 data/story.ts。

export interface Pick {
  label: string;
  reply: Line[];
  punish?: boolean;   // 選了會跳懲罰轉盤
  times?: number;     // 轉幾次，預設 1
  view?: { clue: keyof typeof CLUES; title: string; placeholder: string; text?: string; after?: Line[] };
}
export interface PickMenu { who?: string; prompt: string; options: Pick[] }

export async function runPick(dlg: Dialogue, m: PickMenu): Promise<number> {
  const i = await dlg.choose(m.prompt, m.options, m.who ?? '');
  const o = m.options[i];
  if (o.reply.length) await dlg.run(o.reply);
  if (o.view) {
    await showViewer({ title: o.view.title, image: CLUES[o.view.clue], placeholder: o.view.placeholder, text: o.view.text });
    if (o.view.after) await dlg.run(o.view.after);
  }
  if (o.punish) {
    bump('insist');
    sfx('wrong');
    for (let n = 0; n < (o.times ?? 1); n++) await punish();
  }
  return i;
}
