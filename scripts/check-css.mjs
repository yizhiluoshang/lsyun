import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const failures = [];

if ((css.match(/{/g) || []).length !== (css.match(/}/g) || []).length) {
  failures.push('styles.css: braces are unbalanced');
}

for (const requiredClass of ['.sr-only', '.hero-actions']) {
  if (!css.includes(requiredClass)) failures.push(`styles.css: missing required style: ${requiredClass}`);
}

if (!/prefers-reduced-motion:\s*reduce/.test(css)) failures.push('styles.css: missing reduced-motion media query');
if (!/focus-visible/.test(css)) failures.push('styles.css: missing keyboard focus-visible style');

if (failures.length) {
  console.error('\nCSS check failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('CSS structure and accessibility styles passed.');
