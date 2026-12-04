# 贡献指南

本仓库为个人主页，欢迎反馈问题与改进建议；提交前请确认以下事项。

## 开发流程

1. 从 `lsy` 分支拉出工作分支。
2. 本地完成修改后依次运行：

   ```bash
   npm run check          # JS 语法检查
   npm run lint           # ESLint
   npm run check:html     # HTML 结构与无障碍元信息校验
   npm run check:links    # 内部链接与 Manifest 链接校验
   npm run check:css      # CSS 可访问样式校验
   npm run verify:assets  # 本地资源存在性校验
   npm run budget         # 静态资源体积预算
   npm run cwv:budget     # Core Web Vitals 静态护栏
   npm run smoke          # 首页、404、Manifest、SW 冒烟测试
   npm run test           # 静态站点测试
   npm run check:release # 版本号与 SW 缓存名一致性校验
   ```

3. 推送分支并发起 Pull Request，描述改动内容与动机。

## 改动约束

- 保持原有视觉与交互一致，不擅自调整配色、动效节奏与布局。
- 修改 `index.html`、`styles.css`、`app.js` 时同步更新 HTML 内资源版本号。
- 修改 `sw.js` 时必须提升 `CACHE_NAME` 版本号，确保旧缓存被清理。
- 不要提交 `node_modules/`、本地日志或密钥等敏感信息。

## 许可

提交的内容视为接受根目录 `LICENSE` 的版权约定；第三方资源遵循其原始授权。
