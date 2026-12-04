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

// 联系邮箱入口存在且编码值可还原为目标邮箱
const contactLink = document.getElementById('contactLink');
assert.ok(contactLink, '缺少联系邮箱入口');
const encoded = contactLink.dataset.emailEncoded;
const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
const decoded = new TextDecoder().decode(bytes);
assert.equal(decoded, 'lsyun@vip.qq.com', 'Base64 邮箱还原结果不正确');

// 动画画布与主内容区域存在
assert.ok(document.getElementById('bg-canvas'), '缺少背景画布');
assert.ok(document.getElementById('ink-canvas'), '缺少墨色画布');
assert.ok(document.getElementById('main-content'), '缺少主内容区域');

// 脚本以 ES Module 方式加载，入口可追溯到 app.js
const scripts = [...document.querySelectorAll('script')].map((script) => script.src);
assert.ok(scripts.some((src) => src.includes('app.js?')), '页面未加载入口脚本');
assert.ok(document.querySelector('script[type="module"]'), '入口脚本未声明为 ES Module');

// 离线状态与邮箱反馈无障碍节点存在
assert.ok(document.getElementById('offline-status'), '缺少离线状态节点');
assert.ok(document.getElementById('email-feedback'), '缺少邮箱反馈节点');

// SW 外壳模块文件均被入口清单引用
const swSource = read('sw.js');
for (const moduleFile of ['js/scene-engine.js', 'js/email.js', 'js/visit-counter.js', 'js/offline.js']) {
  assert.match(swSource, new RegExp(`./${moduleFile}`), `SW 外壳缺少模块：${moduleFile}`);
}

console.log('dom-behavior: DOM 行为与邮箱还原校验通过');
