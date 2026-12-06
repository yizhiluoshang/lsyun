import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const KiB = 1024;
const failures = [];

const budgets = {
  'app.js': { limit: 12 * KiB, role: 'Entry script budget for interaction response and TBT risk' },
  'js/scene-engine.js': { limit: 34 * KiB, role: 'Scene engine budget for animation initialization risk' },
  'js/email.js': { limit: 8 * KiB, role: 'Email interaction module budget' },
  'js/visit-counter.js': { limit: 8 * KiB, role: 'Visit counter module budget' },
  'js/offline.js': { limit: 4 * KiB, role: 'Offline status module budget' },
  'styles.css': { limit: 12 * KiB, role: 'Style budget for first-paint blocking risk' },
  'mashan-subset.ttf': { limit: 70 * KiB, role: 'Subset font budget for first-paint font loading risk' },
  'og-cover.webp': { limit: 60 * KiB, role: 'Modern LCP cover budget' },
  'og-cover-dark.webp': { limit: 60 * KiB, role: 'Dark-mode modern LCP cover budget' }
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
    failures.push(`Missing resource: ${file}`);
    continue;
  }
  const size = fs.statSync(fullPath).size;
  if (size > config.limit) failures.push(`${file} size ${(size / KiB).toFixed(2)} KiB exceeds budget ${(config.limit / KiB).toFixed(2)} KiB`);
  console.log(`${file}: ${(size / KiB).toFixed(2)} KiB / ${(config.limit / KiB).toFixed(2)} KiB — ${config.role}`);
}

for (const file of criticalFiles) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    failures.push(`Missing critical resource: ${file}`);
    continue;
  }
  criticalTotal += fs.statSync(fullPath).size;
}

if (criticalTotal > criticalBudget) {
  failures.push(`Critical resource total ${(criticalTotal / KiB).toFixed(2)} KiB exceeds budget ${(criticalBudget / KiB).toFixed(2)} KiB`);
}

console.log(`Critical resources: ${(criticalTotal / KiB).toFixed(2)} KiB / ${(criticalBudget / KiB).toFixed(2)} KiB`);
console.log('This script checks static size budgets; browser Lighthouse or Playwright smoke tests collect real LCP, CLS, and TBT.');

if (failures.length) {
  console.error('\nCore Web Vitals static budget check failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Core Web Vitals static guardrails passed.');
