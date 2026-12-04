# 落殇云

落殇云的水墨粒子个人主页，部署在 GitHub Pages，并同步到 EdgeOne 静态托管。

## 分支与发布

- 代码分支：`lsy`
- GitHub Pages：`https://yizhiluoshang.github.io/lsyun/`
- 自定义域名：`https://www.yizhiluoshang.cn/`
- `CNAME`：固定 GitHub Pages 自定义域名，避免重新部署后域名绑定丢失

## 环境要求

- Node.js 22（CI 使用 Node 22）
- 无需构建工具；纯静态 HTML / CSS / JavaScript

## 本地预览

静态站点无需构建工具。在仓库根目录运行：

```bash
npm install
npm run verify:assets
python3 -m http.server 8080
```

然后访问 `http://localhost:8080/`。可用的校验命令：

```bash
npm run check          # JavaScript 语法检查
npm run lint           # ESLint
npm run verify:assets  # 本地资源存在性校验
npm run budget         # 静态资源性能预算校验
npm run license:check  # 依赖许可证校验
npm run test           # 静态站点自动化测试
```

## 目录说明

- `index.html`：页面结构、SEO 元信息和结构化数据
- `404.html`：离线与路由未命中时的错误页
- `app.js`：水墨粒子场景动画、主题色适配、访问量计数与 Service Worker 注册
- `styles.css`：水墨主题、深色模式、移动端适配、焦点可见性与邮箱按钮样式
- `manifest.webmanifest`：PWA 安装清单；当前标准清单不支持按明暗主题分别声明系统主题色
- `sw.js`：首页静态资源离线缓存；HTML 优先网络更新，静态资源采用缓存与后台更新结合；离线根路径回首页，其他未命中路径回 404 页，资源失败返回 503 兜底响应
- `edgeone.json`：EdgeOne 域名跳转规则与安全响应头配置（嵌入保护、引用策略、权限策略与 HSTS）
- `mashan-subset.ttf`：页面书法字体子集
- `og-cover.jpg`：社交分享封面；`og-cover.webp`、`og-cover.avif`、`icon-192.webp`、`icon-512.webp` 为兼容保留的优化版本
- `scripts/verify-assets.mjs`：检查 HTML、manifest 和 Service Worker 引用的本地资源是否存在
- `scripts/budget.mjs`：检查关键脚本、样式、字体与图片是否超过体积预算
- `scripts/check-licenses.mjs`：检查开发依赖许可证是否在允许清单内
- `test/static-site.test.mjs`：静态站点资源、SEO、manifest、CSP 与无障碍校验
- `.github/workflows/verify.yml`：推送和 PR 时执行语法、Lint、资源校验、测试与依赖审计
- `LICENSE`：版权许可（保留全部权利）
- `CHANGELOG.md`：版本变更记录
- `CONTRIBUTING.md`：提交改动的流程与约束

## 发布维护要点

1. 修改 `index.html`、`404.html`、`styles.css`、`app.js` 时，同步更新 HTML 中的资源版本号。
2. 更新 `sw.js` 时提升 `CACHE_NAME`，确保旧缓存被清理。
3. 在 EdgeOne / Pages 后台确认 `http://`、裸域名和 `www` 域名都能按预期跳转到正式 HTTPS 地址，并确认强制 HTTPS 已开启。
4. PWA 图标位于根目录：`apple-touch-icon.png`、`icon-192.png`、`icon-512.png`。
5. 访问量计数依赖第三方 Vercount 脚本；脚本加载失败、中断或 3 秒后仍未写入数值时，页面会隐藏计数区域；若脚本稍后成功写入真实数值，计数区域会自动重新显示。
6. `sitemap.xml` 的 `lastmod` 应在页面内容更新后同步维护。

## 发布流程

1. 在 `lsy` 分支完成改动并通过全部本地校验命令。
2. 推送到远端 `lsy` 分支，CI 自动运行语法检查、Lint、资源校验、测试与依赖审计。
3. GitHub Pages 从 `lsy` 分支根目录发布；EdgeOne 同步托管静态文件。
4. 如需回滚，在 GitHub 上选择上一个正常提交重新部署即可。

## 故障排查

- **页面 404**：确认 Pages 来源分支与目录正确；检查 Actions 中 Pages 构建记录。
- **旧样式 / 旧脚本仍在**：Service Worker 缓存未刷新；确认 `sw.js` 的 `CACHE_NAME` 已升级，硬刷新或等待下次缓存后台更新。
- **计数不显示**：计数服务脚本被拦截或加载超时；属预期降级，网络恢复后自动恢复；可检查浏览器控制台与 CSP 配置。
- **图标 / 封面不显示**：运行 `npm run verify:assets` 核对资源路径与文件名。

## 安全与依赖

- CI 对生产依赖运行 `npm audit --audit-level=high`，并在 `npm run license:check` 中校验依赖许可证清单；开发依赖不纳入漏洞审计。
- 不要在仓库提交密钥、内网地址或其他敏感信息；联系方式见 `LICENSE`。

## 许可

本项目为保留全部权利的原创作品，详见根目录 `LICENSE`。字体子集与第三方计数服务遵循各自原始授权。

## 静态资源

`.nojekyll` 用于确保 GitHub Pages 原样复制静态文件，不经过 Jekyll 处理。
