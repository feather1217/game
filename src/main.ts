import Phaser from 'phaser';
import './style.css';
import { W, H } from './config';
import { mountControls } from './ui/controls';
import { Boot } from './scenes/Boot';
import { Entry } from './scenes/Entry';
import { Transition } from './scenes/Transition';
import { Home } from './scenes/Home';

mountControls();

function boot() {
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    pixelArt: true,
    backgroundColor: '#0b0c11',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    scene: [Boot, Entry, Transition, Home],
  });
}

// 等字型載入再啟動，避免 Phaser 先用 fallback 字繪製
if (document.fonts && (document.fonts as any).load) {
  Promise.all([
    document.fonts.load('12px "Noto Sans TC"'),
    document.fonts.load('16px "DotGothic16"'),
  ]).then(boot).catch(boot);
} else {
  boot();
}
