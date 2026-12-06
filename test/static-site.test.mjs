import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => readFileSync(join(root, file), 'utf8');
const index = read('index.html');
const notFound = read('404.html');
const styles = read('styles.css');
const manifest = read('manifest.webmanifest');
const sw = read('sw.js');
const sitemap = read('sitemap.xml');
const packageJson = JSON.parse(read('package.json'));
const expectedVersion = '20261204-30';

const manifestJson = JSON.parse(manifest);
const swUrls = [...sw.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]);
const htmlUrls = [
  ...index.matchAll(/(?:href|src)="([^"]+)"/g),
  ...notFound.matchAll(/(?:href|src)="([^"]+)"/g)
].map((match) => match[1]).filter((href) => href && !href.startsWith('https://') && !href.startsWith('mailto:') && !href.startsWith('#') && !href.startsWith('data:'));
const manifestUrls = [
  ...manifestJson.icons.map((icon) => icon.src),
  ...(manifestJson.screenshots || []).map((shot) => shot.src)
];
const referencedAssets = [...new Set([...swUrls, ...htmlUrls, ...manifestUrls])];

for (const asset of referencedAssets) {
  const file = asset.split('?')[0];
  if (!existsSync(join(root, file))) assert.fail(`引用资源缺失：${file}`);
}

for (const script of ['app.js', 'js/scene-engine.js', 'js/email.js', 'js/visit-counter.js', 'js/offline.js']) {
  assert.match(read(script), /^/, `脚本应存在：${script}`);
}

assert.match(index, /<title>一只落殇<\/title>/, '首页标题不符合锁定口径');
assert.match(index, /<meta name="description" content="迷茫的我看向了天空，遇见了人生中的引路灯。"\/>/, '首页描述不符合锁定口径');
assert.match(index, /"name": "一只落殇"/, '结构化数据人员名称不符合锁定口径');
assert.match(index, /<h1 class="ink-text" data-text="落殇云">落殇云<\/h1>/, '首页可见 H1 不符合锁定口径');
assert.match(index, /id="contactLink"/, '首页缺少联系邮箱入口');
assert.match(index, /data-email-encoded="bHN5dW5AdmlwLnFxLmNvbQ=="/, '邮箱编码不符合锁定口径');
assert.match(index, /id="email-feedback"/, '首页缺少邮箱反馈节点');
assert.match(index, /id="offline-status"/, '首页缺少离线状态节点');
assert.match(index, /href="#main-content"/, '首页缺少主页内容跳转入口');
assert.match(index, /<main class="hero" id="main-content">/, '首页主内容区域缺少 ID 锚点');
assert.match(index, /id="bg-canvas" aria-hidden="true"/, '首页背景画布应标记为装饰性内容');
assert.match(index, /id="ink-canvas" aria-hidden="true"/, '首页墨色画布应标记为装饰性内容');
assert.match(index, /defer src="https:\/\/events\.vercount\.one\/js"/, '访问计数脚本应异步加载，不阻塞页面');
assert.match(index, /\(prefers-color-scheme: dark\)/, '页面应支持深色主题');
assert.match(index, /Content-Security-Policy/, '首页应声明 CSP 元信息');
assert.match(index, /form-action 'self'/, '表单提交入口应限制为同源');
assert.match(index, /upgrade-insecure-requests/, '页面应强制升级不安全资源请求');
assert.match(index, /application\/ld\+json/, '首页应提供结构化数据');
assert.match(index, /"@type": "WebSite"/, '结构化数据应包含网站实体');
assert.match(index, /"@type": "Person"/, '结构化数据应包含人员实体');
assert.match(index, /"url": "https:\/\/www\.yizhiluoshang\.cn\/"/, '结构化数据站点 URL 不符合锁定口径');
assert.match(index, /"image": "https:\/\/www\.yizhiluoshang\.cn\/assets\/favicon\.svg"/, '人员实体头像应使用站点 SVG 头像');
assert.match(index, /"email": "lsyun@vip\.qq\.com"/, '结构化数据邮箱应保留明文联系信息');
assert.match(index, /"sameAs": \["https:\/\/github\.com\/yizhiluoshang\/lsyun"\]/, '人员实体 sameAs 链接不符合锁定口径');
assert.match(index, /"knowsAbout": \[/, '人员实体应保留自我介绍主题字段');
assert.match(index, /"alternateName": "落殇云"/, '网站实体应保留站点别名');
assert.match(index, /og-cover\.jpg/, '首页应声明 JPEG 分享封面');
assert.match(index, /og-cover\.webp/, '首页应声明 WebP 浅色分享封面');
assert.match(index, /og-cover-dark\.webp/, '首页应声明深色分享封面');
assert.match(index, /og:image:alt/, '分享封面应提供替代文本');
assert.match(index, /twitter:image:alt/, 'Twitter 图片应提供替代文本');
assert.match(index, /<html lang="zh-CN">/, '首页应声明中文语言');
assert.match(index, /theme-color/, '首页应提供主题色元信息');
assert.match(index, /apple-touch-icon\.png/, '首页应声明苹果触摸图标');
assert.match(index, /icon-192\.webp/, '首页应声明现代格式 192 PWA 图标');
assert.match(index, /icon-512\.webp/, '首页应声明现代格式 512 PWA 图标');
assert.match(index, /manifest\.webmanifest\?v=/, '首页清单应携带资源版本号');
assert.match(index, /styles\.css\?v=20261204-30/, '首页样式资源版本号未同步');
assert.match(index, /app\.js\?v=20261204-30/, '首页脚本资源版本号未同步');
assert.match(notFound, /<title>页面未找到 - 一只落殇<\/title>/, '404 标题不符合锁定口径');
assert.match(notFound, /href="#main-content"/, '404 页面缺少主页内容跳转入口');
assert.match(notFound, /<main class="hero" id="main-content">/, '404 主内容区域缺少 ID 锚点');
assert.match(notFound, /id="bg-canvas" aria-hidden="true"/, '404 背景画布应标记为装饰性内容');
assert.match(notFound, /id="ink-canvas" aria-hidden="true"/, '404 墨色画布应标记为装饰性内容');
assert.match(notFound, /app\.js\?v=20261204-30/, '404 页面未加载首页动画脚本');
assert.doesNotMatch(notFound, /contactLink/, '404 页面不应包含首页邮箱入口');
assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/, '样式应包含减弱动画降级规则');
assert.match(styles, /:focus-visible/, '样式应保留可见焦点状态');
assert.match(styles, /position: absolute;\n\s+width: 1px;\n\s+height: 1px;/, '跳转链接应使用屏幕阅读器隐藏盒模型');
assert.equal(manifestJson.name, '一只落殇', 'Manifest 站点名称不符合锁定口径');
assert.equal(manifestJson.short_name, '落殇云', 'Manifest 短名称不符合锁定口径');
assert.match(manifestJson.start_url, '/lsyun/', 'Manifest 启动路径应符合 GitHub Pages 子路径部署');
assert.equal(manifestJson.display, 'standalone', 'Manifest 应使用独立应用展示模式');
assert.equal(manifestJson.background_color, '#f8f9fa', 'Manifest 背景色应与浅色页面一致');
assert.equal(manifestJson.theme_color, '#f8f9fa', 'Manifest 主题色应与浅色页面一致');
assert.match(manifestJson.icons[0].src, 'icon-192.webp', 'Manifest 应优先使用现代格式图标');
assert.match(manifestJson.screenshots[0].src, 'screenshot-home.webp', 'Manifest 应保留主页安装截图');
assert.match(manifest, /"share_target"/, 'Manifest 应保留系统分享目标配置');
assert.match(manifest, /"url": "\/?lsyun\/?"/, '分享目标路径应符合 GitHub Pages 子路径部署');
assert.match(manifest, /"action": "share"/, '分享目标应使用标准 share action');
assert.match(manifest, /"method": "GET"/, '分享目标应使用 GET 方法');
assert.match(manifest, /"enctype": "multipart\/form-data"/, '分享目标应使用标准表单编码');

const cacheName = sw.match(/const CACHE_NAME = '([^']+)'/)[1];
assert.equal(cacheName, 'lsyun-shell-v52', 'SW 缓存版本未随本次改动升级');
assert.match(sw, /'.\/index\.html'/, 'SW 外壳应缓存首页');
assert.match(sw, /'.\/404\.html'/, 'SW 外壳应缓存 404 页面');
assert.match(sw, /'.\/styles\.css'/, 'SW 外壳应缓存样式表');
assert.match(sw, /'.\/app\.js'/, 'SW 外壳应缓存入口脚本');
assert.match(sw, /'.\/og-cover\.jpg'/, 'SW 外壳应缓存社交分享封面');
assert.match(sw, /'.\/og-cover\.webp'/, 'SW 外壳应缓存浅色 WebP 封面');
assert.match(sw, /'.\/og-cover-dark\.webp'/, 'SW 外壳应缓存深色 WebP 封面');
assert.match(sw, /clients\.claim\(\)/, 'SW 激活后应立即接管现有页面');
assert.match(sw, /navigate/, 'SW 导航请求应使用独立离线回退策略');
assert.match(sw, /404\.html/, 'SW 离线导航未命中路径应回退到 404 页面');
assert.match(sw, /MAX_CACHE_ENTRIES/, 'SW 应限制外壳缓存条目数量');
assert.match(sw, /trimCache/, 'SW 超额缓存应执行淘汰');
assert.match(sw, /bodyUsed/, 'SW 缓存写入前应跳过已消费响应体');
assert.match(sw, /https:\/\/events\.vercount\.one/, 'SW 不应拦截第三方访问计数请求');
assert.match(sitemap, /<loc>https:\/\/www\.yizhiluoshang\.cn\/<\/loc>/, '站点地图首页地址不符合锁定口径');
assert.match(sitemap, /<lastmod>2026-12-04<\/lastmod>/, '站点地图最后修改日期应与静态断言保持一致');
assert.equal(packageJson.name, 'lsyun', 'package.json 项目名称不符合仓库口径');
assert.equal(packageJson.private, true, 'package.json 应声明为私有项目');
assert.match(packageJson.engines.node, /^>=22/, 'package.json 应锁定 Node 22 兼容范围');
assert.equal(read('.nvmrc').trim(), '22', '.nvmrc 应锁定 Node 22');

const coverFiles = ['og-cover.jpg', 'og-cover.webp', 'og-cover-dark.webp'];
for (const coverFile of coverFiles) {
  assert.ok(statSync(join(root, coverFile)).size > 0, `${coverFile} 不应为空文件`);
}

test('静态站点资源、SEO、Manifest、SW 缓存、装饰画布与版本元信息一致', () => {
  assert.ok(referencedAssets.length >= 20, '站点引用资源数量应覆盖页面、脚本、样式、图标和封面');
});
