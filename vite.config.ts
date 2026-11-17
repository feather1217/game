import { defineConfig } from 'vite';

// 遊戲部署在 mao1217.com/game/，所以輸出放進 dist/game/。
// base: './' 讓檔案用相對路徑，放在任何子路徑都能跑。
// dist 根目錄留給整個網站（之後 /profile 等也能放在 dist/ 下），根網址轉址見 scripts/postbuild.mjs。
export default defineConfig({
  base: './',
  build: { outDir: 'dist/game', emptyOutDir: true },
  server: { host: true },
});
