import Phaser from 'phaser';
import './style.css';
import { W, H } from './config';
import { mountControls } from './ui/controls';
import { Boot } from './scenes/Boot';
import { Entry } from './scenes/Entry';
import { Battle } from './scenes/Battle';
import { Transition } from './scenes/Transition';
import { Home } from './scenes/Home';
import { Wip } from './scenes/Wip';
import { Fork } from './scenes/Fork';
import { HallA } from './scenes/HallA';
import { HallB } from './scenes/HallB';
import { Finale } from './scenes/Finale';
import { NightRoom } from './scenes/NightRoom';
import { ChaseMaze } from './scenes/ChaseMaze';
import { Balcony } from './scenes/Balcony';
import { Quiz } from './scenes/Quiz';
import { mountField } from './ui/field';
import { resetSave } from './systems/flags';
import { mountAudio } from './systems/audio';
import { CANVAS_W, CANVAS_H, patchTextResolution } from './systems/display';
import { ownsBook, onBookChange } from './systems/book';
import { openBook } from './ui/book';
import { mountDevJump } from './systems/devJump';

// 網址加 ?reset → 清除存檔從頭玩，並把參數從網址拿掉（避免重新整理又被清一次）
const params = new URLSearchParams(location.search);
if (params.has('reset')) {
  resetSave();
  params.delete('reset');
  history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
}

mountControls();
mountAudio();
patchTextResolution();
mountBookButton();

// 標題列的「役期紀錄冊」按鈕：拿到書（序幕結尾）才出現
function mountBookButton() {
  const btn = document.getElementById('bookBtn') as HTMLButtonElement;
  const paint = () => { btn.hidden = !ownsBook(); };
  paint();
  onBookChange.push(paint);
  btn.onclick = () => { btn.blur(); openBook(); };
}

function boot() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    // 畫布是 480×270 的 ZOOM 倍；各場景用 setupCamera() 縮放回世界座標（見 systems/display.ts）
    width: CANVAS_W,
    height: CANVAS_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#0b0c11',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, width: W, height: H, debug: false } },
    scene: [Boot, Entry, Battle, Transition, Home, Wip, Fork, HallA, HallB, NightRoom, ChaseMaze, Balcony, Quiz, Finale],
  });
  if (import.meta.env.DEV) {
    (window as any).__game = game;   // 開發用：從 console 或測試腳本操作場景
    mountDevJump(game);              // 右下角「快速通道」
  }
}

// 網址加 ?field＝第三科的外勤驗證頁（地圖背面的 QR code 指向這裡）：只顯示驗證頁，不啟動遊戲
if (params.has('field')) {
  Promise.all([document.fonts.load('16px "DotGothic16"'), document.fonts.load('12px "Noto Sans TC"')]).catch(() => 0).then(mountField);
} else if (document.fonts && (document.fonts as any).load) {
  Promise.all([
    document.fonts.load('12px "Noto Sans TC"'),
    document.fonts.load('16px "DotGothic16"'),
  ]).then(boot).catch(boot);
} else {
  boot();
}
