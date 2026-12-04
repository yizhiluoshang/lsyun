import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const KiB = 1024;

const fileBudgets = {
  'app.js': 40 * KiB,
  'styles.css': 12 * KiB,
  'mashan-subset.ttf': 70 * KiB,
  'og-cover.jpg': 140 * KiB,
  'og-cover.webp': 60 * KiB,
  'og-cover.avif': 30 * KiB,
  'og-cover-dark.jpg': 140 * KiB,
  'og-cover-dark.webp': 60 * KiB,
  'og-cover-dark.avif': 30 * KiB,
  'apple-touch-icon.png': 60 * KiB,
  'icon-192.png': 70 * KiB,
  'icon-192.webp': 16 * KiB,
  'icon-512.png': 224 * KiB,
  'icon-512.webp': 32 * KiB,
  'favicon.ico': 60 * KiB
};

const criticalFiles = ['index.html', '404.html', 'styles.css', 'app.js', 'mashan-subset.ttf'];
const criticalBudget = 160 * KiB;
const failures = [];
const report = [];

for (const [file, limit] of Object.entries(fileBudgets)) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    failures.push(`缺少资源：${file}`);
    continue;
  }

  const size = fs.statSync(fullPath).size;
  report.push({ file, size, limit });
  if (size > limit) failures.push(`${file} 体积 ${size} 字节，超出预算 ${limit} 字节`);
}

const criticalTotal = criticalFiles.reduce((total, file) => {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    failures.push(`缺少关键资源：${file}`);
    return total;
  }
  return total + fs.statSync(fullPath).size;
}, 0);

if (criticalTotal > criticalBudget) {
  failures.push(`关键资源总体积 ${criticalTotal} 字节，超出预算 ${criticalBudget} 字节`);
}

for (const item of report) {
  const sizeKib = (item.size / KiB).toFixed(2);
  const limitKib = (item.limit / KiB).toFixed(2);
  console.log(`${item.file}: ${sizeKib} KiB / ${limitKib} KiB`);
}
console.log(`关键资源总计: ${(criticalTotal / KiB).toFixed(2)} KiB / ${(criticalBudget / KiB).toFixed(2)} KiB`);

if (failures.length) {
  console.error('\n性能预算校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Performance budget checks passed.');
