import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const readSource = (fileName) => fs.readFileSync(path.join(root, fileName), 'utf8');

const indexHtml = readSource('index.html');
const stylesCss = readSource('styles.css');
const appJs = readSource('app.js');

const requiredIds = [
  'ink-canvas',
  'bg-canvas',
  'contactLink',
  'toast',
  'canvasFallback',
];

for (const id of requiredIds) {
  if (!indexHtml.includes(`id="${id}"`)) {
    console.error(`Missing required element: #${id}`);
    process.exit(1);
  }
}

const requiredReferences = ['styles.css', 'app.js', 'contactLink', 'canvasFallback', 'showToast'];
for (const reference of requiredReferences) {
  if (!indexHtml.includes(reference) && !appJs.includes(reference) && !stylesCss.includes(reference)) {
    console.error(`Missing required reference: ${reference}`);
    process.exit(1);
  }
}

if (stylesCss.split('{').length !== stylesCss.split('}').length) {
  console.error('CSS brace mismatch in styles.css');
  process.exit(1);
}

const localReferences = [...indexHtml.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((ref) => !/^(https?:|mailto:|tel:|data:|#)/.test(ref));

for (const ref of localReferences) {
  const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (clean && !fs.existsSync(path.join(root, clean))) {
    console.error(`Missing referenced asset: ${ref}`);
    process.exit(1);
  }
}

console.log('Static regression checks passed.');

if (process.env.RUN_BROWSER_REGRESSION !== '1') {
  process.exit(0);
}

const playwrightPath = '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const playwrightModule = await import(pathToFileURL(playwrightPath));
const { chromium } = playwrightModule.default ?? playwrightModule;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/local/bin/chromium',
  headless: true,
});

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' && !/font|CORS policy|ERR_FAILED/.test(text)) errors.push(text);
  });
  page.on('pageerror', (error) => errors.push(String(error)));

  await page.goto(pathToFileURL(path.join(root, 'index.html')).href, { waitUntil: 'load' });
  await page.waitForTimeout(300);

  await page.locator('#contactLink').first().waitFor();
  const canvasSizes = await page.evaluate(() => ['ink-canvas', 'bg-canvas'].map((id) => {
    const canvas = document.getElementById(id);
    return { width: canvas.width, height: canvas.height };
  }));

  if (canvasSizes.some((size) => size.width === 0 || size.height === 0)) {
    throw new Error('Canvas rendered with a zero dimension');
  }
  if (errors.length > 0) {
    throw new Error(`Browser errors: ${errors.join('; ')}`);
  }

  await page.screenshot({ path: '/tmp/lsyun-regression.png', fullPage: false });
  console.log('Browser regression checks passed.');
} finally {
  await browser.close();
}
