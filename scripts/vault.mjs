// 產生「寄存物」密文（序幕藏在 Local Storage、要靠大廳解碼器解開的那串）
// 用法：npm run vault -- <明文>
//   例：npm run vault -- 毛毛天下第一好，我愛毛毛
// 把輸出貼進 src/data/answers.ts 的 CHECKIN_DEPOSIT。
// 若明文就是報到口令，記得也跑 npm run hash -- checkin <明文> 更新雜湊。
// 演算法要和 src/systems/vault.ts 保持一致：UTF-8 → 逐位元組 XOR 金鑰 → Base64，前面加 RB1.

const KEY = 'bureau#07';
const PREFIX = 'RB1.';

const plain = process.argv.slice(2).join(' ').trim();
if (!plain) {
  console.error('用法：npm run vault -- <明文>');
  process.exit(1);
}

const key = Buffer.from(KEY, 'utf8');
const bytes = Buffer.from(plain, 'utf8').map((b, i) => b ^ key[i % key.length]);
console.log(`export const CHECKIN_DEPOSIT = '${PREFIX}${Buffer.from(bytes).toString('base64')}';`);
