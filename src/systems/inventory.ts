import Phaser from 'phaser';
import { W } from '../config';
import { listItems, addItem, removeItem } from './flags';
import { ITEMS, ItemId } from '../data/items';
import { showViewer } from '../ui/viewer';
import { sfx } from './audio';

// 道具欄：畫在右上角牆面那一排，點圖示可以查看說明。
// 場景裡：this.inv = new Inventory(this, id => this.guarded(() => this.inv.inspect(id)))
export class Inventory {
  private slots: Phaser.GameObjects.GameObject[] = [];

  constructor(private s: Phaser.Scene, private onClick: (id: ItemId) => void) {
    this.refresh();
  }

  refresh() {
    this.slots.forEach(o => o.destroy());
    this.slots = [];
    [...listItems()].reverse().forEach((id, i) => {
      const x = W - 14 - i * 17, y = 8;
      const frame = this.s.add.rectangle(x, y, 15, 15, 0x0b0c11, 0.7).setStrokeStyle(1, 0x5a6070).setDepth(42).setScrollFactor(0);
      const icon = this.s.add.image(x, y, 'item-' + id).setDepth(43).setScrollFactor(0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, e: Phaser.Types.Input.EventData) => {
          e.stopPropagation();
          this.onClick(id as ItemId);
        });
      this.slots.push(frame, icon);
    });
  }

  // 拿到道具：存檔、音效、上方跳一條「獲得：xxx」
  async gain(id: ItemId) {
    addItem(id);
    this.refresh();
    sfx('pickup');
    const t = this.s.add.text(W / 2, 30, '獲得　' + ITEMS[id].name, {
      fontFamily: '"DotGothic16"', fontSize: '11px', color: '#ffe08a', backgroundColor: '#0b0c11dd', padding: { x: 10, y: 4 },
    }).setOrigin(0.5).setDepth(60).setAlpha(0).setScrollFactor(0);
    this.s.tweens.add({ targets: t, alpha: 1, y: 26, duration: 250, hold: 1300, yoyo: true, onComplete: () => t.destroy() });
  }

  use(id: ItemId) { removeItem(id); this.refresh(); }

  inspect(id: ItemId) {
    const it = ITEMS[id];
    return showViewer({ title: it.name, text: it.desc, mono: it.mono }).then(() => undefined);
  }
}
