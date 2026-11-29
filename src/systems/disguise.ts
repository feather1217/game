import type { Dialogue } from './dialogue';
import { sfx } from './audio';
import { award } from './book';
import { countDisguise, countCaughtQuip, getShoes } from './clerkReview';
import { disguisePrompt, disguiseOptions, DISGUISE_OK, disguiseOk, disguiseBadLines, shoeQuip } from '../data/story';

// 偽裝橋段：被手電筒照到時賭一把。每個房間只有一個選項對（story.ts 的 DISGUISE_OK）。
// 回傳 true＝矇混過關（呼叫端給幾秒免疫），false＝被送回入口。
// 選項結果會記進 bn.* 旗標，結尾小記的評語會引用；偽裝失敗時小記還會順便吐槽你的鞋子。
export async function tryDisguise(dlg: Dialogue, room: string): Promise<boolean> {
  const i = await dlg.choose(disguisePrompt, disguiseOptions.map(label => ({ label })), '');
  if (i === DISGUISE_OK[room]) {
    sfx('correct');
    await dlg.run(disguiseOk[room]);
    award('disguise');
    countDisguise(true);
    return true;
  }
  sfx('wrong');
  await dlg.run(disguiseBadLines(room, i));
  countDisguise(false);
  const quip = shoeQuip(getShoes(), countCaughtQuip());
  if (quip.length) await dlg.run(quip);
  return false;
}
