import Phaser from 'phaser';
import { W, H } from '../config';
import { LobbyBase } from './LobbyBase';
import { playMusic } from '../systems/audio';
import { bump } from '../systems/book';
import { isDone, markDone, setCheckpoint } from '../systems/flags';
import { BALCONY_LOOKS, balconyBack } from '../data/story';

// 第三科之後的後陽台：洗衣機、曬衣架、欄杆外的黃昏。幾個物件藏小書日期的暗示（story.ts 的 BALCONY_LOOKS，目前是【】佔位）和搞笑成就。
// 從客廳的後陽台門進來，走到下方的門回客廳。
export class Balcony extends LobbyBase {
  constructor() { super('Balcony'); }

  create() {
    this.setupBare('bg-balcony', { top: 82, side: 12, bottom: 10 });
    playMusic('home');
    setCheckpoint('Home');
    this.cameras.main.setBackgroundColor('#2a2030');
    this.add.rectangle(0, 0, W, H, 0xff9a3c, 0.08).setOrigin(0).setDepth(40);

    this.put(420, 112, 'bl-washer', 0.6, '洗衣機', () => this.washer());
    this.put(150, 128, 'bl-rack', 0.4, '曬衣架', () => this.look(BALCONY_LOOKS.rack));
    this.put(44, 108, 'np-plant', 0.5, '盆栽', () => this.look(BALCONY_LOOKS.plant));
    this.put(330, 196, 'bl-basket', 0.55, '洗衣籃', () => this.look(BALCONY_LOOKS.basket));
    this.put(88, 214, 'bl-slippers', 0, '拖鞋', () => this.look(BALCONY_LOOKS.slippers));
    // 欄杆（看出去）
    this.interactables.push({ x: 260, y: 96, label: '欄杆', fn: () => this.look(BALCONY_LOOKS.view), ay: 78 });
    // 回客廳的門
    this.add.image(W / 2, 258, 'nd-bottom').setScale(0.5).setDepth(8);
    this.interactables.push({ x: W / 2, y: 244, label: '客廳', fn: () => this.back(), ay: 226 });

    // 黃昏的灰塵與暗角
    for (let i = 0; i < 14; i++) {
      const m = this.add.rectangle(Math.random() * W, 90 + Math.random() * 150, 1, 1, 0xffe9c0, 0.5).setDepth(42);
      const drift = () => this.tweens.add({
        targets: m, x: m.x + (Math.random() - 0.5) * 40, y: m.y - 6 - Math.random() * 14, alpha: { from: 0.1, to: 0.5 }, duration: 3000 + Math.random() * 3000, yoyo: true,
        onComplete: () => { m.setPosition(Math.random() * W, 90 + Math.random() * 150); drift(); },
      });
      drift();
    }
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.9, 0.25);
    this.startPlayer(W / 2, 226, 'up');
  }

  // 洗衣機：第一次有線索，之後每次都是空的（累計 3 次有搞笑成就）
  private washer() {
    return this.guarded(async () => {
      bump('act.washer');
      const first = !isDone('balcony.washer');
      markDone('balcony.washer');
      await this.dlg.run(first ? BALCONY_LOOKS.washer : BALCONY_LOOKS.washer2);
    });
  }

  private back() {
    return this.guarded(async () => {
      await this.dlg.run(balconyBack);
      this.fadeTo('Home', { room: 'living', door: 'backBalcony' });
      await this.sleep(2000);
    });
  }

  update() { this.tickLobby(); }
}
