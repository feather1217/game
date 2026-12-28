import { defineConfig } from 'vite';

// 部署時遊戲放在網站的 /game/ 子路徑，所以輸出到 dist/game/。
// base: './' 讓檔案用相對路徑，放在任何子路徑都能跑。
// dist 根目錄留給整個網站（其他頁面也能放在 dist/ 下），根網址轉址見 scripts/postbuild.mjs。
export default defineConfig({
  base: './',
  build: { outDir: 'dist/game', emptyOutDir: true },
  server: { host: true },
});
