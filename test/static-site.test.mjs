import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const htmlFiles = ['index.html', '404.html'];
const html = Object.fromEntries(htmlFiles.map((file) => [file, read(file)]));
const sitemap = read('sitemap.xml');
assert.match(sitemap, /<lastmod>2026-12-04<\/lastmod>/, 'sitemap 最后修改日期未同步到最新页面改动');

const entrySource = read('app.js');
const engineSource = read('js/scene-engine.js');
const emailSource = read('js/email.js');
const counterSource = read('js/visit-counter.js');
const offlineSource = read('js/offline.js');
const allScriptSource = [entrySource, engineSource, emailSource, counterSource, offlineSource].join('\n');

// 1. 本地引用资源必须存在（与 verify-assets.mjs 交叉复核）
function localRef(ref) {
  if (!ref || /^(https?:|mailto:|tel:|data:|#|blob:)/.test(ref)) return null;
  const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (!clean || clean.startsWith('/')) return null;
  return decodeURIComponent(clean);
}

for (const [file, source] of Object.entries(html)) {
  const refs = [...source.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs) {
    const target = localRef(ref);
    if (target) {
      assert.ok(fs.existsSync(path.join(root, target)), `${file} 缺少资源：${ref}`);
    }
  }
}

// 2. SEO 关键元信息完整
const index = html['index.html'];
for (const selector of [
  'canonical',
  'og:title',
  'og:description',
  'og:image',
  'twitter:card',
]) {
  assert.match(index, new RegExp(selector), `缺少 SEO 元信息：${selector}`);
}
assert.match(index, /application\/ld\+json/, '缺少结构化数据');
assert.match(index, /"name": "一只落殇"/, '结构化数据中的作者名称应保持为一只落殇');
assert.match(index, /"alternateName": "落殇云"/, 'WebSite 结构化数据缺少 alternateName 别名');
assert.match(index, /"image": "https:\/\/www\.yizhiluoshang\.cn\/assets\/favicon\.svg"/, 'Person 结构化数据缺少头像 image 字段');
assert.match(index, /og:image:type" content="image\/webp"/, '深色 WebP 分享封面缺少图片类型标注');

// 3. manifest 字段、图标与 EdgeOne 响应头一致
const manifest = JSON.parse(read('manifest.webmanifest'));
const edgeone = JSON.parse(read('edgeone.json'));
const requiredManifestKeys = ['id', 'name', 'short_name', 'description', 'start_url', 'display', 'icons', 'share_target', 'shortcuts', 'screenshots'];
for (const key of requiredManifestKeys) {
  assert.ok(Object.prototype.hasOwnProperty.call(manifest, key), `manifest 缺少字段：${key}`);
}
for (const icon of manifest.icons) {
  assert.ok(fs.existsSync(path.join(root, icon.src)), `manifest 图标缺失：${icon.src}`);
}
for (const shortcut of manifest.shortcuts) {
  assert.ok(shortcut.url, 'manifest 快捷方式缺少 URL');
  for (const icon of shortcut.icons || []) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `manifest 快捷方式图标缺失：${icon.src}`);
  }
}
for (const screenshot of manifest.screenshots) {
  assert.ok(fs.existsSync(path.join(root, screenshot.src)), `manifest 截图缺失：${screenshot.src}`);
}
assert.equal(manifest.dir, 'ltr', 'Manifest 缺少文字方向配置');
assert.equal(manifest.orientation, 'portrait-primary', 'Manifest 缺少屏幕方向配置');
assert.equal(manifest.share_target.action, './', 'PWA 分享入口路径不正确');
assert.equal(manifest.share_target.method, 'GET', 'PWA 分享入口方法不正确');
assert.deepEqual(manifest.share_target.params, { title: 'title', text: 'text', url: 'url' }, 'PWA 分享参数不完整');

const optimizedImages = ['og-cover.webp', 'icon-192.webp', 'icon-512.webp', 'og-cover-dark.webp'];
for (const file of optimizedImages) {
  assert.ok(fs.existsSync(path.join(root, file)), `缺少优化图片：${file}`);
}

// 4. Service Worker 外壳资源必须存在，缓存名唯一且已升级
const swSource = read('sw.js');
const shell = [...swSource.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]);
for (const file of shell) {
  assert.ok(fs.existsSync(path.join(root, file)), `sw.js 缺少外壳资源：${file}`);
}
for (const icon of manifest.icons) {
  assert.ok(shell.includes(icon.src), `SW 外壳未缓存 manifest 图标：${icon.src}`);
}
assert.ok(shell.includes('robots.txt'), 'SW 外壳未缓存 robots.txt');
assert.ok(shell.includes('sitemap.xml'), 'SW 外壳未缓存 sitemap.xml');
for (const file of optimizedImages) {
  assert.ok(shell.includes(file), `SW 外壳未缓存优化图片：${file}`);
}
assert.match(swSource, /caches\.delete\(key\)/, 'SW 激活时未清理旧缓存');
assert.match(swSource, /caches\.match\(fallback\)/, '离线导航缺少页面兜底缓存');
assert.match(swSource, /cacheResponse\(request, response\)/, '静态资源缺少后台更新缓存');
assert.match(swSource, /Promise\.allSettled/, 'SW 外壳资源未逐个容错缓存');
assert.match(swSource, /MAX_CACHE_ENTRIES/, 'SW 缓存缺少条目上限');
assert.match(swSource, /trimCache/, 'SW 缓存缺少超额条目淘汰逻辑');
const cacheName = swSource.match(/const CACHE_NAME = '([^']+)'/)[1];
assert.match(cacheName, /^lsyun-shell-v\d+$/, '缓存名命名不符合版本规范');
assert.equal(cacheName, 'lsyun-shell-v51', 'SW 缓存版本未随本次改动升级');

// 5. CSP 与第三方计数域名保持一致；meta 不承载浏览器忽略的 frame-ancestors
const csp = index.match(/Content-Security-Policy" content="([^"]+)"/)[1];
assert.ok(csp.includes('events.vercount.one'), 'CSP 未包含计数服务域名');
assert.ok(csp.includes("object-src 'none'"), 'CSP 缺少 object-src 限制');
assert.ok(csp.includes("frame-src 'none'"), 'CSP 未禁止嵌入框架');
assert.ok(csp.includes("worker-src 'self'"), 'CSP 未限制 Worker 来源');
assert.doesNotMatch(csp, /frame-ancestors/, 'meta CSP 不应包含被浏览器忽略的 frame-ancestors');

const edgeoneHeaders = edgeone.headers.flatMap((group) => group.headers || []);
const hasEdgeoneHeader = (key) => edgeoneHeaders.some((header) => header.key === key);
assert.ok(hasEdgeoneHeader('Referrer-Policy'), 'EdgeOne 缺少 Referrer-Policy 响应头');
assert.ok(hasEdgeoneHeader('Permissions-Policy'), 'EdgeOne 缺少 Permissions-Policy 响应头');
assert.ok(hasEdgeoneHeader('Cache-Control'), 'EdgeOne 缺少静态资源缓存策略');
assert.ok(hasEdgeoneHeader('Cross-Origin-Opener-Policy'), 'EdgeOne 缺少跨源隔离 Opener 响应头');
assert.ok(hasEdgeoneHeader('Cross-Origin-Resource-Policy'), 'EdgeOne 缺少跨源资源隔离响应头');

// 6. 无障碍基础：画布隐藏、链接具备可访问名称
assert.match(index, /<canvas[^>]*aria-hidden="true"/, 'canvas 缺少 aria-hidden');
const contactLink = index.match(/<a[^>]*id="contactLink"[^>]*>/)[0];
assert.match(contactLink, /aria-label=/, '联系邮箱链接缺少 aria-label');
assert.match(contactLink, /data-email-encoded="bHN5dW5AdmlwLnFxLmNvbQ=="/, '联系邮箱缺少编码后的邮箱数据属性');
assert.match(index, /id="email-feedback"[^>]*aria-live="polite"/, '邮箱复制反馈缺少 aria-live 区域');

assert.match(emailSource, /navigator\.clipboard\.writeText/, '邮箱复制缺少 Clipboard API 写入逻辑');
assert.match(emailSource, /document\.execCommand\('copy'\)/, '邮箱复制缺少旧浏览器降级方案');
assert.match(emailSource, /initEmailCopy\(\)/, '邮箱复制交互未完成初始化');
assert.match(emailSource, /window\.location\.href = link\.href/, '邮箱复制后未保留邮件客户端跳转');
assert.match(engineSource, /motionQuery\.addEventListener\('change', this\.onMotionChange\)/, '减弱动画回调未绑定到实例方法');
assert.match(engineSource, /motionQuery\.removeEventListener\('change', this\.onMotionChange\)/, 'destroy 未解绑减弱动画回调');
assert.match(engineSource, /navigator\.hardwareConcurrency/, '未根据设备硬件资源调整粒子数量');
assert.match(engineSource, /Number\.isFinite\(navigator\.hardwareConcurrency\)/, 'CPU 核心数缺少数值范围兜底');
assert.match(engineSource, /Number\.isFinite\(navigator\.deviceMemory\)/, '设备内存缺少数值范围兜底');
assert.match(engineSource, /!this\.rafId/, '页面恢复可见时未判空 RAF，存在双循环风险');
assert.match(engineSource, /const touch = event\.touches && event\.touches\[0\];[\s\S]*if \(!touch\) return;/, '触摸起始事件缺少空目标兜底');
assert.match(engineSource, /dataset\.unavailable = 'true'/, '画布上下文不可用时缺少降级标记');
assert.match(engineSource, /onTouchMove[\s\S]*const touch = event\.touches && event\.touches\[0\];[\s\S]*if \(!touch\) return;/, '触摸移动事件缺少空目标兜底');
assert.match(engineSource, /maxEntries/, '渐变缓存缺少容量上限');
assert.match(engineSource, /lastPointerSource/, '鼠标与触摸重复触发时未做事件去重');
assert.match(engineSource, /onUiActivate/, '联系邮箱按钮缺少单击特效触发方法');
assert.match(engineSource, /document\.addEventListener\('click', this\.onUiActivate\)/, '联系邮箱按钮单击未绑定文档级特效监听');
assert.match(engineSource, /onUiActivate[\s\S]*this\.addSplash\(x, y\);/, '联系邮箱按钮点击未绕过指针事件冷却去重');
const cssSource = read('styles.css');
assert.match(cssSource, /env\(safe-area-inset-bottom\)/, '移动端底部安全区样式未纳入样式表');
assert.match(cssSource, /\.contact-link:active:focus::before/, '按压黑色填充未覆盖按钮聚焦状态');
assert.match(index, /id="offline-status"/, '页面缺少离线状态提示元素');
assert.match(offlineSource, /initOfflineStatus\(\)/, '离线状态提示未完成初始化');
assert.match(offlineSource, /addEventListener\('online'/, '离线提示未监听网络恢复事件');
assert.match(offlineSource, /addEventListener\('offline'/, '离线提示未监听断网事件');
assert.match(index, /name="twitter:image:alt"/, 'Twitter 分享图片缺少替代文本');

// 7. 模块拆分：入口正确引用场景、邮箱、计数与离线模块
const moduleImports = [...entrySource.matchAll(/from '\.\/js\/([^']+)'/g)].map((match) => match[1]);
for (const moduleFile of ['scene-engine.js', 'email.js', 'visit-counter.js', 'offline.js']) {
  assert.ok(moduleImports.includes(moduleFile), `入口未引用模块：${moduleFile}`);
}
assert.match(entrySource, /createScene\(\)/, '入口未初始化场景引擎');
assert.match(counterSource, /initVisitCounter\(\)/, '访问计数模块缺少初始化入口');

const notFound = html['404.html'];
const notFoundCsp = notFound.match(/Content-Security-Policy" content="([^"]+)"/)[1];
assert.ok(notFoundCsp.includes("frame-src 'none'"), '404 CSP 未禁止嵌入框架');
assert.ok(notFoundCsp.includes("worker-src 'self'"), '404 CSP 未限制 Worker 来源');
const homeLink = notFound.match(/<a[^>]*class="contact-link"[^>]*>/)[0];
assert.match(homeLink, /href="\.\//, '404 返回首页链接路径不正确');
assert.match(homeLink, /aria-label=/, '404 返回首页链接缺少 aria-label');
assert.match(notFound, /name="description"/, '404 页面缺少描述元信息');
assert.match(notFound, /theme-color/, '404 页面缺少主题色元信息');
assert.match(notFound, /Content-Security-Policy/, '404 页面缺少 CSP 元信息');
assert.match(notFound, /rel="canonical"/, '404 页面缺少 canonical 链接');
assert.match(notFound, /property="og:title"/, '404 页面缺少 OG 标题元信息');
assert.match(notFound, /name="twitter:card"/, '404 页面缺少 Twitter 卡片元信息');
assert.match(notFound, /rel="manifest"/, '404 页面缺少 Manifest 链接');
assert.match(notFound, /rel="icon"/, '404 页面缺少图标链接');
assert.match(notFound, /href="#main-content"/, '404 页面缺少跳转到主内容的无障碍链接');
assert.match(notFound, /<main[^>]*id="main-content"/, '404 主内容区域缺少 main-content ID');
for (const canvas of [...notFound.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  assert.match(canvas, /aria-hidden="true"/, '404 动画画布缺少 aria-hidden');
}
assert.match(notFound, /id="offline-status"/, '404 页面缺少离线状态提示区域');
assert.match(notFound, /id="email-feedback"[^>]*aria-live="polite"/, '404 页面缺少邮箱反馈无障碍区域');
assert.match(notFound, /og-cover-dark\.webp/, '404 页面缺少深色 WebP 分享封面');
assert.match(notFound, /og:image:type" content="image\/webp"/, '404 深色 WebP 封面缺少图片类型标注');
assert.match(notFound, /app\.js\?v=20261204-29/, '404 页面未加载首页动画脚本');

console.log('test: 全部静态站点校验通过');
