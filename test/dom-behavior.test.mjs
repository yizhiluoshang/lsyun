import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const dom = new JSDOM(read('index.html'), {
  url: 'https://www.yizhiluoshang.cn/',
  runScripts: 'outside-only',
});
const { document } = dom.window;

const contactLink = document.getElementById('contactLink');
assert.ok(contactLink, 'Missing email contact entry');
const encoded = contactLink.dataset.emailEncoded;
const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
const decoded = new TextDecoder().decode(bytes);
assert.equal(decoded, 'lsyun@vip.qq.com', 'Base64 email decoding is incorrect');

assert.ok(document.getElementById('bg-canvas'), 'Missing background canvas');
assert.ok(document.getElementById('ink-canvas'), 'Missing ink canvas');

const scripts = [...document.querySelectorAll('script')].map((script) => script.src);
assert.ok(scripts.some((src) => src.includes('app.js')), 'Entry script is not loaded');
assert.ok(document.querySelector('script[type="module"]'), 'Entry script is not declared as an ES module');

assert.ok(document.getElementById('offline-status'), 'Missing offline status node');
assert.ok(document.getElementById('email-feedback'), 'Missing email feedback node');

const swSource = read('sw.js');
for (const moduleFile of ['js/scene-engine.js', 'js/email.js', 'js/visit-counter.js', 'js/offline.js']) {
  assert.match(swSource, new RegExp(`./${moduleFile}`), `SW shell missing module: ${moduleFile}`);
}

console.log('dom-behavior: DOM behavior and email decoding checks passed');
