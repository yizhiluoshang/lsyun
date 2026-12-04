# 变更记录

本项目为静态个人主页，版本号对应 `sw.js` 中的 `CACHE_NAME`。

## [Unreleased]

### Added
- 新增根目录 `LICENSE`，明确保留全部权利的版权声明。
- 新增 `test/static-site.test.mjs`：校验本地资源、SEO 元信息、manifest 图标、SW 外壳资源、CSP 与无障碍基础项。
- CI 增加静态站点测试与生产依赖高危漏洞审计（`npm audit`）。
- 新增 Issue 模板：Bug 反馈与功能建议。
- 联系邮箱按钮点击后自动复制邮箱，并保留原邮件客户端跳转；提供复制成功 / 失败的界面反馈与旧浏览器剪贴板降级方案。

### Changed
- 访问量计数：脚本失败 / 中断 / 超时未写入时隐藏计数块；后续成功写入真实数值后自动恢复显示。
- ESLint 补齐 `clearTimeout`、`Date` 等浏览器全局变量声明。
- 同步 `sitemap.xml` 的最后修改日期；404 页补齐描述、主题色与 CSP 元信息。
- 从 `<meta>` CSP 移除浏览器忽略的 `frame-ancestors`；防嵌套保护继续由 EdgeOne HTTP 响应头提供。
- Service Worker 缓存版本升级至 `lsyun-shell-v24`，旧缓存自动清理；外壳缓存纳入 `robots.txt` 与 `sitemap.xml`。
- CSP 显式禁止嵌入框架并限制 Worker 为同源；EdgeOne 补充引用策略与权限策略响应头。
- Canvas 2D 上下文与触摸事件目标增加空值保护；Manifest 补充文字方向与屏幕方向配置，Twitter 图片补充替代文本。
- 新增安全报告说明、npm 依赖自动更新配置与 Pull Request 模板。
- ESLint 与 `@eslint/js` 同步升级至 10，消除 ESLint 9 / 10 依赖版本组合不匹配；CI 切换到 Node 22，并清理复制邮箱流程中的无用初始赋值。

## [1.0.0] - 2026-12-01

### Added
- 水墨粒子个人主页、明暗主题、移动端适配与触控交互。
- PWA 清单、离线 Service Worker、404 兜底页与 SEO 结构化数据。
- GitHub Pages 与 EdgeOne 静态托管部署配置。
