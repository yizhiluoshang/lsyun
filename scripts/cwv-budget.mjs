import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const KiB = 1024;
const failures = [];

const budgets = {
  'app.js': { limit: 12 * KiB, role: '脚本入口体积用于约束交互响应与 TBT 风险' },
  'js/scene-engine.js': { limit: 34 * KiB, role: '场景引擎模块体积用于约束动画初始化风险' },
  'js/email.js': { limit: 8 * KiB, role: '邮箱交互模块体积预算' },
  'js/visit-counter.js': { limit: 8 * KiB, role: '访问计数模块体积预算' },
  'js/offline.js': { limit: 4 * KiB, role: '离线状态模块体积预算' },
  'styles.css': { limit: 12 * KiB, role: '样式体积用于约束首屏渲染阻塞风险' },
  'mashan-subset.ttf': { limit: 70 * KiB, role: '字体子集体积用于约束首屏字体加载风险' },
  'og-cover.jpg': { limit: 140 * KiB, role: 'LCP 封面体积预算' },
  'og-cover.webp': { limit: 60 * KiB, role: 'LCP 封面现代格式预算' },
  'og-cover-dark.webp': { limit: 60 * KiB, role: '深色 LCP 封面现代格式预算' }
};

const criticalFiles = [
  'index.html',
  '404.html',
  'styles.css',
  'app.js',
  'js/scene-engine.js',
  'js/email.js',
  'js/visit-counter.js',
  'js/offline.js',
  'mashan-subset.ttf'
];
const criticalBudget = 160 * KiB;
let criticalTotal = 0;

for (const [file, config] of Object.entries(budgets)) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    failures.push(`缺少资源：${file}`);
    continue;
  }
  const size = fs.statSync(fullPath).size;
  if (size > config.limit) failures.push(`${file} 体积 ${(size / KiB).toFixed(2)} KiB，超出预算 ${(config.limit / KiB).toFixed(2)} KiB`);
  console.log(`${file}: ${(size / KiB).toFixed(2)} KiB / ${(config.limit / KiB).toFixed(2)} KiB — ${config.role}`);
}

for (const file of criticalFiles) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    failures.push(`缺少关键资源：${file}`);
    continue;
  }
  criticalTotal += fs.statSync(fullPath).size;
}

if (criticalTotal > criticalBudget) {
  failures.push(`关键资源总体积 ${(criticalTotal / KiB).toFixed(2)} KiB，超出预算 ${(criticalBudget / KiB).toFixed(2)} KiB`);
}

console.log(`关键资源总计: ${(criticalTotal / KiB).toFixed(2)} KiB / ${(criticalBudget / KiB).toFixed(2)} KiB`);
console.log('说明：本脚本校验静态体积护栏；真实 LCP、CLS、TBT 需由浏览器 Lighthouse/Playwright 冒烟测试采集。');

if (failures.length) {
  console.error('\nCore Web Vitals 静态预算校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Core Web Vitals static guardrails passed.');
