import Phaser from 'phaser';
import { W, H } from '../config';

// 高解析度顯示：世界座標仍是 480×270，但實際畫布放大 ZOOM 倍再由鏡頭縮放。
// 好處：像素圖用最近鄰放大，保持銳利；文字用 ZOOM 倍解析度繪製，中文不再糊成一團。
// 場景程式不用改座標，只要在 create() 開頭呼叫 setupCamera(this)。

// 依舞台實際寬度 × 螢幕像素密度決定倍率（2～4），開場決定一次
function pickZoom() {
  const stage = document.getElementById('stage');
  const cssW = stage?.clientWidth || window.innerWidth;
  const px = cssW * (window.devicePixelRatio || 1);
  return Phaser.Math.Clamp(Math.ceil(px / W), 2, 4);
}

export const ZOOM = pickZoom();
export const CANVAS_W = W * ZOOM;
export const CANVAS_H = H * ZOOM;

export function setupCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(ZOOM);
}

// 讓所有 this.add.text() 預設用 ZOOM 倍解析度繪製（個別文字自己有給 resolution 就以它為準）
export function patchTextResolution() {
  const proto = Phaser.GameObjects.GameObjectFactory.prototype as any;
  const orig = proto.text;
  proto.text = function (x: number, y: number, text: string | string[], style?: Phaser.Types.GameObjects.Text.TextStyle) {
    return orig.call(this, x, y, text, { resolution: ZOOM, ...style });
  };
}
