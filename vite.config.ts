import { defineConfig } from 'vite';

// base: './' 讓 build 出來的檔案用相對路徑，部署到 Pages/Vercel 子路徑也能跑
export default defineConfig({
  base: './',
  server: { host: true },
});
