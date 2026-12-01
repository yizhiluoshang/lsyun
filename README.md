# 落殇云

落殇云的水墨粒子个人主页，部署在 GitHub Pages，并同步到 EdgeOne 静态托管。

## 分支与发布

- 代码分支：`lsy`
- GitHub Pages：`https://yizhiluoshang.github.io/lsyun/`
- 自定义域名：`https://www.yizhiluoshang.cn/`
- `CNAME`：固定 GitHub Pages 自定义域名，避免重新部署后域名绑定丢失

## 本地预览

静态站点无需构建工具。在仓库根目录运行：

```bash
node scripts/verify-assets.mjs
python3 -m http.server 8080
```

然后访问 `http://localhost:8080/`。JavaScript 语法检查与 ESLint 可通过以下命令运行：

```bash
npm run check
npm run lint
npm run verify:assets
npm run regression
```

## 目录说明

- `index.html`：页面结构、SEO 元信息和结构化数据
- `404.html`：离线与路由未命中时的错误页
- `app.js`：水墨粒子场景动画、主题色适配、访问量计数与 Service Worker 注册
- `styles.css`：水墨主题、深色模式、移动端适配、焦点可见性与邮箱按钮样式
- `manifest.webmanifest`：PWA 安装清单；当前标准清单不支持按明暗主题分别声明系统主题色
- `sw.js`：首页静态资源离线缓存；HTML 优先网络更新，静态资源采用缓存与后台更新结合；离线根路径回首页，其他未命中路径回 404 页，资源失败返回 503 兜底响应
- `edgeone.json`：EdgeOne 跳转规则、安全响应头、`frame-ancestors` 与缓存策略配置
- `mashan-subset.ttf`：页面书法字体子集
- `og-cover.jpg`：社交分享封面
- `scripts/verify-assets.mjs`：检查 HTML、manifest 和 Service Worker 引用的本地资源是否存在
- `.github/workflows/verify.yml`：推送和 PR 时执行语法、Lint 与资源检查

## 发布维护要点

1. 修改 `index.html`、`404.html`、`styles.css`、`app.js` 时，同步更新 HTML 中的资源版本号。
2. 更新 `sw.js` 时提升 `CACHE_NAME`，确保旧缓存被清理。
3. 在 EdgeOne / Pages 后台确认 `http://`、裸域名和 `www` 域名都能按预期跳转到正式 HTTPS 地址，并确认强制 HTTPS 已开启。
4. PWA 图标位于根目录：`apple-touch-icon.png`、`icon-192.png`、`icon-512.png`。
5. 访问量计数依赖第三方 Vercount 脚本；监听范围覆盖整个计数容器，脚本加载失败、中断或 6 秒后仍未写入数值时，页面会隐藏计数区域；若脚本稍后成功写入真实数值，计数区域会重新显示。
6. `sitemap.xml` 的 `lastmod` 应在页面内容更新后同步维护。

## 静态资源

`.nojekyll` 用于确保 GitHub Pages 原样复制静态文件，不经过 Jekyll 处理。
