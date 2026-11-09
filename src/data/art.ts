// 美術替換表：想把哪張佔位圖換成你畫的，就在 ART 填「key → 圖檔路徑」。
// 圖檔放在 public/ 底下，路徑相對於 public/（例：public/assets/bg/home.png → 'assets/bg/home.png'）。
// 有填的 key 會被載入，Boot.ts 就不再畫那張佔位圖；其餘程式完全不用改。
//
// 可替換的 key：
//   底圖     bg-entry（入境大廳）、bg-home（家）——建議 960×540，大廳上方 128px 是後牆（角色走不上去）
//   地磚     floor、floorcold、wall、wallcold——16×16（沒有底圖時才會用到）
//   大廳物件 counter、ticketmachine、decoder、bench、door、vending、board、suggestbox、plant、photobooth、trash
//   家物件   tv、wii、sofa、shelf、desk、cabinet、fridge
//   道具圖示 item-remote、item-disk、item-report、item-tape、item-ticket、item-coins、item-coffee、item-idcard、item-cert、item-bosscoat、item-archivekey——12×12
//   角色     另見 data/sprites.ts（有走路動畫，格式不同）
// 物件圖的尺寸可以和佔位圖不同，碰撞框會跟著圖的大小走。

// 手繪圖一律照「兩倍精細度」畫（和主角同樣的像素粗細），遊戲裡顯示成 0.5 倍。
// 底圖例外：不管多大都會縮成 480 寬（建議 960×540）。
export const ART_SCALE = 0.5;

export const ART: Record<string, string> = {
  // 'bg-home': 'assets/bg/home.png',
  // sofa: 'assets/obj/sofa.png',
};

// 謎題用的大圖（跳出視窗顯示，不是遊戲畫面裡的貼圖）。null＝顯示佔位框。
export const CLUES: Record<'wii' | 'idphoto', string | null> = {
  wii: null,     // TODO：畫好 Wii 遊戲畫面後改成 'assets/clues/wii.png'（圖裡藏四位數熟練度）
  idphoto: 'assets/clues/idphoto.jpg', // TODO：大廳大頭貼機吐出的照片，放他當兵時最醜的證件照，例 'assets/clues/idphoto.jpg'
};
