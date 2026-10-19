// 產生答案雜湊，貼進 src/data/answers.ts
// 用法：npm run hash -- <答案ID> <答案>
//   例：npm run hash -- wii 0801
import { createHash } from 'node:crypto';

const [id, ...rest] = process.argv.slice(2);
if (!id || rest.length === 0) {
  console.error('用法：npm run hash -- <答案ID> <答案>');
  process.exit(1);
}

// 與 src/systems/verify.ts 的 normalize 保持一致
const normalize = v => v.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');

const hash = createHash('sha256').update(id + ':' + normalize(rest.join(' ')), 'utf8').digest('hex');
console.log(`${id}: '${hash}',`);
