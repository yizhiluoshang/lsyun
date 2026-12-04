import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const failures = [];

if ((css.match(/{/g) || []).length !== (css.match(/}/g) || []).length) {
  failures.push('styles.css: 花括号不配对');
}

for (const requiredClass of ['.skip-link', '.sr-only', '.hero-actions', 'button.contact-link']) {
  if (!css.includes(requiredClass)) failures.push(`styles.css: 缺少必要样式：${requiredClass}`);
}

if (!/prefers-reduced-motion:\s*reduce/.test(css)) failures.push('styles.css: 缺少减弱动画媒体查询');
if (!/focus-visible/.test(css)) failures.push('styles.css: 缺少键盘焦点可见样式');

if (failures.length) {
  console.error('\nCSS 校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('CSS structure and accessibility styles passed.');
