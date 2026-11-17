// build 完成後在 dist/ 根目錄寫入 Cloudflare Pages 的 _redirects。
// 目前網站只有遊戲，所以把根網址轉到 /game/。
// TODO: 之後作品集（/profile 等）上線後，改成放一個真正的首頁，或調整這裡的轉址。
import { writeFileSync, mkdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });
writeFileSync('dist/_redirects', '/ /game/ 302\n');
console.log('wrote dist/_redirects');
