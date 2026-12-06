# 变更记录

本项目为静态个人主页，版本号对应 `sw.js` 中的 `CACHE_NAME`。

## [Unreleased]

### Changed
- Service Worker cache upgraded to `lsyun-shell-v56`; removed description metadata, Manifest descriptions and screenshot labels, noscript and offline copy, and translated guard/test messages to English; retained locked titles, contact interaction, accessibility labels, registration number, and particle text.
- Service Worker 缓存版本升级至 `lsyun-shell-v55`；移除 keywords、author、og:locale、Manifest categories、默认状态栏配置与 package 描述，删除 PNG 图标和 JPG 封面兜底资源及对应缓存、预算、响应头与校验断言；保留 WebP、SVG、ICO 资源、页面交互和可见文案。
- Service Worker 缓存版本升级至 `lsyun-shell-v54`；清理未被入口引用的模块导出与写后未读的内部属性，不改变页面交互与可见文案。
- 移除 HTML 中图标、清单、样式与脚本链接上的 `?v=日期-序号` 版本查询参数，静态资源改由 Service Worker 缓存与网络更新刷新；同步简化发布一致性校验与脚本加载断言。
- 删除首页与 404 页面中已隐藏的无障碍跳转链接及其 `main-content` 锚点、对应样式与测试断言，页面可见文案与交互保持不变。
- 移除社交分享封面的 `og:image:alt` 与 `twitter:image:alt` 说明文字及对应校验断言，封面图片本体未改动。
- 删除 Person 结构化数据中的 `description` 说明字段，页面可见文案、其他结构化字段与交互保持不变。
- 移除 README、贡献指南、安全策略、Issue/PR 模板与 Dependabot 配置等流程文档；站点代码、静态资源、CI 校验与 LICENSE 保持不变。
- Service Worker 缓存版本升级至 `lsyun-shell-v53`；移除 Person 结构化数据中的 `knowsAbout` 主题字段与 `sameAs` 外链，并清理关键词中的冗余主题词；删除测试脚本中的冗余分节注释。
- Service Worker 缓存版本升级至 `lsyun-shell-v52`；首页与 404 页面的无障碍跳转链接改为屏幕阅读器隐藏、键盘不可聚焦且视觉不可见，不再显示「跳到主页内容」文字。
- Service Worker 缓存版本升级至 `lsyun-shell-v51`；修复联系邮箱按钮聚焦后按压时黑色填充被焦点样式覆盖、点击填充不显示的问题。
- Service Worker 缓存版本升级至 `lsyun-shell-v50`；联系邮箱按钮每次单击都独立触发粒子特效，不再参与指针事件去重冷却，避免第二次点击无特效。
- Service Worker 缓存版本升级至 `lsyun-shell-v49`；联系邮箱按钮单击直接触发水墨粒子特效，不再依赖长按触发。
- Service Worker 缓存版本升级至 `lsyun-shell-v48`；移除邮箱复制后的文字反馈提示，保留复制动作、邮件客户端跳转与按钮状态样式。
- Service Worker 缓存版本升级至 `lsyun-shell-v47`；邮箱复制成功提示统一为“复制成功”，保留复制动作、邮件客户端跳转与失败反馈。
- Service Worker 缓存版本升级至 `lsyun-shell-v46`；离线导航兜底复用已解析的请求 URL，避免重复构造；离线状态监听在卸载时完整解绑页面隐藏回调。完成最终全量审计：脚本、样式、PWA 清单、SW 外壳、CSP 与响应头配置一致，无残留调试输出与未使用模块。
- Service Worker 缓存版本升级至 `lsyun-shell-v45`；SW 请求限定 http/https 协议、跳过已消费响应体的缓存写入，激活阶段旧缓存清理与 clients.claim 失败静默收口；入口 SW 注册监听在页面卸载时解绑，避免卸载后触发注册。
- Service Worker 缓存版本升级至 `lsyun-shell-v44`；文字粒子源像素为空时安全降级为无粒子；引擎销毁时清理待执行的尺寸重排定时器；颜色解析补齐数值范围兜底；SW 缓存写入失败静默收口，避免未处理的 Promise 拒绝。
- Service Worker 缓存版本升级至 `lsyun-shell-v43`；缺少联系邮箱入口的页面不再挂载复制守卫监听，避免误拦截文本选择与复制。
- Service Worker 缓存版本升级至 `lsyun-shell-v42`；减弱动画偏好监听与访问计数脚本的错误/中止监听在页面卸载时解绑，避免残留引用。
- Service Worker 缓存版本升级至 `lsyun-shell-v41`；语法检查覆盖全部前端模块；邮箱复制守卫的文档级监听在页面卸载时解绑；画布在零视口尺寸下跳过尺寸同步，避免退化几何。
- Service Worker 缓存版本升级至 `lsyun-shell-v40`；渲染循环连续报错后停止 RAF 并标记画布不可用；低资源设备下调山峦与光晕数量；减弱动画偏好运行时跟随并清理随机动画延迟；引擎销毁时清空文字粒子渐变缓存；结构化数据补充站点别名与头像；分享图优先使用 WebP；合并重复的性能 CI 流水线。
- Service Worker 缓存版本升级至 `lsyun-shell-v39`；ESLint 检查范围纳入 `js/` 全部模块；联系按钮悬浮填充改为跟随主题变量，避免深色模式下填充与底色糊在一起；离线状态与邮箱复制反馈在 `pagehide` 统一解绑监听与定时器；邮箱解码结果缓存复用，减弱动画下跳过随机动画延迟写入；404 页面补齐深色 WebP 社交分享封面。
- Service Worker 缓存版本升级至 `lsyun-shell-v38`；脚本按职责拆分为场景引擎、邮箱、访问计数与离线状态四个 ES Module；SW 缓存增加条目上限与超额淘汰；首页深色 WebP 分享封面补齐图片类型标注；EdgeOne 响应头补充 COOP 与 CORP 跨源隔离；新增 jsdom DOM 行为测试并复核邮箱 Base64 还原。
- Service Worker 缓存版本升级至 `lsyun-shell-v37`；触摸移动事件补齐空目标判空，SW 外壳资源改为逐个容错缓存，清理未使用的主题变量，404 页面补齐邮箱反馈无障碍状态节点。
- Service Worker 缓存版本升级至 `lsyun-shell-v36`；减弱动画回调改为实例方法并在销毁时解绑，页面恢复可见前判空 RAF 防止双循环，计数器降级回调与定时器统一收口，CPU 核心数与设备内存增加数值范围兜底，触摸起始事件增加空目标保护，画布上下文不可用时写入降级标记，渐变缓存增加容量上限与 LRU 淘汰，404 字体资源改为 preload，CI 启用 npm 依赖缓存。
- Service Worker 缓存版本升级至 `lsyun-shell-v35`；合并鼠标与触摸重复点击事件，按设备硬件资源分级粒子数量，补强画布尺寸保护、移动端安全区间距、计数监听收口与 PWA 深色截图。
- Service Worker 缓存版本升级至 `lsyun-shell-v34`；修正点击触发的「落殇」文字粒子画布变换，保留 DPR 缩放，使粒子爆发位置与实际点击坐标一致。
- Service Worker 缓存版本升级至 `lsyun-shell-v33`；联系按钮改用弹性居中布局，排除隐藏反馈区域和离屏跳转链接的残留点击热区，使文字视觉中心与命中区域保持对齐。
- Service Worker 缓存版本升级至 `lsyun-shell-v32`；补全 404 SEO/PWA 元信息，动画引擎增加销毁收口、DPR 适配与粒子保留策略，并补充 SVG 长缓存。
- Service Worker 缓存版本升级至 `lsyun-shell-v31`；404 页面接入与首页一致的水墨粒子画布动画。
- Service Worker 缓存版本升级至 `lsyun-shell-v30`；场景切后台或窗口失焦时清理鼠标轨迹与点击涟漪，避免恢复后残留残影。
- 统一社交分享、PWA 清单与结构化数据中的站点名称为「一只落殇」；联系邮箱按钮补充移动端最小点击热区。
- 复核首页封面体积预算；Service Worker 外壳缓存增加失败降级提示，并为 `sw.js` 单独设置短缓存策略。
- 精简未被 HTML 与 Manifest 引用的封面格式，合并重复的体积预算脚本；清理脚本与样式中的冗余字段、重复选择器和无用初始化路径。

### Added
- 新增根目录 `LICENSE`，明确保留全部权利的版权声明。
- 新增 `test/static-site.test.mjs`：校验本地资源、SEO 元信息、manifest 图标、SW 外壳资源、CSP 与无障碍基础项。
- CI 增加静态站点测试、性能预算检查、依赖许可证校验与生产依赖高危漏洞审计（`npm audit`）。
- 新增 Issue 模板：Bug 反馈与功能建议。
- 联系邮箱按钮点击后自动复制邮箱，并保留原邮件客户端跳转；提供复制成功 / 失败的界面反馈与旧浏览器剪贴板降级方案。
- 页面增加离线状态提示，断网时明确告知用户当前展示的是已缓存内容，并监听网络恢复事件。
- Manifest 增加 `share_target`，支持移动端 PWA 通过系统分享入口进入页面。
- 封面与图标补充 WebP / AVIF 优化版本，原 PNG / JPEG 资源继续保留作为兼容降级。
- Dependabot 将 ESLint 与 `@eslint/js` 归入同一升级分组，避免配套工具链分批升级产生版本错位。
- 新增主页内容跳转链接、邮箱复制 aria-live 反馈区域，并监听系统减弱动画偏好的运行时变化。
- Manifest 补充快捷方式与安装截图，支持系统分享入口与快捷邮箱操作。
- CI 增加 HTML 结构与无障碍校验、链接校验、CSS 可访问样式校验、发布一致性校验、静态站点冒烟测试与 Core Web Vitals 体积护栏。
- Person 结构化数据补充公开 `sameAs` 链接与 `knowsAbout` 字段。
- 邮箱在页面交互属性中使用 Base64 编码还原，避免邮箱地址直接裸露在可复制属性中。
- 新增深色模式社交封面 JPEG / WebP / AVIF 版本；PNG 兜底图标重新量化压缩，保持原尺寸与透明通道。
- EdgeOne 静态资源补充长缓存策略，HTML 与 Manifest 使用较短缓存，避免旧页面与旧清单长期残留。

### Changed
- 修复无障碍跳转链接在左上角未完全移出视口、底部残留黑色圆角条的问题。
- 移除首页“分享主页”与“安装应用”按钮及其运行时初始化逻辑，页面仅保留邮箱联系入口。
- Service Worker 缓存版本升级至 `lsyun-shell-v28`，旧缓存自动清理；本次跳转链接隐藏修复与样式更新会随新缓存生效。
- Service Worker 缓存版本升级至 `lsyun-shell-v27`，旧缓存自动清理；本次移除按钮后的脚本与样式更新会随新缓存生效。
- Service Worker 缓存版本升级至 `lsyun-shell-v26`，旧缓存自动清理；外壳缓存纳入深色封面资源。
- `package.json` 声明 Node 22 兼容范围，并补充 `.nvmrc`。
- 访问量计数：脚本失败 / 中断 / 超时未写入时隐藏计数块；后续成功写入真实数值后自动恢复显示。
- ESLint 补齐 `clearTimeout`、`Date` 等浏览器全局变量声明。
- 同步 `sitemap.xml` 的最后修改日期；404 页补齐描述、主题色与 CSP 元信息，返回首页入口保持可直接点击。
- 从 `<meta>` CSP 移除浏览器忽略的 `frame-ancestors`；防嵌套保护继续由 EdgeOne HTTP 响应头提供。
- Service Worker 缓存版本升级至 `lsyun-shell-v25`，旧缓存自动清理；外壳缓存纳入 `robots.txt`、`sitemap.xml` 与优化图片资源。
- CSP 显式禁止嵌入框架并限制 Worker 为同源；EdgeOne 补充引用策略与权限策略响应头。
- Canvas 2D 上下文与触摸事件目标增加空值保护；Manifest 补充文字方向与屏幕方向配置，Twitter 图片补充替代文本。
- 新增安全报告说明、npm 依赖自动更新配置与 Pull Request 模板。
- ESLint 与 `@eslint/js` 同步升级至 10，消除 ESLint 9 / 10 依赖版本组合不匹配；CI 切换到 Node 22，并清理复制邮箱流程中的无用初始赋值。

## [1.0.0] - 2026-12-01

### Added
- 水墨粒子个人主页、明暗主题、移动端适配与触控交互。
- PWA 清单、离线 Service Worker、404 兜底页与 SEO 结构化数据。
- GitHub Pages 与 EdgeOne 静态托管部署配置。
