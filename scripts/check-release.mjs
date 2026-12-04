import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pkg = JSON.parse(read('package.json'));
const index = read('index.html');
const sw = read('sw.js');
const changelog = read('CHANGELOG.md');

if (!pkg.engines?.node) failures.push('package.json: 缺少 Node.js engines 声明');
else if (!/^>=22(\.\d+)*$/.test(pkg.engines.node)) failures.push('package.json: Node engines 必须锁定 Node 22 兼容范围');

const nvmrc = fs.existsSync(path.join(root, '.nvmrc')) ? read('.nvmrc').trim() : '';
if (nvmrc !== '22') failures.push('.nvmrc: 必须声明 Node 22');

const versionMatches = [...index.matchAll(/(?:styles\.css|app\.js)\?v=([^"']+)/g)];
const versions = new Set(versionMatches.map((match) => match[1]));
if (versions.size !== 1) failures.push('index.html: CSS 与 JS 资源版本号不一致');

const cacheName = sw.match(/const CACHE_NAME = '([^']+)'/)[1];
if (!/^lsyun-shell-v30$/.test(cacheName)) failures.push(`sw.js: 缓存名必须为 lsyun-shell-v30，当前为 ${cacheName}`);
if (!changelog.includes('lsyun-shell-v30')) failures.push('CHANGELOG.md: 未记录 v30 缓存版本升级');

if (failures.length) {
  console.error('\n发布一致性校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Release metadata, runtime version and cache consistency passed.');
