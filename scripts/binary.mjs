// 把英文字轉成 8 位元二進位（抽屜謎題的稽核報告頁尾用）
// 用法：npm run binary -- HOME
const word = process.argv.slice(2).join(' ');
if (!word) {
  console.error('用法：npm run binary -- <英文字>');
  process.exit(1);
}
console.log([...word].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '));
